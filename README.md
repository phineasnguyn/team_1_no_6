# The Winter Prince · Team 1 · No6
Cửa hàng thời trang COD viết bằng PHP 8.6.0, Node 26.14.0, Vue 3.5.47 và MySQL 8.4. Mã nguồn T5 bao gồm các mốc trước. T4 đã phát hành qua PR #1 tại tag [checkpoint-t4.1](https://github.com/phineasnguyn/team_1_no_6/tree/checkpoint-t4.1). T5.2 đã phát hành tại [checkpoint-t5.2](https://github.com/phineasnguyn/team_1_no_6/tree/checkpoint-t5.2). Xem [ma trận nghiệm thu T5](docs/testing/release-t5.md), [báo cáo và demo](docs/testing/t5-handover.md) và [kết quả ghép hai nhánh](docs/architecture/t5-integration.md).

[Phân công A/B/C và checklist](docs/requirements/checkpoints.md) · [Bằng chứng email nội bộ](docs/testing/mailpit-t5.md) · [Kỳ báo cáo](docs/decisions/002-report-period.md)

[Bắt đầu trên máy Windows đã cài](docs/demo.md) · [Tiến độ](docs/progress.md) · [Checklist](docs/requirements/checkpoints.md) · [Báo cáo](docs/report.md) · [ERD](docs/architecture/overview.md) · [API](docs/architecture/api.md) · [Học cùng agent](docs/learning/agents.md)

## Bắt đầu một phiên làm việc
Đọc [quy trình Git và Codex](docs/learning/quality-gates.md), [quy ước](CONTRIBUTING.md) và [cách ghi kế hoạch](PLANS.md). Trên nhánh có bộ công cụ này, sau khi xem mã hook, chạy tại gốc repo với Node và Git.

```sh
node scripts/gate.mjs install
node scripts/task.mjs list
```

Cài Git hook một lần cho mỗi bản clone. Để dùng thêm hook Codex, mở đúng thư mục repo rồi xem xét các lệnh trong Settings → Hooks hoặc `/hooks`. Các nhánh nộp cũ chưa chứa bộ công cụ này.

## Hỗ trợ mật khẩu Unicode từ T5.3

PHP phải có Argon2id khi đăng ký, đổi hoặc cấp lại mật khẩu. Kiểm tra `php -r 'print_r(password_algos());'` trên Windows hoặc `docker compose exec -T api php -r 'print_r(password_algos());'` trong Docker. Cần có `argon2id` trong danh sách. Tài khoản bcrypt hiện có dùng được ngay, không cần chạy SQL. Khi quay về mã cũ phải giữ bộ xác minh tương thích với mật khẩu mới dài hơn 72 byte. Xem [quyết định và cách kiểm tra](docs/decisions/003-password-unicode.md).

## Chạy bằng Docker Compose
Dùng Docker Desktop với Linux containers hoặc Docker Engine và Compose v2. Tại gốc repo sao chép .env.example thành .env nếu chưa có. Thay DB_ROOT_PASSWORD và DB_PASSWORD. Không commit .env. Khi chạy song song, đặt API_PORT, WEB_PORT và MAIL_PORT riêng. Đặt APP_URL theo cổng Vue, dùng tên project Compose mới và volume riêng.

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
- Tạo DB final_course dùng utf8mb4. Nhập 01-schema.sql, 02-seed.sql, 03-orders.sql theo thứ tự. Chỉ dùng 04-history.sql cho bản demo mới cần dữ liệu minh họa. Tiếp theo nhập 05-variants.sql (bắt buộc). Chỉ nhập 06-variant-demo.sql trên bản mẫu mới, chưa phát sinh giao dịch. Cấp tài khoản ứng dụng riêng SELECT, INSERT, UPDATE, DELETE.
- Đặt DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD, APP_URL trong môi trường PHP. Dùng Mailpit nội bộ, chỉ định SMTP_HOST và SMTP_PORT tương ứng. Trong final-api chạy `composer install`, sau đó `php -S 127.0.0.1:8000 router.php`.
- Trong terminal khác, vào final-frontend, chạy `npm ci` rồi `npm run dev -- --host 127.0.0.1`. Dùng nhất quán 127.0.0.1. PHP CLI dùng cho phát triển và demo ngắn.

## Kiểm tra
Trong final-frontend cài `npm ci` và `npx playwright install chromium`. Từ gốc repo chạy `node scripts/check.mjs quick` và `node scripts/verify-checkpoint.mjs T5`. Đặt LOCAL_PHP=1 nếu dùng PHP trực tiếp. Trên máy đã chuẩn bị dùng `./scripts/local.ps1 quick` để chọn đúng phiên bản portable.

### Bộ full ghi dữ liệu
Dùng stack thử riêng mới tạo có đủ SQL 01–06. Không trỏ tới DB demo. Trên máy Docker với cổng 5173, 8000 và 8025 đang trống, có thể chạy PowerShell sau khi đã cài gói và Chromium như trên. Dùng cửa sổ PowerShell riêng với cấu hình Compose mặc định, đóng cửa sổ sau khi kiểm tra để bỏ các biến thử. Không dùng đoạn lệnh T5 này cho nhánh T4 cũ.
```powershell
$env:DB_NAME='winter_test'
$env:COMPOSE_DISABLE_ENV_FILE='1'
$env:SMTP_HOST='mail'
$env:SMTP_PORT='1025'
$env:SMTP_USER=''
$env:SMTP_PASSWORD=''
$env:DB_ROOT_PASSWORD=[guid]::NewGuid().ToString('N')
$env:DB_PASSWORD=[guid]::NewGuid().ToString('N')
$env:API_URL='http://127.0.0.1:8000'
$env:API_SECOND_URL=$env:API_URL
$env:WEB_URL='http://127.0.0.1:5173'
$env:APP_URL=$env:WEB_URL
$env:MAIL_URL='http://127.0.0.1:8025'
$project='winter-t5-qa-'+(Get-Date -Format yyyyMMddHHmmss)
if (docker volume ls --filter "name=$project" -q) { throw 'Project đã dùng' }
docker compose -p $project up -d --build
if ($LASTEXITCODE) { throw 'Cần kiểm tra Docker' }
curl.exe -fsS --retry 40 --retry-all-errors --retry-delay 3 http://127.0.0.1:5173/api/session.php -o NUL
$env:COMPOSE_PROJECT_NAME=$project
foreach ($url in @("$env:API_URL/session.php","$env:WEB_URL/api/session.php")) {
  if ((Invoke-WebRequest $url).Headers['X-Winter-Test'] -ne 'isolated') { throw 'Sai API' }
}
$seed=docker compose exec -T db sh -c 'MYSQL_PWD=$MYSQL_PASSWORD mysql -uwinter winter_test -NB -e "SELECT CONCAT_WS(CHAR(44),DATABASE(),(SELECT COUNT(*) FROM orders),(SELECT COUNT(*) FROM products),(SELECT COUNT(*) FROM carts));"'
if ($seed.Trim() -ne 'winter_test,32,17,0' -or (Invoke-RestMethod "$env:MAIL_URL/api/v1/messages").total -ne 0) { throw 'Sai dữ liệu mẫu' }
$env:TEST_DB='isolated'
node tests/api/upgrade-t5.mjs
if ($LASTEXITCODE) { throw 'Sao lưu và khôi phục chưa đạt' }
node scripts/check.mjs full
$result=$LASTEXITCODE
docker compose -p $project down
Remove-Item Env:COMPOSE_PROJECT_NAME,Env:DB_NAME,Env:TEST_DB
if ($result) { throw 'Full chưa đạt' }
```
Khi đóng việc có thay đổi rủi ro cao, thay dòng chạy full ở trên bằng `node scripts/task.mjs finish MÃ full` sau khi chuẩn bị [kế hoạch](PLANS.md) và stage mã. Chạy trong terminal riêng với cấu hình SMTP mặc định và mật khẩu DB thử. Bộ full từ T5 đối chiếu dấu hiệu môi trường thử qua PHP và Vite. Trên máy Windows chạy trực tiếp, đọc [thiết lập QA](docs/testing/windows.md). Xem bằng chứng theo [T2](docs/testing/t2.md), [T4](docs/testing/t4.md) và [T5](docs/testing/t5.md).

### Thử nhiệt độ và cỡ trên bản Nordic

[Xem bài tự thử, câu hỏi vấn đáp và cách kiểm tra kết quả](docs/learning/feature-01-03.md).

- Mở [Siena ở 12 °C](http://127.0.0.1:5173/#/?q=Siena&temp=12). Chọn M, mở ảnh và thêm vào giỏ. Thêm L, thay đổi số lượng M. Cả hai dòng phải giữ cỡ ở bước xác nhận và trong đơn. Đặt hàng mới trừ kho, hủy hợp lệ hoàn đúng từng cỡ.
- Đăng nhập quản trị, mở [Siena](http://127.0.0.1:5173/#/admin/products?id=11). Xem thử thay đổi tồn M. Nếu quản trị viên khác đã sửa, tải lại trước khi lưu. Trong báo cáo mở **Doanh thu và tồn kho theo cỡ**.
- Xem [nâng cấp và hoàn tác](docs/architecture/upgrades.md) trước khi chạy trên dữ liệu có sẵn. Chạy riêng `node tests/api/variants.mjs` với biến QA đã xác minh trên stack mẫu 01–06 mới, giỏ rỗng và Mailpit. Bộ này tạo đơn và ghi kho, dùng stack mới khác để chạy full.
