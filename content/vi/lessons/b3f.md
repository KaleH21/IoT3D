# Nút bốn chân có mấy tiếp điểm độc lập?

Sau [bài LED](blink.md), hãy thử giữ nguyên chương trình và điều khiển đèn bằng cách đóng hoặc mở đường về GND. Mục tiêu là dự đoán đúng trạng thái đèn khi nhấn, nhả và đấu nhầm một dây.

Mở **Dự án mẫu → Nút bốn chân B3F-1000**. Quan sát [mạch đang nhấn](../../../docs/evidence/m04-b3f.png). Chọn **Từ trên**, chọn s1 và phóng gần. Khi nút ở hướng ban đầu, sơ đồ chân nhìn từ trên như sau.

```text
4 ───────── 3
     ╱         tiếp điểm thường hở
2 ───────── 1
```

Mỗi hàng là một dải dẫn điện. Khi nhấn, nút nối hai dải. Khi nhả, hai dải tách ra. Đây là mô hình tiếp điểm lý tưởng, chưa xét dội phím và chưa hỗ trợ cắm trực tiếp nút lên breadboard.

## Tự lắp bằng dây

Tạo bản sao bài LED. Tắt nguồn ảo, thêm **Omron B3F-1000** và đặt cạnh bảng. Rút dây nối J2-14 với A8. Trong **Kết nối**, chọn lần lượt hai đầu của từng dây mới. Nếu tự thêm nút, dùng ID hiện bên cạnh tên nút thay cho s1.

| Đầu thứ nhất | Đầu thứ hai | Vai trò |
| --- | --- | --- |
| ESP32 J2-9 (GPIO25) | A3 | Giữ dây tín hiệu |
| Điện trở 330 Ω | B3 và B7 | Giới hạn dòng |
| LED đỏ | A của LED vào D7, K vào D8 | Dòng đi qua LED khi đường về kín |
| ESP32 J2-14 (GND) | s1.1 | Dây mới về mốc chung |
| s1.3 | A8 | Dây mới từ nhóm lỗ của K |

Chọn MicroPython, nhập mã, bật nguồn ảo và chạy.

```python
from machine import Pin
from time import sleep_ms

led = Pin(25, Pin.OUT)
led.on()
while True:
    sleep_ms(50)
```

## Dự đoán rồi thử

1. Khi nhả, LED có sáng ngay sau lệnh `led.on()` không? Xem trạng thái d1 trên bàn. Monitor ghi các lần ghi GPIO nên dòng cuối có thể vẫn mô tả thời điểm trước khi nhấn.
2. Bấm **Nhấn nút s1** rồi **Nhả nút s1**. Quan sát đèn tắt → sáng → tắt. GPIO25 vẫn ở mức cao. Khi nhả, cảnh báo K chưa nối GND phản ánh đúng đường về đang hở.
3. Dừng, chuyển đầu dây s1.3 sang s1.2, giữ nguyên đầu A8. Chạy lại. Nếu nút không còn tác dụng, hãy tìm xem hai đầu dây có nằm cùng hàng không.
4. Chuyển lại sang s1.3 và thay `led.on()` bằng `led.off()`. Dù nhấn, đèn vẫn tắt vì chương trình không còn cấp mức cao.

**Tự kiểm tra.** Khi GND ở chân 1, có thể thay chân 3 bằng chân nào mà nút vẫn hoạt động?

<details><summary>Gợi ý và đáp án</summary>

Tìm chân luôn thông với 3 khi nhả. Đó là chân 4. Chân 2 luôn thông với 1 nên đấu vào đó sẽ bỏ qua tiếp điểm đóng mở.

</details>

Nguồn đối chiếu gồm [bản vẽ Omron B3F-1000 trang 4, hình nhìn từ trên](https://omronfs.omron.com/en_US/ecb/products/pdf/en-b3f.pdf#page=4) và [bảng chân ESP32-DevKitC V4 của Espressif](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32/esp32-devkitc/user_guide.html).
