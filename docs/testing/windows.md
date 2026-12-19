# Kiểm thử T4 trên Windows

Từ PowerShell ở gốc dự án, xem [cài đặt](../../README.md). Dùng Docker Compose v2 với một tên project mới, DB winter_test, cổng API và Vue riêng. Kiểm tra volume mới, tên DB, hai cổng và đường dẫn /api/session.php trước khi đặt TEST_DB=isolated. Không chạy các tệp test ghi dữ liệu trực tiếp trên máy demo.

```powershell
docker compose ps
docker compose port api 80
docker compose port frontend 5173
docker compose exec -T api printenv DB_NAME
docker compose exec -T db printenv MYSQL_DATABASE
docker compose exec -T frontend printenv API_TARGET
```

Với Compose project mới, đặt DB_NAME=winter_test trước khi dựng bằng `docker compose up -d --build`. Dựng lại sau mỗi thay đổi PHP. Xác minh 17 sản phẩm, 0 đơn và 0 dòng giỏ. Kiểm tra thêm `docker compose port mail 8025`, MAIL_URL trỏ đúng cổng loopback, Mailpit trống, SMTP_HOST=mail, SMTP_PORT=1025 và không có tài khoản SMTP. Bỏ API_SECOND_URL hoặc đặt trùng API_URL khi dùng Apache.

Cả hai tên DB phải là winter_test và proxy trỏ tới http://api. API_URL và WEB_URL phải khớp cổng đã kiểm tra, dùng 127.0.0.1 và không có dấu / cuối. Lệnh full kiểm tra các giá trị trên cùng phiên qua proxy trước khi chạy API và Playwright. Một tên DB đúng chưa đủ chứng minh đây là dữ liệu mới.

Chạy `node scripts/check.mjs full` và `node scripts/verify-checkpoint.mjs T4`. Chỉ dừng project thử bằng `docker compose down`. Không xóa volume. Nếu dùng LOCAL_PHP=1 cho kiểm tra PSR-12, phải chạy composer install trong final-api.
