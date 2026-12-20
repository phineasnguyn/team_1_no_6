# Tích hợp T5 sau khi T4 được duyệt

## Điểm xuất phát

Chưa tạo nhánh nộp T5. Không đưa mã T5 vào T4. Mô phỏng `git merge-tree --write-tree --name-only --no-messages 57fbc26 development/t5` với development/t5 tại 1108af3 cho 37 tệp xung đột. Sau khi đóng OPS-015, mô phỏng lại với d46d59e cho **38 tệp**. Tệp phát sinh là khai báo mốc nộp. Lệnh chỉ tính cây kết quả, mã thoát 1 báo có xung đột. Số lượng có thể đổi khi một trong hai nhánh tiến thêm.

| Nhóm | Tệp tại lần mô phỏng | Cách xử lý |
| --- | --- | --- |
| Hồ sơ T2 (7) | T2-A01-1/2/3, B03-1, C15-1/2/4 | Giữ nguyên hồ sơ từ main trong bảng nhiệm vụ. Lập bảng đối chiếu từng bản T5 bằng SHA và đường dẫn trong lịch sử. Không ghi đè digest hay tạo hai bản cùng ID trong bảng. |
| Khai báo mốc (1) | docs/requirements/submission.txt | Hai phiên bản ghi T4 và T2. Giữ T4 làm mốc đã duyệt sau khi T4 lên main. Chỉ chuyển ứng viên T5 sang T5 cùng gate và kiểm thử tương ứng. |
| Quy trình, tài liệu (6) | PLANS, README, upgrades, quality-gates, progress, windows | Kết hợp quy tắc tiếp quản, lịch sử và hướng dẫn QA. Đổi mốc trên ứng viên riêng khi đủ điều kiện. |
| CI và công cụ (5) | ci.yml, compose.yaml, check.mjs, gates.mjs, gates.test.mjs | Giữ cổng riêng, xác minh hai worker, test batch và kiểm lịch sử cả hai nhánh. |
| Ứng dụng (4) | accounts.php, App.vue, main.js, Orders.vue | So từng đoạn, giữ kiểm tra quyền, đổi phiên giữa tab và chặn phản hồi cũ. Kiểm lại cả tuyến quản trị lẫn quyền sở hữu đơn. |
| Playwright (8) | account-routes, admin-pages, catalog-url, order-search, order-target, registration, revocation, session-outage | Gộp các tình huống riêng của hai bản, chạy lại Chromium và Firefox. |
| API (7) | accounts, category-edit, checkout-stock, order-search, receipt, risk, t2 | Dùng SQL 01–04, xác nhận thay đổi schema, rollback, đồng thời, gửi thử qua Mailpit. |

## Thứ tự thực hiện khi được giao

1. Xác nhận SHA main đã phát hành T4 và Actions đạt. So với development/t5, chạy lại merge-tree. Chốt danh sách tệp, kế hoạch và phạm vi trước khi sửa. Nếu T4 còn đang được chấm, giữ main ở T4.
2. Tạo worktree riêng cho release/t5 từ development/t5. Đưa main đã duyệt vào nhánh này bằng merge có hai cha. Dừng để rà các tệp Git tự ghép, đặc biệt submission.txt và SQL. Không sửa hai nhánh nguồn.
3. Giữ mốc kiểm chứng theo từng dòng lịch sử. T2 dùng ff0b094, T4 dùng db99b37 và T5 dùng 4afe3fc. Không coi SHA phát hành mới là ngoại lệ. Chạy kiểm tra riêng từng cha với gate tương ứng trước khi kiểm cây hợp nhất. Kiểm lại mọi commit sau mốc cũ, kể cả commit merge, tránh dùng một ngoại lệ loại mất commit của nhánh khác.
4. Viết ca âm cho khai báo T5 trên đích T2/T4, T5 thiếu cha T4, sai bằng chứng hoặc thiếu kế hoạch. Chỉ mở T5 cho ứng viên đủ nguồn gốc. Bảo toàn trạng thái chờ email thật T4-A12-1, không coi Mailpit là bằng chứng nhận ngoài.
5. Nghiệm thu lại checklist 18 màn hình, đặc biệt A14 hồ sơ, A10 báo cáo, C18 đơn cá nhân. Dùng hai DB độc lập cho cài mới và nâng cấp có sao lưu. Kiểm tra phân quyền, session, cạnh tranh khi hủy, lịch sử, số liệu báo cáo và đổi ảnh. Rà thêm biểu đồ, popup, cron trên dữ liệu bỏ được sau khi phần bắt buộc đạt.
6. Lập ma trận trên SHA cuối, rà độc lập, kiểm quick/full, verify-checkpoint T5, mô phỏng push mới và PR. Hoàn thiện báo cáo, tài khoản mẫu, đóng góp, hướng dẫn cài và demo. Nếu lỗi, mở task sửa rồi chạy lại trên dữ liệu mới.
7. Chỉ xuất bản khi được giao. Đợi Actions đúng SHA và phê duyệt riêng trước khi nhập T5 vào main. Nếu cần quay lui, dùng PR hoàn tác đến cây T4 đã lưu và quy trình phục hồi dữ liệu đã thử. Không di chuyển tag cũ.
