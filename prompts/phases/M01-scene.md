# M01 · Bàn thực hành 3D

Đọc [quy ước](../../AGENTS.md), [prompt chính](../../PROMPT_IOTLAB_3D.md), [tài liệu liên quan](../../docs/design.md) và [nhật ký](../../STATUS.md). Xem mã và bằng chứng thực tế trước khi sửa.

**Phạm vi chính** — apps/web/src/features, packages/scene-3d, packages/project-manager, assets.

## Triển khai

Tạo dự án trắng và bản sao ví dụ. Chuyển đổi đơn vị, tải catalog, định nghĩa anchor, dựng bo và các linh kiện. Ràng buộc vị trí r1 và d1 theo các lỗ đã cắm, không đặt cả hai ở gốc tọa độ. Dùng ánh sáng khuếch tán và bóng tiếp xúc vừa phải.

Tạo chế độ kiểm tra anchor và nhãn. Thử xoay 90° và 180°, chọn chân qua tên, lật mặt sau, thực hiện cùng thao tác bằng bàn phím. Lưu bản thiết kế trong IndexedDB với trạng thái dirty và lỗi ghi rõ ràng.

## Nghiệm thu

Chụp góc xiên, từ trên, cận cảnh và màn hình 1366×768. Kiểm tra 38 chân bo, 170 lỗ và bốn đầu LED/điện trở chọn đúng. Tải lại trang và so sánh tọa độ, hướng, ID và tên.

Ghi lệnh, kết quả thật, đường dẫn bằng chứng và giới hạn theo [mẫu báo cáo](../../templates/evidence.md). Chạy kiểm tra hồi quy, cập nhật trạng thái và tiếp tục theo phạm vi phiên làm việc.
