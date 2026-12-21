# Phân công và nghiệm thu Team 1

Phiên thực hiện A, B, C. T2, T4, T5 là mốc cộng dồn. 34 BB và 3 NC là trọng số khối lượng. Ngày 20/12/2026, 03/01/2027 và 10/01/2027 là dự tính. Vấn đáp dự kiến 14/01/2027. Ngày 20/12, bảng tin và bài tập trên lớp chưa ghi giờ chốt T4 hoặc T5. Nhóm dùng ngày cuối tuần 4 và tuần 5 để lên kế hoạch. Giảng viên kiểm tra qua Git trên nhánh đã khai báo. Xác nhận lại trên Classroom trước khi nộp.

| Mã | Vai trò | Tiêu chí nghiệm thu |
| --- | --- | --- |
| T2-A01 | Chung | Đăng nhập gộp, đăng xuất, hai trang chủ, chặn trái quyền |
| T2-B02 | Admin | Tìm, đếm sản phẩm, phân trang 10/20, xóa danh mục trống |
| T2-B03 | Admin | Thêm danh mục ba bước, không trùng, thứ tự, ẩn/hiện |
| T2-C15 | Khách | Tìm theo tên/mô tả, loại danh mục ẩn, vẫn thấy hàng hết |
| T4-A01 | Khách | Quên mật khẩu chỉ đánh dấu, tối đa 5 lần/10 phút |
| T4-A11 | Admin | Lọc user, khóa/mở, xóa, cấp lại mật khẩu qua email |
| T4-A12 | Khách | Đăng ký, email xác nhận và ảnh tùy chọn |
| T4-A13 | Khách | Token một lần, hết hạn sau 24 giờ |
| T4-B04 | Admin | Sửa danh mục, ẩn cả sản phẩm |
| T4-B05 | Admin | Tìm sản phẩm theo giá, loại và kho, chống xóa khi có đơn |
| T4-B06 | Admin | Thêm sản phẩm có ảnh, kiểm tra tên, giá, kho |
| T4-B07 | Admin | Sửa và giữ hoặc thay ảnh |
| T4-B08 | Admin | Tìm đơn, ngày, khách, trạng thái, tổng loại đơn hủy |
| T4-C15 | Khách/User | Bộ lọc và sắp xếp danh sách cho phép, thêm giỏ |
| T4-C16 | User | Giỏ cá nhân, tăng giảm, xóa, chặn thiếu kho |
| T4-C17 | User | Đặt ba bước, trừ kho, lưu giá, ghi lịch sử, gửi thư |
| T4-C09 | Admin | Xem chi tiết, giao, hoàn tất, hủy và hoàn kho |
| T5-A14 | User | Hồ sơ, avatar, mật khẩu |
| T5-A10 | Admin | KPI, tháng, top 5 và kho thấp |
| T5-C18 | User | Xem lịch sử và chỉ hủy đơn mới của mình |
| NC-A10 | Admin | Hai biểu đồ |
| NC-A00 | CLI | Dọn tài khoản chưa kích hoạt quá một ngày |
| NC-C18 | User | Hộp thoại chọn lý do hủy |

T2 nộp mã, SQL, phân công, demo và link nhánh chính. T4 bổ sung checklist và lỗi. T5 bổ sung hướng dẫn chạy, tài khoản mẫu, kết quả test, báo cáo, đóng góp. NC sau khi BB đạt.

## Đối chiếu ứng viên ngày 21/12/2026

Theo phân công cá nhân, cùng một người phụ trách nhóm A (01, 10–14, 11 BB và 2 NC), B (02–08, 11 BB), C (09, 15–18, 12 BB và 1 NC). Tổng 34 BB, 3 NC là khối lượng, không phải điểm đã chấm.

- main đã nhận T4 qua PR #1 và gắn tag checkpoint-t4.1 tại 33ecba0. Bản T2.2 vẫn có tag checkpoint-t2.2.
- release/t5 đã đồng bộ với main. Khai báo T5 dùng cho nhánh ứng viên. Việc nhập T5 vào main cần được phê duyệt riêng.
- Xem [bảng nghiệm thu T5](../testing/release-t5.md) và [thử Mailpit](../testing/mailpit-t5.md). Ngày 21/12 đã xác nhận [9 thư đến hộp thư ngoài](../testing/T4-A12-1-smtp.md) và [cron tự chạy trong Docker QA](../testing/NC-A00-2.md). Chưa cài lịch trên máy chủ. Xem [ma trận kiểm lại trên T5](../testing/OPS-018.md).
