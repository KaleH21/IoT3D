# C06 · Bo mạch, MCU và máy tính nhúng

[Chỉ mục](README.md) · M03–M05, M08 · Phụ thuộc **C02 và nguồn C03** · [Phiếu nghiệm thu](phieu.md)

**Đích** — Có thể chọn bo theo bài học và biết rõ ngôn ngữ, ngoại vi, chức năng firmware nào chạy được. Một mục có tên họ chip cần chốt bo cụ thể trước khi dựng.

## Phạm vi theo ID trong danh mục · 11 mục

| Lô | ID cần xử lý | Chi tiết 3D cần đối chiếu | Phép thử đặc trưng |
|---|---|---|---|
| C06-1 | `arduino-uno-r3`, `arduino-nano-atmega328p`, `arduino-mega2560` | Chiều hàng header, cổng, thạch anh, IC chính và mạch USB theo revision | Đổi bo trong bản sao, báo rõ chân thiếu hoặc cần gán lại |
| C06-2 | `esp32-c3`, `esp32-s3`, `esp8266-nodemcu`, `esp32-cam` | Module, vùng anten, nút, cổng và camera theo biến thể | Kiểm tra chân dùng chung và ngoại vi tích hợp, không gán khả năng theo tên họ |
| C06-3 | `pico-rp2040`, `pico-w`, `stm32f103` | Dấu chân đầu, pad mép, cổng nạp và lớp chắn nếu có | So GPIO theo SDK, boot/reset và chân không có trên header |
| C06-4 | `raspberry-pi-4` | Cụm cổng chồng tầng, chân GPIO, lỗ bắt vít và đáy bo | Kiểm tra đánh số vật lý và logic, báo phạm vi mô hình hệ điều hành |

## Hồ sơ từng bo

- [ ] Lập cây quan hệ silicon → vỏ → module → bo → revision. Liên kết sơ đồ, BOM nội bộ, hai mặt PCB và ảnh cùng revision. Đánh dấu linh kiện tùy chọn. Dùng [trình tra cứu ESP32](../05-esp32-inspector.md) làm mẫu. Không suy diễn chân từ bo trông tương tự.
- [ ] Tách mã chân vật lý, nhãn silk, chỉ số trong SDK, chức năng ghép kênh, nguồn, chân dành riêng và trạng thái khởi động. Vẽ đường từ nhãn ngoài tới mạng và thiết bị tích hợp khi có sơ đồ xác minh. Thử chọn từ cả hai chiều.
- [ ] Mở rộng [dữ liệu Lab](../../packages/model/lab.ts) đang tổ chức quanh một bo. Mỗi bo có ID, chương trình, ngôn ngữ, runtime và phiên bản riêng. Chuyển dự án cũ thành một bo trên bản sao. Reset một bo không được xóa thiết kế, mã hoặc log của bo kia.
- [ ] Làm bảng khả năng theo tổ hợp **bo × runtime × ngoại vi**. Tách xuất mã, biên dịch, chạy API ở mức chức năng, giả lập firmware và đối chiếu trên bo thật theo [kế hoạch 02](../02-runtime.md). Khởi đầu GPIO hai chiều, rồi ADC/PWM, UART/I²C/SPI. Với SBC, tách điều khiển chân khỏi giả lập hệ điều hành.
- [ ] Thử bộ giả lập theo từng CPU và ngoại vi bằng một đầu vào và một đầu ra có trace. Đánh giá dung lượng, giấy phép, khả năng dừng và cách ly cùng M08. Khi có biên dịch dịch vụ, giới hạn tài nguyên, phiên bản thư viện và tách tác vụ khỏi dữ liệu tài khoản. Việc nạp thật cần hành động riêng của người dùng.

**Điều kiện qua** — Từng bo báo đúng chức năng thiếu trước khi chạy. Ca tối thiểu cho bo gắn nhãn chạy được là đọc tín hiệu ngoài, thay đầu ra, đổi chân, rút dây và reset. Chạy hai bo độc lập trên cùng đồng hồ, đổi thứ tự tạo bo, thử xuất nhập và dừng một chương trình vô hạn. Lưu trace từng bo.

Tiếp theo trong tài liệu · [C07 · Truyền thông và IoT](C07-ket-noi.md)
