# Quy trình đưa linh kiện vào kho

[Danh sách đề xuất](../planning/catalog.json) là backlog biên soạn, không phải danh sách linh kiện đã mô phỏng. Bốn mục seed-data có JSON cơ sở. Mỗi tên sản phẩm hoặc họ chip cần được xác định đúng revision trước khi đưa vào app. Tạo biến thể mới khi hình học hoặc mức logic khác.

[Nút nhấn ảo](../packages/catalog/button-virtual/part.json) là nguồn logic giáo dục của IoTLab, không mang mã biến thể phần cứng. Điểm OUT và GND dùng chung bởi kho, cảnh 3D và mạch. Khi GND nối về bo, OUT do nút nhấn điều khiển ở mức 0 hoặc 1. Các mục DHT22, HC-SR04, OLED, LDR và đầu ra trong Bàn tín hiệu dùng mô hình chức năng riêng, hiện được ghi rõ ngay tại kho.

1. Tìm tài liệu nhà sản xuất ghi rõ mã, revision, sơ đồ chân, kích thước, thông số và điều kiện. Ghi URL, trang, ngày truy cập. Tệp CAD và texture có thông tin tác giả, quyền phân phối và chỉnh sửa. Khi thiếu quyền, tạo mô hình riêng hoặc dùng liên kết tham khảo.
2. Giữ part.json của kit làm nguồn định nghĩa. Thêm anchors.json, behavior.ts, model.glb hoặc geometry.ts, thông tin tương thích, thẻ học và test. Chỉ tạo tệp thực sự dùng. Tách hành vi dùng chung của chip khỏi cấu hình module và mạch phụ trợ.
3. Dùng [phiếu linh kiện](../templates/part.md). Kiểm tra mọi ID pin có anchor, đúng mặt và hướng. Tên trùng như GND được phân biệt bằng ID đầu cắm. Không tạo tọa độ đoán rồi đánh dấu đã đối chiếu.
4. Tạo bài thử đúng, lắp ngược, ngắt nguồn, đổi đầu vào, sai giao thức nếu áp dụng. Với cảm biến, giá trị phải phụ thuộc điều kiện mô phỏng. Một mẫu có thể có phần xem 3D đầy đủ nhưng chỉ một số chức năng hoạt động.
5. Tạo công cụ CLI cho scaffold, kiểm tra định nghĩa, xem sai lệch vị trí chân, nén GLB, tạo thumbnail và báo cáo độ phủ. Đăng ký hành vi qua danh sách cho phép. Không import file thực thi từ dự án người dùng.
6. Mở rộng theo từng lô 10–20 loại, ưu tiên khả năng hoàn thành dự án. Theo dõi riêng số chi tiết xem được, đấu được, chạy được và đã đối chiếu. Không đếm giá trị điện trở hoặc màu dây như loại linh kiện mới.
