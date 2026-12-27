# VPS-06 · Biên bản kiểm thử trước khi bàn giao

Ngày 27/12/2026. Ứng dụng T5.4 với phần dựng riêng cho 100 sản phẩm, proxy HTTPS và dịch vụ gửi thật. [Phạm vi No6](../requirements/checkpoints.md) gồm 18 màn hình. Có màn hình là bước của một luồng, không có URL độc lập.

## Hai môi trường

**Website công khai** dùng 100 món. Antigravity viết kịch bản đọc trang và kiểm quyền theo vai trò. Codex đối chiếu mã với router, bổ sung chờ đúng tiêu đề và phản hồi, kiểm cả hai lần tải giỏ và chuyển hướng sai quyền rồi chạy bằng trình duyệt. Không chuyển thông tin quản trị cho Antigravity. Lượt CLI đầu quá hạn, lượt rút gọn trả mã đúng nhánh và kế hoạch. Không ghi thông tin đăng nhập vào biên bản, trace hoặc repo.

- [Kịch bản vai trò](../../tests/vps-roles.mjs) nhận Page đã mở đúng website và vai trò guest, user hoặc admin. Mỗi vai trò dùng context riêng. Gọi auditRole sau khi xác minh phiên. Đăng xuất ở finally và kiểm lại actor rỗng. Chỉ đăng nhập, đăng xuất và đọc dữ liệu. Đăng nhập user cập nhật last_login theo thiết kế.
- PASS 5 lượt khách, 4 lượt user, 6 lượt admin. Home kiểm hai vai trò nên có 14 đường dẫn riêng. Với API danh sách user và đơn cá nhân, khách nhận 401, sai vai trò nhận 403, đúng vai trò nhận 200. Kiểm Vue chặn khách mở hồ sơ, user mở quản trị và admin mở đơn cá nhân.
- PASS 10 trang × 10 và 5 trang × 20, 10 truy vấn lọc, tìm, sắp xếp, 103 mã SHA-256 và 3 cặp ảnh dọc/ngang. Chromium kiểm bản đồ, chế độ đêm, lọc và ẩn Atlas. Chromium, Firefox, WebKit kiểm 390, 739, 740, 1440 px, mở sản phẩm và ảnh dự phòng.
- [Kích hoạt trên website thật](VPS-activation.md) và [7 thư vào Inbox](VPS-smtp.md) được nghiệm thu ở OPS-054 và OPS-053. Lần kiểm tổng không phát sinh đơn hoặc gửi lại các thư này trên public.

**QA tách biệt ngay trên VPS** dùng cùng image web, API, MySQL và Mailpit với bộ SQL 01–06 có 16 sản phẩm hiển thị để khớp fixture. Không gắn dữ liệu, bộ ảnh riêng hay khóa SMTP thật. Docker network nội bộ tách khỏi các dự án đang chạy, không publish cổng. Trình duyệt Windows kết nối qua SSH chỉ lắng nghe loopback. Kiểm tên DB winter_test, X-Winter-Test ở API và qua proxy, hộp thư QA rỗng trước chuỗi hồi quy. Chạy tuần tự, một worker. Không đặt TEST_DB cho website thật.

## Đối chiếu 18 màn hình

| No | Chức năng kiểm trên QA | Bằng chứng chính |
| --- | --- | --- |
| 01 | Đăng nhập, đăng xuất, menu, quên mật khẩu, đổi phiên giữa tab | t2, account-routes, session-recheck, accounts |
| 02 | Tìm danh mục, đếm, phân trang và bảo vệ khi xóa | t2, admin-pages |
| 03 | Kiểm trường, trùng tên, xác nhận, đăng ký đồng thời | t2, category-concurrency |
| 04 | Mở đúng ID, sửa lại và lưu đúng danh mục | category-opening |
| 05 | Danh sách sản phẩm, lọc theo khoảng giá, phân trang | admin-prices, admin-pages |
| 06 | Thêm sản phẩm, ảnh, MIME, tên trùng, kiểm kho | product-form, t4 |
| 07 | Sửa, giữ và thay ảnh, cỡ, tồn sau hoàn hàng | product-opening, t4, variants |
| 08 | Tìm đơn, điều kiện ngày, trạng thái và phân trang | order-search, t4 |
| 09 | Chi tiết, chuyển trạng thái, lý do hủy và hoàn kho | order-target, cancel-reason, risk |
| 10 | Báo cáo, KPI, biểu đồ, tồn và doanh số theo cỡ | t5, variants |
| 11 | Lọc, khóa, mở, cấp lại mật khẩu và xóa | registration, reset, accounts |
| 12 | Đăng ký kèm ảnh, xem trước, sửa lại, chuyển phiên | registration, register-session |
| 13 | Kích hoạt một lần, đổi liên kết, hết hạn | activation, accounts |
| 14 | Hồ sơ, mật khẩu, phiên cũ và lỗi từng trường | profile-session, registration |
| 15 | Danh mục, phân trang, nhiệt độ, Atlas, đổi người mua | catalog-url, winter-atlas, shop-session |
| 16 | Giỏ theo cỡ, số lượng, xóa dòng, giới hạn tồn | cart-row, variants, t4 |
| 17 | Xác nhận đúng chủ, giá, tồn, tạo đơn và nhận thư | checkout-owner, checkout, risk |
| 18 | Đơn cá nhân, điều kiện hủy, lịch sử và lý do | order-return, cancel-reason, risk |

Tên rút gọn trỏ đến [Playwright](../../final-frontend/tests) và [API](../../tests/api). Một số ca giao diện giả lập lỗi hoặc phản hồi chậm. Không suy rộng thành mọi nhánh đều đã thao tác trên dữ liệu public.

## Diễn biến

1. Chạy tests/api/t2.mjs, Playwright Chromium, tests/api/accounts.mjs, t5.mjs và risk.mjs. Đây là bộ hồi quy trực tiếp cho Docker từ xa, tách khỏi lệnh full vốn kiểm cấu hình Compose local. Lượt đầu cả bốn nhóm API đạt. Có 216/217 ca trình duyệt đạt.
2. No15 đổi người mua ở hai tab quá 30 giây. Menu bị tháo trong khi Playwright bấm đăng xuất ở tab phụ. Header có thể hiện sớm trước khi điều hướng Home hoàn thành và đóng menu. Đã bổ sung chờ tiêu đề Home trước thao tác. Giữ nguyên giới hạn, kiểm tra bộ lọc và số lượng giỏ hai người mua. Chạy lại riêng đạt 3/3. Không thay mã ứng dụng.
3. Trên DB thử mới, chạy batch-qa.php dưới www-data với performance_schema và các ca 23/24/25 giờ, tài khoản khóa, kích hoạt đồng thời, chạy lại, ảnh lỗi và rollback do ràng buộc. Tất cả đạt. Chạy variants.mjs kiểm cỡ, mua chiếc cuối, hoàn kho đúng một lần, biên tồn và doanh thu theo cỡ đạt. Không có bằng chứng lịch dọn tài khoản chạy định kỳ trên máy public. Không cài lịch xóa tự động trong đợt QA.
4. PASS chạy lại từ DB mới với hộp thư trống, giữ nguyên 217 ca, không tự retry. Chromium đạt 217/217 trong 5,9 phút. T2, accounts, t5 và risk đều đạt, gồm tranh mua, hai quản trị viên duyệt, chống gửi trùng, phiên và hoàn kho nguyên tử.
5. Đối chiếu sau khi dọn ngày 28/12 giờ Việt Nam. Hết kết nối SSH tạm và cổng loopback. Đã gỡ 4 container thử cùng mạng riêng. Năm container phục vụ giữ ID, giờ chạy, số lần khởi động và đều healthy. Dấu kiểm các bảng nghiệp vụ khớp trước và sau, ngoại trừ cột thời điểm đăng nhập và cập nhật user không tính trong so sánh. Giữ 4 user, 32 đơn, giỏ rỗng, 100 món hiển thị và 2428 chiếc. Đăng nhập của ứng dụng bên cạnh trả 200, nội dung và chứng chỉ khớp. Không thay cấu hình chạy.

## Giới hạn

Không thử tải, không tạo lại máy chủ hoặc proxy dùng chung. Kết quả 217 ca thuộc QA trên VPS, không phải 217 thao tác trên cơ sở dữ liệu đang phục vụ. Việc mở đúng trang không thay thế việc thử nghiệp vụ trong ma trận.
