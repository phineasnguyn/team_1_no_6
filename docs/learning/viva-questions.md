# Ôn tập theo luồng
Thử trả lời trước rồi mở tệp đối chiếu. Mỗi câu nên kèm thao tác thật trên bộ dữ liệu thử.

| Câu hỏi | Gợi ý giải thích và minh họa |
| --- | --- |
| Tại sao ẩn nút quản trị chưa đủ? | Gọi API danh mục từ khách và user. 401 yêu cầu đăng nhập, 403 từ chối vai trò sai. Xem boot() trong auth.php. |
| Làm sao tránh giữ phiên cũ sau reset? | Phân biệt đổi session ID trên máy đang đăng nhập với tăng session_version để các phiên khác hết quyền. |
| Vì sao kiểm tra trùng trước khi lưu rồi vẫn dùng UNIQUE? | Hai tab cùng vượt bước xác nhận. Ràng buộc DB quyết định lần ghi thứ hai. |
| Tại sao tìm % không được trả toàn bộ? | Xem pattern(), LIKE, ký tự ESCAPE và tham số ràng buộc. ORDER BY chọn từ danh sách cho phép. |
| Khi ẩn danh mục, giỏ cũ xử lý thế nào? | Catalog công khai lọc visible_flag, giỏ cảnh báo và PHP chặn thanh toán. |
| File có đuôi jpg đã an toàn chưa? | Kiểm tra MIME, kích thước, cấu trúc ảnh, tên ngẫu nhiên, không thực thi trong thư mục upload. |
| Vì sao quên mật khẩu luôn hiện cùng thông báo? | Tránh tiết lộ email đã tồn tại. Chỉ admin duyệt mới tạo mật khẩu và gửi thư. |
| Ba loại email khác nhau thế nào khi lỗi? | Đăng ký và cấp lại cần rollback. Xác nhận đơn gửi sau commit. Nếu SMTP lỗi vẫn hiển thị mã đơn. |
| Khi nhấn thêm giỏ có trừ hàng không? | Giỏ lưu ý định mua. Dùng hai phiên cùng chọn món còn một. Mô tả FOR UPDATE và UPDATE có điều kiện lúc đặt. |
| Tại sao có version ở xác nhận? | Sửa giá sau preview rồi thử đặt. Server đối chiếu lại dữ liệu và rollback nếu khác. |
| Nếu thiếu sản phẩm thứ hai, dòng đầu có mất hàng? | transaction() rollback cả các UPDATE trước đó. Tìm ca staleCart trong risk.mjs. |
| Tại sao chi tiết lưu cả tên và giá? | Đổi giá sản phẩm sau khi mua. Hóa đơn dùng số liệu thời điểm đặt. |
| Làm thế nào chỉ hoàn kho một lần? | Kiểm tra chủ đơn, trạng thái cũ và rowCount trước khi cộng tồn và ghi lịch sử trong cùng giao dịch. |
| Vì sao doanh thu khác tổng tìm kiếm? | Báo cáo nhóm theo thời điểm hoàn tất, còn tổng tìm kiếm loại đơn hủy và lọc theo ngày đặt. Dùng đơn mẫu 9001. |
| Nếu không có đơn tháng đó thì sao? | Tạo dãy tháng liên tục, chèn 0 và bảo vệ phép chia khi không có đơn. |
| Vì sao cron xóa ảnh sau commit? | Nếu rollback, ảnh phải còn cho tài khoản cũ. Thử chạy lại lần hai và kiểm tra log. |
| CI xanh chứng minh được gì? | Đọc commit, môi trường, phạm vi test và ca chưa chạy. Mailpit nhận thư chưa chứng minh được hộp thư ngoài nhận thư. |
| Nếu bắt đầu phiên Codex khác thì đọc gì? | Đọc AGENTS.md, tiến độ, mã mốc, git status và kết quả kiểm thử trước khi chọn việc tiếp theo. |
