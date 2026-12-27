# OPS-053 · Thư thật cho VPS

Thay phần Mailpit dành cho địa chỉ thật trong [hồ sơ mở public](VPS-public.md). Chỉ áp dụng cho bản demo có HTTPS đã nghiệm thu. Local và CI vẫn dùng Mailpit.

## Vận hành

- Dùng [override](../../deploy/demo/smtp/override.yaml) sau các cấu hình demo trong thư mục release ngoài repo. Kiểm cấu hình hợp nhất bằng compose config -q, so sánh các dịch vụ khác trước khi áp dụng. Không ghi config đầy đủ ra log. Kiểm image API và bản gốc mail.php tương ứng trước khi nâng cấp. Dịch vụ gửi dùng lại PHPMailer từ image gốc, API gắn client.php chỉ đọc thay cho app/common/mail.php.
- Bên cạnh release tạo thư mục smtp06 do root quản lý, quyền 0700. code chứa worker.php, policy.php và client.php chỉ đọc. socket và state dành cho UID 33, quyền 0700. gmail.json có hai trường user và password, quyền 0400 UID 33, chỉ gắn vào courier. Truyền qua kênh SSH đã kiểm danh tính từ kho thông tin xác thực của chủ dự án. Không dùng mật khẩu chính. Không lưu bí mật vào repo, biến Compose, đối số, log hay tài liệu. Xem [mật khẩu ứng dụng Google](https://support.google.com/accounts/answer/185833).
- Khởi động riêng courier trước. Container chạy UID 33, hệ thống tệp gốc chỉ đọc, không công bố cổng, không có mạng DB hoặc backend. Worker dùng TLS tới Gmail cổng 465. API chỉ giao tiếp qua Unix socket, giữ kết nối Mailpit cho .test. Không chuyển tiếp thư cũ. Worker kiểm tiêu đề, loại thư xếp hàng quá 5 giây trước khi bắt đầu gửi. Client chờ tối đa 22 giây cho phản hồi. Địa chỉ Gmail gửi hiển thị với người nhận.
- Hạn mức trượt cho các lần thử thật gồm 15 mỗi hộp thư mỗi giờ, 30 toàn hệ thống mỗi giờ và 100 mỗi ngày. Kích hoạt còn bị giới hạn 3/10/50 theo cùng thứ tự. Các biến thể Gmail dấu chấm và dấu cộng được tính chung. State chứa thời gian, dấu băm hộp thư và loại kích hoạt, không lưu nội dung thư. Chỉ chạy một worker. Không xóa state khi khởi động lại.
- Khi cấp lại mật khẩu, khách gửi yêu cầu, admin duyệt rồi hệ thống mới gửi. Theo yêu cầu bài tập, thư chứa mật khẩu mới. Đổi ngay sau khi đăng nhập và không dùng chung mật khẩu. Nếu thư kích hoạt hoặc cấp lại bị từ chối, giao dịch thất bại. Thư đơn gửi sau khi commit, lỗi thư không hủy đơn. Không đặt lại đơn để gửi lại thư.
- Khi lỗi, kiểm tra sức khỏe, bộ đếm và tình trạng SMTP. Socket tồn tại không chứng minh Gmail nhận thư. Chỉ tổng hợp accepted, failed, blocked và error. Nếu mất kết nối sau khi SMTP nhận, đối chiếu trạng thái DB trước khi thử lại. Không có hàng đợi tự thử lại. Khi thay khóa, thay tệp an toàn rồi tạo lại riêng courier để nhận mount mới và kiểm TLS. Thu hồi mật khẩu ứng dụng cũ tại Google khi không cần.
- Hoàn tác bằng cấu hình trước thay đổi đã lưu ngoài Git. Kiểm config rồi tạo lại riêng api với --no-deps --no-build --pull never --wait. Kiểm Mailpit nội bộ, hai tên miền và quyền PHP. Dừng riêng courier khi không còn client. Lưu ý lúc đó email thật không ra ngoài, cần thông báo trước khi cho đăng ký tiếp. Giữ volume, mạng, proxy và dự án bên cạnh.

## Bằng chứng

- Kiểm thử Node cho chính sách và cấu hình demo đạt 5/5. PHPCS PSR-12 và kiểm phạm vi T5 đạt. Đã kiểm cả tiêu đề lạ, chèn header, hạn mức trượt, yêu cầu hết hạn, lưu hạn mức sau restart, quyền socket và rollback khi thiếu socket.
- Chạy model PHP của image trên MySQL tạm biệt lập với seed. Gmail chấp nhận 7 thư thật gồm kích hoạt, mật khẩu sau khi mô phỏng yêu cầu và duyệt, 2 xác nhận, đang giao, đã giao và hủy. Đã kích hoạt bằng token trên bản thử và từ chối dùng lại. Không sử dụng token đó trên website thật. Đã gỡ DB và mạng thử.
- API đang chạy không đọc được tệp Gmail. Thử .test vào Mailpit, kiểm HTTP đăng ký xem trước, quên mật khẩu cho địa chỉ không tồn tại, từ chối token sai, phân quyền, 100 món và TLS. Giữ web, DB, Mailpit và proxy. Dự án cũ giữ ID, chứng chỉ, HTML và 32/32 phản hồi 200.
- Chưa kiểm thử tải, chạy lại full 18 màn hình, giao dịch mua thật hoặc bấm liên kết kích hoạt trong hộp thư trên DB public. Xác nhận SMTP khác với xác nhận thư vào Inbox.

## Xác nhận từ hộp thư nhận thử

Ngày 27/12/2026, chủ hộp thư đã đối chiếu và xác nhận nhận đủ 7/7 thư trong Hộp thư đến, nội dung khớp. Gồm một thư kích hoạt, một thư cấp lại mật khẩu sau duyệt, ba thư cho đơn giao thành công và hai thư cho đơn hủy. Không lưu địa chỉ, liên kết, mật khẩu hay nội dung thư trong hồ sơ.
