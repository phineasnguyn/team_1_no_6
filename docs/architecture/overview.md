# Cấu trúc hệ thống

Vue Router → services/api.js → endpoint PHP → controller và model dùng PDO → MySQL InnoDB. Vite chuyển /api sang Apache. Trình duyệt chỉ làm việc với một origin, cookie HttpOnly, token chống CSRF trong bộ nhớ. Tách file ảnh và JSON.

## Dữ liệu theo mốc
```mermaid
erDiagram
  categories ||--o{ products : contains
  users ||--o{ carts : owns
  products ||--o{ carts : references
  users ||--o{ orders : places
  orders ||--|{ order_details : contains
  products ||--o{ order_details : snapshots
  orders ||--|{ order_histories : records
  admins o|--o{ order_histories : handles
  users o|--o{ order_histories : requests
```
T2 dùng admins, users, categories, products. T4 thêm bốn bảng giao dịch. actor_type và actor_id phân biệt nguồn của người thực hiện. Khóa duy nhất trên email, login_id, tên danh mục/sản phẩm, mã đơn và cặp user–product trong giỏ. Thời gian Việt Nam, tiền nguyên đồng.
