# Hợp đồng API
Các đường dẫn dưới đây tương đối với /api trên Vite hoặc bản demo. Trên PHP trực tiếp bỏ tiền tố. Kết quả JSON có success, code, message, errors và data. Gọi GET session.php để lấy actor và csrf. Giữ cookie, gửi X-CSRF-Token khi POST. Đọc csrf mới sau đăng nhập, đăng xuất, đổi mật khẩu. 401 cần đăng nhập, 403 không được phép, 404 không có bản ghi phù hợp, 409 xung đột, 422 sai dữ liệu, 429 quá tần suất, 503 lỗi SMTP bắt buộc.

| Endpoint | Phương thức và quyền | Nội dung |
| --- | --- | --- |
| session.php, login.php, logout.php | GET, POST, POST | login, password, hai vai trò |
| user/register.php, user/activate.php, user/forgot.php | POST, GET, POST khách | đăng ký multipart có preview, token một lần, email xin reset |
| user/profile.php | GET, POST user | name, avatar hoặc action=password kèm current, password, confirm |
| admin/users.php | GET, POST admin | q, status, reset hoặc id với lock/unlock/delete/reset |
| admin/categories.php | GET, POST admin | q hoặc id, tên, thứ tự, cờ hiện, preview hoặc delete |
| admin/products.php | GET, POST admin | lọc, id, multipart sản phẩm, original_quantity khi sửa, delete khi chưa có đơn |
| shop/products.php | GET công khai | q, category_id, min, max, sort, page, per_page |
| shop/cart.php | GET, POST user | product_id, quantity, action add/set/delete |
| shop/checkout.php | POST user | receiver_name, phone, address, note. Gửi preview=true, kiểm tra kết quả, gửi lại với version |
| admin/order.php | GET, POST admin | q, status, from, to, id hoặc action next/cancel và trạng thái cũ |
| shop/orders.php, shop/order_cancel.php | GET, POST user | danh sách/chi tiết của phiên, hủy với id và cancel_reason, thêm reason_detail cho Khác |
| admin/report.php | GET admin | từ from tới to dạng YYYY-MM, tối đa 24 tháng |

Phân trang 10 hoặc 20. Mã định danh người dùng đến từ session. Xem ví dụ chạy được trong tests/api. Không ghi token vào ảnh chụp, đường dẫn chia sẻ hoặc báo cáo.
