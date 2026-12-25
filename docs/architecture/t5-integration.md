# Tích hợp T5 cục bộ · OPS-016

Commit 95f5874 có hai cha theo thứ tự release/t4 tại 1c79e93 và development/t5 tại 1108af3. Đã xử lý 38 tệp. Giữ nguyên API và mã Vue từ 1108af3, các file SQL 01–03 giống T4. Giữ cả hai đường dẫn script sửa mặc định giỏ cho hồ sơ cũ, chỉ chạy một lần khi default còn thiếu. SQL 04 chỉ dùng trên dữ liệu minh họa.

| Nhóm | Tệp tại lần mô phỏng | Cách xử lý |
| --- | --- | --- |
| Hồ sơ T2 (7) | T2-A01-1/2/3, B03-1, C15-1/2/4 | Giữ nguyên hồ sơ từ main trong bảng nhiệm vụ. Lập bảng đối chiếu từng bản T5 bằng SHA và đường dẫn trong lịch sử. Không ghi đè digest hay tạo hai bản cùng ID trong bảng. |
| Khai báo mốc (1) | docs/requirements/submission.txt | Hai phiên bản ghi T4 và T2. Giữ T4 làm mốc đã duyệt sau khi T4 lên main. Chỉ chuyển ứng viên T5 sang T5 cùng gate và kiểm thử tương ứng. |
| Quy trình, tài liệu (6) | PLANS, README, upgrades, quality-gates, progress, windows | Kết hợp quy tắc tiếp quản, lịch sử và hướng dẫn QA. Đổi mốc trên ứng viên riêng khi đủ điều kiện. |
| CI và công cụ (5) | ci.yml, compose.yaml, check.mjs, gates.mjs, gates.test.mjs | Giữ cổng riêng, xác minh hai worker, test batch và kiểm lịch sử cả hai nhánh. |
| Ứng dụng (4) | accounts.php, App.vue, main.js, Orders.vue | So từng đoạn, giữ kiểm tra quyền, đổi phiên giữa tab và chặn phản hồi cũ. Kiểm lại cả tuyến quản trị lẫn quyền sở hữu đơn. |
| Playwright (8) | account-routes, admin-pages, catalog-url, order-search, order-target, registration, revocation, session-outage | Gộp các tình huống riêng của hai bản, chạy lại Chromium và Firefox. |
| API (7) | accounts, category-edit, checkout-stock, order-search, receipt, risk, t2 | Dùng SQL 01–04, xác nhận thay đổi schema, rollback, đồng thời, gửi thử qua Mailpit. |

## Đối chiếu bảy hồ sơ T2

Bảng nhiệm vụ hiện tại giữ bản từ release/t4. Lịch sử nhánh thứ hai giữ nguyên bảy bằng chứng độc lập, đọc bằng `git show 1108af3:docs/plans/completed/T2-A01-1.md` và thay tên tương ứng.

| ID | Bản trên T4 | Bản trên development/t5 |
| --- | --- | --- |
| T2-A01-1 | 2509296 | ac098f5 |
| T2-A01-2 | b477b37 | cf87b62 |
| T2-A01-3 | 943fe36 | 0d3d5cd |
| T2-B03-1 | 81775b8 | 2d3b8c6 |
| T2-C15-1 | d307a37 | 2536a94 |
| T2-C15-2 | 1d10de9 | e767be1 |
| T2-C15-4 | ff5e995 | b46ca0c |

## Khi T4 được duyệt

1. Xác nhận SHA main đã chứa bản T4 được duyệt và CI đạt. Kiểm tra lịch sử chưa bị squash. Nếu có thay đổi, lập task mới trước khi đồng bộ vào release/t5. Không nhập T5 vào main trong bước chuẩn bị.
2. Mô phỏng lại bằng merge-tree với main mới. Kiểm lại từng tệp tự ghép, các đường dẫn riêng T5 và mốc nộp.
3. Áp dụng [quy tắc gate](../learning/quality-gates.md). Không di chuyển các mốc hay sửa digest cũ.
4. Chạy lại ca âm cho khai báo T5 trên đích T2/T4, T5 thiếu cha T4, sai bằng chứng hoặc thiếu kế hoạch. Chỉ mở T5 cho ứng viên đủ nguồn gốc. Bảo toàn trạng thái chờ email thật T4-A12-1, không coi Mailpit là bằng chứng nhận ngoài.
5. Nghiệm thu lại checklist 18 màn hình, đặc biệt A14 hồ sơ, A10 báo cáo, C18 đơn cá nhân. Dùng hai DB độc lập cho cài mới và nâng cấp có sao lưu. Kiểm tra phân quyền, session, cạnh tranh khi hủy, lịch sử, số liệu báo cáo và đổi ảnh. Rà thêm biểu đồ, popup, cron trên dữ liệu bỏ được sau khi phần bắt buộc đạt.
6. Lập ma trận trên SHA cuối, rà độc lập, kiểm quick/full, verify-checkpoint T5, mô phỏng push mới và PR. Hoàn thiện báo cáo, tài khoản mẫu, đóng góp, hướng dẫn cài và demo. Nếu lỗi, mở task sửa rồi chạy lại trên dữ liệu mới.
7. Chỉ xuất bản khi được giao. Đợi Actions đúng SHA và phê duyệt riêng trước khi nhập T5 vào main. Nếu cần quay lui, dùng PR hoàn tác đến cây T4 đã lưu và quy trình phục hồi dữ liệu đã thử. Không di chuyển tag cũ.
