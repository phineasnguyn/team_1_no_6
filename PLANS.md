# Kế hoạch thực thi

Mỗi thay đổi mã, cấu hình, kiểm thử hoặc yêu cầu phải có một mã việc. Tài liệu thông thường có thể sửa trực tiếp. Dùng Git để tra người thay đổi. Bảng việc theo từng nhánh được đọc từ chính các kế hoạch, không cần đồng bộ bản sao.

## Vào việc

```sh
node scripts/task.mjs list
node scripts/task.mjs show OPS-002
```

Đọc [phạm vi](docs/requirements/checkpoints.md), [tiến độ](docs/progress.md) và tất cả việc đang làm. Dùng mã có sẵn hoặc hậu tố số cho lần sửa tiếp theo. Mã OPS-xxx dành cho việc vận hành. Ba kế hoạch setup, checkout và t5 được giữ làm lịch sử.

Ví dụ sau minh họa một việc mới, chỉ chạy khi thực sự được giao.

```sh
node scripts/task.mjs new T4-C17-2 "Kiểm tra trừ kho" final-api/shop/checkout.php tests/api/risk.mjs
node scripts/task.mjs start T4-C17-2
```

1. Mở tệp trong `docs/plans/active/`. Giữ khối JSON do lệnh tạo. Mỗi nhánh có tối đa một việc `doing`. Thư mục trong `scope` kết thúc bằng dấu /, tệp ghi chính xác. Ghi lý do và đối chiếu yêu cầu trước khi mở rộng phạm vi.
2. Bổ sung mục tiêu, mốc, phạm vi loại trừ, quyền, đầu vào và dữ liệu trước/sau. Ghi các tiêu chí quan sát được dạng `- [ ] ...`, gồm luồng chính, lỗi và cách thử. Việc nhiều bước cần giải thích các bước Vue, PHP, MySQL liên quan. Với migration phải có phương án sao lưu và khôi phục.
3. Cập nhật `## Nhật ký` bằng dòng mới bắt đầu với `- ` cho mỗi commit có mã. Ghi ngày, thay đổi, phát hiện, bước tiếp theo. Trước khi tạm dừng, commit phần mã hợp lệ cùng nhật ký khi việc còn doing. Nếu có trở ngại, dùng `node scripts/task.mjs block T4-C17-2 "Lý do cụ thể"` trong thay đổi tài liệu riêng. Dùng `start` để tiếp tục.
4. Trước khi đóng việc, đối chiếu diff, chỉ đánh dấu `[x]` cho tiêu chí có bằng chứng. Ghi `## Kết quả` gồm lệnh, kết quả, phần chưa thử. Dùng `## Review` để ghi người rà, rủi ro và cách xử lý hoặc giới hạn. Với CSDL, quyền, tài khoản và luồng đơn hàng nhạy cảm, phải chạy full và có mục Review. Xem danh sách đường dẫn trong [bộ kiểm tra](scripts/workflow/plans.mjs).
5. Stage đúng các tệp mã và yêu cầu vừa sửa. Chạy lệnh đóng việc từ gốc dự án khi đã chuẩn bị môi trường [theo README](README.md). Ví dụ bên dưới dùng DB thử mới, SMTP nội bộ và TEST_DB=isolated.

```sh
git add final-api/shop/checkout.php tests/api/risk.mjs
node scripts/task.mjs finish T4-C17-2 full
git status -sb
git add docs/plans docs/progress.md
git diff --cached --check
git diff --cached
git commit -m "fix(order): kiểm tra trừ kho [T4-C17-2]"
```

`finish` chạy quick hoặc full, đối chiếu lần nữa rồi chuyển tệp sang `docs/plans/completed/` và ghi vào tiến độ. Lệnh không stage hay commit hộ. Chỉ stage những kế hoạch thuộc thay đổi của mình. Với việc ít rủi ro dùng `finish MÃ quick` và ghi thêm các test chuyên biệt. Chạy `node scripts/task.mjs recheck MÃ full` nếu sửa mã đã stage sau khi đóng và chưa commit. Sau commit, lập việc mới. Không sửa bằng chứng hoặc thay tiêu chí để né test.

Xem [hướng dẫn chất lượng](docs/learning/quality-gates.md) để xử lý hook, bàn giao và áp dụng cho từng mốc.
