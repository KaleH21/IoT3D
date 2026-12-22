# M02 · Lắp ráp và nối dây

Đọc [quy ước](../../AGENTS.md), [prompt chính](../../PROMPT_IOTLAB_3D.md), [tài liệu liên quan](../../docs/data-contracts.md) và [nhật ký](../../STATUS.md). Xem mã và bằng chứng thực tế trước khi sửa.

**Phạm vi chính** — packages/assembly-engine, packages/wiring-engine, packages/circuit, packages/model.

## Triển khai

Phân biệt liên kết cắm, dây dẫn và khớp cơ khí. Tách xem trước khỏi thao tác đã xác nhận. Hỗ trợ nối bằng hai lần nhấp, kéo dây, xóa, đổi màu, tạo điểm uốn và di chuyển bo. Chuyển lỗi dữ liệu có thể dự đoán thành chẩn đoán có mã và vị trí.

Tái tạo mạng khi có thay đổi cấu trúc, kể cả khi rút một dây. Kiểm tra tham chiếu và chiếm chỗ trước khi commit. Xóa một linh kiện cùng các liên kết phụ thuộc trong một lệnh có thể hoàn tác. Thêm migration v1 khi đổi schema.

## Nghiệm thu

Chạy lại test nền, thử một cách đấu tương đương, một đường cắt giữa rãnh, dây giao nhau, lỗ bận, nhiều phiên bản, mạch ngắn giữa hai rail. Undo và redo 20 thao tác rồi so dữ liệu chuẩn hóa. Xuất và nhập ở profile mới không mất code.

Ghi lệnh, kết quả thật, đường dẫn bằng chứng và giới hạn theo [mẫu báo cáo](../../templates/evidence.md). Chạy kiểm tra hồi quy, cập nhật trạng thái và tiếp tục theo phạm vi phiên làm việc.
