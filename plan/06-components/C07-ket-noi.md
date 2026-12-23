# C07 · Truyền thông và IoT

[Chỉ mục](README.md) · M05 · Phụ thuộc **C05, hỗ trợ đa bo C06** · [Phiếu nghiệm thu](phieu.md)

**Đích** — Một trạm cảm biến và một trạm hiển thị tương tác trong cùng dự án. Cả hai chạy cục bộ, có thể kiểm tra đường đi của từng bản tin và tái hiện lỗi.

## Phạm vi theo ID trong danh mục · 10 mục

| Lô | ID cần xử lý | Chi tiết 3D cần đối chiếu | Phép thử đặc trưng |
|---|---|---|---|
| C07-1 | `hc-05`, `nrf24l01`, `sx1278`, `neo-6m` | Đầu anten, đường viền PCB, vùng giữ trống, chip và đèn báo | Đổi kênh hoặc dữ liệu định vị giả lập, thử mất gói và timeout |
| C07-2 | `rc522`, `pn532` | Vòng anten, vùng đọc, nút hoặc jumper chọn chế độ | Đưa thẻ giả lập vào và ra khỏi vùng đọc, thử chọn sai bus |
| C07-3 | `rs485-module`, `ethernet-w5500`, `can-mcp2515` | Đầu cọc, cổng mạng, biến áp và jumper theo mẫu | Ngắt đường truyền, sai cấu hình rồi phục hồi, đối chiếu khung |
| C07-4 | `virtual-mqtt-broker` | Dịch vụ ảo dùng bảng trạng thái và luồng bản tin, không gắn chân vật lý | Kiểm tra subscribe, publish, ngắt kết nối và cách ly dự án |

## Hợp đồng liên lạc

23/12/2026 · [C07-4](../../docs/evidence/M05.md) đã có nhiều chủ đề, mất gói theo seed, đọc theo thời gian mô phỏng, bộ lọc và tải nhật ký. Chưa mô phỏng độ trễ đường truyền, gói MQTT chuẩn hoặc module mạng vật lý.

1. [ ] Tách bốn lớp trong trace gồm chân và bus của bo, lệnh module, kênh truyền ảo và nội dung ứng dụng. Ghi ID dự án, ID thiết bị, thời gian ảo, hướng, mã lỗi. Dùng cùng sự kiện khi hiển thị dashboard và chấm bài.
2. [ ] Làm UART, SPI, I²C tương ứng từng module, sau đó mô hình khung và kênh. Tách RS485 với Modbus, bộ điều khiển CAN với phần thu phát. Ghi rõ khi chỉ hỗ trợ trao đổi gói, chưa mô phỏng sóng, anten hoặc chất lượng tín hiệu vật lý.
3. [ ] Mở rộng [nhà kính](../../packages/protocols/greenhouse.ts) thành kịch bản hai thiết bị có địa chỉ và topic độc lập. Phân biệt biến đổi tại nguồn, lần gửi, lần nhận và trạng thái hiển thị cuối. Cho cấu hình trễ, rớt gói, gián đoạn, phục hồi theo seed.
4. [ ] Tạo bảng tin tiếng Việt, lọc theo thiết bị, xem payload dạng dữ liệu trơ và xuất trace. Đặt giới hạn hàng đợi, kích thước và thời gian. Không kết nối mạng thật hay yêu cầu thông tin đăng nhập trong bài cơ bản.

**Điều kiện qua** — Chạy hai dự án dùng cùng tên topic. Tắt một bộ phát, gây mất kết nối, khởi động lại, đổi kênh và kiểm tra dữ liệu không lẫn hoặc được ghi nhận là mới khi đã cũ. Phát lại cùng seed cho cùng thứ tự và nội dung. Tách riêng kết quả bài chức năng, khung giao thức và lớp vật lý.

Tiếp theo trong tài liệu · [C08 · Động cơ, robot, xe và drone](C08-co-dien.md)
