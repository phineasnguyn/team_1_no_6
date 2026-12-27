# VPS-02 · Dựng thử The Winter Prince T5.4 trên máy riêng

Mục tiêu là kiểm chứng hạ tầng bằng 16 sản phẩm công khai của bộ SQL 01–06. Giữ nguyên mã ứng dụng tại `checkpoint-t5.4` (`f6145f4`). Gói 100 sản phẩm, ảnh riêng, banner và kiểm thử toàn bộ 18 màn hình thuộc các bước sau.

## Ranh giới

- Dùng Docker Engine Linux **riêng** trên máy thử. Kiểm tra context và đường dẫn Docker trước khi chạy. Tất cả lệnh bên dưới chạy tại gốc worktree chứa bộ cấu hình này, với Bash, Git, OpenSSL, Docker Compose v5, BuildKit và Node 26.14.0. Trên Windows có thể dùng WSL2 riêng. Đừng trỏ Docker đến máy khác.
- Nginx chạy với user nginx, phục vụ Vue đã build, chỉ công bố `127.0.0.1:18540`. Vue dùng URL hash. Nginx bỏ tiền tố `/api/` và chuyển đến Apache, gồm cả ảnh. PHP đặt cookie `WINTER54DEMO` cho `/api/`. Trình duyệt vẫn có thể gửi cookie khác của cùng host, hãy dùng hồ sơ thử riêng.
- Mạng backend chỉ có web và API. Mạng data chỉ có API, MySQL và Mailpit. Cả hai mạng đều nội bộ. Không mở cổng cho PHP, DB, SMTP hoặc giao diện đọc thư. Mailpit chỉ giữ 50 thư gần nhất trong container. Không sử dụng địa chỉ hay mật khẩu thật.
- Host và Origin chỉ giúp giới hạn định tuyến và nguồn yêu cầu. Bất kỳ tiến trình nào truy cập được cổng local vẫn có thể gọi ứng dụng. Chưa có TLS, kiểm soát khách mời, lịch cron hoặc sao lưu. Cấm mở cho người xem khi tài khoản mẫu còn hoạt động.

## Lần đầu trên môi trường kiểm thử khép kín

Kiểm tra `docker context show`, `docker info`, `docker compose version`, `git status --short`, tên project, volume, mạng, tag image và cổng. Chỉ tiếp tục với Docker local riêng, worktree sạch đã duyệt và tài nguyên chưa sử dụng. Cổng khác phải sửa đồng thời DEMO_PORT và DEMO_ORIGIN. Không dùng lại cùng tên image trong daemon dùng chung.

```bash
set -euo pipefail
test "$(git rev-parse checkpoint-t5.4^{commit})" = f6145f48b80e311d3e27150a4563eac25ba9f297
git diff --exit-code checkpoint-t5.4 -- final-api final-frontend database
umask 077
private="$(mktemp -d "$HOME/winter54.XXXXXXXX")"
envfile="$private/demo.env"
printf 'DEMO_PORT=18540\nDEMO_ORIGIN=http://127.0.0.1:18540\n' > "$envfile"
printf 'DEMO_DB_PASSWORD=%s\nDEMO_ROOT_PASSWORD=%s\n' "$(openssl rand -hex 32)" "$(openssl rand -hex 32)" >> "$envfile"
dc() { docker compose --env-file "$envfile" -p winter54-demo-local -f compose.demo.yaml "$@"; }
node --test tests/vps-demo.test.mjs
dc config --format json | node scripts/verify-vps-demo.mjs
```

Lưu đường dẫn riêng đến tệp trên để dùng lại với volume. Giữ trống các mật khẩu trong [tệp mẫu](../../deploy/demo/example.env). Không in, lưu log hoặc commit JSON do Compose render. Không bật shell tracing. Biến trong shell có thể ưu tiên hơn env file, nên mở shell sạch. Khi đổi cấu hình, luôn chạy lại kiểm tra trước khi dựng. Bộ kiểm tra so khớp cấu hình dự kiến, không thay thế rà soát mã hay phát hiện mọi sửa đổi độc hại. Chỉ người quản trị được truy cập Docker và tệp môi trường.

```bash
git archive checkpoint-t5.4:final-api | docker build -t winter54-api:t5.4 -
dc build web
dc up -d --no-build --wait --wait-timeout 180
dc ps
dc exec -T web nginx -t
node tests/vps-smoke.mjs http://127.0.0.1:18540
docker stats --no-stream $(dc ps -q)
```

API build từ cây Git của tag để loại tệp ngoài Git. Dockerfile PHP gốc vẫn dùng base tag và Composer 2, nên ghi ID/digest và lưu đúng image đã kiểm trước khi chuyển sang bước khác. Dockerfile web chỉ đưa mã Vue, cấu hình build và favicon cần thiết vào build context. Không đưa env hay ảnh riêng vào bundle. Kiểm tra bundle mà không in giá trị nhạy cảm bằng lệnh sau.

```bash
grep -E '^DEMO_(ROOT|DB)_PASSWORD=' "$envfile" | cut -d= -f2- |
  dc exec -T web sh -c 'if grep -rFq -f - /srv/shop; then exit 1; else test $? -eq 1; fi'
```

## Kiểm tra và dừng thử

1. Mở trang chủ bằng cửa sổ thử riêng. Xác nhận hai trang 10 và 6 món, ảnh hợp lệ. Đăng nhập tài khoản thử trong [README](../../README.md), đăng xuất, đăng ký địa chỉ thuộc `example.test`. Kiểm số thư mà không in liên kết kích hoạt.
2. Kiểm tra mỗi service báo healthy, không có OOM. Tổng hạn mức 1,4 CPU và 1.280 MiB gồm web 96, API 352, DB 736, mail 96. Apache giới hạn 3 worker để chừa bộ nhớ khi băm mật khẩu. Số đo local không đảm bảo khả năng chịu tải trên máy dùng chung.
3. Chỉ dùng hàm `dc` đã định nghĩa cho môi trường này. Dừng bằng `dc down` giữ DB, avatar và log batch. Dựng lại bằng cùng env, project và image. Xác nhận tài khoản thử đã tồn tại, hộp Mailpit mới trống. Dừng lại sau kiểm tra. Không dùng `down -v` hay lệnh dọn Docker toàn hệ thống.
4. Nếu không healthy, xem trạng thái từng dịch vụ, dung lượng, xung đột cổng, quyền đọc sáu SQL và tình trạng volume. DB đã có dữ liệu không tự nhập lại SQL hay cập nhật mật khẩu khi thay env. HTTP 421 thường do Host thiếu cổng, 403 có thể do Origin, CSRF hoặc đường dẫn Apache không cho phép. Không gửi log chứa bí mật.

```bash
dc exec -T api php -r '$m=json_decode(file_get_contents("http://mail:8025/api/v1/messages"),true); echo $m["total"],PHP_EOL;'
dc down
```

## Hướng tích hợp sau khi được giao

Khi triển khai kín, dùng image đã kiểm từ máy build, volume mới và mật khẩu riêng. Chỉ sau khi duyệt thay đổi hạ tầng mới đánh giá kết nối proxy ngoài với web qua mạng riêng biệt dành cho hai đầu proxy. Loopback trong container của proxy cũ trỏ về chính nó. Giữ nguyên Host, đặt origin HTTPS chính xác, buộc xác thực khách xem trước mọi đường dẫn kể cả ảnh và API. Không nối proxy vào mạng data. Kiểm chứng chứng chỉ, phân quyền và đường lui trước khi thay DNS. Dừng nếu có OOM, lỗi 5xx hoặc suy giảm ở ứng dụng hiện hữu.
