# The Winter Prince · Team 1 · No6

Đồ án Phát triển ứng dụng web. Xem [bảng mốc](docs/requirements/checkpoints.md), [kiến trúc](docs/architecture/overview.md) và [tiến độ](docs/progress.md).

## Các mốc
- Nhánh `release/t4` chuẩn bị cho T4. Xem [hồ sơ và checklist](docs/testing/release-t4.md) và [kế hoạch T5](docs/architecture/t5-integration.md). Bản T2.2 nằm ở tag `checkpoint-t2.2`. Bản T4 cần thêm database/03-orders.sql. [Nâng cấp](docs/architecture/upgrades.md) và [bằng chứng T4](docs/testing/t4.md).
- Bật Mailpit để thử email, xem tại http://127.0.0.1:8025. Biến SMTP_HOST và SMTP_PORT của API phải trỏ tới máy nhận thử. Chạy full với TEST_DB=isolated trên dữ liệu mới dành riêng cho kiểm thử.
## Chạy cục bộ bằng Docker Compose
Yêu cầu Docker Desktop Linux hoặc Docker Engine với Compose v2+. Từ gốc repo, sao chép .env.example thành .env và thay hai mật khẩu demo. Không commit .env.
```sh
docker compose config --quiet
docker compose up -d --build
docker compose ps
```
Mở http://127.0.0.1:5173 sau khi Vite cài xong thư viện. Kiểm tra http://127.0.0.1:8000/session.php. Dừng bằng `docker compose down`. Không xóa volume. SQL trong database được chạy theo tên khi khởi tạo cơ sở dữ liệu mới. Với bản cũ, sao lưu và chỉ nhập script bổ sung theo mốc.
- Admin mẫu `admin001` / `Admin123!`. User mẫu `user1@example.test` / `User123!`. Chỉ dùng trong môi trường học tập.
- Demo khách tìm Ivory, đăng nhập user xem trang chủ, đăng xuất rồi vào admin tạo danh mục qua ba bước. Thử tên trùng, xóa danh mục có sản phẩm. Xem [kiểm thử T2](docs/testing/t2.md).
- Trên máy có Node 26.14, chạy `npm ci` và `npx playwright install chromium firefox` trong final-frontend. Từ gốc chạy `node scripts/check.mjs quick`, `node scripts/check.mjs full` trên môi trường thử độc lập và `node scripts/verify-checkpoint.mjs T4`. Biến LOCAL_PHP=1 chọn PHP cài trực tiếp.
## Chạy trực tiếp
Dùng PHP 8.6 với pdo_mysql, mbstring, fileinfo, openssl, Composer 2, MySQL 8.4 và Node 26.14. Tạo DB final_course utf8mb4, nhập lần lượt các tệp SQL theo thứ tự. Cấp tài khoản riêng SELECT/INSERT/UPDATE/DELETE. Đặt DB_HOST, DB_PORT, DB_NAME, DB_USER và DB_PASSWORD trong môi trường PHP. Trong final-api chạy `composer install` rồi `php -S 127.0.0.1:8000 router.php`. Ở terminal thứ hai vào final-frontend chạy `npm ci` và `npm run dev -- --host 127.0.0.1`. Dùng địa chỉ 127.0.0.1 nhất quán. Chỉ dùng máy chủ PHP CLI để phát triển.

## Kiểm tra bản T4
Đọc [QA độc lập](docs/testing/windows.md) và [Quality Gate](docs/learning/quality-gates.md). Từ thư mục gốc chạy `node scripts/task.mjs list`. Dùng `node scripts/gate.mjs install` khi clone mới và chưa có hook khác. Trước khi chạy full phải chọn project Compose QA mới với SQL 01–03, DB_NAME=winter_test, Mailpit và các cổng riêng. Trên nhánh này, submission.txt là T4. Với demo T4, đăng ký và kích hoạt qua Mailpit, thêm hàng vào giỏ, xác nhận đơn, rồi đăng nhập admin để xử lý đơn.
