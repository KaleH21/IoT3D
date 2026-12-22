# M03 · Chương trình điều khiển mạch

Đọc [quy ước](../../AGENTS.md), [prompt chính](../../PROMPT_IOTLAB_3D.md), [tài liệu liên quan](../../docs/runtime.md) và [nhật ký](../../STATUS.md). Xem mã và bằng chứng thực tế trước khi sửa.

**Phạm vi chính** — packages/runtime, packages/protocols, packages/circuit, apps/web/src/workers.

## Triển khai

Nối CodeMirror 6, Worker và lõi điện bằng hợp đồng phiên chạy. Runtime phát pinWrite, mạch tính lại trạng thái tại cùng thời điểm và trả pinRead. Xây mô hình đầu tiên cho LED và nhánh điện trở nối tiếp, báo rõ giới hạn. Thêm Serial với giới hạn và số dòng.

Thực hiện các ca mục 06 của prompt chính. Thử biểu thức tính thời gian, tên biến khác, gọi hàm và hai LED độc lập. Kết quả vẽ phải lấy từ trạng thái điện. Đi dây khi đang chạy phải tạm dừng an toàn, cập nhật rồi tiếp tục hoặc yêu cầu khởi động lại có giải thích.

## Nghiệm thu

Lưu trace theo thời gian ảo cho 500/500, 100/100, 100/500, GND hở, đổi GPIO, LED ngược, nguồn tắt. Dừng và khởi động liên tục 20 lần, không nhận sự kiện cũ. Test lỗi cú pháp có số dòng và while True không ngủ.

Ghi lệnh, kết quả thật, đường dẫn bằng chứng và giới hạn theo [mẫu báo cáo](../../templates/evidence.md). Chạy kiểm tra hồi quy, cập nhật trạng thái và tiếp tục theo phạm vi phiên làm việc.
