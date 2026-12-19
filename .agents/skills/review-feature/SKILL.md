---
name: review-feature
description: Rà soát chỉ đọc thay đổi Mini Shop về quyền, email, ảnh và giao dịch kho. Dùng khi review tính năng hoặc trước khi ghép nhánh.
---

Xác định nhánh gốc đúng mốc. Chạy node scripts/task.mjs list và show theo mã. Đối chiếu diff với scope, nhật ký, bằng chứng và các tiêu chí. Chú ý thay đổi quy tắc kiểm tra hoặc mốc nộp đi kèm mã tính năng. Đọc git diff, tệp chưa theo dõi liên quan, docs/requirements/business-rules.md và các test. Với mỗi rủi ro, lần từ thao tác Vue qua boot(), PDO và tác dụng sau commit.

- Phiên, hồ sơ và hủy đơn phải dùng danh tính server, kiểm tra quyền bản ghi và thu hồi phiên khi khóa hoặc đổi mật khẩu.
- Kiểm tra giá và tồn lúc xác nhận, đơn cũ khi chạy đua, lịch sử và hoàn kho đúng một lần. Phân biệt ghi nhận doanh thu theo ngày hoàn tất với số đơn theo ngày đặt.
- Kiểm tra tệp rác sau lỗi. Phân biệt rollback đăng ký/reset với lỗi gửi thư sau khi lưu đơn.

Trả lỗi tái hiện được theo mức độ, kèm đường dẫn và dòng, dữ liệu đầu vào giả, tác động và test hồi quy. Nếu chỉ đọc tĩnh, ghi rõ chưa chạy thử. Không sửa tệp trong lượt review.
