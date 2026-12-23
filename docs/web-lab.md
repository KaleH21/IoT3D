# Đánh giá IoTLab 3D và cách chạy dự án ngay trên web

Xem [C và Monitor](c-monitor.md), [kế hoạch cập nhật](../plan/README.md) và [ảnh bàn thực hành](evidence/assembly.png).

## Hiện trạng ngày 22/12/2026

**Có thể lắp, viết code và chạy ngay trong trình duyệt cho các mô hình đã hỗ trợ.** Người học mở [bài LED](../content/vi/lessons/blink.md), bấm chạy và xem tín hiệu. Với [bài tín hiệu ảo](../examples/gpio-input/README.md), người học còn có thể đổi đầu vào lúc chương trình đang chạy. Bài học, dự án mới và tệp nhập dùng chung bộ chạy. Mở một dự án không tự khởi động code.

Bản gốc đã có 38 chân ESP32, 170 lỗ, LED, điện trở, bộ gộp mạng điện và 16 test. 146 mục trong [kế hoạch kho](../planning/catalog.json) gồm cả linh kiện chưa có hành vi. Thư mục assets trống không ngăn thử bài đầu vì [cảnh](../apps/web/src/Scene.tsx) dựng hình bằng code. Mỗi linh kiện tiếp theo cần cả sơ đồ chân, hình học, mô hình điện, API điều khiển và phép thử. Một tệp GLB chỉ giải quyết phần hiển thị.

| Tình huống | Có thể thử | Giới hạn |
| --- | --- | --- |
| Lắp mạch | Di chuyển và xoay bo, bảng cắm. Chọn hai chân, rút kết nối, đổi màu, đảo LED, thay Ω, hoàn tác | Điểm đặt và kích thước gần đúng. Dùng danh sách khi chân bị che. Chặn tự cắm trùng lỗ. Chưa kiểm tra va chạm toàn thân |
| Code | CodeMirror, MicroPython 1.27.0 và C qua WASM, hàm GPIO, đồng hồ ảo, print và printf | Một bo, chạy main.py hoặc main.c. Chưa giả lập CPU, ngắt, DMA, mọi thư viện hoặc thời gian thực của ESP32 |
| Điện | GPIO xuất → điện trở → LED đỏ → GND, nhiều nhánh độc lập, đọc mức số trên mạng, một nguồn thử 0/1 | Mức cao 3,3 V, điện áp LED lý tưởng 2 V, dòng mA bằng 1300/R. Không giải mạng analog hay đánh giá công suất, độ an toàn |
| Lưu và mở | IndexedDB, đổi tên, nhân bản, xuất và nhập JSON v2 thành bản mới | Dữ liệu riêng theo origin. Chưa đồng bộ, chưa quản lý xung đột nhiều tab. Mở cùng ID trên máy khác chưa chia sẻ dữ liệu |
| Phần cứng | Chạy bài không cần bo thật, khóa API hay backend | Chưa biên dịch Arduino/ESP-IDF, chưa nạp bo, chưa có Wi-Fi và MQTT |

## Đường đi của một lần chạy

1. [Bộ đọc](../packages/model/lab.ts) nâng mẫu v1 kèm main.py thành v2. Mỗi bản có ID dây, vị trí, góc quay, bo đích, mã nguồn và GPIO thử tùy chọn. Tệp nhập v2 tối đa 512 KiB, 24 linh kiện, 80 dây, 48 chân cắm và 32.768 ký tự cho mỗi ngôn ngữ. Tệp lỗi giữ nguyên bản đang mở.
2. [Lõi điện](../packages/circuit/digital.ts) dùng [mạng tiếp điểm](../packages/circuit/connectivity.ts) để kiểm tra dây và nguồn. Địa chỉ chân là ID linh kiện ghép ID chân vật lý, ví dụ u1.J2-9 tương ứng IO25 trên [bo được chọn](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32/esp32-devkitc/user_guide.html). Kéo bảng giữ nguyên mạng. Kéo riêng LED hoặc điện trở cho phép rút và tự cắm lại. Xem [quy tắc đặt linh kiện](../packages/assembly-engine/place.ts) và [tra cứu bo](../plan/05-esp32-inspector.md).
3. [Bộ điều phối](../apps/web/src/useRunner.ts) tạo Worker và vùng nhớ mới cho mỗi lần chạy. [Worker](../apps/web/src/workers/simulation.ts) chọn [MicroPython WebAssembly](https://github.com/micropython/micropython/blob/v1.27.0/ports/webassembly/README.md) cùng [lớp tương thích](../packages/runtime/micropython/board.py) hoặc [trình biên dịch C](../apps/web/src/workers/c.ts). Hai đường dùng chung lõi GPIO. Khi chương trình ghi, mạch tính lại LED. Khi đọc, VM lấy mức hiện tại theo mạng, kể cả tín hiệu thử do người học chọn.
4. Worker chờ ở sự kiện ghi, cấu hình hoặc ngủ. Một ô nhớ cho phép đi tiếp, một ô lưu mức thử. Bước tiếp đi đến sự kiện kế tiếp. Thời gian ảo tính theo microsecond, chỉ tăng theo khoảng ngủ đã mô phỏng. Đồ họa hoặc tab nền có thể làm chạy chậm hơn đồng hồ thực. Monitor giữ 100 mục gần nhất của từng kênh Output và GPIO, xuất CSV theo bộ lọc.
5. Dừng sẽ [hủy Worker](https://developer.mozilla.org/en-US/docs/Web/API/Worker/terminate), bỏ sự kiện muộn. Sửa dây hoặc nguồn khi chạy đòi hỏi chạy lại. Kết thúc bình thường giữ mức cuối để quan sát. Lần chạy mới đặt lại tín hiệu thử về 0, trạng thái chân và log.

## Triển khai và điều kiện mở cho cộng đồng

### Chạy hai origin trên máy

1. Từ thư mục gốc, chạy `pnpm build`, sau đó `pnpm isolated`. Giữ hai cổng 5190 và 5191 trống trước khi khởi động. Dừng máy chủ trước khi build lại.
2. Mở [ứng dụng](http://localhost:5190), chọn **Hai LED độc lập**. Thanh trên hiện **VM tách biệt**. Nếu cần dùng dự án từ dev, xuất JSON ở dev rồi nhập tại đây. IndexedDB tách theo origin.
3. Bấm **Chạy mô phỏng**. [Bộ điều phối](../apps/web/src/runtimeSession.ts) tạo iframe ở `http://127.0.0.1:5191` và một MessageChannel riêng cho từng phiên. [Cầu nối](../apps/web/src/bridge.ts) kiểm tra nguồn, cửa sổ cha và dữ liệu mạch. Chỉ mã đang chọn và thông tin mạch được chuyển sang VM. Worker và SharedArrayBuffer ở bên VM. Dừng sẽ đóng kênh và gỡ iframe. Nếu VM không khởi tạo được thì phiên báo lỗi.
4. Hai máy chủ chỉ lắng nghe loopback. CSP ứng dụng chặn Worker tại chỗ. CSP của VM chỉ cho kết nối tới chính origin VM. [Máy chủ tĩnh](../tools/quality/isolated.mjs) chỉ nhận GET với Host tương ứng và giới hạn tệp cho VM. Chế độ dev và preview thông thường vẫn khởi tạo Worker cùng origin.

Dùng [lệnh README](../README.md) để phát triển. Khi thử máy chủ tĩnh, phục vụ nội dung apps/web/dist trên HTTPS ở gốc miền và chuyển đường dẫn /lab/* về index.html. Giữ đúng MIME application/wasm và JavaScript cho .mjs, không chuyển URL tệp thiếu sang HTML. Cấu hình [Vite](../apps/web/vite.config.ts) đã đặt hai header cần cho [SharedArrayBuffer](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/SharedArrayBuffer) ở dev và preview.

```http
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

Kiểm tra window.crossOriginIsolated và thử chạy sau khi cấu hình proxy. Nếu thiếu WebGL 2, người dùng vẫn có danh sách chân và Serial. IndexedDB lưu bản thiết kế. Tải lại web khi mất Internet cần thêm cache có phiên bản và thử offline.

**Phạm vi hiện tại chỉ dành cho mã tin cậy.** MicroPython khởi tạo heap 1 MiB trong mô-đun có bộ nhớ tuyến tính 3 MiB, bao gồm cả runtime. Chương trình C và Arduino có tối đa 8 MiB bộ nhớ tuyến tính. Watchdog dành 10 giây khởi động, 5 giây biên dịch C và tạo mô-đun, 3 giây cho mỗi đoạn thực thi trước khi nhường quyền. Monitor giới hạn 500 dòng, 64 KiB, 50.000 sự kiện và mỗi lần ngủ tối đa 60 giây. Chưa giới hạn cứng heap JavaScript của compiler hoặc toàn bộ tiến trình trình duyệt.

Trước khi nhận mã cộng đồng, cần dành riêng miền chạy không chứa cookie hay dữ liệu người dùng, rà soát API host từ lúc biên dịch, xác thực đầy đủ thông điệp trả về, giới hạn CPU và tổng bộ nhớ ở cấp tiến trình. Hai origin trên loopback giúp tách dữ liệu khi thử cục bộ. Cookie của dịch vụ khác trên cùng hostname và các tài nguyên trên chính origin VM vẫn cần được xem xét khi triển khai.

## Nên bổ sung theo thứ tự nào?

| Ưu tiên | Việc cần làm | Tiêu chí nghiệm thu |
| --- | --- | --- |
| P0 · M01–M03 | Hiệu chỉnh anchor, chọn và tô sáng chân, kiểm tra va chạm và điểm uốn dây, báo lỗi có vị trí, mở rộng kiểm tra mạch chưa hỗ trợ | Kiểm tra đủ 212 điểm chọn khi xoay, 20 lần hoàn tác và làm lại, tải lại không mất dây. Đo p95 trên Iris Xe theo [A01–A07](acceptance.md) |
| P0 · Độ tin cậy | Phục hồi sau lỗi ghi, bảo vệ bản cũ khi nhiều tab, thử mất WebGL, cô lập runtime trước khi chia sẻ | Tệp sai, quota đầy hoặc sự cố VM không làm mất thiết kế. Dừng và chạy lại được. Hoàn thành kiểm tra quyền nêu trên |
| P1 · M04 | Nút nhấn và pull-up trước, sau đó ADC, PWM, LDR, DHT22, OLED I²C, cảm biến khoảng cách và servo | Đủ [5 bài](academy.md), 15 mục thực hành. Có mẫu, tự lắp, thử sai và chấm theo tín hiệu cho mỗi bài. Nguồn thử GPIO hiện tại chưa thay thế bài nút bấm |
| P1 · M05 | Hai bo và MQTT ảo trong dự án, đồng hồ chung, đồ thị, kịch bản mất kết nối | Đổi cảm biến làm thay đổi bản tin và tải bên nhận. Hai dự án cùng topic không nhận nhầm |
| P2 · M06–M07 | Vật lý và cảm biến cho xe, drone. Quản lý phiên bản, tài khoản tùy chọn, chia sẻ có thể thu hồi | [Thay vật cản](world.md) làm đổi phép đo và lệnh motor. [Phân quyền](platform.md) được kiểm tra trên máy chủ |
| P2 · M08–M09 | Xuất mã, dịch vụ build cô lập, thử giả lập theo ngoại vi, kết nối bo thật theo lựa chọn. Hoàn tất CI, sao lưu, phục hồi và phát hành | Đánh giá riêng build thành công, chạy được firmware, tín hiệu vào/ra và nạp bo. Không suy ra kết quả từ nhau |

Kết luận cho bản học tập đầu tiên là hoàn thiện đường đi từ mạch đến tín hiệu, rồi mở rộng từng bài. Có thể triển khai các bài MicroPython đã hỗ trợ mà chưa cần dựng backend tài khoản, dịch vụ biên dịch hoặc tải hàng loạt mô hình 3D.
