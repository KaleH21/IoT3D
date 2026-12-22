# Bản đồ repository

Các thư mục có README là ranh giới trách nhiệm. Tệp .gitkeep chỉ giữ thư mục qua Git. Tạo manifest của workspace khi bắt đầu triển khai phần tương ứng. Không tạo module giả để đủ số lượng.

| Khu vực | Trách nhiệm |
| --- | --- |
| [apps/web](../apps/web/README.md) | Ứng dụng React và Vite. Khởi tạo M00 trong thư mục hiện tại, giữ lại chỉ dẫn. |
| [apps/api](../apps/api/README.md) | NestJS cho đồng bộ dữ liệu và quyền, từ M07. Không bắt app học phụ thuộc backend. |
| [apps/compiler-service](../apps/compiler-service/README.md) | Biên dịch cô lập từ M08, tách đường build khỏi runtime mô phỏng. |
| [packages/model](../packages/model/README.md) | Kiểu miền dùng chung, validator và migration từ v1. |
| [packages/scene-3d](../packages/scene-3d/README.md) | Chỉ nhận dữ liệu hiển thị và phát thao tác. Không quyết định tín hiệu điện. |
| [packages/assembly-engine](../packages/assembly-engine/README.md) | Ràng buộc hình học và lắp chi tiết. Đổi tọa độ không tự tạo dây. |
| [packages/wiring-engine](../packages/wiring-engine/README.md) | Công cụ nối chân, đi dây và hiển thị lỗi điểm cắm. |
| [packages/circuit](../packages/circuit/README.md) | Tạo mạng, kiểm tra nguồn, giải trạng thái và trả chẩn đoán có vị trí. |
| [packages/runtime](../packages/runtime/README.md) | Bộ chạy code, đồng hồ và ranh giới quyền. Phải có khả năng dừng từ ngoài. |
| [packages/protocols](../packages/protocols/README.md) | Tách giao thức và simulator từng thiết bị. Ghi giới hạn timing. |
| [packages/robotics](../packages/robotics/README.md) | Mô phỏng chuyển động, cảm biến và phản hồi tới chương trình người học. |
| [packages/catalog](../packages/catalog/README.md) | Giữ các part.json theo type/version. Phân nhóm trong chỉ mục để không đổi đường dẫn ví dụ. |
| [packages/learning-engine](../packages/learning-engine/README.md) | Chấm theo hành vi, gợi ý và tiến độ. Không so sánh nguyên văn source. |
| [packages/project-manager](../packages/project-manager/README.md) | Quản lý command, revision, lưu cục bộ và xuất nhập toàn bộ project. |
| [packages/ui](../packages/ui/README.md) | Component UI dùng chung, tiếng Việt có dấu, bàn phím và độ tương phản. |
| [packages/shared](../packages/shared/README.md) | Chỉ chia sẻ hàm thuần đã có nhiều nơi dùng. Không gom logic miền vào đây. |
| [packages/config](../packages/config/README.md) | Chứa cấu hình dùng chung khi phát sinh nhiều workspace. |
| [assets](../assets/README.md) | Lưu nguồn, dẫn xuất và thông tin giấy phép riêng. Tối ưu trước khi chuyển ra web. |
| [content/vi](../content/vi/README.md) | Bài học và thẻ kiến thức dùng tiếng Việt. Dữ liệu xem trước cần phân biệt với bài chạy được. |
| [examples](../examples/README.md) | Mỗi ví dụ có thiết kế, chương trình, hướng dẫn và cách xác minh. |
| [tests](../tests/README.md) | Giữ test nền Node, bổ sung test ứng dụng và E2E trong các suite riêng. |
| [tools](../tools/README.md) | Công cụ nội bộ cho danh mục, asset và chất lượng. |
| [infrastructure](../infrastructure/README.md) | Cấu hình môi trường phát triển và tài liệu triển khai. Không tự xuất bản. |
