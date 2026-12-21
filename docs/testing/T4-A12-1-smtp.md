# T4-A12-1 · Xác minh email trên T5

Ngày 21/12/2026 · `release/t5` tại `ba12f0f` · Chưa đủ bằng chứng thư đến bên ngoài. Kết quả chỉ áp dụng cho bản đã thử. Xem [kế hoạch](../plans/active/T4-A12-1.md) và [hướng dẫn thử thư riêng](../demo.md).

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

Dùng cấu hình riêng ngoài Git, đúng người nhận đã chỉ định và dữ liệu mẫu. Không chạy bộ test tự động trên SMTP thật. Ghi thời gian, SHA, loại thư, thư mục nhận, số thư, trạng thái HTTP và kết quả nghiệp vụ. Không lưu thư gốc, email, liên kết, mật khẩu, mã kích hoạt hoặc trace.

| Màn | Thao tác và bằng chứng cần có | Kết quả |
| --- | --- | --- |
| 12–13 | Đăng ký, nhận đúng một thư trong hộp đến hoặc thư rác. Chỉ thấy thư đã gửi chưa đủ. Kiểm tra đúng địa chỉ local trước khi mở. Kích hoạt một lần, đăng nhập và dùng lại liên kết nhận 422. | NOT RUN |
| 11 | Yêu cầu quên mật khẩu chưa gửi thư. Admin duyệt cho đúng tài khoản thử. Một thư đến, mật khẩu mới dùng được, mật khẩu cũ bị từ chối. Đổi ngay mật khẩu thử. | NOT RUN |
| 17 | Tạo đơn bằng chính tài khoản thử. Đối chiếu mã đơn, sản phẩm, số lượng, giá, tổng và địa chỉ giả. | NOT RUN |
| 09 | Dùng đơn vừa tạo để chuyển sang đang giao rồi đã giao. Từng thư khớp trạng thái và ghi chú của sự kiện tương ứng. | NOT RUN |
| 09, 18 | Tạo hai đơn khác của tài khoản thử. Admin hủy một đơn, người mua hủy đơn còn lại. Đối chiếu thư theo mã đơn và lý do. | NOT RUN |
| Khôi phục | Kể cả khi thử lỗi, gỡ cấu hình gửi thật, xác nhận lại Mailpit bằng một thư mới và kiểm tra không còn thông tin xác thực trong môi trường thử. | NOT RUN |

Nếu chưa nhận được thư đầu tiên, dừng gửi tiếp và đối chiếu lỗi đã che dữ liệu. Không dùng đơn seed cho thử thư thật. Ghi riêng trường hợp thư nằm trong thư rác.

## Review và tự giải thích

`code_reviewer` và `qa_tester` đã rà tĩnh luồng gửi và tiêu chí. Địa chỉ lấy từ tài khoản, đơn hoặc dữ liệu đăng ký. Kiểm tra người nhận trước mỗi thao tác. Không dùng thư trong mục Đã gửi làm bằng chứng duy nhất. Chỉ người chạy thử xác minh được kết quả chuyển phát.

1. Vì sao SMTP trả 220 vẫn chưa chứng minh người nhận có thư?
2. Tại sao lỗi gửi thư làm hoàn tác đăng ký nhưng vẫn giữ đơn đã đặt?
