# 05 · Tra cứu từng chân và linh kiện trên ESP32

**Phạm vi đầu tiên** là ESP32-DevKitC V4 gắn ESP32-WROOM-32E. Chọn đúng biến thể trước khi gán tên linh kiện. Các bo 30 chân và các dòng S2, S3, C3 cần bộ dữ liệu riêng.

## Đã có trong bản thử

- 23/12/2026 · Duyệt kết quả bằng ↑ ↓ và Enter. Các chân đã khai báo đầu vào hiển thị HIGH, LOW, thả nổi hoặc chưa xác định theo bộ giải. Chưa khai báo và chưa có đầu ra vẫn hiện chưa có dữ liệu. Hai vùng U1 và J1 liên kết sơ đồ ngày 25/02/2020. [Bằng chứng](../docs/evidence/M01.md).

- [Thử GPIO25](../docs/evidence/M03.md) bằng **Tra cứu → Hiệu chỉnh điểm chọn**. Nhập tên GPIO, nhãn hoặc ID. Enter trong ô tìm chỉ chọn nếu còn đúng một kết quả. Thẻ chân hiển thị điểm nối trực tiếp, mức mô phỏng nếu có và liên kết đến bảng J2 hoặc J3.

- Bật **Tra cứu** để bấm chân mà không nối dây. Hộp thông tin hiển thị ID vật lý, nhãn và vai trò. Bấm **Esc** để trở lại lắp mạch. Có thể bấm trực tiếp mô-đun, cầu USB–UART, Micro-USB, EN và BOOT.
- [Điểm neo](../packages/scene-3d/layout.ts) dùng hệ tọa độ cục bộ. [Thông tin hiện tại](../packages/scene-3d/inspect.ts) dùng năm vùng gần đúng, có thêm giải thích cho nhóm lỗ breadboard, cực LED và chân điện trở. Xem [kiểm thử Chrome](../tests/e2e/assembly.spec.ts).
- Các khối nhỏ trang trí trên bo chưa có mã tham chiếu. Bấm vào chúng chỉ chọn bo. Chưa mô phỏng nạp chương trình, nhấn nút cơ học hoặc giao tiếp USB.

## Bước 1 · Chuẩn hóa dữ liệu và vị trí

1. Lập bảng 38 dòng từ J2-1 đến J2-19 và J3-1 đến J3-19 theo [hướng dẫn DevKitC V4](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32/esp32-devkitc/user_guide.html). Lưu type, version, revision, ID, tên in trên bo, GPIO nếu có, vai trò, hạn chế và nguồn theo mục. Giữ ID riêng cho các chân GND dù chúng chung mạng. Phân biệt hạn chế của flash, chân chỉ nhập, chân khởi động và khả năng thực sự đã mô phỏng.
2. Đối chiếu [bản vẽ kích thước](https://dl.espressif.com/dl/schematics/esp32_devkitc_v4_dimensions.pdf). Lấy mặt linh kiện, USB hướng xuống, đơn vị mm, gốc giữa PCB. Bản vẽ cho 27,94 × 48,26 mm, bước chân 2,54 mm và khoảng cách hai dãy 25,40 mm. Mô hình học tập hiện dùng 28 × 54 mm. Ghi riêng phần USB và mô-đun nhô khỏi PCB. Hiệu chỉnh đồng thời nhãn, vùng chọn, dây và chân.
3. Đối chiếu [sơ đồ nguyên lý](https://dl.espressif.com/dl/schematics/esp32_devkitc_v4_sch.pdf) với [bố trí PCB](https://dl.espressif.com/dl/schematics/esp32_devkitc_v4_pcb_layout.pdf). Ưu tiên U1 cầu USB–UART, U2 ổn áp 3,3 V, LED nguồn 5 V, đầu USB, EN, BOOT và mạch tự nạp. Sau đó nhập từng điện trở, tụ, diode và transistor theo mã trên sơ đồ. Lưu mã tham chiếu, mặt, tọa độ, kích thước, chức năng, chân hoặc mạng liên quan, trang tài liệu và trạng thái đã đối chiếu. Không suy ra trị số từ màu khối 3D.
4. Tách dữ liệu tiếng Việt khỏi hình học. Mỗi vùng dùng ID ổn định gắn với mesh hoặc hộp chọn cục bộ. Kiểm tra tự động trùng ID, vùng ngoài biên và liên kết đến chân không tồn tại. Chỉ mở thông tin cụ thể khi khớp đúng revision.

## Bước 2 · Trải nghiệm tra cứu

- Khi bấm, viền sáng đúng vùng và mở thẻ ngắn gần điểm chạm. Ví dụ **J2-9 · GPIO25** kèm chức năng vào/ra số, dây đang nối, mức do mô phỏng cung cấp và liên kết nguồn. Chỉ hiển thị mức tín hiệu nếu biết, ghi rõ trạng thái thả nổi.
- Với U1, cho biết nhiệm vụ chuyển USB sang UART, đánh dấu các chân liên quan và nút xem sơ đồ. Với linh kiện thụ động, ghi chức năng trong mạch và trị số theo đúng phiên bản. Mô-đun có nắp chắn cần hình cắt lớp riêng để xem chip bên trong.
- Khi nhiều vùng chồng nhau, ưu tiên phần nhìn thấy, cho chọn lại qua danh sách tìm kiếm. Bổ sung điều hướng bằng phím, Esc đóng và trả tiêu điểm, vùng chạm rộng trên điện thoại. Ở chế độ lắp, kéo chân vẫn tạo dây. Tra cứu không thay đổi lịch sử hay chương trình.

## Bước 3 · Nghiệm thu M01, M02 và M04

| Phép thử | Điều kiện đạt |
| --- | --- |
| 38 chân, 5 vùng cũ và từng vùng mới | So khớp tên, chức năng, nguồn và khối được tô sáng. Có danh sách mã chưa xác minh |
| Góc trên, xiên, xoay bo 0°, 90°, 180°, 270°, sau kéo và đổi zoom | Đúng mọi ID nhìn thấy. Báo riêng điểm bị che và đường chọn thay thế |
| Dây qua chân, xuyên hình chiếu, click và kéo | Không thêm dây khi tra cứu. Không bật popup khi đang kéo. So sánh JSON trước và sau |
| 1366×768, 1920×1080, 1024×768 và 390×844 | Đọc được thẻ, đóng được bằng chuột, chạm và bàn phím. Không che nút đóng |
| Cảnh tải và bo khác phiên bản | Đo p95 theo [tiêu chí](../docs/acceptance.md). Không áp nhầm dữ liệu V4 |

Lưu bảng sai lệch, các trường hợp bị che, ảnh chụp và kết quả kiểm thử trong [M01](../docs/evidence/M01.md). Tái sử dụng cách tra cứu cho từng board mới sau khi có sơ đồ riêng.
