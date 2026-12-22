# M08 · Firmware và tùy chọn phần cứng

Đọc [quy ước](../../AGENTS.md), [prompt chính](../../PROMPT_IOTLAB_3D.md), [tài liệu liên quan](../../docs/platform.md) và [nhật ký](../../STATUS.md). Xem mã và bằng chứng thực tế trước khi sửa.

**Phạm vi chính** — apps/compiler-service, packages/runtime, apps/web/src/features/hardware, infrastructure.

## Triển khai

Tạo hai đường riêng. MicroPython xuất source và thư viện khóa phiên bản. Arduino C++ xuất sketch, cấu hình board và build cô lập. Trả log có số dòng và artifact đúng revision. Chặn tùy ý chọn lệnh hay tham số máy chủ.

Thử bridge mô phỏng firmware trên board cụ thể. Yêu cầu một vòng GPIO output và input phản hồi từ mạch. Nếu chỉ build được, UI ghi “Chỉ biên dịch”. Tạo luồng kết nối tùy chọn có kiểm tra thiết bị, xác nhận thao tác ghi, xử lý hủy và ngắt kết nối.

## Nghiệm thu

Build sketch hợp lệ và lỗi, timeout, hủy job, xác minh tách tài khoản. Kiểm tra UI không hỗ trợ Web Serial và từ chối quyền. Đánh dấu chưa kiểm chứng thiết bị thật nếu không có thiết bị hoặc quyền thử.

Ghi lệnh, kết quả thật, đường dẫn bằng chứng và giới hạn theo [mẫu báo cáo](../../templates/evidence.md). Chạy kiểm tra hồi quy, cập nhật trạng thái và tiếp tục theo phạm vi phiên làm việc.
