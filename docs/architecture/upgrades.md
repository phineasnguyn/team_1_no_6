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

## T4 đã có bảng carts

Dừng ghi, sao lưu DB và ảnh theo hướng dẫn trên, giữ ngoài Git. Trên máy thử tách biệt, tạo hai DB rỗng. Nạp cùng bản sao vào winter_test_upgrade để thử nâng cấp và winter_test_restored để đối chiếu phục hồi. Kiểm tra đúng máy, DB và cột trước khi đổi.

```sql
SELECT @@port, DATABASE();
SHOW CREATE TABLE carts;
SELECT COUNT(*), SUM(quantity) FROM carts;
```

Chỉ khi quantity là INT NOT NULL chưa có mặc định và còn CHECK dương, UNIQUE cặp user_id, product_id và hai khóa ngoại, chạy một lần `SOURCE database/upgrades/ops-012-cart-default.sql` trong mysql client từ gốc repo trên bản nâng cấp. Cài mới đã có DEFAULT 1 trong 03. Không chạy lại 03. Đối chiếu toàn bộ dòng giỏ với bản phục hồi, kiểm tra lại ràng buộc và giá trị mặc định. Nếu lỗi, giữ nguyên DB lỗi và chuyển ứng dụng thử về bản khôi phục với ảnh tương ứng. DDL tự commit.

Chỉ chạy `php ../tests/api/cart-schema.php` từ final-api trên DB QA dùng một lần. Cấu hình TEST_DB=isolated, DB_NAME=winter_test hoặc winter_test_upgrade, Mailpit không thông tin đăng nhập. Trên Windows đối chiếu thêm WINTER_QA_ID và DB_PORT của cả hai worker PHP và proxy Vue theo [hướng dẫn QA](../testing/windows.md). Compose cần X-Winter-Test bằng isolated ở API và proxy. Test tự rollback, bộ đếm tự tăng có thể thay đổi.
