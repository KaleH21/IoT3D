# Môi trường chạy và đồng hồ ảo

Xem [phần đã chạy và giới hạn](web-lab.md) cùng [trace thực](evidence/trace.json). Các hợp đồng dưới đây là mục tiêu mở rộng.

## Hai chế độ chạy M03

[runtimeSession](../apps/web/src/runtimeSession.ts) lấy linh kiện, dây, vị trí cắm, đầu vào thử và phần chương trình đang chọn. Phiên mới không nhận các bản code khác, tên dự án, xưởng cơ khí hay dữ liệu bài học. Dev và preview tạo phiên tại chỗ. Với [hai origin](web-lab.md), một iframe theo phiên sở hữu Worker và bộ nhớ chia sẻ. Mỗi đầu kênh dùng MessagePort riêng. Khi đóng, trang loại bỏ iframe và bỏ qua sự kiện gửi muộn.

[localSession](../apps/web/src/localSession.ts) quản lý thời gian chờ và watchdog. Worker báo giai đoạn compile trước khi gọi compiler C và execute trước khi gọi main hoặc chạy mã MicroPython. Chỉ frame từ lõi mạch mới làm phiên chờ lệnh tiếp tục. Đồng hồ ảo tăng theo thời gian ngủ trong chương trình. Bộ nhớ chung dùng ba số nguyên đầu cho khóa, đầu vào và mặt nạ nút, hai số kế tiếp cho chỉ số đọc và ghi Serial, tiếp theo là 256 byte dữ liệu.

## Giao tiếp đề xuất

| Chiều | Sự kiện | Dữ liệu |
| --- | --- | --- |
| UI → điều phối | load, start, pause, step, stop, reset | sessionId, revision, seed, mô hình đã xác thực, source |
| UI → điều phối | input | thời gian áp dụng, linh kiện, thuộc tính và giá trị |
| VM ↔ mạch | configure, write, read, sleepUntil | bo, số GPIO, mode, mức, thời gian hoặc kết quả |
| Điều phối → UI | patch, serial, diagnostic, stopped | sessionId, số thứ tự, simTimeUs, phần thay đổi |

Mỗi lần chạy tạo phiên mới. Dùng số nguyên microsecond và thứ tự tăng để phân xử sự kiện cùng thời điểm. Bước một lần là bước một sự kiện mô phỏng, không tự nhận là một dòng code. Chỉ gửi trạng thái thay đổi đến renderer. Giới hạn hàng đợi, tần suất log và xử lý vòng lặp không tiến thời gian. Dừng và bỏ callback muộn khi chuyển project.

## Thử nghiệm cần làm sớm

- Chọn bản MicroPython WASM có thể đóng gói nội bộ. Kiểm chứng callback và nhường quyền thật. Một hàm Python đồng bộ không tự chờ Promise của JS. Dùng cơ chế suspend/resume được bản build hỗ trợ, hoặc VM trong Worker riêng trao đổi với bộ điều phối thông qua cơ chế đồng bộ tương thích. Với SharedArrayBuffer phải kiểm tra cross-origin isolation, tài nguyên bên thứ ba và nhánh báo thiếu khả năng. Không chặn luồng giao diện.
- Dừng khẩn cấp từ bên ngoài VM bằng terminate khi cần. Phục hồi bằng phiên mới, xóa output cũ theo chính sách rõ. Không gọi trực tiếp eval, không cho phép nạp mã JS từ project. Worker giúp tách luồng, chưa đủ làm biên bảo mật. Cô lập origin chạy code, giới hạn API host, dùng CSP phù hợp, chặn truy cập mạng và storage của ứng dụng. Thử nghiệm xác nhận trước khi cho chạy mã chia sẻ.
- VirtualBoard ánh xạ GPIO sang chân đúng biến thể. Sau mỗi write, xử lý thay đổi điện tới trạng thái ổn định có hạn mức. read trả kết quả từ mạng. Nếu mô hình không có, trả lỗi có thể hiểu được. Mất nguồn thì không tiếp tục phát mức chủ động.
- M03 bắt đầu với Pin, on, off, value, sleep_ms, print. M04 bổ sung input, pull, PWM, ADC, xung, DHT và tập lệnh OLED cần cho ví dụ. M05 bổ sung hai bo, UART, SPI và MQTT theo tính năng được kiểm thử. Ghi rõ bus nào mô phỏng theo giao dịch, bus nào mô phỏng mức bit.

## Quy tắc kiểm chứng

Dùng [ca kiểm tra](../tests/fixtures/acceptance.json) làm đầu vào cho integration và E2E. Sự kiện kỳ vọng chỉ dành cho test. Không nạp fixture vào code sản phẩm. Lấy mốc 0 từ lần ghi HIGH đầu tiên, kiểm tra cạnh kế tiếp trên trace mô phỏng. Khi tạm dừng, simTimeUs đứng yên. Khi đồ họa chạy chậm, các cạnh tín hiệu vẫn đúng trên trace.
