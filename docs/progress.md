# Trạng thái

20/12/2026 · [Ứng viên release/t4](testing/release-t4.md) kết hợp [T2.2](testing/t2-release.md) và [đợt sửa T4](testing/t4-retest.md). Chỉ chuẩn bị tại máy. Đợi yêu cầu trước khi xuất bản và tích hợp vào main. Email thật còn chờ, chỉ dùng Mailpit. [Kế hoạch T5](architecture/t5-integration.md).

## Các bước trước

20/12/2026 · [Ba bước sửa T4 đầu tiên](testing/t4-retest-01-03.md) trên fix/t4-retest từ db99b37. Đã chuẩn bị gate, áp dụng các thay đổi T2 tương thích, sửa No09 và No17. Tiếp theo bước 4, kiểm No01 và No16. Chưa đẩy, chưa đổi mốc nộp. Docker Desktop đã dừng do ổ D gần đầy, kiểm tra cuối trên Windows với MySQL, Mailpit, hai PHP worker và Vite riêng.

## Lịch sử
13/12/2026 · T2-A01, B02, B03, C15 đã chạy trên máy. Xem [kết quả T2](testing/t2.md). Chỉ nộp main tại T2, kiểm tra CI và đường dẫn Git. [CI T2 đạt](https://github.com/phineasnguyn/team_1_no_6/actions/runs/49131509194) tại ff0b094, tag checkpoint-t2.1.

13/12/2026 · development/t4 có 13 mục T4. Xem [kết quả](testing/t4.md). Nhánh riêng chưa nộp. Tiếp theo T5-A14, A10, C18 trên development/t5.
- 20/12/2026 · [OPS-010](plans/completed/OPS-010.md) · PASS full
- 20/12/2026 · [OPS-011](plans/completed/OPS-011.md) · PASS full
- 20/12/2026 · [T4-C09-2](plans/completed/T4-C09-2.md) · PASS full
- 20/12/2026 · [T4-C17-3](plans/completed/T4-C17-3.md) · PASS full
- 20/12/2026 · [T4-C16-2](plans/completed/T4-C16-2.md) · PASS full
- 20/12/2026 · [OPS-012](plans/completed/OPS-012.md) · PASS full
- 20/12/2026 · [T4-C15-2](plans/completed/T4-C15-2.md) · PASS full
- 20/12/2026 · [OPS-013](plans/completed/OPS-013.md) · PASS full
- 20/12/2026 · [T4-C16-3](plans/completed/T4-C16-3.md) · PASS full
- 20/12/2026 · [OPS-015](plans/completed/OPS-015.md) · PASS full
