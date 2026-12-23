# Viết sketch Arduino, C và xem Monitor

## I²C trên bàn điện

Mở **Dự án mẫu → I²C với ADS1115 và PCF8574**, chọn Arduino và dán sketch dưới đây. Khi chạy, đèn d1 sáng và Monitor hiện 254.

```cpp
#include <Wire.h>
void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22);
  Wire.beginTransmission(0x20);
  Wire.write(254);
  if (Wire.endTransmission() == 0) {
    Wire.requestFrom(0x20, 1);
    if (Wire.available()) Serial.println(Wire.read());
  }
}
void loop() { delay(500); }
```

Trong C, dùng `#include "iotlab.h"` và các hàm sau theo cùng thứ tự. Xem [hai chương trình kiểm thử](../tests/e2e/wire.spec.ts).

| Arduino | C |
| --- | --- |
| Wire.begin(21, 22) | lab_i2c_begin(21, 22) |
| Wire.beginTransmission(0x20) | lab_i2c_begin_tx(0x20) |
| Wire.write(254) | lab_i2c_write(254) |
| Wire.endTransmission() | lab_i2c_end_tx() |
| Wire.requestFrom(0x20, 1) | lab_i2c_request(0x20, 1) |
| Wire.available() | lab_i2c_available() |
| Wire.read() | lab_i2c_read() |

Lab mô phỏng một bộ điều khiển ở mức byte. `Wire.begin()` mặc định SDA 21 và SCL 22. Địa chỉ 0x08–0x77, tối đa 32 byte mỗi giao dịch. Ghi từng byte. Kết thúc ghi trả 0 khi có ACK hoặc 2 nếu không có thiết bị nhận địa chỉ. Yêu cầu đọc trả số byte nhận được, đọc khi rỗng trả −1. Mỗi giao dịch kết thúc bằng STOP. Chưa hỗ trợ repeated START, ngắt, tùy chỉnh tốc độ, dạng sóng và các overload khác của [Wire trên ESP32](https://docs.espressif.com/projects/arduino-esp32/en/latest/api/i2c.html).

## Sketch Arduino cho GPIO số

Trong **Ngôn ngữ**, chọn **Arduino · GPIO cơ bản**. Lần đầu mở sẽ có [sketch nhấp nháy GPIO25](../examples/blink/main.ino) hoặc [sketch đọc GPIO34](../examples/gpio-input/main.ino) cho dự án tín hiệu ảo.

1. Đặt cấu hình chân trong `void setup()`. Đặt thao tác lặp trong `void loop()`. Thử `pinMode(pin, INPUT)`, `pinMode(pin, OUTPUT)`, `digitalWrite(pin, HIGH)`, `digitalRead(pin)` và `delay(ms)`.
2. Bấm **Chạy mô phỏng**. Đổi `delay(500)` thành `delay(100)` để thấy cạnh tín hiệu đổi thời điểm. Rút GND và chạy lại để quan sát LED tắt dù GPIO vẫn ghi HIGH.
3. Dùng `Serial.begin(115200)` và `Serial.print()` hoặc `Serial.println()` để in chuỗi literal hoặc giá trị số nguyên kiểu `int` ở hệ thập phân. `Serial.println()` trống kết thúc dòng. Monitor dùng thời gian ảo và không mô phỏng tốc độ baud.
4. Mở menu tên dự án → **Xuất mã nguồn Arduino** để tải `main.ino`. Chép sketch vào thư mục `main` nếu mở dưới tên `main.ino` trong Arduino IDE. Trong lab, MicroPython, Arduino và C lưu mã riêng theo dự án.

Lab chạy tập con cú pháp C dùng được trong sketch qua Worker WASM. Phần hỗ trợ gồm `setup`, `loop`, GPIO số, `delay` từ 0 đến 60.000 ms và các dạng Serial nêu trên. Các tính năng C++ như lớp, đối tượng `String`, thư viện Arduino, `INPUT_PULLUP`, PWM và nạp bo chưa có trong chế độ này. Khai báo hàm trợ giúp trước khi gọi. Mã C cũ vẫn mở được qua mục **C · Tương thích dự án cũ**.

## Đồ thị và nhập Serial

Mở **Đèn LED nhấp nháy**, bấm **Chạy mô phỏng** rồi chọn **Đồ thị** trong Monitor. Trên điện thoại mở tab **Code**. Chọn tốc độ 0,5×, 1×, 2× hoặc 4× để đổi thời gian chờ thực. Các mốc thời gian ảo trong đồ thị và CSV vẫn tính theo chương trình. Đồ thị vẽ mức ghi GPIO từ tối đa 100 bản ghi GPIO gần nhất. Xem trạng thái LED riêng để biết mạch có dẫn điện hay không. Bấm **Đồ thị** lần nữa để quay về nhật ký.

Để thử nhập, chọn Arduino và thay sketch bằng đoạn sau.

```cpp
void setup() { Serial.begin(9600); }
void loop() {
  if (Serial.available()) Serial.println(Serial.read());
  delay(30);
}
```

Bấm **Chạy mô phỏng → Serial**, nhập `A`, chọn CRLF rồi **Gửi**. Monitor in 65, 13, 10 trên ba dòng. Chọn Không, LF, CR hoặc CRLF để thay đổi đuôi bản tin. C dùng `serial_available()` và `serial_read()` trong `"iotlab.h"`. Hàm đọc trả về một byte 0–255 hoặc −1 nếu rỗng.

Trong MicroPython, `machine.Serial` là tiện ích riêng của IoTLab. Thử gửi `đ` kèm CRLF để đọc bốn byte 196, 145, 13, 10.

```python
from machine import Serial
from time import sleep_ms

while True:
    if Serial.available():
        print(Serial.read())
    sleep_ms(30)
```

C và Arduino có thể in tiếng Việt trong chuỗi thường như `printf("Đèn sáng7");` hoặc `Serial.println("Nút nhấn");`. Trước khi biên dịch, lab chuyển ký tự ngoài ASCII trong chuỗi sang các byte UTF-8. Tệp lưu và mã xuất giữ nguyên văn bản. Chưa hỗ trợ chuỗi rộng, tên biến Unicode hoặc hằng ký tự nhiều byte.

Mỗi phiên có hàng đợi 256 byte UTF-8 kể cả ký tự kết thúc dòng. Nếu không đủ chỗ, cả bản tin bị từ chối. Khi tạm dừng, có thể gửi trước rồi bấm **Tiếp tục**. Dừng hoặc chạy lại sẽ bỏ dữ liệu chưa đọc. Đây là hàng đợi phần mềm, chưa mô phỏng đường UART hay tốc độ baud.

Khi compiler cung cấp đoạn mã có thể xác định duy nhất trong tệp, bấm **Đến dòng** để chọn dòng lỗi trong CodeMirror. Số dòng thô của C có thể tính cả header. Với macro, câu lệnh trùng hoặc dòng đã biến đổi, nút có thể không xuất hiện. Xem [bảng tương thích và giới hạn](evidence/M03.md).

## Chế độ C dành cho dự án cũ

1. [Mở website](../README.md). Trong thanh bên phải, chọn **C · Tương thích dự án cũ**. Nếu bị ẩn, chọn **Mở lại kết nối và code**. Monitor nằm dưới bàn. Trên điện thoại chọn tab **Code**.
2. Lần đầu chuyển từ Python, trình soạn thảo nạp [mẫu LED C](../examples/blink/main.c) hoặc [mẫu đọc GPIO34](../examples/gpio-input/main.c) khi dự án có nguồn thử GPIO34. Có thể thay toàn bộ nội dung bằng chương trình C của bạn. Đổi ngôn ngữ sẽ dừng phiên chạy và giữ lại bản mã trước.
3. Bấm **Chạy mô phỏng**. Monitor có bộ lọc **Output** cho printf, puts hoặc print, **GPIO** cho thời điểm ảo, mức chân và kết quả LED, **Tất cả** cho cả hai. Có thể tắt tự cuộn để đọc và xóa log. Lỗi hiện ở mọi bộ lọc. Để xem kết quả khi đang viết, kéo mép trên khay hoặc chọn thanh chia bằng Tab và dùng phím ↑/↓.
4. Thử đổi delay_ms(500) thành delay_ms(100). Rút dây GND rồi chạy lại. Lệnh printf vẫn in mức do chương trình yêu cầu, nhưng GPIO báo LED tắt vì mạch hở.

## Phép thử không cần điều khiển chân

```c
#include <stdio.h>
int main(void) {
    printf("Ket qua = %d\n", 6 * 7);
    return 0;
}
```

Chọn Output để thấy dòng Ket qua = 42. Bật USB ảo và xử lý lỗi nguồn trước khi chạy.

## Thư viện mô phỏng

Khai báo `#include "iotlab.h"` để dùng [các hàm của lab](../packages/runtime/c/iotlab.h). Tên hàm GPIO dựa trên [tài liệu GPIO của Espressif](https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-reference/peripherals/gpio.html). Chỉ hỗ trợ hành vi sau.

| C | Hành vi |
| --- | --- |
| gpio_set_direction(25, GPIO_MODE_OUTPUT) | Cấu hình đầu ra với mức khởi tạo 0. Chỉ chân có khả năng xuất mới dùng được |
| gpio_set_level(25, 1) | Ghi mức 0 hoặc 1 sau khi cấu hình đầu ra. Lõi tính lại trạng thái mạch |
| gpio_set_direction(34, GPIO_MODE_INPUT) | Chuyển sang đầu vào. Dùng **Kết nối → Tín hiệu đầu vào ảo** để gắn mức thử |
| gpio_get_level(34) | Đọc mức số 0 hoặc 1 sau khi cấu hình đầu vào. Báo lỗi nếu thả nổi |
| delay_ms(100) | Hàm riêng của lab. Ngủ 0–60.000 ms theo đồng hồ ảo, tiếp tục khi Worker được đánh thức |

Dùng số GPIO trong code. Ví dụ, IO25 nằm ở J2-9 theo [sơ đồ của hãng](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32/esp32-devkitc/user_guide.html). Khi lỗi chân hoặc mode, VM dừng và hiện thông báo. Không mô phỏng mã lỗi esp_err_t của hệ điều hành.

## Giới hạn

- [@ictrobot/c2wasm](https://github.com/ictrobot/c2wasm) 0.1.0 biên dịch phần lớn C89, một phần C99 và thư viện chuẩn rút gọn. Dùng int main(void) và printf với chuỗi ASCII để thử trước. Chưa hỗ trợ nhập bàn phím qua scanf, Arduino C++, ESP-IDF đầy đủ, RTOS hay nạp thiết bị. Dùng header iotlab.h của lab thay cho bộ SDK. Tắt tối ưu hóa vì bản 0.1.0 có thể bỏ lệnh ghi có điều kiện ở ví dụ GPIO34.
- Monitor giữ tối đa 100 mục gần nhất trên mỗi kênh Output và GPIO. Nút **Tải Monitor CSV** xuất các bản ghi đang lọc, gồm thời gian ảo tính bằng µs, kênh và nội dung. Lỗi thực thi hiển thị riêng. Worker giới hạn 500 dòng, 64 KiB đầu ra và 50.000 sự kiện. Mức thử GPIO được đọc khi code gọi hàm đọc, không phải dữ liệu UART.
- Chỉ chạy mã tin cậy trên bản cục bộ. Compiler chạy ở Worker, không gửi source đến dịch vụ bên ngoài. Xem [lộ trình cô lập mã](../plan/02-runtime.md) trước khi mở cho cộng đồng.
- Xuất JSON v2 lưu code chính trong program.source và bản còn lại trong program.alternateSource nếu có. Hãy sao lưu trước khi mở tệp bằng phiên bản cũ của web.
