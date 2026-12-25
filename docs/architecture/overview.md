# Cấu trúc hệ thống

Vue Router → services/api.js → endpoint PHP → controller và model dùng PDO → MySQL InnoDB. Vite chuyển /api sang Apache. Trình duyệt chỉ làm việc với một origin, cookie HttpOnly, token chống CSRF trong bộ nhớ. Tách file ảnh và JSON.

Chi tiết về [API](api.md), [quyết định](../decisions/001-storage.md) và [nâng cấp](upgrades.md). Luồng mua hàng được kiểm tra bằng hai PHP worker độc lập.

```mermaid
sequenceDiagram
    participant V as Vue
    participant P as PHP
    participant D as InnoDB
    participant M as SMTP
    V->>P: Xem lại giỏ và địa chỉ
    P->>D: Kiểm tra quyền, kho, giá
    P-->>V: Tổng tiền và phiên bản
    V->>P: Xác nhận phiên bản
    P->>D: BEGIN và khóa dữ liệu
    alt Hết hàng, mất quyền hoặc dữ liệu đổi
        P->>D: ROLLBACK
        P-->>V: Thông báo và tải lại
    else Đủ điều kiện
        P->>D: Trừ kho, ghi đơn, lịch sử, xóa giỏ và COMMIT
        P->>M: Gửi xác nhận
        P-->>V: Mã đơn và trạng thái thư
    end
```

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
