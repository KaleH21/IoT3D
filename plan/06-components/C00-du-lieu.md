# C00 · Hồ sơ biến thể và công cụ nhập

[Chỉ mục](README.md) · M01–M04 · Phụ thuộc **Bắt đầu tại đây** · [Phiếu nghiệm thu](phieu.md)

**Mục tiêu đầu tiên** là thêm một nút nhấn bốn chân có mã xác định mà vẫn mở được bài nút ảo cũ. Thử toàn bộ quy trình với nút này, từ đọc bản vẽ đến xuất danh sách vật tư (BOM), trước khi áp dụng hàng loạt.

## 1. Đo hiện trạng

- [x] Đối chiếu [kho](../../packages/catalog), [danh sách trên web](../../apps/web/src/catalog.ts), [BOM](../../packages/model/inventory.ts) và [kế hoạch](../../planning/catalog.json) bằng [kiểm tra danh mục](../../tools/quality/catalog-audit.mjs).
- [x] [Lập báo cáo](../../docs/evidence/m04-catalog.json) các ID chỉ có trong một nơi. Bốn định nghĩa nền là ESP32, bảng mini, điện trở, LED đỏ. `button-virtual` có OUT và GND, cần giữ riêng với `push-button`. Dây đi theo công cụ nối. Nguồn USB ảo và liên kết của bàn tín hiệu giữ nhãn ảo.
- [ ] Chọn một mã nút cụ thể có bản vẽ cơ khí, sơ đồ tiếp điểm, ảnh hai mặt và quyền sử dụng rõ. Đánh số theo đúng hướng nhìn. Nếu chỉ có tên thương mại mơ hồ, ghi vào hàng chờ và lấy ứng viên có nguồn khác.

## 2. Hợp đồng đề xuất

| Dữ liệu | Nơi chịu trách nhiệm | Ràng buộc |
|---|---|---|
| ID mục kế hoạch, họ, hãng, mã đặt hàng, vỏ, revision PCB | Chỉ mục catalog | Một mục chung có thể sinh nhiều biến thể. Tên tìm kiếm, tên cửa hàng và màu sắc không quyết định danh tính |
| `type`, `version`, `pins`, `internalGroups` | `packages/catalog/<type>/part.json` | Giữ khóa cũ. Chỉ gộp tiếp điểm thông cố định. Tiếp điểm đóng theo hành vi do bộ mô phỏng xử lý |
| Nguồn, trang, hình, điều kiện đo, sai số, quyền phân phối | Hồ sơ nguồn theo phiên bản | Truy ngược từng kích thước, giới hạn và kết luận. Ghi xung đột giữa các tài liệu và cách xử lý |
| Tọa độ, hướng cắm, vị trí gắn, vùng chọn, khớp | `anchors.json` và mô tả hình học | Khóa theo ID vật lý. Có thể có hai chân cùng nhãn. Kiểm tra điểm bị mất khi thay GLB |
| Mô hình hành vi, tham số, phạm vi và phiên bản | Danh sách cho phép của lõi | JSON chỉ được chọn hành vi đã duyệt. Mã thực thi phải qua kiểm thử và duyệt mã riêng |
| ID vật trên bàn, liên kết, giá trị, hướng, phiên bản linh kiện | Mô hình dự án | Tách khỏi trạng thái đang chạy, camera và đối tượng Three.js. Giữ liên kết tới đúng định nghĩa cũ |
| Tiếng Việt, hình thu nhỏ, nguồn và mức từng tính năng | Chỉ mục sinh ra cho web | Dùng chung trong kho, tra cứu, bài học, BOM và chế độ ngoại tuyến |

## 3. Quy trình cho người biên soạn

1. [x] [Tạo nháp từ phiếu JSON](../../tools/README.md), sinh khung năm ca thử, báo trường thiếu. Cùng đầu vào cho cùng nội dung, không ghi đè tệp có sẵn. [Kiểm thử](../../tests/catalog.test.ts).
2. [x] [Thử nhập bảng B3F trang 4](../../tools/component-generator/b3f.example.json). Hai nguồn phải khớp tài liệu và số trang. Đầu ra là bản nháp, chưa duyệt giấy phép và revision sản xuất. Không tự đưa dữ liệu nhập vào kho.
3. [x] [Ghép theo ID và kiểm tra hồ sơ](../../tools/README.md). [Kiểm thử](../../tests/catalog.test.ts) cho đảo dòng, nhầm mặt, chân lạ, thiếu chân, đơn vị, giá trị vô hạn, tệp thiếu và đường dẫn ngoài gói. Hiện nhận bảng mm nhìn từ trên.
4. [ ] Thay dần các danh sách viết tay bằng chỉ mục đã kiểm tra. Giữ luồng dự án cũ qua [hợp đồng](../../docs/data-contracts.md). Khi đổi sơ đồ chân, yêu cầu bảng ánh xạ có kiểm thử, xem trước thay đổi, tạo bản sao và cho phép quay lại.

**Điều kiện qua** — Kiểm kê được cả năm định nghĩa và mọi ngoại lệ. Sinh và kiểm tra một bản nháp nút, cố ý đảo hướng đánh số và làm mất một chân để thấy kiểm tra thất bại. Mở, xuất rồi nhập lại Blink v1 và dự án v2 có nút ảo, so chân, dây, mã và BOM. Thêm biến thể cùng họ không phải sửa bảng điều khiển. Bàn giao cho C01 bản vẽ đã chọn và danh sách kích thước còn thiếu.

Tiếp theo trong tài liệu · [C01 · Dựng hình 3D và kiểm định ngoại quan](C01-mo-hinh-3d.md)
