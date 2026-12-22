# 04 · Nguồn và cách đối chiếu

Tra cứu ngày 22/12/2026. Ưu tiên tài liệu hãng đúng chip, module và revision. Dùng bài hướng dẫn để xây dựng tình huống học. Không lấy vị trí chân, điện áp hoặc mã Arduino của bo khác áp vào DevKitC V4. Khi hai tài liệu khác nhau, lưu cả hai URL, ghi lý do chọn và thêm phép thử trước khi đổi catalog.

| Nguồn | Cách áp dụng |
| --- | --- |
| [Espressif · ESP32-DevKitC V4](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32/esp32-devkitc/user_guide.html) | Bảng J2 và J3 là căn cứ cho IO25 ở J2-9, GND tại J2-14 và IO34 tại J2-5. Dùng tài liệu biến thể WROOM-32E khi đối chiếu chân và hình dáng |
| [Espressif · GPIO](https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-reference/peripherals/gpio.html) | Kiểm tra GPIO34–39 chỉ nhập, lưu ý chân flash, phân biệt cấu hình hướng với đọc và ghi. API C trong lab chỉ hỗ trợ trường hợp ghi trong [hướng dẫn C](../docs/c-monitor.md) |
| [Newbiely tiếng Việt · ESP32 LED](https://vn.newbiely.com/tutorials/esp32/esp32-led-blink) | Bài nhấp nháy, giải thích điện trở nối tiếp, điều chỉnh thời gian chờ |
| [Cộng đồng Arduino Việt Nam · bài LED](https://arduino.vn/bai-viet/77-bai-2-cach-lam-den-led-nhap-nhay-theo-yeu-cau?page=1) | Tham khảo phần văn bản được lập chỉ mục về cách điều khiển LED. Trang gốc không mở ổn định. Không dùng cho thông số điện hoặc ánh xạ chân ESP32 |
| [Arduino Kit · đèn giao thông](https://arduinokit.vn/mo-hinh-den-giao-thong-don-gian/) | Bài mở rộng điều khiển nhiều LED theo chu kỳ. Cần thử riêng cấp nguồn và trạng thái từng nhánh trước khi đưa vào kho |
| [Đại học Lâm nghiệp · Bài giảng Kỹ thuật điện tử](https://elib.vnuf.edu.vn/bitstream/123456789/13612/1/2020_BG.Ky%20thuat%20dien%20tu.pdf#page=22) | Tra bản văn đã lập chỉ mục, chương 2, mục 2.1.5.2 về biểu thị điện trở bằng các vòng màu. Không xác minh trực quan được riêng trang PDF 22 |
| [Components101 · LED](https://components101.com/diodes/5mm-round-led) và [breadboard](https://components101.com/misc/breadboard-connections-uses-guide) | Tên A, K và nguyên tắc tiếp điểm. Bảng mini 170 lỗ trong lab dùng [nhóm điện nội bộ đã kiểm thử](../packages/catalog/breadboard-mini/part.json) |
| [Last Minute Engineers · ESP32](https://lastminuteengineers.com/esp32-pinout-reference/) | Tham khảo phân nhóm chức năng GPIO. Đối chiếu bảng J2/J3 của Espressif trước khi dùng số chân trên một biến thể cụ thể |
| [Electronics Tutorials · vòng màu](https://www.electronics-tutorials.ws/resistor/res_2.html) | Chữ số có nghĩa, hệ số nhân và dung sai. 330 Ω minh họa cam, cam, nâu, vàng kim |
| [All About Circuits · định luật Ohm](https://www.allaboutcircuits.com/textbook/direct-current/chpt-2/voltage-current-resistance-relate/) | Tính dòng qua điện trở khi biết điện áp hai đầu. Điện áp thuận 2 V của LED là giả định học tập của mô hình |
| [Wokwi · ESP32](https://docs.wokwi.com/guides/esp32) và [Serial Monitor](https://docs.wokwi.com/guides/serial-monitor) | Tham khảo trải nghiệm chạy và xem log. Phân biệt code, file firmware và ngoại vi. IoTLab chỉ có Monitor chiều ra và nguồn thử mức GPIO |

Bổ sung [compiler C](https://github.com/ictrobot/c2wasm) để xác định phạm vi C89 và một phần C99. API thực tế được đối chiếu thêm với gói pnpm đã khóa và ca chạy trên Chrome.
