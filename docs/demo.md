# Demo The Winter Prince

## Docker Desktop trên Windows

Ngày 20/12/2026 đã kiểm tra Compose trên Docker Desktop ở chế độ Linux containers. Dùng cổng mặc định trong [README](../README.md) khi chạy một bản. Nếu chạy song song, tách tên project, volume, cổng API, Vue, Mailpit và APP_URL. Xác minh bằng `docker compose ps` trước khi mở trang. Cổng 5173 và 5174 là cấu hình minh họa cho hai bản, không bảo đảm dịch vụ đang bật. Không dùng tài khoản thật, không truy cập dữ liệu lớp và không bật lịch dọn dữ liệu trên demo.

## Máy Windows đã chuẩn bị
Repo ở G:\ltweb\team_1_no_6. Bản portable nằm ngoài Git trong %LOCALAPPDATA%\WinterPrinceTools. Bản cài riêng trên máy có đường dẫn node.exe của dự án trong bộ portable. Chỉ chạy dịch vụ đang dừng, mỗi lệnh ở một cửa sổ PowerShell từ gốc repo. DB lắng nghe localhost cổng 33306. Dữ liệu demo tách với winter_test.

```powershell
./scripts/local.ps1 db
./scripts/local.ps1 mail
./scripts/local.ps1 api
./scripts/local.ps1 web
```

Mở [cửa hàng](http://127.0.0.1:5173/) và [Mailpit](http://127.0.0.1:8025/). Đóng bằng Ctrl+C ở từng cửa sổ, dừng DB cuối cùng. Không chạy hai bản mysqld cho cùng thư mục dữ liệu. Nếu đang dùng Docker, cổng API, Vite và Mailpit sẽ trùng. Chọn một môi trường.

## Bản build dùng khi trình diễn
Chạy `./scripts/local.ps1 quick` để tạo dist. Cần DB demo và Mailpit. Lệnh `./scripts/local.ps1 demo` phục vụ Vue và PHP chung tại [127.0.0.1:4173](http://127.0.0.1:4173/). Dùng cửa sổ ẩn danh riêng cho admin và user. PHP CLI dùng cho phiên có giám sát, không dùng làm máy chủ lâu dài.

## Trình diễn từ xa có giới hạn
Đã chuẩn bị hướng dẫn và router. Chưa mở tunnel, chưa gửi link. Chỉ dùng bản DB giả không có dữ liệu cá nhân. Dùng [Cloudflare Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/) với cloudflared từ 2026.9.2 có hỗ trợ xác thực qua email. Không bật tunnel khi chưa có danh sách người được phép xem.

1. Bản 2026.12.0 đã được kiểm tra SHA-256 theo GitHub Release và hỗ trợ --allowed-mail trên máy. Thêm vào PATH của terminal bằng `$env:Path="$env:LOCALAPPDATA\WinterPrinceTools;"+$env:Path`. Kiểm tra `cloudflared --version` và hỗ trợ --allowed-mail. Đặt biến DEMO_VIEWER cho đúng người xem. Dừng riêng demo 4173 nếu đang chạy. Giữ DB demo, Mailpit nội bộ và bản build.
2. Mở terminal riêng và chạy lệnh dưới đây. Không mở Vite, Mailpit, Apache, MySQL hay toàn bộ thư mục dự án lên mạng.
```powershell
if (![string]::IsNullOrWhiteSpace($env:DEMO_VIEWER)) {
 cloudflared tunnel --url http://127.0.0.1:4173 --allowed-mail $env:DEMO_VIEWER
}
```
3. Lấy URL HTTPS vừa tạo, bỏ dấu / cuối, đặt vào DEMO_ORIGIN. Ở terminal khác dùng `./scripts/local.ps1 demo -DemoOrigin $env:DEMO_ORIGIN`. Router chỉ phục vụ đúng Host, kiểm tra Origin và giới hạn tệp. Mở cửa sổ ẩn danh, xác nhận cần mã PIN trước khi truy cập. Nếu bỏ qua được, ngắt ngay và kiểm tra. Chỉ chia sẻ sau khi kiểm tra thành công và có phép.
4. Kết thúc bằng Ctrl+C trên tunnel và demo, kiểm tra URL đã ngừng truy cập. Không đăng URL kèm thông tin đăng nhập lên GitHub.

## Kiểm tra thư thật trước nghiệm thu
Bản local.ps1 luôn dùng Mailpit. Để kiểm tra SMTP thật, dùng môi trường riêng với API Docker hoặc PHP cấu hình biến môi trường trực tiếp. Đặt SMTP_HOST, SMTP_PORT (587 với STARTTLS hoặc 465 với TLS), SMTP_USER, SMTP_PASSWORD, SMTP_FROM và APP_URL đúng địa chỉ người nhận mở được. Docker lấy biến từ .env, khởi tạo lại riêng API bằng `docker compose up -d --build api`. Không commit mật khẩu. Chỉ dùng hộp thư thử được phép nhận, không chạy suite tự động với SMTP thật.

Đăng ký, mở link một lần, thử lại, yêu cầu cấp mật khẩu, dùng admin duyệt, đổi mật khẩu, đặt và cập nhật đơn. Kiểm tra cả mục thư rác. Ghi giờ, loại thư và kết quả, che email, token, mật khẩu. Sau đó trả cấu hình về Mailpit. Nếu không có người nhận thử và SMTP thì mục này vẫn là NOT RUN.

## Tác vụ nền

Để thử tự động, chạy `node tests/cron/check.mjs` tại thư mục gốc. Lệnh tự tạo DB dùng một lần, chạy cron mỗi phút hai lần rồi kiểm tra dừng. Xem [kết quả và điều kiện chạy](testing/NC-A00-2.md).

Chạy thủ công `docker compose exec -T -u www-data api php batch/delete_inactive_users.php` trên DB thử. Đây là thao tác xóa thật với tài khoản chưa kích hoạt quá 24 giờ. Kiểm tra batch/log/delete_inactive_users.log trong container. Mẫu Linux [winter.cron](../scripts/winter.cron) chạy phút 0 mỗi giờ. Thay đường dẫn và kiểm tra đúng môi trường trước khi cài. Trên Windows có thể cấu hình Task Scheduler gọi PHP CLI mỗi giờ với biến DB_* tương ứng. Chưa cài lịch trên host hoặc VPS.

Đã [thử lịch và lệnh riêng trên QA](testing/NC-A00-1.md). Kiểm tra quyền của www-data trên log cũ và thư mục ảnh trước khi dùng. Nếu mã thoát khác 0, đọc log để phân biệt lỗi trước và sau khi lưu dữ liệu.
