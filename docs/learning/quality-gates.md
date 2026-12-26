# Từ yêu cầu đến bằng chứng kiểm thử

Mục tiêu của Team 1 là mở một phiên làm việc mới và trả lời được ba câu hỏi. Việc nào đang làm? Tệp nào được phép sửa? Bằng chứng nào khớp với mã định giao?

## Những thực hành được chọn

| Nguồn | Bài học | Cách áp dụng ở Team 1 |
| --- | --- | --- |
| [Git hooks](https://git-scm.com/docs/githooks) và [lint-staged](https://github.com/lint-staged/lint-staged) | Phản hồi sớm và kiểm đúng phần đã chọn cho commit. | Đọc blob trong index, chuyển qua stdin cho linter. Không tự sửa hoặc stage phần còn lại của tệp. |
| [Google Engineering Practices](https://google.github.io/eng-practices/review/developer/small-cls.html) và [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) | Giữ thay đổi nhỏ, có một mục đích dễ review. | Một mã việc cho mỗi commit mã. Một việc có thể có nhiều commit. Dùng hậu tố số cho lần sửa tiếp theo. |
| [Martin Fowler về CI](https://martinfowler.com/articles/continuousIntegration.html) và [SonarSource về quality gates](https://docs.sonarsource.com/sonarqube-server/quality-standards-administration/managing-quality-gates/introduction-to-quality-gates) | Tự động hóa build và xác định rõ điều kiện đạt. Giữ phản hồi hằng ngày nhanh. | Chia kiểm tra thành từng lớp. Dùng ESLint, Prettier, PHPCS và test sẵn có. Không cần máy chủ Sonar hay đặt ngưỡng coverage chưa có căn cứ. |
| [GitHub Projects](https://docs.github.com/en/issues/planning-and-tracking-with-projects/learning-about-projects/about-projects) và [Anthropic về agent chạy nhiều phiên](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents) | Hiển thị trạng thái, tập trung vào một việc, bàn giao bằng nhật ký và test. | Bảng việc nằm trong Git để học và làm ngoại tuyến. Chưa tạo Project hay Issue công khai. |
| [OpenAI về thiết kế môi trường cho agent](https://openai.com/index/harness-engineering/) và [kế hoạch thực thi](https://developers.openai.com/cookbook/articles/codex_exec_plans) | Chỉ dẫn ngắn, tài liệu có thể tiếp quản, các quy tắc kiểm được thì viết thành chương trình. | AGENTS.md trỏ đến PLANS.md. Cùng một bộ đọc kế hoạch được dùng bởi CLI, Git, Codex và CI. |

Các lựa chọn như mã OPS, một việc doing trên mỗi nhánh và danh sách đường dẫn phải chạy full là quy ước riêng của dự án. Không cần cài thêm Husky, lint-staged hoặc cơ sở dữ liệu quản lý việc.

## Luồng làm việc

1. Mở đúng nhánh, xem `git status -sb`, `git log -5 --oneline`, `node scripts/task.mjs list` và [tiến độ](../progress.md). Phân biệt mốc nộp trong [submission.txt](../requirements/submission.txt) với mốc mã hiện tại.
2. Dùng [PLANS.md](../../PLANS.md) để tạo việc, ghi tiêu chí, chọn phạm vi và bắt đầu. Nếu đang bị chặn, ghi rõ lý do. Bảng việc theo dõi các thay đổi kể từ khi áp dụng quy trình. [Checklist đề bài](../requirements/checkpoints.md) vẫn là nơi đối chiếu 34 BB và 3 NC.
3. Tự giải thích luồng dữ liệu, triển khai một thay đổi nhỏ, thử và cập nhật nhật ký. Agent review được giao quyền đọc, QA ghi kết quả từ dữ liệu giả. Người làm chính đối chiếu kết quả.
4. Dùng `git diff --cached` để kiểm tra phần sẽ lưu. Với commit trung gian, stage cả kế hoạch doing có dòng nhật ký mới. Với commit đóng việc, chạy `finish` trước, rồi stage thêm kế hoạch đã chuyển và nhật ký tiến độ.
5. Xem lại diff và commit. Chỉ push hoặc thay mốc nộp khi được giao. Trước khi nộp phải rà bài và thông báo Classroom bằng tay.

## Cài và kiểm tra

Tại gốc bản clone đã có bộ công cụ, đọc [.githooks](../../.githooks/) và [mã kiểm tra](../../scripts/workflow/gates.mjs). Dùng Git, Node 26.14.0 và cài gói frontend theo [README](../../README.md). PHP có thể chạy trực tiếp hoặc trong dịch vụ api của Docker.

```sh
node scripts/gate.mjs install
git config --local --get core.hooksPath
node scripts/task.mjs list
node --test tests/workflow/gates.test.mjs
```

Trình cài đặt chỉ cấu hình core.hooksPath cho bản clone hiện tại. Nếu có hook riêng, trình cài dừng để tránh ghi đè. Chạy lại sau khi đổi trình điều phối. Nếu cần di chuyển repo, gỡ cấu hình trước rồi cài lại tại vị trí mới. Khi cần gỡ cấu hình do dự án cài, dùng `node scripts/gate.mjs uninstall`. Các nhánh cũ không có bộ công cụ chỉ chạy kiểm tra khoảng trắng và kiểm tra cơ bản 03-orders.sql trước khi đưa lên main. Không coi đó là xác minh đầy đủ.

| Thời điểm | Dữ liệu kiểm tra | Khi không đạt |
| --- | --- | --- |
| pre-commit | Index, khoảng trắng, tên tệp riêng, kế hoạch, scope, cú pháp PHP/JS/JSON, ESLint và Prettier cho phần frontend tương ứng | Xem `git diff --cached`, sửa lỗi rồi stage đúng phần cần thiết. Bộ lọc theo tên tệp không phát hiện mọi bí mật trong nội dung. |
| commit-msg | Conventional Commits và mã khớp kế hoạch khi có mã nguồn hoặc đóng việc | Ví dụ `fix(cart): kiểm tra số lượng [T4-C16-2]`. Commit chỉ sửa tài liệu thông thường vẫn theo Conventional Commits. |
| finish | Checklist, nhật ký, kết quả, phạm vi, mã đã stage, review và bộ kiểm tra | Nếu FAIL, kiểm tra nguyên nhân và thử lại. Nếu full đã ghi dữ liệu, tạo môi trường thử mới. |
| pre-push | Commit đích trùng HEAD, phạm vi commit sắp đẩy, nhánh đích, cây làm việc sạch, quick | Chuyển đúng nhánh, xử lý phần dang dở và chạy lại quick. Với main phải hết doing và đúng mốc. |
| GitHub Actions | Từng commit mới so với gốc push hoặc PR, tiếp theo là full trên Linux | Xem bước lỗi của job verify. Xử lý nguyên nhân rồi chạy lại. |

Quick kiểm tra kế hoạch, cấu trúc T4, PSR-12, ESLint, Prettier, Vitest và Vite build. Full thêm kiểm thử quy trình, API và Chromium trên Docker Compose cách ly. Chỉ chạy full theo [hướng dẫn DB thử](../../README.md). Bằng chứng gồm thời gian UTC, tên bộ kiểm tra và SHA-256 ràng buộc mã việc, scope và các đối tượng Git của phần mã. Nội dung docs thông thường, README và CONTRIBUTING nằm ngoài dấu vân tay. Yêu cầu trong docs/requirements, AGENTS.md, PLANS.md, skill, CI và mã kiểm tra đều được tính. Dấu vân tay phát hiện thay đổi sau kiểm thử, không chứng thực danh tính người chạy.

## Hook riêng của Codex

Mở đúng thư mục team_1_no_6 trong Codex. Xem [định nghĩa](../../.codex/hooks.json) và [chương trình nhận sự kiện](../../scripts/codex-hook.mjs). Theo [tài liệu OpenAI](https://learn.chatgpt.com/docs/hooks), dự án phải được tin cậy và người dùng cần duyệt các hook trong Settings → Hooks hoặc `/hooks`. Kiểm tra lại sau khi định nghĩa thay đổi. Không tự phê duyệt thay người dùng.

| Sự kiện | Tác dụng |
| --- | --- |
| SessionStart | Đưa mã đang làm, đường dẫn kế hoạch và nơi tra cứu tiến độ vào ngữ cảnh. |
| UserPromptSubmit | Lưu dấu băm tên tệp và nội dung những thay đổi có sẵn trong thư mục Git riêng của phiên. Script không lưu câu hỏi, câu trả lời hay nội dung patch. |
| PreToolUse | Đối với apply_patch, kiểm tra đường dẫn thêm, sửa, xóa, chuyển. Từ chối phần mã ngoài scope, thiếu việc doing, đường dẫn riêng hoặc xóa kế hoạch. |
| Stop | So phần mã còn thay đổi với đầu lượt và kiểm tra cập nhật kế hoạch. Nhắc tiếp tục tối đa một lần khi chưa khớp. |

Hook Codex hỗ trợ lúc làm việc. Lệnh shell và công cụ khác có thể sửa tệp ngoài apply_patch. Stop chỉ quan sát các thay đổi còn trên cây làm việc khi kết thúc. Git kiểm tra độc lập khi commit. Các thay đổi có thể vô hiệu hóa quy tắc hoặc mở rộng scope vẫn phải được người review đối chiếu với yêu cầu gốc.

## Kiểm tra phạm vi nộp mà không gửi dữ liệu

Trên release/t5 đã đóng việc và có cây sạch, chạy các lệnh sau.

```sh
node scripts/gate.mjs range 0000000000000000000000000000000000000000 HEAD release/t5
node scripts/gate.mjs range release/t4 HEAD main
node scripts/gate.mjs range main HEAD main
```

- Lệnh đầu mô phỏng nhánh mới. Gate kiểm từng commit sau mốc cũ ff0b094, db99b37 và 4afe3fc trên các dòng tương ứng. 1c79e93 và 1108af3 phải là tổ tiên của ứng viên, không được miễn kiểm bằng chứng.
- Lệnh hai mô phỏng đích đã có đúng T4. Lệnh ba dùng main thực tại máy, phải bị chặn khi main còn T2.2. Sau khi T4 được duyệt và ghép, đồng bộ main mới vào ứng viên theo phân công trước khi chạy lại. Bảo toàn hai cha để giữ lịch sử kiểm chứng.
- T5 dùng cho release/t5, tag phiên bản T5 và main đủ điều kiện. Sau checkpoint-t5.1, nhánh công việc dùng tiền tố chore/, design/, feat/, fix/ hoặc test/ theo sau bởi t5- và các từ thường hoặc số nối bằng dấu gạch ngang. Nhận thêm đúng tên cũ design/nordic-atelier. Các đích này phải chứa commit phát hành 49545ff và đủ tổ tiên ứng viên, khai báo T5, không còn việc doing. Tên nhánh không miễn kiểm tra lịch sử. Giữ điều kiện T2, T4, main và tag. Công bố riêng trạng thái thử thư thật.
- Để thử, dùng `node scripts/gate.mjs range main HEAD chore/t5-quality-gate`. Với lần đẩy đầu tiên, thay main bằng 40 số 0, giữ HEAD và dùng tên đích thật. Kiểm tra thêm `node scripts/gate.mjs range main HEAD main` trên bản hợp nhất dự kiến. Không dùng mô phỏng thay cho lần CI trên GitHub.
- Khi ghép PR, giữ commit gốc. Bằng chứng được tính từ cây tệp ngay tại mỗi commit, kể cả mã công cụ. Đặt lại cùng bản sửa lên nền khác có thể làm bằng chứng mất hiệu lực. Chỉ hợp nhất khi đã đối chiếu phần giải quyết xung đột.
- Gate kiểm các đường dẫn đã biết. Reviewer vẫn cần rà thay đổi trong tệp dùng chung, quyền truy cập và các ca hồi quy. [Hồ sơ T4](../testing/release-t4.md) và [hồ sơ T5](../testing/release-t5.md).

Git hook cục bộ có thể bị bỏ qua. Để bảo vệ nhánh trên máy chủ, sau khi được phép đưa workflow lên, cần xác nhận một lần chạy thật và cấu hình [required status checks của GitHub](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) cho job verify. Khi có người review độc lập, ưu tiên rà thay đổi workflow, quy tắc, lệnh test và mốc nộp trong PR. Không tự bật quy tắc yêu cầu người duyệt khác khi lớp chỉ có một người thực hiện.

Xem [bằng chứng kiểm tra tại máy](../plans/completed/OPS-010.md).
