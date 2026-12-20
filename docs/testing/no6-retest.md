# No6 · Kế hoạch sửa và kiểm thử lại từ đầu

Ngày 20/12/2026. Áp dụng [ma trận](no6-matrix.md) trên từng ứng viên riêng. Dừng trước push vì T4 còn lỗi. Chưa thay mã nhánh T4, chưa đổi mốc nộp. Thứ tự dưới đây là đề xuất thực hiện tiếp, chưa mở các việc sửa.

| Bước | Ưu tiên | Nhánh | Hạng mục | Việc cần làm | Tiêu chí qua bước |
| --- | --- | --- | --- | --- | --- |
| 01 | P0 | Cả hai | Chốt ứng viên | Giữ nguyên mốc cũ. Tạo nhánh sửa từ db99b37, đưa quy trình kiểm tra và các bản sửa T2 phù hợp vào T4. Kiểm riêng các phần khác nhau giữa hai nhánh. | Ghi SHA gốc, thay đổi, phạm vi T4 và kết quả gate. Không nhập nguyên nhánh T5 vào T4. |
| 02 | P0 | T4 | No09 nhầm đơn | Viết test đỏ 09a trước. Gắn hộp xác nhận với ID, trạng thái và lượt tải. Xóa khi đổi URL. PHP khóa đơn, đối chiếu trạng thái mới nhất. | Giao, hoàn tất, hủy đều không phát POST nhầm. Thử A→B→A, 404, chờ router, nhấp đúp, hai admin và hoàn kho một lần. |
| 03 | P0 | T4 | No17 đổi chủ | Tạo ca A→B với giỏ giống nhau. Xóa địa chỉ, bản xem trước và biên nhận khi phiên đổi. Gắn phiên bản xác nhận với chủ giỏ phía PHP. | B không thấy địa chỉ A. Từ chối xác nhận cũ, DB không đổi. Giữ đúng kiểm tra giá, tồn, nội dung giỏ và giao dịch. |
| 04 | P0 | T4 | No01 và No16 | Tái hiện mất API phiên và thu hồi phiên trong khi giỏ chờ khóa. Nếu lỗi, đóng màn bảo vệ và khóa user để so lại trạng thái và phiên bản trước khi ghi. | Kiểm API trực tiếp và giao diện. Cả thêm, sửa, xóa bị từ chối sau thu hồi. Không đánh mất phiên khi chỉ đếm giỏ lỗi. |
| 05 | P1 | T4 | SQL và kiểm soát QA | Bổ sung DEFAULT 1, giữ CHECK, FK, UNIQUE. Sao lưu, thử nâng cấp và phục hồi trên bản sao. Kiểm tra marker QA cho cả hai đường trước khi ghi. | Schema mới và bản nâng cấp cùng đạt DB1, DB2. Từ chối nhầm DB. Không sửa seed để làm xanh test. |
| 06 | P2 | T4 | No15 vượt trang | Đưa bản sửa phân trang và bộ lọc tương thích về T4. Chuẩn hóa đầu vào, sửa URL, giới hạn một lượt tải lại, bỏ phản hồi cũ. | Chạy lại đủ 6 URL và bộ lọc nâng cao, lỗi mạng, thay đổi trong tab. Không còn 2/1. |
| 07 | P1 | T4 | Bù độ phủ | Chuyển từng ca còn thiếu đúng phạm vi, sửa bộ chọn theo HTML T4. Kiểm đặc biệt ảnh, đơn, cấp lại, lỗi SMTP và quyền. Tách phần riêng T5. | Mỗi dòng RÀ SOÁT hoặc CHƯA THỬ có kết quả thật. Ghi ca mới nếu phát hiện khác biệt. |
| 08 | P0 | Cả hai | Chạy lại từ đầu | Bắt đầu từ bản sao sạch từng SHA, project, cổng, DB, ảnh, log và Mailpit mới cho mỗi lượt. T4 SQL 01–03, T5 SQL 01–04. Kiểm seed và phạm vi trước khi ghi. | Lưu SHA, phiên bản công cụ, thời điểm, số ca, lệnh và log đã che. Không dùng lại DB của lần thất bại. |
| 09 | P0 | Cả hai | Nghiệm thu độc lập | Chạy quick, full, verify-checkpoint đúng mốc, các ca bổ sung và gate đúng nhánh. Review độc lập, chạy lại từ bước 08 khi có thay đổi. | Không còn lỗi, mọi ca áp dụng có bằng chứng. Thư thật chờ theo quyết định dùng Mailpit, báo riêng nếu cần xác nhận ngoài. |
| 10 | P1 | Cả hai | Điều kiện đẩy | Xác minh remote, diff, lịch sử, tài liệu và bí mật. Chỉ khi đạt điều kiện mới đẩy từng nhánh phát triển đúng SHA, kiểm Actions riêng. | CI đúng SHA đạt. Nếu CI lỗi, giữ trạng thái chưa phát hành, mở việc sửa và quay lại bước 08. Giữ nguyên main, tag và Classroom. |

## Cách tái hiện ưu tiên

1. No09 dùng Playwright giả lập danh sách và chi tiết hai đơn 11 và 22. Chặn POST trước khi thao tác. Mở xác nhận giao, hoàn tất hoặc hủy của 11, nhập ghi chú A, đổi URL sang 22, thử xác nhận. Quan sát body và ID. Trên T4 cả ba gửi ID 22 kèm ghi chú cũ. Không chạy phép thử này trên đơn thật.
2. No17 dùng hai phiên QA độc lập, cùng sản phẩm, lượng và địa chỉ. So sánh version trả về ở bước preview. Mô phỏng đổi A sang B trên giao diện rồi chuyển query trong tab. Kiểm ô địa chỉ, tiêu đề và biên nhận. Trên T4 hai version trùng và địa chỉ A còn hiện dưới tên B. Chưa thực hiện đặt chéo trên T4. Khi kiểm tra sau sửa, dùng DB riêng và xác nhận trả 409 cùng trạng thái DB không đổi khi gửi xác nhận sai chủ.
3. SQL đối chiếu `SHOW COLUMNS FROM carts LIKE 'quantity'` và insert trong giao dịch thử rồi rollback. No15 trên seed mở `/#/?q=Ivory&page=2`, `/#/?page=999`, `/#/?q=KhongTonTai&page=9`, `/#/?per_page=20&page=8`. Thêm hai đối chứng `/#/?q=Ivory&page=1` và `/#/?page=2`. So URL, STT, dòng kết quả, bộ lọc và số lượt hiệu chỉnh.
4. No01 và No16 chỉ là rủi ro đã đọc thấy trên T4. Ngắt session.php khi vào trang có quyền, thử riêng lỗi đếm giỏ. Khi thử giỏ, quan sát transaction giữ khóa user bằng performance_schema rồi mới thu hồi phiên. So giỏ qua phiên mới. Ghi rõ nếu không quan sát được khóa, tránh kết luận từ độ trễ.

## Quy trình lặp cho mỗi ứng viên

Tại lần kiểm tra này, remote chỉ có backup, main và release/t2.2 tại 359a7e4. T4 cũ thiếu submission.txt, T5 khai báo T2. Gate đối với nhánh phát triển và gate vào main có mục đích khác nhau. Không tự đổi mốc, không lấy kết quả kiểm 0 commit lịch sử của T4 làm bằng chứng cho phép phát hành.

- Đưa từng sửa vào một kế hoạch đang làm theo PLANS.md. Chạy ca tái hiện trước, sửa, chạy lại ca đó, review phân quyền và transaction, đóng bằng full, commit qua hook. Phân biệt các phần T4 dùng chung với T5 và các phần chỉ thuộc T5. Nếu phải sửa mã T5, cũng mở việc riêng. Không dùng fast-forward lên main vì hai nhánh tách trước bản T2.2.
- Khởi tạo bản sao mới từ SHA đã chốt. Theo [README](../../README.md) và [QA Windows](windows.md), cài theo lockfile của chính nhánh. Xác minh project, cổng loopback, volume mới và người dùng MySQL thử. T4 kỳ vọng 17 sản phẩm, 0 đơn. T5 kỳ vọng 17 sản phẩm, 32 đơn. Cả hai có giỏ trống và Mailpit trống. Kiểm tra API trực tiếp và qua Vue, SMTP nội bộ rồi mới đặt TEST_DB=isolated. Dừng nếu bất kỳ dấu hiệu nào trỏ vào demo.
- Sau khi T4 có quy trình tương thích, chạy khối lệnh dưới trên mỗi nhánh trong terminal QA tương ứng. Đặt các biến PowerShell theo đúng ứng viên, kiểm tra mã thoát sau mỗi lệnh. Mốc lịch sử ban đầu phải là SHA đã kiểm chứng, không dịch mốc để bỏ qua commit lỗi.

```powershell
node scripts/task.mjs list
node scripts/check.mjs quick
node scripts/check.mjs full
node scripts/verify-checkpoint.mjs $moc
node scripts/gate.mjs range $shaGoc HEAD $nhanhDich
git diff --check $shaGoc HEAD
git status -sb
```

- Chạy thêm ca ngoài full trên các stack mới phù hợp. Đối chiếu API thật với các mock điều hướng, thử Mailpit và SMTP lỗi ở hai stack khác nhau. Đối chiếu đơn, tồn, giỏ, lịch sử, quyền và ảnh trước/sau. Chạy lại Firefox, Chromium 390/1280 px, ca tranh chấp giỏ và đơn, batch trên T5. Ghi kết quả đã che dữ liệu vào bản sao ma trận cho từng SHA. Dừng stack QA theo project, không xóa volume.
- Kiểm tra độc lập bởi code_reviewer và qa_tester, rà scope, lịch sử, dữ liệu nhạy cảm và đóng mọi lỗi. Nếu còn lỗi, mở việc mới, làm lại từ stack sạch cho cả hai bản trước khi cân nhắc đẩy. Mailpit chỉ xác nhận gửi nội bộ. Giữ T4-A12-1 chờ như đã thống nhất. CI của SHA mới chỉ kiểm được sau khi đẩy nhánh. Không đổi main, tag hoặc nộp Classroom theo kế hoạch này.
