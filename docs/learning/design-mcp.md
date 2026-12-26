# AI-04 · Tìm mẫu thiết kế cho The Winter Prince

Dùng [Curated](https://curated.design/mcp/) để tìm bố cục và [21st](https://21st.dev/docs/connect) để đối chiếu mẫu giao diện. Chỉ cung cấp từ khóa chung như “minimal Nordic apparel catalog natural light knitwear”. Không chuyển tài liệu lớp học, mã dự án, ảnh kiểm thử, tài khoản, URL nội bộ hay nội dung trò chuyện vào dịch vụ.

## Phân tách luồng công việc

1. Mở Antigravity CLI trong thư mục thiết kế riêng. Chỉ tra cứu tài liệu công khai. Tránh mở khóa trả phí, xuất bản, xóa hoặc ghi sở thích tài khoản khi chưa được giao. Các giới hạn này là quy tắc sử dụng, không phải quyền chỉ đọc do máy chủ thực thi.
2. Ghi nhận đường dẫn công khai, điểm đáng học và lý do chọn hoặc loại. Không sao chép nguyên mẫu hoặc cài mã ngoài. Giữ Vue 3, nền ngà và xanh thông, nhãn vải và thao tác mua nhanh. Giữ đủ trường, quyền và trạng thái của No6.
3. Tóm tắt thành yêu cầu có tiêu chí quan sát được. Giao một tệp qua [no6-handoff](../../.agents/skills/no6-handoff/SKILL.md). Lệnh giao mã khởi động ở thư mục tạm và không tự truyền cấu hình MCP của thư mục thiết kế.
4. Thử ở 390 và 1440 px, đo tràn trang và thời gian hiển thị, so ảnh trước và sau. Chỉ tích hợp sau review. Với hiệu ứng, thử cả chế độ giảm chuyển động.

[Recent](https://recent.design/) và [OriginKit](https://www.originkit.dev/) được dùng qua web để tham khảo thương hiệu và chuyển động. [ThreeUI MCP](https://threeui.com/mcp) yêu cầu gói riêng. Không kích hoạt gói trả phí hay đăng ký tài khoản mới trong tác vụ này.

## Thiết lập trên Windows

Từ gốc worktree, dùng PowerShell. Thư mục đích nằm ngoài repo và không chứa mã nguồn. Chỉ tạo cấu hình mới nếu chưa có. Không ghi đè cấu hình riêng, không thay đổi máy chủ MCP toàn cục.

```powershell
$agy = Join-Path $env:LOCALAPPDATA 'agy/bin/agy.exe'
$design = Join-Path $env:LOCALAPPDATA 'WinterPrinceTools/No6-AI/design'
$config = Join-Path $design '.agents/mcp_config.json'
[void][IO.Directory]::CreateDirectory((Split-Path $config))
if (-not (Test-Path -LiteralPath $config)) {
    [IO.File]::Copy((Resolve-Path 'scripts/design-mcp.json').Path, $config, $false)
}
$env:NO6_DESIGN_CONFIG=$config
try {
    node --test tests/agents/design-mcp.test.mjs
    if ($LASTEXITCODE -ne 0) { throw 'Dừng trước khi đăng nhập. Kiểm tra cấu hình mẫu và tệp đích.' }
} finally {
    Remove-Item Env:NO6_DESIGN_CONFIG -ErrorAction SilentlyContinue
}
Push-Location $design
try { & $agy } finally { Pop-Location }
```

Lần đầu chạy có thể cần chọn giao diện và xác nhận thư mục. Khi CLI đã mở, gõ `/mcp` rồi nhấn Enter để xem bảng máy chủ. Trên phiên bản 1.6.4, truyền `-i` có thể gửi nội dung cho model như một câu hỏi. Chỉ xác nhận thư mục đang dùng sau khi kiểm tra đúng đường dẫn. Chỉ khi chưa thấy `[Authed]`, chọn tên máy chủ, Enter, chọn Authenticate, Enter. Thực hiện OAuth bằng tài khoản của mình. Nếu cần mã, chỉ dán mã trong CLI. Không chép vào Git hoặc chat. Xem [hướng dẫn MCP của Google](https://antigravity.google/docs/mcp/).

## Cách tự kiểm chứng

- Chạy `node --test tests/agents/design-mcp.test.mjs`. Test từ chối URL sai, lệnh cục bộ và mọi thuộc tính ngoài cấu hình mẫu, kể cả header chứa khóa. Đây là phép kiểm tra ngoại tuyến.
- Trong thư mục riêng kiểm tra trạng thái kết nối bằng `/mcp`. Lệnh `agy mcp list` đọc cấu hình toàn cục nên không đủ để xác minh kết nối theo thư mục.
- Trong bảng MCP, kiểm tra riêng `curated` và `twentyfirst`. Cả hai phải có dấu kết nối, `[Authed]` và danh sách công cụ.
- Đóng bảng bằng Esc. Yêu cầu Antigravity chỉ gọi `curated.list_facets` một lần và `twentyfirst.find` một lần với từ khóa công khai `product card`. Yêu cầu trả tên một mục và tiêu đề một kết quả. Không dùng thao tác ghi, tài nguyên có phí hoặc công cụ khác.
- Kiểm tra từng lượt gọi có dữ liệu trả về và không có lỗi xác thực. Với `--output-format stream-json`, xem sự kiện `step_update` của `call_mcp_tool` ở trạng thái `DONE`, đối chiếu `tool_info` tại máy. Không ghi log thô vào Git. Mã thoát 0 của CLI chưa đủ chứng minh cả hai máy chủ phản hồi.
- Để dừng dùng, chọn Sign Out trong bảng MCP của dịch vụ rồi thu hồi quyền trong tài khoản nếu cần. Đóng phiên và đổi tên tệp cấu hình riêng nếu muốn ngừng nạp hai máy chủ. Không xóa cấu hình toàn cục.

Câu hỏi tự kiểm tra

1. Vì sao test cấu hình đạt vẫn có thể gặp 401 khi tìm mẫu?
2. Khi chuyển từ thiết kế sang viết mã, thông tin nào cần đi qua phiếu giao việc và thông tin nào phải giữ trên máy?
