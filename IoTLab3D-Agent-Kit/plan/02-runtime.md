# 02 · Ngôn ngữ và Monitor

## P0 · Kiểm chứng phần đã tích hợp

- [x] Giữ hai bản mã theo dự án, đổi ngôn ngữ không ghi đè, đọc tệp v2 MicroPython cũ. Mỗi lần chạy chỉ thực thi tệp đang chọn.
- [x] Biên dịch C trong Worker, dùng chung lõi mạch và đồng hồ với Python. Thử [LED](../examples/blink/main.c), [đọc GPIO34](../examples/gpio-input/main.c), in kết quả và dừng vòng lặp bận.
- [x] Tách bộ lọc Tất cả, Output, GPIO. Cho tắt tự cuộn và xóa nhật ký. Giữ 100 bản ghi mỗi kênh, tải CSV theo bộ lọc với thời gian ảo tính bằng µs.
- [ ] Lập bảng hỗ trợ C theo bài thử cho mảng, con trỏ, kiểu số, UTF-8, printf, tràn vùng nhớ, ký hiệu chưa định nghĩa và sai dòng. Thêm ánh xạ lỗi về CodeMirror và nút nhảy tới dòng.
- [ ] Đo giới hạn thời gian biên dịch và bộ nhớ, đo chi phí tải compiler. Kiểm tra output quá dài, không xuống dòng, tăng tốc mô phỏng, tạm dừng giữa hai lần đọc.
- [ ] Thêm đồ thị theo thời gian ảo, nhập ký tự qua hàng đợi Serial và lựa chọn ký tự kết thúc dòng. Khóa khả năng nhập cho API chưa hỗ trợ.

**Nghiệm thu.** C và Python cho cùng cạnh ở 0/500/1000, 0/100/200 và 0/100/600 ms. Rút GND hoặc đổi GPIO làm LED tắt dù stdout vẫn còn. Không lẫn output qua 20 lần dừng. Không tự chạy tệp nhập. Kiểm tra cả dev, preview, trang tĩnh HTTPS có COOP/COEP.

## P0 · Trước khi mở cho mã không tin cậy

- [ ] Cô lập origin, giới hạn import cho từng runtime, chặn quyền mạng và dữ liệu dự án khác. Kiểm thử CPU, bộ nhớ, dung lượng log, CSP và khôi phục sau lỗi. Xem [ràng buộc hiện tại](../docs/web-lab.md).
- [ ] Rà soát phiên bản, giấy phép và khả năng duy trì compiler. Chỉ phát hành sau khi có kiểm tra tương thích và tài liệu giới hạn.

## P2 · M08, firmware thật

Tách ba mục tiêu có test độc lập. Xuất dự án ESP-IDF theo cấu trúc chuẩn với app_main và các thư viện đúng phiên bản. Biên dịch riêng trong môi trường giới hạn theo [M08](../prompts/phases/M08-firmware.md). Sau đó kiểm tra giả lập CPU và đường GPIO hai chiều. Chỉ mở nạp bo khi người dùng chọn thiết bị và xác nhận. Arduino C++ cần cấu hình khác cho setup, loop, Serial và thư viện. Kết quả C → WASM hiện tại không được dùng làm bằng chứng chạy firmware.
