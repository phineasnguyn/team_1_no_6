# Tiếp quản Team 1 · No6

Cập nhật 21/12/2026. Phiên phụ trách A/B/C. Thư mục làm việc chính là team_1_no_6. Đọc AGENTS.md và [mốc](requirements/checkpoints.md) trước khi sửa.

| Mốc | Nhánh và bằng chứng | Trạng thái |
| --- | --- | --- |
| T2 | 359a7e4, [checkpoint-t2.2](https://github.com/phineasnguyn/team_1_no_6/tree/checkpoint-t2.2). [CI Linux](https://github.com/phineasnguyn/team_1_no_6/actions/runs/49252309300), [biên bản](testing/OPS-007.md) | Đã phát hành lên GitHub, chưa nộp Classroom |
| T4 | main, [checkpoint-t4.1](https://github.com/phineasnguyn/team_1_no_6/tree/checkpoint-t4.1) tại 33ecba0, [PR #1](https://github.com/phineasnguyn/team_1_no_6/pull/1) | Đã merge, [CI main đạt](https://github.com/phineasnguyn/team_1_no_6/actions/runs/50747413294). |
| T5 | release/t5 đồng bộ T4.1. [Ma trận OPS-021](testing/OPS-021.md) | Đã kiểm lại sau sửa 01e và 18d. Đối chiếu Actions trên SHA mới của [PR #2](https://github.com/phineasnguyn/team_1_no_6/pull/2). Chờ duyệt riêng trước khi merge. |

Xem [quyết định ghép nhánh](architecture/t5-integration.md) và [hồ sơ bàn giao](testing/t5-handover.md). [Ma trận gốc](testing/no6-matrix.md) và [OPS-018](testing/OPS-018.md) giữ lịch sử kiểm thử. Nếu main hoặc release/t5 tiến thêm, đối chiếu lại SHA, diff và CI trước khi phát hành. Không tự phát hành, bật cron hoặc gửi email thật.

Đã có mã cho 18 màn hình, phạm vi 34 BB và 3 NC. Không suy ra điểm chấm từ khối lượng. Đã kiểm chứng thư thật, xử lý đồng thời bằng hai trình duyệt và cron tự chạy trong Docker QA trên T5. Kiểm tra thêm quy định nộp trên Classroom khi đến hạn. Không đưa T4/T5 lên main để thử CI.

## Bảng việc

- 21/12/2026 · [OPS-021](testing/OPS-021.md) · Sau [hồi quy chung](testing/OPS-019.md) và [favicon](testing/OPS-020.md), full đạt 139/139 Chromium. Trước đẩy có 65 nhóm đạt, EM2 dùng bằng chứng riêng, QA3 chờ GitHub.

- 21/12/2026 · [T5-C18-2](testing/T5-C18-2.md) · Lý do hủy trống bị chặn trên No09 và No18. Đạt 4/4 ca trên mỗi trình duyệt, full đạt 138/138 Chromium và các bộ API.

- 21/12/2026 · [T4-C15-3](testing/T4-C15-3.md) · Đồng bộ phiên khi đổi tài khoản ở tab khác, giữ đúng bộ lọc và chặn ghi khi chưa xác minh. Đạt 10 ca trên cả Chromium và Firefox, full đạt 134/134 Chromium. Tiếp theo là 18d trên No09 và No18.

- 21/12/2026 · [OPS-018](testing/OPS-018.md) · Trên ef42d40, full đạt nhưng hai phép thử bổ sung phát hiện cửa hàng giữ tên cũ khi đổi người mua giữa hai tab và API nhận lý do hủy chỉ chứa khoảng trắng Unicode. Ma trận 63 PASS, 2 FAIL, 1 bằng chứng Gmail có trước và 1 chưa chạy CI.

- 21/12/2026 · [NC-A00-2 trên T5](testing/NC-A00-2.md) · Cron tự gọi PHP dưới quyền www-data hai lần cách nhau 60 giây. Xóa 1 rồi 0 tài khoản, đúng ảnh, không chạy lần ba sau khi dừng. Full đạt trên DB sạch khác. Chưa cài lịch trên host hoặc VPS.

- 21/12/2026 · [T4-C09-3 trên T5](testing/T4-C09-3.md) · Chromium và Firefox cùng chờ khóa một đơn, hai admin riêng. Đạt cả hai kết quả cuối, gửi lại đều trả 409. Đã kiểm lịch sử, kho, doanh thu và Mailpit. Full đạt trên DB sạch khác.

- 21/12/2026 · [T4-A12-1 trên release/t5](testing/T4-A12-1-smtp.md) · Đạt full, 9 thư Mailpit cho một người mua giả, xử lý SMTP lỗi và kết nối TLS tới máy chủ gửi thật. Đã nhận 9/9 thư thật và xác minh lại Mailpit sau khi tắt SMTP ngoài.

Ngày 14/12/2026 đã [đối chiếu No6](testing/no6-audit.md) trên main ff0b094 và development/t5 c66fd97. [Kế hoạch hoàn thiện](plans/no6-completion.md) ưu tiên T2-A01-1 → T2-A01-2 → T2-B03-1 → T2-C15-1 trước OPS-002. Đã đóng [T2-A01-1](plans/completed/T2-A01-1.md) trên nhánh sửa riêng fix/t2-a01-1 tại ac4ab75 và đồng bộ vào development/t5. Xem [biên bản hai phiên bản](testing/T2-A01-1.md). Đã đóng [T2-A01-2](plans/completed/T2-A01-2.md) về lỗi tại từng ô đăng nhập trên fix/t2-a01-2 tại d19e978 và đồng bộ vào development/t5. Xem [kết quả kiểm thử và hướng dẫn tự thử](testing/T2-A01-2.md). main vẫn là bản nộp cũ.

Đã đóng [T2-B03-1](plans/completed/T2-B03-1.md) trên fix/t2-b03-1 tại f574fad và đồng bộ vào development/t5. Xem [đối chiếu dữ liệu danh mục](testing/T2-B03-1.md).

Đã đóng [T2-C15-1](plans/completed/T2-C15-1.md) trên fix/t2-c15-1 tại 92ccdbb. Cả hai bản đã kiểm tra tìm kiếm và phân trang. Xem [đối chiếu danh sách sản phẩm](testing/T2-C15-1.md). Đã đóng bốn việc sửa T2 sau audit. Đã chạy tổng duyệt kỹ thuật, chưa ghép main.

Chạy `node scripts/task.mjs list` và xem [quy trình](learning/quality-gates.md). [OPS-002](plans/completed/OPS-002.md) đã hoàn thành. [Ba phần tự trình bày](learning/OPS-002.md) đều đạt. [T4-A12-1](plans/completed/T4-A12-1.md) đạt trên release/t5 tại 9764a24. Các mốc cũ giữ bằng chứng riêng.

## Đã phát hành T2.2

14/12/2026 · [Ứng viên OPS-006](testing/OPS-006.md) đã được duyệt. [OPS-007](testing/OPS-007.md) xác minh main, release/t2.2 và tag checkpoint-t2.2 cùng trỏ đến 359a7e4. Winter CI trên main đạt. Giữ nguyên checkpoint-t2.1 để đối chiếu.

## Việc sẵn sàng tiếp theo
Các việc còn mở trong OPS-002 đã được xử lý trên nhánh ứng viên. [Biên bản ngày 14/12](testing/OPS-002.md) xác nhận dòng Git nhóm 1 và đối chiếu main, tag checkpoint-t2.1 tại ff0b094 với bản thử fix/t2-c15-1 tại 92ccdbb. Chưa xác nhận hạn T2 cụ thể.

1. Khi có SMTP và địa chỉ nhận thử được cho phép, kiểm tra thư thực theo [hướng dẫn demo](demo.md). Ghi bằng chứng đã che địa chỉ và token. Nếu không có, giữ Mailpit và ghi rõ giới hạn.
2. Docker Engine đã chạy lại. Khi cần kiểm thử ghi dữ liệu, dùng stack riêng mới tạo. Không xóa volume và không sửa DB đang dùng để chạy test.
3. Đọc [báo cáo](report.md), diễn tập ca đặt và hủy, ôn [vấn đáp](learning/viva-questions.md). Kiểm tra lại hạn và tài liệu nộp với lớp trước khi công bố. Cron và demo ngoài mạng chưa bật.

Phiên mới có thể chạy `git status -sb`, `git log -5 --oneline`, `node scripts/verify-checkpoint.mjs T5` và `./scripts/local.ps1 quick` trên máy đã cài bộ portable. Xem [quy trình agent](learning/agents.md).

## Việc đã xác minh
- 14/12/2026 · [OPS-001](plans/completed/OPS-001.md) · PASS full
- 14/12/2026 · [T2-A01-1](plans/completed/T2-A01-1.md) · PASS full
- 14/12/2026 · [T2-A01-2](plans/completed/T2-A01-2.md) · PASS full
- 14/12/2026 · [T2-B03-1](plans/completed/T2-B03-1.md) · PASS full
- 14/12/2026 · [T2-C15-1](plans/completed/T2-C15-1.md) · PASS full
- 14/12/2026 · [OPS-002](plans/completed/OPS-002.md) · PASS quick
- 14/12/2026 · [T2-C15-2](plans/completed/T2-C15-2.md) · PASS full
- 14/12/2026 · [T2-C15-3](plans/completed/T2-C15-3.md) · PASS quick
- 14/12/2026 · [T2-A01-3](plans/completed/T2-A01-3.md) · PASS full
- 14/12/2026 · [T2-A01-4](plans/completed/T2-A01-4.md) · PASS full
- 14/12/2026 · [T2-C15-4](plans/completed/T2-C15-4.md) · PASS quick
- 14/12/2026 · [OPS-006](plans/completed/OPS-006.md) · PASS quick
- 14/12/2026 · [OPS-007](plans/completed/OPS-007.md) · PASS quick
- 18/12/2026 · [T4-C09-1](plans/completed/T4-C09-1.md) · PASS full
- 18/12/2026 · [T4-A12-2](plans/completed/T4-A12-2.md) · PASS full
- 18/12/2026 · [T4-A13-1](plans/completed/T4-A13-1.md) · PASS full
- 19/12/2026 · [T4-B05-1](plans/completed/T4-B05-1.md) · PASS full
- 19/12/2026 · [T4-B08-1](plans/completed/T4-B08-1.md) · PASS full
- 19/12/2026 · [T5-C18-1](plans/completed/T5-C18-1.md) · PASS full
- 19/12/2026 · [T4-A01-1](plans/completed/T4-A01-1.md) · PASS full
- 19/12/2026 · [T4-C15-1](plans/completed/T4-C15-1.md) · PASS full
- 19/12/2026 · [T4-B06-1](plans/completed/T4-B06-1.md) · PASS full
- 19/12/2026 · [T4-A12-3](plans/completed/T4-A12-3.md) · PASS full
- 19/12/2026 · [T4-A11-1](plans/completed/T4-A11-1.md) · PASS full
- 19/12/2026 · [T4-C17-1](plans/completed/T4-C17-1.md) · PASS full
- 19/12/2026 · [T4-C17-2](plans/completed/T4-C17-2.md) · PASS full
- 19/12/2026 · [Mailpit T5](testing/mailpit-t5.md) · PASS nội bộ cho No09, 11–13, 17, 18. T4-A12-1 vẫn chờ hộp thư ngoài.
- 19/12/2026 · [OPS-008](plans/completed/OPS-008.md) · PASS full
- 19/12/2026 · [T4-C16-1](plans/completed/T4-C16-1.md) · PASS full
- 19/12/2026 · [T5-A14-1](plans/completed/T5-A14-1.md) · PASS full
- 19/12/2026 · [T5-A10-1](plans/completed/T5-A10-1.md) · PASS full
- 20/12/2026 · [OPS-009](plans/completed/OPS-009.md) · PASS full
- 20/12/2026 · [NC-A00-1](plans/completed/NC-A00-1.md) · PASS full
- 20/12/2026 · [OPS-014](plans/completed/OPS-014.md) · PASS full
- 20/12/2026 · [OPS-016](plans/completed/OPS-016.md) · PASS full
- 21/12/2026 · [OPS-017](plans/completed/OPS-017.md) · PASS full
- 21/12/2026 · [T4-A12-1](plans/completed/T4-A12-1.md) · PASS quick
- 21/12/2026 · [T4-C09-3](plans/completed/T4-C09-3.md) · PASS full
- 21/12/2026 · [NC-A00-2](plans/completed/NC-A00-2.md) · PASS full
- 21/12/2026 · [OPS-018](plans/completed/OPS-018.md) · PASS full
- 21/12/2026 · [T4-C15-3](plans/completed/T4-C15-3.md) · PASS full
- 21/12/2026 · [T5-C18-2](plans/completed/T5-C18-2.md) · PASS full
- 21/12/2026 · [OPS-019](plans/completed/OPS-019.md) · PASS quick
- 21/12/2026 · [OPS-020](plans/completed/OPS-020.md) · PASS quick
- 21/12/2026 · [OPS-021](plans/completed/OPS-021.md) · PASS quick
- 26/12/2026 · [OPS-035](plans/completed/OPS-035.md) · PASS quick
- 26/12/2026 · [OPS-022](plans/completed/OPS-022.md) · PASS quick
- 26/12/2026 · [OPS-023](plans/completed/OPS-023.md) · PASS quick
- 26/12/2026 · [OPS-024](plans/completed/OPS-024.md) · PASS quick
- 26/12/2026 · [OPS-025](plans/completed/OPS-025.md) · PASS quick
- 26/12/2026 · [OPS-026](plans/completed/OPS-026.md) · PASS quick
- 26/12/2026 · [OPS-027](plans/completed/OPS-027.md) · PASS quick
- 26/12/2026 · [OPS-028](plans/completed/OPS-028.md) · PASS quick
- 26/12/2026 · [OPS-029](plans/completed/OPS-029.md) · PASS quick
- 26/12/2026 · [OPS-030](plans/completed/OPS-030.md) · PASS quick
- 26/12/2026 · [OPS-031](plans/completed/OPS-031.md) · PASS full
- 26/12/2026 · [OPS-032](plans/completed/OPS-032.md) · PASS full
  - FEATURE-01 đến FEATURE-03 · 148/148 Playwright, 12/12 workflow, 9/9 điều phối, 2/2 Vitest, API, kiểm tra mã và build đạt. Ca chuyên biệt độc lập đạt khi tranh chiếc cuối, hủy đồng thời, hoàn kho sau nhập tối đa, lỗi lịch sử và xác nhận email Mailpit. Thử thêm trên trình duyệt 360 px với dữ liệu thật của DB thử cho No07, No10, No18. [Tự thử và vấn đáp](learning/feature-01-03.md). Cần SQL 05 trước khi dùng mã mới. Không nạp 06 vào dữ liệu cũ.
- 26/12/2026 · [OPS-033](plans/completed/OPS-033.md) · PASS full
  - [DESIGN-04](design/design-04.md) · 18 màn hình, 90 lượt đo. Đạt 153/153 Playwright trên Chromium và 11/11 ca giao diện trên từng trình duyệt Firefox, WebKit. Đã kiểm tra thẻ đơn trên màn hẹp và focus khi đóng chi tiết. QA-01 còn riêng. Giữ ở local, chưa điều chỉnh quy tắc nhánh design.
- 26/12/2026 · [OPS-034](plans/completed/OPS-034.md) · PASS quick
  - [Bộ ảnh tại 5187](design/nordic.md) · 11 sản phẩm mới trong Docker nội bộ, ba ảnh lớn. PASS xem và chọn M cả 11, xác nhận giỏ tạm và 14/14 ca hồi quy trên Docker khác. Ảnh, SQL cục bộ và cấu hình không thuộc Git. Chưa chạy QA-01.
- 26/12/2026 · [OPS-036](plans/completed/OPS-036.md) · PASS full
- 26/12/2026 · [OPS-037](plans/completed/OPS-037.md) · PASS quick
  - [QA-01 và 7 nhánh local](testing/QA-01.md) · 65/67 nhóm đạt lần này gồm 53 nhóm chức năng của 18 màn hình. Gmail có biên bản cũ, Actions chưa chạy. Đã sửa tổng tồn No07 sau hoàn kho tại 8f5eae1. Chưa đẩy nhánh, mở PR, đổi main hoặc tag.
- 26/12/2026 · [OPS-040](plans/completed/OPS-040.md) · PASS quick
  - [Ma trận T5.2 và kế hoạch khắc phục](testing/OPS-040.md) · 60/67 nhóm đạt, 6 nhóm có lỗi, EM2 chưa chạy. Full 154 Chromium, kiểm riêng 30 Firefox và 13 WebKit. Ưu tiên F01 trước khi dùng chung máy. Chưa sửa ứng dụng hay phát hành.
- 26/12/2026 · [T2-A01-6](plans/completed/T2-A01-6.md) · PASS quick
- 26/12/2026 · [T4-A12-4](plans/completed/T4-A12-4.md) · PASS quick
- 26/12/2026 · [T5-A14-2](plans/completed/T5-A14-2.md) · PASS quick
- 26/12/2026 · [T4-B04-2](plans/completed/T4-B04-2.md) · PASS full
- OPS-040 · Đã sửa F01, F04, F05, F02 trên nhánh local. T5 full đạt 183/183 Playwright Chromium, 4 Vitest, 9 kiểm tra agent, 12 workflow và các nhóm API gồm quyền, đơn hàng, kho và Mailpit. WebKit đạt 29/29 ca mới. Firefox đạt hai nhóm 7 và 22, khi chạy lặp có một timeout mở menu lúc Home đang tải. Theo dõi riêng bài thử đăng xuất.
- Ngoài phạm vi B04, cần kiểm No07 khi đổi từ /admin/products/?id=1 sang /admin/products/?id=2. Chromium giữ tên sản phẩm 1 sau khi xác minh phiên, URL không có dấu gạch cuối chuyển đúng. Chỉ thử đọc, chưa thử lưu. F03 và F06 vẫn mở.
- 26/12/2026 · [OPS-041](plans/completed/OPS-041.md) · PASS quick
- 26/12/2026 · [T4-B05-2](plans/completed/T4-B05-2.md) · PASS quick
- 26/12/2026 · [T4-B07-1](plans/completed/T4-B07-1.md) · PASS quick
- 26/12/2026 · [T5-C18-3](plans/completed/T5-C18-3.md) · PASS quick
- 26/12/2026 · [T4-B07-2](plans/completed/T4-B07-2.md) · PASS full
- 26/12/2026 · [Hồi quy OPS-040](testing/OPS-040-retest.md) · Đã xử lý F03, No07, F06 và lỗi quay về No06/07. T5 full 214/214 Chromium. Firefox và WebKit mỗi bên 51/51 ca chọn lọc. 63 nhóm đạt trọn vẹn, 12b và 14a còn D01, EM2 và QA3 chưa chạy. Chỉ local.
- 27/12/2026 · [T4-A12-5](plans/completed/T4-A12-5.md) · PASS full
- 27/12/2026 · [Ứng viên T5.3](testing/T5.3.md) · D01 và EM2 đạt. 214/214 Chromium, các bộ API và 9/9 thư thật vào hộp đến. 66/67 nhóm có bằng chứng trước CI, kiểm tra QA3 trên đúng SHA của PR và main. Xem [yêu cầu Argon2id](decisions/003-password-unicode.md) khi triển khai hoặc hoàn tác.
- 27/12/2026 · [OPS-042](plans/completed/OPS-042.md) · PASS quick
- 27/12/2026 · [OPS-043](plans/completed/OPS-043.md) · PASS full
- 27/12/2026 · [T4-C15-4](plans/completed/T4-C15-4.md) · PASS full
- 27/12/2026 · [T4-C15-5](plans/completed/T4-C15-5.md) · PASS quick
- 27/12/2026 · [OPS-044](plans/completed/OPS-044.md) · PASS quick
- 27/12/2026 · [OPS-046](plans/completed/OPS-046.md) · PASS quick
- 27/12/2026 · [OPS-047](plans/completed/OPS-047.md) · PASS quick
- 27/12/2026 · [OPS-048](plans/completed/OPS-048.md) · PASS quick
- 27/12/2026 · [OPS-049](plans/completed/OPS-049.md) · PASS quick
- 27/12/2026 · [OPS-050](plans/completed/OPS-050.md) · PASS quick
- 27/12/2026 · [OPS-051](plans/completed/OPS-051.md) · PASS quick
- 27/12/2026 · [OPS-052](plans/completed/OPS-052.md) · PASS quick
- 27/12/2026 · [OPS-053](plans/completed/OPS-053.md) · PASS quick
- 27/12/2026 · [OPS-054](plans/completed/OPS-054.md) · PASS quick
- 28/12/2026 · [OPS-055](plans/completed/OPS-055.md) · PASS quick
- 28/12/2026 · [OPS-056](plans/completed/OPS-056.md) · PASS quick
- 28/12/2026 · [OPS-057](plans/completed/OPS-057.md) · PASS quick
- 28/12/2026 · [OPS-058](plans/completed/OPS-058.md) · PASS quick
