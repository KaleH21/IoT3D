# 01 · Bàn 3D và khả năng thao tác

## P0 · Chọn đúng, nối đúng

- [x] Tăng diện tích mặc định. Cho ẩn và mở lại từng sidebar, thu Monitor, kéo thanh chia Monitor hoặc dùng phím mũi tên, lưu bố cục trên máy.
- [x] Bổ sung nhãn mô-đun, đầu USB, hàng chân, lỗ cắm có viền, thân LED trong mờ, vạch màu và bóng đổ. Dữ liệu hình học neo tại [layout.ts](../packages/scene-3d/layout.ts).
- [x] Bàn trắng, code và thông tin ở bên phải. Kéo từ thư viện, chọn, xóa, hoàn tác, tự cắm LED và điện trở vào hai lỗ trống. Khi kéo bảng, cập nhật cùng lúc thân, chân, linh kiện cắm và dây.
- [x] Kéo dây với nét đứt. Bấm thân dây hoặc đầu cắm, nhấn Delete để xóa đúng dây. Xóa linh kiện kèm các liên kết và hoàn tác bằng một thao tác. Tô sáng nhóm thông điện sau khi chọn chân đầu. Tra cứu riêng qua [kế hoạch 05](05-esp32-inspector.md).
- [x] [Bảng hiệu chỉnh](../apps/web/src/Calibration.tsx) ghi đơn vị, mặt trước và sai lệch XZ của J2/J3 theo bản vẽ DevKitC V4. Độ cao và thân linh kiện vẫn ghi gần đúng.
- [x] [Kiểm tra 212 điểm](../docs/evidence/M01.md) ở góc trên và góc xiên với bốn hướng xoay. Đánh dấu chân bị che, cho chọn lại qua danh sách.
- [x] [Điểm uốn và kiểm tra va chạm](../docs/evidence/M02.md) theo hộp bao và đường dây. [Thử tập trung và vừa toàn mạch](../tests/e2e/calibration.spec.ts).
- [x] [Góc mặt dưới và chế độ chỉ hiện chân và dây](../docs/evidence/M01.md) dùng cùng tọa độ với chế độ lắp.
- [x] [Đo 48 cấu hình](../docs/evidence/m01-underside.json) khi kéo và xoay ESP32, chồng dây và xem mặt dưới. Phân biệt trùng vị trí, dây che và thân che.

**Nghiệm thu.** Tất cả điểm nhìn thấy trả đúng ID. Kéo và xoay không đổi kết quả điện. Không nối hai dây chỉ vì chúng cắt nhau. Xuất và nhập giữ nguyên dữ liệu sau 20 lượt undo và redo. Kiểm thử lại trên 1366×768, 1920×1080, 1024×768 và 390×844.

## P1 · Chi tiết và hiệu năng

- [x] Tách vật thể tĩnh khỏi cập nhật GPIO và thời gian. Gộp hình học lặp, tái sử dụng vật liệu và tắt bóng khi thiết bị chậm. [Đo p95 trước và sau trên cảnh chuẩn và cảnh tải](../docs/evidence/M01.md).
- [x] Tạo ảnh thu nhỏ từ cùng mô hình. Chưa dùng GLB bên ngoài. Nếu bổ sung, ghi nguồn, quyền phân phối, đơn vị, biến thể và tọa độ chân trong [assets](../assets/README.md).
- [x] [Kiểm thử Chrome](../tests/e2e/calibration.spec.ts) khi mất hoặc thiếu WebGL, đổi kích thước, chạm liên tục mô phỏng, hết dung lượng và phục hồi dự án.
- [x] Đo [p95 trên Iris Xe](../docs/evidence/m01-iris-xe.json) ở 1366×768 với Blink, cảnh tải và khi chạy chương trình. Sau tối ưu, ba lượt chạy chương trình đều dưới 33,4 ms.
- [x] [Đo sau 20 lần đóng mở](../docs/evidence/M01.md) bằng Chrome. JS heap vẫn tăng nhẹ ở 5 lần cuối.
- [ ] Thử cảm ứng trên thiết bị thật và theo dõi bộ nhớ lâu hơn theo [tiêu chí nghiệm thu](../docs/acceptance.md).
