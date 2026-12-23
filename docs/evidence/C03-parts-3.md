# C03-5, C03-6 và C03-7 · Phiếu mười một biến thể

23/12/2026 · Windows, Node 24.19.0, Chrome. Theo [kế hoạch C03](../../plan/06-components/C03-dien.md), tiếp nối [phiếu 1](C03-parts.md) và [phiếu 2](C03-parts-2.md). Mức hỗ trợ L3, mô phỏng chức năng. Chưa đo mẫu thật.

## Thử trên bàn

`pnpm dev`, mở **Dự án mẫu**, chọn mẫu rồi bấm **Đo mạch DC**. Sau mỗi lần đổi, bấm **Áp dụng và đo**.

- **Transistor đóng cắt tải.** Giữ s1, b1.C6 giảm từ 5 V xuống 0,098 V. Đổi r2 thành 10 kΩ để thấy transistor chưa bão hòa.
- **Cách ly quang hai nguồn.** Giữ s1, b1.G6 giảm từ 4,2 V xuống 0,071 V. Hai phía không chung GND. Tháo v1 thì ngõ ra báo FLOATING.
- **Nguồn 3,3 V từ pin LiPo.** Đổi mức pin từ 100 xuống 10%. Đầu ra giữ 3,299 V, dòng pin tăng. Đổi r1 thành 4 Ω để thấy cảnh báo.
- **Hạ áp LM2596S.** 12 V vào 0,284 A, 5 V ra 0,5 A. Đặt 6 V thì báo DOMAIN.

Chín linh kiện nhiều chân cắm được lên bảng mini và BB830, gồm EG1218, 3362P và DF04M của các lô trước. Thả gần vị trí hợp lệ thì mọi chân cùng vào lỗ trên các hàng riêng, tự xoay khi cần. Khi kéo hoặc xoay bảng, linh kiện đi theo.

## Danh tính, mô hình và đối chiếu

| ID kế hoạch | Biến thể và nguồn | Ảnh dựng 3D · trên · dưới | Mô hình | Giới hạn |
|---|---|---|---|---|
| `npn-2n2222` | [onsemi P2N2222A](https://www.onsemi.com/pdf/datasheet/p2n2222a-d.pdf) · [hồ sơ](../../packages/catalog/onsemi-p2n2222a/mechanical.json) | [3D](c03-npn-0.png) · [Trên](c03-npn-1.png) · [Dưới](c03-npn-2.png) | hFE 100, bão hòa 2 Ω, tối đa 0,6 A | HFE lấy mức tối thiểu 100 tại 150 mA, thực tế thay đổi theo dòng. VCE bão hòa lấy đường qua giá trị tối đa 0,3 V tại 150 mA và 1,0 V tại 500 mA. VBE là ước lượng nằm trong dải 0,6–1,2 V tại IB = 15 mA. PN2222A của hãng khác đảo thứ tự thành E-B-C. Chân đã uốn ra bước 2,54 mm |
| `pnp-2n3906` | [onsemi 2N3906](https://www.onsemi.com/pdf/datasheet/2n3906-d.pdf) · [hồ sơ](../../packages/catalog/onsemi-2n3906/mechanical.json) | [3D](c03-pnp-0.png) · [Trên](c03-pnp-1.png) · [Dưới](c03-pnp-2.png) | hFE 100, bão hòa 0,2125 V + 3,75 Ω, tối đa 0,2 A | HFE lấy mức tối thiểu 100 tại 10 mA, giảm còn 30 tại 100 mA. VCE bão hòa đi qua giá trị tối đa 0,25 V tại 10 mA và 0,4 V tại 50 mA. VBE là ước lượng trong dải của tài liệu. Chân đã uốn ra bước 2,54 mm |
| `nmos-logic` | [Infineon IRLZ44NPbF](https://www.infineon.com/assets/row/public/documents/24/49/infineon-irlz44npbf-datasheet-en.pdf) · [hồ sơ](../../packages/catalog/infineon-irlz44n/mechanical.json) | [3D](c03-nmos-0.png) · [Trên](c03-nmos-1.png) · [Dưới](c03-nmos-2.png) | Dẫn khi VGS trên 2 V, 35 mΩ, có diode thân | Dẫn từ VGS = 2 V là ngưỡng tối đa, RDS(on) lấy 35 mΩ công bố tại 4 V. Từ 2 đến 4 V tài liệu không bảo đảm RDS(on). Diode thân ước lượng, không vượt 1,3 V tại 25 A. 2 W là mức khi không tản nhiệt, làm tròn xuống từ 62 °C/W. Điện dung cổng chưa mô phỏng |
| `pmos` | [onsemi FQP27P06](https://www.onsemi.com/pdf/datasheet/fqp27p06-d.pdf) · [hồ sơ](../../packages/catalog/onsemi-fqp27p06/mechanical.json) | [3D](c03-pmos-0.png) · [Trên](c03-pmos-1.png) · [Dưới](c03-pmos-2.png) | Dẫn khi VSG trên 4 V, 70 mΩ, có diode thân | Dẫn khi nguồn cao hơn cổng 4 V là ngưỡng tối đa, RDS(on) lấy 70 mΩ công bố tại 10 V. Dưới 10 V RDS(on) thật cao hơn. Diode thân ước lượng từ đồ thị trang 3. Điện dung cổng chưa mô phỏng |
| `pc817` | [Sharp PC817X](https://www.farnell.com/datasheets/73758.pdf) · [hồ sơ](../../packages/catalog/sharp-pc817x/mechanical.json) | [3D](c03-pc817-0.png) · [Trên](c03-pc817-1.png) · [Dưới](c03-pc817-2.png) | LED 1,1 V + 5 Ω, CTR 50%, hai phía cách ly | CTR lấy mức tối thiểu 50% tại IF = 5 mA, hàng thật từ 50 đến 600%. VCE bão hòa đi qua 0,1 V điển hình tại 1 mA. Cách ly 5 kV chỉ ghi theo tài liệu, không dùng lab để thiết kế an toàn điện lưới. Thời gian đóng cắt chưa mô phỏng |
| `battery-aa` | [Duracell MN1500](https://www.ece.ucsb.edu/~ilan/Classes/ECE2A_F2010/Labs/Datasheets/Duracell%20AA%20MN1500%20LR6.pdf) · [hồ sơ](../../packages/catalog/duracell-mn1500/mechanical.json) | [3D](c03-aa-0.png) · [Trên](c03-aa-1.png) · [Dưới](c03-aa-2.png) | Bảy mốc điện áp và nội trở theo mức pin | Điện áp và nội trở đọc từ đường tải nhẹ trang 2, sai số đọc khoảng 0,03 V và 0,03 Ω. 2 A là mức xung lớn nhất trong đồ thị, không phải định mức liên tục. Mức pin không tự giảm khi chạy, nhiệt độ chưa mô phỏng. Đế pin chưa dựng, dây kẹp vào hai cực |
| `battery-18650` | [Panasonic NCR18650B](https://www.batteryspace.com/prod-specs/NCR18650B.pdf) · [hồ sơ](../../packages/catalog/panasonic-ncr18650b/mechanical.json) | [3D](c03-18650-0.png) · [Trên](c03-18650-1.png) · [Dưới](c03-18650-2.png) | Tám mốc điện áp, nội trở 65 mΩ | Điện áp hở suy từ đường 0,2C, nội trở suy từ chênh lệch giữa 0,2C và 2C. 6,7 A là mức 2C trong đồ thị, không phải giới hạn an toàn. Cell trần không có mạch bảo vệ, lab không mô phỏng cháy nổ. Mức pin không tự giảm khi chạy |
| `battery-lipo` | [Adafruit 258](https://cdn-shop.adafruit.com/product-files/258/C101-_Li-Polymer_503562_1200mAh_3.7V_with_PCM_APPROVED_8.18.pdf) · [hồ sơ](../../packages/catalog/adafruit-258/mechanical.json) | [3D](c03-lipo-0.png) · [Trên](c03-lipo-1.png) · [Dưới](c03-lipo-2.png) | 4,2 V, 3,7 V, 3,07 V theo mức pin, 0,15 Ω giả định | Điện áp nối thẳng ba mốc 4,2 V, 3,7 V và 3,0 V của tài liệu, không phải đường xả đo được. Nội trở 0,15 Ω là giả định vì tài liệu không ghi. Kích thước theo mã 503562, dây vẽ rút ngắn. Ngưỡng ngắt của mạch bảo vệ chưa mô phỏng |
| `lm2596` | [AZ-Delivery LM2596S](https://cdn.shopify.com/s/files/1/1509/1638/files/AZ-LM2596S_datasheet.pdf) · [hồ sơ](../../packages/catalog/az-delivery-lm2596s/mechanical.json) | [3D](c03-buck-0.png) · [Trên](c03-buck-1.png) · [Dưới](c03-buck-2.png) | Đặt 1,2 đến 35 V, hiệu suất 73% | Tọa độ bốn góc và vị trí OUT+/OUT− ước lượng từ ảnh, xem chữ in trên bo thật. Hiệu suất cố định 73% là điểm duy nhất nhà bán công bố. Cần đầu vào cao hơn đầu ra 1,5 V, ước lượng từ IC. Gợn, đóng cắt 150 kHz và LED báo chưa mô phỏng |
| `ldo-3v3` | [ST LD1117V33](https://cdn-shop.adafruit.com/product-files/2165/LD1117.pdf) · [hồ sơ](../../packages/catalog/st-ld1117v33/mechanical.json) | [3D](c03-ldo-0.png) · [Trên](c03-ldo-1.png) · [Dưới](c03-ldo-2.png) | 3,3 V, sụt áp 0,986 V + 0,143 Ω, dòng tĩnh 5 mA | Sụt áp nối giữa 1,0 V tại 100 mA và 1,1 V tại 800 mA. Dòng tĩnh 5 mA quy về 1 kΩ tại 5 V. 2 W là mức khi không tản nhiệt, làm tròn xuống từ 50 °C/W. Tụ ngõ ra bắt buộc và tự ngắt nhiệt chưa mô phỏng |
| `boost-converter` | [Adafruit 4654](https://github.com/adafruit/Adafruit-TPS61023-PCB/blob/master/Adafruit%20TPS61023.brd) · [hồ sơ](../../packages/catalog/adafruit-4654/mechanical.json) | [3D](c03-boost-0.png) · [Trên](c03-boost-1.png) · [Dưới](c03-boost-2.png) | 4,95 V, hiệu suất 89 đến 96% theo đầu vào | 4,95 V tính từ VREF 595 mV với 732 kΩ và 100 kΩ. Hiệu suất đọc từ hình 6-1, dùng cho tải 0,01 đến 0,5 A. 2,7 A là giới hạn dòng công tắc tối thiểu, dòng vào thật thấp hơn do gợn. Chế độ cho qua khi đầu vào cao hơn 5 V chưa mô phỏng |

## Đối chứng

| Ca | Căn cứ độc lập | Kết quả |
|---|---|---|
| NPN bão hòa với tải 100 Ω | 5/102 A | Khớp trong 10⁻⁹ A |
| NPN khuếch đại, base qua 10 kΩ | Giải tay điện áp base, nhân hFE | Khớp trong 10⁻⁹ A |
| PNP, MOSFET N và P ở các mức cổng trên và dưới ngưỡng | Luật Ohm trên tải và điện trở dẫn | Khớp trong 10⁻⁹ |
| Cách ly quang | Dòng LED (3,3 − 1,1)/335 A, dòng ngõ ra theo CTR | Khớp, dòng qua mốc riêng dưới 10⁻¹² A |
| Pin một viên, hai viên nối tiếp, đấu đối nhau | E·R/(R + r) | Khớp trong 10⁻⁹ V |
| LDO ổn áp và sụt áp | Chia áp với điện trở ra và sụt áp | Khớp trong 10⁻⁹ V |
| Hạ áp và tăng áp | Công suất ra chia hiệu suất bằng công suất vào | Khớp, hiệu suất tăng áp trong 95 đến 96% |

- Bộ giải có thêm nguồn thực có nội trở, van dòng một chiều cho transistor, opto và LDO, cùng tải công suất cho mạch đóng cắt. Tối đa 64 vòng, quá thì báo NO_CONVERGENCE.
- Mạch thứ hai có pin riêng được gán mốc 0 V tại cực âm của pin đó. Bảng đo ghi rõ mạch nào đang cách ly.
- Kẹp Cực dương vào cực P của pin thì ô Điện áp không dùng tới.
- Mức pin là điều kiện do người học đặt, không tự giảm theo thời gian.
- Mười một linh kiện này khi làm lô này chưa mô phỏng cùng ESP32. Bàn điện hiện ghi chú. Từ [C04](C04.md), linh kiện có mã đã chạy cùng ESP32 qua bộ giải ghép.

## Kiểm tra

[Ca lõi](../../tests/simulation/parts.test.ts), [hình học GLB](../../tests/catalog.test.ts) và [Playwright](../../tests/e2e/c03-parts.spec.ts). Ảnh [transistor](c03-transistor-meter.png), [cách ly](c03-isolation-meter.png), [nguồn pin](c03-battery-meter.png), [transistor vừa kéo thả vào bảng](c03-rigid-plugged.png).

Bản cuối đạt 103/103 kiểm tra lõi và 98/98 ca Playwright trên Chrome preview, ba worker. Lint, typecheck và build đạt, Vite vẫn cảnh báo gói trên 500 kB. Chưa chạy chế độ tách origin.

## Chưa nghiệm thu

Chưa đo mẫu thật, chưa đối chứng ngspice, Iris Xe hay cảm ứng. Nhiệt chỉ xét qua một ngưỡng công suất khi không tản nhiệt. Phần phần cứng và ảnh sáu hướng trong [phiếu](../../plan/06-components/phieu.md) còn mở. Cả bảy lô C03 đã có phần mềm, nhưng phase C03 chưa đóng vì bước 4 đến 6 của kế hoạch còn thiếu đối chứng SPICE, ghép GPIO với mạch tương tự và mô hình nhiệt.
