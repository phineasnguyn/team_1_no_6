# VPS-03 · Nghiệm thu triển khai kín T5.4

Ngày 27/12/2026. Mã ứng dụng `checkpoint-t5.4` tại `f6145f4`, bộ dựng tại `aadfbb0`. [Quy trình dựng thử](VPS-02.md). Thông tin quản trị, tài khoản và vị trí bản sao được lưu riêng ngoài Git.

## Trước khi dựng

1. Đối chiếu máy, trạng thái ứng dụng hiện hữu, cổng, tên image và ID, project, volume, mạng, dung lượng và RAM khả dụng. Lưu mốc ID, thời điểm khởi động, số lần khởi động lại và cờ OOM của từng container. Kiểm tra HTTPS bằng đúng hostname, chứng chỉ và tuyến nội bộ.
2. Kiểm bản sao trước đó, đối chiếu thời điểm thay đổi dữ liệu. Lần này bản cũ có checksum đúng nhưng không bao phủ tệp mới. Tạo bản sao mới giới hạn quyền, gồm PostgreSQL, roles, tệp ứng dụng, cấu hình, chứng chỉ và image. Lưu riêng bên ngoài repo. Kiểm checksum, khôi phục DB vào PostgreSQL cùng phiên bản trong container không có mạng, đối chiếu số hàng từng bảng và so sánh ảnh, cấu hình vừa giải nén với bản lưu. Gỡ môi trường khôi phục sau kiểm tra.
3. Chỉ chuyển gói Docker đã thử tại local và đúng Compose, SQL 01–06. Kiểm checksum đầu nhận, so ID bốn image, kiến trúc, digest, cấu hình đã render sau khi che mật khẩu. Không build trên máy chung. Dùng project riêng, không sửa proxy hiện hữu, DNS, firewall hoặc chứng chỉ.

## Dựng và tự thử

- Tạo thư mục riêng quyền 0700, tệp bí mật 0600. Sáu tệp SQL mẫu trong thư mục riêng phải đọc được bởi UID mysql bên trong container qua bind mount chỉ đọc. Xác nhận bằng `test -r` dưới đúng UID. Không mở quyền cả cây thư mục.
- Khởi động riêng db, mail, api bằng Compose với `--no-build --pull never --wait`. Lần đầu MySQL từ chối đọc SQL do tệp được giải nén với quyền 0600. Đã dừng đúng project, xác nhận DB demo có 0 bảng, chỉ chỉnh quyền đọc sáu SQL mẫu và nạp đúng thứ tự trên DB trống. Nếu đã có bảng, dừng kiểm tra dữ liệu, không tự chạy lại seed.
- Đổi mật khẩu năm tài khoản mẫu trong một transaction bằng Argon2id, kiểm mật khẩu cũ bị từ chối rồi mới bật web. Chỉ Nginx công bố cổng trên loopback. Web phục vụ Vue và chuyển /api/ tới PHP. PHP truy cập MySQL và Mailpit trên mạng nội bộ riêng.
- Dùng phiên SSH đã xác minh để thử từ host. Xác minh GET trang gốc, JS, CSS, /api/session.php, hai trang sản phẩm và từng ảnh. Với Origin sai phải nhận 403, Host sai 421, thiếu CSRF 403, mật khẩu cũ 401. Đăng nhập và đăng xuất hai vai trò bằng phiên thử riêng. Không in cookie, mật khẩu hoặc token.
- Giám sát ứng dụng cũ trong khi dựng. Dừng demo trước nếu ứng dụng cũ suy giảm, có OOM, 5xx, tài nguyên cạn hoặc thay đổi ngoài dự kiến. Dừng web trước, sau đó dùng `docker compose down` với đúng tên project, tệp Compose và env đã xác minh. Không dùng `-v` hoặc dọn Docker toàn hệ thống. So trạng thái và HTTPS ứng dụng cũ với mốc ban đầu. Không tự ghi đè dữ liệu của ứng dụng cũ.

## Kết quả

| Nhóm | Bằng chứng |
| --- | --- |
| Bản dự phòng | Đạt 11 checksum, số dòng khớp 22 bảng, kiểm lại 15 tệp ảnh và cấu hình trong môi trường tách mạng |
| Hạ tầng | Bốn service healthy, ba volume riêng, hai mạng nội bộ và mạng web riêng, không xuất bản DB, API, Mailpit |
| Dữ liệu | PHP 8.6.0 có PDO MySQL, mbstring, Argon2id. MySQL 8.4.13 +07:00. 17 sản phẩm, 16 công khai, 34 dòng cỡ khớp tồn, 32 đơn, 32 chi tiết, 90 lịch sử |
| HTTP | Hai lượt trước và sau dựng lại đạt 16 ID riêng và 16 JPEG riêng, phiên, CSRF, từ chối mật khẩu cũ, đăng nhập và đăng xuất admin/user. Kiểm Host, Origin, tuyến lỗi và assets |
| Dựng lại | Giữ 3 volume, đối chiếu UUID DB, dấu kiểm của mật khẩu đã đổi và số bản ghi. Không chạy lại SQL. Nginx kiểm cú pháp đạt. Mailpit nội bộ nhận thêm đúng 1 thư tổng hợp |
| Ứng dụng cũ | HTTPS trang đăng nhập trả 200 trước, trong và sau. ID, thời điểm khởi động và số lần restart của 4 container giữ nguyên. 3 healthy, 1 running. Không thấy OOM trong các lần đo |

Bản sao nằm cùng máy, chưa phòng trường hợp mất ổ đĩa. Sao lưu nóng DB và tệp riêng rẽ, chưa có snapshot nguyên tử chung. Chưa phục hồi toàn bộ VM hay chuyển lưu lượng thật. Không kiểm thử tải, đăng nhập vào dự án cũ hoặc giám sát liên tục mọi yêu cầu. Chưa công khai demo, cấu hình TLS mới, bật xác thực người xem, nhập bộ 100 món hay chạy ma trận 18 màn hình. Các bước này thuộc giai đoạn sau.
