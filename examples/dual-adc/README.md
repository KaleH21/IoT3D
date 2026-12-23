# Hai đầu vào ADC

Mở **Dự án → Hai đầu vào ADC** và chọn **Chạy mô phỏng**. Xem hai số trên bảng Môi trường ảo hoặc Monitor. [Mạch](project.json) và [MicroPython](main.py) được ghép khi tạo dự án. Có thể nhập trực tiếp [bản v2](../../docs/evidence/c02-dual-adc.json).

Quang trở ảo s1 đưa OUT đến GPIO34. Biến trở ảo out1 đưa OUT đến GPIO35. Hai bộ chuyển đổi dùng chung hàng nguồn 3 và hàng GND 14 trên nửa A–E. Không nối chung hai cổng OUT. Đây là mô hình giáo dục, chưa mô phỏng đặc tuyến điện của cảm biến thật.

| Thao tác | LDR | Biến trở |
| --- | ---: | ---: |
| Ánh sáng 70%, núm 50% | 2867 | 2048 |
| Giữ ánh sáng, kéo núm lên 100% | 2867 | 4095 |
| Giảm ánh sáng xuống 0% | 0 | 4095 |
| Giảm núm xuống 0% | 0 | 0 |

Hai thanh điều chỉnh theo loại cảm biến. Các biến trở trong cùng dự án dùng chung một giá trị, bước 10%. Mỗi 500 ms chương trình đọc lại cả hai kênh. Thử rút OUT của out1 rồi chạy lại để xem thông báo thiếu tín hiệu.
