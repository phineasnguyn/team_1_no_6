# Nordic Atelier · The Winter Prince

## DESIGN-01 · OPS-026

Mở bằng Chrome hoặc Edge. Từ gốc dự án, cài thư viện bằng `npm ci --prefix final-frontend` nếu thiếu, chạy `node scripts/atelier/build.mjs` rồi mở `output/atelier/Nordic-Atelier.html#system`. Kiểm tra bằng `node --test tests/atelier/*.test.mjs`. Tệp HTML gói Vue, nét vẽ Lucide, giấy phép và ảnh từ bộ mẫu tại chỗ. Giữ tệp để duyệt nội bộ. Tải lại trang sẽ đặt lại trạng thái.

### Từ nghiên cứu đến quyết định

Antigravity truy vấn Curated và 21st qua MCP. Phần này sử dụng mô tả và siêu dữ liệu công khai. Không lấy mã giao diện hay ảnh tham khảo về dự án.

- [Prado](https://curated.design/sites/s/302428/) gợi ý dùng ánh sáng ấm và nhịp chậm trên bìa. [Notom](https://curated.design/sites/s/4361/) gợi ý phối ảnh mềm với kiểu chữ rõ. Nhãn vải mang hoa tuyết nối ảnh dạ và len trên bìa, lặp lại ở số thứ tự nhỏ trên sản phẩm.
- [21st](https://21st.dev/) trả về Filter Grid, Product Card và Checkout Cart. Chọn lưới ba cột, cỡ ngay trên thẻ và tổng tiền ở cột riêng. Đặt nút thao tác trong tầm nhìn cả khi không có chuột.
- [COS](https://www.cos.com/en-us/men/knitwear) tách danh mục và điều khiển sắp xếp. [Lemaire](https://www.lemaire.fr/) dành đường quay lại mua sắm trong giỏ trống. Ưu tiên hai thao tác đó trước hiệu ứng trang trí.

### Quy ước dùng chung

Các biến CSS trong `scripts/atelier/system.css` là nguồn màu. Paper làm nền, Ink cho nội dung, Pine cho hành động, Mist cho nền nhấn, Muted cho mô tả và Clay cho lỗi. Line chỉ kẻ phân cách. Cặp chữ chính cần đạt 4,5 trên 1. Màu luôn đi cùng chữ khi báo trạng thái.

Georgia dành cho thương hiệu và tiêu đề, Segoe UI cho nội dung, giá dùng chữ số có chiều rộng bằng nhau. Đơn vị cơ sở 4 px, khoảng cách 8 đến 32 px, vùng chạm chính từ 44 px. Khung rộng tối đa 1540 px. Bìa xếp dọc dưới 761 px. Giảm chuyển động theo lựa chọn hệ thống. Giữ vòng focus khi dùng phím và nhãn hiển thị cho trường nhập.

**Tự thử** Chọn màu, dùng Tab chọn M rồi Enter để thử phản hồi. S hết hàng phải bị khóa. Thu cửa sổ về 390 px để xem nhãn và chữ.

**Vấn đáp** Vì sao màu trạng thái còn cần chữ? Vì sao giá và cột số lượng nên dùng chữ số có chiều rộng bằng nhau?
