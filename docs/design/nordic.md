# Nordic Atelier · The Winter Prince

## UI-01 đến UI-07 · OPS-031

Xem [hướng dẫn dùng và ma trận 18 màn hình T5](ui-01-07.md). Ở bản duyệt mới, logo dẫn về trang ảnh. Header, tìm kiếm và giỏ ở cùng vị trí khi vào cửa hàng. Thanh điều hướng dành cho người duyệt nằm cuối trang cửa hàng và giỏ. Các phần phía dưới ghi lại từng phiên bản trước.

## DESIGN-05 · OPS-030 · Trang chủ mùa đông

Chọn Trang chủ để xem từng ảnh rộng theo chiều cuộn. Chọn ảnh để mở chi tiết, chọn cỡ và thêm vào giỏ. Ô tìm kiếm và liên kết danh mục chuyển sang No15. Danh mục trong mẫu bám dữ liệu hiện có. Nền kem và xanh dương giữ nguyên ở các trang mua sắm. Menu góc phải dẫn đến các màn hình mẫu.

Dùng ảnh chụp [Uniqlo Việt Nam](https://www.uniqlo.com/vn/vi/) do chủ dự án gửi để đối chiếu vị trí chữ, giá và thanh tìm kiếm. [Zara Việt Nam](https://www.zara.com/vn/) là tham khảo cho cách chia nhóm sản phẩm. Trình duyệt kiểm thử nhận 403 trên cả hai trang, nên chỉ xác minh được nội dung công khai qua tìm kiếm và bố cục trong ảnh đã cung cấp.

### Nguồn và phạm vi sử dụng

Ảnh dùng để duyệt nội bộ, chưa xác minh quyền xuất bản. Tên, giá và tồn từng cỡ đều là dữ liệu thử, không đại diện cho giá bán hay chương trình khuyến mãi của hãng.

| Mẫu thử | Ảnh tham khảo | Tệp cục bộ |
|---|---|---|
| Brume | [GRAZIA · Knit Dresses](https://uk.pinterest.com/pin/knit-dresses--679902874986194806/) | `grazia.png` |
| Fjord | [Massimo Dutti · Fall Winter](https://www.pinterest.com/pin/massimo-dutti-on-instagram-fall-winter-season--179229260165378046/) | `p2.jpg` |
| Moss | [GRAZIA · Knit](https://uk.pinterest.com/graziapinboard/knit/) | `q1.jpg` |

Đặt `ATELIER_CAMPAIGN` trỏ tới thư mục chứa ba tệp trên trước khi build và chạy kiểm thử trình duyệt. Khi thiếu biến này, dùng hai món có sẵn trong seed. Chỉ bản riêng mới đặt thêm `ATELIER_PHOTOS`, trỏ tới thư mục chứa `2.jpg` cho một dòng sơ mi. Bản riêng ghi ra `Nordic-Private.html`, tách khỏi `Nordic-Atelier.html`. Không gửi bản này cho người khác vì HTML chứa cả ảnh. Ảnh riêng nằm cuối khi sắp xếp mặc định và có thể thấy khi tìm đúng sản phẩm. Không đưa ảnh hay HTML đầu ra vào Git.

**Tự thử** Chọn ảnh đầu, chọn M, kiểm tra đúng cỡ trong giỏ. Quay lại, tìm Ivory và kiểm tra danh mục. Ở bản riêng, mở trang cuối khi sắp xếp mới nhất để kiểm tra dòng sơ mi.

**Vấn đáp** Vì sao ảnh trang chủ cần được chọn riêng thay vì lấy ba món mới nhất? Tại sao cần bỏ hẳn tệp ảnh riêng khi đóng gói bản trình chiếu?

## DESIGN-04 · OPS-029 · Phiên bản trước

Mở HTML để xem Bộ ảnh, hoặc chọn Cửa hàng để vào thẳng danh sách. Nội dung giữ nền trắng kem `#FAF8F5`. Màu xanh dương trầm `#142E52` thay vai trò của xanh thông trên thanh điều hướng, chữ nhấn và nút. Lớp nền phụ dùng lam rất nhạt. Các màu lấy từ biến CSS để bảng màu luôn trùng với giao diện.

Bố cục tham khảo mục bộ sưu tập của [Zara](https://www.zara.com/us/en/woman-outerwear-l1184.html) và cách [Uniqlo StyleHint](https://faq-us.uniqlo.com/articles/en_US/FAQ/What-is-StyleHint) nối trang phục với sản phẩm. Mỗi ảnh đại diện cho một món. Tên và giá chỉ áp dụng cho món đó. Giữ ảnh nhỏ thứ hai ở màn rộng và cho chuyển bằng hai nút khi màn hình hẹp. Không tự động chuyển ảnh.

### Cách dựng và dữ liệu

Thông tin của bố cục cũ ở commit a13ea6a. Dùng hướng dẫn DESIGN-05 để dựng phiên bản hiện tại.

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

### Cửa hàng Vue nội bộ · OPS-034

Ngày 26/12/2026, bản Docker tại cổng 5187 có thêm 10 sản phẩm từ ảnh tham khảo Pinterest và một sản phẩm thường từ ảnh riêng. Bốn mẫu đã có bản duyệt giữ giá và số lượng đã chọn. Bảy mẫu bổ sung dùng dữ liệu minh họa. Khoảng nhiệt độ để thử bộ lọc. Ba ảnh Neve, Linde và Alta rộng 236 px nên có thể mờ khi phóng to.

Ảnh, bản sao lưu và cấu hình chỉ nằm trên máy. Không dùng bộ dữ liệu này để phát hành, nộp bài hoặc mở ra mạng. Người truy cập được cửa hàng có thể xem ảnh sản phẩm. Việc loại ảnh khỏi banner không phải kiểm soát truy cập. Cần xác minh quyền sử dụng trước khi công bố.

Vue ở chế độ phát triển trên localhost hoặc 127.0.0.1 đọc `VITE_LOCAL_EDITORIAL` từ `final-frontend/.env.development.local`. Chỉ điền tên tệp tải lên đã duyệt, phân cách bằng dấu phẩy, tối đa ba ảnh. Vite đưa giá trị này ra trình duyệt, tuyệt đối không chứa bí mật. Ảnh chỉ hiện lớn khi có trong kết quả mặc định, còn hàng và khớp chính xác tên tệp. Nếu không có ảnh phù hợp, chỉ thử hai ảnh mặc định có sẵn trên trang. Cài đặt mới dùng dữ liệu mẫu của dự án.

**Tự thử** Mở trang chủ ở cổng 5187, bấm Brume, Fjord và Moss. Kiểm tra tên, giá, chọn cỡ M và đóng chi tiết. Chọn Tất cả sản phẩm rồi xem trang 2 ở mức 10 sản phẩm mỗi trang. Tìm Lumière để kiểm tra chỉ một kết quả, không có banner.

**Vấn đáp** Tại sao chọn banner bằng tên tệp thay vì mã sản phẩm? Khi đổi số sản phẩm mỗi trang, vì sao vị trí của sơ mi có thể thay đổi?
