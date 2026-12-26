# Kiểm thử QA riêng trên Windows
Xem [README](../../README.md) để chạy Compose. Dùng tên project riêng dạng winter-t5-qa-<mã>, DB winter_test, Mailpit trống và cổng riêng. Nếu đổi cổng, đồng bộ WEB_PORT, API_PORT, MAIL_PORT với WEB_URL, APP_URL, API_URL, API_SECOND_URL và MAIL_URL. Chạy `node tests/api/upgrade-t5.mjs` sau khi xác minh QA và trước full để thử sao lưu, bổ sung lịch sử trên bản sao và phục hồi. Bài thử tạo ba schema tên ngẫu nhiên trong máy chủ dùng một lần và giữ chúng trong volume QA.

Với PHP CLI, dùng gốc repo và phiên PowerShell mới. Ví dụ dưới đây dùng MySQL cổng 33306 và Mailpit cổng SMTP 11025. Chỉ chọn các cổng còn trống. Các lệnh local.ps1 api và web là cho demo.

1. Tạo DB thử tên winter_test trên MySQL riêng, import đủ 01–06 (05 bắt buộc cho Nordic, 06 chỉ trên bộ mẫu mới). Cấp quyền ứng dụng trên DB thử. Giữ tách biệt tài khoản thật. Dùng các biến DB_HOST, DB_PORT, DB_USER, DB_PASSWORD của cơ sở dữ liệu thử, không gõ thông tin thật vào tệp theo dõi bởi Git.
2. Tạo `$env:WINTER_QA_ID=[guid]::NewGuid().ToString("N")` một lần, dùng cùng giá trị trong cả hai cửa sổ PHP và cửa sổ kiểm thử. Thiết lập PHP CLI ở hai cửa sổ độc lập. Trong cả hai đặt DB_NAME=winter_test, SMTP_HOST=127.0.0.1, SMTP_PORT=11025, SMTP_USER trống, APP_URL=http://127.0.0.1:5174. Vào final-api. Chạy `php -S 127.0.0.1:8100 router.php` ở cửa sổ thứ nhất và đổi cổng thành 8101 ở cửa sổ thứ hai. Hai worker dùng chung DB, thư mục phiên và kho ảnh thử.
3. Đặt `$env:API_TARGET='http://127.0.0.1:8100'` trong terminal Vite. Vào final-frontend, chạy `node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5174 --bypass-lock`. Cờ cuối dùng khi Vite demo đang chạy cùng repo. Kiểm tra 5174/api/session.php trỏ tới DB thử.
4. Trong terminal chạy test ở gốc repo, sử dụng cấu hình dưới đây. API_URL dùng cho test Node, API_TARGET dùng cho Vite. Hai biến phải trỏ về cùng backend thử.
```powershell
$t="$env:LOCALAPPDATA\WinterPrinceTools"
$env:Path="$t;$t\php-8.6.0-nts-Win32-vs18-x64;"+$env:Path
# Đối chiếu DB_PORT, WINTER_QA_ID, MAIL_URL của stack riêng trước khi chạy.
$env:MAIL_URL='http://127.0.0.1:8025'
$env:LOCAL_PHP='1'
$env:TEST_DB='isolated'
$env:API_URL='http://127.0.0.1:8100'
$env:API_SECOND_URL='http://127.0.0.1:8101'
$env:WEB_URL='http://127.0.0.1:5174'
node scripts/check.mjs full
node scripts/verify-checkpoint.mjs T5
```
Không chạy từng file test ghi dữ liệu khi chưa kiểm tra đích. Chỉ lệnh full kiểm tra đồng bộ các URL. Với T5 yêu cầu header X-Winter-Test từ cả hai API và proxy Vue. Điều kiện này giúp phát hiện cấu hình nhầm. Người chạy vẫn cần xác nhận cơ sở dữ liệu thử vừa được khởi tạo.

### QA Windows không dùng Compose

Khởi tạo riêng SQL 01–06 (05 bắt buộc cho Nordic, 06 chỉ trên bộ mẫu mới), tài khoản MySQL không phải root, ảnh, log, session, Vue và Mailpit trống. Dùng hai tiến trình PHP cục bộ với DB_HOST và SMTP_HOST là 127.0.0.1, DB_NAME=winter_test, DB_PORT và SMTP_PORT riêng, không dùng thông tin đăng nhập SMTP. Đặt WINTER_QA_ID bằng `[guid]::NewGuid().ToString('N')` một lần cho cả hai tiến trình và terminal test. Xác minh X-Winter-Stack, X-Winter-DB-Port và X-Winter-Test trên hai API và proxy. Chỉ sau đó đặt TEST_DB=isolated, LOCAL_PHP=1 và chạy full.

Tách riêng DB thử cho batch, kiểm mã QA, cổng và các thư mục trước khi đặt BATCH_QA=disposable. Chạy từ final-api bằng `php ../tests/api/batch-qa.php`. Chỉ cấp tạm SELECT trên performance_schema.data_locks và data_lock_waits rồi thu hồi. Windows mô phỏng lỗi quyền ghi thư mục trong PHP con. CI Linux kiểm tra quyền thật bằng www-data và chmod. Các ca revocation.mjs và cart-revocation.mjs cần cùng quyền đọc bảng khóa, chạy trên DB thử độc lập. Không đặt lịch cron thật.
