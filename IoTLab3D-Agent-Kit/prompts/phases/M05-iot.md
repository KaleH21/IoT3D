# M05 · Môi trường và IoT

Đọc [quy ước](../../AGENTS.md), [prompt chính](../../PROMPT_IOTLAB_3D.md), [tài liệu liên quan](../../docs/runtime.md) và [nhật ký](../../STATUS.md). Xem mã và bằng chứng thực tế trước khi sửa.

**Phạm vi chính** — packages/protocols, packages/runtime, packages/catalog, apps/web/src/features/simulation.

## Triển khai

Tách mỗi bo thành một runtime có ID và chương trình riêng. Chạy theo đồng hồ chung, quy định thứ tự khi có sự kiện đồng thời. Xây MQTT ảo phạm vi dự án, công cụ xem topic và payload, lựa chọn mất mạng và seed. Mở rộng UART, SPI, I²C theo ma trận đã công bố.

Thực hiện bài nhà kính. Bo A đo nhiệt độ, gửi dữ liệu, bo B nhận và điều khiển quạt mô phỏng qua driver. Cấu hình ngưỡng trong code, có hysteresis. Kiểm tra lưu và khôi phục trạng thái soạn thảo. Bổ sung công cụ tạo và kiểm tra lô catalog tiếp theo, mở rộng theo từng nhóm có test.

## Nghiệm thu

Hai dự án cùng topic không nhận lẫn. Thay nhiệt độ, đổi ngưỡng trong code, rút nguồn, ngắt broker rồi phục hồi. Kiểm tra dạng sóng và lỗi địa chỉ bus. Công bố giao thức, lệnh, tốc độ hoặc timing chưa được mô hình hóa.

Ghi lệnh, kết quả thật, đường dẫn bằng chứng và giới hạn theo [mẫu báo cáo](../../templates/evidence.md). Chạy kiểm tra hồi quy, cập nhật trạng thái và tiếp tục theo phạm vi phiên làm việc.
