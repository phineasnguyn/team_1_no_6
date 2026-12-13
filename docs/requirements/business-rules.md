# Quy tắc nghiệp vụ

- User đăng nhập bằng email. Luôn tra user trước admin, không thử tiếp khi có user sai mật khẩu. Tách session và kiểm tra lại trạng thái mỗi request. Admin chỉ tạo bằng SQL.
- Khách xem sản phẩm của danh mục hiện, còn hàng mới thêm giỏ. Giỏ không giữ kho. Chặn sản phẩm đã ẩn hoặc không đủ tồn tại lúc xác nhận. Dùng dữ liệu máy chủ, không nhận giá từ client.
- Xóa danh mục có sản phẩm, xóa sản phẩm hoặc user có đơn đều bị chặn. Tải ảnh chỉ chấp nhận jpg/jpeg/png/gif ≤ 2 MiB đúng MIME. Không thực thi nội dung trong thư mục ảnh.
- Đơn COD do user đặt. Mới (1) → đang giao (2) → hoàn tất (3). Admin hủy từ 1/2, user chỉ hủy từ 1 của mình. Đã hủy (9) và hoàn tất là trạng thái cuối. Đổi trạng thái có điều kiện, ghi người thao tác, lịch sử và hoàn kho đúng một lần.
- Tính doanh thu theo ngày lịch sử chuyển sang 3. Tổng tìm kiếm đơn loại trạng thái 9. Không đồng nhất hai con số.
- SMTP lỗi khi đăng ký thì không giữ tài khoản mới. Reset lỗi giữ mật khẩu và cờ cũ. Email đơn hàng gửi sau commit, lỗi không làm mất đơn. Chỉ sử dụng mật khẩu thử riêng cho bài tập.
