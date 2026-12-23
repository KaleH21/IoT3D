# C03-3 và C03-4 · Phiếu mười biến thể

23/12/2026 · Windows, Node 24.19.0, Chrome. Theo [kế hoạch C03](../../plan/06-components/C03-dien.md), tiếp nối [C03-1 và C03-2](C03-parts.md). Mức hỗ trợ L3, mô phỏng chức năng. Chưa đo mẫu thật.

## Thử trên bàn

`pnpm dev`, mở **Dự án mẫu**, chọn mẫu rồi bấm **Đo mạch DC**. Sau mỗi lần đổi, bấm **Áp dụng và đo**.

- **Nạp và xả tụ hóa.** Bấm Chạy. Sau 0,33 giây mô phỏng, tụ đạt khoảng 63% của 5 V. Giữ s1 thì mức cuối còn 0,90 V.
- **Nhiệt độ, ánh sáng và biến trở.** Đổi t1 từ 25 lên 50 °C, b1.A6 giảm từ 1,65 V xuống 0,874 V. Chọn đầu đo m1.S hoặc v1.2 để thử hai nhánh còn lại.
- **Cầu diode và ổn áp Zener.** Đổi chỗ Cực dương và Mốc 0 V. Cột V của r2 vẫn là 5,09 V.

Chín họ linh kiện hai chân, gồm LED và điện trở cũ, cắm thẳng lên bảng mini và BB830. KY-018, biến trở và cầu diode vẫn nối bằng dây.

## Danh tính, mô hình và đối chiếu

| ID kế hoạch | Biến thể và nguồn | Ảnh dựng 3D · trên · dưới | Mô hình | Giới hạn |
|---|---|---|---|---|
| `capacitor-ceramic` | [Vishay K104K15X7RF5TL2](https://www.vishay.com/docs/45171/kseries.pdf) · [hồ sơ](../../packages/catalog/vishay-k104k15x7r/mechanical.json) | [3D](c03-ceramic-0.png) · [Trên](c03-ceramic-1.png) · [Dưới](c03-ceramic-2.png) | C = 100 nF | Kích thước lấy giá trị tối đa cỡ 15. Điện dung giảm theo điện áp và nhiệt độ của X7R chưa mô phỏng. Chữ in trên thân chưa dựng |
| `capacitor-electrolytic` | [Nichicon UVR1C331MPD](https://www.nichicon.co.jp/english/series_items/catalog_pdf/e-uvr.pdf) · [hồ sơ](../../packages/catalog/nichicon-uvr1c331mpd/mechanical.json) | [3D](c03-electrolytic-0.png) · [Trên](c03-electrolytic-1.png) · [Dưới](c03-electrolytic-2.png) | C = 330 µF, cảnh báo trên 16 V và khi ngược cực | Dòng rò, ESR và dòng gợn chưa mô phỏng. Chân 3,5 mm được uốn ra 5,08 mm để cắm. Van an toàn trên nắp chưa dựng |
| `inductor` | [Bourns RLB0914-102KL](https://www.bourns.com/docs/Product-Datasheets/RLB.pdf) · [hồ sơ](../../packages/catalog/bourns-rlb0914-102kl/mechanical.json) | [3D](c03-inductor-0.png) · [Trên](c03-inductor-1.png) · [Dưới](c03-inductor-2.png) | L = 1 mH nối tiếp 2,1 Ω, cảnh báo 0,42 A và bão hòa 0,65 A | Điện trở dây lấy giá trị tối đa 2,1 Ω. Bão hòa lõi, tổn hao và điện dung ký sinh chưa mô phỏng |
| `thermistor-ntc` | [Vishay NTCLE100E3103*B0](https://www.vishay.com/docs/29049/ntcle100.pdf) · [hồ sơ](../../packages/catalog/vishay-ntcle100e3103/mechanical.json) | [3D](c03-ntc-0.png) · [Trên](c03-ntc-1.png) · [Dưới](c03-ntc-2.png) | R(T) theo bốn hệ số của Vishay, −40 đến 125 °C | Tự nóng khoảng 7 mW/K và quán tính nhiệt chưa mô phỏng. Sai số R25 và B chưa áp dụng. Màu chấm nhận dạng lấy gần đúng |
| `photoresistor-module` | [Joy-IT KY-018](https://sensorkit.joy-it.net/en/sensors/ky-018) · [hồ sơ](../../packages/catalog/joy-it-ky-018/mechanical.json) | [3D](c03-light-0.png) · [Trên](c03-light-1.png) · [Dưới](c03-light-2.png) | 10 kΩ từ +V tới S, LDR từ S tới GND, 15 kΩ × (lux/10)^−0,6 | Joy-IT không ghi mã LDR, lab giả định GL5528 với 15 kΩ tại 10 lux. Đường cong chỉ có căn cứ từ 10 đến 100 lux. Tọa độ đo từ hình vẽ của hãng theo bước chân 2,54 mm. Thời gian đáp ứng 20–30 ms chưa mô phỏng |
| `trimmer` | [Bourns 3362P-1-103LF](https://www.bourns.com/docs/Product-Datasheets/3362.pdf) · [hồ sơ](../../packages/catalog/bourns-3362p-103/mechanical.json) | [3D](c03-trimmer-0.png) · [Trên](c03-trimmer-1.png) · [Dưới](c03-trimmer-2.png) | Chia 10 kΩ theo góc xoay, giới hạn đầu mút 1% | Thân đứng trên đầu chân, chưa cắm vào breadboard. Điện trở đầu mút lấy giới hạn 1%. Nhiễu tiếp xúc con chạy chưa mô phỏng. Khe chỉnh 3D không xoay theo vị trí |
| `diode-1n4148` | [Vishay 1N4148](https://www.vishay.com/docs/81857/1n4148.pdf) · [hồ sơ](../../packages/catalog/vishay-1n4148/mechanical.json) | [3D](c03-1n4148-0.png) · [Trên](c03-1n4148-1.png) · [Dưới](c03-1n4148-2.png) | Đường thuận qua 10 mA; 0,73 V và 100 mA; 0,87 V. Rò 25 nA tại 20 V | Đường thuận nối hai điểm đọc từ đồ thị điển hình 25 °C, sai số đọc khoảng 0,02 V. Miền dùng từ 10 đến 100 mA, dưới 1 mA điện áp thật thấp hơn. Nhiệt độ và thời gian phục hồi chưa mô phỏng |
| `diode-1n4007` | [Vishay 1N4007](https://www.vishay.com/docs/88503/1n4001.pdf) · [hồ sơ](../../packages/catalog/vishay-1n4007/mechanical.json) | [3D](c03-1n4007-0.png) · [Trên](c03-1n4007-1.png) · [Dưới](c03-1n4007-2.png) | Đường thuận qua 0,1 A; 0,74 V và 1 A; 0,91 V. Rò 5 µA tại 1000 V | Đường thuận nối hai điểm đọc từ đồ thị điển hình 25 °C, sai số đọc khoảng 0,02 V. Miền dùng từ 0,1 đến 1 A. Nhiệt độ và điện dung chưa mô phỏng |
| `zener` | [Vishay 1N4733A](https://www.vishay.com/docs/85816/1n4728a.pdf) · [hồ sơ](../../packages/catalog/vishay-1n4733a/mechanical.json) | [3D](c03-zener-0.png) · [Trên](c03-zener-1.png) · [Dưới](c03-zener-2.png) | Đánh thủng qua 5,1 V tại 49 mA, dốc 7 Ω | Vùng đánh thủng là đường thẳng 7 Ω qua 5,1 V tại 49 mA. Dưới 5 mA điện áp thật thấp hơn mô hình. Chiều thuận nối ước lượng 0,7 V với giới hạn 1,2 V tại 200 mA. Nhiệt độ và sai số 5% chưa mô phỏng |
| `bridge-rectifier` | [onsemi DF04M](https://www.eg.bucknell.edu/~dkelley/eceg350/lab/Datasheet_DF06M.pdf) · [hồ sơ](../../packages/catalog/onsemi-df04m/mechanical.json) | [3D](c03-bridge-0.png) · [Trên](c03-bridge-1.png) · [Dưới](c03-bridge-2.png) | Bốn diode, mỗi diode qua 0,1 A; 0,80 V và 1 A; 0,93 V | Đường thuận của mỗi diode nối hai điểm đọc từ đồ thị điển hình 25 °C, sai số đọc khoảng 0,02 V. Miền dùng từ 0,1 đến 1 A mỗi diode. Thân đứng trên đầu chân, chưa cắm qua rãnh breadboard. Nguồn xoay chiều chưa có, thử bằng cách đổi cực |

## Đối chứng

| Ca | Căn cứ độc lập | Kết quả |
|---|---|---|
| NTC tại tám nhiệt độ từ −40 đến 125 °C | Bảng điện trở trong [tài liệu Vishay](https://www.vishay.com/docs/29049/ntcle100.pdf) | Sai lệch dưới 0,1% |
| RC với 100 nF và 330 µF tại t = τ | 1 − e⁻¹ | Sai tối đa 0,002 biên độ, bước τ/100 |
| RL với 1 mH, tổng 100,1 Ω | 1 − e^(−tR/L), dòng cuối 5/100,1 A | Trong 0,02 biên độ ở bước 1 µs |
| Diode tại hai điểm đọc từ đồ thị | Nguồn chọn để điểm đó là nghiệm | Sai dưới 10⁻⁹ V |
| Diode đấu ngược 5 V | Dòng rò theo tài liệu | Khớp |
| Zener nguồn 10 V qua 100 Ω | 5,1 V tại 49 mA | Khớp trong 1 mV |
| Cầu diode đổi cực | Tải cùng chiều, cùng dòng | Khớp trong 10⁻⁹ |

- Diode dùng đường thẳng giữa hai điểm. Ngoài miền dòng ghi trong hồ sơ, sai số tăng, ví dụ 1N4148 ở 1 mA thật khoảng 0,6 V nhưng mô hình cho 0,72 V.
- Dòng rò lấy giá trị tối đa trong tài liệu và quy về điện trở. Nhờ đó ngõ ra cầu diode có mốc xác định khi cả bốn diode khóa.
- Chưa có nguồn xoay chiều. Cầu diode thử bằng cách đổi cực nguồn DC.
- Mười linh kiện này khi làm lô này chưa mô phỏng cùng ESP32. Bàn điện hiện ghi chú. Từ [C04](C04.md), linh kiện có mã đã chạy cùng ESP32 qua bộ giải ghép.

## Kiểm tra

[Ca lõi](../../tests/simulation/parts.test.ts), [hình học GLB](../../tests/catalog.test.ts) và [Playwright](../../tests/e2e/c03-parts.spec.ts). Ảnh [nạp tụ](c03-charge-run.png), [cảm biến](c03-sensors-meter.png), [cầu diode](c03-bridge-meter.png), [mạch cảm biến trên bàn](c03-sensors-board.png).

Bản cuối đạt 97/97 kiểm tra lõi và 85/85 ca Playwright trên Chrome preview, ba worker. Lint, typecheck và build đạt, Vite vẫn cảnh báo gói trên 500 kB. Lượt trước có 1 ca hỏng do tên mới chứa “Biến trở”, đã đổi thành “Chiết áp 3362P 10 kΩ” và thêm test chặn trùng tên. Chưa chạy chế độ tách origin.

## Chưa nghiệm thu

Chưa đo mẫu thật, chưa đối chứng ngspice, Iris Xe hay cảm ứng. Màu, chữ in và ký hiệu trên thân còn giản lược. Phần phần cứng và ảnh sáu hướng trong [phiếu](../../plan/06-components/phieu.md) còn mở.
