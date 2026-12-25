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
