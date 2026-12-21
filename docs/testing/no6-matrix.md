# No6 · Ma trận kiểm thử ngày 20/12/2026

Đây là kết quả lịch sử. Xem [lượt kiểm lại 67 nhóm trên release/t5 ngày 21/12](OPS-018.md) để biết trạng thái mới hơn.

**Giữ cả hai nhánh tại local.** T4 có 5 nhóm lỗi thuộc 4 vấn đề. Hai vấn đề nghiêm trọng là gửi thao tác nhầm đơn và dùng lại dữ liệu giữa hai người mua. Xem [thứ tự sửa và chạy lại](no6-retest.md).

- T4 tại db99b37 và T5 từ 5034025 qua 786b7d6 đến 2f7c28b. Kết quả cộng dồn theo [OPS-009](OPS-009.md) và [NC-A00-1](NC-A00-1.md), gồm các yêu cầu T2 trên từng bản. Không chạy lại riêng main T2.2, không suy ra T4 đạt từ kết quả T5.
- Một dòng gom các phép thử có cùng mục đích. Một lỗi có thể ảnh hưởng nhiều dòng. 17a và 17b cùng liên quan đổi chủ. Các số dưới đây không phải số test tự động hoặc điểm chấm. [Phân công và phạm vi](../requirements/checkpoints.md).
- PASS có bằng chứng cho tình huống nêu rõ. FAIL đã tái hiện. RÀ SOÁT có rủi ro từ mã, cần chạy xác nhận. CHƯA THỬ thiếu bằng chứng trên đúng bản trong vòng này. CHỜ phụ thuộc điều kiện. N/A ngoài phạm vi mốc. P0 ưu tiên cao nhất, sau đó P1, P2. Mọi FAIL đều chặn đẩy theo yêu cầu.
- Tên rút gọn có đuôi .spec tương ứng final-frontend/tests/*.spec.js. Tên kiểm thử API tương ứng tests/api/*.mjs hoặc tệp PHP ghi rõ. Những ca thử thủ công được mô tả bên dưới. Các dòng PASS chỉ xác nhận đúng hành vi đã thử.

| Nhánh | PASS | FAIL | RÀ SOÁT | CHƯA THỬ | CHỜ | N/A | Tổng |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T4 | 15 | 5 | 2 | 28 | 2 | 15 | 67 |
| T5 | 65 | 0 | 0 | 0 | 2 | 0 | 67 |

## Ma trận theo màn hình và chức năng chung

| Mã | Phạm vi | Ưu tiên | T4 | T5 | Tình huống và thao tác | Kết quả mong đợi | Bằng chứng hoặc giới hạn |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 01a | No01 | P0 | PASS | PASS | Đăng nhập hai vai, gửi sai mật khẩu và truy cập API trái quyền. | Sai mật khẩu bị từ chối, user không vào được quản trị. | risk, t2 |
| 01b | No01 | P1 | CHƯA THỬ | PASS | Thử trường trống, độ dài sai, đăng xuất ở 390 và 1280 px. | Hiện lỗi đúng ô, đúng Home và menu theo phiên, trở về login khi thoát. | t2.spec, t2 |
| 01c | No01 | P0 | RÀ SOÁT | PASS | Ngắt API phiên, sau đó chỉ ngắt API đếm giỏ. | Đóng màn bảo vệ nếu chưa rõ phiên, vẫn giữ phiên khi chỉ lỗi giỏ. | T4 main.js cần thử. T5 session-outage.spec |
| 01d | No01 | P1 | PASS | PASS | Gửi quên mật khẩu cho email có và chưa có, thử lần thứ sáu. | Phản hồi không lộ tài khoản, không gửi ngay, chặn quá giới hạn. | accounts |
| 01e | No01 | P1 | CHƯA THỬ | PASS | Chuyển tab sau thu hồi phiên, đổi đường dẫn đăng ký và quên mật khẩu. | Không dùng lại phiên hay gửi biểu mẫu của màn cũ. | account-routes.spec, revocation.spec |
| 02a | No02 | P1 | CHƯA THỬ | PASS | Tìm danh mục và kiểm đếm, hủy xóa, xóa dòng cuối trang. | Đúng số sản phẩm, hủy không ghi, quay về trang hợp lệ. | t2.spec |
| 02b | No02 | P0 | PASS | PASS | Xóa danh mục còn sản phẩm với quyền admin. | Bị chặn 409, không mất sản phẩm. | t2 |
| 03a | No03 | P1 | CHƯA THỬ | PASS | Để trống, nhập trùng, thử thứ tự 0 và 999, hiện và ẩn. | Ba bước, xem trước chưa lưu, chỉ ghi giá trị hợp lệ. | t2, t2.spec |
| 03b | No03 | P0 | CHƯA THỬ | PASS | Hai phiên admin cùng xem trước và gửi một tên mới song song. | Một 200, một 422, tìm lại đúng một dòng. | API bổ sung r24 |
| 04a | No04 | P1 | CHƯA THỬ | PASS | Xem trước rồi đổi tên, thứ tự và ẩn danh mục 2, sau đó phục hồi. | Ivory hiện trước khi lưu, ẩn sau khi lưu, hiện lại khi phục hồi. | API bổ sung r24, tên rỗng 422 |
| 05a | No05 | P1 | CHƯA THỬ | PASS | Lọc kho, gửi giá tối thiểu sai, chuyển 10/20 dòng, thử tìm rỗng. | Lọc đúng khoảng, giá sai 422, STT và trang đúng bộ lọc. | t5, admin-pages.spec |
| 05b | No05 | P0 | CHƯA THỬ | PASS | Xóa sản phẩm đã có đơn và đổi bộ lọc lúc xóa chậm. | Từ chối 409 khi có đơn, không ghi đè kết quả mới. | t5, admin-pages.spec |
| 06a | No06 | P1 | PASS | PASS | Đưa tệp giả JPG, sau đó ảnh thật rồi xác nhận thêm. | Chặn ảnh giả, sản phẩm hợp lệ xuất hiện một lần. | t4.spec |
| 06b | No06 | P1 | CHƯA THỬ | PASS | Thử tên trùng, biên giá và kho, ảnh 2 MiB và hơn một byte. | Chỉ nhận đúng MIME và trong giới hạn, giữ dữ liệu khi sửa. | product-form.spec |
| 07a | No07 | P1 | PASS | PASS | Sửa tồn 6 thành 4 không tải ảnh khác rồi xóa sản phẩm thử. | Danh sách hiển thị 4, xóa thành công khi chưa có đơn. | t4.spec |
| 07b | No07 | P0 | CHƯA THỬ | PASS | Sửa từ bản tồn cũ, thay ảnh lần nữa từ bản mới. | Xung đột 409, không mất ảnh hợp lệ, cập nhật mới thành công. | product-form.spec |
| 08a | No08 | P1 | PASS | PASS | Đặt hàng rồi dùng quản trị tìm theo mã. | Trả đúng đơn và xem được chi tiết. | t4.spec |
| 08b | No08 | P1 | CHƯA THỬ | PASS | Lọc ngày biên, trạng thái, khách, tìm nhiều trang và đảo ngày. | Tổng loại đơn hủy trên toàn tập, lịch sử đúng thứ tự, báo khoảng sai. | order-search.php, order-search.spec |
| 09a | No09 | P0 | FAIL | PASS | Mở xác nhận đơn 11, nhập ghi chú A, đổi URL sang 22, thử giao, hoàn tất, hủy. | Hủy xác nhận cũ, không gửi dữ liệu A cho 22. | OPS-009, order-target.spec. T4 sai cả 3 POST đã chặn |
| 09b | No09 | P0 | PASS | PASS | Cho hai thao tác chuyển trạng thái cuối tranh cùng một đơn. | Một bên thành công, lịch sử và tồn khớp trạng thái cuối. | risk |
| 09c | No09 | P0 | PASS | PASS | Hai thao tác hủy đồng thời trên một đơn mới. | Hoàn đúng một lần, không hoàn vượt kho. | risk. T4 hai admin, T5 admin và user |
| 09d | No09 | P1 | CHƯA THỬ | PASS | Giao rồi hoàn tất đơn Ivory đã mua, xem thư và doanh thu. | 1→2→3, tăng 690.000 đồng, một thư đặt và hai thư trạng thái. | OPS-009, Mailpit |
| 10a | No10 | P1 | N/A | PASS | Đối chiếu KPI, top 5, tồn thấp và doanh thu cho 1, 12, 24 tháng. | Khớp SQL theo ngày hoàn tất, kỳ trống bằng 0, chặn kỳ quá dài. | report-period.php, t5 |
| 10b | No10 | P1 | N/A | PASS | Đổi tháng chưa áp dụng, trả kết quả cũ muộn, mở liên kết kho. | Tiêu đề khớp dữ liệu đang hiển thị, lọc kho đúng. | t5.spec |
| 10c | No10 | P2 | N/A | PASS | Mở báo cáo và đổi kỳ, kiểm hai biểu đồ nâng cao. | Có hai canvas, biểu đồ hiển thị, đối chiếu số liệu riêng ở 10a. | t5.spec, không so khớp từng điểm ảnh |
| 11a | No11 | P0 | PASS | PASS | Khóa, mở user thử, cấp lại mật khẩu và đăng nhập. | Thu hồi phiên cũ, mật khẩu mới trong Mailpit hoạt động. | accounts |
| 11b | No11 | P0 | CHƯA THỬ | PASS | Hai admin cấp lại đồng thời, sau đó giả lập lỗi gửi. | Một thư khi thành công, lỗi giữ mật khẩu, cờ yêu cầu và phiên. | accounts, reset-failure.php |
| 11c | No11 | P1 | CHƯA THỬ | PASS | Tìm user, đổi trang, xóa user có đơn, rời hộp cấp lại. | Không xóa user có đơn, không giữ địa chỉ người nhận cũ. | admin-pages.spec, reset.spec, t5 |
| 12a | No12 | P1 | PASS | PASS | Đăng ký rồi đọc thư kích hoạt bằng Mailpit. | Có tài khoản chờ xác nhận, liên kết kích hoạt đúng. | accounts |
| 12b | No12 | P1 | CHƯA THỬ | PASS | Thử dữ liệu sai, ảnh thật, email trùng, đăng ký lại sau 25 giờ. | Đúng lỗi từng ô, kiểm trùng cả hai bước, thay ảnh và tài khoản hết hạn. | registration.spec, registration-retry.php |
| 13a | No13 | P0 | CHƯA THỬ | PASS | Thử token sai, hai phiên cùng dùng, dùng lại và kiểm trước, đúng, sau hạn. | Chỉ một lần thành công, đúng 24 giờ còn hợp lệ, quá hạn 410. | accounts, activation-boundary.php |
| 13b | No13 | P1 | CHƯA THỬ | PASS | Đổi token trong tab khi yêu cầu cũ trả 200 hoặc 410 muộn. | Chỉ kết quả của liên kết mới được hiển thị. | activation.spec |
| 14a | No14 | P0 | N/A | PASS | Sửa hồ sơ, thay mật khẩu Unicode, thử sai độ dài, thử bằng admin. | Lỗi đúng trường, đăng nhập lại được với mật khẩu mới, admin bị chặn. | accounts, t5, t5.spec |
| 14b | No14 | P0 | N/A | PASS | Rời hồ sơ khi phản hồi đang chờ và thay phiên. | Không hiển thị dữ liệu hồ sơ của phiên trước. | registration.spec |
| 14c | No14 | P1 | N/A | PASS | Đổi avatar, lưu không đính kèm, gửi ảnh giả, đổi ảnh hợp lệ lần hai. | Giữ ảnh khi bỏ trống hoặc sai 422, ảnh mới đọc được, ảnh cũ không còn. | API bổ sung r24 |
| 15a | No15 | P1 | PASS | PASS | Mở Ivory trang 1 và danh sách trang 2 trên Firefox. | Một Ivory STT 01, trang 2 có STT 11–16. | OPS-009, hai URL hợp lệ |
| 15b | No15 | P2 | FAIL | PASS | Mở Ivory trang 2, trang 999, từ khóa rỗng kết quả trang 9, cỡ 20 trang 8. | Về trang 1, 2, 1, 1 tương ứng, sửa URL và giữ bộ lọc. | OPS-009, T4 lần lượt 2/1, 999/2, 9/1, 8/1 |
| 15c | No15 | P1 | CHƯA THỬ | PASS | Tìm theo mô tả, đổi thứ tự, lọc giá, xem hàng hết và danh mục ẩn. | Đủ bốn thứ tự, hiện hàng hết, ẩn hàng nội bộ, giá dở dang báo lỗi. | t2, shop-return.spec |
| 15d | No15 | P1 | CHƯA THỬ | PASS | Sửa URL trong tab, thử trang sai định dạng, trả phản hồi muộn hoặc lỗi. | Hiệu chỉnh tối đa một lần, dữ liệu cũ không ghi đè, thử lại được. | catalog-url.spec |
| 15e | No15 | P1 | CHƯA THỬ | PASS | Yêu cầu thêm giỏ khi chưa đăng nhập rồi đăng nhập, thử trên 390 và 1280 px. | Về trang đã áp dụng, giữ đúng lọc, không khôi phục nháp chưa tìm. | shop-return.spec |
| 16a | No16 | P1 | PASS | PASS | Thêm Ivory vào giỏ cá nhân, tăng số lượng trước khi mua. | Giỏ đúng user và số lượng cập nhật được. | t4.spec |
| 16b | No16 | P1 | CHƯA THỬ | PASS | Sửa dòng lỗi, đổi tồn, thử xóa dòng. | Hoàn nguyên lượng sai, báo đúng dòng, chỉ xóa mục của mình. | cart-row.spec |
| 16c | No16 | P0 | RÀ SOÁT | PASS | Giữ khóa, thu hồi phiên trong lúc thêm, sửa, xóa giỏ rồi nhả khóa. | Từ chối phiên cũ và không đổi dòng giỏ. | T4 cart.php cần thử. T5 r24 chờ khóa thật, 3 lần 403, giỏ giữ nguyên. |
| 17a | No17 | P0 | FAIL | PASS | A nhập địa chỉ, đổi phiên sang B khi mở xác nhận. | Không để B nhìn thấy hoặc gửi địa chỉ của A. | OPS-009, checkout.spec. T4 còn địa chỉ A |
| 17b | No17 | P0 | FAIL | PASS | Tạo hai giỏ và địa chỉ giống nhau, so phiên bản xác nhận khi đổi chủ. | Không dùng chung xác nhận giữa hai chủ khác nhau. | T4 hai preview cùng phiên bản. T5 checkout-stock. Không đặt chéo trên T4 |
| 17c | No17 | P0 | PASS | PASS | Hai người tranh chiếc cuối và thử giỏ thiếu kho. | Chỉ một người mua được, không trừ một phần giỏ thiếu hàng. | risk |
| 17d | No17 | P0 | CHƯA THỬ | PASS | Đổi giá, tên, địa chỉ, số lượng, danh mục hoặc tạo lại cùng giỏ. | Từ chối xác nhận cũ, nếu chỉ thay tồn vẫn đủ thì trừ đúng lượng. | checkout-stock |
| 17e | No17 | P0 | CHƯA THỬ | PASS | Gây lỗi ghi lịch sử, kiểm đơn, dòng hàng, giỏ và kho. | Hoàn tác đồng thời tất cả thay đổi. | checkout-failure.php |
| 17f | No17 | P1 | CHƯA THỬ | PASS | Mua đủ ba bước và đối chiếu thư với đơn thật trên QA. | Một thư đúng người, thời điểm, dòng hàng, tổng và địa chỉ. | risk, OPS-009 |
| 18a | No18 | P0 | N/A | PASS | Truy vấn đơn người khác, hủy đơn đang giao hoặc đã giao. | Chỉ thấy đơn của mình, chi tiết người khác 404, hủy sai trạng thái 409. | t5, risk, OPS-009 |
| 18b | No18 | P0 | N/A | PASS | Giữ khóa đơn, thu hồi phiên sau khi xác minh có chờ rồi nhả khóa. | 403, đơn, lịch sử và tồn giữ nguyên. | revocation trên Docker |
| 18c | No18 | P1 | N/A | PASS | Hủy từ trang cuối đang lọc, thử từ chi tiết và đơn vừa chuyển trạng thái. | Giữ đúng bộ lọc hoặc chi tiết, không dùng lại dòng cũ. | order-return.spec, order-target.spec |
| 18d | No18 | P1 | N/A | PASS | Mở popup, chọn lý do khác, thử sai độ dài, tranh chấp với giao hàng. | Chặn lý do sai, chỉ một kết quả, thư khớp lịch sử. | risk, order-return.spec |
| DB1 | SQL | P1 | FAIL | PASS | Xem cấu trúc carts và thử thêm không chỉ định quantity trên T5. | quantity NOT NULL DEFAULT 1. | T4 thiếu DEFAULT 1, T5 cart-schema.php |
| DB2 | SQL | P1 | CHƯA THỬ | PASS | Thử trùng khóa giỏ, sai số lượng, sai khóa ngoại rồi rollback. | UNIQUE, CHECK và hai FK chặn, dữ liệu phục hồi. | cart-schema.php |
| AT1 | Quyền | P0 | PASS | PASS | Gửi thao tác ghi thiếu CSRF và gọi API sai vai trò. | Máy chủ từ chối, không phụ thuộc chặn trang Vue. | risk |
| AT2 | Quyền | P0 | CHƯA THỬ | PASS | User gọi báo cáo và admin gọi hồ sơ khách. | Cả hai bị chặn 403. | t5 |
| EM1 | Email | P0 | CHƯA THỬ | PASS | Dùng SMTP lỗi trên stack riêng khi đăng ký, reset và đặt hàng. | Đăng ký và reset hoàn tác, đơn đã commit vẫn còn. | mail-failure, checkout-failure.php |
| EM2 | Email | P1 | CHỜ | CHỜ | Xác minh thư đăng ký đến hộp thư bên ngoài được phép nhận. | Đến đúng hộp thư, liên kết mở được, lưu bằng chứng đã che. | T4-A12-1, chỉ dùng Mailpit theo lựa chọn |
| NC1 | Batch | P0 | N/A | PASS | GET đường dẫn batch và chạy bộ QA bằng root. | HTTP 403, bộ thử từ chối root, không dọn dữ liệu. | NC-A00-1 |
| NC2 | Batch | P1 | N/A | PASS | Chạy bằng www-data trên volume mới, 23/24/25 giờ và chạy lại. | Chỉ xóa tài khoản chưa kích hoạt quá hạn cùng ảnh, log lần lượt 1 và 0. | batch-qa.php, NC-A00-1 |
| NC3 | Batch | P0 | N/A | PASS | Mô phỏng cập nhật trạng thái đang giữ khóa rồi thử lỗi FK giữa hai lần xóa. | Tài khoản vừa hoạt động được giữ, lỗi FK hoàn tác cả hai và giữ ảnh. | batch-qa.php |
| NC4 | Batch | P1 | N/A | PASS | Thư mục ảnh chỉ đọc và giả lập unlink lỗi sau commit. | Trước commit giữ tài khoản, sau commit báo ảnh sót. Hai lỗi exit 1. | batch-qa.php, NC-A00-1 |
| NC5 | Batch | P2 | N/A | PASS | Thử 5 trường lịch bằng crond cô lập rồi gọi lệnh qua PowerShell. | Có dấu phút 00, CLI thật chạy thành công và ghi log. | NC-A00-1, chưa cài lịch trên host |
| QA1 | Nền tảng | P1 | PASS | PASS | Tạo Compose mới, khởi tạo SQL, kiểm API qua Vue, chạy full từng bản. | Dữ liệu mẫu đúng mốc, lint, Vitest, build và suite gốc đạt. | OPS-009. T4 chỉ 3 ca trình duyệt, T5 có 107 |
| QA2 | Git | P1 | CHƯA THỬ | PASS | Kiểm workflow, hook, bằng chứng, lịch sử của nhánh phát triển. | Kiểm được commit mới và chặn thay đổi sai phạm vi. | T5 gates.test, T4 range miễn trừ cả lịch sử cũ |
| QA3 | Git | P1 | CHỜ | CHỜ | Chạy GitHub Actions trên SHA đã đẩy khi đủ điều kiện. | CI đúng SHA kết thúc thành công trên từng nhánh. | Chưa đẩy, chưa có run cho ứng viên |

## Bằng chứng bổ sung trên T5

- Vòng 19 và vòng 20 chạy full riêng trên dữ liệu mới, đều đạt 107/107 Playwright Chromium, 2/2 Vitest, 7/7 workflow, PSR-12, ESLint, Prettier, build và các nhóm API. Các ca SMTP lỗi, thử lịch, Firefox và chờ khóa là kiểm tra bổ sung ngoài full. Không cộng hai lần chạy thành số ca riêng.
- Sau sửa batch, QA r24 kiểm API danh mục với hai cookie và CSRF độc lập. Hai preview trước ghi, gửi song song cho một tên mới, nhận 200 và 422, truy vấn đúng một bản ghi rồi dọn. Đổi tên, thứ tự 123 và ẩn danh mục 2, trước preview và sau preview tìm Ivory đều được một kết quả, sau lưu là 0, phục hồi lại 1. Tên rỗng bị từ chối.
- Hồ sơ trên r24 dùng multipart với ảnh mẫu 12 và 14, lưu trống ở giữa giữ ảnh đầu, JPG giả bị chặn 422. Đổi ảnh hợp lệ xong, phiên trả ảnh mới, GET ảnh mới thành công và ảnh cũ không còn đọc được.
- Giỏ trên r24 áp dụng cách giữ khóa của revocation.mjs cho từng thao tác add, set, delete ở shop/cart.php. Khóa user 1 và tăng phiên bản trong transaction, chỉ commit khi performance_schema xác nhận cùng luồng đang chặn request. Cả ba HTTP 403, GET từ phiên mới bằng trạng thái trước thử. Đã thu hồi quyền đọc bảng khóa và dừng stack thử. Các ca r24 bổ sung được chạy trực tiếp, chưa tích hợp vào full.
- Chỉ dùng [Mailpit](mailpit-t5.md). Không thử hộp thư ngoài, tunnel, cài crontab trên host, đĩa đầy hoặc mọi tổ hợp thiết bị. Quyết định không đẩy dựa vào lỗi T4, không dựa vào việc chưa có CI.
