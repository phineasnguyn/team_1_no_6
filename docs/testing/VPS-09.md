# VPS-09 · CI và triển khai có chủ đích

Winter CI chạy trên push và PR, dùng DB riêng. Đợi lần push lên main thành công. Trong Actions → Winter VPS → Run workflow, chọn main và giữ `check` khi kiểm tra. Xác nhận đúng SHA. Muốn chuyển phiên bản, mở **lần chạy mới** với `deploy` lúc ít người truy cập. Không dùng Re-run, không chạy trên nhánh thử. Nếu main thay đổi, bắt đầu lại.

- Runner không checkout, chỉ dùng quyền đọc Actions và nội dung. Environment winter-vps chỉ mở cho branch main. Ba secret WINTER_HOST, WINTER_HOST_KEY và WINTER_KEY dùng để xác thực SSH, kiểm khóa máy chủ và nhận dạng khóa riêng của workflow.
- Trên máy chủ, entry nhận đúng một run ID qua SSH forced command với restrict. Tài khoản riêng không có quyền Docker, chỉ sudo controller đã cài bởi quản trị với 0 đối số. Controller xác minh lại run, SHA, CI qua GitHub API công khai, khóa đồng thời, chỉ nhận một lần. Cần repo public và GitHub API hoạt động.
- Git được tải ở quyền thấp. Policy ngoài repo ghim image, dependency, DB, mail, batch, workflow và cấu hình. Thay đổi các phần này phải rà và cập nhật policy riêng trên máy. Không tự chạy script cài đặt từ nhánh. Thư mục source để đọc mã, bản phát hành dùng bản sao đúng SHA.
- Check dựng Vue trong giới hạn CPU và RAM, kiểm tệp, chạy thử Nginx riêng, lint PHP, so cấu hình Compose và thử HTTPS của bản đang chạy. CI kiểm tra nghiệp vụ trên môi trường riêng. Check không chạy PHP mới với DB thật.
- Deploy kiểm tra lại, dừng nếu có phiên đăng nhập trong 30 phút gần đây, lưu SQL, avatar và cấu hình hiện hành. Chỉ thay web và API bằng mount chỉ đọc. Giữ nguyên DB, media, SMTP, ingress, volume và các dự án khác. Có thể gián đoạn ngắn, cần đăng nhập lại. Không có khóa ghi toàn site, nên chọn lúc vắng và tránh thao tác ghi trong khi chuyển.
- Sau khi chuyển, kiểm tra HTML, JS, CSS, API phiên, danh sách và quyền khách. Nếu lỗi, thử tự trả lại bản trước. Không phục hồi đè DB. Nếu cần, quản trị máy kiểm tra status và chạy scripts/rollback sau khi kiểm tra phiên và dữ liệu. Nếu cả hai bản lỗi, dừng phát hành, kiểm tra Compose, log riêng và bản sao VPS-08.

## Kiểm tra

Chạy `python -B -m unittest discover -s deploy/vps`. Bao gồm từ chối sai SHA, nhánh, mode, CI, lần chạy lại, tệp thiếu, giới hạn mount và quay lui khi chuyển thất bại. Thử check trên main sau merge. Bàn giao trạng thái chạy thực tế riêng. Không đưa policy, thông tin truy cập, dữ liệu và ảnh riêng lên Git.
