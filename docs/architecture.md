# Thiết kế phòng thực hành 3D

Đây là thiết kế đích. [Bản web hiện tại](web-lab.md) ghi rõ khả năng đã kiểm thử và thứ tự bổ sung.

## 1. Trải nghiệm học

Có hai lối vào cùng một bàn thực hành. Người mới bắt đầu từ bài có hướng dẫn. Người đã biết lắp mạch mở dự án trống hoặc sao chép bài mẫu, đổi linh kiện và chạy thử. Cả hai dùng chung dữ liệu, công cụ và quy tắc điện.

- Trên cùng có tên dự án, hoàn tác, làm lại, kiểm tra, chạy, tạm dừng, chạy từng bước và đặt lại.
- Bên trái là kho linh kiện tìm theo tên, mã, từ đồng nghĩa tiếng Việt, loại tín hiệu và mức hỗ trợ.
- Giữa là bàn 3D. Có góc nhìn từ trên để cắm dây, góc xiên để xem chiều chân, chế độ làm mờ vật che khuất và tô sáng tất cả chân đang thông nhau. Góc nhìn từ trên vẫn là cùng cảnh 3D.
- Bên phải có các thẻ hướng dẫn, thuộc tính, chân và mã nguồn. Khi chọn một lỗi, camera tập trung vào đúng chân liên quan.
- Phía dưới là Serial, lỗi và đồ thị. Khi chạy xe, chuyển camera sang đường thử và giữ cửa sổ code bên cạnh.

## 2. Nguồn dữ liệu chung

Mỗi linh kiện trong kho có type và version. Mỗi linh kiện đặt lên bàn có ID riêng. Dây tham chiếu đến ID linh kiện và ID chân vật lý. Ví dụ u1.J2-9 là chân thứ 9 trên hàng J2 của bo u1. Trong biến thể đang dùng, chân này có nhãn IO25 và được điều khiển bằng GPIO25.

Đồ họa ánh xạ mỗi chân sang một điểm cục bộ trên mô hình. Khi xoay hoặc di chuyển bo, tính lại vị trí thế giới của đầu dây. Không tìm lại kết nối bằng cách so khoảng cách giữa hai vật mỗi khung hình. Chỉ xác lập kết nối sau khi thả vào tiếp điểm hợp lệ. Dây giao nhau trong không gian vẫn độc lập.

Với bảng cắm thử, mô tả rõ các lỗ cùng tiếp điểm và đoạn ngắt của thanh nguồn theo đúng mẫu. Chân linh kiện cắm vào lỗ tạo một liên kết riêng. Một điện trở nối hai nhóm nút qua giá trị điện trở. Gộp hai đầu điện trở thành cùng nút sẽ làm mất tác dụng của nó.

Lưu tệp dự án, mã nguồn và phiên bản linh kiện. Sau này bổ sung góc xoay, điểm uốn dây, khớp cơ khí, môi trường, phiên bản runtime và thông số ban đầu. Tách trạng thái đang chạy khỏi bản thiết kế. Khi phiên bản kho thay đổi, giữ định nghĩa cũ hoặc chuyển đổi bằng bảng ánh xạ ID có kiểm thử. Không đổi chân âm thầm.

## 3. Cách chạy một thí nghiệm

1. Kiểm tra schema, phiên bản, chân, vị trí cắm và va chạm. Tạo danh sách nhóm nút điện từ dây, lỗ cắm và các tiếp điểm nối sẵn.
2. Báo lỗi tĩnh trước khi cấp nguồn ảo. Khi chương trình đổi chế độ chân, kiểm tra lại xung đột đầu ra và các giới hạn được hỗ trợ.
3. Chạy MicroPython WebAssembly ở môi trường riêng với API phần cứng ảo. Thử trước Pin, sleep_ms và print. Cần tự nối lệnh đọc, ghi, thời gian và đầu vào người học với mô hình. Một vòng lặp vô hạn phải dừng được từ giao diện. Giới hạn tài nguyên, tách quyền truy cập và không cung cấp cầu nối JS tùy ý cho code lạ.
4. Xử lý sự kiện theo thời gian mô phỏng. Đổi trạng thái GPIO, tính tác động lên nhóm nút, cập nhật linh kiện và gửi thay đổi cho giao diện. Với mạch chưa hỗ trợ, báo rõ giới hạn. Không dùng kịch bản nhấp nháy định sẵn để thay thế kết quả chạy code.
5. Giao diện chỉ vẽ khi cần. Khi có vật thể chuyển động, dùng bước thời gian vật lý cố định và nội suy hình ảnh. Tín hiệu PWM, I²C và thời gian ngủ cần đồng hồ riêng, độc lập với tốc độ vẽ.
6. Chấm bài theo trạng thái quan sát được và kết nối hợp lệ. Chấp nhận màu dây, vị trí trên bàn và đường đi tương đương. Với bài tự do, không ép học viên cắm đúng các lỗ của mẫu.

## 4. Công nghệ theo mốc

| Mốc | Công nghệ đề xuất | Điều cần chứng minh |
| --- | --- | --- |
| Bàn thực hành | React, TypeScript, Vite, Three.js, React Three Fiber, Drei, Zustand, IndexedDB | Chọn đúng chân khi xoay bo, hoàn tác, lưu và mở lại vẫn đúng dây |
| Bài học đầu | CodeMirror 6, MicroPython WASM, Web Worker, TypeScript, Markdown | Đổi thời gian chờ hoặc rút dây làm kết quả đổi tương ứng. Vòng lặp không chặn giao diện |
| Kho mở rộng | Quy ước JSON có phiên bản, kiểm tra schema, mô hình hành vi dùng lại | Bổ sung linh kiện thuộc loại đã hỗ trợ mà không sửa trình biên tập |
| IoT | Mô phỏng cảm biến, GPIO, ADC, PWM, I²C, UART, SPI theo nhu cầu, MQTT nội bộ | Thay điều kiện môi trường làm đổi số đo, bản tin và thiết bị nhận |
| Chuyển dự án | IndexedDB, xuất và nhập tệp JSON | Bản sao mở được trong hồ sơ mới, giữ bản gốc khi hai tab xung đột |
| Robot | Rapier 3D, khớp, mô hình động cơ và cảm biến | Thay vị trí vật cản làm xe thay đổi đường đi bằng chính mã của học viên |
| Nâng cao | ngspice cho mạch phù hợp, dịch vụ biên dịch riêng, thử QEMU theo từng ngoại vi, PX4 SITL cho bài chuyên về bay | Đối chiếu từng tính năng với dữ liệu tham chiếu và công bố phạm vi hỗ trợ |

Nên giữ bản đầu chạy trong trình duyệt. Khi cần biên dịch Arduino C++ hoặc ESP-IDF, cô lập tiến trình biên dịch cục bộ. Biên dịch ra firmware và chạy firmware là hai công đoạn khác nhau. Trước khi tích hợp QEMU cần chứng minh có thể đưa tín hiệu của ngoại vi cụ thể ra mạch ảo và nhận tín hiệu trở lại. Nếu chỉ cần xuất cho phần cứng, cho tải mã nguồn kèm danh sách linh kiện, sơ đồ nối dây và phiên bản thư viện.

## 5. Quy trình thêm linh kiện

1. Chọn đúng mã bo, revision và biến thể module. Lưu nguồn datasheet, bản vẽ, quyền sử dụng và nguồn mô hình.
2. Khai báo nhãn chân, ID, chức năng, thông số và giới hạn. Tách chân vật lý khỏi số GPIO và nhóm điện bên trong.
3. Với điện trở, hàng chân và breadboard, sinh hình theo tham số. Với bo phức tạp, làm sạch mô hình bằng Blender, chuẩn hóa đơn vị, hướng trục, gốc tọa độ và xuất GLB. Đối chiếu khoảng cách giữa tâm chân trên hai đầu dãy. Dùng hình học đơn giản cho vùng chọn.
4. Tạo hành vi dùng chung theo chip hoặc họ linh kiện. Mỗi module có thể khác điện trở kéo, nguồn hoặc cách đấu nối dù dùng cùng chip. Khai báo riêng các khác biệt.
5. Viết thẻ kiến thức tiếng Việt, chương trình mẫu, cách kiểm tra và bài sửa lỗi. Ghi rõ phần nào chỉ xem được, phần nào đấu được và phần nào đã mô phỏng, kèm các chức năng đã đối chiếu.
6. Kiểm thử từng biến thể. Chỉ thêm số lượng lớn khi việc nhập dữ liệu, kiểm tra điểm bắt và chạy bài mẫu đã lặp lại được.

## 6. Đề xuất thứ tự phát triển

- Mốc đầu tiên có một bo, một bảng cắm, một điện trở và một LED. Đổi sleep_ms từ 500 xuống 100 phải giảm chu kỳ từ 1 giây còn 0,2 giây khi cả hai lần chờ cùng đổi. Rút GND làm đèn tắt. Đảo LED phải có giải thích.
- Thêm nút nhấn, biến trở, còi, cảm biến ánh sáng, servo và OLED. Mở bài đèn tự động và cửa thông minh. Thêm MQTT ảo để hai thiết bị trao đổi trong cùng dự án.
- Làm xe hai bánh. Định nghĩa trục bánh, vị trí cảm biến, khung xe và động cơ. Từ khoảng cách đến vật cản, chương trình điều khiển driver, động cơ và bánh xe. Vị trí mới làm thay đổi lần đo kế tiếp.
- Với drone, tách mô hình cơ học, lực đẩy, mô-men, cảm biến, bước điều khiển và hiển thị. Bắt đầu bằng thí nghiệm giữ độ cao mô phỏng. Nếu học điều khiển bay chuyên sâu, đánh giá PX4 SITL riêng. Một mô phỏng học tập không chứng nhận thiết kế đủ điều kiện bay ngoài đời.

## Tài liệu tham khảo

- [Learn ESP32](https://learn-esp32.vercel.app/) và [Robotics Lab](https://robotics-lab-app.vercel.app/#esp32)
- [Sơ đồ chân chính thức của ESP32-DevKitC V4](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32/esp32-devkitc/user_guide.html)
- [Three.js và glTF](https://threejs.org/manual/pages/loading-3d-models.html) và [tối ưu React Three Fiber](https://r3f.docs.pmnd.rs/advanced/scaling-performance)
- [MicroPython WebAssembly](https://github.com/micropython/micropython/blob/master/ports/webassembly/README.md) và [API ESP32](https://docs.micropython.org/en/latest/esp32/quickref.html)
- [QEMU cho ESP32](https://docs.espressif.com/projects/esp-idf/en/latest/esp32/api-guides/tools/qemu.html) và [ngspice](https://ngspice.sourceforge.io/)
- [Rapier](https://rapier.rs/docs/user_guides/javascript/getting_started_js/) và [PX4 Simulation](https://docs.px4.io/main/en/simulation/)
