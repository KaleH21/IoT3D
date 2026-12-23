# Học viện IoTLab 3D

Mở **Dự án → Học viện**. Chọn **Mở mẫu** để quan sát mạch đã lắp hoặc **Tự lắp** để nhận bàn trống có sẵn code. Mỗi lần mở tạo một dự án riêng. Trong **Hướng dẫn**, xem danh sách chân và ba gợi ý theo thứ tự. Trên điện thoại, mở **Kết nối → Hướng dẫn**.

## Trước khi lắp

Nếu chưa biết điện trở và hai cực LED, bắt đầu với [bài LED](blink.md). Với các bài sau, cần biết cách tạo một dây bằng hai lần chọn chân và cách dừng chương trình trước khi sửa. Hãy thử đổi một số trong code, lưu ý đơn vị ms và µs. Các ví dụ dùng MicroPython hoặc C trong IoTLab. Tệp C dùng thư viện mô phỏng `iotlab.h`. Các hàm Lab không có sẵn trong firmware ESP32.

Chọn linh kiện bằng dấu cộng. Khi tự lắp, ID được tạo mới. Hãy dựa vào tên và giá trị linh kiện để thay mã trong bảng hướng dẫn. Các lỗ A–E cùng số thông nhau. Có thể đổi đầu dây từ A3 sang E3 khi lỗ E3 trống. Cùng số bên F–J là mạng riêng. Trong bài có hai điện trở, dùng 330 Ω cho LED và 10.000 Ω cho nhánh kéo lên.

Các mô-đun có chữ **ảo** là thiết bị thực hành IoTLab v1. V và G cấp nguồn cho bộ chuyển đổi ảo, có đường nguồn phụ và điều hòa tín hiệu lý tưởng. Hình học, nhãn chân và dải số dưới đây chỉ áp dụng cho mô phỏng. Không dùng để đấu thiết bị thật.

## Năm bài

| Bài | Điều cần quan sát | Thử sai và sửa | Code |
| --- | --- | --- | --- |
| 1 · Nhịp sáng LED | Đọc thời gian hai cạnh liên tiếp trên Monitor. Hai lần chờ sau bật và tắt quyết định hai khoảng này. | Rút GND rồi cắm lại cùng nhóm. Thử hai chu kỳ 100/500 ms. | [Python](../../../examples/blink/main.py) · [C](../../../examples/blink/main.c) |
| 2 · Nút bấm và LED | GPIO33 đọc 1 khi nhả do điện trở kéo lên. Nhấn đóng đường về GND nên phép so sánh với 0 trả về đúng. | Rút dây kéo lên làm đầu vào thả nổi. Thử chuyển từ chân 3 sang 4 của [B3F](b3f.md). | [Python](../../../examples/button-pullup/main.py) · [C](../../../examples/button-pullup/main.c) |
| 3 · Đèn đường | Kéo thanh ánh sáng từ 90% về 10%. Khi ADC thấp hơn ngưỡng, đèn sáng. Đổi ngưỡng từ 2000 thành 1500 và thử lại. | Đảo V/G của bộ chia áp trong mô phỏng để thấy chiều phản hồi đổi, rồi khôi phục. | [Python](../../../examples/street/main.py) · [C](../../../examples/street/main.c) |
| 4 · Trạm thời tiết | Thay lần lượt nhiệt độ và độ ẩm. Chờ 2 giây mô phỏng sau mỗi lần. OLED cần khớp cả hai số. | Đổi 0x3C sang 0x3D, xem lỗi địa chỉ rồi sửa lại. Kiểm tra cả SDA lẫn SCL. | [Python](../../../examples/climate/main.py) · [C](../../../examples/climate/main.c) |
| 5 · Cửa tự động | Thay 80 cm thành 15 cm rồi đưa vật ra xa. Xung điều khiển đổi từ 1000 µs sang 2000 µs rồi về 1000 µs. | Đặt 0 để mất echo. Nếu cửa vẫn mở, kiểm tra điều kiện echo phải dương. | [Python](../../../examples/gate/main.py) · [C](../../../examples/gate/main.c) |

Để chấm, dừng mô phỏng và bấm **Chấm bài**. Bộ chấm chạy lại code với đầu vào riêng. Quan sát lỗi, mở **Xem lại lần chấm** và sửa trên cùng dự án. Dấu đạt ghi nhận lần đã hoàn thành. Sau khi sửa thiết kế, chấm lại để kiểm tra phiên bản mới. Tiến độ lưu tại trình duyệt theo dự án, không được đưa vào tệp JSON hoặc bản nhân đôi. Xóa dữ liệu trang sẽ mất tiến độ.

## Thử thêm bốn thiết bị

Dùng từng mô-đun riêng trên bàn có ESP32 với USB ảo đang bật. Nối V tới 3V3 và G về GND của bo ảo. Các đoạn lệnh bên dưới dùng `from machine import Pin, ADC, LabPWM` và `from time import sleep_ms`. Để xem thay đổi liên tục, đặt thao tác đọc và điều khiển trong vòng lặp có `sleep_ms(100)`.

| Thiết bị | Cách thử | Kết quả |
| --- | --- | --- |
| Biến trở | OUT đến IO34, dùng `print(ADC(34).read())`, kéo thanh núm | Giá trị tăng từ 0 đến 4095. Thanh này dùng chung với ánh sáng. |
| LED RGB | R, GREEN, B đến IO25, IO21, IO22. Dùng `LabPWM(21).duty(128)` | Kênh lục sáng một phần. G là mass, GREEN là kênh lục. |
| Còi | PWM đến IO25, dùng `LabPWM(25).tone(440)` rồi chờ | Chỉ báo tần số 440 Hz, không phát âm thanh. Đặt 0 để tắt. |
| Relay | IN đến IO25, dùng `Pin(25, Pin.OUT, value=1)` rồi chờ | Tiếp điểm tải ảo đóng. Đặt mức 0 để mở. |

## Đọc thêm

- [Omron B3F, trang 4](https://omronfs.omron.com/en_US/ecb/products/pdf/en-b3f.pdf#page=4) và [bảng chân DevKitC V4](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32/esp32-devkitc/user_guide.html) giúp đối chiếu hướng nhìn và mã chân.
- [Mạch chia áp dùng quang trở](https://learn.adafruit.com/photocells/using-a-photocell/) giải thích chiều thay đổi. Mô hình dùng quan hệ tuyến tính minh họa.
- [DHT](https://learn.adafruit.com/dht) và [OLED qua I²C](https://learn.adafruit.com/monochrome-oled-breakouts/wiring-128x32-i2c-display) giúp phân biệt chu kỳ đọc và địa chỉ.
- [Tài liệu HC-SR04](https://cdn.sparkfun.com/datasheets/Sensors/Proximity/HCSR04.pdf) mô tả liên hệ giữa khoảng cách và độ rộng xung. Trong bài, quy ước 58 µs/cm và mất phản hồi trả về −1.
