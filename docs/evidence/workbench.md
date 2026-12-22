# Cập nhật giao diện và chạy C · 22/12/2026

## Bản lắp ráp hiện tại

[Ảnh mới](assembly.png) ở 1366×768 cho thấy bàn giữa rộng khoảng 820 px, thanh phải 342 px gồm thông tin và code. Thu gọn hai bên khi cần thêm không gian. Monitor nằm dưới bàn. Kiểm thử đạt 30/30 trên Node và 14/14 trên Chrome. Xem [chọn chân](M01.md), [kéo thả](M02.md) và [Monitor](M03.md).

## Lần đo trước khi chuyển code sang phải

Windows, Node 24.1.0, pnpm 10.15.0, Playwright với Chrome headless 159.0.8154.108. Đã kiểm tra bản build qua Vite preview. Xem [cách chạy](../../README.md) và [nguồn](../../plan/04-sources.md).

| Thử nghiệm | Kết quả |
| --- | --- |
| [Bàn 3D ở 1366×768](lab-c.png) | Vùng giữa 908×518 px, trước đây khoảng 847×495 px |
| [Thu gọn toàn bộ](lab-wide.png) | 1366×710 px. Tải lại giữ lựa chọn. Nút mở lại và phím ↑ ở thanh chia hoạt động |
| [Chọn điện trở](lab-theory.png) | Xem thuộc tính, lý thuyết, ví dụ tính dòng và liên kết nguồn. Thử bốn thẻ không làm tăng số linh kiện |
| [Màn hình 390×844](lab-mobile-code.png) và [1024×768](lab-tablet.png) | Code và Monitor dùng chung một tab ở kích thước điện thoại. Không có cuộn ngang toàn trang |
| [Kiểm thử trình duyệt](../../tests/e2e/lab.spec.ts) | 10/10 đạt. Có chạy C và Python, đổi bộ lọc, ngắt vòng bận, báo lỗi cú pháp, rút GND, đổi đầu vào ảo, thử ghi chân chỉ nhập, lưu hai bản code và tải lại |
| npm run check, pnpm lint, pnpm typecheck, pnpm build | Kiểm tra nền, lint, kiểu và build cục bộ đạt. Vite cảnh báo các gói JS chính và Three.js lớn hơn 500 kB. Compiler C tải theo nhu cầu |

## Lỗi phát hiện và giới hạn

Thử nghiệm GPIO34 ban đầu không in IN và không ghi LED khi bật tối ưu hóa mặc định của compiler 0.1.0. Đã tái hiện bằng chương trình mẫu ở Node với cùng hàm nhập. Tắt tối ưu hóa bằng setFlags('none') khôi phục thao tác đọc, ghi và printf. Bổ sung kiểm thử Chrome để ngăn tái diễn.

Ảnh là kết quả chạy phần mềm, chưa đối chiếu kích thước với thiết bị thật. Chưa đo p95 trên Iris Xe hoặc thử màn hình cảm ứng vật lý. C hỗ trợ tập con qua iotlab.h, chưa có ESP-IDF thật, Arduino C++ hoặc nạp bo. Các việc còn lại nằm trong [kế hoạch bàn thực hành](../../plan/README.md).
