# Kế hoạch phát triển bàn thực hành IoTLab 3D

Cập nhật 23/12/2026. Thư mục này chia công việc theo sản phẩm. Trạng thái các mốc tổng thể vẫn nằm ở [planning/phases.json](../planning/phases.json) và [STATUS](../STATUS.md).

**Phát triển kho linh kiện** · [12 phase C00–C11](06-components/README.md) phân lô 146 mục đã dự kiến và đặt mục tiêu mở rộng đến 2.580 loại và biến thể. Bắt đầu với [hồ sơ linh kiện](06-components/C00-du-lieu.md), [tiêu chuẩn 3D](06-components/C01-mo-hinh-3d.md) và [phiếu nghiệm thu](06-components/phieu.md).

| Thứ tự | Hạng mục | Hiện có | Việc ưu tiên tiếp theo |
| --- | --- | --- | --- |
| 1 · M01–M02 | [Bàn 3D và hình học](01-workbench.md) | Kéo từ thư viện, tự cắm LED và điện trở, kéo dây, đồng bộ vị trí khi kéo bảng | Đo sai lệch điểm chọn, tối ưu cảnh và kiểm tra thao tác cảm ứng |
| 2 · M03, M08 | [C, MicroPython và Monitor](02-runtime.md) | Biên dịch C sang WASM cục bộ, code bên phải, Monitor dưới bàn, xuất CSV theo kênh | Kiểm tra tương thích, giới hạn VM, đo thời gian và tách môi trường chạy mã cộng đồng |
| 3 · M04–M05 | [Lý thuyết, linh kiện và IoT](03-learning.md) | Lý thuyết bên phải, nhập Ω và xem mã màu, hai ví dụ Python và C | Tích hợp nút thật trong mô phỏng, cảm biến, giao thức và MQTT ảo |
| 4 · M01, M02, M04 | [Tra cứu từng phần ESP32](05-esp32-inspector.md) | Tra chân và năm vùng trên bo | Đối chiếu bản vẽ, thêm từng mã linh kiện và vùng chọn theo phiên bản |
| Xuyên suốt | [Nguồn tham chiếu](04-sources.md) | Phân biệt thông số của nhà sản xuất và tài liệu học | Gắn nguồn theo revision cho từng tính năng và ghi sai khác |

**Cách bắt đầu phiên kế tiếp.** Chạy `npm run check`, mở [mạch LED](../examples/blink/project.json) và làm việc đầu tiên chưa đạt ở kế hoạch 01. Có thể song song chuẩn bị ca đầu vào cho 02 và nội dung học cho 03. Sau thay đổi chạy lint, typecheck, build, E2E. Lưu kết quả và ảnh thật vào [docs/evidence](../docs/evidence). Xem [bản đang chạy](../docs/evidence/assembly.png) trước khi đánh dấu hoàn thành.
