# The Winter Prince · Team 1 · No6

Ứng dụng quản lý sản phẩm thời trang cho môn Phát triển ứng dụng web. Nhánh `release/t2.2` là bản chờ duyệt của **mốc T2**. Kiểm tra [lịch sử chạy Winter CI](https://github.com/phineasnguyn/team_1_no_6/actions/workflows/ci.yml) theo đúng nhánh và SHA. Bản nộp chính thức nằm trên `main`.

| Vai trò | Phạm vi T2 | Cách trình bày |
| --- | --- | --- |
| A · Chung | A01 đăng nhập, đăng xuất, phân quyền, trang chủ | Mở trang quản trị khi chưa đăng nhập. Thử sai mật khẩu, đăng nhập user rồi admin. |
| B · Admin | B02 danh sách và B03 thêm danh mục | Tìm, đổi 10/20 dòng, nhập → xác nhận → đăng ký. Thử tên trùng, xóa danh mục trống và danh mục có sản phẩm. |
| C · Khách | C15 danh sách và tìm kiếm | Mở trang 2, kiểm tra STT 11, tìm Ivory, xem sản phẩm hết hàng và kiểm tra danh mục ẩn. |

[Phân công và mốc](docs/requirements/checkpoints.md) · [Kiến trúc](docs/architecture/overview.md) · [Quy tắc nghiệp vụ](docs/requirements/business-rules.md) · [Tiến độ](docs/progress.md)

## Chạy thử bằng Docker trên Windows

Dùng Git, PowerShell 7 và Docker Desktop chạy Linux containers với Compose v2. Dự án dùng PHP 8.6.0, MySQL 8.4 InnoDB, Node 26.14.0 và Vue 3.5.47. Chạy lệnh từ gốc dự án. Nếu đã có mã nguồn, kiểm tra `git status -sb` và đúng nhánh trước khi dùng.

```powershell
git clone --branch release/t2.2 https://github.com/phineasnguyn/team_1_no_6.git
Set-Location team_1_no_6
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Đặt hai mật khẩu riêng cho `DB_ROOT_PASSWORD` và `DB_PASSWORD` trong `.env`. Giữ `APP_URL=http://127.0.0.1:5173`. Không đưa tệp này vào Git. Nếu muốn chạy kiểm thử tại máy, cài thư viện trên máy trước khi khởi động Docker như mục QA dưới đây.

```powershell
docker compose config --quiet
docker compose up -d --build
docker compose ps
```

Chờ MySQL báo healthy và Vite cài xong thư viện. Mở [cửa hàng](http://127.0.0.1:5173/), [phiên PHP](http://127.0.0.1:8000/session.php) và [tìm Ivory qua Vue](http://127.0.0.1:5173/api/shop/products.php?q=Ivory). Kết quả cuối có một sản phẩm. Vite chuyển /api sang Apache, PHP truy vấn MySQL bằng PDO. Mở [liên kết vượt trang](http://127.0.0.1:5173/#/?q=Ivory&page=2) để kiểm tra URL trở về trang 1 và STT 01.

| Tài khoản mẫu | Đăng nhập | Mật khẩu thử |
| --- | --- | --- |
| Quản trị | `admin001` | `Admin123!` |
| Người dùng | `user1@example.test` | `User123!` |

Chỉ dùng dữ liệu mẫu trên máy học tập. Dừng bằng `docker compose down` trong đúng terminal. Giữ volume. Khi tạo DB mới, MySQL chạy [01-schema.sql](database/01-schema.sql) rồi [02-seed.sql](database/02-seed.sql) một lần. Không chạy lại seed trên DB đang dùng.

## QA độc lập bằng PowerShell

Mở **terminal mới** tại gốc repo. Cần Node 26.14.0 và npm trên máy. Chạy lệnh cài trước khi tạo container để tránh lỗi khóa thư mục trên Windows. Docker cài thư viện frontend riêng trong volume.

```powershell
Push-Location final-frontend
npm.cmd ci
npx.cmd playwright install chromium
Pop-Location
$env:COMPOSE_PROJECT_NAME = 'winterqa' + [guid]::NewGuid().ToString('N').Substring(0,10)
$env:DB_NAME = 'winter_test'
$env:API_PORT = '18112'
$env:WEB_PORT = '15112'
$env:APP_URL = "http://127.0.0.1:$env:WEB_PORT"
if (docker volume ls -q --filter "label=com.docker.compose.project=$env:COMPOSE_PROJECT_NAME") { throw 'Tên QA đã có dữ liệu' }
docker compose config --quiet
docker compose up -d --build
docker compose ps
docker compose port api 80
docker compose port frontend 5173
docker compose exec -T api printenv DB_NAME
docker compose exec -T db printenv MYSQL_DATABASE
docker compose exec -T frontend printenv API_TARGET
```

Xác nhận project mới, cổng API 18112, Vue 15112 trên 127.0.0.1, cả hai tên DB là `winter_test` và proxy là `http://api`. Khi Vite sẵn sàng, kiểm tra dữ liệu mới gồm 16 sản phẩm công khai từ 17 sản phẩm mẫu.

```powershell
$api = "http://127.0.0.1:$env:API_PORT"
$web = "http://127.0.0.1:$env:WEB_PORT"
foreach ($base in @($api, "$web/api")) {
  $catalog = Invoke-RestMethod "$base/shop/products.php"
  if ($catalog.data.pagination.total -ne 16) { throw 'Kiểm tra lại DB và proxy' }
}
```

Chỉ sau khi đã xác minh môi trường thử mới chạy các ca ghi dữ liệu. Nếu một lệnh lỗi, dừng để kiểm tra trước khi chạy lệnh kế tiếp. `TEST_DB` là cờ xác nhận. Biến này không tạo hoặc tách database.

```powershell
$env:API_URL = $api
$env:WEB_URL = $web
$env:TEST_DB = 'isolated'
node scripts/check.mjs quick
node scripts/check.mjs full
node scripts/verify-checkpoint.mjs T2
node scripts/gate.mjs range checkpoint-t2.1 HEAD main
git diff --check checkpoint-t2.1 HEAD
git status -sb
```

Quick kiểm tra kế hoạch, phạm vi T2, PSR-12, ESLint, Prettier, Vitest và build. Full chạy lại quick, kiểm tra môi trường Compose rồi thử Git Hooks, API và Chromium. Kiểm tra checkpoint chỉ xác nhận mã mục và tệp. Xem thêm [QA Windows](docs/testing/windows.md). Dừng đúng môi trường bằng `docker compose down` trong terminal QA rồi đóng terminal này.

## Chạy trực tiếp trên Windows

Cần PHP CLI 8.6.0 với pdo_mysql, mbstring, openssl, fileinfo, Composer 2, Node và MySQL 8.4. Dùng cổng trống, dừng stack demo Docker nếu trùng cổng. Trong MySQL tạo DB mới `final_course` utf8mb4, nhập lần lượt 01 và 02 bằng tài khoản cài đặt. Ví dụ, từ MySQL CLI tại gốc repo, chọn DB mới bằng `USE final_course`, sau đó dùng `SOURCE database/01-schema.sql` và `SOURCE database/02-seed.sql`. Tạo tài khoản ứng dụng `winter` chỉ có SELECT, INSERT, UPDATE, DELETE trên DB đó. PHP CLI đọc biến môi trường của tiến trình. Nạp `DB_PASSWORD` vào phiên PowerShell trước khi chạy, giữ mật khẩu ngoài mã nguồn và lịch sử lệnh.

```powershell
$env:DB_HOST = '127.0.0.1'
$env:DB_PORT = '3306'
$env:DB_NAME = 'final_course'
$env:DB_USER = 'winter'
# Đặt biến DB_PASSWORD cho tiến trình PHP bằng trình quản lý bí mật cục bộ.
if (!$env:DB_PASSWORD) { throw 'Chưa thiết lập DB_PASSWORD' }
Set-Location final-api
composer install
php -S 127.0.0.1:8000 router.php
```

Terminal thứ hai từ gốc dự án chạy Vite.

```powershell
$env:API_TARGET = 'http://127.0.0.1:8000'
Set-Location final-frontend
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1
```

Dừng bằng Ctrl+C. Máy chủ CLI chỉ dùng để phát triển. Với PHP và vendor trên máy, đặt `$env:LOCAL_PHP='1'` để chạy PHPCS cục bộ. Bộ full T2 vẫn dùng môi trường Compose riêng.

## Quy trình làm việc

Đọc [AGENTS.md](AGENTS.md), [PLANS.md](PLANS.md), [hướng dẫn đóng góp](CONTRIBUTING.md) và [Quality Gate](docs/learning/quality-gates.md). Sau khi xem mã hook, cài trên bản clone của mình.

```powershell
node scripts/gate.mjs install
git config --local --get core.hooksPath
node scripts/task.mjs list
```

1. Dùng `new` và `start` cho một mã việc, khai báo phạm vi và tiêu chí. Ghi nhật ký, ca tái hiện, kết quả và review.
2. Stage đúng tệp, chạy `node scripts/task.mjs finish MÃ full`, stage kế hoạch đã đóng cùng tiến độ rồi commit theo Conventional Commits có `[MÃ]`.
3. Hook kiểm tra phần stage, tiêu đề và dải commit sắp đẩy. Winter CI kiểm tra lại lịch sử và chạy full trên Linux khi đẩy nhánh hoặc mở pull request. Kiểm tra đúng SHA của lần chạy. Tag không kích hoạt workflow riêng.

## Xử lý sự cố

| Triệu chứng | Kiểm tra |
| --- | --- |
| Vue chưa mở được | Xem `docker compose logs --tail 30 frontend`, chờ npm ci hoàn tất và kiểm tra cổng. |
| Vue còn mã cũ sau khi đổi nhánh trên Windows | Chạy `docker compose restart frontend`, chờ Vite sẵn sàng và tải lại trang. |
| PHP chưa nhận thay đổi | Dựng lại API bằng `docker compose up -d --build api` trong đúng project. |
| API không kết nối MySQL | Kiểm tra trạng thái db và biến DB. Đổi mật khẩu trong .env không đổi mật khẩu đã lưu trên volume. |
| Full từ chối chạy | Đối chiếu project, DB, cổng và proxy. Dùng môi trường QA mới nếu nghi ngờ dữ liệu cũ. |
| Gate báo mã thay đổi | Rà diff và chạy lại kiểm tra theo PLANS.md. Giữ nguyên bằng chứng cũ sau khi đã commit. |

