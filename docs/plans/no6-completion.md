# Kế hoạch hoàn thiện No6 • Ưu tiên T2

Ngày 14/12/2026 · Team 1 · [Bảng đối chiếu 18 màn hình](../testing/no6-audit.md)

**Mục tiêu đầu tiên** là một bản T2 có thể trình diễn từ SQL mới, đăng nhập đúng vai trò, quản lý danh mục và tìm sản phẩm mẫu. Đã hoàn thành hai việc đăng nhập trên fix/t2-a01-1 tại ac4ab75 và fix/t2-a01-2 tại d19e978, đồng bộ cả hai vào development/t5. Đã hoàn thành No2–3 trên fix/t2-b03-1 tại f574fad và đồng bộ vào development/t5. Đã đóng T2-C15-1 trên fix/t2-c15-1 tại 92ccdbb và đồng bộ phần tìm kiếm cùng test vào development/t5. Đã hoàn thành diễn tập OPS-002. Xem [các điểm còn mở trước phát hành](../testing/OPS-002.md). Chưa ghép main hoặc đẩy mã. Tiếp tục từ bản T2 đã sửa, tránh làm mất thay đổi nếu main chưa cập nhật. Mã vai trò A/B/C theo bảng phân công, một người có thể làm lần lượt.

## 1. T2 • Thứ tự thực hiện

| Thứ tự | Việc đề xuất | Bằng chứng phải có sau sửa |
| --- | --- | --- |
| 1 · A | [T2-A01-1](completed/T2-A01-1.md) · [Đã thử](../testing/T2-A01-1.md) • chặn quay lại login khi admin có phiên, chuẩn hóa header | Video ngắn hoặc ảnh hai vai trò, đường dẫn sau tải lại và kết quả logout. |
| 2 · A | [T2-A01-2](completed/T2-A01-2.md) · [Đã thử](../testing/T2-A01-2.md) • lỗi PHP và Vue theo từng trường | Ca 3/4 và 5/6 ký tự, trống, sai mật khẩu, hai trạng thái user, tên giữ nguyên và mật khẩu đã xóa. |
| 3 · B | [T2-B03-1](completed/T2-B03-1.md) · [Đã thử](../testing/T2-B03-1.md) • No2 và No3 cùng luồng danh mục | Ảnh ba bước, lỗi trùng tại ô, ẩn/hiện, dữ liệu trước/sau preview và xóa, hủy thao tác. |
| 4 · C | [T2-C15-1](completed/T2-C15-1.md) · [Đã thử](../testing/T2-C15-1.md) • STT và hồi quy danh sách | Đủ 1–16 qua 2 trang hoặc 1 trang 20 dòng, ảnh hàng hết và kết quả tìm theo mô tả. |
| 5 · A/B/C | [OPS-002](completed/OPS-002.md) • tổng duyệt T2 | Kiểm thông báo lớp, SQL, phân công, nhánh đích, demo và câu trả lời vấn đáp. Chỉ nộp khi được giao. |

Làm lần lượt để giữ một việc đang thực hiện. Việc 2 định hình cách hiển thị lỗi dùng lại cho việc 3. Việc 4 không phụ thuộc thay đổi cơ sở dữ liệu. Không để việc gửi email ngoài đang chờ chặn T2.

### Quy trình tránh lẫn mốc

1. Xác nhận lại HEAD và trạng thái cây làm việc. Lưu riêng tài liệu kiểm toán trên nhánh phát triển khi được giao. Khi bắt đầu sửa T2, tạo nhánh sửa từ phiên bản main đã xác nhận, hiện là `ff0b094`. Giữ nguyên tag cũ. Bảng việc và bộ công cụ Agent mới nằm trên development/t5. Dùng chúng làm sổ theo dõi riêng, không trộn cả lịch sử nhánh đó vào bài nộp.
2. Với mỗi việc, viết ca tái hiện trước. Sửa trực tiếp trên nền T2, chỉ lấy phần cần thiết từ bản mới hơn. Đối chiếu diff với danh sách tệp của việc. Đưa từng sửa tương ứng sang nhánh phát triển sau khi rà xung đột. Không lấy nguyên Shop.vue, store.php hay Home.vue từ T5.
3. Trên T2 chạy lệnh kiểm tra của chính phiên bản T2, gồm `node scripts/check.mjs quick` và `node scripts/check.mjs full` trên stack riêng mới chỉ có SQL 01–02. Trước khi chạy, xác nhận API_URL và WEB_URL đều trỏ đúng stack. T2 chưa có cơ chế xác nhận DB thử như T5. Không chạy `finish full` ở T5 rồi gán kết quả đó cho T2.
4. Rà soát chéo khi quyền hoặc dữ liệu thay đổi. So `git diff --stat main...HEAD`, nội dung và từng commit. Bản nộp T2 không mang SQL 03–04, đăng ký, email, quản trị sản phẩm, giỏ, đơn, hồ sơ, báo cáo hay cron. Nhánh cũ chỉ có hook dự phòng. Phép thử `range main HEAD main` trên development/t5 phải bị chặn, không dùng để chứng nhận nhánh T2 cũ.
5. Khi phiên bản sửa được duyệt, ghi SHA mới và kết quả test đúng SHA. Chỉ phiên bản thực sự đã lên GitHub và có CI đạt mới được gọi là bản đã đẩy. Nếu phát hiện lỗi, dừng ghép và sửa trên nhánh riêng. Không di chuyển tag đã nộp, không ghi đè lịch sử.

### Kịch bản tổng duyệt T2

- **Khách** mở shop, tìm theo tên và mô tả, kiểm hàng hết, danh mục ẩn và đổi 10/20.
- **User** đăng nhập, xem Home, thử URL danh mục rồi đăng xuất. **Admin** mở Home, thử quay lại login, đối chiếu menu và đăng xuất. Dùng hồ sơ trình duyệt riêng.
- **Admin** thêm danh mục, kiểm tên trùng, sửa lại, lưu, tìm, thử hủy xóa, xóa trống và từ chối xóa danh mục có hàng. Kiểm số dòng qua MySQL thử.
- **Hồ sơ** gồm mã chạy được, SQL mẫu, bảng A/B/C, đường dẫn bản chính và demo các mục T2. Xác nhận lại hướng dẫn lớp trước khi nộp. Chưa xác nhận việc nộp trong lần kiểm toán này.

## 2. T4 • Hoàn thành nghiệp vụ và email

Dùng bản `db99b37` làm mốc đối chiếu cũ. Rà từng thay đổi từ T5 có liên quan đến T4, đặc biệt khi ghi giỏ và đơn sau khi tài khoản thay đổi. Chạy lại trên đúng ứng viên T4 với SQL 01–03. T5 đã thêm kiểm tra phiên lúc ghi và định dạng phút ở danh sách user. Không suy ra bản T4 có các thay đổi đó.

| Thứ tự | Phạm vi và sửa đổi | Điều kiện đóng |
| --- | --- | --- |
| 1 · A | No1 quên mật khẩu, No11–13. Tách lỗi theo ô, chặn user đã đăng nhập vào đăng ký, phân biệt token thiếu và hết hạn, chỉnh màn hoàn tất và nội dung thư. | Chạy thử khóa/mở, reset, lần 6 trong 10 phút, token dùng lại, thời hạn 24 giờ, đăng ký lại và lỗi SMTP. Với T4 dùng Home tạm nếu hồ sơ chưa có. |
| 2 · B | No4–7. Dùng lại cách báo lỗi ở T2. Bổ sung STT và thời gian cập nhật No5. Thống nhất bước xác nhận, giá, ảnh, xóa và ẩn. | So tồn 0/1/10/11, cận giá, ảnh mới/cũ, dọn tệp, danh mục ẩn ở mọi bước. Chặn xóa sản phẩm có đơn. |
| 3 · C | No15–17. Kiểm bộ lọc, giỏ, số lượng, thông báo hết hàng và lỗi tại ô giao nhận. Chốt cách xử lý khi kho giảm nhưng còn đủ. | Cả hai mua được khi còn đủ nếu thống nhất như vậy. Nếu yêu cầu xác nhận lại, báo đúng lý do. Giữ ca tranh chiếc cuối, đổi giá, thiếu kho nhiều dòng và rollback. |
| 4 · B/C | No8–9. Sửa thông báo ngày, sắp lịch sử theo thời gian rồi ID, kiểm gửi thư từng chuyển trạng thái. | Kiểm tổng tất cả trang loại hủy, ghi chú 255/256, trạng thái đầu/cuối, hủy và hoàn kho đúng một lần. |
| 5 · A/C | [T4-A12-1](active/T4-A12-1.md) và thư No9/11/17. Chốt với giảng viên việc chấp nhận hộp thử. Nếu cần gửi ngoài, dùng SMTP và hộp thư đã được phép. | Mở nguyên liên kết từ thư, ghi nhận người nhận đã che và kết quả. Kiểm thư sau giao, hoàn tất và hủy. Không lưu bí mật, không dùng địa chỉ thật trong dữ liệu mẫu. |
| 6 · Chung | So SQL 03 với đề, thêm DEFAULT 1 cho carts.quantity nếu bám đúng lược đồ. Ghi rõ khác biệt kiểu dữ liệu và quy trình nâng cấp. | Sao lưu, diễn tập trên bản sao mới lẫn bản nâng cấp, đối chiếu số dòng và mặc định. Nếu lỗi, dừng triển khai và khôi phục bản sao đã xác minh. Nộp SQL, checklist A/B/C và danh sách tồn theo đúng mốc. |

## 3. T5 • Hoàn thiện và nghiệm thu

1. A hoàn tất No14, chuyển user đang đăng nhập từ đăng ký đến hồ sơ, thử giữ và đổi ảnh, header và đổi mật khẩu. No10 đối soát độc lập doanh thu theo ngày hoàn tất, đơn theo ngày đặt, tháng trống, top 5 và tồn thấp.
2. C hoàn tất No18. Khi hủy từ danh sách, giữ trang và bộ lọc còn hợp lệ, cập nhật dòng hoặc bỏ khỏi bộ lọc. Dùng chung lịch sử đúng thứ tự với No9. Thử riêng hủy đơn mới của chính mình, hủy khi đã giao, và tranh chấp với admin.
3. Nghiệm thu trọn luồng từ sản phẩm tới báo cáo trên môi trường thử mới. Rà lại toàn bộ 18 mục và đóng từng ca còn mở bằng bằng chứng đúng phiên bản. Review chéo A xem C, B xem A, C xem B. Kèm SQL, hướng dẫn, tài khoản demo, checklist, kết quả, báo cáo và đóng góp. Demo online là nhu cầu riêng, không mặc định là điều kiện chấm.
4. Khi BB ổn định mới nghiệm thu 3 phần nâng cao. Kiểm hai biểu đồ khi đổi tháng, xác nhận hủy qua popup, thử batch giờ 0 mỗi giờ trên DB thử với dữ liệu mốc 23/24/25 giờ. Không cài lịch dọn dữ liệu trên máy thật trong lần rà này.

## 4. Hai câu vấn đáp để tự kiểm tra

1. Vì sao bộ Full chạy xanh nhưng vẫn có lỗi T2? Test ban đầu không kiểm tra admin quay lại login, vị trí lỗi trùng và số thứ tự xuyên trang.
2. Vì sao không được lấy toàn bộ T5 đưa vào T2? Bảng phân công chia hạn cộng dồn, cùng một màn hình có thể gồm yêu cầu đến hạn ở các mốc khác nhau.
