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
Bản T5.1 trước Nordic dùng lại schema 03. Không cần nhập thêm dữ liệu cho DB đang dùng. 04-history.sql chỉ dành cho DB demo hoặc kiểm thử vừa tạo, còn đúng các ID mẫu. Không chạy script này lần hai hoặc vào DB có đơn thật. Để tái hiện T2, dùng tag checkpoint-t2.1 và một DB riêng với 01–02.

## Nordic · FEATURE-01 đến FEATURE-03

1. Dừng ghi từ API, giao diện và tác vụ định kỳ. Sao lưu DB và thư mục ảnh ra ngoài repo, kiểm thử phục hồi ở DB trống như trên. Xác minh đúng DB, đã có 03, bảng carts có UNIQUE(user_id,product_id) tên user_id, chưa có product_sizes, temp_min hay size_code. Xử lý OPS-008 nếu cần trước khi tiếp tục.
2. Trên bản sao, dùng mysql client đã chọn đúng DB và chạy `SOURCE database/05-variants.sql` từ gốc dự án (trong Docker dùng `SOURCE /docker-entrypoint-initdb.d/05-variants.sql`). Chỉ chạy một lần. Đối chiếu số dòng, tổng tồn, giỏ, đơn, lịch sử và ảnh. Cả hai cột nhiệt độ ban đầu NULL, product_sizes rỗng, cỡ trên giỏ và đơn cũ là chuỗi rỗng. Không chạy 04 hoặc 06 trên kho đang dùng.
3. Khi bản sao đạt, áp dụng cùng quy trình trên DB đích trong thời gian bảo trì và cập nhật đồng bộ PHP và Vue. Thử đăng nhập, lọc, đọc đơn cũ, so kho. MySQL tự commit DDL. Nếu lỗi trước khi mở ghi, giữ lại DB lỗi, khôi phục bản sao vào DB khác và trỏ phiên bản mã trước về DB đã kiểm tra cùng ảnh đã sao lưu. Nếu đã mở ghi, dừng ghi và đối soát giao dịch mới trước khi phục hồi.
4. Sản phẩm chưa có cỡ tiếp tục dùng tổng tồn. Khi chia cỡ, nhập số kiểm đếm thực tế. Không bỏ cỡ đang có trong giỏ hay đơn trạng thái 1 hoặc 2. Muốn ngừng bán mà vẫn cho phép hoàn kho, đặt tồn của cỡ đó bằng 0. SQL 06 chỉ cấp dữ liệu minh họa cho bản mẫu mới. Khoảng nhiệt độ là gợi ý phối đồ, không phải chỉ số bảo hộ.

## OPS-008 · Giỏ hàng trên T4 hoặc T5 đã nhập 03 cũ

Máy mới dùng 03 hiện tại, không cần nâng cấp riêng. Với volume cũ, khởi động lại MySQL sẽ giữ cấu trúc cũ. Đường dẫn `database/upgrades/` chỉ dùng thủ công. Không chạy lại 01–04.

1. Dừng API, frontend và các tiến trình ghi. Xác nhận đúng dự án, volume và DB, sao lưu như trên với tên tệp riêng. Giữ bản sao trên máy ngoài Git. Thử phục hồi và nâng cấp trên bản sao trước. Thay tên DB trong lệnh sao lưu bằng đúng DB đã đối chiếu. Không đưa mật khẩu vào lịch sử lệnh.
2. Trong mysql client đã chọn DB, kiểm tra trước và sau nâng cấp.

```sql
SELECT @@hostname, DATABASE(), VERSION();
SHOW CREATE TABLE carts;
SHOW COLUMNS FROM orders LIKE 'total_amount';
SELECT COUNT(*), SUM(quantity), MIN(quantity) FROM carts;
SELECT COUNT(*), SUM(total_amount) FROM orders;
```

3. Chỉ áp dụng cho cấu trúc 03 có `quantity INT NOT NULL` chưa có mặc định, dữ liệu dương, CHECK dương, UNIQUE cặp người dùng và sản phẩm, hai khóa ngoại còn đủ, tổng tiền BIGINT. Nếu DEFAULT đã là 1 thì bỏ qua. Nếu khác các điều kiện này, dừng và đối chiếu bản sao. MySQL tự commit DDL.
4. Dùng **chính phiên mysql client đã kiểm tra** trên bản sao. Nếu mất kết nối, xác minh lại từ đầu. Với client trong container DB, chạy lệnh dưới đây. Với client chạy từ gốc repo trên Windows, dùng `SOURCE database/upgrades/ops-008-cart-default.sql`.

```sql
SOURCE /docker-entrypoint-initdb.d/upgrades/ops-008-cart-default.sql
```

5. Lặp lại bước 2. So lược đồ và toàn bộ dữ liệu trước và sau khi đã dừng ghi. Dùng cùng phiên bản mysqldump, cùng DB với `--single-transaction --no-tablespaces --set-gtid-purged=OFF --no-create-info --skip-comments --order-by-primary --compact` và so hai tệp xuất thành công bằng SHA-256. Giữ tệp riêng ngoài Git. Chỉ mặc định của quantity được phép khác trong lược đồ. Sau khi kiểm tra đạt mới lên lịch thao tác tương tự trên DB cần nâng cấp.

Chạy thử trên **QA Docker riêng** đã xác minh như [hướng dẫn QA](../testing/windows.md), có tên DB `winter_test` và Mailpit. Lệnh PowerShell dưới đây kiểm tra bỏ trống số lượng, nhập 0, trùng cặp và sai từng khóa ngoại. Test rollback dữ liệu nhưng số tự tăng có thể nhảy.

```powershell
Get-Content -Raw tests/api/cart-schema.php | docker compose exec -T -e TEST_DB=isolated api php
```

Nếu cần hoàn tác trước khi mở ghi và đã xác minh mặc định cũ là trống, dùng `ALTER TABLE carts ALTER COLUMN quantity DROP DEFAULT;` rồi đối chiếu lại. Nếu có thay đổi ngoài dự kiến, giữ DB lỗi để kiểm tra và khôi phục bản sao sang DB riêng. Chỉ khởi động lại dịch vụ sau khi xác minh đúng dữ liệu và cấu hình kết nối.
