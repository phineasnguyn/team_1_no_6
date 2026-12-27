# VPS-07 · Bàn giao bản demo T5.4

Ngày 28/12/2026 theo giờ Việt Nam. **Đủ điều kiện trình diễn** theo [biên bản VPS-06](VPS-06.md). Giữ bản triển khai hiện tại. Các thay đổi mới của VPS-06 và VPS-07 chỉ gồm kiểm thử và tài liệu trên nhánh local. Không cần dựng lại website để chạy demo.

## Kiểm tra trước buổi trình bày

1. Mở HTTPS trong cửa sổ riêng tư. Trang chủ hiển thị trực tiếp. Xem sản phẩm và kiểm tổng. Mốc bàn giao là 100 sản phẩm hiển thị, 2428 chiếc, 32 đơn, 4 tài khoản khách hàng. Số liệu có thể thay đổi khi có người sử dụng.
2. Chủ máy Windows có thể chạy Check-WinterDemo.ps1 trong bộ bàn giao riêng. Công cụ kiểm HTTPS, sản phẩm và hai API cần đăng nhập. Mã 401 khi khách xem danh sách tài khoản hoặc đơn cá nhân là kết quả đúng.
3. Dùng Get-WinterAdmin.ps1 -Check để xác nhận đọc được đúng bản ghi qua SSH. Chạy không có -Check trong phiên riêng, chỉ nhập SHOW khi đã dừng chia sẻ màn hình. Đóng hộp thoại sau khi dùng. Tài khoản admin của demo đã đăng nhập và đăng xuất thành công. Không đưa mật khẩu lên slide, repo hay log.
4. Tách hồ sơ trình duyệt admin và người mua. Hai tab cùng hồ sơ dùng chung cookie. Đăng xuất sau buổi demo.

## Kịch bản 5 phút

| Thời gian | Vai trò | Thao tác | Điều cần giải thích |
| --- | --- | --- | --- |
| 0–1 phút | Khách | Mở banner, xem chi tiết, tìm sản phẩm | Ảnh ngang trên desktop, ảnh sản phẩm trong chi tiết |
| 1–2 phút | Khách | Chọn 10 món/trang, chuyển thành phố Atlas, lọc nhiệt độ, đổi 20 món/trang | Atlas ẩn khi lưới đủ chỗ, bộ lọc gắn với URL |
| 2–3 phút | User | Xem hồ sơ, giỏ theo cỡ và lịch sử của chính mình | Cùng sản phẩm có thể có nhiều dòng theo cỡ, kiểm quyền ở PHP |
| 3–4 phút | Admin | Lọc đơn, mở chi tiết, kiểm lịch sử | Trừ kho khi đặt và chỉ hoàn một lần khi hủy |
| 4–5 phút | Admin | Mở báo cáo, lọc khoảng thời gian, xem tồn và hai biểu đồ | Đơn hủy không tính vào tổng tương ứng, phân biệt doanh thu và tồn |

Chỉ dùng tài khoản được cấp và dữ liệu giả. Nếu cần giữ nguyên mốc, trình diễn thao tác đọc và dùng bằng chứng kiểm thử cho ca ghi. Đặt thật có thể trừ kho và gửi email. Hủy hoàn kho nhưng vẫn lưu lịch sử.

## Vận hành sau bàn giao

- PASS năm dịch vụ web, API, DB, Mailpit và courier đều healthy. Xác minh HTTPS, Nginx, Certbot timer, quyền khách và admin. Đối chiếu bộ ảnh và checksum lưu trước nhập. Không có container hoặc mạng QA của OPS-055 còn chạy.
- Khi web lỗi, kiểm tra từng dịch vụ và cả tên miền bên cạnh trước khi can thiệp. Không dừng toàn bộ Docker. Nếu cần thu hồi public, làm theo [quy trình public](VPS-public.md) và hồ sơ riêng. Không khôi phục đè dữ liệu mới.
- Thư thật đã bật theo [hồ sơ SMTP](VPS-smtp.md). Tài khoản mẫu .test vẫn dùng Mailpit. Khi người dùng chưa nhận thư, kiểm tra hạn mức và tình trạng gửi. Không đặt thêm đơn để thử lại thư. Xem [kiểm tra kích hoạt](VPS-activation.md).
- Các tài liệu [VPS-03](VPS-03.md), [VPS-04](VPS-04.md) và [VPS-05](VPS-05.md) ghi từng thời điểm triển khai. Phần public và SMTP mới hơn thay phần Basic Auth và cấu hình chỉ nhận nội bộ ban đầu.
- Chưa xác nhận lịch dọn tài khoản trên máy public, chưa có bằng chứng sao lưu ngoài VPS, chưa thử tải hoặc diễn tập mất máy chủ. Không coi đây là chứng nhận vận hành thương mại.
