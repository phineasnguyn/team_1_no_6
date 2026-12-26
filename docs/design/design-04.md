# DESIGN-04 · Giao diện T5 sau khi thêm nhiệt độ và cỡ

Ngày 26/12/2026 · OPS-033 · nhánh `design/nordic-atelier`, gốc `db7bb42`. Phạm vi là giao diện của 18 màn hình trong HTML và các thao tác tương ứng theo No6. QA-01 sẽ đối chiếu từng điều kiện nghiệp vụ. PHP, MySQL và dữ liệu mẫu giữ nguyên từ [FEATURE-01 đến FEATURE-03](../learning/feature-01-03.md).

## Kết quả rà giao diện

Chrome, ba độ rộng 320, 390 và 1440 px, cao 844 px. Tổng cộng 90 lượt đo trên 30 trạng thái. Không có trang rộng quá cửa sổ, nút điều hướng chồng nhau hay nút bị cắt chữ theo phép đo cuối. Các bảng nhiều cột ở No02, 05, 08 và 11 vẫn cuộn bên trong bảng ở 320 và 390 px. Ảnh kiểm tra và nhật ký cục bộ nằm ngoài Git.

| No | Trạng thái đã mở | Kết quả và điểm cần quan sát |
| --- | --- | --- |
| 01 | Đăng nhập, quên mật khẩu, Home và menu của hai vai trò | 6 trạng thái. Tên, điều hướng và menu nằm trong khung. |
| 02 | Danh mục | Tìm kiếm, đếm và cuộn tới cột thao tác. |
| 03 | Tạo danh mục | Biểu mẫu trống, bước nhập và nút xác nhận. |
| 04 | Sửa danh mục | Dữ liệu có sẵn, thứ tự và cờ hiển thị. |
| 05 | Sản phẩm | Bộ lọc dùng chung với No15, giữ lựa chọn tồn cho admin. |
| 06 | Tạo sản phẩm | Form, thêm cỡ, khoảng nhiệt độ tùy chọn, ảnh. |
| 07 | Sửa hàng kho chung và Siena | 2 trạng thái. Bổ sung tiêu đề mã cỡ và tồn kho, cập nhật tổng khi nhập. |
| 08 | Đơn quản trị | Lọc và danh sách. Liên kết quay về quản trị theo vai trò. |
| 09 | Đơn đang xử lý | Trên điện thoại, đọc đơn giá, số lượng, thành tiền và tồn trên cùng một thẻ. |
| 10 | Báo cáo, mở phần theo cỡ | Giữ bảng trên desktop, nhóm theo từng sản phẩm và cỡ trên điện thoại. Phân biệt kỳ bán và tồn hiện tại. |
| 11 | Người dùng | Bộ lọc tài khoản và bảng riêng, không chịu bố cục của bộ lọc sản phẩm. |
| 12 | Đăng ký | Form, thông tin mật khẩu và ảnh. |
| 13 | Kích hoạt thiếu mã | Kiểm tra cảnh báo và đường về đăng nhập. Kiểm tra token trong bộ chức năng riêng. |
| 14 | Hồ sơ | Hai khu thông tin và đổi mật khẩu. |
| 15 | Trang ảnh lớn cho khách và người mua, danh sách và chi tiết | 4 trạng thái. Nhãn nhiệt độ gắn với ảnh, không che nút zoom. Cỡ chọn có nền navy, cỡ hết hàng gạch ngang. Nút đóng nằm ngoài vùng cuộn. |
| 16 | Giỏ rỗng và giỏ Siena M/L | 2 trạng thái. Từng dòng có nhãn cỡ riêng. |
| 17 | Thông tin giao và xác nhận | 2 trạng thái. Dùng phản hồi xem trước thật của PHP, chưa ghi đơn khi chụp. |
| 18 | Danh sách và chi tiết đơn cá nhân | 2 trạng thái. Giữ số tiền và đơn vị cùng dòng khi đủ chỗ. Địa chỉ và tên dài tự ngắt. |

## Cách kiểm tra lại

1. Khởi tạo [QA độc lập](../../README.md) có SQL 01–06 và Mailpit. Đối chiếu cổng, tên DB, header của API và Vite trước khi bật biến thử. Bộ full dùng môi trường mới riêng.
2. Trong `final-frontend`, chạy `node node_modules/@playwright/test/cli.js test selection.spec.js`. Lặp lại với từng tùy chọn `--browser=firefox` và `--browser=webkit`. Có thể chạy thêm `nordic.spec.js`, `temperature.spec.js` và `variants.spec.js`. Bộ kiểm tra bố cục tên dài thay văn bản trên trang sau khi tải, không ghi tên giả vào DB.
3. Tại No15, chọn Siena ở 12 °C, dùng Space chọn M. Xem tồn M và tổng tồn trong chi tiết. Thử cuộn cuối ở 320 × 640, bấm đóng và kiểm tra vị trí bàn phím. Lặp lại từ ảnh lớn. Kiểm tra mẫu hết hàng Original và phóng to ảnh.
4. Thêm M và L, mở giỏ, nhập giao nhận, xem hai dòng trên xác nhận. Quay về giỏ và xóa cả hai. Dùng tài khoản admin mở chi tiết đơn, báo cáo và sửa Siena. Với cả hai vai trò, kiểm tra chi tiết đơn khi thu hẹp cửa sổ. Chỉ dùng tài khoản mẫu.

## Bằng chứng và giới hạn

- PASS `node scripts/task.mjs finish OPS-033 full` trên Docker mới. Đạt 153/153 Playwright Chromium, 2/2 Vitest, 9/9 kiểm tra điều phối và 12/12 workflow. PSR-12, ESLint, Prettier, build, API T2, tài khoản, T5 và giao dịch đồng thời đều đạt. Bản sao nâng cấp và khôi phục đã kiểm tra độc lập.
- PASS riêng `selection.spec.js` và `nordic.spec.js` trên Firefox và WebKit, mỗi trình duyệt 11/11.

- Trước khi sửa, hai nút lọc lệch 52 px ở 320 px. Bảng hàng No09 rộng dư 314 px, No18 dư 65 px. Khi tên 100 ký tự hoặc địa chỉ 70 ký tự không có khoảng trắng, thẻ và cả trang có thể tràn. Sau sửa, kiểm tra lại bằng `selection.spec.js`.
- Sau khi cuộn hết chi tiết, điểm giữa nút đóng phải bấm được. Đã thử thêm từ ảnh lớn ở chiều cao 640 px, rộng 320, 390, 541, 700 và 1280 px trên Chromium, Firefox, WebKit. 15/15 lượt đóng đúng và trả tiêu điểm về nút đã mở.
- Kiểm tra bằng trình duyệt tự động trên Windows. Chưa thử thiết bị vật lý, trình đọc màn hình hoặc triển khai máy chủ. Thư kiểm thử ở Mailpit. Không đổi màu nền kem, không dùng thêm ảnh cá nhân.

## Vấn đáp

1. Vì sao trang không tràn theo chiều ngang nhưng người mua vẫn có thể phải kéo sang phải để xem thành tiền?
2. Khi người mua chọn cỡ M, vì sao Vue hiển thị tồn M nhưng PHP vẫn phải kiểm tra lại tồn khi đặt hàng?
