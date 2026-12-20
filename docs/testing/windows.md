# Kiểm thử T4 trên Windows

Từ PowerShell ở gốc dự án, xem [cài đặt](../../README.md). Dùng Docker Compose v2 với một tên project mới, DB winter_test, cổng API và Vue riêng. Kiểm tra volume mới, tên DB, hai cổng và đường dẫn /api/session.php trước khi đặt TEST_DB=isolated. Không chạy các tệp test ghi dữ liệu trực tiếp trên máy demo.

Ví dụ cấu hình QA cho cửa sổ PowerShell mới trong worktree riêng. Chọn ba cổng còn trống, cấu hình mật khẩu thử trong .env cục bộ và giữ nguyên môi trường demo. Dùng cùng cửa sổ cho bước kiểm tra và dừng dịch vụ.

```powershell
$env:COMPOSE_PROJECT_NAME = "winter-qa-" + [guid]::NewGuid().ToString("N").Substring(0,8)
$env:DB_NAME = "winter_test"
$env:API_PORT = "18722"
$env:WEB_PORT = "15401"
$env:MAIL_PORT = "18631"
$env:APP_URL = "http://127.0.0.1:$env:WEB_PORT"
docker compose config --quiet
docker compose up -d --build
docker compose ps
docker compose port api 80
docker compose port frontend 5173
docker compose exec -T api printenv DB_NAME
docker compose exec -T db printenv MYSQL_DATABASE
docker compose exec -T frontend printenv API_TARGET
```

Với Compose project mới, đặt DB_NAME=winter_test trước khi dựng bằng `docker compose up -d --build`. Dựng lại sau mỗi thay đổi PHP. Xác minh 17 sản phẩm, 0 đơn và 0 dòng giỏ. Kiểm tra thêm `docker compose port mail 8025`, MAIL_URL trỏ đúng cổng loopback, Mailpit trống, SMTP_HOST=mail, SMTP_PORT=1025 và không có tài khoản SMTP. Bỏ API_SECOND_URL hoặc đặt trùng API_URL khi dùng Apache.

Cả hai tên DB phải là winter_test và proxy trỏ tới http://api. API_URL và WEB_URL phải khớp cổng đã kiểm tra, dùng 127.0.0.1 và không có dấu / cuối. Lệnh full kiểm tra các giá trị trên cùng phiên qua proxy trước khi chạy API và Playwright. Một tên DB đúng chưa đủ chứng minh đây là dữ liệu mới.

Sau khi xác minh, đặt các URL theo đúng kết quả trên.

```powershell
$env:API_URL = "http://127.0.0.1:$env:API_PORT"
$env:API_SECOND_URL = $env:API_URL
$env:WEB_URL = $env:APP_URL
$env:MAIL_URL = "http://127.0.0.1:$env:MAIL_PORT"
$env:TEST_DB = "isolated"
```

Chạy `node scripts/check.mjs full` và `node scripts/verify-checkpoint.mjs T4`. Chỉ dừng project thử bằng `docker compose down`. Không xóa volume. Nếu dùng LOCAL_PHP=1 cho kiểm tra PSR-12, phải chạy composer install trong final-api.
## QA Windows với hai máy chủ PHP cục bộ

Tạo MySQL riêng trên loopback với schema winter_test, SQL 01–03, người dùng riêng và Mailpit trống. Tạo WINTER_QA_ID một lần bằng `[guid]::NewGuid().ToString('N')` cho mỗi stack. Dùng cùng giá trị trong hai PHP CLI server và terminal chạy test. Đây là mã đối chiếu công khai ngẫu nhiên, không dùng mật khẩu làm mã. API dùng DB_HOST và SMTP_HOST là 127.0.0.1, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME=winter_test, SMTP_PORT của Mailpit riêng, không có tài khoản SMTP và APP_URL của Vue.

Ví dụ đặt WEB_URL ở cổng 5362, API_URL 8644, API_SECOND_URL 8645 và MAIL_URL 8592, tất cả dạng http://127.0.0.1 kèm cổng. Chạy hai lệnh `php -S 127.0.0.1:8644 router.php` và tương tự cổng 8645 trong final-api, chia sẻ thư mục session riêng. Trong final-frontend đặt API_TARGET bằng API_URL và chạy `npm run dev -- --host 127.0.0.1 --port 5362`. Xác minh từng tiến trình, cổng SMTP, SQL và Mailpit. Kiểm tra header X-Winter-Test=isolated và X-Winter-Stack đúng mã trên cả hai API và proxy. Cài Composer theo lockfile, đặt LOCAL_PHP=1, TEST_DB=isolated và chạy full. Không dùng cấu hình này cho demo. CI vẫn dùng Compose.
