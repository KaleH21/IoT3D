# Tự lắp và thử chuyển động

## Chạy bản dựng trên máy

Sau khi cài theo [README](../README.md), chạy hai lệnh sau từ thư mục gốc.

```sh
pnpm build
pnpm --filter @iotlab/web preview --host 127.0.0.1 --port 4174 --strictPort
```

Mở [màn Dự án](http://127.0.0.1:4174/). Giữ nguyên tên máy và cổng để mở lại cùng IndexedDB. Nếu chuyển từ cổng dev, xuất JSON tại cổng cũ và nhập ở cổng mới. Trước khi quay lại bản web trước, xuất bản sao và giữ hồ sơ trình duyệt hiện tại. Thử bản cũ bằng hồ sơ riêng và tệp tương thích cũ để tránh thay đổi bản lưu mới.

Chọn **Tạo dự án** và loại xưởng. Bàn Mạch điện bắt đầu với kho trống trên bàn và ô mã trống. Tìm theo tên có dấu, không dấu hoặc mã. Dùng dấu cộng để đặt bằng bàn phím, hoặc kéo vào bàn để xem trước vị trí và các lỗ bắt dính. Chọn **Dây jumper** rồi chọn hai đầu để nối dây. Có thể đặt nút nhấn ảo trên bàn, nối OUT đến GPIO34 và GND đến bo, rồi thử bằng nút khi chương trình đang chạy.

Chọn **Xe hai bánh** hoặc **Drone** để vào xưởng tương ứng. Mỗi dự án giữ riêng hai bản lắp. Rê một chi tiết đến vòng đánh dấu rồi thả, hoặc dùng nút lắp tương ứng. Dây ảo có hai cổng xác định theo kit. Chọn dây rồi xác nhận hai thiết bị trực tiếp trên cảnh hoặc bằng danh sách. Tháo khớp cha sẽ tháo các phần phụ thuộc. Dùng Hoàn tác để khôi phục cả nhóm.

Kho ghi rõ mục nào chạy trên **Bàn tín hiệu**. Các mục đó dùng liên kết logic chức năng và giá trị môi trường. Pinout, điện áp và giao thức phần cứng của các module này còn thuộc phạm vi M04–M05.

## Xe

1. Lắp khung, bánh tự do, pin, bộ điều khiển, driver, cặp động cơ và hai bánh. Gắn từng dây còn thiếu. Hai mục cuối dành cho đầu đo tùy chọn.
2. Chọn Chạy thử. Giữ W để tiến, S để lùi, A và D để quay hoặc dùng nút trên màn hình. Đầu xe hướng về Z âm lúc bắt đầu. Đặt lại để trở về vị trí gốc và mở khóa bản lắp.
3. Thêm đầu đo và dây, bật phanh, lái về tường. Khi khoảng cách dưới 28 cm, xe ngừng tiến. Đảo đầu đo rồi thử lại. Tường vẫn chặn thân xe.
4. Muốn thử nhanh với code có sẵn, mở **Dự án → Dự án mẫu → Mã xe tự phanh · Tự lắp**. Mẫu có ESP32 và [MicroPython](../examples/car-stop/main.py). Tự lắp xe đủ 16 mục, chọn **Lái bằng mã ESP32**, để phanh tự động tắt rồi chạy. Với dự án trống, tự thêm ESP32 qua **Bàn điện** rồi viết trong mục **Code ESP32** ở xưởng. Chỉ chạy mã bạn tin cậy.

Trong phiên lái bằng mã, cổng ảo GPIO25 và GPIO26 điều khiển lần lượt bánh trái và phải ở mức 0 hoặc 1. GPIO34 tạm thay chân tín hiệu thử của bàn điện. Mức 1 ứng với vật cản dưới 28 cm. Thiếu đầu đo hoặc rút dây sẽ cho 0. Đảo đầu đo để kiểm tra xe chạy tiếp. Tắt nguồn truyền động giữ chương trình ESP32 đang chạy bằng USB ảo. Đặt lại để dừng cả chương trình. Chưa có PWM hay mô phỏng từng chân driver.

## Drone

Lắp đế, pin, bộ điều khiển và dây nguồn. Với mỗi góc, gắn tay, ESC, động cơ, cánh theo chiều hiển thị và ba bó dây. Khi đủ 32 mục, nhấn Chạy thử. Thay đổi độ cao mục tiêu, thêm tải, điều khiển hướng và ngắt nguồn để thử rơi. Hai cánh vàng đánh dấu phía trước.

Mô hình giáo dục dùng bước 1/120 s, tối đa 150 ms bù mỗi khung hình. Xe dùng động học vi sai. Drone giả định cân bằng ngang lý tưởng, dùng lực từng rotor, phản hồi độ cao và vận tốc dọc, mô-men quay quanh trục đứng. Khối lượng cơ sở giả định 600 g. Chuyển động ngang đơn giản hóa. Chưa mô phỏng nghiêng, IMU, Rapier, PX4 hoặc độ trễ động cơ. Không dùng để đánh giá thiết bị thật.

Ở dự án Drone, có thể thêm ESP32 tại **Bàn điện**, viết mã và bật **Lái bằng mã ESP32**. GPIO25 bật mục tiêu giữ cao. GPIO26 bật lệnh xoay. Bộ ổn định ảo xử lý lực nâng.

## Thử tín hiệu

Chọn **Bàn thử tín hiệu**, thêm từng đầu vào và đầu ra rồi chọn nguồn ở mỗi đầu ra. Thử nút → relay, LDR → LED RGB, biến trở → còi, HC-SR04 → servo và DHT22 → OLED hoặc quạt. Tín hiệu sáng và khoảng cách được đảo theo tỷ lệ. Tại ngưỡng 30 °C, quạt bật ở 30 °C và tắt ở 28 °C. Ngắt mạng để kiểm tra quạt dừng trong khi OLED vẫn nhận tín hiệu cục bộ.

Đây là các quy ước bài tập. Kho này chưa có pinout, giao thức hay hình học 3D cho các module mới. Bàn điện tiếp tục dùng ESP32, breadboard, LED đỏ, điện trở và jumper.

## Lưu và khôi phục

Quay về Bàn điện rồi mở menu tên dự án. Xuất dự án JSON để lưu cả hai bản lắp, cấu hình liên kết, ngưỡng, mạch và code. Nhập tệp tạo bản mới. Các trường assembly và bench trong v2 là tùy chọn. Bản web cũ có thể từ chối tệp chứa hai trường mới. Vị trí khi đang chạy, tham số môi trường và phím đang giữ không được lưu. BOM CSV liệt kê các phần đã lắp theo từng khu vực. Xuất mã nguồn chỉ tải tệp đang chọn.
