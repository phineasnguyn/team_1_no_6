# Antigravity CLI trên Windows

Codex điều phối và nghiệm thu. Antigravity viết mã chính và sửa lại theo review. Chỉ làm việc trên nhánh và worktree đã xác minh. Các lệnh dưới dùng PowerShell. Không lưu khóa, mã đăng nhập, ảnh lớp học hay bản ghi hội thoại vào Git.

## AI-01 · Xác nhận công cụ

Dùng [bộ cài Google](https://antigravity.google/docs/getting-started/?platform=windows). Kiểm tra nguồn, checksum của bộ cài và chữ ký tệp thực thi. Mở terminal mới nếu PATH chưa nhận lệnh. Để tự kiểm tra trong phiên cũ, chạy

```powershell
$agy = Join-Path $env:LOCALAPPDATA 'agy/bin/agy.exe'
(Get-AuthenticodeSignature $agy).Status
& $agy --version
& $agy login --status
& $agy usage
& $agy models
```

Nếu chưa đăng nhập, chủ tài khoản tự chạy `& $agy login` và xác nhận trên trình duyệt. Không chuyển OAuth qua chat. Xác minh hạn mức trước khi giao, dừng nếu yêu cầu mua thêm tín dụng. Mã model phải lấy từ CLI đang chạy. Gemini Carbon Medium là lựa chọn đầu cho công việc nhiều tệp. Các model khác chỉ dùng khi cần.

Thử tại thư mục mới trống ngoài repo, dùng dữ liệu giả và [chế độ headless](https://antigravity.google/docs/cli/headless/).

```powershell
$probe = & $agy -p 'Only return the sum of 0,2,2,1. No tools or files.' --mode plan --model gemini-4-carbon-medium --output-format json --print-timeout 90s | ConvertFrom-Json
if ($LASTEXITCODE -ne 0 -or $probe.status -ne 'SUCCESS' -or $probe.response.Trim() -ne '5') { throw 'Kiểm tra lại CLI' }
```

Kiểm tra cả nội dung, mã thoát và thư mục sau lệnh. Plan là yêu cầu lập kế hoạch, không phải vùng cách ly. Trong CLI 1.6.4, tùy chọn tắt mở rộng slash command làm mất hiệu lực mode plan. Không ghép hai cờ đó.

Tự giải thích vì sao cần kiểm tra giá trị sau khi nhận SUCCESS và vì sao hạn mức phải đọc lại ở mỗi thời điểm.

## AI-02 · Giao một tệp mã qua CLI

Tại gốc worktree, thay mã và đường dẫn dưới đây bằng tệp thực sự thuộc phạm vi đang làm. Ví dụ minh họa một bài tập trên dữ liệu giả.

```powershell
$brief = 'Write a pure JS function sumStock accepting an array of nonnegative integers. No external dependencies.'
$brief | node scripts/agy-task.mjs OPS-023 scripts/agy-task.mjs
# Sau khi đã kiểm tra phạm vi, nội dung và hạn mức
$brief | node scripts/agy-task.mjs OPS-023 scripts/agy-task.mjs --send
```

Đọc kết quả như đề xuất chưa tin cậy. Đích trong ví dụ chỉ là minh họa kiểm tra phạm vi lúc OPS-023 còn mở. Không chép hàm minh họa vào công cụ. Không có task doing thì cả hai lệnh đều phải từ chối. Chạy `node --test tests/agents/agy-task.test.mjs` để kiểm tra quy tắc ngoại tuyến.

Công cụ chỉ gửi tệp đích dạng tên và phần mô tả đã chọn kèm chỉ dẫn đầu ra. Không tự tải nội dung tệp. Chỉ nhập mô tả đã rà, dùng dữ liệu giả. Không nhập khóa, đường dẫn máy, email, tài liệu lớp, đoạn mã riêng hoặc dữ liệu thật. Bộ lọc chỉ bắt một số mẫu rõ ràng. Đối số của tiến trình có thể xuất hiện trong công cụ chẩn đoán máy.

Thư mục làm việc tạm giúp giảm ngữ cảnh, không cô lập hệ điều hành. Phiên CLI thừa hưởng thiết lập, quyền và MCP đang có trên máy. Không bật bỏ qua quyền. Không sử dụng nếu có công cụ hoặc hook không tin cậy. Kiểm tra cả đề xuất, HEAD và diff trước khi tích hợp. Chạy lại test theo task. Chủ động xóa bản nháp cục bộ khi không cần.

Tự giải thích vì sao cần tách bước tạo mã khỏi bước chạy mã và vì sao cần kiểm tra lại phạm vi sau khi AI trả lời.
