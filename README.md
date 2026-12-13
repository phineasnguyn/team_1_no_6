# The Winter Prince · Team 1 · No6
Cửa hàng thời trang COD viết bằng PHP 8.6.0, Node 26.14.0, Vue 3.5.47 và MySQL 8.4. Mã nguồn T5 bao gồm các mốc trước. Nhánh nộp T2 là main tại checkpoint-t2.1. T4 và T5 được giữ riêng cho đến khi tới hạn.

[Bắt đầu trên máy Windows đã cài](docs/demo.md) · [Tiến độ](docs/progress.md) · [Checklist](docs/requirements/checkpoints.md) · [Báo cáo](docs/report.md) · [ERD](docs/architecture/overview.md) · [API](docs/architecture/api.md) · [Học cùng agent](docs/learning/agents.md)

## Bắt đầu một phiên làm việc
Đọc [quy trình Git và Codex](docs/learning/quality-gates.md), [quy ước](CONTRIBUTING.md) và [cách ghi kế hoạch](PLANS.md). Trên nhánh có bộ công cụ này, sau khi xem mã hook, chạy tại gốc repo với Node và Git.

```sh
node scripts/gate.mjs install
node scripts/task.mjs list
```

Cài Git hook một lần cho mỗi bản clone. Để dùng thêm hook Codex, mở đúng thư mục repo rồi xem xét các lệnh trong Settings → Hooks hoặc `/hooks`. Các nhánh nộp cũ chưa chứa bộ công cụ này.

## Chạy bằng Docker Compose
Dùng Docker Desktop với Linux containers hoặc Docker Engine và Compose v2. Tại gốc repo sao chép .env.example thành .env nếu chưa có. Thay DB_ROOT_PASSWORD và DB_PASSWORD. Không commit .env. Dừng dịch vụ cục bộ trùng cổng trước khi chạy.

```sh
docker compose config --quiet
docker compose up -d --build
docker compose ps
```
Mở [cửa hàng](http://127.0.0.1:5173/), [phiên API](http://127.0.0.1:8000/session.php) và [hộp thư thử](http://127.0.0.1:8025/). Vite có thể cần vài phút cài npm ở lần đầu. Dừng bằng `docker compose down`, giữ nguyên volume. Với dữ liệu cũ phải đọc [nâng cấp theo mốc](docs/architecture/upgrades.md). MySQL chỉ chạy SQL tự động khi volume trống.

| Vai trò | Đăng nhập | Mật khẩu |
| --- | --- | --- |
| Admin | admin001 | Admin123! |
| Khách mua | user1@example.test | User123! |
| Khách thứ hai | user2@example.test | User123! |
| Đã khóa | locked@example.test | User123! |

Tài khoản mẫu dành cho học tập. Không dùng lại mật khẩu thật. Để xem hai vai trò, mở hai hồ sơ trình duyệt khác nhau. Tìm Ivory, đặt một đơn với địa chỉ giả, kiểm tra thư và mở đơn trong trang quản trị. Xem [kịch bản đầy đủ](docs/report.md).

## Cài trực tiếp trên máy khác
- Dùng PHP 8.6.0 có pdo_mysql, mbstring, fileinfo, openssl, Composer 2, Node 26.14.0 và MySQL 8.4. Bật upload ≥ 2 MiB và đặt múi giờ MySQL +07:00.
- Tạo DB final_course dùng utf8mb4. Nhập 01-schema.sql, 02-seed.sql, 03-orders.sql theo thứ tự. Chỉ dùng 04-history.sql cho bản demo mới cần dữ liệu minh họa. Cấp tài khoản ứng dụng riêng SELECT, INSERT, UPDATE, DELETE.
- Đặt DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD, APP_URL trong môi trường PHP. Dùng Mailpit nội bộ, chỉ định SMTP_HOST và SMTP_PORT tương ứng. Trong final-api chạy `composer install`, sau đó `php -S 127.0.0.1:8000 router.php`.
- Trong terminal khác, vào final-frontend, chạy `npm ci` rồi `npm run dev -- --host 127.0.0.1`. Dùng nhất quán 127.0.0.1. PHP CLI dùng cho phát triển và demo ngắn.

## Kiểm tra
Trong final-frontend cài `npm ci` và `npx playwright install chromium`. Từ gốc repo chạy `node scripts/check.mjs quick` và `node scripts/verify-checkpoint.mjs T5`. Đặt LOCAL_PHP=1 nếu dùng PHP trực tiếp. Trên máy đã chuẩn bị dùng `./scripts/local.ps1 quick` để chọn đúng phiên bản portable.

### Bộ full ghi dữ liệu
Dùng stack thử riêng mới tạo có đủ SQL 01–04. Không trỏ tới DB demo. Trên máy Docker với cổng 5173, 8000 và 8025 đang trống, có thể chạy PowerShell sau khi đã cài gói và Chromium như trên.
```powershell
$env:DB_NAME='winter_test'
$env:TEST_DB='isolated'
$project='winterqa'+(Get-Date -Format yyyyMMddHHmmss)
docker compose -p $project up -d --build
curl.exe -fsS --retry 40 --retry-all-errors --retry-delay 3 http://127.0.0.1:5173/api/session.php -o NUL
$env:COMPOSE_PROJECT_NAME=$project
node scripts/check.mjs full
docker compose -p $project down
Remove-Item Env:COMPOSE_PROJECT_NAME,Env:DB_NAME,Env:TEST_DB
```
Khi đóng việc có thay đổi rủi ro cao, thay dòng chạy full ở trên bằng `node scripts/task.mjs finish MÃ full` sau khi chuẩn bị [kế hoạch](PLANS.md) và stage mã. Chạy trong terminal riêng với cấu hình SMTP mặc định và mật khẩu DB thử. Bộ full từ T5 đối chiếu dấu hiệu môi trường thử qua PHP và Vite. Trên máy Windows chạy trực tiếp, đọc [thiết lập QA](docs/testing/windows.md). Xem bằng chứng theo [T2](docs/testing/t2.md), [T4](docs/testing/t4.md) và [T5](docs/testing/t5.md).
