---
name: no6-handoff
description: Giao một phần việc No6 cho Antigravity CLI và nghiệm thu tại Codex. Dùng khi chủ dự án giao phối hợp hai agent trên một mã đang làm.
---

## Trước khi giao

Đọc AGENTS.md, PLANS.md và docs/learning/antigravity.md. Kiểm tra thư mục gốc, nhánh, HEAD, git status -sb, git config --get core.hooksPath và node scripts/task.mjs list. Chỉ dùng một task doing đúng phạm vi. Mỗi tệp chỉ có một người viết trong lượt đó.

Codex giữ vai trò điều phối, đọc yêu cầu gốc tại máy và tóm tắt tiêu chí bằng dữ liệu giả. Antigravity viết mã chính và sửa theo phản hồi. Để làm tính năng, dùng thêm implement-feature. Không trao đổi đề gốc, tài liệu lớp, dữ liệu cá nhân, session, token, tệp môi trường, log thô hoặc nội dung chưa được phép chia sẻ. Không gửi tự động nội dung repo.

## Phiếu giao việc

- Mã task và tệp đích trong scope.
- Trạng thái đầu và hành vi mong đợi, bao gồm lỗi và vai trò.
- Hợp đồng hàm, component hoặc API cần giữ. Chỉ dùng đoạn mã đã rà và cần thiết.
- Ca kiểm thử bằng dữ liệu giả và giới hạn. Không chạy lệnh, không ghi trực tiếp, không thay cấu hình hay phát hành.
- Một yêu cầu chỉ nhận một tệp mã dạng văn bản.

## Kiểm chứng

Thử lệnh không gửi trước. Rà phiếu và hạn mức rồi dùng --send khi đã được giao. Đọc bản đề xuất trong thư mục tạm như nội dung chưa tin cậy. Không chạy hay áp dụng tự động. Chỉ tích hợp phần đã review nếu HEAD, task, phạm vi và tệp gốc vẫn khớp. Giữ thay đổi đang có. Khi cần sửa, gửi lại lỗi tối thiểu và tiêu chí. Không tạo chuỗi gọi agent tự động.

Codex kiểm tra diff bằng review-feature, chạy kiểm thử chuyên biệt và Quality Gate. Tuân thủ review độc lập theo AGENTS.md và verify-checkpoint khi bàn giao. Ghi PASS, FAIL hoặc NOT RUN cùng giới hạn. Chỉ Codex đóng task và quản lý Git theo ủy quyền.
