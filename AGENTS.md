# Mini Shop · Team 1 · No6

## Vào việc
- Giao tiếp bằng tiếng Việt. Phiên tự làm A/B/C, cần hiểu và bảo vệ được từng lựa chọn.
- Đọc [tiến độ](docs/progress.md), [mốc](docs/requirements/checkpoints.md), git status -sb và git log -5. Tôn trọng thay đổi đang có, không reset hay đè việc của người khác.
- Khi được yêu cầu tiếp tục, lấy **một** việc sẵn sàng trong mốc hiện tại. Nếu được giao phạm vi cụ thể, theo yêu cầu đó. Phân biệt bản phát triển và bản nộp. Không tự đưa chức năng mốc sau lên main.
- Xem [nghiệp vụ](docs/requirements/business-rules.md) và [luồng dữ liệu](docs/architecture/overview.md) trước khi sửa. Ưu tiên thông báo mới của giảng viên, assigne_list.md cho phạm vi, No6 cho nghiệp vụ. HTML chỉ gợi ý giao diện.
- Chạy `node scripts/task.mjs list`. Trước khi sửa mã, yêu cầu hoặc cấu hình, đọc [PLANS.md](PLANS.md), mở hoặc tiếp tục đúng một việc doing và xác định scope. Tài liệu thường có thể sửa riêng. Khi chỉ được hỏi, không đổi trạng thái.
- Xem [quy trình kiểm tra](docs/learning/quality-gates.md). Không bỏ hook, đổi mốc nộp, tự duyệt hook Codex hay nới scope để né lỗi. Đối chiếu lại yêu cầu khi cần đổi kế hoạch. Không tự bật dịch vụ bên ngoài.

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
- Ghi nhật ký cho mỗi commit mã, giữ mã việc trên tiêu đề commit. Stage đúng mã, dùng `node scripts/task.mjs finish MÃ quick` hoặc `full` khi đủ tiêu chí. Một lần finish full thành công đã bao gồm quick và full. Ghi lý do nếu blocked.
- Cập nhật tiến độ, ghi quyết định và phần còn thiếu. Bàn giao lệnh, kết quả, thay đổi, cách tự thử và 2 câu hỏi vấn đáp. Dừng tại phạm vi được giao.

## Phối hợp với Antigravity

- Khi chủ dự án giao phối hợp, đọc [no6-handoff](.agents/skills/no6-handoff/SKILL.md) và [hướng dẫn CLI](docs/learning/antigravity.md). Codex giữ kế hoạch và Git. Antigravity viết mã chính và sửa theo review. Mỗi lượt một tệp, một người viết.
- Mở đúng gốc worktree, kiểm tra nhánh, HEAD và việc doing. Chạy thử scripts/agy-task.mjs với mô tả đã rà trước khi dùng --send. Không gửi tài liệu gốc, khóa, dữ liệu thật hay log thô. Bản trả về là đề xuất, không tự chạy hay ghi đè. Codex kiểm tra lại task, tệp gốc, diff và các cổng chất lượng trước khi đóng việc.
