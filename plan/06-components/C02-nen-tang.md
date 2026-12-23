# C02 · 15 mục đầu và 5 mạch thực hành

23/12/2026 · [Mẫu hai đầu vào ADC](../../examples/dual-adc/README.md) dùng GPIO34 và GPIO35. [Ca thử](../../tests/simulation/academy.test.ts) quét 11 nấc biến trở, phát hiện nối chung hai OUT và kiểm tra PWM trên hai màu cùng mạng. B3F dùng dây rời, chưa tự cắm qua rãnh. Xem [kết quả M04](../../docs/evidence/M04.md).

[Chỉ mục](README.md) · M01–M04 · Phụ thuộc **C00, C01** · [Phiếu nghiệm thu](phieu.md)

**Đích** — Hoàn thành [M04](../../prompts/phases/M04-academy.md) về kho và bài thực hành. Xử lý các lỗi hình học M01–M02 và runtime M03 liên quan trước khi nghiệm thu. Dùng [lộ trình học](../03-learning.md) để đồng bộ thứ tự.

## Phạm vi theo ID trong danh mục · 15 mục

| Lô | ID cần xử lý | Chi tiết 3D cần đối chiếu | Phép thử đặc trưng |
|---|---|---|---|
| C02-1 | `esp32-devkitc-v4-wroom32e`, `breadboard-mini`, `jumper-wire`, `resistor`, `led-red` | Dãy chân, rãnh bảng, vòng màu, cực LED, đầu bọc và đường cong dây | Blink. Dời dây sang lỗ cùng nhóm rồi sang nhóm khác, kiểm tra BOM dây |
| C02-2 | `push-button` | Nắp, núm, bốn chân gập | Thử cả hai hướng đặt qua rãnh và một vị trí lỗ bận |
| C02-3 | `led-rgb`, `potentiometer`, `buzzer-passive`, `ldr` | Chân chung RGB, trục có vạch, lỗ thoát âm, mặt quang trở | Đổi ánh sáng và góc núm, đọc ADC và thay PWM |
| C02-4 | `dht22`, `ssd1306-i2c` | Khe vỏ, lưới thông khí, kính, vùng pixel và thứ tự chân module | Ghi hai số đọc khác nhau lên màn hình qua chương trình |
| C02-5 | `hc-sr04`, `sg90`, `relay-module` | Hai đầu dò, vấu servo, cần quay và cọc vít relay | Mất echo, kiểm tra góc và trạng thái tiếp điểm khi ngắt nguồn |

## Đường đi của tín hiệu

- [ ] Dùng [kết nối](../../packages/circuit/connectivity.ts) và [mạch số](../../packages/circuit/digital.ts) để tính trạng thái theo chân. Nút bốn chân có hai cặp tiếp điểm cố định theo bản vẽ và cầu nối khi nhấn. Mô hình kéo lên, nhấn, giữ, nhả và dội có thể phát lại. Giữ nút ảo cho bài cũ.
- [ ] Cung cấp ngay phân áp giới hạn phạm vi, ADC, PWM, đo xung, I²C và đọc cảm biến theo thời gian ảo. Xác minh riêng nguồn, điện trở kéo, giới hạn chân và nhu cầu chuyển mức. Làm sớm phần phụ trợ cần cho bài này, ghi lại để C03 tái sử dụng.
- [ ] Cho Worker đọc/ghi qua chân thật trên sơ đồ. Tách tín hiệu riêng DHT22 khỏi đường I²C tới OLED. Đọc dữ liệu vào chương trình rồi ghi vùng nhớ hiển thị qua giao dịch được hỗ trợ. Cảnh 3D chỉ vẽ kết quả. Không lấy giá trị của thanh môi trường đưa thẳng vào màn hình.
- [ ] Đưa biến thể có đủ dữ liệu từ bàn tín hiệu sang kho bàn điện bằng hành động tạo bản sao. Hiển thị dây còn phải nối. Không biến liên kết logic cũ thành chân vật lý ngầm định. Kiểm tra BOM không tính hai lần.

## Năm bài phải hoạt động từ bàn trống và từ mẫu

| Bài | Kích thích và kết quả cần ghi | Ca sai |
|---|---|---|
| LED nhấp nháy | Cạnh tại 0, 500, 1.000 ms. Đổi cả hai khoảng thành 100 ms cho chu kỳ 200 ms, đổi một khoảng cho 600 ms | Rút GND, đảo LED, chuyển GPIO trong mã nhưng giữ dây |
| Nút điều khiển LED | Nhấn, giữ, nhả và quan sát cả mức đầu vào lẫn đèn. Giải thích mức tác động | Nối cùng cặp tiếp điểm hoặc bỏ điện trở kéo |
| Đèn đường | Quét sáng hai chiều qua ngưỡng trong code, so ADC, PWM và độ sáng | Đảo vị trí LDR làm đảo chiều đáp ứng |
| Trạm thời tiết | Đổi riêng nhiệt độ và độ ẩm, chờ chu kỳ lấy mẫu, so nhật ký đọc và nội dung màn hình | Sai địa chỉ OLED hoặc mất dữ liệu cảm biến |
| Cửa tự động | Đưa vật gần, giữ, rời xa rồi mất phản hồi. So thời gian xung, lệnh và góc trục theo thời gian | Thiếu đường hồi, mất echo, code xử lý timeout |

- [ ] Mỗi bài có hai phiên bản mã, MicroPython và C, theo [kế hoạch runtime](../02-runtime.md), công bố API thực sự hỗ trợ. Bổ sung ví dụ Arduino khi lớp tương thích đạt test. Có [phiếu bài](../../templates/lesson.md), lý thuyết tiếng Việt, bảng nối, hướng dẫn sửa, bài biến thể, quiz và tiến độ.
- [ ] Kiểm tra riêng phân kênh RGB, biến trở từ biên đến giữa, tần số còi và tiếp điểm relay với tải ảo điện áp thấp. Không đưa bài đấu điện lưới vào kho.

**Điều kiện qua** — Mỗi bài chấp nhận hai cách đấu tương đương và từ chối ít nhất một lỗi có giải thích. Chấm bằng trace, giữ tiến độ qua tải lại và tách bản sao. Thử tìm tên không dấu, thao tác dây, sửa mã và mở lại ngoại tuyến. Áp dụng A02–A08 trong [bảng nghiệm thu](../../docs/acceptance.md).

Tiếp theo trong tài liệu · [C03 · Linh kiện thụ động, bán dẫn và nguồn](C03-dien.md)
