# Bài 1 · Điều khiển đèn nhấp nháy

Mục tiêu là phân biệt số chân vật lý và số GPIO, sau đó dự đoán tốc độ nháy của đèn. [Mở web](../../../README.md) để thử bài mẫu hoặc tạo dự án mới từ menu tên dự án.

## Chuẩn bị

Chọn ESP32-DevKitC V4 dùng ESP32-WROOM-32E với nguồn USB ảo, bảng cắm 170 lỗ, điện trở 330 Ω và một [LED đỏ](../components/led-red.md). Mỗi hàng A đến E cùng số trên bảng cắm này thông nhau. Rãnh giữa tách nhóm A–E khỏi F–J.

## Lắp thử khi nguồn ảo đang tắt

Nếu tạo dự án mới, chọn góc **Từ trên**. Kéo breadboard vào nửa phải bàn. Kéo điện trở tới tâm lỗ B5 và nhập **330** trong hộp Ω để hai chân cắm vào B3 và B7. Thả LED giữa D7 và D8. Mở **Kết nối** để kiểm tra bốn chân cắm. Kéo dây từ chân ESP32 tới lỗ hoặc chọn lần lượt hai đầu trong danh sách. Nếu đang mở **Tra cứu**, nhấn Esc trước khi nối.

| Thao tác | Ý nghĩa |
| --- | --- |
| Nối IO25 trên bo đến A3 | Chân thứ 9 của hàng J2 ứng với GPIO25 trong code |
| Cắm điện trở vào B3 và B7 | B3 thông với A3. Điện trở nằm giữa hàng 3 và 7 |
| Cắm A của LED vào D7, K vào D8 | D7 thông với B7. Chân còn lại đi sang hàng 8 |
| Nối A8 về GND ở J2 chân 14 | Tạo đường về cho dòng điện |

Đọc [chương trình mẫu](../../../examples/blink/main.py). Pin.OUT đặt chân ở chế độ xuất. on() đưa chân lên mức cao, off() đưa chân về mức thấp. Mỗi lần sleep_ms(500) giữ trạng thái trong nửa giây.

## Tự kiểm tra

Bật nguồn USB ảo, chọn **Hướng dẫn → Dùng code mẫu LED** nếu chưa có code rồi bấm **Chạy mô phỏng**. Xem Serial, đèn và dòng ước tính. Nếu GPIO25 lên 1 nhưng LED vẫn tắt, kiểm tra đường về GND trước, rồi kiểm tra A và K. Đối chiếu [bảng J2 của Espressif](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32/esp32-devkitc/user_guide.html).

1. Một lần sáng và một lần tắt mất bao lâu? Tổng cộng một giây.
2. Nếu chỉ thay lần chờ đầu tiên thành 100 ms thì sao? Đèn sáng 100 ms, tắt 500 ms, mỗi chu kỳ là 600 ms.
3. Nếu chuyển dây từ A3 sang A4, đèn còn sáng không? Không. B3 vẫn ở hàng 3 nên không còn thông với đầu dây.
4. Nếu chỉ đổi màu dây thì sao? Màu giúp đọc mạch, không làm thay đổi đường điện.
