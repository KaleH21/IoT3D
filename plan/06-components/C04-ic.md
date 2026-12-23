# C04 · IC và thiết bị đo

[Chỉ mục](README.md) · M04–M05 · Phụ thuộc **C03** · [Phiếu nghiệm thu](phieu.md)

**Đích** — Người học lắp IC theo đúng kiểu vỏ, chạy mạch rồi kiểm tra kết quả bằng dụng cụ trên bàn. Dùng trace độc lập trong test làm tham chiếu cho cả IC và dụng cụ.

## Phạm vi theo ID trong danh mục · 17 mục

| Lô | ID cần xử lý | Chi tiết 3D cần đối chiếu | Phép thử đặc trưng |
|---|---|---|---|
| C04-1 | `multimeter`, `oscilloscope`, `logic-analyzer`, `signal-generator` | Mặt số, núm thang đo, cổng, kẹp và đầu dò đúng màu lẫn nhãn | Dùng nguồn chuẩn và xung đã biết, thử sai tham chiếu, đổi trigger và thang đo |
| C04-2 | `74hc00`, `74hc04`, `74hc08`, `74hc32`, `74hc86` | Rãnh vỏ, chân 1, mép gập và chữ khắc | Thử bảng chân trị, hở đầu vào và mất nguồn |
| C04-3 | `74hc595`, `74hc165` | Phân biệt mã in trên vỏ tương tự | Đổi thứ tự bit, cạnh clock và tín hiệu chốt/nạp |
| C04-4 | `pcf8574`, `mcp23017`, `ads1115` | Phân biệt IC trần với bo chuyển chân, pad địa chỉ | Đổi địa chỉ, thử hai thiết bị, xác minh dữ liệu đọc lại |
| C04-5 | `ne555`, `lm358`, `lm393` | Kiểu vỏ, chân nguồn và vị trí adapter | So chu kỳ, độ lợi hoặc ngưỡng theo mạch thử của từng IC |

**23/12/2026** · [Phiếu C04](../../docs/evidence/C04.md). 13 IC của C04-2 đến C04-5 đã chạy ở mức L3 trên bảng đo và với ESP32. Bốn dụng cụ C04-1 dùng được trong bảng đo nhưng chưa có thân 3D. Chưa đo mẫu thật.

## Thứ tự triển khai

- [x] Làm đầu dò thụ động, bộ phát và lưu mẫu theo đồng hồ ảo trước. Phép đo lưu tên nút, điểm tham chiếu, thang, đơn vị, nhịp lấy mẫu và thời gian. Dùng thang đo có giới hạn, chỉ báo khi vượt thang. Nêu rõ tải của đầu dò được mô hình đến đâu.
- [ ] Tạo bộ sinh hình học cho DIP, SOIC, TSSOP, QFN theo bản vẽ từng mã. Đánh số theo hướng đã kiểm tra. Thử DIP bắc qua rãnh. Vỏ dán cần adapter hoặc PCB phù hợp mới cắm được. Chọn chân từ bảng khi khuất dưới thân, không làm chân chìm biến thành chân cắm nổi.
- [x] Tách hành vi chip, nguồn, sơ đồ chân của vỏ và sơ đồ breakout. Cùng một họ có thể tái sử dụng bảng chân trị, nhưng mức logic, trễ và chân kích hoạt cần chứng cứ riêng. Phân biệt ngõ ra trở kháng cao, thả nổi, xung đột với mức 0.
- [x] Thử IC số từ cổng đơn đến chuỗi dịch, IC giao tiếp qua giao dịch có địa chỉ, sau đó IC analog. Kiểm tra vòng phản hồi, reset và IC thiếu nguồn. Cho phép giới hạn tập thanh ghi, trả chẩn đoán khi truy cập ngoài tập.
- [x] Tạo ba dự án lắp tự do gồm bảng chân trị có LED, chuỗi dịch điều khiển đèn và mạch định thời có đầu dò. Lưu sơ đồ chân, BOM, đồ thị, cách chỉnh và ca cố ý lắp sai.

**Điều kiện qua** — So toàn bộ tổ hợp của từng cổng được hỗ trợ. Với phần tử có nhớ, so dấu thời gian và trạng thái qua chuỗi sự kiện. Thử một mạch khi không gắn và khi gắn đầu dò lý tưởng, kết quả phải như nhau. Đổi tốc độ quét chỉ thay cách xem. Xuất CSV rồi đối chiếu với dữ liệu tham chiếu.

Tiếp theo trong tài liệu · [C05 · Cảm biến, hiển thị và âm thanh](C05-cam-bien.md)
