# Ứng viên T4 · The Winter Prince

## Phạm vi và quyết định

Bản chuẩn bị tại máy, chưa nộp. Nhánh release/t4 khai báo T4. Trong lần chuẩn bị, main vẫn tại T2.2 (359a7e4). Không đưa hồ sơ người dùng A14, báo cáo A10, lịch sử đơn cá nhân C18, biểu đồ, popup hủy đơn hay cron vào bản T4.

| Người phụ trách | Chức năng cần demo và đối chiếu |
| --- | --- |
| A | A01 đăng nhập, đăng xuất, phân quyền và yêu cầu quên mật khẩu. A11 quản lý user, khóa, mở, reset. A12 đăng ký, ảnh, nhận thư. A13 kích hoạt một lần và hết hạn. |
| B | B02–04 tìm, đếm, tạo, sửa, ẩn và chặn xóa danh mục có sản phẩm. B05–07 tìm, thêm, sửa, ảnh và điều kiện xóa sản phẩm. B08 lọc đơn và tổng loại đơn hủy. |
| C | C15 tìm, sắp xếp, lọc, phân trang. C16 giỏ theo phiên. C17 xác nhận, trừ kho và thư đơn hàng. C09 quản trị đơn và hoàn kho khi hủy. |

Xem [phân công và tiêu chí](../requirements/checkpoints.md), [ma trận hồi quy và lỗi còn lại](t4-retest.md), [cách nâng cấp SQL](../architecture/upgrades.md) và [cách chạy QA](windows.md). SQL mới dùng 01–03. Sao lưu và kiểm tra phiên bản trước khi nâng cấp.

## Bằng chứng tích hợp

- 57fbc26 nhận main vào nhánh ứng viên từ ee8f5be. Giữ hai cha, không thay đổi lịch sử cũ. 18 tệp xung đột dùng nội dung T4 đã có các sửa lỗi tương thích T2.2. Giữ 10 hồ sơ nhiệm vụ và [biên bản T2.2](t2-release.md) từ main.
- Cấu hình Compose nhận cổng API, Vue của T2.2 và thêm cổng Mailpit tùy chọn. `docker compose --env-file .env.example config` cho bộ mặc định 8000/5173/8025 và bộ thử 18722/15401/18631. actionlint đạt.
- Môi trường Windows độc lập, PHP 8.6, Node 26.14, MySQL 8.4, Vite và Mailpit. Xác minh mã QA cả hai API và proxy, dữ liệu ban đầu có 17 sản phẩm, tổng kho 149, chưa có đơn, giỏ hoặc thư. Kiểm tra ràng buộc giỏ và rollback đạt. Firefox đạt 11 ca URL trực tiếp.
- GitHub Actions trên hai nguồn đã đạt cho [development/t4 tại ee8f5be](https://github.com/phineasnguyn/team_1_no_6/actions/runs/50564993851) và [development/t5 tại 1108af3](https://github.com/phineasnguyn/team_1_no_6/actions/runs/50565055004). Hai lượt này diễn ra trước khi tạo ứng viên.
- Ngày 20/12/2026, quick và full đạt. PSR-12, ESLint, Prettier, Vitest 2/2, build, workflow 11/11 và Chromium 110/110. API đạt kiểm tra T2, kích hoạt, reset, session, CSRF, quyền sở hữu đơn, tranh sản phẩm cuối, hủy đồng thời và rollback khi thiếu kho. Không có lần gửi thư ra ngoài.
- [Hồ sơ OPS-015](../plans/completed/OPS-015.md) lưu digest sau khi kiểm tra full. Xem [quy tắc gate](../learning/quality-gates.md).

## Mô phỏng trên d46d59e

Ngày 20/12/2026, chạy `node scripts/gate.mjs ci` trên SHA d46d59e. Đích main với gốc 359a7e4 đạt 11 commit cần kiểm hồ sơ. Đích release/t4 với gốc toàn số 0 đạt 21 commit. Mô phỏng chính sách đích tag T4.1 tại cùng SHA đạt, không tạo tag. `git merge-tree` với main trả đúng cây của d46d59e. Đối chiếu API, Vue và SQL với ee8f5be không có khác biệt. Lần mô phỏng T5 sau khi khai báo T4 có 38 tệp xung đột, xem kế hoạch riêng.

## Kiểm lại trước khi gửi

Từ worktree release/t4 sạch, xác nhận SHA trên GitHub vẫn khớp. Nếu một trong các nhánh đã tiến thêm, đánh giá lại thay đổi và chạy lại kiểm thử.

```powershell
git status -sb
git ls-remote origin refs/heads/main refs/heads/development/t4 refs/heads/development/t5
git diff --exit-code ee8f5be HEAD -- final-api final-frontend database
git diff --check main HEAD
git merge-base --is-ancestor main HEAD
git merge-tree --write-tree main HEAD
git rev-parse 'HEAD^{tree}'
node scripts/task.mjs list
node scripts/verify-checkpoint.mjs T4
node scripts/gate.mjs range 0000000000000000000000000000000000000000 HEAD release/t4
node scripts/gate.mjs range main HEAD main
```

Cả hai mã cây phải trùng nhau. Kiểm tra gate trên lịch sử thật vì ca kiểm thử tạm dùng SHA mô phỏng. Khi nghiệm thu lại, chạy quick và full trên dữ liệu QA mới. Lệnh range chỉ đọc lịch sử. Đợi phê duyệt trước khi đẩy nhánh, mở PR hoặc cập nhật main. Bảo toàn lịch sử qua merge commit hoặc fast-forward khi được duyệt. Không squash hay rebase vì gate cần kiểm chứng hai tổ tiên.

## Bản nháp PR

**T4 · Tích hợp tài khoản, sản phẩm, giỏ hàng và quản trị đơn**

- Đích dự kiến là main. Bao gồm 4 hạng mục nền T2 và 13 hạng mục T4, SQL 01–03 và checklist trên. Phiên bản T5 có [kế hoạch riêng](../architecture/t5-integration.md).
- Cần đính kèm SHA ứng viên, đường dẫn Actions cho push và PR, xác nhận trạng thái kiểm tra ở SHA được duyệt. Chưa chạy Actions trên ứng viên cục bộ. Compose mới được kiểm cấu hình tại máy, cần kiểm khi chạy trên Linux.
- **Còn chờ** yêu cầu thư đến hộp thư thật. Mailpit chỉ xác minh nội dung và luồng gửi trong QA. Không gửi ra ngoài khi chưa được phép. Chưa đánh dấu đủ điều kiện nộp.
- Nếu có hồi quy, dừng phát hành. Sau khi đã phát hành, dùng PR hoàn tác theo lịch sử thực, khôi phục bản sao DB đã thử khi cần và kiểm lại T2.2. Không đổi tag, không đẩy cưỡng bức.
