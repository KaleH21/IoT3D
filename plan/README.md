# Kế hoạch phát triển bàn thực hành IoTLab 3D

Cập nhật 23/12/2026. Thư mục này chia công việc theo sản phẩm. Trạng thái các mốc tổng thể vẫn nằm ở [planning/phases.json](../planning/phases.json) và [STATUS](../STATUS.md).

**Phát triển kho linh kiện** · [12 phase C00–C11](06-components/README.md) phân lô 146 mục đã dự kiến và đặt mục tiêu mở rộng đến 2.580 loại và biến thể. Bắt đầu với [hồ sơ linh kiện](06-components/C00-du-lieu.md), [tiêu chuẩn 3D](06-components/C01-mo-hinh-3d.md) và [phiếu nghiệm thu](06-components/phieu.md).

| Thứ tự | Hạng mục | Hiện có | Việc ưu tiên tiếp theo |
| --- | --- | --- | --- |
| 1 · M01–M02 | [Bàn 3D và hình học](01-workbench.md) | Kéo, nối dây, xem mặt dưới, phân loại điểm bị che | Đo trên Iris Xe và kiểm tra cảm ứng thật |
| 2 · M03, M08 | [C, MicroPython và Monitor](02-runtime.md) | Biên dịch C sang WASM cục bộ, code bên phải, Monitor dưới bàn, xuất CSV theo kênh | Kiểm tra tương thích, giới hạn VM, đo thời gian và tách môi trường chạy mã cộng đồng |
| 3 · M04–M05 | [Lý thuyết, linh kiện và IoT](03-learning.md) | Năm bài học, nhà kính hai bo, xuất mã và BOM | Kiểm chứng biến thể và phạm vi giao thức ảo |
| 4 · M01, M02, M04 | [Tra cứu từng phần ESP32](05-esp32-inspector.md) | Tra tên GPIO, dây trực tiếp, mức đầu ra và năm vùng trên bo | Đối chiếu sơ đồ, thêm từng mã linh kiện và vùng chọn theo phiên bản |
| Xuyên suốt | [Nguồn tham chiếu](04-sources.md) | Phân biệt thông số của nhà sản xuất và tài liệu học | Gắn nguồn theo revision cho từng tính năng và ghi sai khác |

## Việc còn mở ngày 23/12/2026

| Kế hoạch | Phần còn thiếu |
| --- | --- |
| [01](01-workbench.md) | Đo Iris Xe 1366×768 và thử cảm ứng thật. Đã có [ma trận 48 cấu hình](../docs/evidence/m01-underside.json). |
| [02](02-runtime.md) | Giới hạn CPU và bộ nhớ ở cấp tiến trình trước khi nhận mã cộng đồng. Kiểm tra biên dịch firmware, giả lập CPU và GPIO hai chiều. |
| [03](03-learning.md) | Bổ sung phiên bản, thông số danh định, sơ đồ và liên kết từng mã. Kiểm chứng dội tiếp điểm và chuyển mức. Mở rộng nhà kính hai bo vượt ngoài topic cố định. |
| [04](04-sources.md) | Với mỗi biến thể, gắn nguồn cho từng thông số, lưu khác biệt và ca kiểm tra khi đổi nguồn. |
| [05](05-esp32-inspector.md) | Liên kết vùng chọn với mã trên sơ đồ đúng phiên bản, phân biệt đầu vào thả nổi và chưa đo. Bổ sung điều hướng bàn phím cho vùng chồng nhau. |
| [06](06-components/README.md) | C00–C01 đang chuẩn hóa dữ liệu và đối chiếu 3D. C02 còn nghiệm thu 15 mục nền. C03–C08 còn các lô điện, IC, cảm biến, bo, mạng và cơ điện. C09–C11 còn kiểm kê, mở rộng và phát hành. |

Các việc liên quan ngoài sáu kế hoạch gồm [đồng bộ lệnh VM với vật lý](../docs/evidence/M06.md), [đồng bộ tài khoản và xử lý xung đột trên máy chủ](../docs/evidence/M07.md), [biên dịch và thử bo](../docs/evidence/M08.md), [kiểm tra cài mới và phục hồi](../docs/evidence/M09.md).

**Cách bắt đầu phiên kế tiếp.** Chạy `npm run check`, mở [mạch LED](../examples/blink/project.json) và làm việc đầu tiên chưa đạt ở kế hoạch 01. Sau thay đổi chạy lint, typecheck, build, E2E. Lưu kết quả và ảnh thật vào [docs/evidence](../docs/evidence).
