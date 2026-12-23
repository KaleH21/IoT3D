# 06 · Kế hoạch phát triển thư viện linh kiện IoTLab 3D

[Toàn bộ kế hoạch](../README.md) · [146 ID gốc](../../planning/catalog.json) · [Mốc sản phẩm](../../planning/phases.json) · [Trạng thái thực tế](../../STATUS.md) · [Phiếu cho từng biến thể](phieu.md)

**23/12/2026 · C00 và C01 đang làm.** [Omron B3F-1000](../../docs/evidence/M04.md) đã có mô hình, tọa độ theo bản vẽ, dây rời, bài mẫu, thử sai cặp chân và kiểm tra BOM. Chạy `node tools/quality/catalog-audit.mjs` để đối chiếu kho. Tiếp theo kiểm chứng độ uốn chân và hướng lắp trước khi cho phép bắt dính lên lưới 2,54 mm.

**Bắt đầu từ [C00](C00-du-lieu.md) và [C01](C01-mo-hinh-3d.md)** với mẫu nút nhấn bốn chân. Mục tiêu đầu tiên là đặt nút thật theo đúng biến thể lên breadboard 3D, xoay xem mặt dưới, đấu với ESP32, chạy mã điều khiển LED và thấy lỗi khi nối nhầm cặp chân. Giữ bài nút ảo cũ để thử hồi quy.

Đây là kế hoạch triển khai. Các mã C00–C11 chia công việc trong kho, không thay đổi quan hệ phụ thuộc hay trạng thái M00–M09. Khi bắt đầu, đọc [hướng dẫn](../../AGENTS.md), prompt của mốc M liên quan và bằng chứng gần nhất. Tái sử dụng [bàn 3D](../01-workbench.md), [runtime](../02-runtime.md), [bài học](../03-learning.md), [nguồn](../04-sources.md) và [tra cứu ESP32](../05-esp32-inspector.md).

## 12 phase và đầu ra

| Phase | Cần trước | Số ID gốc phụ trách | Đầu ra chính | Mốc |
|---|---|---:|---|---|
| [C00 · Hồ sơ biến thể và công cụ nhập](C00-du-lieu.md) | Bắt đầu tại đây | — | 5 hồ sơ hiện có và quy trình thêm biến thể | M01–M04 |
| [C01 · Dựng hình 3D và kiểm định ngoại quan](C01-mo-hinh-3d.md) | C00 | — | Bộ chuẩn hình học, vật liệu và cảnh kiểm tra | M01–M02 |
| [C02 · 15 mục đầu và 5 mạch thực hành](C02-nen-tang.md) | C00, C01 | 15 | Tự lắp, viết mã và chấm đủ 5 bài | M01–M04 |
| [C03 · Linh kiện thụ động, bán dẫn và nguồn](C03-dien.md) | C02 | 29 | Mạch phân áp, quá độ, tải và nguồn | M04–M05 |
| [C04 · IC và thiết bị đo](C04-ic.md) | C03 | 17 | Mạch có IC và phép đo độc lập | M04–M05 |
| [C05 · Cảm biến, hiển thị và âm thanh](C05-cam-bien.md) | C02, C03 và bus liên quan | 34 | Dữ liệu môi trường đến chương trình và màn hình | M04–M05 |
| [C06 · Bo mạch, MCU và máy tính nhúng](C06-bo-mach.md) | C02 và nguồn C03 | 11 | Bảng năng lực theo bo, ngoại vi và runtime | M03–M05, M08 |
| [C07 · Truyền thông và IoT](C07-ket-noi.md) | C05, hỗ trợ đa bo C06 | 10 | Hai thiết bị, cùng mạng ảo, cô lập dự án | M05 |
| [C08 · Động cơ, robot, xe và drone](C08-co-dien.md) | C03, C05, ngoại vi C06 | 30 | Vòng phản hồi kín từ mã đến chuyển động | M06 |
| [C09 · Kiểm kê 146 mục và mở rộng lên 500](C09-san-xuat.md) | C02–C08 | — | Quy trình sản xuất lặp lại theo lô | M04–M06, M09 |
| [C10 · Từ 500 đến 1.000 rồi 2.500+](C10-mo-rong.md) | C09 | — | 16 nhóm với chỉ tiêu và lô ưu tiên | M04–M09 mở rộng |
| [C11 · Phân phối, cộng đồng và đối chiếu thực nghiệm](C11-phat-hanh.md) | C09 cho phát hành lớn | — | Gói có phiên bản, phục hồi và đo trên thiết bị | M07–M09 |

**Thứ tự thực hiện** — C00 chuẩn hóa dữ liệu, C01 kiểm định mẫu đầu, C02 hoàn thiện 15 mục đầu tiên. C03 tạo nền điện cho các lô tiếp. Có thể làm đồng thời phần độc lập của C04, C05 và C06 sau khi có nguồn và giao diện tín hiệu tương ứng. C07 cần hai thiết bị, C08 cần ngoại vi và khớp. C09 kiểm kê cả 146 ID, C10 mở rộng. Áp dụng quy tắc phiên bản, giấy phép và kiểm chứng của C11 từ lô đầu.

## Phân biệt phạm vi và kết quả

- [Danh mục](../../planning/catalog.json) có 15 mục MVP và 131 mục mở rộng thuộc 12 nhóm gốc. Bảng trong C02–C08 phân mỗi ID cho một lô. Tính theo mục kế hoạch, bao gồm cả công cụ, cơ khí và dịch vụ ảo. Các nhóm ưu tiên trong C10 dùng để phân bổ dài hạn.
- [Kho trên web](../../apps/web/src/catalog.ts), [định nghĩa vật lý và ảo](../../packages/catalog) và [bàn tín hiệu](../../packages/model/bench.ts) đang có phạm vi khác nhau. Chỉ dùng bằng chứng của đúng biến thể. Ví dụ có thể điều khiển quạt ở bàn tín hiệu chưa chứng minh đấu được driver trên bàn 3D.
- **Loại** là thiết kế hoặc họ có chức năng phân biệt được, ghi một ID chính. Các mốc 500 và 1.000 đếm loại vật lý đã có ít nhất một biến thể đạt. **Biến thể** có mã xác định và khác biệt quan trọng về vỏ, kích thước lắp, chân, mạch phụ hoặc hành vi. Mốc 2.580 đếm mỗi hồ sơ vật lý đạt đúng một lần, kể cả mẫu đại diện, không cộng thêm hàng cho tên họ.
- Không tăng số lượng theo màu dây, trị số điện trở cùng mô hình, tên bán hàng, bản dịch, phiên bản sửa lỗi, bản sao trong dự án hoặc mức LOD. Phụ kiện và IC bên trong bo chỉ được đếm riêng khi có hồ sơ độc lập và dùng được ngoài bo đó.

## Mức hỗ trợ và điều kiện tính đạt

| Mức | Người học làm được gì | Bằng chứng tối thiểu |
|---|---|---|
| L0 · Tư liệu | Tra đúng mã, phiên bản và giới hạn | Hồ sơ nguồn rõ ràng |
| L1 · Xem 3D | Xoay, phóng gần, xem hai mặt và nhãn | Ảnh, bảng sai lệch và kiểm tra C01 |
| L2 · Lắp | Gắn đúng tiếp điểm, vị trí hoặc khớp | Test lắp đúng/sai, lưu mở và vị trí dây |
| L3 · Chức năng | Thay đầu vào làm đổi kết quả theo mô hình | Ca đúng, lỗi, reset và bài chạy được |
| L4 · Chi tiết | Dùng đặc tính điện, giao thức hoặc động lực học đã kiểm thử | Đối chứng theo miền hỗ trợ và sai số |
| L5 · Đối chiếu thực tế | Xem phạm vi nào đã đo với mẫu thật | Biên bản, thiết bị, dữ liệu đo và phiên bản |

Lưu từng khả năng riêng, ví dụ mô hình đạt L1, GPIO đạt L4 và SPI chưa thử. Để tính vào chỉ tiêu vật lý C09–C10, phải có hồ sơ nguồn, quyền, ngoại quan đạt C01, lắp được và qua ca chức năng bắt buộc của loại đó, tối thiểu L3. Với chi tiết thụ động cơ khí, chức năng là lắp đúng, ràng buộc và phản ứng với chuyển động hoặc tải. Báo riêng số L4 và L5 theo tính năng. Không nâng cả họ nhờ một mẫu.

## Cách kết thúc mỗi lô

1. Điền [phiếu](phieu.md), xác định hành vi, giới hạn và phép thử trước khi dựng. Dùng cùng ID, điểm cắm và mô hình dự án trong kho, bàn điện, xưởng, chương trình và bài học.
2. Khi triển khai mã, dùng Node 24, chạy `npm run check` trước và sau, kiểm thử riêng của lô, `pnpm lint`, `pnpm typecheck`, `pnpm build` và `pnpm e2e`. Kiểm tra logic độc lập canvas, sau đó thao tác trên trình duyệt và lưu ảnh hoặc trace thật. Giữ ca cũ còn hợp lệ.
3. Ghi [bằng chứng](../../templates/evidence.md) vào mốc M liên quan và cập nhật trạng thái đồng bộ theo hướng dẫn gốc. Ghi rõ chức năng chưa thử, thiết bị thiếu và hành động đầu tiên cho lô kế. Chỉ chuyển mốc M khi đạt toàn bộ prompt của mốc.
