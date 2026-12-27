# VPS-05 · Danh mục 100 sản phẩm trên bản demo có xác thực

Xem [VPS-04](VPS-04.md) về quyền truy cập. Dùng bộ dữ liệu minh họa của OPS-043. Chỉ xem trong nhóm đã được cấp quyền. Chưa xác minh quyền công bố từng ảnh bên ngoài nhóm. Không đẩy ảnh, danh sách tên tệp thật, bản sao cơ sở dữ liệu hoặc tài khoản vào Git.

## Gói nhập

- Đọc 5 trang × 20 sản phẩm từ bản local đã duyệt. Chỉ giữ categories gồm id và name, items gồm id, name, category_id, avatar, description, price, quantity, temp_min, temp_max và sizes (size_code, quantity). Danh sách mới nhất trước. Không chuyển bảng tài khoản, đơn, email, phiên hoặc log từ local.
- Đối chiếu 16 ảnh số có sẵn, 84 ảnh sản phẩm bổ sung và 3 ảnh ngang. Duyệt vị trí 5 ảnh cá nhân ở các trang 2, 4, 6, 7, 9 với thứ tự mặc định 10 món/trang, không gắn vào banner. Khi lọc hoặc đổi thứ tự, vị trí có thể thay đổi.
- Đặt đúng tệp đã kiểm vào thư mục ngoài Git. Trên web chỉ mount đọc tại `/srv/catalog/api/web/avatar` và `/srv/catalog/api/web/collection` thông qua thư mục gốc `/srv/catalog`. Không đặt tệp khác vào đó. Tên riêng khớp 32 ký tự hex và đuôi jpg hoặc png. Nếu không có tệp, Nginx chuyển yêu cầu đến API để tiếp tục hỗ trợ ảnh upload.
- Ảnh riêng ở bản dựng demo chỉ dùng sau lớp xác thực chung. PHP không xóa tệp ở mount riêng khi quản trị viên thay sản phẩm. Khi cần thu hồi, phải gỡ tệp khỏi bộ mount, bỏ tham chiếu và kiểm tra URL cũ với quyền khách mời. Luôn để ngoài Git.

## Dựng web

Mặc định, bản production không nhận cấu hình local. Chỉ truyền đúng origin HTTPS và danh sách đã duyệt khi dựng bản riêng. Mỗi mục trong tệp campaign là `avatar:landscape:focusY`, phân cách bằng dấu phẩy. Đây là tên tệp người xem được phép đọc trong JS, tuyệt đối không đưa mật khẩu vào danh sách. SHA-256 giúp thay đổi khóa cache khi thay danh sách.

```bash
docker build -f deploy/demo/web.Dockerfile \
  --build-arg VITE_DEMO_ORIGIN="$origin" \
  --build-arg CAMPAIGN_SHA256="$(sha256sum "$approved" | cut -d' ' -f1)" \
  --secret id=campaign,src="$approved" -t "$new_image" .
```

## Quy trình nhập

1. Chốt nguồn, hash và mục tiêu. Kiểm tra Git, ID các service, cổng, dung lượng, trạng thái cũ và Basic Auth. Sao lưu DB, cấu hình và ảnh đã upload, thử phục hồi vào MySQL biệt lập. Giữ nguyên SQL khởi tạo của tag, không chạy lại seed trên DB hiện hữu.
2. Trong container PHP CLI dùng một lần, chỉ nối mạng DB thử và truyền đúng bốn biến DB_HOST, DB_NAME, DB_USER, DB_PASSWORD. Mount script chỉ đọc, chạy `php /tmp/import.php --check < catalog.json` trên **bản sao**. Kiểm tra cả `--apply` và hoàn tác trên bản sao. Dù rollback, bộ đếm AUTO_INCREMENT có thể đã tăng. Không dùng --check trên DB đang phục vụ.
3. Kiểm tra DB không đổi so với bản sao. Chỉ dùng importer với đúng seed T5.4, giỏ trống và ba dòng đơn mở đã đối chiếu. Nếu phát sinh dữ liệu hoặc thay đổi trạng thái, dừng và lập phương án riêng. Không xóa giỏ để vượt kiểm tra.
4. Thử image mới với mạng backend riêng. Chuyển web trước dữ liệu để ảnh đã có sẵn. Khi đúng đích và đủ điều kiện, chạy `--apply` một lần. Importer thêm 84 sản phẩm, hiện 4 nhóm cũ và tạo thêm 1 nhóm. Bổ sung cỡ và nhiệt độ thiếu, không đặt lại tồn cũ. Hai dòng của đơn mẫu đuôi 9029 và 9030 được gắn M theo OPS-043 để khi hủy hoàn đúng 1 và 2 chiếc. Dòng 9032 vẫn dùng kho chung. Không sửa đơn đã kết thúc.
5. Kiểm tra tài khoản, đơn, lịch sử, sản phẩm ẩn, cỡ và tồn, tệp thực tế, bộ lọc và hành vi desktop/mobile. Nếu chưa commit DB và có lỗi, trả cấu hình web cũ. Nếu đã commit, khóa thao tác ghi, giữ bản mới, đối chiếu dữ liệu phát sinh trước khi phục hồi trên DB tách biệt. Không đè đơn mới hoặc đổi ngược cỡ hàng loạt. Không gỡ mạng dùng chung.

## Tự thử

Mở trang gốc trong cửa sổ riêng tư để xem banner. Thử chiều rộng 739 và 740 px, bấm từng banner để xem ảnh dọc đúng sản phẩm. Chọn 10 món/trang trên desktop, lật bưu thiếp, chuyển thành phố, đổi ngày đêm và thử 18°C. Chọn 20 món/trang để kiểm Atlas tự ẩn. Chuyển về 10 và bỏ các bộ lọc khi muốn xem lại vị trí ảnh ban đầu.
