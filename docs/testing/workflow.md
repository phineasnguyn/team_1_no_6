# Biên bản OPS-001 · 14/12/2026

Nhánh development/t5, nền checkpoint-t5 tại 4afe3fc. [Kế hoạch đã đóng](../plans/completed/OPS-001.md) chứa thời điểm và dấu vân tay của bộ full. Mã ứng dụng và nhánh nộp được giữ nguyên.

## Kết quả tại máy

| Phép kiểm tra | Kết quả thực tế |
| --- | --- |
| Cài hook, git hook run pre-commit và git diff --cached --check | PASS. core.hooksPath riêng trong Git của repo. Năm tệp .githooks được stage với mode 100755. |
| node --test tests/workflow/gates.test.mjs | PASS 7/7 nhóm. Các thao tác commit và push trong test diễn ra trong repo tạm và remote trên đĩa. |
| actionlint 1.7.12, kiểm tra cấu trúc ba SKILL.md | PASS. Chỉ xác minh cấu hình và cấu trúc. |
| node scripts/check.mjs quick | PASS. PHPCS, ESLint, Prettier, Vitest 2/2 và Vite build. |
| node scripts/task.mjs finish OPS-001 full | PASS. Bao gồm quick, 7 nhóm kiểm tra quy trình, API T2, Playwright 6/6, tài khoản, báo cáo và giao dịch. Kế hoạch chuyển từ doing sang done, nhật ký tiến độ được ghi tự động. |
| node scripts/verify-checkpoint.mjs T5 | PASS kiểm tra tệp và mã mục. Chưa có quyết định nộp. |

Docker Desktop dùng project riêng, DB winter_test khởi tạo từ SQL 01–04, PHP 8.6.0, MySQL 8.4.13, Node 26.14.0, Chromium 160 và Mailpit nội bộ. Đã thử đăng ký, kích hoạt và khôi phục tài khoản, danh mục, ảnh sản phẩm, đặt rồi hủy đơn, báo cáo, hồ sơ trên di động. Kiểm tra song song xác nhận chỉ một người mua được chiếc cuối, kho được hoàn một lần, thiếu kho giữ nguyên giỏ và số lượng, lịch sử phù hợp trạng thái cuối.

## Các ca phải bị chặn

- Phạm vi sai, đường dẫn riêng, mã việc không tồn tại, nhiều việc doing hoặc thay đổi mã thiếu nhật ký.
- JavaScript đã stage sai cú pháp dù tệp đang mở đã được sửa. Ca ngược lại vẫn commit đúng bản đã chọn.
- Đóng việc thiếu tiêu chí hoặc test lỗi. Đường dẫn đặt hàng thiếu full hoặc thiếu Review.
- Đổi nhãn quick thành full, sửa mã sau khi thử, tiêu đề commit sai mã.
- Commit thiếu kế hoạch khi kiểm lại lịch sử, đẩy lên main sai mốc, còn doing hoặc từng thêm rồi gỡ tệp mốc sau.
- Qua sự kiện Codex mô phỏng, thử patch ngoài phạm vi và Stop khi thiếu cập nhật. Không lặp yêu cầu tiếp tục.

## Tái hiện

Chạy các lệnh tại [hướng dẫn](../learning/quality-gates.md) trên nhánh có thay đổi này. Dùng `node scripts/check.mjs full` trên [môi trường mới](../../README.md) để kiểm tra lại mà không đóng thêm việc. Khi đang ở commit OPS-001, `node scripts/gate.mjs range HEAD~1 HEAD development/t5` phải qua. Lệnh `node scripts/gate.mjs range main HEAD main` phải từ chối nếu main còn ở T2. Không có lệnh nào trong hai lệnh này gửi dữ liệu ra ngoài.

## Chưa xác minh

- NOT RUN với hook Codex qua phiên giao diện đã duyệt. Đã thử bằng dữ liệu sự kiện giả.
- NOT RUN với GitHub Actions phiên bản mới trên máy chủ và bảo vệ nhánh từ xa. Không push bài.
- NOT RUN với SMTP bên ngoài. Mailpit chỉ xác nhận thư đến máy chủ thử.

## Tự kiểm tra

1. Vì sao hook phải đọc index thay vì chỉ đọc tệp đang mở? Git có thể lưu một phần thay đổi của tệp, phần còn lại chưa được chọn.
2. Vì sao cần CI nếu đã có hook? Mỗi bản clone có cấu hình riêng. Kiểm tra lại trên môi trường sạch giúp phát hiện commit không qua hook và khác biệt giữa các máy.
