# M00 · Nền tảng và thử nghiệm runtime

Đọc [quy ước](../../AGENTS.md), [prompt chính](../../PROMPT_IOTLAB_3D.md), [tài liệu liên quan](../../docs/runtime.md) và [nhật ký](../../STATUS.md). Xem mã và bằng chứng thực tế trước khi sửa.

**Phạm vi chính** — apps/web, packages/runtime, tools/quality, .github/workflows.

## Triển khai

Khởi tạo React + Vite ngay trong apps/web, router, strict, bundling Worker/WASM, UI tiếng Việt mở được từ một bản clone mới. Bổ sung lint, test, typecheck, build, dev và lockfile. Giữ lệnh kiểm thử nền. Dùng local assets để không phụ thuộc CDN.

Chứng minh bản MicroPython đã chọn thực thi biểu thức và vòng lặp trong Worker. Ghi rõ cách thay sleep_ms, nhận input giữa hai lần ngủ, hủy chương trình không nhường quyền và giới hạn cầu nối host. Nếu build không hỗ trợ, ghi thử nghiệm thất bại và đổi giải pháp triển khai trước M03.

## Nghiệm thu

Tải app sạch, không có lỗi console. Một đoạn tính toán in 42. Dừng vòng lặp bận và chạy lại phép tính. Kiểm tra bằng trình duyệt thật. Không chấp nhận kết quả do JS trả sẵn.

Ghi lệnh, kết quả thật, đường dẫn bằng chứng và giới hạn theo [mẫu báo cáo](../../templates/evidence.md). Chạy kiểm tra hồi quy, cập nhật trạng thái và tiếp tục theo phạm vi phiên làm việc.
