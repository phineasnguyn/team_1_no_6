# T4-A12-1 · Xác minh email trên T5

Ngày 21/12/2026 · `release/t5` · Thử nội bộ tại `ba12f0f`, thử SMTP thật tại `9764a24` với cùng mã ứng dụng. Chỉ xác nhận kết quả trên T5. Xem [kế hoạch](../plans/completed/T4-A12-1.md) và [hướng dẫn thử thư riêng](../demo.md).

## Bằng chứng trên máy local

| Kiểm tra | Kết quả | Quan sát |
| --- | --- | --- |
| Tách môi trường | PASS | Hai dự án Compose riêng, mỗi dự án có API và proxy Vue trả `X-Winter-Test: isolated` trước khi thử. Mỗi DB `winter_test` ban đầu có 32 đơn, 17 sản phẩm và 0 dòng giỏ. Mailpit ban đầu trống. DB dành cho thử thư dùng tmpfs. |
| Mất kết nối SMTP | PASS | `node tests/api/mail-failure.mjs` trên API tạm với đích mail nội bộ không có dịch vụ lắng nghe. Đăng ký trả 503 và không giữ user. Admin cấp lại mật khẩu trả 503, cờ yêu cầu và mật khẩu cũ còn hiệu lực. Đơn đã lưu, `mail_sent=false`, vẫn truy xuất và hủy được. |
| Đăng ký qua proxy Vue và mở thư Mailpit | PASS | Một thư tới địa chỉ giả, đúng địa chỉ web và cổng local. Chromium mở liên kết qua Vue, kích hoạt HTTP 200, đăng nhập thành công, dùng lại trả 422. |
| Chuỗi 9 thư Mailpit cho một người mua giả | PASS | Một thư kích hoạt, một thư khi admin duyệt cấp lại mật khẩu, ba xác nhận đặt hàng, hai lần cập nhật đơn và hai lần hủy từ hai vai trò. Đã kiểm đúng người nhận, mã đơn, dòng hàng, tổng, địa chỉ, ghi chú và lịch sử. Yêu cầu quên mật khẩu chưa phát thư. Đăng nhập bằng mật khẩu cũ bị từ chối, dùng mật khẩu mới và đổi lại thành công. |
| Kết nối ra ngoài, chưa đăng nhập | PASS | Từ PHP trong Docker tới `smtp.gmail.com:465`, bắt tay TLS và nhận lời chào SMTP 220. PHPMailer gửi EHLO, nhận 250 và danh sách phương thức xác thực, sau đó QUIT. Chưa chứng minh xác thực, gửi hoặc nhận. |
| Hồi quy trên Mailpit | PASS | `node scripts/check.mjs quick` và `node scripts/check.mjs full` trả 0. Đạt 2 Vitest, 12 kiểm thử quy trình, 124 ca Chromium và các bộ API. `node scripts/verify-checkpoint.mjs T5` xác nhận phạm vi tệp. |

Để kiểm lại, dùng [môi trường QA riêng](windows.md), xác minh DB mẫu và cấu hình Mailpit. Chạy bộ full. Dùng [kịch bản kiểm thư](mailpit-t5.md) với một tài khoản giả mới cho cả ba đơn. Kiểm tra riêng lỗi SMTP bằng API thử tạm nối cùng DB thử, chỉ trên API này ánh xạ tên `mail` về loopback nội bộ không có SMTP lắng nghe. Xác nhận dấu hiệu QA trên API, đặt `API_URL` và `MAIL_FAILURE_API` cùng trỏ tới API tạm trước khi chạy bài thử lỗi.

## Phiếu nghiệm thu SMTP thật

Ngày 21/12/2026, giờ Việt Nam (UTC+7). **9/9 thư vào hộp đến.** PHP tạm thời dùng PHPMailer với SMTP có xác thực và TLS. Hộp gửi và hộp nhận khác nhau. Vue trên máy local dùng API nối cùng CSDL thử. Đã kiểm tra nhãn INBOX của hai thư tài khoản trên Gmail người nhận. Không có thư khớp trước lần chạy này. Khi kết nối Gmail gián đoạn, người nhận trực tiếp xác nhận bảy thư đơn hàng trong hộp đến và nội dung khớp. Đã đối chiếu kết quả gửi của PHP, chủ đơn, số tiền và lịch sử từng đơn qua API. Thời gian ở các dòng đơn hàng là giờ ghi sự kiện trong DB.

Dùng cấu hình riêng ngoài Git, đúng người nhận đã chỉ định và dữ liệu mẫu. Không chạy bộ test tự động trên SMTP thật. Ghi thời gian, SHA, loại thư, thư mục nhận, số thư, trạng thái HTTP và kết quả nghiệp vụ. Không lưu thư gốc, email, liên kết, mật khẩu, mã kích hoạt hoặc trace.

| Màn | Thao tác và bằng chứng cần có | Kết quả |
| --- | --- | --- |
| 12–13 | 15:41:25 · Một thư kích hoạt trong hộp đến. Tên hiển thị, thời hạn 24 giờ và địa chỉ Vue local đúng. Trước kích hoạt, đăng nhập trả 403. Chromium mở liên kết từ thư, Vue báo thành công, API trả 200. Đăng nhập thành công, dùng lại liên kết trả 422. MySQL xác nhận trạng thái 1, mã đã xóa và thời hạn NULL. | PASS |
| 11 | 15:42:08 · Yêu cầu quên mật khẩu bật cờ, chưa có thư mới. Admin duyệt, có một thư cấp lại. Cờ đã xóa, mật khẩu cũ trả 401. Người nhận đăng nhập bằng mật khẩu tạm và đổi ngay trên máy. Đã kiểm tra session_version tăng từ 1 lên 2 và đăng nhập lại thành công. | PASS |
| 17 | 15:46:33, 15:47:07 và 15:47:22 · Ba đơn mới, mỗi đơn một xác nhận, một Áo thun Essential, tổng 390.000 đ, địa chỉ giả. | PASS |
| 09 | 15:46:51 và 15:47:01 · Đơn đầu có hai thông báo đang giao và đã giao, lịch sử 1 → 2 → 3. | PASS |
| 09, 18 | 15:47:14 và 15:47:29 · Hai đơn còn lại có một thư hủy mỗi đơn. Lịch sử 1 → 9 và lý do đúng, cancelled_by lần lượt là 2 (cửa hàng) và 1 (người mua chọn Đặt nhầm). | PASS |
| Khôi phục | 15:48 · Tiến trình SMTP thật đã dừng, cổng thử không còn lắng nghe. PHP chính chỉ dùng Mailpit, không có tài khoản SMTP. API và proxy Vue trả dấu hiệu QA. Đăng ký mới nhận một thư nội bộ, kích hoạt 200, đăng nhập thành công, dùng lại trả 422. | PASS |

Nếu chưa nhận được thư đầu tiên, dừng gửi tiếp và đối chiếu lỗi đã che dữ liệu. Không dùng đơn seed cho thử thư thật. Ghi riêng trường hợp thư nằm trong thư rác.

## Review và tự giải thích

`code_reviewer` và `qa_tester` đã rà tĩnh luồng gửi và tiêu chí. Địa chỉ lấy từ tài khoản, đơn hoặc dữ liệu đăng ký. Kiểm tra người nhận trước mỗi thao tác. Không dùng thư trong mục Đã gửi làm bằng chứng duy nhất. Chỉ người chạy thử xác minh được kết quả chuyển phát.

1. Vì sao SMTP trả 220 vẫn chưa chứng minh người nhận có thư?
2. Tại sao lỗi gửi thư làm hoàn tác đăng ký nhưng vẫn giữ đơn đã đặt?
