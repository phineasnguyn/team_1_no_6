# T4 · Ba bước đầu sau nghiệm thu No6

Ngày 20/12/2026. Nhánh làm việc `fix/t4-retest` tách từ `development/t4` tại `db99b37`. Không nhập lịch sử T5, không thay tag, main hoặc mốc nộp T2. Bản T4 cũ vẫn có lỗi cho tới khi tích hợp nhánh sửa.

| Bước | Bằng chứng trước sửa | Kết quả trên nhánh sửa |
| --- | --- | --- |
| 1 · [OPS-010](../plans/completed/OPS-010.md) | Thiếu quản lý việc, kiểm nhánh mới và mốc. | Ghim SHA đầy đủ của checkpoint-t4. Gate kiểm lịch sử và tệp T5 kể cả khi gỡ. 10 workflow, 2 Vitest và 3 Playwright đạt trên Docker, kiểm cấu trúc T4 và actionlint đạt. |
| 1 · [OPS-011](../plans/completed/OPS-011.md) | Admin ở lại login. Chuyển mã T2 ban đầu khiến sửa thiếu visible_flag trả 200. | 18 Playwright và API đạt. Giữ chức năng T4. Thiếu cờ khi sửa trả 422 và dữ liệu không đổi. |
| 2 · [T4-C09-2](../plans/completed/T4-C09-2.md) | Ba POST giao, hoàn tất, hủy nhắm 22 kèm ghi chú của 11. Đã chặn trong Playwright. | 8/8 ca riêng, 26/26 Playwright trong full. Qua cả 404, 409, chờ điều hướng, 11→22→11, nhấp đúp, hai admin, lịch sử và hoàn kho. |
| 3 · [T4-C17-3](../plans/completed/T4-C17-3.md) | Phiên B còn địa chỉ hoặc biên nhận của A. Hai giỏ giống nhau có cùng phiên bản. Phản hồi 401 cũ đưa B về login. | Đã kiểm riêng địa chỉ, biên nhận, xác nhận chéo, A→B→A, hai tab cùng cookie, lỗi mạng và phản hồi cũ. |

Sau sửa lỗi 401 muộn, `node scripts/task.mjs recheck T4-C17-3 full` trên DB mới đạt 34/34 Chromium, 2/2 Vitest, 10/10 workflow, PSR-12, ESLint, Prettier, bản dựng và các bộ API t2, accounts, risk. Đã chạy thêm 16/16 ca No09 và No17 trên Firefox với QA tách riêng. Không cộng các ca chạy lại trên trình duyệt khác thành số tình huống nghiệp vụ mới.

## Tự thử trên QA

- Đọc [QA Windows](windows.md) và [Quality Gate](../learning/quality-gates.md). Các bộ full chạy trên DB mới, SQL 01–03. Chỉ Mailpit. Chạy `node scripts/task.mjs list`, `node scripts/check.mjs full`, `node scripts/verify-checkpoint.mjs T4`, `node scripts/gate.mjs range checkpoint-t4 HEAD fix/t4-retest` và `git diff --check checkpoint-t4 HEAD`. Lệnh full bao gồm quick. Không chạy risk.mjs trên demo hoặc ngay sau khi đã dùng DB cho bộ full.
- No09 sử dụng `final-frontend/tests/order-target.spec.js` để chặn mọi POST. Sau khi mở xác nhận của 11, đổi URL sang 22. Hộp cũ đóng, không gửi dữ liệu. Quay lại 11 không được đưa phản hồi cũ vào lượt mới. PHP vẫn xác thực admin, kiểm CSRF và cập nhật theo trạng thái trong transaction.
- No17 xem `final-frontend/tests/checkout-owner.spec.js`. Dùng hai tab chung phiên, A đang xác nhận rồi đăng nhập bằng B trong tab khác. Tab giỏ xác minh lại qua PHP, không giữ thông tin A. Chỉ gửi tín hiệu nội bộ khi đăng nhập hoặc đăng xuất. Dữ liệu người mua không đi qua kênh đó. Trình duyệt không hỗ trợ BroadcastChannel chỉ kiểm lại khi focus hoặc làm mới phiên.
- API dùng hai PHP worker. Ca 17b kiểm cả hai chiều và địa chỉ bị sửa. QA riêng trên MySQL 33901 đo trước và sau ba HTTP 409 bằng truy vấn đếm products, carts, orders, order_histories và tổng products.quantity. Kết quả giữ nguyên 17, 2, 0, 0 và 149, Mailpit trống, các dòng giỏ không đổi. API không nhận user_id từ biểu mẫu để xác định người mua.

## Giới hạn và điểm tiếp tục

Docker Desktop gặp lỗi I/O trên ổ D gần hết chỗ sau OPS-010. Đã dừng Docker, không xóa volume. Từ OPS-011 dùng PHP 8.6, Node 26.14, MySQL 8.4, Mailpit và Chromium trên ổ C. Thử sai cổng Mailpit trên Compose và sai mã stack trên Windows đều bị chặn. Chưa xác minh lại CI Docker sau các thay đổi, chưa chạy GitHub Actions hoặc email ngoài.

Bước kế tiếp là xác minh No01 khi API phiên lỗi và No16 khi phiên bị thu hồi trong lúc chờ khóa. Các mục SQL, No15 vượt trang, độ phủ bổ sung gồm 17d, tổng kiểm lại hai mốc và đẩy nhánh vẫn để sau. Chưa đủ điều kiện phát hành.
