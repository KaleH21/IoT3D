# C05 · Cảm biến, hiển thị và âm thanh

[Chỉ mục](README.md) · M04–M05 · Phụ thuộc **C02, C03 và bus liên quan** · [Phiếu nghiệm thu](phieu.md)

**Đích** — Thay đổi môi trường hoặc điều khiển trên mô hình phải làm đổi dữ liệu mà chương trình đọc được qua đúng chân. Chương trình quyết định kết quả hiển thị và âm thanh.

## Phạm vi theo ID trong danh mục · 34 mục

| Lô | ID cần xử lý | Chi tiết 3D cần đối chiếu | Phép thử đặc trưng |
|---|---|---|---|
| C05-1 | `dht11`, `ds18b20`, `bme280`, `bmp280`, `bh1750` | Lưới, lỗ thông khí, cửa thu và ký hiệu chân khác biệt giữa các module | Bậc thay đổi nhiệt, áp suất hoặc ánh sáng, kiểm tra chu kỳ và trường dữ liệu được hỗ trợ |
| C05-2 | `pir-hc-sr501`, `vl53l0x`, `ir-reflectance`, `hall-switch`, `flame-sensor` | Thấu kính, hướng phát/thu, khoảng hở và mặt nhạy | Đổi vị trí, góc, vật cản hoặc trường giả lập, kiểm tra ngoài vùng đo |
| C05-3 | `mpu6050`, `mpu9250`, `hmc5883l` | Mũi tên hệ trục và chiều gắn so với PCB | Đổi từng trục trong cảnh đã biết, thử gắn ngược và hiệu chỉnh |
| C05-4 | `soil-moisture`, `rain-sensor`, `load-cell`, `hx711`, `microphone-module`, `ina219` | Điện cực, lỗ bắt tải, mặt microphone, điện trở đo dòng nếu có | Đổi riêng đại lượng đo, kiểm tra điểm 0, bão hòa và mất kết nối |
| C05-5 | `rotary-encoder`, `keypad-4x4`, `joystick`, `rotary-switch`, `capacitive-touch`, `ir-receiver` | Trục núm, hành trình, nhãn phím, bề mặt chạm và mắt thu | Quay hai chiều, nhấn giữ, đổi tổ hợp, thử khung IR không hỗ trợ |
| C05-6 | `lcd1602`, `lcd1602-i2c`, `seven-segment`, `led-matrix-max7219`, `ws2812b` | Kính LCD, bo chuyển I²C gắn sau màn hình nếu có, chấm thập phân, chiều ma trận và dấu hướng | Viết mẫu bất đối xứng ở góc, kiểm tra thứ tự đoạn, hàng và màu |
| C05-7 | `st7735`, `ili9341`, `speaker`, `active-buzzer` | Viền vùng hiển thị, cáp, màng loa và lỗ âm | Đổi cửa sổ vẽ, phát rồi dừng âm, reset khi đang cập nhật |

## Lát cắt kỹ thuật

23/12/2026 · [DHT11 bốn chân](../../docs/evidence/M05.md) có mẫu ESP32, điện trở kéo lên và OLED. Chưa đóng C05-1. Còn DS18B20, BME280, BMP280 và BH1750 cùng kiểm chứng phần cứng của từng biến thể.

1. [ ] Tạo nguồn môi trường theo kịch bản có seed và đơn vị. Tách giá trị vật lý, độ trễ lấy mẫu, lượng tử hóa, nhiễu và dữ liệu đọc. Mỗi cảm biến ghi miền hợp lệ và cách báo quá hạn. Điểm đo nằm ở cửa thu theo hệ tọa độ cục bộ của module.
2. [ ] Mở rộng `packages/protocols` theo nhu cầu từng mã, tái dùng C02 và IC C04 khi thích hợp. Có đường analog, mức số, xung, OneWire, I²C, SPI và khung riêng. Tách phép đọc chức năng khỏi khả năng mô phỏng từng cạnh. Kiểm tra đọc quá sớm, sai địa chỉ, mất dây, sai thứ tự byte và nguồn trở lại.
3. [ ] Tạo mặt hiển thị dùng bộ nhớ của thiết bị. Dữ liệu chương trình ghi thay đổi vùng pixel, hướng quét và độ sáng trong phạm vi hỗ trợ. Kiểm tra bằng nội dung bộ nhớ và ảnh đọc được ở góc xiên. Đo số lần tải texture khi thay một vùng nhỏ.
4. [ ] Ghi tần số, biên độ chuẩn hóa và thời lượng ra đồ thị ngay cả khi tắt tiếng. Chỉ phát âm sau tương tác, có giới hạn âm lượng và dừng khi reset hoặc rời dự án.
5. [ ] Làm ba bài tích hợp gồm trạm đo có màn hình, cân có thao tác về 0 và bảng điều khiển bằng núm xoay. Cung cấp thao tác bằng phím thay cho kéo, nhãn tiếng Việt và hướng dẫn tự sửa dây.

**Điều kiện qua** — Mỗi ID có ca biên dưới, giữa, trên hoặc mọi trạng thái rời rạc, ca lỗi và reset. Giữ nguyên môi trường, sửa mã hoặc rút dây phải thay đổi kết quả phù hợp. Với cảm biến định hướng, xoay thiết bị làm đổi phép đo, xoay camera thì không.

Tiếp theo trong tài liệu · [C06 · Bo mạch, MCU và máy tính nhúng](C06-bo-mach.md)
