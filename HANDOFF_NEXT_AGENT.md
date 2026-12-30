# HANDOFF — Hướng dẫn cho Agent tiếp theo (`HANDOFF_NEXT_AGENT.md`)

Tài liệu này tóm tắt những gì đã hoàn thành ở phiên ngày **30/12/2026** và các bước còn lại cần thực hiện để hoàn tất triển khai lên **Supabase + Cloudflare Workers**.

---

## 1. Tính năng đã triển khai trong mã nguồn (Frontend + SQL)

### A. Lượt xem bài viết (`view_count`)
- **Database / Migration:**
  - Cột `public.posts.view_count integer not null default (floor(random() * 51 + 25)::int) check (view_count >= 0)` → Khi đăng bài mới (form đơn, import hàng loạt hay SQL seed), PostgreSQL **tự sinh ngẫu nhiên 25–75 lượt xem**.
  - RPC an toàn `public.increment_post_view(p_post_id uuid) returns integer` (`security definer`, cấp quyền `execute` cho `anon, authenticated`).
- **Frontend:**
  - `src/utils/constants.ts`: Thêm helper `getDisplayViewCount(postId, dbViewCount)` — dùng giá trị thật từ DB nếu có, hoặc fallback số ổn định `25–75` theo `post.id` nếu DB chưa chạy migration (tránh lỗi `0` hoặc crash).
  - `src/components/PostCard.tsx`: Hiển thị icon `Eye` + `{viewCount} lượt xem` ở chân thẻ bài viết.
  - `src/components/MediaModal.tsx`: Hiển thị lượt xem trong dòng meta và tự gọi `supabase.rpc('increment_post_view', { p_post_id: post.id })` khi mở bài viết.
  - `src/pages/HomePage.tsx` & `src/pages/SectionPage.tsx`: Đồng bộ ngay số lượt xem mới lên `PostCard` qua `onViewIncremented`.
  - `src/pages/admin/AdminPostsTab.tsx`: Thêm cột **Lượt xem** trong bảng quản lý nội dung.

### B. Nhãn mức độ nghiêm trọng cho Hỏi – Đáp (tài khoản guest)
- **3 mức độ theo màu & emoji** (định nghĩa trong `INBOX_SEVERITIES` tại `src/utils/constants.ts`):
  - `normal`: `🟢 Bình thường` (xanh lá)
  - `medium`: `🟡 Cần lưu ý` (vàng)
  - `urgent`: `🔴 Nghiêm trọng` (đỏ, có viền trái đỏ nổi bật để thầy cô ưu tiên đọc ngay)
- **Database / Migration:**
  - Cột `public.inbox_messages.severity text not null default 'normal' check (severity in ('normal', 'medium', 'urgent'))`.
  - Cập nhật `submit_inbox_message(p_sender_name, p_topic, p_content, p_severity default 'normal')` (đã drop overload 3 tham số cũ).
  - Cập nhật `get_inbox_message_by_code(p_code)` trả thêm trường `severity`.
  - Cập nhật view `public.public_qa_messages` xuất thêm cột `severity` (vẫn tuyệt đối ẩn `tracking_code`).
- **Frontend (có fallback tương thích ngược nếu chưa chạy migration SQL):**
  - `src/pages/GuidancePage.tsx`:
    - Form gửi ẩn danh có bộ chọn 3 nút màu/emoji cho guest.
    - Gọi `submit_inbox_message` kèm `p_severity`, tự fallback gọi bản 3 tham số nếu DB chưa migrate.
    - Tải `public_qa_messages` kèm `severity`, tự fallback nếu view chưa có cột `severity`.
    - Hiển thị nhãn mức độ nghiêm trọng ở cả **kết quả tra cứu mã** lẫn **Hỏi – Đáp công khai**.
  - `src/pages/admin/AdminInboxTab.tsx`:
    - Hiển thị badge màu/emoji trên mỗi thẻ thư.
    - Thêm nút lọc nhanh **`🔴 Nghiêm trọng (N)`** và viền trái màu đỏ nổi bật cho thư nghiêm trọng.

### C. File SQL đã tạo / cập nhật
- **`supabase/migrations/20261230_views_and_severity.sql`** *(mới)* — Chạy file này trên **Supabase Dashboard → SQL Editor**.
- **`supabase/schema.sql`** — Đã đồng bộ cột `view_count`, RPC `increment_post_view`, cột `severity`, RPC `submit_inbox_message`, `get_inbox_message_by_code`, và view `public_qa_messages`.
- **`supabase/seed_qa_extra.sql`** *(từ lượt trước)* — 10 câu Hỏi – Đáp công khai mẫu (nếu chưa nạp lên DB).

---

## 2. Việc CÒN LẠI (không làm được từ môi trường không có quyền Supabase)

1. **Chạy SQL Migration trên Supabase thật (BẮT BUỘC để lưu dữ liệu thật):**
   - Mở **Supabase Dashboard → SQL Editor → New query**.
   - Dán toàn bộ nội dung `supabase/migrations/20261230_views_and_severity.sql` → bấm **Run**.
   - *(Tùy chọn)* Nếu chưa chạy `supabase/seed_qa_extra.sql` thì chạy thêm để có 10 câu Hỏi – Đáp mẫu.
2. **Kiểm tra trạng thái build trên Cloudflare Workers:**
   - Repo `hung112qjw/web-lop-12a8` đã nối sẵn **Cloudflare Workers Builds** (tự động build & deploy khi push lên nhánh `main`).
   - Sau khi push, kiểm tra GitHub Check Runs (`gh api repos/hung112qjw/web-lop-12a8/commits/HEAD/check-runs`) đảm bảo `conclusion: "success"`.
3. **Kiểm thử thủ công trên trang live sau khi chạy SQL:**
   - Vào trang chủ `/` → kiểm tra mỗi thẻ bài viết hiển thị `👁️ XX lượt xem` → bấm mở 1 bài → đóng lại thấy lượt xem tăng `+1`.
   - Vào `/admin` → Tab **Quản lý nội dung** → kiểm tra cột **Lượt xem**.
   - Vào `/goc-tu-van` → chọn `🔴 Nghiêm trọng` → gửi 1 câu hỏi thử → copy mã `HT-XXXXX` → tra cứu lại thấy đúng badge đỏ → vào `/admin` Tab **Hộp thư** kiểm tra badge đỏ và bộ lọc **`🔴 Nghiêm trọng`**.
   - Kiểm tra cả trường hợp chưa chạy migration: frontend không crash, vẫn gửi được câu hỏi và vẫn hiển thị số lượt xem fallback.

---

## 3. Gợi ý nâng cấp tiếp (nếu người dùng yêu cầu)
- Thêm cột `severity` mẫu (`'medium'` / `'urgent'`) cho vài câu trong `supabase/seed_qa_extra.sql`.
- Chống spam tăng view liên tục trong cùng phiên (lưu `sessionStorage` danh sách `post.id` đã tăng view).
- Cho phép Admin chỉnh lại mức độ nghiêm trọng của câu hỏi trong `AdminInboxTab.tsx`.
