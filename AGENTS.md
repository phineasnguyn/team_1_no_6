# Mini Shop · Team 1 · No6

## Vào việc
- Giao tiếp bằng tiếng Việt. Phiên tự làm A/B/C, cần hiểu và bảo vệ được từng lựa chọn.
- Đọc [tiến độ](docs/progress.md), [mốc](docs/requirements/checkpoints.md), git status -sb và git log -5. Tôn trọng thay đổi đang có, không reset hay đè việc của người khác.
- Khi được yêu cầu tiếp tục, lấy **một** việc sẵn sàng trong mốc hiện tại. Nếu được giao phạm vi cụ thể, theo yêu cầu đó. Phân biệt bản phát triển và bản nộp. Không tự đưa chức năng mốc sau lên main.
- Xem [nghiệp vụ](docs/requirements/business-rules.md) và [luồng dữ liệu](docs/architecture/overview.md) trước khi sửa. Ưu tiên thông báo mới của giảng viên, assigne_list.md cho phạm vi, No6 cho nghiệp vụ. HTML chỉ gợi ý giao diện.
- Dùng [PLANS.md](PLANS.md) với tính năng nhiều bước, nhiều tệp, migration hoặc công việc trên một giờ. Sửa nhỏ chỉ cần ghi tiêu chí và kiểm tra.

## Thiết kế và triển khai
- Giải thích luồng yêu cầu → Vue → PHP → MySQL và tiêu chí trước khi làm. Tên code tiếng Anh, thông báo tiếng Việt.
- PHP 8.6.0, MySQL 8.4 InnoDB, Node 26.14.0, Vue 3.5.47. Đọc CONTRIBUTING.md và README.md để chạy dự án.
- Giữ starter. Dùng api_init, json_response, PDO và helper sẵn có. Không thay bằng framework. Controller xác thực và kiểm tra đầu vào, model giữ SQL. Không nối dữ liệu người dùng vào SQL.
- Quyền từ session phía server. Không tin user_id, giá, tổng hay vai trò do client gửi. Kiểm tra CSRF cho thao tác ghi, quyền sở hữu theo bản ghi. Không trả hash, token đăng ký hay lỗi nội bộ.
- Dùng Vue Composition API, lớp services và component có sẵn. Không viết cứng dữ liệu thay truy vấn.
- Ghi lịch sử, đổi trạng thái, trừ hoặc hoàn kho phải nguyên tử. Bổ sung ca hồi quy trước khi sửa lỗi nghiệp vụ.
- Giữ bí mật, đề gốc, dữ liệu lớp và hội thoại ngoài repo. Không xóa volume, reset dữ liệu người dùng, vô hiệu test hoặc công khai demo. Chỉ push, nộp bài hay gửi thư ra ngoài khi được giao.

## Quy trình tái sử dụng
- Xem [cách chọn agent](docs/learning/agents.md) và .agents/skills. Dùng implement-feature để sửa tính năng, review-feature để rà chỉ đọc và verify-checkpoint trước bàn giao.
- Đọc [hướng dẫn QA](docs/testing/windows.md) trước bộ full trên Windows. Vite dùng API_TARGET, test dùng API_URL và WEB_URL. Tách các URL này khỏi bản demo.

## Xác minh
- Chạy node scripts/check.mjs quick và các test liên quan. Trước khi giao mốc chạy node scripts/check.mjs full rồi node scripts/verify-checkpoint.mjs với mốc cần kiểm tra.
- Chạy test ghi dữ liệu trên CSDL thử riêng. Không chỉnh seed để né lỗi.
- Khi sửa phân quyền, reset mật khẩu, giao dịch, tồn kho hoặc chuẩn bị bàn giao, giao code_reviewer rà diff chỉ đọc và qa_tester xác minh ca biên khi có sẵn. Ghi rõ phạm vi, tệp được sửa, bằng chứng cần trả về. Agent chính đối chiếu kết quả. Nếu không có vai trò, tự rà và ghi rõ giới hạn.
- Đóng tính năng khi luồng chính, lỗi, quyền và hồi quy có bằng chứng. Phân biệt PASS, FAIL và NOT RUN. Kiểm tra tài liệu không chứng minh chức năng đã chạy.
- Cập nhật tiến độ, ghi quyết định và phần còn thiếu. Bàn giao lệnh, kết quả, thay đổi, cách tự thử và 2 câu hỏi vấn đáp. Dừng tại phạm vi được giao.
