# T4 · quản lý tài khoản, sản phẩm và đơn
1. Tạo carts, orders, order_details và order_histories trên DB mới hoặc bổ sung sau T2. Sao lưu DB trước khi nhập. Dùng bản sao để thử, khôi phục từ bản sao lưu khi cần.
2. Tài khoản xác thực email trong 24 giờ, SMTP lỗi đăng ký/reset phải rollback. Ảnh mới được kiểm tra trước khi ghi, dọn lại nếu giao dịch thất bại.
3. Lọc sản phẩm, cập nhật giỏ theo phiên. Đặt hàng lấy giá hiện tại và khóa hàng theo ID. Hai người mua sản phẩm cuối chỉ một người thành công. Đổi trạng thái theo điều kiện, hủy hoàn kho đúng một lần.
4. Xác minh lại bằng Mailpit, API, UI và hai tiến trình. Đã chạy test 13/12/2026, xem [kết quả](../../testing/t4.md) và [quyết định](../../decisions/001-storage.md). Chưa nộp hồ sơ, báo cáo và màn hình đơn cá nhân trước T5.
