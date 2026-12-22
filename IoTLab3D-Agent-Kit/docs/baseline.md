# IoTLab 3D · Khung kiến trúc cho phòng thực hành điện tử tiếng Việt

> Tài liệu lưu lại hiện trạng kit ban đầu. Xem [bản web hiện tại](web-lab.md) và [nhật ký](../STATUS.md) để biết phần đã triển khai.

Bộ khởi đầu cho người thiết kế và lập trình. Đọc [kiến trúc](architecture.md), sau đó mở [bài thực hành đầu tiên](../content/vi/lessons/blink.md) và [dự án mẫu](../examples/blink/project.json).

## Dùng thử phần kiểm tra kết nối

Dùng Node.js 24, mở terminal tại thư mục chứa package.json và chạy `npm test`. Các kiểm thử dùng thư viện chuẩn của Node, không cần cài thêm gói. Dữ liệu mẫu được kiểm soát trước. Trước khi nhận dự án từ người dùng, cần thêm bước xác thực định dạng và giới hạn kích thước.

| Đường dẫn | Nội dung |
| --- | --- |
| apps/web/src/features/ | Thư mục dự kiến cho quản lý dự án, bàn 3D, trình soạn code, bài học và cửa sổ Serial |
| apps/web/src/workers/ | Vị trí dự kiến cho tiến trình nền chạy mô phỏng |
| packages/model/project.ts | Kiểu dữ liệu TypeScript của bài mẫu |
| packages/catalog/ | Bốn định nghĩa linh kiện, bao gồm danh sách 38 chân của đúng biến thể bo và kết nối bên trong bảng cắm |
| packages/circuit/connectivity.ts | Mã gộp nhóm chân thông nhau và phát hiện một số xung đột |
| packages/scene-3d/, packages/runtime/, packages/robotics/ | Vị trí dự kiến cho bộ dựng hình, môi trường chạy code và mô phỏng cơ học |
| assets/source/, assets/models/ | Vị trí dự kiến cho bản thiết kế gốc và mô hình GLB đã tối ưu |
| content/vi/ | Bài thực hành và thẻ tra cứu bằng tiếng Việt |
| examples/blink/ | Dự án mẫu và chương trình MicroPython dùng cho bo đích |
| tests/ | 16 kiểm thử dữ liệu chân và kết nối |
| docs/ | Kiến trúc, mốc kiểm chứng và hướng mở rộng |

## Phạm vi mã nền

Bộ khung chưa có giao diện web, tài nguyên 3D, trình chạy MicroPython hoặc bộ giải điện. Lệnh kiểm thử chỉ thực thi TypeScript. Kiểm tra xung đột nguồn dựa trên nhãn các đường nguồn trong bộ mẫu, chưa xét linh kiện chủ động, trở kháng, nguồn cách ly hoặc khả năng chịu tải. Vị trí trên bàn là gợi ý bố cục. Cần đối chiếu bản vẽ cơ khí trước khi đặt điểm bắt chân 3D. Mỗi đầu nối vật lý trong bài mẫu chỉ nhận một chân cắm hoặc một đầu dây.

## Bước triển khai tiếp theo

Dựng cảnh từ dự án mẫu, dùng cùng ID cho điểm bắt trên mô hình và đầu dây. Làm thao tác rút dây GND bằng chuột và hiển thị kết quả tính lại của buildConnectivity. Khi thao tác này chạy đúng, nối bộ chạy MicroPython và mô hình LED để kiểm chứng cả đường đi từ mã nguồn đến hình ảnh.
