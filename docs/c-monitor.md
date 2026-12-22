# Viết C và xem Monitor

1. [Mở website](../README.md). Trong thanh bên phải, đổi **MicroPython** sang **C · WASM**. Nếu bị ẩn, chọn **Mở lại kết nối và code**. Monitor nằm dưới bàn. Trên điện thoại chọn tab **Code**.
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
