# The Winter Prince · Báo cáo và bàn giao T5

**Cập nhật ngày 21/12.** Xem [ma trận sau sửa lỗi](OPS-021.md), [đồng bộ phiên](T4-C15-3.md), [lý do hủy](T5-C18-2.md) và [favicon](OPS-020.md). Theo dõi [PR #2](https://github.com/phineasnguyn/team_1_no_6/pull/2) và Actions theo đúng SHA. Chờ phê duyệt riêng trước khi merge.

Ứng viên cho No6, quản lý sản phẩm. Đơn hàng COD nối phần mua hàng của khách với quản trị kho, trạng thái giao hàng và báo cáo. Nhánh release/t5 đã đồng bộ main tại tag checkpoint-t4.1. Tài liệu này dùng cho demo và rà PR, chưa xác nhận nộp bài.

## Phân công và phạm vi

Một thành viên thực hiện cả ba nhóm. Trọng số theo [bảng tiêu chí](../requirements/checkpoints.md) dùng để theo dõi khối lượng. Xem bằng chứng từng màn hình ở [ma trận T5](release-t5.md).

| Nhóm | Phạm vi | Bắt buộc | Nâng cao |
| --- | --- | ---: | ---: |
| A | 01, 10–14. Phiên, tài khoản, thư kích hoạt, hồ sơ, KPI | 11 | 2 — biểu đồ và dọn tài khoản |
| B | 02–08. Danh mục, sản phẩm, quản lý ảnh, bộ lọc đơn | 11 | 0 |
| C | 09, 15–18. Quản trị đơn, danh sách mua, giỏ, đặt và hủy đơn | 12 | 1 — hộp thoại hủy |
| Tổng | 18 màn hình | 34 | 3 |

## Chạy thử

Dùng [README](../../README.md) để cài bằng Docker hoặc PHP CLI. Dùng DB mới, SQL 01–04 và Mailpit cho demo. Thay mật khẩu DB trong .env riêng. Không dùng tài khoản thật. Các cổng mặc định là 5173 cho Vue, 8000 cho PHP, 8025 cho Mailpit. Kiểm phiên tại `/api/session.php` qua Vue trước khi thử.

| Vai trò | Tài khoản mẫu | Mật khẩu mẫu |
| --- | --- | --- |
| Quản trị | admin001 | Admin123! |
| Người mua | user1@example.test | User123! |

1. **Khách.** Tìm Ivory, mở `/#/?q=Ivory&page=2` và quan sát URL trở về trang 1. Thử một sản phẩm hết hàng và bộ lọc giá sai.
2. **Tài khoản.** Đăng ký địa chỉ giả mới, mở thư Mailpit và dùng liên kết một lần. Mở lại để kiểm tra từ chối. Cập nhật hồ sơ và kiểm tra ảnh. Không đổi mật khẩu tài khoản mẫu dùng chung.
3. **Mua hàng.** Thêm Ivory vào giỏ, xem trước và đặt hàng. Ghi mã đơn, giá, số lượng trước và sau khi đặt. Dùng hai cửa sổ có phiên độc lập cho người mua và admin.
4. **Quản trị.** Tìm đơn theo mã, giao và hoàn tất. Đối chiếu lịch sử và báo cáo. Thử đổi kỳ báo cáo, xem hai biểu đồ và liên kết tới sản phẩm sắp hết hàng.
5. **Hủy đơn.** Tạo đơn mới khác, mở lịch sử, chọn lý do trong hộp thoại, hủy rồi kiểm tra tồn kho. Không thể hủy tiếp hoặc dùng tài khoản khác để hủy.
6. **Dữ liệu và email.** Kiểm tra danh mục bị ẩn, sản phẩm đã có đơn không được xóa, thư đặt và cập nhật đơn. Dùng kết quả QA để trình bày batch, không chạy trên dữ liệu demo hoặc cấu hình cron khi chưa được giao.

## Luồng cần giải thích

Trình duyệt gửi yêu cầu qua Vue tới PHP. PHP đọc phiên máy chủ và kiểm quyền, CSRF, dữ liệu đầu vào. Trước khi ghi đơn, server so bản xác nhận với giỏ và thông tin giao hàng, kiểm giá và tồn dưới khóa. Đơn, chi tiết, lịch sử, giảm tồn và xóa giỏ phải cùng thành công. Email đặt hàng gửi sau commit. Thư đăng ký và cấp lại mật khẩu có chính sách lỗi riêng để tránh giữ thông tin đăng nhập người nhận không thể sử dụng.

| Câu hỏi vấn đáp | Ý chính |
| --- | --- |
| Người dùng gọi thẳng API quản trị thì sao? | Kiểm vai trò từ session ở PHP và trả lỗi khi không có quyền. |
| Hai người cùng mua sản phẩm cuối? | Kiểm tồn trong giao dịch dưới khóa. Chỉ một giao dịch có thể bán đơn vị cuối. |
| Tại sao không lấy doanh thu theo ngày đặt? | Chỉ ghi nhận doanh thu khi lịch sử chuyển sang hoàn tất. Hai thời điểm có thể khác tháng. |
| Đã có SQL 03, có cần chạy 04 trên DB đang dùng? | Không. 04 bổ sung đơn minh họa và làm thay đổi số liệu báo cáo. |
| Vì sao không cho cập nhật main thẳng từ T2 lên T5? | Mỗi mốc có phạm vi chấm riêng. Gate kiểm lịch sử, đích và khai báo của bản gốc. |

## Phạm vi PR và điều kiện bàn giao

**T5 · Hồ sơ, báo cáo, đơn cá nhân và kiểm thử tích hợp [OPS-016]**

Đề xuất từ release/t5 vào main sau khi T4.1 được phát hành. Giữ sửa lỗi T2/T4 và lịch sử hai nhánh. Bổ sung A14, A10 và C18 cùng Chart.js, dialog hủy đơn và CLI dọn tài khoản. Không cần đổi schema T4 hiện hành. Xem [bằng chứng](release-t5.md), [đối chiếu xung đột](../architecture/t5-integration.md) và [nâng cấp](../architecture/upgrades.md).

- Xác minh SHA của main có lịch sử 1c79e93. So diff mới, kiểm lại gate, chạy full trên QA mới và ghi SHA đầu nhánh bằng `git rev-parse HEAD`.
- Đối chiếu liên kết Actions cho push và PR đúng SHA trong nội dung PR. Chờ phê duyệt trước khi ghép. Giữ lịch sử hai cha.
- Đã xác minh [thư ngoài trên T5](T4-A12-1-smtp.md). Đã kiểm [cron chạy tự động trong Docker QA](NC-A00-2.md). Chưa triển khai lịch trên VPS. Không đưa bí mật vào PR. Nếu có lỗi, dừng phát hành, sửa bằng task và thử lại. Khi cần hoàn tác sau phát hành, dùng PR hoàn tác về T4 và phục hồi bản sao vào DB riêng để đối chiếu trước khi đổi kết nối.
