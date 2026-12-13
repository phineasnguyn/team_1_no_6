# Quyết định kiến trúc · 13/12/2026
- Dùng starter PHP và Vue riêng theo đề. Vite proxy trong môi trường học tập. Cookie phiên HttpOnly và CSRF ở bộ nhớ trình duyệt. Khi khóa, mở hoặc cấp lại mật khẩu, tăng users.session_version để những phiên còn tồn tại phải đăng nhập lại.
- Đơn vị tiền là đồng. Dùng BIGINT cho tổng và lưu giá, tên vào chi tiết để lịch sử hiển thị đúng sau khi thay đổi sản phẩm.
- Giỏ không giữ chỗ. PHP khóa tài khoản, giỏ và sản phẩm theo ID trong một giao dịch InnoDB. Xác nhận phải có phiên bản khớp nội dung, mọi thay đổi kho bị rollback khi kiểm tra thất bại. Lệnh hủy dùng trạng thái cũ trong WHERE trước khi hoàn kho.
- Gửi SMTP trong giao dịch đăng ký và cấp lại vì yêu cầu khôi phục dữ liệu khi lỗi. Giữ khóa lâu hơn và DB không thể thu hồi email đã phát nếu commit thất bại. Với đơn hàng, gửi sau commit để tránh đặt trùng vì lỗi thư.
- Mailpit chỉ phục vụ học tập. Thư cấp lại có mật khẩu tạm theo đề. Hệ thống thực tế nên chuyển sang liên kết một lần có thời hạn. Không dùng dữ liệu thật.
