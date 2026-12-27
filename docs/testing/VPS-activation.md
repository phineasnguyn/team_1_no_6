# OPS-054 · Đăng ký tài khoản trên website public

Ngày 27/12/2026, nối tiếp [kiểm tra SMTP](VPS-smtp.md). Dùng một địa chỉ phụ của hộp thư được chỉ định, tên thử duy nhất, mật khẩu ngẫu nhiên và không tải ảnh. Không truy vấn nội dung token. Không lưu ảnh chụp, trace, URL thư hoặc thông tin tài khoản vào Git.

## Trước kích hoạt

- PASS cả năm dịch vụ hoạt động, chưa có địa chỉ thử. Ghi dấu kiểm dữ liệu hiện hữu gồm admin, user, danh mục, sản phẩm và cỡ, giỏ, đơn, chi tiết và lịch sử. Chỉ loại đúng địa chỉ mới khỏi dấu kiểm. Mốc ban đầu gồm 4 user, 32 đơn, 100 sản phẩm hiển thị.
- PASS Chromium trên tên miền HTTPS thật, xem trước trả 200 và che mật khẩu, đăng ký trả 200 và có thông báo 24 giờ. Dịch vụ ghi nhận một thư được Gmail chấp nhận.
- PASS trạng thái chờ, mã dài 64 ký tự, hạn 86400 giây. Đăng nhập đúng mật khẩu nhận 403, có thông báo chưa kích hoạt và phiên không có người dùng. Dữ liệu cũ khớp mốc.

## Sau kích hoạt

- PASS chủ hộp thư xác nhận lần mở đầu thành công, mở lại cùng liên kết báo không hợp lệ hoặc đã sử dụng. Trên VPS, status chuyển từ 0 sang 1, mã rỗng và thời hạn về NULL.
- PASS đăng nhập qua Chromium nhận 200, đúng tài khoản và vai trò user. Mở hồ sơ được, API đơn cá nhân trả 200. Truy cập trực tiếp /admin/users trong Vue chuyển tới /login. GET /api/admin/users.php trả 403.
- PASS gửi yêu cầu đăng xuất thiếu CSRF bị từ chối 403 và phiên vẫn còn. Dùng nút Đăng xuất trả 200, phiên không còn actor, API đơn cá nhân trả 401 và đường dẫn hồ sơ chuyển về đăng nhập.
- PASS đối chiếu ID, email, tên, trạng thái và không có ảnh, giỏ hay đơn. Xóa đúng một tài khoản qua API quản trị có CSRF, xác minh không còn kết quả và đăng xuất admin. Đăng nhập lại bằng thông tin cũ trả 401, không cấp phiên. Đã gỡ mật khẩu mã hóa và kịch bản thử tạm trên Windows.
- PASS dấu kiểm dữ liệu và định danh, thời điểm khởi động, bộ đếm restart của cả năm dịch vụ khớp ban đầu. Có 4 user, 32 đơn và 100 sản phẩm hiển thị. Dự án bên cạnh giữ HTML, chứng chỉ, trạng thái và HTTP 200. Không đổi cấu hình. Không đặt lại bộ đếm ID, không xóa thư trong hộp người nhận hoặc lịch sử hạn mức gửi.

Phạm vi chỉ gồm vòng đời tài khoản trên website công khai. Không chạy lại toàn bộ 18 màn hình, tạo đơn hoặc thử tải.
