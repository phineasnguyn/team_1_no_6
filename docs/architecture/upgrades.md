# Nâng cấp theo mốc
Máy cài mới dùng toàn bộ SQL theo thứ tự trên đúng nhánh. Không nhập lại 01 hoặc 02 trên dữ liệu đã có. Volume MySQL đã khởi tạo sẽ bỏ qua thư mục initdb khi khởi động lại.

## T2 sang T4
Dừng ghi bằng `docker compose stop api frontend`. Sao lưu cả DB và ảnh đã tải lên. Ví dụ sao lưu DB và kiểm tra bằng shell trong container để tránh lỗi mã hóa PowerShell.
```sh
docker compose exec -T db sh -c 'mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" --single-transaction --no-tablespaces final_course > /tmp/pre-t4.sql'
docker compose cp db:/tmp/pre-t4.sql ./output/pre-t4.sql
docker compose exec -T db sh -c 'mysql -uwinter -p"$MYSQL_PASSWORD" final_course -e "SHOW TABLES; SHOW COLUMNS FROM users;"'
```
Tạo thư mục output trước khi chép. Giữ bản sao cục bộ ngoài Git và thử phục hồi vào DB trống riêng. Chỉ khi có đúng bốn bảng T2 và chưa có session_version mới chạy 03 một lần. Nếu có dấu hiệu migration dang dở, dừng để đối chiếu lược đồ với bản sao vì MySQL tự commit DDL.
```sh
docker compose exec -T db sh -c 'mysql -uwinter -p"$MYSQL_PASSWORD" final_course < /docker-entrypoint-initdb.d/03-orders.sql'
docker compose exec -T db sh -c 'mysql -uwinter -p"$MYSQL_PASSWORD" final_course -e "SELECT session_version FROM users LIMIT 1; SELECT COUNT(*) FROM carts, orders, order_details, order_histories WHERE 0;"'
docker compose up -d --build
```
Trên Windows chạy trực tiếp, dùng lệnh SOURCE database/03-orders.sql trong mysql client đã chọn đúng DB. Xác minh đăng nhập, giỏ rỗng và tra đơn. Nếu cần phục hồi, giữ nguyên DB hiện tại để điều tra, chạy lại mã T2 với DB riêng đã phục hồi và ảnh đã sao lưu.

## T4 sang T5
T5 dùng lại schema 03. Không cần nhập thêm dữ liệu cho DB đang dùng. 04-history.sql chỉ dành cho DB demo hoặc kiểm thử vừa tạo, còn đúng các ID mẫu. Không chạy script này lần hai hoặc vào DB có đơn thật. Để tái hiện T2, dùng tag checkpoint-t2.1 và một DB riêng với 01–02.
