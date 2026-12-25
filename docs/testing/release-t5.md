# Nghiệm thu cục bộ T5 · OPS-016

**Cập nhật ngày 21/12**. [OPS-021 · Ma trận sau sửa lỗi](OPS-021.md) đối chiếu lại 67 mã của [OPS-018](OPS-018.md), gồm [01e](T4-C15-3.md) và [18d](T5-C18-2.md). Đối chiếu CI của PR #2 trước khi đề nghị merge. Các bảng dưới giữ kết quả của những lần trước.

Ngày 20/12/2026. Nhánh release/t5 ghép từ 1c79e93 và 1108af3. [Quyết định tích hợp](../architecture/t5-integration.md) · [Báo cáo, demo và PR nháp](t5-handover.md) · [Hồ sơ nhiệm vụ](../plans/completed/OPS-016.md).

## Tổng hợp

| Hạng mục | Bằng chứng ngày 20/12 |
| --- | --- |
| Cú pháp và chất lượng | PASS · actionlint, Compose config, PSR-12, ESLint, Prettier, build |
| Vitest và workflow | PASS · 2/2 và 12/12 |
| Chromium | PASS · 124/124 trên Docker với MySQL, PHP Apache, Vue và Mailpit |
| Firefox | PASS · 11/11 ca URL trực tiếp trong catalog-url.spec |
| API | PASS · t2, accounts, t5, risk và các ca độc lập dưới đây |
| Checkpoint | PASS · 4 mục T2, 13 mục T4 và 3 mục T5. No01 và No15 trải qua hai mốc, tổng 18 màn hình riêng |
| GitHub Actions | [CI push 46a8fb9 đã đạt](https://github.com/phineasnguyn/team_1_no_6/actions/runs/50636376149). Kiểm riêng SHA mới trong PR. |

Lệnh `node scripts/task.mjs finish OPS-016 full` đã chạy bộ full trên nội dung stage, lưu bằng chứng rồi đóng nhiệm vụ. Lần rà độc lập đã phát hiện thiếu ca admin đổi URL và đổi chéo xác nhận hai người mua. Cả hai đã được khôi phục và đạt. Gate có thêm ca gốc T2 có SHA hợp lệ để kiểm không nhảy mốc. Đối chiếu 115 liên kết nội bộ trong các tài liệu bàn giao và hướng dẫn.

## Đồng bộ T4.1 ngày 21/12/2026

[PR #1](https://github.com/phineasnguyn/team_1_no_6/pull/1) đưa T4 vào main tại 33ecba0. [CI trên main](https://github.com/phineasnguyn/team_1_no_6/actions/runs/50747413294) đạt. Tag checkpoint-t4.1 trỏ đúng commit này. Nhánh T5 giữ lại toàn bộ lịch sử hai cha. Xem [hồ sơ kiểm tra lại](../plans/completed/OPS-017.md) và PR T5 để đối chiếu các lượt CI mới. Bảng kiểm ngày 20/12 vẫn là bằng chứng của lần chuẩn bị ban đầu.

Lần kiểm lại sau đồng bộ trên Docker riêng ngày 21/12 đạt 124/124 Chromium, 12/12 workflow, 2/2 Vitest, kiểm thử API, chuyển trạng thái đồng thời, phục hồi dữ liệu, batch và ràng buộc giỏ hàng. Đã kiểm cả trường hợp người mua hủy đúng lúc admin giao hàng. Các ca Firefox bên trên là kết quả của ngày 20/12.

## Đọc kết quả

Bảng ghi các ca đã chạy cho từng màn hình. PASS chỉ áp dụng cho tình huống nêu trong bảng. Không quy đổi số ca thành điểm chấm. [Email thật đã xác nhận ngày 21/12](T4-A12-1-smtp.md). Xem [ma trận trước tích hợp](no6-matrix.md) để truy nguyên lỗi cũ.

Các tên .spec nằm trong final-frontend/tests và có đuôi .js. Tệp API ở tests/api. Cột bằng chứng nêu tên rút gọn của các bộ test.

| Màn | Vai trò và điều kiện đã thử | Bằng chứng | Kết quả |
| --- | --- | --- | --- |
| 01 | Phiên, đăng nhập hai vai, lỗi từng trường, đăng xuất, quên mật khẩu và truy cập trái quyền | t2.spec, session-outage.spec, accounts, risk | PASS |
| 02 | Admin tìm danh mục, xem số sản phẩm, chuyển trang và chặn xóa khi có sản phẩm | t2.spec, t2 | PASS |
| 03 | Xác nhận trước khi ghi, hai phiên cùng đăng ký một tên, một lần thành công và một lần 422 | category-concurrency.spec, category-edit | PASS |
| 04 | Đổi tên, thứ tự, ẩn và phục hồi danh mục. Thiếu cờ hiển thị bị từ chối | category-edit, t2 | PASS |
| 05 | Bộ lọc kho, khoảng giá, phân trang và bảo vệ sản phẩm đã có đơn | admin-pages.spec, receipt, t5 | PASS |
| 06 | Kiểm ảnh giả, giới hạn dung lượng, xác nhận và thêm sản phẩm | product-form.spec, t4.spec | PASS |
| 07 | Đổi tồn, giữ hoặc thay ảnh, kiểm sản phẩm đang sửa | product-form.spec, t4.spec | PASS |
| 08 | Tìm mã đơn, ngày biên, nhiều trạng thái và tổng qua các trang | order-search.spec, order-search.php, t4.spec | PASS |
| 09 | Admin đổi ID, Back, 404, chuyển trạng thái, tranh chấp và hoàn kho | order-target.spec, receipt, risk, [hai trình duyệt trên T5 ngày 21/12](T4-C09-3.md) | PASS |
| 10 | Kỳ báo cáo, KPI, doanh thu qua tháng, top 5, tồn kho, hai biểu đồ và phản hồi muộn | report-period.php, t5.spec, t5 | PASS |
| 11 | Tìm tài khoản, thu hồi phiên, cấp lại đồng thời, ngăn xóa user có đơn | admin-pages.spec, reset.spec, accounts, t5 | PASS |
| 12 | Dữ liệu sai, ảnh, trùng email, đăng ký lại và nhận thư nội bộ | registration.spec, registration-retry.php, accounts | PASS Mailpit · hộp thư thật kiểm riêng ngày 21/12 |
| 13 | Token thay trong tab, hết hạn ở biên thời gian, dùng lại và tranh chấp kích hoạt | activation.spec, activation-boundary.php, accounts | PASS |
| 14 | Hồ sơ, ảnh, mật khẩu Unicode, đổi phiên, giới hạn vai trò | registration.spec, session-outage.spec, accounts, t5.spec | PASS |
| 15 | URL vượt trang, tìm kiếm, STT, bộ lọc, tồn kho và danh mục ẩn | catalog-url.spec, shop-return.spec, t2.spec | PASS |
| 16 | Thêm, sửa và xóa giỏ, kiểm tồn, thu hồi phiên trong lúc chờ khóa | cart-row.spec, cart-revocation, cart-schema.php | PASS |
| 17 | Đổi chủ, giỏ giống nhau, địa chỉ thay đổi, tranh sản phẩm cuối, rollback, hóa đơn | checkout-owner.spec, checkout.spec, checkout-stock, checkout-failure.php, receipt, risk | PASS |
| 18 | Đúng chủ đơn, hủy khi mới, quay lại danh sách, popup lý do, thu hồi phiên trong lúc chờ | order-return.spec, order-target.spec, revocation, risk | PASS |

## Kiểm thử dữ liệu, quyền và đồng thời

- Dùng Docker Compose trên Linux, PHP Apache, MySQL 8.4, Vue và Mailpit riêng. Trước full kiểm cả proxy và API, DB winter_test có 17 sản phẩm, tổng tồn 149, 0 dòng giỏ, 32 đơn, 90 sự kiện và 0 thư. Chạy thêm QA Windows với hai PHP worker trên loopback, MySQL riêng và cùng mã nhận diện QA.
- `node tests/api/upgrade-t5.mjs` tạo DB thử T4 với một đơn và giỏ số lượng 3. So bản dump khi phục hồi trước và sau thử nghiệm. Thêm 04 đúng một lần trên bản sao cho 33 đơn, 91 sự kiện, tồn 149, giữ đơn cũ và số lượng giỏ. Không chạy 04 trên DB đang sử dụng.
- `cart-schema.php` kiểm mặc định 1, khóa duy nhất, CHECK, cả hai khóa ngoại và rollback. `checkout-failure.php` buộc ghi lịch sử thất bại, đối chiếu đơn, chi tiết, giỏ và kho. `mail-failure.mjs` kiểm đăng ký và reset được hoàn tác khi SMTP hỏng, đơn đã commit vẫn tồn tại.
- `receipt.mjs` mua Ivory 690.000 đồng, kiểm ba sự kiện, một lần trừ kho, doanh thu và ba thư. `cart-revocation.mjs` và `revocation.mjs` giữ khóa thật, thu hồi phiên, xác nhận yêu cầu đang chờ bị từ chối và dữ liệu được bảo toàn.
- `batch-qa.php` chạy thủ công dưới www-data, kiểm mốc 23/24/25 giờ, tài khoản khóa, kích hoạt đồng thời, chạy lặp, lỗi quyền thư mục, lỗi dọn ảnh sau commit và rollback khóa ngoại. Cấp tạm SELECT trên hai bảng quan sát khóa của QA và thu hồi sau khi chạy. Lần thử thủ công này chưa kiểm tra lịch tự động.
- Kiểm lại quy tắc gate sau khi đóng nhiệm vụ theo [hướng dẫn](../learning/quality-gates.md). Dùng [README](../../README.md) để tạo QA mới. Không chạy thử trên DB demo. Với các ca độc lập, dùng DB mới cho từng nhóm làm thay đổi tồn, đơn hoặc thư. Các bước batch và thu hồi quyền có trong [.github/workflows/ci.yml](../../.github/workflows/ci.yml).

## Giới hạn

Ngày 21/12 đã xác nhận [9/9 thư đến Gmail trên T5](T4-A12-1-smtp.md) và khôi phục Mailpit. Hai biểu đồ được kiểm qua phần tử hiển thị và dữ liệu, chưa đánh giá từng điểm ảnh. Đã kiểm [hai lượt cron tự động trong Docker QA](NC-A00-2.md). Chưa cài lịch trên host hoặc VPS. Ngày 21/12 đã đồng bộ bản T4.1. Trước khi phát hành cần xác nhận lại trạng thái PR và CI trên đúng SHA cuối.
