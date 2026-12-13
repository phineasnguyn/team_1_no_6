# Kiểm thử QA riêng trên Windows
Dùng gốc repo và phiên PowerShell mới. Bản Windows đang chạy có MySQL 33306 và Mailpit SMTP 11025. Đã chuẩn bị riêng DB winter_test cho các lần kiểm tra. Nếu đã có dữ liệu từ lần thử cũ, dùng một môi trường MySQL thử mới hoặc stack Docker mới theo README. Không sửa dữ liệu demo. Các lệnh local.ps1 api và web là cho demo.

1. Tạo DB thử tên winter_test trên MySQL riêng, import đủ 01–04. Cấp quyền ứng dụng trên DB thử. Giữ tách biệt tài khoản thật. Dùng các biến DB_HOST, DB_PORT, DB_USER, DB_PASSWORD của cơ sở dữ liệu thử, không gõ thông tin thật vào tệp theo dõi bởi Git.
2. Thiết lập PHP CLI ở hai cửa sổ độc lập. Trong cả hai đặt DB_NAME=winter_test, SMTP_HOST=127.0.0.1, SMTP_PORT=11025, SMTP_USER trống, APP_URL=http://127.0.0.1:5174. Vào final-api. Chạy `php -S 127.0.0.1:8100 router.php` ở cửa sổ thứ nhất và đổi cổng thành 8101 ở cửa sổ thứ hai. Hai worker dùng chung DB, thư mục phiên và kho ảnh thử.
3. Đặt `$env:API_TARGET='http://127.0.0.1:8100'` trong terminal Vite. Vào final-frontend, chạy `node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5174 --bypass-lock`. Cờ cuối dùng khi Vite demo đang chạy cùng repo. Kiểm tra 5174/api/session.php trỏ tới DB thử.
4. Trong terminal chạy test ở gốc repo, sử dụng cấu hình dưới đây. API_URL dùng cho test Node, API_TARGET dùng cho Vite. Hai biến phải trỏ về cùng backend thử.
```powershell
$t="$env:LOCALAPPDATA\WinterPrinceTools"
$env:Path="$t;$t\php-8.6.0-nts-Win32-vs18-x64;"+$env:Path
$env:LOCAL_PHP='1'
$env:TEST_DB='isolated'
$env:API_URL='http://127.0.0.1:8100'
$env:API_SECOND_URL='http://127.0.0.1:8101'
$env:WEB_URL='http://127.0.0.1:5174'
node scripts/check.mjs full
node scripts/verify-checkpoint.mjs T5
```
Không chạy từng file test ghi dữ liệu khi chưa kiểm tra đích. Chỉ lệnh full kiểm tra đồng bộ các URL. Với T5 yêu cầu header X-Winter-Test từ cả hai API và proxy Vue. Điều kiện này giúp phát hiện cấu hình nhầm. Người chạy vẫn cần xác nhận cơ sở dữ liệu thử vừa được khởi tạo.
