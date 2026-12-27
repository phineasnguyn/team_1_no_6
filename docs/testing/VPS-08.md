# VPS-08 · Thư mục vận hành

Mở thư mục thewinterprince trong home của chủ máy qua SSH. Dùng `scripts/status` để phân biệt Git trong `source/` với ứng dụng đang chạy từ image. Git chỉ chứa mã công khai. Thư mục `config/` trỏ đến cấu hình Compose, bí mật và SMTP. `storage/media` trỏ đến ảnh hiện có. MySQL, avatar và nhật ký vẫn nằm ở các volume Docker riêng. `backups/before-cd` dành cho quản trị máy.

Không di chuyển hay xóa thư mục triển khai cũ. Các bind mount đang dùng đường dẫn gốc. Không chạy Compose từ source hoặc mở cả thư mục home qua HTTP. Cần phục hồi thì kiểm SHA256SUMS, nhập bản sao vào DB riêng, so sánh trước khi quyết định chuyển. Không chép đè dữ liệu mới.

PASS · Sao lưu SQL nhất quán, avatar, media và cấu hình. Đã đối chiếu media, giải nén SQL vào MySQL tạm không nối mạng, xuất lại và so khớp. Kiểm lại dữ liệu và thời điểm khởi động của năm dịch vụ, TLS và đăng nhập dự án cùng máy. NOT RUN · Không phục hồi đè hoặc chuyển phiên bản thật.
