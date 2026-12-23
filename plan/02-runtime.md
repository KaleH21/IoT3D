# 02 · Ngôn ngữ và Monitor

## P0 · Kiểm chứng phần đã tích hợp

- [x] Giữ mã MicroPython, Arduino và C theo dự án, đổi ngôn ngữ không ghi đè, đọc tệp v2 MicroPython cũ. Mỗi lần chạy chỉ thực thi tệp đang chọn.
- [x] Biên dịch C trong Worker, dùng chung lõi mạch và đồng hồ với Python. Thử [LED](../examples/blink/main.c), [đọc GPIO34](../examples/gpio-input/main.c), in kết quả và dừng vòng lặp bận.
- [x] Chạy và xuất sketch Arduino cho GPIO số. Thử [LED](../examples/blink/main.ino) và [đọc GPIO34](../examples/gpio-input/main.ino) với `setup()`, `loop()`, `delay()` và Serial cơ bản. [Phạm vi API](../docs/c-monitor.md)
- [x] Tách bộ lọc Tất cả, Output, GPIO. Cho tắt tự cuộn và xóa nhật ký. Giữ 100 bản ghi mỗi kênh, tải CSV theo bộ lọc với thời gian ảo tính bằng µs.
- [x] [Bảng hỗ trợ C](../docs/evidence/M03.md) cho mảng, con trỏ, kiểu số, UTF-8, printf, tràn vùng nhớ, ký hiệu chưa định nghĩa và sai dòng. Ánh xạ lỗi về CodeMirror và nút nhảy tới dòng khi xác định được vị trí.
- [x] Đo chi phí tải compiler, thời gian biên dịch và bộ nhớ ban đầu. Kiểm tra output quá dài, không xuống dòng, tăng tốc mô phỏng, tạm dừng giữa hai lần đọc.
- [x] Giới hạn bộ nhớ tuyến tính C/Arduino ở 8 MiB và MicroPython ở 3 MiB. Tách thời gian khởi động 10 giây, biên dịch và tạo mô-đun 5 giây, thực thi 3 giây mỗi lần nhường quyền. [Kiểm thử giới hạn](../tests/e2e/runtime.spec.ts).
- [x] Chạy mẫu hai LED ở ba ngôn ngữ, nhập Serial trong MicroPython và in tiếng Việt trong chuỗi C/Arduino thông thường.
- [x] [Đồ thị theo thời gian ảo, hàng đợi Serial và ký tự kết thúc dòng](../docs/c-monitor.md). Khóa khả năng nhập cho API chưa hỗ trợ.

**Nghiệm thu.** C và Python cho cùng cạnh ở 0/500/1000, 0/100/200 và 0/100/600 ms. Rút GND hoặc đổi GPIO làm LED tắt dù stdout vẫn còn. Không lẫn output qua 20 lần dừng. Không tự chạy tệp nhập. Kiểm tra cả dev, preview, trang tĩnh HTTPS có COOP/COEP.

## P0 · Trước khi mở cho mã không tin cậy

- [x] Chế độ [hai origin cục bộ](../docs/web-lab.md) với kênh riêng, CSP và kho dự án tách biệt. Giữ chế độ dev cho mã tin cậy.
- [ ] Trước khi nhận mã cộng đồng, kiểm soát tổng bộ nhớ của compiler và CPU ở cấp tiến trình, rà soát quyền import, thông điệp và miền chạy không có cookie.
- [x] Rà soát c2wasm 0.1.0, lưu [thông báo bản quyền](../docs/c2wasm-notices.txt) và [bài thử tương thích](../tools/quality/compiler-probe.mjs). Kiểm tra bằng `node tools/quality/compiler-notices.mjs` trước khi thay đổi bản phân phối.

## P2 · M08, firmware thật

Tách ba mục tiêu có test độc lập. Xuất dự án ESP-IDF theo cấu trúc chuẩn với app_main và các thư viện đúng phiên bản. Biên dịch riêng trong môi trường giới hạn theo [M08](../prompts/phases/M08-firmware.md). Sau đó kiểm tra giả lập CPU và đường GPIO hai chiều. Chỉ mở nạp bo khi người dùng chọn thiết bị và xác nhận. Arduino C++ cần cấu hình khác cho setup, loop, Serial và thư viện. Kết quả C → WASM hiện tại không được dùng làm bằng chứng chạy firmware.
