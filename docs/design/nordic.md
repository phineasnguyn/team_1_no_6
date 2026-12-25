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

## DESIGN-02 · OPS-027 · No15

Mở #shop. Mặc định ưu tiên sản phẩm mới theo mã giảm dần. Tìm theo tên hoặc mô tả khi gõ. Danh mục cuộn ngang, giá và nhiệt độ trong Bộ lọc. Lưới 3 cột trên máy tính và 1 cột ở 390 px. Nút lưới đổi mật độ. Dùng Times New Roman cho tiêu đề tiếng Việt của cửa hàng để dấu không bị lệch trên Windows.

Mẫu catalog.json dựa trên seed 02. Cỡ và nhiệt độ là dữ liệu giả định cho QA. Chỉ nhúng 16 món thuộc nhóm công khai. Mười một món dùng cỡ, tổng từng cỡ bằng tồn mẫu. Chưa chọn cỡ thì chưa thêm. Sản phẩm một cỡ dùng số lượng chung. Dải nhiệt độ bao gồm hai đầu và không suy ra từ ảnh. Bỏ lọc để xem cả món chưa có dải.

So sánh với bản No15 cũ khi chưa có cỡ trong Chrome, tính từ đầu trang đến đáy nút mua đầu tiên. Ở 390 × 844 từ 711 thành 788 px. Ở 1440 × 900 từ 814 thành 851 px sau khi sửa ảnh quá cao. Đều thấy trọn giá, cỡ và hành động chính.

**Tự thử** Lọc 18 °C thấy 5 món gồm cả áo thun hết. Tìm Ivory, thử S rồi M. Nhập 3 và giảm về 1. Chọn từng cỡ để xem giới hạn khác nhau. Mở ảnh và nhấn Esc. Xóa lọc và sang trang 2 xem STT 11. Đăng xuất trong menu chữ A để xem chế độ khách. Phiên mẫu chỉ dùng bộ nhớ trình duyệt.

**Vấn đáp** Vì sao cần cộng cả lượng cùng cỡ có sẵn trong giỏ? Khi chưa lọc nhiệt độ, tại sao hàng chưa có dải vẫn phải xuất hiện?
