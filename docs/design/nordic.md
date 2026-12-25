# Nordic Atelier · The Winter Prince

## DESIGN-04 · OPS-029 · Đêm phương Bắc

Mở HTML để xem Bộ ảnh, hoặc chọn Cửa hàng để vào thẳng danh sách. Nội dung giữ nền trắng kem `#FAF8F5`. Màu xanh dương trầm `#142E52` thay vai trò của xanh thông trên thanh điều hướng, chữ nhấn và nút. Lớp nền phụ dùng lam rất nhạt. Các màu lấy từ biến CSS để bảng màu luôn trùng với giao diện.

Bố cục tham khảo mục bộ sưu tập của [Zara](https://www.zara.com/us/en/woman-outerwear-l1184.html) và cách [Uniqlo StyleHint](https://faq-us.uniqlo.com/articles/en_US/FAQ/What-is-StyleHint) nối trang phục với sản phẩm. Mỗi ảnh đại diện cho một món. Tên và giá chỉ áp dụng cho món đó. Giữ ảnh nhỏ thứ hai ở màn rộng và cho chuyển bằng hai nút khi màn hình hẹp. Không tự động chuyển ảnh.

### Cách dựng và dữ liệu

Bản mặc định dùng 16 sản phẩm cũ và hai ảnh có sẵn. Bản duyệt cá nhân thêm ba mẫu trang phục giả lập, nâng số lượng lên 19. Để dựng bản này, đặt biến môi trường `ATELIER_PHOTOS` trỏ đến thư mục riêng có ảnh blazer xám `1.png`, sơ mi sáng `2.jpg` và blazer đen `3.jpg` trước khi chạy build và kiểm thử. Ảnh và HTML không đưa vào Git. HTML chứa ảnh đầy đủ nên chỉ dùng nội bộ. Kiểm tra nguồn ảnh và sự đồng ý của người trong ảnh trước khi công khai.

Vue tìm sản phẩm từ danh sách công khai theo mã. Chi tiết dùng chung cỡ, tồn và giỏ với No15. Dữ liệu thử nằm trong bộ nhớ. Khi tích hợp, PHP cần tra sản phẩm đang hiển thị và kiểm tra giá, tồn, cỡ và quyền bằng dữ liệu MySQL tại thời điểm ghi.

**Tự thử** Bấm ảnh chính, chọn M và thêm vào giỏ. Quay về Cửa hàng, bấm tên áo và kiểm tra cỡ đã chọn. Thử phóng ảnh rồi bấm Esc để trở lại chi tiết. Xem hàng hết cỡ và thử nhập quá giới hạn. Kiểm tra thanh điều hướng và nền ở cả năm mục.

**Vấn đáp** Vì sao liên kết ảnh bằng mã sản phẩm thay vì vị trí trong danh sách? Vì sao cần kiểm tra lại cỡ khi đặt hàng dù đã kiểm tra tại màn hình chi tiết?

## DESIGN-01 · OPS-026

Mở bằng Chrome hoặc Edge. Từ gốc dự án, cài thư viện bằng `npm ci --prefix final-frontend` nếu thiếu, chạy `node scripts/atelier/build.mjs` rồi mở `output/atelier/Nordic-Atelier.html#system`. Kiểm tra bằng `node --test tests/atelier/*.test.mjs`. Tệp HTML gói Vue, nét vẽ Lucide, giấy phép và ảnh từ bộ mẫu tại chỗ. Giữ tệp để duyệt nội bộ. Tải lại trang sẽ đặt lại trạng thái.

### Từ nghiên cứu đến quyết định

Antigravity truy vấn Curated và 21st qua MCP. Phần này sử dụng mô tả và siêu dữ liệu công khai. Không lấy mã giao diện hay ảnh tham khảo về dự án.

- [Prado](https://curated.design/sites/s/302428/) gợi ý dùng ánh sáng ấm và nhịp chậm trên bìa. [Notom](https://curated.design/sites/s/4361/) gợi ý phối ảnh mềm với kiểu chữ rõ. Nhãn vải mang hoa tuyết nối ảnh dạ và len trên bìa, lặp lại ở số thứ tự nhỏ trên sản phẩm.
- [21st](https://21st.dev/) trả về Filter Grid, Product Card và Checkout Cart. Chọn lưới ba cột, cỡ ngay trên thẻ và tổng tiền ở cột riêng. Đặt nút thao tác trong tầm nhìn cả khi không có chuột.
- [COS](https://www.cos.com/en-us/men/knitwear) tách danh mục và điều khiển sắp xếp. [Lemaire](https://www.lemaire.fr/) dành đường quay lại mua sắm trong giỏ trống. Ưu tiên hai thao tác đó trước hiệu ứng trang trí.

### Quy ước dùng chung

Các biến CSS trong `scripts/atelier/system.css` là nguồn màu. Paper làm nền, Ink cho nội dung, Navy cho hành động, Mist cho nền nhấn, Muted cho mô tả và Clay cho lỗi. Line chỉ kẻ phân cách. Cặp chữ chính cần đạt 4,5 trên 1. Màu luôn đi cùng chữ khi báo trạng thái.

Georgia dành cho thương hiệu và bìa, Times New Roman cho tiêu đề tiếng Việt, Segoe UI cho nội dung, giá dùng chữ số có chiều rộng bằng nhau. Đơn vị cơ sở 4 px, khoảng cách 8 đến 32 px, vùng chạm chính từ 44 px. Khung rộng tối đa 1540 px. Bìa xếp dọc dưới 761 px. Giảm chuyển động theo lựa chọn hệ thống. Giữ vòng focus khi dùng phím và nhãn hiển thị cho trường nhập.

**Tự thử** Chọn màu, dùng Tab chọn M rồi Enter để thử phản hồi. S hết hàng phải bị khóa. Thu cửa sổ về 390 px để xem nhãn và chữ.

**Vấn đáp** Vì sao màu trạng thái còn cần chữ? Vì sao giá và cột số lượng nên dùng chữ số có chiều rộng bằng nhau?

## DESIGN-02 · OPS-027 · No15

Mở #shop. Mặc định ưu tiên sản phẩm mới theo mã giảm dần. Tìm theo tên hoặc mô tả khi gõ. Danh mục cuộn ngang, giá và nhiệt độ trong Bộ lọc. Lưới 3 cột trên máy tính và 1 cột ở 390 px. Nút lưới đổi mật độ. Dùng Times New Roman cho tiêu đề tiếng Việt của cửa hàng để dấu không bị lệch trên Windows.

Mẫu catalog.json dựa trên seed 02. Cỡ và nhiệt độ là dữ liệu giả định cho QA. Bản mặc định chỉ nhúng 16 món thuộc nhóm công khai. Mười một món dùng cỡ, tổng từng cỡ bằng tồn mẫu. Chưa chọn cỡ thì chưa thêm. Sản phẩm một cỡ dùng số lượng chung. Dải nhiệt độ bao gồm hai đầu và không suy ra từ ảnh. Bỏ lọc để xem cả món chưa có dải.

So sánh với bản No15 cũ khi chưa có cỡ trong Chrome, tính từ đầu trang đến đáy nút mua đầu tiên. Ở 390 × 844 từ 711 thành 788 px. Ở 1440 × 900 từ 814 thành 851 px sau khi sửa ảnh quá cao. Đều thấy trọn giá, cỡ và hành động chính.

**Tự thử** Lọc 18 °C thấy 5 món gồm cả áo thun hết. Tìm Ivory, thử S rồi M. Nhập 3 và giảm về 1. Chọn từng cỡ để xem giới hạn khác nhau. Mở ảnh và nhấn Esc. Xóa lọc và sang trang 2 xem STT 11. Đăng xuất trong menu chữ A để xem chế độ khách. Phiên mẫu chỉ dùng bộ nhớ trình duyệt.

**Vấn đáp** Vì sao cần cộng cả lượng cùng cỡ có sẵn trong giỏ? Khi chưa lọc nhiệt độ, tại sao hàng chưa có dải vẫn phải xuất hiện?

## DESIGN-03 · OPS-028 · No16 và No08

Sau khi build, chạy `node tests/atelier/browser.mjs` với Chrome đã cài. Có thể đặt `ATELIER_BROWSER=msedge` để thử Edge. Kiểm tra tự động mở HTML cục bộ, chặn yêu cầu HTTP, chụp ảnh vào `output/atelier` và thử 7 độ rộng từ 320 đến 1440 px. Các ca riêng cho giỏ và đơn nằm trong `tests/atelier/operations.test.mjs`.

### Giỏ hàng

Mở #cart. Giỏ khởi tạo với hai áo Siena cỡ L và một Balo City Navy, tổng 3.690.000 đ. Mỗi dòng trong giao diện biểu diễn một cỡ hoặc sản phẩm không chia cỡ. Trong mô hình dữ liệu dự kiến, các cỡ vẫn thuộc cùng một dòng sản phẩm của giỏ. Chỉ thay đổi số lượng hợp lệ. Khi đang nhập sai, giữ phép tính gần nhất và khóa bước tiếp theo.

**Tự thử** Bật tình huống giảm tồn ở dòng đầu, xem cảnh báo rồi giảm số lượng. Bấm ảnh để phóng to. Chọn xóa, hủy thử rồi xác nhận. Xóa hết sẽ thấy liên kết về cửa hàng. Mua Ivory cỡ M và L, xóa M để kiểm tra L vẫn còn.

### Quản lý đơn

Mở #orders. Tham khảo nhóm điều khiển lọc của [Supabase](https://21st.dev/community/sites?site=supabase.com&section=05-section) và thẻ thu gọn của [Datadog](https://21st.dev/community/sites?site=www.datadoghq.com&section=05-section) qua Antigravity và 21st. Chọn checkbox để kết hợp nhiều trạng thái, giữ bảng trên màn rộng và đổi thành khối thông tin từng đơn trên điện thoại.

**Tự thử** Mặc định có 12 đơn cần xử lý. So sánh tổng giữa hai trang. Bỏ chọn mọi trạng thái để thấy cả 18 đơn. Chỉ chọn Đã hủy thì có 3 đơn, tổng 0 đ. Thử khoảng ngày ngược, tra theo người nhận rồi mở mã đơn. Mọi tên, liên hệ và mã đơn đều là ví dụ hư cấu.

**Vấn đáp** Vì sao giỏ phải kiểm tra lại tồn khi đi tiếp? Vì sao không được cộng các dòng của trang hiện tại để lấy tổng tiền kết quả?

### Ranh giới duyệt

Thanh xanh đóng vai trò chuyển màn hình giữa các vai mẫu. Đăng nhập và đăng xuất chỉ mô phỏng một khách và một tài khoản. Đăng ký, lịch sử riêng, xử lý đơn No09 và gửi đơn No17 nằm ngoài lượt duyệt. Giỏ chỉ hiện bước kiểm tra, đơn quản trị chỉ mở xem nhanh. Cần duyệt thiết kế trước khi triển khai 18 màn hình, lưu cỡ, xử lý giao dịch hay xác thực qua máy chủ. Không thay đổi dữ liệu thật.
