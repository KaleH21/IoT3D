# Nhật ký thực hiện

**M00 đã đạt thử nghiệm nền. M01 là mốc tiếp theo cần nghiệm thu.** M04 đã qua kiểm tra chức năng và chờ M03. M01–M03 và M05–M09 đang làm. Các phần độc lập đã có thể thử gồm [xưởng tự lắp, bàn tín hiệu và xuất tệp](docs/workshop.md). Xem [cách chạy](README.md).

Đọc trạng thái trong [phases.json](planning/phases.json). Mỗi mốc chuyển từ todo sang doing rồi done nếu đủ bằng chứng, hoặc blocked nếu còn phụ thuộc thật. Kiểm tra lại khi mã đã thay đổi.

| Mốc | Nhiệm vụ | Hướng dẫn |
| --- | --- | --- |
| M00 | Nền tảng và thử nghiệm runtime | [Mở prompt](prompts/phases/M00-foundation.md) |
| M01 | Bàn thực hành 3D | [Mở prompt](prompts/phases/M01-scene.md) |
| M02 | Lắp ráp và nối dây | [Mở prompt](prompts/phases/M02-wiring.md) |
| M03 | Chương trình điều khiển mạch | [Mở prompt](prompts/phases/M03-runtime.md) |
| M04 | Kho linh kiện và học viện MVP | [Mở prompt](prompts/phases/M04-academy.md) |
| M05 | Môi trường và IoT | [Mở prompt](prompts/phases/M05-iot.md) |
| M06 | Xe, drone và vật lý | [Mở prompt](prompts/phases/M06-world.md) |
| M07 | Quản lý dự án cục bộ và chia sẻ bằng tệp | [Mở prompt](prompts/phases/M07-platform.md) |
| M08 | Firmware và tùy chọn phần cứng | [Mở prompt](prompts/phases/M08-firmware.md) |
| M09 | Nghiệm thu và đóng gói | [Mở prompt](prompts/phases/M09-release.md) |

## Lịch sử phiên

### 24/12/2026 · Review GLB độc lập

Trang [review](apps/web/review.html) mở mô hình IoTLab và [danh mục Innerscene](apps/web/innerscene.json). Đã loại GLB cảnh báo tải hàng loạt. Chưa có GLB gốc Innerscene. Bước tiếp theo là kiểm tra [nhập file](docs/innerscene.md) với bản gốc được cấp. Không thay đổi mốc mô phỏng.

### 23/12/2026 · M04.1 · Kiểm tra GLB và WebGL 2 khi build

Đã ghi quy tắc vào [AGENTS.md](AGENTS.md). Chạy `pnpm models:check` để kiểm tra riêng hoặc `pnpm build` để kiểm tra trước khi đóng gói. [Kết quả trên Iris Xe](docs/evidence/M04.md) gồm 57 mô hình, 171 GLB và 513 lượt vẽ. M04.1 vẫn đang làm vì ngoại hình, chân và hành vi phải được đối chiếu theo từng biến thể.

### 23/12/2026 · C05-1 · DHT11 bốn chân

Thử **DHT11 và màn hình OLED** trong Dự án mẫu. [Nguồn, ảnh và giới hạn](docs/evidence/M05.md). Đã ánh xạ 57/146 ID, C05 đang làm. Tiếp theo xác minh ảnh mặt sau đúng lô DHT11, kiểm tra khả năng cắm bốn chân trên breadboard và đối chiếu DS18B20 dạng TO-92 trước khi thêm mô phỏng 1-Wire. Giữ dự án chạy cục bộ.

### 23/12/2026 · Giai đoạn 2 · Chạy trong trình duyệt

M07 dùng IndexedDB và chuyển dự án bằng JSON. Đã bỏ proxy API. Các mục tài khoản, cơ sở dữ liệu máy chủ và đồng bộ đám mây nằm ngoài phạm vi. [Nhà kính](docs/evidence/M05.md) có nhiệt độ, độ ẩm và chủ đề tùy chọn. [Đối soát C09](docs/evidence/M04.md) bằng `pnpm catalog:check` cho 146 ID thuộc đúng một lô, 56 mục ánh xạ vào bàn điện. Các lô C05–C08 chưa nghiệm thu. Tiếp theo xác minh biến thể DHT11 của C05-1 trước khi thêm vào kho. Tiếp tục thu thập bản vẽ C04-1 và kiểm tra thiết bị thật của M01.

### 23/12/2026 · Giai đoạn 1 · M01–M04

Đã đo [Iris Xe](docs/evidence/M01.md), bổ sung duyệt chân bằng bàn phím, phân biệt đầu vào thả nổi và chưa đo, thêm [I²C cho C và Arduino](docs/c-monitor.md). M01–M03 đang làm. M04 chờ M03. C04-1 vẫn cần bản vẽ và ảnh đối chiếu thân bốn dụng cụ đo.

Sau tối ưu, p95 khi chạy Blink là 17,09–17,67 ms. Đã đo sau 20 lần đóng mở. Kiểm tra lõi 123/123, lint, typecheck và build qua. 34 ca Chrome theo nhóm đã qua ít nhất một lần sau khi chạy lại, trong đó bài hai LED cần chạy riêng. Ba ca tách origin qua. Chưa chạy toàn bộ E2E. Tiếp theo thử cảm ứng thật, theo dõi JS heap sau 20 lượt, hoàn thiện giới hạn tiến trình trước khi nhận mã cộng đồng và đối chiếu vị trí đầu nối [C04-1](docs/evidence/C04.md).

### 23/12/2026 · C04 · IC, dụng cụ đo và ESP32 trên mạch tương tự

[Phiếu C04](docs/evidence/C04.md). Thêm 13 IC, máy hiện sóng, phân tích logic, đồng hồ vạn năng và bộ phát sóng. ESP32 nay điều khiển được linh kiện C03 và C04 qua bộ giải ghép, có `machine.I2C`. Bốn mẫu mới là **Bảng chân trị 74HC00**, **Nhấp nháy với NE555**, **Đèn chạy với 74HC595**, **I²C với ADS1115 và PCF8574**. Đạt 121/121 kiểm tra lõi và 115/115 E2E.

Mức L3, chưa đo mẫu thật. Tiếp theo dựng thân 3D cho bốn dụng cụ để đóng C04-1, rồi thêm I2C cho C và Arduino.

### 23/12/2026 · Thanh linh kiện

Kho bên trái hiển thị 8 mục mỗi trang. Chọn trang bằng mũi tên hoặc danh sách trang. Tìm kiếm trên toàn kho và lọc theo nhóm hoặc mức hỗ trợ sẽ đưa danh sách về trang đầu. Dùng phím Escape hoặc nút × để xóa từ khóa, **Đặt lại** để bỏ cả hai bộ lọc. [Ảnh và kiểm thử](docs/evidence/M04.md).

### 23/12/2026 · C03-5 đến C03-7 · Transistor, pin và nguồn

[Phiếu, nguồn và đối chứng](docs/evidence/C03-parts-3.md). Thêm mười một mã và cách cắm linh kiện nhiều chân lên bảng. Bốn mẫu mới là **Transistor đóng cắt tải**, **Cách ly quang hai nguồn**, **Nguồn 3,3 V từ pin LiPo**, **Hạ áp LM2596S**. Đạt 103/103 kiểm tra lõi và 98/98 E2E.

Đủ 29 ID của C03 ở mức L3, chưa đo mẫu thật. Phase C03 chưa đóng. Tiếp theo ghép đầu ra GPIO của VM với bộ giải tương tự để ESP32 điều khiển được transistor, vì các linh kiện này hiện chỉ chạy trong Đo mạch DC.

### 23/12/2026 · C03-3 và C03-4 · Tụ, cuộn cảm, cảm biến và diode

[Phiếu, nguồn và đối chứng](docs/evidence/C03-parts-2.md). Thêm mười mã của Vishay, Nichicon, Bourns, Joy-IT và onsemi. Linh kiện hai chân cắm thẳng lên bảng mini và BB830. Ba mẫu mới là **Nạp và xả tụ hóa**, **Nhiệt độ, ánh sáng và biến trở**, **Cầu diode và ổn áp Zener**. Đạt 97/97 kiểm tra lõi và 85/85 E2E.

Mức L3, chưa đo mẫu thật. Tiếp theo làm C03-5, bắt đầu với `nmos-logic` vì bộ giải đã có MOSFET. Transistor ba chân cần cách cắm ba lỗ trước.

### 23/12/2026 · C03-1 và C03-2 · Bảy biến thể có mã

[Phiếu, nguồn và ảnh](docs/evidence/C03-parts.md). Thêm Adafruit 1833, SparkFun BOB-12009, DFRobot DFR0051, BusBoard BB830, E-Switch EG1218, Littelfuse MDSM-10 và 0217001. Ba dự án mẫu mới là **Chuyển mức 3,3 V và 5 V**, **Chia áp 1/5 với DFR0051**, **Công tắc và cầu chì**. Đạt 91/91 kiểm tra lõi và 72/72 E2E.

Mức L3, chưa đo mẫu thật. Tiếp theo làm C03-3, bắt đầu với `trimmer` và `capacitor-ceramic` vì lõi đã có điện trở và tụ. Cần thêm cách cắm module lên breadboard trước khi mở rộng số lượng.

### 23/12/2026 · C03 đang làm

Mở **Mạch phân áp DC** hoặc **Hai nhánh song song** → **Đo mạch DC**. [Phiếu C03](docs/evidence/C03.md) ghi kết quả DC, RC, RL, tải diode minh họa, cách chạy và giới hạn. Đạt 82/82 kiểm tra nghiệp vụ và 63/63 E2E. Ba bước đầu của lõi đã qua trong miền mạch chuẩn. Chưa nghiệm thu 29 mục.

Tiếp theo đối chứng ngspice, nối sự kiện GPIO với lõi analog và chọn đúng phiên bản bo USB, chuyển mức, chia áp C03-1 để lập hồ sơ ảnh, kích thước, đặc tuyến và giới hạn tải. C02 còn mở.

### 23/12/2026 · C00–C02 · B3F và hai đầu vào ADC

[Kết quả M04](docs/evidence/M04.md) · [Mẫu hai kênh](examples/dual-adc/README.md). Mở **Hai đầu vào ADC** để điều chỉnh riêng ánh sáng và núm biến trở. B3F-1000 đã có hồ sơ cơ khí, đối chiếu hai ảnh, số đo 24 vị trí trên ba GLB và kiểm tra ba góc trong Chrome. Công cụ ghép bảng chân theo ID không ghi vào kho.

C00–C02 đang làm. Tiếp theo xác minh giấy phép và revision của từng biến thể, đối chiếu độ uốn chân B3F với mẫu thực trước khi thử cắm qua rãnh, kiểm tra thêm hiện tượng dội tiếp điểm theo thời gian ảo. Chưa đủ bằng chứng để nghiệm thu cả lô 15 mục. M04 giữ nguyên phụ thuộc M03.

### 23/12/2026 · Kiểm tra mạch, tra GPIO và xuất nhà kính

[M01–M02](docs/evidence/M01.md) đo 48 cấu hình sau kéo và nối dây chéo. [M03](docs/evidence/M03.md) tra GPIO25 theo mức đầu ra của Blink. [C00](tools/README.md) có công cụ tạo phiếu nháp và kiểm tra kho. [Nhà kính](docs/evidence/M08.md) tải riêng hai tệp MicroPython và có hai khu vực trong BOM khi cấu hình được lưu. Đã thử tháo bộ điều khiển của từng phương tiện và kiểm tra lại BOM.

M01 chờ đo Iris Xe 1366×768 và thử cảm ứng thật. Nếu chưa có thiết bị, tiếp tục C00 bằng cách đối chiếu nguồn và giấy phép ảnh thứ hai của B3F-1000, hoàn thiện thông tin từng chân và kiểm tra mặt dưới theo [C01](plan/06-components/C01-mo-hinh-3d.md). Chưa đánh dấu hoàn tất mốc nào mới.

### 23/12/2026 · M01 · Quan sát chân bị che

[Ảnh và cách thử](docs/evidence/M01.md) · Mở Blink, chọn **Mặt dưới** rồi bật **Chỉ hiện chân và dây**. Đã thử chọn trực tiếp J2-9 và tra d1.A qua danh sách. [Sáu kế hoạch còn mở](plan/README.md). Tiếp theo mở rộng ma trận kiểm tra góc dưới sau xoay, kéo và chồng dây. M01 còn chờ Iris Xe và cảm ứng thật. M04.1 vẫn cần kiểm chứng hình học mặt dưới theo từng biến thể.

### 23/12/2026 · M04.1 · Sáu thân GLB bổ sung

[Ảnh và kiểm tra](docs/evidence/M04.md) · 15 loại, 45 GLB tự tạo khi chạy dev, build hoặc check. Mở Blink, bài nút bốn chân, Nhà kính IoT hoặc Bàn thử tín hiệu để xem. Nhấn vào quạt để đổi góc. Tiếp theo kiểm tra mặt dưới, chân bị che và đối chiếu biến thể thực tế của linh kiện dùng chung. M04.1 vẫn đang làm, M04 còn chờ M03.

### 23/12/2026 · M04.1 · Đồ họa cho máy phổ thông

[Bằng chứng](docs/evidence/M04.md) · 9 mô-đun có GLB nén ba mức, tải theo nhu cầu. Trên bàn 3D, chọn **Tiết kiệm** để giảm tải hoặc **Tự động** để ứng dụng tự hạ chất lượng khi chậm. Hàng cổng ảo tách khỏi thân và giữ nguyên mạch v1. Cần đối chiếu tiếp các biến thể vật lý, đo Iris Xe 1366 × 768 và kiểm tra thiết bị cảm ứng. M04 còn phụ thuộc M03.

### 23/12/2026 · M04 · Học viện trên bàn 3D

[Học viện](content/vi/lessons/academy.md) có 5 bài tự lắp hoặc mở mẫu, với MicroPython và C. [Báo cáo M04](docs/evidence/M04.md) đối chiếu 15 mục MVP, thử mạch tương đương, rút dây, tiến độ, nhân đôi và tìm kiếm không dấu. Chín mô-đun mang nhãn ảo chỉ mô phỏng chức năng. Chưa xác nhận biến thể phần cứng hoặc giao thức mức bit.

Trạng thái M04 là **blocked** vì [kiểm tra điều kiện phụ thuộc](tools/quality/kit.mjs) yêu cầu M03 đạt done trước. Khi M03 được nghiệm thu, chạy lại kiểm tra kho, kiểm thử lõi và academy.spec.ts trước khi chuyển trạng thái. Dừng ở M04 theo yêu cầu.

### 23/12/2026 · Chọn chân, va chạm, bài B3F và lưu dự án

[M01](docs/evidence/M01.md) đã thử 212 ID và 32 cấu hình chiếu. Máy chỉ có GT 1030. Việc cần làm để nghiệm thu là chạy lại benchmark trên Iris Xe ở 1366×768 và thử chạm, xoay, kéo dây trên màn hình cảm ứng thật. [M02](docs/evidence/M02.md) kiểm tra thân, chân và dây. [M03](docs/evidence/M03.md) lưu trace thời gian ảo và lỗi mạch. Hai mốc chờ nghiệm thu theo thứ tự phụ thuộc.

Mở **Dự án mẫu → Nút bốn chân B3F-1000** để [tự lắp và thử đấu sai](content/vi/lessons/b3f.md). [M04](docs/evidence/M04.md) dùng dây rời. Tiếp theo đối chiếu độ uốn chân trước khi tự cắm lên breadboard. [M05](docs/evidence/M05.md) có Nhà kính IoT hai VM MicroPython, gộp 10 thẻ trùng, 11 ảnh thật và 7 thân 3D tham chiếu. Chưa nghiệm thu cơ khí, bus mới minh họa từng byte. Đã giữ phần lẻ bước vật lý M06 và bảo vệ bản lưu giữa hai tab M07. M08 chưa chạy firmware thật. [Kiểm thử M09](docs/evidence/M09.md). Chưa phát hành.

### 23/12/2026 · M03, hai LED và môi trường thực thi tách biệt

Chạy `pnpm build` rồi `pnpm isolated`, mở [Dự án](http://localhost:5190) và chọn **Hai LED độc lập**. Ba ngôn ngữ chạy cùng mạch, nhận Serial và giữ đúng các cạnh GPIO. Đã giới hạn WASM, tách watchdog theo từng giai đoạn, kiểm tra CSP và tách kho dự án. [Bằng chứng M03](docs/evidence/M03.md) gồm 47/47 kiểm thử Node, 35/35 E2E preview và 36/36 E2E tách origin. [M08](docs/evidence/M08.md) xác minh xuất main.c có tiếng Việt.

M03 giữ doing vì phụ thuộc M02. Tiếp theo kiểm chứng va chạm và nối chân thủ công trong M02. Trước khi nhận mã cộng đồng, cần áp hạn mức cho toàn bộ tiến trình, kiểm tra thông điệp và quyền truy cập của VM trên miền riêng.

### 23/12/2026 · Plan 02, runtime và Monitor

[Thử đồ thị, đổi tốc độ, nhập Serial và nhảy tới dòng lỗi](docs/c-monitor.md). [Kết quả M03](docs/evidence/M03.md) gồm bảng tương thích compiler, 44/44 kiểm thử Node, 32/32 E2E preview, Blink trên dev và HTTPS cục bộ. M03 tiếp tục doing. Bước tiếp theo là đo riêng định mức biên dịch, giới hạn bộ nhớ và cô lập origin trước khi cho phép mã cộng đồng. M08 chưa kiểm chứng firmware thật.

### 23/12/2026 · M01 P1 hiệu năng bàn 3D

[Kế hoạch 01](plan/01-workbench.md) · [Kết quả đo và lệnh chạy lại](docs/evidence/M01.md). Đã gộp chi tiết PCB, lưu bản đồ bóng và tách cập nhật Monitor khỏi bàn. Trên GT 1030, Blink giảm từ 122 xuống 46 lệnh vẽ, p95 vẫn khoảng 17 ms. Đã kiểm tra ảnh thu nhỏ, 20 lượt đóng mở, phục hồi WebGL và lỗi ghi. Dùng preview khi đo bộ nhớ vì React Fast Refresh giữ DOM cũ ở bản dev. M01 tiếp tục doing. Tiếp theo đo lại hai cảnh và Blink chạy mã trên Iris Xe, thử chạm thật và hoàn tất các mục P0 còn mở.

### 23/12/2026 · Đổi cổng phát triển

`pnpm dev` chạy tại [localhost:5180](http://localhost:5180). Đã thử chuyển tiếp `/api` đến 127.0.0.1:5181 bằng máy chủ tạm. Khi triển khai [apps/api](apps/api/README.md), cần kiểm tra lại với backend thật. Node 24.19.0 chạy `npm run check` đạt 42/42, lint, typecheck và build đạt. Chrome qua preview đạt 27/27.

### 23/12/2026 · Xưởng thực hành từ dự án trống

Trang **Dự án** mở đầu cho ba môi trường trống và giữ mẫu riêng. Kho tìm theo tên và mã, lọc nhóm và mức hỗ trợ. Bàn điện có xem trước bắt dính và bài nút nhấn ảo điều khiển LED. Xưởng xe và drone cho kéo vào khớp, xác nhận từng đầu dây và sửa mã ESP32. [Cách thử](docs/workshop.md) · [M01](docs/evidence/M01.md) · [M02](docs/evidence/M02.md) · [M04](docs/evidence/M04.md) · [M06](docs/evidence/M06.md).

### 23/12/2026 · Sketch Arduino cho GPIO số

Thêm **Arduino · GPIO cơ bản** trên cùng bàn thực hành. Hai sketch mẫu dùng `setup()`, `loop()`, GPIO và Serial. Xuất được `main.ino`, giữ riêng mã MicroPython và C trong dự án. [Cách thử](docs/c-monitor.md) · [Bằng chứng M03](docs/evidence/M03.md) · [Phạm vi firmware M08](docs/evidence/M08.md).

### 22/12/2026 · Xưởng tự lắp và bàn tín hiệu

[Xe và drone](docs/evidence/M06.md) khởi tạo trống, điều khiển trực tiếp, có mã xe tự phanh. Đã thêm [bàn tín hiệu](docs/evidence/M04.md), [nhà kính](docs/evidence/M05.md), [BOM](docs/evidence/M07.md) và [xuất mã](docs/evidence/M08.md). Các mốc này mới triển khai từng phần.

[Kiểm tra cục bộ](docs/evidence/M09.md) đạt npm run check 36/36, pnpm typecheck, pnpm lint, pnpm build và pnpm e2e 19/19 trên Chrome. Vite cảnh báo hai gói JS lớn. Chưa đo Iris Xe hay kiểm chứng phần cứng. Tiếp theo kiểm tra 212 điểm chọn ở nhiều góc, xác minh pinout linh kiện mới và đồng bộ thời gian Worker với chuyển động xe.

### 22/12/2026 · Chọn và xóa dây ngay trên bàn

Bấm vào thân dây hoặc đầu cắm rồi nhấn Delete. Dây được chọn có viền và nhãn hai đầu. Bấm nền hay Esc để bỏ chọn. Khi chọn linh kiện, Delete rút cả kết nối của linh kiện. Đã bỏ vùng nhận chuột trên bóng đổ. [M02](docs/evidence/M02.md) ghi ảnh, kiểm tra hoàn tác và kết quả chạy LED.

npm run check đạt 30/30, pnpm e2e trên Chrome đạt 17/17, pnpm typecheck, lint và build thành công. Vite vẫn cảnh báo hai gói JS lớn hơn 500 kB. M01–M03 tiếp tục doing. Tiếp theo kiểm tra các điểm bị che khi có nhiều dây chồng hình chiếu và khi xoay bo.

### 22/12/2026 · Kéo thả và tra cứu bo

Bàn trắng, thông tin và code bên phải, Monitor có xuất CSV, đổi Ω và mã màu, cắm tự động, kéo dây, xóa và khôi phục. Đã cập nhật kế hoạch 01–03 và thêm [tra cứu ESP32](plan/05-esp32-inspector.md). Ảnh và phép thử tại [M01](docs/evidence/M01.md), [M02](docs/evidence/M02.md), [M03](docs/evidence/M03.md).

npm run check đạt 30/30. pnpm lint, pnpm typecheck và pnpm build thành công, Vite cảnh báo hai gói JavaScript trên 500 kB sau rút gọn. pnpm e2e trên Chrome headless qua preview đạt 14/14. Dev trả HTTP 200. M01–M03 vẫn doing. Việc đầu tiên tiếp theo là hiệu chỉnh hình học theo bản vẽ PCB, đo từng điểm chọn qua nhiều góc và lập danh sách điểm bị che. Chưa thử cảm ứng thật hoặc đo hiệu năng Iris Xe.

### 22/12/2026 · Bàn 3D, lý thuyết, C và Monitor

Mở rộng bàn giữa, cho thu gọn ba vùng, thêm lý thuyết bốn linh kiện và chỉnh mô hình. Thêm C chạy bằng WASM dùng chung GPIO với MicroPython, lưu hai bản code và lọc output. [Kế hoạch](plan/README.md) và [bằng chứng](docs/evidence/workbench.md). M01–M03 tiếp tục ở trạng thái doing. Chưa triển khai build firmware M08. Việc kế tiếp là kiểm tra điểm chọn sau thay đổi hình học theo [kế hoạch 01](plan/01-workbench.md).

### 22/12/2026 · Windows, Node 24.1.0

Đã kiểm tra 16 test ban đầu, tạo workspace React/Vite, dựng bàn 3D, lưu nhiều dự án, chạy MicroPython trong Worker và thêm bài LED theo tín hiệu ảo. Đã chạy pnpm install --frozen-lockfile, npm run check, pnpm lint, pnpm typecheck, pnpm build, pnpm dev và pnpm e2e trên Chrome cục bộ. 7 bài trình duyệt đạt. Chưa phát hành hoặc thử trên bo thật.

- [M00](docs/evidence/M00.md) ghi kết quả VM và cách dừng.
- [M01](docs/evidence/M01.md), [M02](docs/evidence/M02.md), [M03](docs/evidence/M03.md) ghi phần chạy được, ảnh, trace và việc còn thiếu.
- Bước tiếp theo là kiểm tra hit-test đủ 212 điểm ở nhiều góc xoay và đối chiếu toàn bộ tọa độ, dây, hướng sau khi tải lại. Chưa đo Iris Xe hay thử cách ly mã cộng đồng.

Sau mỗi phiên ghi thời điểm, thay đổi, lệnh đã chạy, kết quả, liên kết đến bằng chứng, phần chưa xác minh và hành động đầu tiên cho phiên kế. Khi chuyển done, tạo docs/evidence/Mxx.md với mã mốc cụ thể.
