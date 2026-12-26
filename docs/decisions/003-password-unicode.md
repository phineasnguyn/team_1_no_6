# 003 · Mật khẩu Unicode trên T5.3

Ngày 27/12/2026 · [T4-A12-5](../plans/completed/T4-A12-5.md) · No01, No11, No12 và No14.

## Quyết định

- Mật khẩu đăng ký hoặc đổi ở hồ sơ cần 8–32 điểm mã Unicode, có chữ và chữ số, không chứa NUL. So sánh nguyên chuỗi, kể cả khoảng trắng ở hai đầu. Không chuẩn hóa hoặc cắt trước khi lưu. PHP quyết định tính hợp lệ.
- Đăng ký, cấp lại và đổi mật khẩu đều gọi `hashPassword` với Argon2id của PHP. Cột VARCHAR(255) hiện có đủ chỗ. Không chuyển đổi hàng loạt, không đặt lại mật khẩu khi nâng cấp. [Tài liệu PHP về password_hash](https://www.php.net/manual/en/function.password-hash.php) mô tả giới hạn 72 byte của bcrypt và thông tin thuật toán lưu kèm giá trị băm.
- Xác minh bằng [password_verify](https://www.php.net/manual/en/function.password-verify.php). Tài khoản bcrypt cũ vẫn đăng nhập theo quy tắc cũ, từ chối chuỗi dài hơn 72 byte. Với dữ liệu Argon2id kiểm tra toàn bộ mật khẩu. Người dùng cũ chuyển sang định dạng mới khi đổi mật khẩu hoặc được cấp lại.
- Không thay quyền, phiên, CSRF, giao dịch lưu người dùng và xử lý lỗi gửi thư.

## Triển khai và hoàn tác

Kiểm tra mọi PHP worker trước khi cho phép ghi mật khẩu. Trong Docker chạy `docker compose exec -T api php -r 'print_r(password_algos());'`. Nếu chạy trực tiếp dùng `php -r 'print_r(password_algos());'`. Danh sách phải có `argon2id`. Kiểm tra cả PHP phục vụ HTTP nếu dùng cấu hình khác CLI.

Nâng cấp đồng bộ API trước khi nhận đăng ký. Giữ bản sao dữ liệu theo quy trình vận hành. Không cần chạy SQL. Nếu phải hoàn tác sau khi đã có người dùng mới, giữ chức năng xác minh tương thích của T5.3 trên mọi máy, kể cả lúc hoàn tác giao diện. T5.2 từ chối mật khẩu dài hơn 72 byte ngay trước khi xác minh. Không phục hồi DB cũ đè lên tài khoản hoặc đơn hàng mới.

## Kiểm tra

Từ thư mục gốc trên PowerShell với Docker, chạy `Get-Content -Raw -Encoding utf8 tests/api/password-compat.php | docker compose exec -T api php` (UTF-8 không BOM). Bài thử độc lập này kiểm tra cả bcrypt 72 byte và mật khẩu Unicode 128 byte, không cần tài khoản thật.

Trên QA cô lập theo [hướng dẫn Windows](../testing/windows.md), chạy `node tests/api/accounts.mjs` và nhóm `registration.spec.js` với Mailpit. Kiểm tra tài khoản mẫu cũ, kích hoạt, reset, đổi mật khẩu, khác ký tự cuối, độ dài 7/8/32/33, tiếng Việt, ký tự ngoài BMP, NUL và thu hồi phiên. Đối chiếu mã HTTP và kết quả đăng nhập, không đưa nội dung thư hoặc giá trị băm vào log.
