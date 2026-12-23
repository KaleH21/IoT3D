# 03 · Lý thuyết, linh kiện và IoT

## P0 · Học ngay trên mạch

- [x] Bấm thẻ linh kiện hoặc dòng trên bàn để đọc khái niệm, đấu nối, bài thử và liên kết nguồn. Dấu cộng thêm linh kiện.
- [x] Tách [nội dung tiếng Việt](../content/vi/components/notes.json) theo loại, hiển thị ở thanh phải. Bổ sung tra cứu chân và năm vùng ESP32.
- [x] Nhập số Ω, tính dòng lý tưởng và đổi màu cả hình xem trước lẫn mô hình. Dùng 4 hoặc 5 vòng. Giữ nguyên giá trị và cảnh báo khi vượt ba chữ số có nghĩa.
- [ ] Bổ sung phiên bản và thông số danh định theo [mẫu](../templates/part.md). Cho xem sơ đồ và nhảy tới từng mã linh kiện theo [kế hoạch 05](05-esp32-inspector.md).

## P1 · Mở rộng theo bài chạy

23/12/2026 · [Năm bài học](../content/vi/lessons/academy.md) có bàn trống, mẫu MicroPython/C và chấm theo hành vi. [Bằng chứng M04](../docs/evidence/M04.md) ghi giới hạn của bộ chuyển đổi ảo, nút B3F và các thử nghiệm. Bảng dưới là mục tiêu theo đợt. Các đặc tính như dội tiếp điểm, chuyển mức vật lý và truyền từng bit chưa được mô phỏng.

| Đợt | Linh kiện và mô hình | Đầu ra để kiểm tra |
| --- | --- | --- |
| 1 | Nút nhấn bốn chân, kéo lên, trạng thái nhấn, nhả, dội | Đèn theo trạng thái thực của nút. Tháo dây báo đầu vào thả nổi |
| 2 | Biến trở, LDR, ADC, PWM, RGB LED, còi | Đổi ánh sáng qua ngưỡng, xem ADC và thay đổi độ sáng. Thử sai chiều phân áp |
| 3 | DHT22, I²C và SSD1306 | Đổi độ ẩm, chờ chu kỳ đọc, OLED hiển thị đúng. Sai địa chỉ phải báo lỗi |
| 4 | HC-SR04, chuyển mức theo biến thể, servo SG90, relay tải ảo | Khoảng cách làm thay đổi góc mở. Có timeout và phản hồi khi mất tín hiệu |

Mỗi đợt dùng mẫu tự lắp và mẫu có sẵn với hai ngôn ngữ. Chấm theo tín hiệu. Mục tiêu là đủ 15 mục và 5 bài trong [học viện](../docs/academy.md) trước khi mở rộng 146 mục [backlog](../planning/catalog.json). Gắn nhãn mức hỗ trợ theo bằng chứng cho từng loại.

## P2 · M05 trở đi

Thêm hai bo, MQTT nội bộ và dashboard theo thời gian mô phỏng. Kiểm tra mất kết nối, thử lại, không lẫn topic giữa dự án. Sau đó nối dữ liệu cảm biến với [môi trường vật lý](../docs/world.md) để chạy xe tránh vật cản. Đồng bộ và chia sẻ cần phân quyền theo [platform](../docs/platform.md).
