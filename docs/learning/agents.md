# Cách giao việc để tự học

Codex đọc AGENTS.md theo thư mục. Đặt các quy tắc ngắn dùng chung ở gốc repo và giữ tiêu chí dài trong docs. PLANS.md quy định nội dung của từng kế hoạch. Giữ kết quả chạy, phần chưa kiểm và bước tiếp theo trong docs/progress.md. Tham khảo [hướng dẫn AGENTS.md](https://developers.openai.com/codex/guides/agents-md/), [Agent Skills](https://developers.openai.com/codex/skills/) và [kế hoạch thực thi của OpenAI](https://cookbook.openai.com/articles/codex_exec_plans).

## Bắt đầu phiên mới
Mở thư mục team_1_no_6. Xem [cách kích hoạt và giới hạn của hook](quality-gates.md). Chạy `node scripts/task.mjs list` và `node scripts/task.mjs show MÃ` để đọc việc đang làm. Nếu được hỏi tiến độ, chỉ đọc và báo trạng thái. Nếu được giao sửa mã, dùng [PLANS.md](../../PLANS.md) để nhận việc, cập nhật nhật ký, kiểm tra và bàn giao. Phân công các agent trên cùng mã việc với phạm vi tệp riêng. Agent chính đối chiếu diff và đóng việc.

## Ba tình huống
- `$implement-feature T5-A14` — giải thích vì sao ID lấy từ phiên, viết ca người dùng cố thay email, triển khai, thử và ghi cách kiểm tra.
- `$review-feature T4-C17` — chỉ đọc, đối chiếu dữ liệu trước và sau khi có hai người mua chiếc cuối. Báo dòng có thể mất dữ liệu và đưa cách tái hiện.
- `$verify-checkpoint T2` — phân biệt nhánh làm việc và bản sắp nộp. Xem tag, checklist, nhật ký kiểm thử, hồ sơ và giới hạn. Không tự nộp.

## Chọn vai trò
| Nhu cầu | Vai trò | Sản phẩm cần trả |
| --- | --- | --- |
| Đọc yêu cầu còn mơ hồ | product_analyst | Điều kiện nghiệm thu và chỗ cần hỏi |
| API và khóa InnoDB | backend_architect | Trình tự truy vấn và bất biến trước/sau |
| Vue và trải nghiệm | frontend_developer, ux_designer | Luồng và bằng chứng ở hai kích thước |
| Rủi ro | code_reviewer | Review chỉ đọc, bằng chứng, mức ảnh hưởng |
| Kiểm chứng | qa_tester | Dữ liệu giả, kết quả mong đợi và thực tế |
| Chuẩn bị mốc | project_shipper | Phạm vi, hồ sơ, việc chưa đạt |

Giao rõ mục tiêu, nhánh, tệp được phép sửa và điều kiện dừng. Với một thay đổi nhỏ, xử lý trực tiếp. Agent chính so lại bằng lệnh hoặc truy vấn độc lập. Khi đổi phiên, yêu cầu người tiếp quản trình bày mốc trên GitHub, mốc trên máy, test nào được chạy và việc đầu tiên còn mở.

## Kiểm tra tiếp quản ngày 13/12/2026
Một phiên không có lịch sử hội thoại đã dùng verify-checkpoint, git status và lịch sử commit để xác định đúng main/T2, hai nhánh cục bộ T4/T5 và giới hạn kiểm thử. Phiên này nhận ra biến API_TARGET của Vite khác API_URL của Node. Đã thêm [hướng dẫn QA](../testing/windows.md) và kiểm tra cả đường dẫn qua proxy trước khi cho viết dữ liệu. Ba SKILL.md đạt quick_validate.py. Đã thử tình huống tiếp quản, chưa đánh giá tự động kích hoạt cả ba skill qua giao diện Codex.

AGENTS.md hướng dẫn hành vi. Kiểm tra tự động thực thi được nhờ scripts/check.mjs và .github/workflows/ci.yml. Một agent đọc được quy tắc chưa đủ chứng minh mã chạy đúng. Đối chiếu việc xử lý phiên với [OWASP Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) và giao dịch kho với [MySQL Locking Reads](https://dev.mysql.com/doc/refman/8.4/en/innodb-locking-reads.html).
