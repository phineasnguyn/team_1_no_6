# T5.2 · Kiểm tra lại sau OPS-040

Ngày 26/12/2026, nhánh local `fix/t5-session-category`. Đối chiếu theo mã và tiêu chí trong [ma trận gốc](OPS-040.md). Giữ nguyên kết quả lịch sử ở đó để so sánh. Số nhóm nghiệp vụ khác với số ca Playwright. Một nhóm có thể cần cả giao diện, API và kiểm tra dữ liệu.

**Kết quả local** · Đã chạy 65/67 nhóm. 63 nhóm đạt trọn vẹn, 12b và 14a đạt các ca sửa đồng bộ phiên nhưng còn D01 về mật khẩu Unicode. EM2 và QA3 chưa chạy. Trong 53 nhóm của 18 màn hình, 51 đạt trọn vẹn, 2 còn D01. Trong 14 nhóm xuyên hệ thống, 12 đạt và 2 chưa chạy.

**Bộ tự động** · T5 full trên Docker đạt. Chromium 214/214, Vitest 4/4, kiểm tra công cụ agent 9/9, workflow 12/12. PHP PSR-12, ESLint, Prettier, bản dựng production và các nhóm API T2, accounts, T5, risk đạt. Firefox và WebKit mỗi trình duyệt đạt 51/51 ca chọn lọc về giá, URL danh sách, mở và lưu sản phẩm, lý do hủy. Bản xem thử Nordic Atelier đạt 10 kiểm thử và 7 nhóm giao diện riêng.

## Những thay đổi đã kiểm

- [F03](../plans/completed/T4-B05-2.md) · Trình duyệt trả chuỗi rỗng cả khi người dùng để trống và khi đang gõ `1e`. Kiểm thêm `validity.badInput`, chặn tìm kiếm sai, giữ số dòng, focus đúng ô và cho xóa lọc. Giá lọc quản trị tối thiểu 1, trang khách vẫn nhận 0. PHP trả 422 đúng trường.
- [No07](../plans/completed/T4-B07-1.md) · Đối chiếu mã trong URL, phản hồi và dữ liệu xác nhận. Loại lượt tải cũ, kể cả khi quay về cùng mã. Giữ ảnh và tên nháp khi người dùng quay lại trước lúc chuyển trang xong.
- [F06](../plans/completed/T5-C18-3.md) · Trước sửa, nhập 128 emoji ở No09 và No18 chỉ giữ 127. Sau sửa Vue và PHP cùng đếm điểm mã Unicode. Quá 255 giữ nháp và chặn ghi. Khi rời lý do Khác, không gửi nội dung đã ẩn.
- [No06 và No07](../plans/completed/T4-B07-2.md) · QA phát hiện lần bấm đầu bị bỏ qua sau khi lưu. Hai ca giữ GET đều thất bại trước sửa và đạt sau sửa. Tạo mới làm mới danh sách nền. Sửa xong chỉ tải danh sách khi rời trang. Bộ riêng 22/22. Kịch bản giữ GET mô phỏng POST để đếm số lệnh. QA độc lập kiểm tra lưu thật, đọc lại, thay ảnh và dọn sản phẩm qua API.

Antigravity đề xuất phần mã chính cho ba việc đầu. Codex tích hợp, bổ sung kiểm thử và xử lý các lỗi khi rà lại. Lượt Antigravity cho việc bổ sung hết thời gian chờ. Codex sửa trực tiếp. Rà tĩnh độc lập sau sửa không thấy lỗi chặn trong phạm vi này.

## Ma trận 18 màn hình

Cột bằng chứng ghi tên bộ kiểm thử hoặc tên log cục bộ không kèm phần mở rộng. Các tệp `*.spec.js` thuộc [Playwright](../../final-frontend/tests/). Các kịch bản kiểm tra riêng nằm ở [tests](../../tests/), [QA giao diện](../../final-frontend/qa/) và thư mục QA cục bộ. Giữ ảnh chụp, trace và log thô ngoài Git.

| Nhóm | Hành vi đã kiểm | Bằng chứng |
| --- | --- | --- |
| 01a–e | Đăng nhập, vai trò, đăng xuất, quên mật khẩu, lỗi dịch vụ, đổi phiên khi thiếu kênh đồng bộ | t2, session-outage, session-recheck, reset |
| 02a–b | Tìm, đếm và xóa. Chặn xóa danh mục có hàng, xóa được sau khi dọn sản phẩm | admin-pages, product |
| 03a–b | Ba bước, tên trùng và cờ hiện. Hai lượt lưu cùng tên trả 200 và 422, chỉ một dòng | category-concurrency, category-edit |
| 04a | Đổi mã, loại phản hồi cũ, giữ nháp. Ẩn và hiện Ivory, kho vẫn 5 | category-opening, extra |
| 05a–b | Tìm, Lọc, Enter, chuyển trang, đổi số dòng, giá dở, xóa lọc, kho 0/10/11 và điều kiện xóa | admin-prices, admin-pages, product, receipt |
| 06a–b | Tạo hàng, giá, tên trùng, giới hạn ảnh, xem trước và trở về ngay sau lưu | product-form, product-opening, product |
| 07a–b | Đổi ID với dấu gạch cuối, Back khi chờ phiên, giữ và thay ảnh, bản sửa cũ, tồn theo cỡ | product-opening, product, variants |
| 08a–b | Tìm đơn theo năm trường, ngày biên, nhiều trạng thái, tổng và lịch sử | order-search |
| 09a–d | Đổi đơn khi đang xác nhận, xử lý đồng thời, hoàn kho, lý do hủy, biên nhận và thư | order-target, cancel-reason, race, variants, receipt, f06 |
| 10a–c | Kỳ 1/12/24 tháng, biên sai, KPI, top 5, tồn thấp, hai biểu đồ đổi theo kỳ và bảng khớp API | report-period, extra, t5 |
| 11a–c | Khóa, mở, reset, xóa, dọn ảnh và phiên. 13 tài khoản chia trang 10 + 3 khớp cỡ 20 | account, accounts13, reset-failure |
| 12a–b | Đăng ký, Mailpit, trùng email, thử lại sau 25 giờ, đổi phiên trong tab khác. Xem D01 | registration-retry, account, register-session |
| 13a–b | Kích hoạt, thay token cùng tab. Trước, đúng và sau hạn lần lượt 200, 200, 410 | activation-boundary, activation |
| 14a–c | Phiên sau đổi mật khẩu, ngăn dữ liệu về muộn, giữ và thay ảnh, sai MIME. Xem D01 | profile-session, account |
| 15a–e | STT, giá, sắp xếp, tìm kiếm, URL, tải hiệu chỉnh, ẩn danh mục, ảnh, cỡ, nhiệt độ và trở về sau đăng nhập | catalog-url, shop-return, temperature, variants, product |
| 16a–c | Hai cỡ, tăng giảm, lỗi từng dòng, vượt kho, thu hồi phiên khi thêm, sửa và xóa | orders9, cart-row, cart-revocation |
| 17a–f | Đổi tài khoản, biên nhận, giỏ, địa chỉ, giá, tranh mua, hoàn tác lỗi lịch sử và thư sau commit | checkout-owner, checkout, checkout-stock, checkout-failure, variants |
| 18a–d | Chéo chủ 404, sai trạng thái 409, thu hồi phiên 403, hủy từ danh sách và chi tiết, Unicode và nháp ẩn | extra, revocation, order-return, cancel-reason, f06 |

## Các phép đối chiếu độc lập

- Hai admin Chromium và Firefox cùng chờ khóa đơn. Cả hai kịch bản đều nhận 200 và 409, gửi lại đều 409. Giao thành công tăng doanh thu 780.000 đồng. Hủy hoàn đủ tồn, doanh thu không tăng. Mỗi lần chuyển sang trạng thái cuối có một thư.
- Mua hai cỡ M và L, kho từng cỡ và tổng từ 5/5/14 còn 3/4/11. Hủy trả về 5/5/14. Mua lần nữa rồi giao thành công giữ 3/4/11 và tăng doanh thu 4.350.000 đồng.
- No09 với 255 emoji và No18 với 128 emoji trộn chữ đủ 255 điểm mã. Nhấp đúp gửi một POST, phát lại nhận 409. Lịch sử tăng một dòng, Mailpit tăng một thư, kho lần lượt từ 8 lên 10 và từ 20 lên 21. Nhập 256 hoặc toàn khoảng trắng không gửi qua giao diện, gọi API trực tiếp nhận 422.

## 14 nhóm xuyên hệ thống

| Nhóm | Kết quả | Đối chiếu |
| --- | --- | --- |
| DB1–2 | PASS | Giỏ mặc định 1, không null, ràng buộc duy nhất, số lượng dương, khóa ngoại và rollback. Xem db1, cart-schema |
| AT1–2 | PASS | Phiên, CSRF, quyền khách hàng và quản trị ở API. Xem t2, accounts, risk và receipt |
| EM1 | PASS | Mailpit ngừng hoạt động. Đăng ký và reset hoàn tác, đơn đã commit được giữ. Xem mail-failure |
| EM2 | NOT RUN | Chỉ dùng Mailpit, không gửi Gmail hoặc thư bên ngoài |
| NC1–4 | PASS | HTTP 403, từ chối root, biên 23/24/25 giờ, kích hoạt đồng thời, lỗi ảnh trước và sau giao dịch, lỗi khóa ngoại. Xem batch-http, batch-qa |
| NC5 | PASS | Cron Docker lúc 20:01:01 và 20:02:01 xóa lần lượt 1 và 0 tài khoản thử. Sau khi dừng, theo dõi thêm 65 giây không thấy lượt thứ ba. Xem cron |
| QA1 | PASS | Docker riêng, winter_test, Mailpit, seed 32 đơn, 17 sản phẩm, giỏ và hộp thư trống. Nâng cấp trên bản sao và phục hồi đạt. Xem upgrade và T4-B07-2-finish |
| QA2 | PASS | Kiểm tra mốc T5, workflow và dải commit cục bộ. Xem phần tái kiểm |
| QA3 | NOT RUN | Chưa đẩy nhánh. Lượt CI của bản T5.2 cũ không chứng minh cho mã hiện tại |

## Tái kiểm và giới hạn

Trên [môi trường QA riêng](windows.md), xác minh tên DB, cổng, máy chủ thư và dấu hiệu cô lập trước khi chạy các lệnh có ghi. Mỗi kịch bản thay đổi dữ liệu cần đúng seed của nó. Tách các lần chạy trình duyệt khỏi DB của bộ full.

```powershell
node scripts/check.mjs full
node scripts/verify-checkpoint.mjs T5
node scripts/gate.mjs range checkpoint-t5.1 HEAD fix/t5-session-category
git diff --check 18fb7ae HEAD
```

- D01 vẫn cần quyết định cho No12 và No14. Trường hợp thử 26 ký tự chiếm 72 byte qua kiểm tra đăng ký, 25 ký tự chiếm 73 byte trả 422 ở cả đăng ký và hồ sơ. Đề mô tả 8–32 ký tự. Kết quả hồi quy xác nhận hành vi hiện hành và việc sửa F04/F05. Chưa kết luận hỗ trợ mọi mật khẩu Unicode dài tối đa 32 ký tự.
- Kiểm tra giao diện di động dùng kích thước trình duyệt giả lập. Kiểm tra F06 áp dụng cho lý do hủy. Ghi chú giao hàng dùng trường riêng, ngoài phạm vi thay đổi.
- Không dùng dữ liệu demo, không gửi thư ra ngoài và không thay đổi GitHub. Có thể chạy lại các ca lỗi qua liên kết tới từng kế hoạch ở đầu báo cáo.
