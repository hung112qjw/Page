-- =============================================================================
-- THÊM 10 CÂU HỎI – ĐÁP CÔNG KHAI MẪU CHO GÓC TƯ VẤN (supabase/seed_qa_extra.sql)
-- =============================================================================
-- Lưu ý: Chạy sau file supabase/migrations/20261230_views_and_severity.sql
-- Hướng dẫn: Mở Supabase Dashboard -> SQL Editor -> dán toàn bộ file này -> Run.
-- An toàn khi chạy nhiều lần nhờ `on conflict (tracking_code) do nothing`.
-- =============================================================================

insert into public.inbox_messages (
  tracking_code,
  sender_name,
  topic,
  content,
  severity,
  reply_content,
  status,
  is_public,
  created_at,
  replied_at
) values
(
  'HT-QA2K8',
  'Cú đêm bàn cuối',
  'Áp lực học tập',
  'Dạo này em thấy mình học mãi vẫn không vào đầu, càng gần thi thử càng dễ mất tập trung và hay lướt điện thoại. Em nên bắt đầu sắp xếp lại từ đâu ạ?',
  'medium',
  'Đó là dấu hiệu bộ não đang quá tải chứ không phải em lười đâu. Em thử áp dụng nguyên tắc "30 phút tập trung — 5 phút nghỉ", cất điện thoại ra xa bàn học trong lúc làm bài. Mỗi tối chỉ cần chọn đúng 2 nhiệm vụ nhỏ và hoàn thành trọn vẹn để lấy lại cảm giác làm chủ nhé.',
  'replied',
  true,
  '2026-12-26 11:10:00+07',
  '2026-12-26 14:20:00+07'
),
(
  'HT-QA3M4',
  'Bạn nhỏ hướng nội',
  'Hướng nghiệp & chọn ngành',
  'Em thích vẽ và thiết kế nhưng bố mẹ lại muốn em thi ngành Kinh tế hoặc Kế toán cho ổn định. Em nên nói chuyện với bố mẹ thế nào để không bị căng thẳng ạ?',
  'medium',
  'Bố mẹ thường chọn hướng an toàn vì lo cho tương lai của em. Thay vì tranh luận đúng sai, em hãy tìm hiểu kỹ một vài ngành kết hợp được cả hai (như Thiết kế truyền thông, Marketing sáng tạo, UI/UX), rồi chia sẻ kế hoạch học tập và cơ hội việc làm cụ thể để bố mẹ yên tâm hơn nhé.',
  'replied',
  true,
  '2026-12-25 16:30:00+07',
  '2026-12-25 19:45:00+07'
),
(
  'HT-QA4P6',
  'Ẩn danh',
  'Tình bạn & tập thể lớp',
  'Đôi khi em thấy mình hơi lạc lõng khi các bạn trong lớp đều đã có nhóm thân riêng. Em muốn hòa đồng hơn nhưng lại ngại bắt chuyện trước.',
  'medium',
  'Nhiều bạn trong lớp cũng hay ngại mở lời trước y như em vậy. Em không cần cố nói chuyện với tất cả ngay lập tức — chỉ cần bắt đầu từ những điều rất nhỏ như hỏi bài bạn cùng bàn, xung phong tham gia một hoạt động nhóm hoặc cười chào khi gặp nhau. Cô tin tập thể 12A8 luôn sẵn sàng đón nhận em.',
  'replied',
  true,
  '2026-12-24 15:20:00+07',
  '2026-12-24 20:10:00+07'
),
(
  'HT-QA5R7',
  'Mèo mê Toán',
  'Áp lực học tập',
  'Em học Toán khá ổn nhưng môn Ngữ văn và Tiếng Anh cứ bị điểm dưới trung bình làm kéo điểm tổng kết xuống. Em nên phân bổ thời gian ôn thế nào cho hợp lý ạ?',
  'medium',
  'Với môn đang yếu, em chưa cần đặt mục tiêu quá cao ngay mà hãy tập trung gỡ chắc phần kiến thức nền tảng dễ ăn điểm nhất: 30 phút từ vựng/ngữ pháp cơ bản mỗi ngày với Tiếng Anh, và luyện dàn ý 3 đoạn nghị luận xã hội mỗi tuần với Văn. Đều đặn quan trọng hơn học dồn em nhé.',
  'replied',
  true,
  '2026-12-23 13:00:00+07',
  '2026-12-23 16:30:00+07'
),
(
  'HT-QA6T9',
  'Một thành viên tổ 2',
  'Góp ý hoạt động lớp 12A8',
  'Cô ơi, kỳ tới lớp mình có thể tổ chức một buổi chia sẻ nhỏ kiểu "Tâm sự cuối cấp" hoặc học nhóm chéo các môn để các bạn yếu hơn được hỗ trợ thêm không ạ?',
  'normal',
  'Ý tưởng rất hay và ý nghĩa! Cô sẽ trao đổi thêm với Ban cán sự lớp để sắp xếp một tiết sinh hoạt cuối tuần làm buổi "đôi bạn cùng tiến" và chia sẻ kinh nghiệm ôn thi. Cảm ơn em đã chủ động đóng góp cho tập thể 12A8 nhé.',
  'replied',
  true,
  '2026-12-22 10:40:00+07',
  '2026-12-22 15:05:00+07'
),
(
  'HT-QA7V2',
  'Ẩn danh',
  'Gia đình & chia sẻ cá nhân',
  'Mỗi lần em bị điểm kém là về nhà không dám nói thật vì sợ bố mẹ thất vọng. Em thấy khá áp lực mỗi khi gần đến buổi họp phụ huynh.',
  'urgent',
  'Cảm giác sợ làm người thân buồn là điều rất bình thường. Khi chia sẻ kết quả chưa tốt, em có thể nói kèm nguyên nhân và cách em dự định cải thiện trong thời gian tới. Sự trung thực và thái độ cầu tiến thường giúp bố mẹ lắng nghe và đồng hành nhẹ nhàng hơn em nghĩ đấy.',
  'replied',
  true,
  '2026-12-21 17:15:00+07',
  '2026-12-21 21:00:00+07'
),
(
  'HT-QA8W3',
  'Hải Đăng 12A8',
  'Hướng nghiệp & chọn ngành',
  'Em có nên thi đánh giá năng lực của các trường đại học hay chỉ tập trung hoàn toàn vào kỳ thi tốt nghiệp THPT thôi ạ?',
  'normal',
  'Nếu sức học của em ổn và có thêm thời gian, việc thi thử hoặc đăng ký 1 đợt đánh giá năng lực sẽ giúp em mở rộng thêm cơ hội xét tuyển. Tuy nhiên, kiến thức nền vẫn bám sát chương trình THPT, nên em hãy lấy kỳ thi tốt nghiệp làm trục chính để tránh bị phân tán nhé.',
  'replied',
  true,
  '2026-12-20 14:00:00+07',
  '2026-12-20 18:15:00+07'
),
(
  'HT-QA9X5',
  'Trà sữa ít đường',
  'Tình bạn & tập thể lớp',
  'Cuối cấp rồi nên em hơi tiếc khi chưa có nhiều kỷ niệm chung với cả lớp. Nhờ cô và ban truyền thông lưu thêm thật nhiều ảnh tự nhiên của lớp mình lên web nhé ạ!',
  'normal',
  'Cô nghe mà thấy ấm lòng quá! Cô đã nhắn Ban truyền thông lớp 12A8 tăng cường chụp lại những khoảnh khắc đời thường trong giờ ra chơi, tiết học nhóm và các buổi ngoại khóa để cập nhật thường xuyên lên mục Hoạt động lớp cho cả nhà cùng lưu giữ.',
  'replied',
  true,
  '2026-12-19 15:10:00+07',
  '2026-12-19 19:30:00+07'
),
(
  'HT-QB2Y4',
  'Bút bi xanh',
  'Góp ý hoạt động lớp 12A8',
  'Mục Video tự học trên web rất tiện ạ, em mong thầy cô cập nhật thêm vài video chữa đề ngắn khoảng 10–15 phút để bọn em tranh thủ xem lại vào buổi tối.',
  'normal',
  'Cảm ơn góp ý rất thực tế của em! Các video ngắn gọn đi thẳng vào dạng bài thường gặp đúng là dễ ôn và đỡ ngợp hơn. Cô sẽ cùng các thầy cô bộ môn chọn lọc và đăng dần các clip chữa đề ngắn 10–15 phút lên mục Video tự học trong thời gian tới.',
  'replied',
  true,
  '2026-12-18 14:25:00+07',
  '2026-12-18 17:40:00+07'
),
(
  'HT-QB3Z6',
  'Ẩn danh',
  'Khác',
  'Em chỉ muốn gửi lời cảm ơn cô và các bạn vì đã làm ra góc tư vấn này. Đọc chia sẻ của mọi người xong em thấy nhẹ lòng hơn hẳn vì biết mình không cô đơn.',
  'normal',
  'Cảm ơn em thật nhiều vì những lời nhắn dễ thương này. Năm cuối cấp có thể nhiều áp lực, nhưng cả lớp mình luôn đi cùng nhau. Bất cứ khi nào thấy mỏi mệt hoặc cần ai đó lắng nghe, em cứ ghé Góc tư vấn 12A8 nhé!',
  'replied',
  true,
  '2026-12-17 18:00:00+07',
  '2026-12-17 20:50:00+07'
)
on conflict (tracking_code) do update
set severity = excluded.severity;
