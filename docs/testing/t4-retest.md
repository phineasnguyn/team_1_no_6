# Kiểm thử lại T4 · bước 4–7

Bản làm việc từ db99b37, ngày 20/12/2026. Các dòng mô tả kết quả ở bước sửa. Khi bàn giao phải kiểm lại từ SHA sạch và ghi kết quả độc lập. Không đổi seed, main, tag hoặc gửi email thật. Không có báo cáo, hồ sơ, đơn cá nhân hoặc batch ở T4.

- Lệnh full trong [QA Windows](windows.md) chạy Playwright Chromium, t2, accounts, risk và quality gate. Chạy thêm trong final-frontend `npx playwright test tests/catalog-url.spec.js --browser firefox -g "direct link"`.
- Trên các stack riêng đã đối chiếu mã QA của hai worker, cổng DB và proxy, chạy `node tests/api/<tên>.mjs` cho category-edit, receipt, checkout-stock, cart-revocation. Dùng giỏ trống và seed mới cho từng phép thử. Với cart-revocation chỉ cấp tạm SELECT hai bảng data_locks và data_lock_waits của performance_schema rồi thu hồi. Không dùng mật khẩu root.
- Trong final-api dùng `php ../tests/api/<tên>.php` cho cart-schema, activation-boundary, registration-retry, reset-failure, checkout-failure và order-search. Cho phép tạo bảng tạm ở DB QA, dùng ảnh riêng. Xem [nâng cấp](../architecture/upgrades.md).
- mail-failure.mjs cần stack riêng với SMTP không lắng nghe trên loopback, MAIL_FAILURE_API bằng API_URL của stack đó. Chỉ chạy trên DB dùng một lần. Đối chiếu trạng thái đơn 1 khi lỗi gửi, rollback đăng ký và cấp lại. Mailpit của stack bình thường phải trống trước full.
- Dữ liệu mô phỏng trong admin-pages dùng 32 đơn để chuyển tiếp từ trang 2. order-search.php kiểm SQL thật qua fixture trong transaction rồi rollback. AT1 kiểm cả hai chiều sai quyền. AT2 gốc dành riêng T5.

| Mã | Thao tác | Kết quả bước sửa | Bằng chứng |
| --- | --- | --- | --- |
| 01a | Đăng nhập hai vai, gửi sai mật khẩu và truy cập API trái quyền. | PASS | risk, t2 |
| 01b | Thử trường trống, độ dài sai, đăng xuất ở 390 và 1280 px. | PASS | t2.spec, t2 |
| 01c | Ngắt API phiên, sau đó chỉ ngắt API đếm giỏ. | PASS | session-outage |
| 01d | Gửi quên mật khẩu cho email có và chưa có, thử lần thứ sáu. | PASS | accounts |
| 01e | Chuyển tab sau thu hồi phiên, đổi đường dẫn đăng ký và quên mật khẩu. | PASS | account-routes, revocation |
| 02a | Tìm danh mục và kiểm đếm, hủy xóa, xóa dòng cuối trang. | PASS | t2.spec |
| 02b | Xóa danh mục còn sản phẩm với quyền admin. | PASS | t2 |
| 03a | Để trống, nhập trùng, thử thứ tự 0 và 999, hiện và ẩn. | PASS | t2, t2.spec |
| 03b | Hai phiên admin cùng xem trước và gửi một tên mới song song. | PASS | category-edit |
| 04a | Xem trước rồi đổi tên, thứ tự và ẩn danh mục 2, sau đó phục hồi. | PASS | category-edit |
| 05a | Lọc kho, gửi giá tối thiểu sai, chuyển 10/20 dòng, thử tìm rỗng. | PASS | receipt, admin-pages |
| 05b | Xóa sản phẩm đã có đơn và đổi bộ lọc lúc xóa chậm. | PASS | receipt, admin-pages |
| 06a | Đưa tệp giả JPG, sau đó ảnh thật rồi xác nhận thêm. | PASS | t4.spec |
| 06b | Thử tên trùng, biên giá và kho, ảnh 2 MiB và hơn một byte. | PASS | product-form.spec |
| 07a | Sửa tồn 6 thành 4 không tải ảnh khác rồi xóa sản phẩm thử. | PASS | t4.spec |
| 07b | Sửa từ bản tồn cũ, thay ảnh lần nữa từ bản mới. | PASS | product-form.spec |
| 08a | Đặt hàng rồi dùng quản trị tìm theo mã. | PASS | t4.spec |
| 08b | Lọc ngày biên, trạng thái, khách, tìm nhiều trang và đảo ngày. | PASS | order-search.php, order-search.spec, admin-pages |
| 09a | Mở xác nhận đơn 11, nhập ghi chú A, đổi URL sang 22, thử giao, hoàn tất, hủy. | PASS | order-target |
| 09b | Cho hai thao tác chuyển trạng thái cuối tranh cùng một đơn. | PASS | risk |
| 09c | Hai thao tác hủy đồng thời trên một đơn mới. | PASS | risk, hai admin |
| 09d | Giao rồi hoàn tất đơn Ivory đã mua, xem thư và doanh thu. | PASS | receipt, tổng đơn hoàn tất và ba thư, báo cáo ở T5 |
| 11a | Khóa, mở user thử, cấp lại mật khẩu và đăng nhập. | PASS | accounts |
| 11b | Hai admin cấp lại đồng thời, sau đó giả lập lỗi gửi. | PASS | accounts, reset-failure.php |
| 11c | Tìm user, đổi trang, xóa user có đơn, rời hộp cấp lại. | PASS | receipt, admin-pages, reset |
| 12a | Đăng ký rồi đọc thư kích hoạt bằng Mailpit. | PASS | accounts |
| 12b | Thử dữ liệu sai, ảnh thật, email trùng, đăng ký lại sau 25 giờ. | PASS | registration.spec, registration-retry.php |
| 13a | Thử token sai, hai phiên cùng dùng, dùng lại và kiểm trước, đúng, sau hạn. | PASS | accounts, activation-boundary.php |
| 13b | Đổi token trong tab khi yêu cầu cũ trả 200 hoặc 410 muộn. | PASS | activation.spec |
| 15a | Mở Ivory trang 1 và danh sách trang 2 trên Firefox. | PASS | catalog-url trên Firefox |
| 15b | Mở Ivory trang 2, trang 999, từ khóa rỗng kết quả trang 9, cỡ 20 trang 8. | PASS | catalog-url |
| 15c | Tìm theo mô tả, đổi thứ tự, lọc giá, xem hàng hết và danh mục ẩn. | PASS | t2, shop-return.spec |
| 15d | Sửa URL trong tab, thử trang sai định dạng, trả phản hồi muộn hoặc lỗi. | PASS | catalog-url.spec |
| 15e | Yêu cầu thêm giỏ khi chưa đăng nhập rồi đăng nhập, thử trên 390 và 1280 px. | PASS | shop-return.spec |
| 16a | Thêm Ivory vào giỏ cá nhân, tăng số lượng trước khi mua. | PASS | t4.spec |
| 16b | Sửa dòng lỗi, đổi tồn, thử xóa dòng. | PASS | cart-row.spec |
| 16c | Giữ khóa, thu hồi phiên trong lúc thêm, sửa, xóa giỏ rồi nhả khóa. | PASS | cart-revocation |
| 17a | A nhập địa chỉ, đổi phiên sang B khi mở xác nhận. | PASS | checkout-owner, checkout |
| 17b | Tạo hai giỏ và địa chỉ giống nhau, so phiên bản xác nhận khi đổi chủ. | PASS | risk, checkout-stock |
| 17c | Hai người tranh chiếc cuối và thử giỏ thiếu kho. | PASS | risk |
| 17d | Đổi giá, tên, địa chỉ, số lượng, danh mục hoặc tạo lại cùng giỏ. | PASS | checkout-stock |
| 17e | Gây lỗi ghi lịch sử, kiểm đơn, dòng hàng, giỏ và kho. | PASS | checkout-failure.php |
| 17f | Mua đủ ba bước và đối chiếu thư với đơn thật trên QA. | PASS | receipt, t4.spec |
| DB1 | Xem cấu trúc carts và thử thêm không chỉ định quantity trên T5. | PASS | cart-schema, OPS-012 |
| DB2 | Thử trùng khóa giỏ, sai số lượng, sai khóa ngoại rồi rollback. | PASS | cart-schema.php |
| AT1 | Gửi thao tác ghi thiếu CSRF và gọi API sai vai trò. | PASS | risk |
| AT2 | User gọi báo cáo và admin gọi hồ sơ khách. | N/A | Không có hai endpoint của T5. Xem AT1 và receipt cho các quyền T4 |
| EM1 | Dùng SMTP lỗi trên stack riêng khi đăng ký, reset và đặt hàng. | PASS | mail-failure, checkout-failure.php |
| EM2 | Xác minh thư đăng ký đến hộp thư bên ngoài được phép nhận. | CHỜ | Chỉ dùng Mailpit |
| QA1 | Tạo Compose mới, khởi tạo SQL, kiểm API qua Vue, chạy full từng bản. | Windows | Windows, 2 PHP, MySQL, Vite, Mailpit. Compose chờ CI |
| QA2 | Kiểm workflow, hook, bằng chứng, lịch sử của nhánh phát triển. | PASS | gates.test và range sau db99b37 |
| QA3 | Chạy GitHub Actions trên SHA đã đẩy khi đủ điều kiện. | CHỜ | Chỉ chạy sau khi đẩy nhánh |
