---
name: verify-checkpoint
description: Đối chiếu phạm vi và xác minh bằng chứng nghiệm thu Mini Shop ở T2, T4 hoặc T5. Dùng trước bàn giao hoặc khi tiếp quản dự án.
---

Đọc git status -sb, git log -5, docs/progress.md và docs/requirements/checkpoints.md. Trên nhánh có bộ kiểm tra, xem node scripts/task.mjs list, docs/requirements/submission.txt và kết quả node scripts/gate.mjs range BASE HEAD NHÁNH_ĐÍCH. Thay BASE bằng commit gốc. So sánh nhánh sẽ nộp với mã yêu cầu. Phân biệt nhánh phát triển và bản đã đẩy. Chỉ đọc nếu nhiệm vụ là kiểm tra tiếp quản.

Chạy node scripts/verify-checkpoint.mjs với tên mốc. Đây là phép kiểm tra tệp và mã mục. Đối chiếu tiếp màn hình, SQL, test chức năng và tài liệu. Chạy node scripts/check.mjs quick. Để chạy full, dùng DB thử độc lập khởi tạo mới, SMTP nội bộ và TEST_DB=isolated theo README. Không đặt biến chỉ để vượt điều kiện.

Báo PASS, FAIL hoặc NOT RUN theo bằng chứng. Ghi lại commit, lỗi còn mở, mốc nào có thể bàn giao và bước tiếp theo. Không tự push, tạo đường hầm, nộp bài hoặc gửi email thật.
