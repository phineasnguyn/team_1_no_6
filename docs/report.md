# Báo cáo đồ án · Team 1 · No6
**The Winter Prince** là cửa hàng thời trang có hai vai trò đăng nhập và một luồng mua hàng COD. Mục tiêu học tập là tự giải thích được dữ liệu từ thao tác trên Vue đến giao dịch trong MySQL, bao gồm tình huống hai người thao tác cùng lúc.

## Phạm vi và đóng góp
Theo phương án làm cá nhân, Phiên phụ trách cả ba nhóm. Đây là phân công của đồ án. Codex đã hỗ trợ tạo mã, tài liệu, kiểm thử và review. Người học cần tự chạy, đối chiếu và trình bày từng luồng trước khi nộp. Bảng dưới phản ánh khối lượng đề bài.

| Nhóm | Màn hình | BB | NC | Kết quả triển khai |
| --- | --- | ---: | ---: | --- |
| A | 01, 10, 11, 12, 13, 14 | 11 | 2 | Phiên đăng nhập, tài khoản và email, hồ sơ, báo cáo, Chart.js và batch |
| B | 02–08 | 11 | 0 | Danh mục, sản phẩm, ảnh, bộ lọc và tra cứu đơn |
| C | 09, 15–18 | 12 | 1 | Mua hàng, giỏ, đặt, xử lý và hủy đơn, popup |
| Tổng | 18 màn hình | 34 | 3 | [Ma trận theo mốc](requirements/checkpoints.md) |

## Thiết kế
Vue 3 Composition API dùng dịch vụ fetch cùng origin. PHP 8.6 giữ helper của starter, kiểm tra session, CSRF và quyền bản ghi. PDO truy vấn tham số hóa trên MySQL 8.4. Dùng Mailpit cho kiểm thử SMTP và PHPMailer cho cấu hình máy chủ ngoài. Xem [ERD](architecture/overview.md) và [quyết định](decisions/001-storage.md).

Giỏ không trừ kho. Khi đặt, PHP đọc lại số lượng, giá, trạng thái danh mục và phiên bản xác nhận. Đơn mới, chi tiết theo giá lúc mua, trừ tồn, lịch sử và xóa giỏ cùng thành công hoặc cùng rollback. Mỗi lần chuyển trạng thái kiểm tra trạng thái cũ. Nếu hủy thành công, hoàn tồn một lần. Báo cáo tính doanh thu theo tháng giao thành công. Hai biểu đồ dùng Chart.js 4.4.1 đóng gói qua npm để trình diễn không phụ thuộc mạng CDN.

## Kịch bản bảo vệ
1. Với khách, tìm Ivory, lọc theo khoảng giá. Đăng nhập user1 và thêm sản phẩm. Thử số lượng vượt kho, rồi nhập lại số hợp lệ.
2. Xác nhận địa chỉ giả, đặt đơn và ghi mã. Kiểm tra tổng, giỏ trống và thư trong Mailpit. Mở tài khoản user2 trong trình duyệt khác để xác minh không đọc được đơn của user1.
3. Với admin, tìm mã đơn, chuyển sang giao. Kiểm tra nút hủy của user biến mất, hoàn tất và kiểm tra doanh thu. Đặt đơn thứ hai rồi hủy. Theo dõi lịch sử và lượng tồn.
4. Giải thích cách các ca tranh mua, hủy đồng thời và SMTP lỗi được kiểm tra. Dùng dữ liệu minh họa để đối chiếu tháng đặt với tháng giao. Thực hành [câu hỏi vấn đáp](learning/viva-questions.md).

## Kết quả và giới hạn
Bộ kiểm tra API, trình duyệt và giao dịch đã chạy trực tiếp trên Windows. 32 đơn mẫu cho tổng doanh thu 68.869.000 đồng, 28 hoàn tất, 1 hủy và 3 cần xử lý trước khi thao tác demo. Kết quả chi tiết ở [T2](testing/t2.md), [T4](testing/t4.md), [T5](testing/t5.md). Ngày 20/12/2026 đã chạy Docker Desktop trên Windows với MySQL và Mailpit riêng. [OPS-009](testing/OPS-009.md) ghi bằng chứng T5, giới hạn chuyển phát thư và các lỗi chặn đẩy T4. Không có bằng chứng nhận thư ngoài, truy cập từ Internet hay lịch vận hành trên máy thật. Trước nghiệm thu cần xác nhận lại yêu cầu lớp, quyền công bố và những phần chưa chạy.

## Tài liệu đi kèm
[Chạy dự án](../README.md) · [Demo và SMTP](demo.md) · [Hướng dẫn agent](learning/agents.md) · [Nguồn ảnh](design/photos.md) · [Trạng thái](progress.md).
