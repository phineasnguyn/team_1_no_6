# VPS-04 · HTTPS và xác thực trước khi vào cửa hàng

Ngày 27/12/2026. Ứng dụng T5.4, dữ liệu thử 16 món công khai. Hồ sơ quản trị, đường dẫn máy chủ và thông tin đăng nhập lưu riêng ngoài Git. [Bước chuẩn bị trước đó](VPS-03.md).

## Thiết kế

Nginx đang phục vụ ứng dụng cũ chọn máy chủ ảo theo tên miền TLS. Máy chủ mặc định giữ nguyên. Máy chủ mới đối chiếu SNI và Host, yêu cầu tài khoản khách mời qua HTTP Basic trên HTTPS cho mọi đường dẫn. Sau khi xác thực, proxy loại bỏ Authorization trước khi chuyển yêu cầu qua một mạng Docker nội bộ chỉ gồm hai đầu web. DNS nội bộ dùng alias riêng, tra khi có yêu cầu. Các cổng backend, MySQL và Mailpit không công bố ra host. Cổng loopback của VPS-03 đã được gỡ.

Nginx của demo phục vụ Vue và chuyển /api/ tới PHP. Origin trình duyệt và APP_URL cùng dùng HTTPS. Cookie WINTER54DEMO đặt Secure, HttpOnly, SameSite=Lax, Path=/api/. Lớp khách mời không cấp quyền admin hoặc user. Phiên đăng nhập và kiểm tra CSRF vẫn do PHP quản lý. Khi PHP trả 401 do sai tài khoản, trình duyệt cần nhận JSON mà không có yêu cầu Basic mới.

## Trình tự vận hành

1. Xác minh mốc bảo vệ của VPS-03 và trạng thái ứng dụng cũ. Sao lưu cấu hình đang dùng, kiểm checksum, ghi nhận chứng chỉ và nội dung trang đăng nhập cũ. Chuẩn bị đường hoàn tác trước thay đổi chung.
2. Cấp chứng chỉ riêng với DNS-01, đối chiếu hai DNS có thẩm quyền và hai bộ phân giải công cộng. Gỡ đúng TXT tạm sau xác minh. Chưa trỏ A ở giai đoạn này.
3. Dựng bản sao Nginx cùng image trên mạng thử tách biệt, mount chứng chỉ và cấu hình chỉ đọc. Kiểm tra hai tên miền và xác thực. So sánh Compose sau render. Dự án cũ chỉ bổ sung hai mount và kết nối mạng ở web. Không gắn vào backend hoặc DB cũ.
4. Cập nhật riêng web và API demo, giữ volume. Thử cấu hình với nginx -t. Nạp nhẹ Nginx đang chạy, giữ nguyên container. Xác nhận qua TLS bằng địa chỉ chỉ định trước khi thêm bản ghi A. Không đổi tên miền cũ.
5. Kiểm tra HTTPS qua DNS công khai, cấu hình gia hạn HTTP-01 standalone bằng Certbot. Cổng 80 dành cho xác minh khi gia hạn, không có chuyển hướng HTTP thường trực. Hook mới giới hạn theo lineage, thử nạp và đối chiếu chứng chỉ. Giữ mạng ngoài dùng chung của hai đầu web kể cả khi tắt demo.

## Các phép thử và kết quả

| Trường hợp | Kết quả |
| --- | --- |
| Tên cũ | HTTPS 200 trong 25/25 yêu cầu khi reload, nội dung đăng nhập và chứng chỉ cũ khớp mốc, bốn container không đổi ID, thời gian khởi động hay bộ đếm restart |
| Trước khi có quyền | Thiếu hoặc sai mật khẩu đều 401 với Basic challenge cho trang, JS, CSS, API và ảnh. SNI cũ cùng Host mới trả 421 trên bản sao |
| Đã qua lớp ngoài | Trang, tài nguyên tĩnh, 16 ID và 16 ảnh riêng biệt, hai trang 10 + 6. Host sai 421, Origin dev 403, thiếu CSRF 403, mật khẩu mẫu 401 JSON, đăng nhập và đăng xuất hai vai trò thành công |
| Truy cập bên ngoài | Windows xác minh TLS với DNS thật, thử chưa đăng nhập và đã xác thực. Chromium 1400 × 920 và 390 × 844 hiển thị ảnh, không tràn ngang, không lỗi JavaScript trong lượt kiểm trang chủ |
| Gia hạn | Certbot reconfigure thành công. Dry run đúng chứng chỉ qua HTTP-01, chạy deploy hook và đối chiếu lại TLS cũ, timer active |
| Cô lập | Bốn dịch vụ demo healthy. Không công bố cổng ứng dụng, không còn container thử. Chỉ hai đầu web tham gia mạng chia sẻ |

## Tự kiểm và hoàn tác

Dùng cửa sổ riêng tư mới. Hủy hộp thoại xác thực để kiểm 401 và thử đường dẫn ảnh hoặc API trực tiếp. Sau đó nhập tài khoản khách mời và thử đăng nhập ứng dụng. Đóng mọi cửa sổ riêng tư của phiên sau khi trình diễn. Không chia sẻ tài khoản quản trị, không đưa mật khẩu vào URL.

Nếu phát hiện rò quyền, dừng web demo. Nếu ứng dụng cũ bị ảnh hưởng, ưu tiên phục hồi proxy theo hồ sơ quản trị, xác minh cấu hình trước reload và kiểm lại trang đăng nhập cũ. Khi rút tên miền, tính đến thời gian cache của bản ghi A để tránh gửi khách vào máy chủ mặc định. Không xóa volume hay dọn mạng chung.

Giới hạn của lần kiểm tra gồm chưa đến kỳ gia hạn thật, chưa cưỡng bức tạo lại proxy cũ và chưa thử tải. Đã thử cấu hình dùng khi tạo lại trên container riêng. Chưa nhập bộ 100 sản phẩm, chưa chạy toàn bộ ma trận 18 màn hình ở bước này.
