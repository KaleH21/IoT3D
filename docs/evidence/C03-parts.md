# C03-1 và C03-2 · Phiếu bảy biến thể

23/12/2026 · Windows, Node 24.19.0, Chrome. Theo [kế hoạch C03](../../plan/06-components/C03-dien.md). Nguồn ảo `virtual-dc` có [phiếu riêng](C03.md). Mức hỗ trợ của bảy biến thể là L3, mô phỏng chức năng. Chưa đo mẫu thật.

## Thử trên bàn

`pnpm dev`, mở **Dự án mẫu**, chọn mẫu rồi bấm **Đo mạch DC**. Sau mỗi lần đổi, bấm **Áp dụng và đo**.

- **Chuyển mức 3,3 V và 5 V.** Chọn Giữ s1, HV1 từ 5 V xuống khoảng 3 mV. Chọn Giữ s2 và đo LV1 để thử chiều ngược lại. Rút cáp USB báo SUPPLY.
- **Chia áp 1/5 với DFR0051.** 12 V cho 2,4 V. Đổi điện áp vào từ 0 đến 24 V.
- **Công tắc và cầu chì.** Gạt sang chân 3, r1 có điện. Đổi r1 xuống 2 Ω, cầu chì đứt ở 2,36 A. Đổi về 100 Ω rồi bỏ chọn Cầu chì đã đứt để thay.

## Danh tính, nguồn và đối chiếu

| ID kế hoạch | Biến thể | Nguồn hình học và chân | Ảnh hãng | Ảnh dựng 3D · trên · dưới | Còn khác hoặc chưa xác minh |
|---|---|---|---|---|---|
| `usb-supply` | [Adafruit 1833](../../packages/catalog/adafruit-1833/mechanical.json) | [Tọa độ từ tệp `.brd`, CC BY-SA 3.0. PCB 20,32 × 10,16 mm](https://github.com/adafruit/Adafruit-SMT-Breakout-PCBs/blob/master/microB.brd) | [1](https://cdn-shop.adafruit.com/970x728/1833-04.jpg) · [2](https://cdn-shop.adafruit.com/970x728/1833-06.jpg) | [3D](c03-usb-0.png) · [Trên](c03-usb-1.png) · [Dưới](c03-usb-2.png) | Đầu USB cao 2,5 mm gần đúng. Chưa vẽ logo. Dữ liệu D+/D− chưa mô phỏng |
| `level-shifter` | [SparkFun BOB-12009](../../packages/catalog/sparkfun-bob-12009/mechanical.json) | [Tọa độ từ tệp `.brd`, CC BY-SA 3.0. PCB 15,24 × 12,70 mm](https://github.com/sparkfun/Logic_Level_Bidirectional/blob/master/Hardware/Logic_Level_Bidirectional.brd) | [1](https://cdn.sparkfun.com/assets/parts/8/5/2/2/12009-06.jpg) · [2](https://www.sparkfun.com/sparkfun-logic-level-converter-bi-directional.html) | [3D](c03-shifter-0.png) · [Trên](c03-shifter-1.png) · [Dưới](c03-shifter-2.png) | PCB dày 1,6 mm gần đúng. Tốc độ kênh chưa mô phỏng |
| `voltage-divider-module` | [DFRobot DFR0051](../../packages/catalog/dfrobot-dfr0051/mechanical.json) | [Đo trên ảnh mặt sau theo cạnh 30 × 22 mm, sai số ước lượng 0,3 mm](https://dfimg.dfrobot.com/wiki/17193/DFR0051_analog-voltage-divider-module_schematics_v1.0.pdf) | [1](https://dfimg.dfrobot.com/enshop/DFR0051_Dim_02.jpg) · [2](https://dfimg.dfrobot.com/enshop/DFR0051_Back_03.jpg) · [3](https://dfimg.dfrobot.com/enshop/DFR0051/DFR0051_Main_01.jpg) | [3D](c03-divider-0.png) · [Trên](c03-divider-1.png) · [Dưới](c03-divider-2.png) | Thứ tự Signal và GND suy từ đường mạch trong ảnh. LED 2 V là giả định. Chưa vẽ logo |
| `breadboard-full` | [BusBoard BB830](../../packages/catalog/busboard-bb830/mechanical.json) | [Rev 7 trang 2, 63 hàng, bước 2,54 mm](https://www.busboard.com/documents/datasheets/BPS-DAT-(BB830)-Datasheet.pdf) | [1](https://www.busboard.com/documents/datasheets/BPS-DAT-(BB830)-Datasheet.pdf#page=1) · [2](https://www.busboard.com/documents/datasheets/BPS-DAT-(BB830)-Datasheet.pdf#page=2) | [3D](c03-bb830-0.png) · [Trên](c03-bb830-1.png) · [Dưới](c03-bb830-2.png) | Cao 8,5 mm gần đúng. Chưa dựng lẫy ghép. Thanh nguồn liền mạch, khác mô tả “có đoạn ngắt” của kế hoạch |
| `switch-spdt` | [E-Switch EG1218](../../packages/catalog/e-switch-eg1218/mechanical.json) | [Catalog EG trang 187, thân 11,6 × 4,0 × 5,4 mm, bước 2,5 mm](https://sten-eswitch-13110800-production.s3.amazonaws.com/system/asset/product_line/data_sheet/119/EG.pdf) | [1](https://sten-eswitch-13110800-production.s3.amazonaws.com/system/asset/product_line/data_sheet/119/EG.pdf#page=2) · [2](https://www.digikey.com/en/products/detail/e-switch/EG1218/101726) | [3D](c03-spdt-0.png) · [Trên](c03-spdt-1.png) · [Dưới](c03-spdt-2.png) | Chiều gạt ứng với chân 1 hay 3 là quy ước của lab. Ba chân nằm dưới thân, chọn qua danh sách |
| `reed-switch` | [Littelfuse MDSM-10](../../packages/catalog/littelfuse-mdsm-10/mechanical.json) | [Datasheet trang 1, thủy tinh 10,16 × Ø1,80 mm, tổng 15,62 mm](https://www.farnell.com/datasheets/2605209.pdf) | [1](https://www.farnell.com/datasheets/2605209.pdf#page=1) · [2](https://www.farnell.com/datasheets/3763164.pdf#page=1) | [3D](c03-reed-0.png) · [Trên](c03-reed-1.png) · [Dưới](c03-reed-2.png) | Hai lá tiếp điểm không đổi hình khi đóng. Chưa tính từ trường |
| `fuse` | [Littelfuse 0217001.HXP](../../packages/catalog/littelfuse-0217001/mechanical.json) | [Datasheet trang 4, 20 × Ø5,2 mm, nắp 5,1 mm](https://www.farnell.com/datasheets/3097901.pdf) | [1](https://www.farnell.com/datasheets/3097901.pdf#page=1) · [2](https://www.littelfuse.com/products/fuses/cartridge-fuses/5x20mm-fuses/217/217001.aspx) | [3D](c03-fuse-0.png) · [Trên](c03-fuse-1.png) · [Dưới](c03-fuse-2.png) | Chưa dựng đế giữ. Dây chảy không đổi hình khi đứt |

Ảnh hãng chỉ dùng làm liên kết tham khảo, không lưu trong kho. Biểu tượng trong kho vẽ từ kích thước thân và tọa độ chân.

**Sai khác giữa các nguồn.** Sơ đồ DFR0051 V2.0 ghi R3 = 470 Ω, bo V2 trong ảnh hãng khắc 472, tức 4,7 kΩ. Mô phỏng dùng giá trị trên bo. Giá trị này chỉ ảnh hưởng dòng LED, không đổi tỷ lệ 1/5.

## Mô hình điện và kết quả

| Biến thể | Mô hình | Dự đoán | Ca lỗi đã thử |
|---|---|---|---|
| Adafruit 1833 | Nguồn áp lý tưởng 5 V, cảnh báo trên 0,5 A | 5 V tại VBUS | Rút cáp, thiếu GND chung, cực dương kẹp trùng VBUS với mức khác |
| BOB-12009 | Bốn kênh BSS138, ngưỡng 1,3 V, 6 Ω, diode thân 0,8 V, kéo lên 10 kΩ | s1 giữ, HV1 = 5 × 6/10006 V. s2 giữ, LV1 = 3,3 × 6/10006 V | Mất HV, thiếu GND chung, LV cao hơn HV, LV 1,2 V dưới ngưỡng |
| DFR0051 | 30 kΩ và 7,5 kΩ, LED với 4,7 kΩ | Vin/5, có tải 7,5 kΩ ở 12 V là 1,3333 V | Đo chân trống, chập ngõ vào |
| BB830 | 126 nhóm năm lỗ và bốn thanh 50 lỗ | RP1 thông RP50, không thông LP1 | Trùng lỗ, qua rãnh giữa |
| EG1218 | Tiếp điểm 20 mΩ, định mức 0,2 A | Mặc định 2–1, gạt sang 2–3 | Hở nhánh, quá dòng |
| MDSM-10 | Tiếp điểm 0,12 Ω, định mức 0,5 A | Nam châm gần thì đóng | Hở khi không có nam châm |
| 0217001 | 0,0964 Ω. Dòng ổn định từ 210% thì đứt | 5 V, r1 = 2 Ω cho 2,3625 A và đứt | Từ 150% đến 210% chỉ cảnh báo, thay cầu chì |

- Điện áp so với tính tay trong 10⁻⁹ V, phần dư KCL không quá 10⁻¹⁰ A. Tham số MOSFET lấy từ [BSS138 trang 2](https://www.onsemi.com/pdf/datasheet/bss138-d.pdf#page=2), dùng ngưỡng điển hình và điện trở dẫn tối đa tại 4,5 V.
- Bảng đo chỉ xét dòng ổn định, không hiện thời gian đứt cầu chì. Phép đo RC và RL không làm đứt cầu chì và có ghi chú.
- Trên mạch ESP32, công tắc gạt, công tắc từ và cầu chì hoạt động như tiếp điểm lý tưởng. Bo USB, chuyển mức và chia áp khi làm lô này chưa mô phỏng cùng ESP32, bàn điện hiện ghi chú. Từ [C04](C04.md), linh kiện có mã đã chạy cùng ESP32 qua bộ giải ghép.

## Kiểm tra

- `npm run check`, gồm [ca lõi](../../tests/simulation/parts.test.ts) và số đo GLB theo thân ở ba mức chi tiết trong [catalog.test.ts](../../tests/catalog.test.ts).
- [Playwright](../../tests/e2e/c03-parts.spec.ts) chụp ba góc, chiếu mọi tâm chân từ trên và chạy ba dự án mẫu. Ảnh [chuyển mức](c03-shifter-board.png), [đo mức thấp](c03-shifter-low.png), [bảng 830 lỗ](c03-fuse-board.png), [cầu chì đứt](c03-fuse-blown.png).
- `node tools/quality/catalog-audit.mjs` đối chiếu kho, BOM và kế hoạch. `node tools/asset-validator/index.mjs` kiểm tra nguồn, giới hạn và chân nằm trong thân.
- Bản cuối đạt 91/91 kiểm tra lõi và 72/72 ca Playwright trên Chrome preview, ba worker. Lint, typecheck và build đạt, Vite vẫn cảnh báo gói trên 500 kB. Lượt đầu có 2 ca hỏng do tên “Breadboard BB830” trùng một phần với “Breadboard”, đã đổi thành “Bảng cắm BB830”. Chưa chạy chế độ tách origin.
- Xoay bàn 8 giây ở 1366 × 768 trên GT 1030, một lượt mỗi cảnh. Mẫu có BB830 cho p95 16,8 ms, Blink 16,7 ms.
## Chưa nghiệm thu

Chưa cắm các module và công tắc lên breadboard, hiện chỉ nối bằng dây. Chưa đối chiếu ngspice, chưa đo trên mẫu thật, Iris Xe hay màn hình cảm ứng. Theo [phiếu](../../plan/06-components/phieu.md), mục phần cứng và phần ảnh sáu hướng còn mở.
