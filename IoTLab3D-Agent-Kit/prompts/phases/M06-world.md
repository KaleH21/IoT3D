# M06 · Xe, drone và vật lý

Đọc [quy ước](../../AGENTS.md), [prompt chính](../../PROMPT_IOTLAB_3D.md), [tài liệu liên quan](../../docs/world.md) và [nhật ký](../../STATUS.md). Xem mã và bằng chứng thực tế trước khi sửa.

**Phạm vi chính** — packages/robotics, apps/web/src/features/world, examples, assets/environments.

## Triển khai

Xây trình lắp cơ khí với điểm gắn, hướng trục, khối lượng, va chạm, truyền động. Mô phỏng xe hai bánh với driver và cảm biến khoảng cách, thêm cảm biến phản xạ cho bài dò line. Tạo đường thử có vật cản di chuyển, vạch và camera theo xe.

Xây thử nghiệm quadcopter ảo trong khu vực giới hạn. Mỗi rotor tạo lực tại vị trí gắn và mô-men theo chiều quay. IMU ảo cấp dữ liệu cho điều khiển. Cho thử giữ độ cao, mất cân bằng và reset. Phân biệt chế độ đơn giản và PX4 SITL nếu có tích hợp.

## Nghiệm thu

Đưa vật cản lại gần, đổi hướng cảm biến và ngắt một motor. Quan sát chuỗi đo, lệnh và quỹ đạo. Thử mất vạch. Với drone, đổi tải, tắt lực, kiểm tra trọng lực và giữ độ cao trong dung sai công bố. So trace cùng seed ở hai FPS trong cùng môi trường.

Ghi lệnh, kết quả thật, đường dẫn bằng chứng và giới hạn theo [mẫu báo cáo](../../templates/evidence.md). Chạy kiểm tra hồi quy, cập nhật trạng thái và tiếp tục theo phạm vi phiên làm việc.
