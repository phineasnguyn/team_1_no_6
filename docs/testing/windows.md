# Kiểm thử T2 trên Windows

Từ PowerShell ở gốc dự án, xem [cài đặt](../../README.md). Dùng Docker Compose v2 với một tên project mới, DB winter_test, cổng API và Vue riêng. Kiểm tra volume mới, tên DB, hai cổng và đường dẫn /api/session.php trước khi đặt TEST_DB=isolated. Không chạy các tệp test ghi dữ liệu trực tiếp trên máy demo.

```powershell
docker compose ps
docker compose port api 80
docker compose port frontend 5173
docker compose exec -T api printenv DB_NAME
docker compose exec -T db printenv MYSQL_DATABASE
docker compose exec -T frontend printenv API_TARGET
```

Cả hai tên DB phải là winter_test và proxy trỏ tới http://api. API_URL và WEB_URL phải khớp cổng đã kiểm tra, dùng 127.0.0.1 và không có dấu / cuối. Lệnh full kiểm tra các giá trị trên cùng phiên qua proxy trước khi chạy API và Playwright. Một tên DB đúng chưa đủ chứng minh đây là dữ liệu mới.

Chạy `node scripts/check.mjs full` và `node scripts/verify-checkpoint.mjs T2`. Chỉ dừng project thử bằng `docker compose down`. Không xóa volume. Nếu dùng LOCAL_PHP=1 cho kiểm tra PSR-12, phải chạy composer install trong final-api.
