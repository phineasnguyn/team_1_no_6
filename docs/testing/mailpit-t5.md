# No6 · Kiểm thư bằng Mailpit trên T5

Ngày 19/12/2026. Chỉ dùng dữ liệu giả trên các stack QA riêng với MySQL `winter_test`, SMTP `mail:1025` không xác thực và Mailpit chỉ mở trên loopback. Đối chiếu API trực tiếp và qua Vue có `X-Winter-Test: isolated`. Không lưu thư gốc, địa chỉ người nhận, mật khẩu hoặc URL có token.

## Kết quả quan sát

| Màn | Phép thử | Kết quả |
| --- | --- | --- |
| No12–13 | `final-frontend/tests/registration.spec.js` lấy toàn bộ URL từ thư đúng người, kiểm tra origin của QA rồi mở trên trình duyệt. `tests/api/accounts.mjs` thử hai phiên và dùng lại mã. | PASS. Đăng ký và kích hoạt thành công. Chỉ một phiên dùng được mã. |
| No11 | `tests/api/accounts.mjs` cho hai admin cùng đặt lại mật khẩu, kiểm tra thư và đăng nhập. | PASS. Một yêu cầu thành công, một bị từ chối. Một thư, mật khẩu mới dùng được, mật khẩu cũ và phiên cũ hết hiệu lực. |
| No17 | `tests/api/risk.mjs` kiểm thư đặt hàng với chi tiết đơn đã ghi. | PASS. Đúng người nhận, mã đơn, thời điểm, dòng hàng, tổng và địa chỉ giao. |
| No09 | Chuyển một đơn từ mới sang đang giao, sau đó đã giao. | PASS. Mỗi lần có đúng một thư đến người mua. Tiêu đề và nội dung khớp mã đơn, trạng thái và ghi chú tương ứng trong lịch sử. |
| No09, No18 | Cửa hàng hủy một đơn mới và người mua hủy một đơn khác với lý do Khác. | PASS. Mỗi đơn có một thư hủy đúng người và lý do. Gửi tùy ý vào trường chọn lý do của khách bị từ chối 422. |

## Cách kiểm tra lại

1. Dùng [QA riêng](windows.md) và [hướng dẫn chạy](../../README.md). Chạy `node scripts/check.mjs full` trên dữ liệu mới cho đăng ký, reset, đặt và hủy. Không nối SMTP bên ngoài vào môi trường kiểm thử.
2. Trên stack thử riêng, đặt ba đơn mới, mở trang quản lý đơn và đơn cá nhân bằng các phiên riêng. Ghi lại mã đơn trên màn hình. Đổi trạng thái và hủy theo các hàng trên, dùng ghi chú khác nhau.
3. Kiểm tra ngay sau từng bước trong Mailpit. Lọc theo mã đơn và loại thư, kiểm tra có đúng một thư, so người nhận với tài khoản đặt, đối chiếu nội dung và lịch sử. Lần này dùng API của Mailpit `/api/v1/messages` và `/api/v1/message/{ID}` để kiểm từng thư cùng chi tiết đơn ở `admin/order.php`. Hai bước giao và hai lần hủy được kiểm riêng ngoài bộ full.

## Giới hạn

[T4-A12-1](../plans/active/T4-A12-1.md) vẫn chờ. Chưa thử chuyển phát tới hộp thư thật, lọc spam hoặc liên kết từ thiết bị ngoài. Chưa có xác nhận giảng viên chấp nhận Mailpit thay thế. Không đổi cấu hình SMTP, không gửi ra ngoài.

## Vấn đáp

1. Vì sao gửi thành công tới Mailpit chưa chứng minh thư vào hộp thư thật?
2. Khi xác nhận đơn hàng, vì sao cần so nội dung thư với dữ liệu đã ghi và kiểm số thư theo mã đơn?
