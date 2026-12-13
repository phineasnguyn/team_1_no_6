# Phát triển theo tính năng
1. Xem AGENTS.md và bảng mốc. Đồng bộ đúng nhánh mốc, tạo nhánh ngắn feat/t2-a01-login hoặc fix/stock-return. Mỗi PR gắn một mã việc.
2. Dùng UTF-8 LF, PHP strict types và PSR-12, tên bảng snake_case. Không định dạng lại starter. Vue SFC PascalCase, script setup, tên biến tiếng Anh, nội dung tiếng Việt. Chạy npm run format trong final-frontend.
3. Commit nhỏ theo Conventional Commits, ví dụ `fix(order): guard stock restoration`. Chạy kiểm tra như README. Ghi ca thành công, thất bại và phần chưa kiểm chứng. Không đưa .env và log lên GitHub.
4. Tự xem git diff và kết quả CI. Nhánh main chỉ chứa đúng mốc đang nộp. Khi tới hạn mới ghép PR đã đạt kiểm tra theo thứ tự T2 → T4 → T5. Không ép một người tự phê duyệt PR của chính mình. Dùng tag checkpoint-t2, checkpoint-t4, checkpoint-t5 cho bản tái hiện được.
