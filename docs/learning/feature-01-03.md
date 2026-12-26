# Nordic · Tự thử FEATURE-01 đến FEATURE-03

Dùng bản mẫu mới 01–06 với Mailpit theo [README](../../README.md). Thử trên môi trường riêng, chưa có đơn mới. Mọi số dưới đây là số minh họa. Lưu đơn thay đổi kho và gửi thư vào Mailpit. Không dùng hộp thư thật khi chạy bộ kiểm thử.

## FEATURE-01 · Chọn trang phục theo nhiệt độ

Tại No15, tìm Ivory ở 18 °C, tải lại rồi đổi sang 19 °C. Lần đầu có một kết quả. Lần sau không có. Bấm **Xem lại** để thoát trạng thái rỗng. Trong No07 thử đặt hai đầu khoảng của Siena lần lượt là 17 và 16. Bước xác nhận phải báo lỗi, chưa ghi dữ liệu.

Vue lưu bộ lọc trong URL, PHP kiểm tra số nguyên và MySQL so sánh bằng BETWEEN trước khi đếm, phân trang. Khoảng trống mang nghĩa chưa có gợi ý. Dữ liệu nhiệt độ do quản trị viên đặt cho từng mẫu, không dựa vào vị trí người mua.

1. Vì sao 0 °C phải được gửi lên API dù giá trị 0 có thể được coi là sai trong điều kiện JavaScript?
2. Nếu Vue tự lọc 10 sản phẩm sau khi nhận một trang, tổng số kết quả và số trang có còn chính xác không?

## FEATURE-02 · Phân bổ kho theo cỡ

Mở No07 cho Siena trong hai tab admin. Cả hai cùng thấy S=2, M=5, L=5, XL=2. Tab đầu đổi M=6, L=4 rồi lưu. Tab thứ hai thử lưu dữ liệu cũ. Mong đợi phản hồi 409. Tải lại tab thứ hai và trả M, L về 5 trước khi thử phần sau. Để thử cỡ số, mở Sneaker Caramel rồi chọn 42.

PHP tính lại tổng từ từng dòng, khóa sản phẩm rồi so sánh với original_sizes và original_quantity trước khi lưu. Lúc hủy có thể hoàn thêm hàng sau khi admin vừa nhập tới giới hạn. Bản ghi gốc vì vậy cần đọc được cả tồn trên 99.999 để người quản trị có thể điều chỉnh giảm.

1. Khi hai kho đều có tổng 14, dữ liệu nào giúp phát hiện M và L đã đổi?
2. Vì sao cỡ hết hàng nên giữ dòng tồn 0 khi còn đơn đang giao?

## FEATURE-03 · Mua, hủy và báo cáo

Thêm M và L của Siena, mỗi cỡ một chiếc. Tăng riêng M rồi giảm lại. No16 và No17 phải có hai dòng. Đặt đơn, xem thư xác nhận trong Mailpit và chi tiết No18. Khi còn mới, hủy một lần. Tồn M và L phải về 5. Đặt lại rồi dùng admin chuyển đơn sang đang giao và đã giao ở No09. Tại No10 chọn kỳ chứa ngày giao thành công và mở **Doanh thu và tồn kho theo cỡ**. M và L mỗi dòng đã bán 1, còn 4. Đơn đã hủy không tính doanh thu.

Giỏ nhận diện một dòng bằng người mua, sản phẩm và cỡ. Xác nhận chỉ là ảnh chụp thông tin, chưa giữ hàng. PHP kiểm tra lại trong transaction, ghi cỡ vào chi tiết đơn và cập nhật hai mức tồn. Nếu ghi lịch sử thất bại, toàn bộ thay đổi được hoàn tác. Lỗi SMTP sau commit không tự tạo đơn khác. Chỉ giao dịch đổi được trạng thái sang hủy mới hoàn tồn.

1. Vì sao hai người có thể cùng xác nhận mua chiếc cuối nhưng chỉ một người đặt thành công?
2. Vì sao phải lưu cỡ tại thời điểm bán thay vì suy ra từ danh sách cỡ hiện tại?

## Bằng chứng kiểm thử

- Playwright trong `temperature.spec.js`, `variants.spec.js` và `t5.spec.js` kiểm danh sách công khai, xem trước, hai dòng giỏ cùng mẫu và bảng báo cáo.
- `node tests/api/variants.mjs` trên stack riêng mới kiểm tra hai phiên mua cỡ S cuối của Milano, tranh chấp hủy, biên hoàn tồn 100.000, thư và báo cáo. Đối chiếu trực tiếp MySQL sau kiểm thử không có sản phẩm nào lệch tổng giữa products và product_sizes.
- `tests/api/checkout-failure.php` ép lỗi bằng bảng tạm trong phiên QA. `tests/api/report-period.php` kiểm các khoảng tháng. `tests/api/upgrade-t5.mjs` dùng bản sao để kiểm tra nâng cấp và phục hồi. Xem [hướng dẫn kiểm thử](../testing/windows.md) và [quy trình nâng cấp](../architecture/upgrades.md).
