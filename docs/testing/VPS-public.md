# Mở trang demo công khai · OPS-052

Ngày 27/12/2026. Thay phần yêu cầu Basic trong [VPS-04](VPS-04.md) và phạm vi ảnh của [VPS-05](VPS-05.md) cho máy demo đã triển khai. Giữ HTTPS, noindex, kiểm tra Host/SNI, Origin, CSRF, session và vai trò PHP. Noindex không ngăn tải ảnh. Chủ dự án xác nhận quyền công khai cả bộ ảnh. Chỉ dùng dữ liệu giả. Chưa có avatar tài khoản tại thời điểm mở. Mọi tệp ảnh phục vụ tại URL trực tiếp phải được phép công khai. Khi cần thu hồi phải gỡ cả tệp do web phục vụ.

## Cấu hình

Chỉ áp dụng giới hạn ở virtual host demo trên proxy đầu tiên. Dùng địa chỉ TCP thay vì tin X-Forwarded-For do khách gửi. Chỉ nhận đường dẫn web, tài nguyên, ảnh và các endpoint đã liệt kê. Cập nhật danh sách khi thêm endpoint. Không mở cổng PHP, DB hoặc Mailpit. Không có SMTP gửi ra ngoài, khách chưa tự nhận được thư kích hoạt hoặc cấp lại mật khẩu. Kiểm tra định kỳ dung lượng, hộp thư và lượng tài khoản chờ.

| Phạm vi | Tốc độ theo IP | Số yêu cầu vượt tốc độ cho phép tức thời | Tốc độ chung |
| --- | --- | --- | --- |
| Đăng nhập | 10/phút | 7 | 2/giây, burst 12 |
| Đăng ký, quên mật khẩu và kích hoạt cộng lại | 3/phút | 4 | 12/phút, burst 10 |
| API PHP | 10/giây | 35 | Theo kết nối |
| Web gồm ảnh | 40/giây | 120 | Theo kết nối |

Giới hạn 30 kết nối đang xử lý mỗi IP và 100 toàn tên miền. Khi vượt ngưỡng trả 429. Người dùng chung mạng trường có thể cùng chịu hạn mức. Tham khảo [Nginx limit_req](https://nginx.org/en/docs/http/ngx_http_limit_req_module.html) và [nạp cấu hình](https://nginx.org/en/docs/control.html).

## Nghiệm thu

- Trước thay đổi, trang gốc trả 401. Xác minh cả năm tài khoản có mật khẩu riêng khớp hồ sơ chủ dự án. Không đổi lại các mật khẩu đã thay khi dựng VPS. Không có token kích hoạt hay yêu cầu reset tồn.
- Thử bản sao proxy cùng image, không công bố cổng. Giữ hai cấu hình và checksum riêng. POST thiếu CSRF trả 403 rồi 429 khi vượt ngưỡng dù thay query và X-Forwarded-For. Đăng nhập lại sau khi hồi hạn mức. Thu hồi phiên có danh tính trong container PHP demo, xác nhận phiên admin thử mất quyền. Gỡ bản sao.
- nginx -t đạt trước khi nạp nhẹ. Trang cũ 24/24 lần trả 200, khớp HTML, chứng chỉ, ID và thời điểm khởi động. Không đổi backend, dữ liệu nghiệp vụ hay mạng dùng chung.
- Trên tên miền thật, khách nhận 200 ở web, ảnh và danh mục. API quản trị và đơn cá nhân trả 401 JSON. Chặn Origin dev, đường dẫn nội bộ và thiếu CSRF. Đăng nhập và đăng xuất admin đạt. Đối chiếu 100 sản phẩm, 103 SHA-256, 10 truy vấn. Chromium kiểm 10 và 5 trang, Atlas, nhiệt độ. Chromium, Firefox và WebKit kiểm 3 banner ở 390/739/740/1440 px, mở chi tiết và ảnh thay thế.
- Chưa thử tải, SMTP thật, kiểm thử ghi đơn trên VPS hoặc chạy lại toàn bộ E2E. Khi cần đóng, khôi phục riêng cấu hình có Basic đã lưu ở cả host và proxy theo hồ sơ vận hành riêng, kiểm nginx -t trước reload, thử lại cả hai tên miền. Không dừng proxy chung.
