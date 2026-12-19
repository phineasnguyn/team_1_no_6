# No10 · Kỳ hiển thị và cách nạp biểu đồ

Ngày 19/12/2026, nhánh phát triển T5.

## Kỳ nhập và kỳ đã tải

Nhãn ngay trên KPI lấy tháng đầu và cuối từ `months` trong cùng phản hồi với biểu đồ và bảng. Ô nhập là kỳ đang soạn. Nhập dở, chọn quá 24 tháng hoặc gặp lỗi mạng vẫn giữ nhãn và dữ liệu đã tải. Mỗi lần bấm Xem có số thứ tự. Chỉ phản hồi của lần gửi gần nhất được thay số liệu, thông báo lỗi và trạng thái tải.

Số đơn và tỷ lệ hủy theo ngày đặt. Doanh thu, bình quân và top 5 theo thời điểm hoàn tất. Đơn cần xử lý và tồn kho phản ánh hiện trạng. Ví dụ đơn đặt tháng 11 và hoàn tất tháng 12 tăng số đơn tháng 11 và doanh thu tháng 12.

## Chart.js

Đề nêu Chart.js 4.4.1 từ cdnjs. Dự án giữ cùng phiên bản qua npm và khóa trong package-lock.json. Vite đóng gói thư viện cùng trang báo cáo để khi trình diễn không cần kết nối CDN và không phụ thuộc biến toàn cục. Lần cài gói vẫn cần mạng hoặc bộ nhớ đệm. Đây là khác biệt về cách nạp thư viện cần ghi rõ khi đối chiếu đề.

[ReportChart.vue](../../final-frontend/src/components/ReportChart.vue) hủy biểu đồ trước khi vẽ lại và khi rời màn hình. Duy trì biểu đồ cột doanh thu theo triệu đồng, đường số đơn và bảng số liệu tháng.

## Kiểm tra

Trên [QA Docker riêng](../testing/windows.md) có dữ liệu 01–04 và Mailpit, kiểm tra đích trước khi đặt TEST_DB. Từ gốc dự án dùng PowerShell với đúng Compose project.

```powershell
Get-Content -Raw tests/api/report-period.php | docker compose exec -T -e TEST_DB=isolated api php
```

Ca này chỉ đọc, so kết quả model với các truy vấn SQL độc lập. Chạy trên dữ liệu ổn định. Playwright trong `final-frontend/tests/t5.spec.js` kiểm tra màn hình và cố ý trì hoãn một phản hồi để thử hai lần gửi liên tiếp.
