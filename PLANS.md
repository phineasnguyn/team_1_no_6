# Kế hoạch thực thi

Mỗi thay đổi nhiều bước dùng một tệp docs/plans/active/<mã>.md. Đọc cả kế hoạch đang mở trước khi sửa. Các mã lấy từ docs/requirements/checkpoints.md. Một người mở repo mới phải hiểu mục tiêu, dữ liệu đầu vào và tái hiện kết quả được.

## Mẫu
- Mã, mốc, hành vi quan sát được, căn cứ đề, điều không thuộc mốc.
- Hiện trạng, nhánh, tệp, quyền, dữ liệu, phụ thuộc và rủi ro.
- Các bước dọc từ dữ liệu qua API tới giao diện. Mỗi bước có cách kiểm tra và kết quả mong đợi.
- Tiến độ có ngày, việc còn lại và điểm tiếp tục. Cập nhật khi dừng, kể cả dở dang.
- Phát hiện, quyết định và lý do. Khi thay đổi dữ liệu ghi cách sao lưu, nâng cấp và khôi phục.
- Kết quả kiểm thử thực tế, giới hạn và câu hỏi ôn tập.

Đối chiếu với git diff, không thay tiêu chí để làm test xanh. Khi các tiêu chí đạt, chuyển tệp sang docs/plans/completed và cập nhật docs/progress.md. Một lỗi chỉ chặn phần phụ thuộc nó.
