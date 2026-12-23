# Quy trình đưa linh kiện vào kho

Áp dụng [quy định GLB và WebGL 2 trong AGENTS.md](../AGENTS.md) khi thêm hoặc nâng cấp linh kiện. `pnpm models:check` tự dựng GLB, đối chiếu ID và kiểm tra ba góc của từng LOD trong trình duyệt. Tên mô hình lấy theo `family` cho mô-đun học tập, theo ID cho các mục khác. Giữ kiểm thử thao tác, kích thước và chân riêng cho từng biến thể.

[Danh sách đề xuất](../planning/catalog.json) là backlog biên soạn, không phải danh sách linh kiện đã mô phỏng. Bốn mục seed-data có JSON cơ sở. Mỗi tên sản phẩm hoặc họ chip cần được xác định đúng revision trước khi đưa vào app. Tạo biến thể mới khi hình học hoặc mức logic khác.

[Nút nhấn ảo](../packages/catalog/button-virtual/part.json) là nguồn logic giáo dục của IoTLab, không mang mã biến thể phần cứng. Điểm OUT và GND dùng chung bởi kho, cảnh 3D và mạch. Khi GND nối về bo, OUT do nút nhấn điều khiển ở mức 0 hoặc 1. Các mục DHT22, HC-SR04, OLED, LDR và đầu ra trong Bàn tín hiệu dùng mô hình chức năng riêng, hiện được ghi rõ ngay tại kho.

1. Tìm tài liệu nhà sản xuất ghi rõ mã, revision, sơ đồ chân, kích thước, thông số và điều kiện. Ghi URL, trang, ngày truy cập. Tệp CAD và texture có thông tin tác giả, quyền phân phối và chỉnh sửa. Khi thiếu quyền, tạo mô hình riêng hoặc dùng liên kết tham khảo.
2. Giữ part.json của kit làm nguồn định nghĩa. Thêm anchors.json, behavior.ts, model.glb hoặc geometry.ts, thông tin tương thích, thẻ học và test. Chỉ tạo tệp thực sự dùng. Tách hành vi dùng chung của chip khỏi cấu hình module và mạch phụ trợ.
3. Dùng [phiếu linh kiện](../templates/part.md). Kiểm tra mọi ID pin có anchor, đúng mặt và hướng. Tên trùng như GND được phân biệt bằng ID đầu cắm. Không tạo tọa độ đoán rồi đánh dấu đã đối chiếu.
4. Tạo bài thử đúng, lắp ngược, ngắt nguồn, đổi đầu vào, sai giao thức nếu áp dụng. Với cảm biến, giá trị phải phụ thuộc điều kiện mô phỏng. Một mẫu có thể có phần xem 3D đầy đủ nhưng chỉ một số chức năng hoạt động.
5. Tạo công cụ CLI cho scaffold, kiểm tra định nghĩa, xem sai lệch vị trí chân, nén GLB, tạo thumbnail và báo cáo độ phủ. Đăng ký hành vi qua danh sách cho phép. Không import file thực thi từ dự án người dùng.
6. Mở rộng theo từng lô 10–20 loại, ưu tiên khả năng hoàn thành dự án. Theo dõi riêng số chi tiết xem được, đấu được, chạy được và đã đối chiếu. Không đếm giá trị điện trở hoặc màu dây như loại linh kiện mới.

## C03 · Biến thể có mã hãng

[Danh sách](../packages/catalog/hardware.ts) gồm 41 linh kiện dựng đúng tỷ lệ. Mỗi mã có part.json, anchors.json và mechanical.json ghi nguồn, giấy phép, định mức và giới hạn. BB830 tính tọa độ lỗ bằng công thức trong [layout.ts](../packages/scene-3d/layout.ts). Khi thêm mã mới cùng họ, bổ sung vào danh sách này, hình trong bake-models.mjs, lý thuyết trong notes.json và mô hình trong [meter.ts](../packages/circuit/meter.ts). Linh kiện hai chân khai báo leads, linh kiện nhiều chân khai báo plug trong mechanical.json để cắm lên bảng. Xem [phiếu 1](evidence/C03-parts.md) , [phiếu 2](evidence/C03-parts-2.md), [phiếu 3](evidence/C03-parts-3.md) và [phiếu C04](evidence/C04.md). IC khai báo chip trong mechanical.json, hành vi nằm trong [chips.ts](../packages/circuit/chips.ts).

## M04 · Bộ chuyển đổi thực hành IoTLab v1

[Chín định nghĩa](../packages/catalog/training.ts) do dự án tự thiết kế. Mỗi định nghĩa có ID riêng bắt đầu bằng lab-, version 1 và trường family đối chiếu với kế hoạch. Không sao chép bản vẽ hoặc phân phối tài sản từ hãng. Mô hình Three.js, ký hiệu và vị trí chân đều do dự án tự dựng. Trạng thái của cả chín là mô phỏng chức năng. Tên họ mô tả nội dung học, không chứng nhận tương thích với một mã hàng vật lý.

Mỗi mô hình có hai cổng nguồn V và G đi tới mạng 3V3 và GND của DevKitC ảo. Coi nguồn phụ, kéo lên đường dữ liệu, chuyển mức và driver tải bên trong bộ chuyển đổi là lý tưởng. Không tính dòng cấp, xung quá độ, điện áp đầu vào hoặc tải thực. Đường dẫn dây không thay đổi giá trị điện. Các chân tín hiệu phải đi tới GPIO theo code. Các cổng ảo chạy trong cùng Worker với MicroPython và C. [Bàn tín hiệu](workshop.md) vẫn có thể dùng độc lập.

| Họ | Cổng ảo | Hành vi và giới hạn v1 |
| --- | --- | --- |
| LDR và biến trở | OUT | Đầu vào 0–100% dùng chung một thanh. ADC tuyến tính 0–4095. LDR cho thử đảo hai đầu bộ chia áp. |
| DHT22 | DATA | Nhiệt độ 0–50 °C và độ ẩm 0–100%, số nguyên. Chờ ít nhất 2.000 ms giữa hai mẫu, không mô phỏng bit hoặc checksum. |
| SSD1306 | SDA, SCL | Cùng một thiết bị, hai GPIO khác nhau, địa chỉ 0x3C. Chỉ ghi cặp số nhiệt độ và độ ẩm, không giải mã lệnh điểm ảnh. |
| HC-SR04 | TRIG, ECHO | 1–200 cm với 58 µs/cm. Giá trị 0 hoặc vượt timeout trả −1. Không dựng sóng siêu âm. |
| SG90 | PWM | Ánh xạ quy ước 1.000–2.000 µs thành 0–180°, không mô phỏng quán tính hoặc lực. |
| RGB | R, GREEN, B | Mức số hoặc PWM 0–255 từng kênh. G là mass. |
| Còi | PWM | Chỉ báo 0–20.000 Hz. Không tạo âm thanh. |
| Relay | IN | Tiếp điểm thường hở của tải ảo tích hợp, đóng khi mức cao. |

[Chạy bài và kiểm tra riêng](../content/vi/lessons/academy.md) · [Kiểm thử](../tests/simulation/academy.test.ts). Chạy `node tools/quality/catalog-audit.mjs` để đối chiếu mục MVP, định nghĩa, kho, BOM và tên chân. Kết quả không xác nhận độ chính xác phần cứng.
