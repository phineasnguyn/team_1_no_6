# Tổng duyệt T2.2 · 14/12/2026

Mốc gốc `checkpoint-t2.1` tại `ff0b094`. Bản ứng viên trên `release/t2.2`. Việc phát hành lên main và gắn tag cần phê duyệt riêng. [Hướng dẫn chạy](../../README.md) · [Bảng nhiệm vụ](../progress.md) · [Winter CI](https://github.com/phineasnguyn/team_1_no_6/actions/workflows/ci.yml).

## Đối chiếu bốn bản sửa

| Nhiệm vụ | SHA local gốc | SHA có bằng chứng T2 | Chromium khi áp lại |
| --- | --- | --- | --- |
| T2-A01-1 | ac4ab75 | 2509296 | 6/6 |
| T2-A01-2 | d19e978 | b477b37 | 10/10 |
| T2-B03-1 | f574fad | 81775b8 | 12/12 |
| T2-C15-1 | 92ccdbb | d307a37 | 15/15 |

Với mỗi cặp, `git diff --exit-code SHA_GỐC SHA_MỚI -- final-api final-frontend database tests/api` trả về 0. Nhánh cũ được giữ ở máy phát triển. SHA mới khác vì thay đổi cha và có thêm bằng chứng trên từng cây Git. Các bản sửa tiếp theo nằm sau d307a37.

## Hồi quy và môi trường

- PHP 8.6.0, Node 26.14.0, Vue 3.5.47, MySQL 8.4.13. Compose riêng, SQL 01–02, winter_test. 17 sản phẩm, 16 công khai. API và proxy trả đúng một kết quả cho Ivory.
- A01 kiểm tra hai vai trò, lỗi nhập, đăng xuất và điều hướng ở 390/1280 px. Lần đầu Vite phục vụ mã cũ, đã đối chiếu tệp với HTTP, khởi động lại và chạy lại. Mất phiên khi tải admin phải về đăng nhập, không gọi API quản trị.
- B02/B03 kiểm tra tìm, phân trang, đếm, xóa, trùng tên và xem trước. Ba lần thử với hai phiên độc lập cùng xác nhận, sau đó gửi đồng thời. Mỗi lần trả 200 và 422, tìm thấy một dòng rồi xóa đúng bản ghi thử. Thiếu CSRF trả 403. Truy vấn lại DB không còn tên QA- do ca này tạo.
- C15 tái hiện trang 2/1 và thay hash không tải lại. Sau sửa, page=999 về trang 2, STT 11. Ivory trang 2 về 1/1, STT 01. Giữ từ khóa và cỡ trang, bỏ phản hồi cũ và chỉ tải hiệu chỉnh một lần. QA độc lập kiểm tra thêm Back, tải lại, ngắt kết nối và Enter khôi phục. Lỗi giữ lại 16 thẻ đã được sửa và kiểm lại.
- OPS-003 dùng SHA gốc cố định, kiểm tra commit mới, bằng chứng, phạm vi và cả đường dẫn thêm rồi xóa. Đã đối chiếu mã starter và SQL với ff0b094. Không đưa T4/T5 lên nhánh này.

## Xác minh lại

Dùng môi trường mới theo README rồi chạy các lệnh dưới đây. Bằng chứng gắn với cây mã ở [OPS-005](../plans/completed/OPS-005.md). Kết quả Linux tra theo SHA của nhánh trên Actions.

```powershell
node scripts/task.mjs list
node scripts/check.mjs quick
node scripts/check.mjs full
node scripts/verify-checkpoint.mjs T2
node scripts/gate.mjs range checkpoint-t2.1 HEAD main
git diff --check checkpoint-t2.1 HEAD
git status -sb
```

Giới hạn kiểm thử gồm Chromium ở kích thước di động và desktop, chưa chạy thiết bị thật hoặc các trình duyệt khác. Các ca đồng thời xác nhận kết quả từ hai phiên, không ép thứ tự thực thi nội bộ của MySQL. Chưa có quyết định chuyển main, gắn tag hoặc nộp Classroom.
