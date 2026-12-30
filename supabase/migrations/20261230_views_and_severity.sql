-- =============================================================================
-- MIGRATION: THÊM LƯỢT XEM BÀI VIẾT & NHÃN MỨC ĐỘ NGHIÊM TRỌNG HỎI–ĐÁP
-- File: supabase/migrations/20261230_views_and_severity.sql
-- =============================================================================
-- Hướng dẫn: Mở Supabase Dashboard -> SQL Editor -> dán toàn bộ file này -> Run.
-- An toàn khi chạy trên DB đang hoạt động (idempotent).
-- =============================================================================

-- 1. CỘT LƯỢT XEM (view_count) CHO BẢNG public.posts
-- Khi đăng bài mới, tự động sinh ngẫu nhiên từ 25 đến 75 lượt xem ban đầu.
alter table public.posts
  add column if not exists view_count integer not null default (floor(random() * 51 + 25)::int);

alter table public.posts
  drop constraint if exists posts_view_count_nonnegative;

alter table public.posts
  add constraint posts_view_count_nonnegative check (view_count >= 0);

-- Nếu có bản ghi cũ đang = 0 thì gán ngẫu nhiên 25–75
update public.posts
set view_count = floor(random() * 51 + 25)::int
where view_count = 0;

-- RPC tăng lượt xem an toàn cho guest (không cấp quyền UPDATE trực tiếp bảng posts cho anon)
create or replace function public.increment_post_view(p_post_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  update public.posts
  set view_count = view_count + 1
  where id = p_post_id
    and is_published = true
  returning view_count into v_count;

  return v_count;
end;
$$;

revoke all on function public.increment_post_view(uuid) from public;
grant execute on function public.increment_post_view(uuid) to anon, authenticated;

-- 2. CỘT MỨC ĐỘ NGHIÊM TRỌNG (severity) CHO BẢNG public.inbox_messages
-- Giá trị hợp lệ: 'normal' (🟢 Bình thường), 'medium' (🟡 Cần lưu ý), 'urgent' (🔴 Nghiêm trọng)
alter table public.inbox_messages
  add column if not exists severity text not null default 'normal';

alter table public.inbox_messages
  drop constraint if exists inbox_messages_severity_check;

alter table public.inbox_messages
  add constraint inbox_messages_severity_check check (severity in ('normal', 'medium', 'urgent'));

-- Xóa bản overload cũ (3 tham số) để tránh mơ hồ khi PostgREST gọi RPC
drop function if exists public.submit_inbox_message(text, text, text);

create or replace function public.submit_inbox_message(
  p_sender_name text,
  p_topic text,
  p_content text,
  p_severity text default 'normal'
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sender text := coalesce(nullif(trim(p_sender_name), ''), 'Ẩn danh');
  v_topic text := trim(coalesce(p_topic, ''));
  v_content text := trim(coalesce(p_content, ''));
  v_severity text := lower(trim(coalesce(p_severity, 'normal')));
  v_code text;
  v_attempts int := 0;
begin
  if char_length(v_sender) > 80 then
    v_sender := left(v_sender, 80);
  end if;

  if char_length(v_topic) < 1 or char_length(v_topic) > 100 then
    raise exception 'Chủ đề không hợp lệ (1–100 ký tự).';
  end if;

  if char_length(v_content) < 5 or char_length(v_content) > 2000 then
    raise exception 'Nội dung cần từ 5 đến 2.000 ký tự.';
  end if;

  if v_severity not in ('normal', 'medium', 'urgent') then
    v_severity := 'normal';
  end if;

  loop
    v_attempts := v_attempts + 1;
    v_code := public.generate_tracking_code();
    begin
      insert into public.inbox_messages (tracking_code, sender_name, topic, content, severity, status, is_public)
      values (v_code, v_sender, v_topic, v_content, v_severity, 'pending', false);
      return v_code;
    exception when unique_violation then
      if v_attempts >= 10 then
        raise exception 'Không thể tạo mã tra cứu lúc này, vui lòng thử lại.';
      end if;
    end;
  end loop;
end;
$$;

revoke all on function public.submit_inbox_message(text, text, text, text) from public;
grant execute on function public.submit_inbox_message(text, text, text, text) to anon, authenticated;

-- Cập nhật RPC tra cứu để trả thêm trường severity
drop function if exists public.get_inbox_message_by_code(text);

create or replace function public.get_inbox_message_by_code(p_code text)
returns table (
  tracking_code text,
  sender_name text,
  topic text,
  content text,
  severity text,
  reply_content text,
  status text,
  is_public boolean,
  created_at timestamptz,
  replied_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_clean text := upper(trim(coalesce(p_code, '')));
begin
  if v_clean = '' or char_length(v_clean) > 16 then
    return;
  end if;

  return query
  select
    m.tracking_code,
    m.sender_name,
    m.topic,
    m.content,
    m.severity,
    m.reply_content,
    m.status,
    m.is_public,
    m.created_at,
    m.replied_at
  from public.inbox_messages m
  where upper(m.tracking_code) = v_clean
  limit 1;
end;
$$;

revoke all on function public.get_inbox_message_by_code(text) from public;
grant execute on function public.get_inbox_message_by_code(text) to anon, authenticated;

-- Cập nhật VIEW công khai Hỏi–Đáp (vẫn TUYỆT ĐỐI KHÔNG chứa tracking_code)
drop view if exists public.public_qa_messages;

create view public.public_qa_messages as
select
  id,
  sender_name,
  topic,
  content,
  severity,
  reply_content,
  created_at,
  replied_at
from public.inbox_messages
where is_public = true
  and status = 'replied'
  and reply_content is not null
order by coalesce(replied_at, created_at) desc;

revoke all on public.public_qa_messages from anon, authenticated;
grant select on public.public_qa_messages to anon, authenticated;
