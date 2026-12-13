# Tiếp quản Team 1 · No6

Cập nhật 14/12/2026. Phiên phụ trách A/B/C. Thư mục làm việc chính là team_1_no_6. Đọc AGENTS.md và [mốc](requirements/checkpoints.md) trước khi sửa.

| Mốc | Nhánh và bằng chứng | Trạng thái |
| --- | --- | --- |
| T2 | main, ff0b094, checkpoint-t2.1. [CI Linux](https://github.com/phineasnguyn/team_1_no_6/actions/runs/49131509194), [kiểm thử](testing/t2.md) | Đã đẩy GitHub. Tag checkpoint-t2 cũ có lỗi CI, dùng bản .1 |
| T4 | development/t4, db99b37, checkpoint-t4. [Kiểm thử](testing/t4.md) | Cục bộ, chưa nộp |
| T5 | development/t5, mã BB tại 859d5c9, bản mới nhất gồm NC và sửa sau review. [Kiểm thử](testing/t5.md) | Cục bộ, chưa nộp |

Đã có mã cho 18 màn hình, phạm vi 34 BB và 3 NC. Không suy ra điểm chấm từ khối lượng. Chưa xác nhận trọn BB vì thiếu thư đến hộp thư bên ngoài. Kiểm tra thêm quy định nộp trên Classroom khi đến hạn. Không đưa T4/T5 lên main để thử CI.

## Bảng việc
Chạy `node scripts/task.mjs list` và xem [quy trình](learning/quality-gates.md). [OPS-002](plans/active/OPS-002.md) sẵn sàng để diễn tập. [T4-A12-1](plans/active/T4-A12-1.md) chờ đủ điều kiện gửi thư thử ra ngoài. Các mốc cũ giữ bằng chứng riêng.

## Việc sẵn sàng tiếp theo
1. Khi có SMTP và địa chỉ nhận thử được cho phép, kiểm tra thư thực theo [hướng dẫn demo](demo.md). Ghi bằng chứng đã che địa chỉ và token. Nếu không có, giữ Mailpit và ghi rõ giới hạn.
2. Docker Engine đã chạy lại. Khi cần kiểm thử ghi dữ liệu, dùng stack riêng mới tạo. Không xóa volume và không sửa DB đang dùng để chạy test.
3. Đọc [báo cáo](report.md), diễn tập ca đặt và hủy, ôn [vấn đáp](learning/viva-questions.md). Kiểm tra lại hạn và tài liệu nộp với lớp trước khi công bố. Cron và demo ngoài mạng chưa bật.

Phiên mới có thể chạy `git status -sb`, `git log -5 --oneline`, `node scripts/verify-checkpoint.mjs T5` và `./scripts/local.ps1 quick` trên máy đã cài bộ portable. Xem [quy trình agent](learning/agents.md).

## Việc đã xác minh
- 14/12/2026 · [OPS-001](plans/completed/OPS-001.md) · PASS full
