# C08 · Động cơ, robot, xe và drone

[Chỉ mục](README.md) · M06 · Phụ thuộc **C03, C05, ngoại vi C06** · [Phiếu nghiệm thu](phieu.md)

**Đích** — Thiết kế trên [xưởng hiện tại](../../docs/workshop.md) đi từ mã người học, tín hiệu, driver, cơ cấu, môi trường rồi trở lại cảm biến theo [kế hoạch thế giới](../../docs/world.md).

## Phạm vi theo ID trong danh mục · 30 mục

| Lô | ID cần xử lý | Chi tiết 3D cần đối chiếu | Phép thử đặc trưng |
|---|---|---|---|
| C08-1 | `dc-motor`, `gear-motor`, `encoder-motor`, `l298n`, `tb6612fng`, `drv8833` | Trục dẹt, hộp số, dây encoder, cọc và tản nhiệt | Đổi chiều, tải và PWM, so tốc độ cùng số xung phản hồi |
| C08-2 | `stepper-28byj48`, `stepper-nema17`, `uln2003`, `a4988`, `drv8825` | Cụm dây, giắc, mặt bích, pad và biến trở chỉnh | So bước, chiều và vị trí tích lũy, thử thiếu pha |
| C08-3 | `mg996r`, `pca9685`, `solenoid`, `mini-pump`, `fan-dc` | Vấu, trục servo, lõi trượt, đầu ống và chiều cánh | Đổi kênh và chu kỳ, kiểm tra giới hạn chuyển động và ngắt nguồn |
| C08-4 | `wheel`, `caster`, `chassis-2wd`, `chassis-4wd`, `mounting-bracket`, `servo-horn`, `gear`, `shaft`, `robot-arm` | Lốp, răng, lỗ gá, bạc trục và khớp tay máy | Lắp đúng và sai mặt, xoay tới chặn, thử trượt và va chạm |
| C08-5 | `bldc-motor`, `esc`, `drone-frame`, `propeller-cw`, `propeller-ccw` | Cụm motor, tay khung, bước và chiều xoắn cánh, dây ESC | So hai chiều quay, mất một kênh và tăng tải trong mô phỏng |

## Cách thay dần mô hình đơn giản

- [ ] Ánh xạ từng vị trí trong [bộ lắp](../../packages/robotics/workshop.ts) đến biến thể đã xác minh. Giữ bản lắp cũ nếu thiếu ánh xạ, cho xem trước khác biệt và tạo bản sao. Dùng chung linh kiện và BOM giữa bàn điện và xưởng.
- [ ] Định nghĩa mặt lắp, đường tâm, kiểu khớp, giới hạn, hướng dương, khoảng hở, khối lượng và quán tính kèm nguồn. Dùng hình va chạm đơn giản tách khỏi mesh chi tiết. Kiểm tra độ thẳng trục, bánh cạ khung, dây đi theo khớp và lắp sai chiều.
- [ ] Chạy mô phỏng lực, mô-men và cảm biến theo bước cố định. Bộ điều khiển đọc mẫu ở thời điểm xác định. Đưa lệnh mới qua chân và driver ở bước kế tiếp đã quy định. Ghi riêng hệ số giả định giáo dục và tham số đo. Renderer nội suy trạng thái.
- [ ] Dựng đường tránh vật cản, vạch dò và khu vực thử drone. Lưu seed, cấu hình lắp, chuỗi lệnh, dấu thời gian và kết quả cảm biến để tái hiện. Cung cấp chế độ xem trục, hướng lực và vùng đo bật/tắt được.

**Điều kiện qua** — So xe chạy thẳng với xe đảo một động cơ, dời chướng ngại và đổi góc cảm biến. Thử xe dò line đi lệch và trở về. Với drone, đổi tải, chiều cánh và lệnh lực, đo biến đổi độ cao và tư thế. Cùng đầu vào ở các FPS cho quỹ đạo trong dung sai đã ghi. Reset trả đúng khớp, nguồn và trạng thái chương trình. Kết quả chỉ có giá trị trong mô phỏng.

Tiếp theo trong tài liệu · [C09 · Kiểm kê 146 mục và mở rộng lên 500](C09-san-xuat.md)
