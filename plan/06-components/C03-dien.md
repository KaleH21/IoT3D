# C03 · Linh kiện thụ động, bán dẫn và nguồn

**Đang làm · 23/12/2026.** Miền kiểm tra đầu tiên dùng nguồn áp lý tưởng có cùng mốc 0 V, mạng điện trở và tải thử. Chọn ngưỡng trước khi đo. Với các mạch chuẩn điều kiện tốt, yêu cầu sai số điện áp ≤ 10⁻⁹ V, dòng và phần dư KCL ≤ 10⁻¹⁰ A, rộng hơn sai số làm tròn số dấu phẩy động kép. Tại t = τ, Euler lùi có sai số bậc một. Với Δt = τ/100 yêu cầu sai số tuyệt đối ≤ 0,002 lần biên độ bước và giảm ít nhất 45% khi chia đôi bước. Ngưỡng chỉ áp dụng cho ca chuẩn lý tưởng, không phải dung sai linh kiện thật.

[Chỉ mục](README.md) · M04–M05 · Phụ thuộc **C02** · [Phiếu nghiệm thu](phieu.md)

**Đích** — Từ mô hình nhánh LED hiện tại đến các mạng nhiều nút trong miền đã xác minh. Làm nguồn ảo và mạch chuẩn trước, sau đó xử lý từng lô. Tách trường hợp module lắp sẵn với linh kiện rời.

## Phạm vi theo ID trong danh mục · 29 mục

| Lô | ID cần xử lý | Chi tiết 3D cần đối chiếu | Phép thử đặc trưng |
|---|---|---|---|
| C03-1 | `virtual-dc`, `usb-supply`, `level-shifter`, `voltage-divider-module` | Cực nguồn, đầu USB, cọc và nhãn hai miền điện áp. Nguồn ảo dùng bảng điều khiển | Thay tỷ lệ phân áp và kiểm tra tín hiệu ở từng miền nguồn |
| C03-2 | `breadboard-full`, `switch-spdt`, `reed-switch`, `fuse` | Thanh nguồn có đoạn ngắt, cần gạt, ống thủy tinh và đầu kim loại | Kiểm tra nhóm lỗ, chuyển tiếp điểm, đứt và reset mô phỏng |
| C03-3 | `capacitor-ceramic`, `capacitor-electrolytic`, `inductor`, `thermistor-ntc`, `photoresistor-module`, `trimmer` | Vạch cực, vỏ, cuộn dây, khe chỉnh và vùng nhạy sáng | So RC, RL, thay nhiệt độ, ánh sáng và vị trí chỉnh |
| C03-4 | `diode-1n4148`, `diode-1n4007`, `zener`, `bridge-rectifier` | Vòng cực, mặt phẳng và ký hiệu trên cầu | Quét hai chiều trong miền công bố, đổi cực tải |
| C03-5 | `npn-2n2222`, `pnp-2n3906`, `nmos-logic`, `pmos`, `pc817` | Mặt phẳng vỏ, tab, dãy chân, chấm định hướng | Đóng cắt tải, đổi chân điều khiển và kiểm tra cách ly theo sơ đồ |
| C03-6 | `battery-aa`, `battery-18650`, `battery-lipo` | Đầu cực, đầu nối, dây và thân túi theo kích thước mẫu | Thay mức nạp giả lập, mất nguồn và sai cực |
| C03-7 | `lm2596`, `ldo-3v3`, `boost-converter` | Vỏ IC hoặc bo hoàn chỉnh, cuộn cảm, tụ và trimmer nếu có | Quét tải và đầu vào, báo ngoài miền đã kiểm chứng |

**23/12/2026** · [C03-1 và C03-2](../../docs/evidence/C03-parts.md) đã chạy được trên bàn 3D và bảng đo ở mức L3. Chưa đo mẫu thật. BB830 có thanh nguồn liền mạch theo tài liệu hãng, nên phép thử đoạn ngắt cần một mã bảng khác. 

[C03-3 và C03-4](../../docs/evidence/C03-parts-2.md) thêm mười biến thể ở mức L3 và cho linh kiện hai chân cắm thẳng lên bảng. Diode dùng mô hình tuyến tính từng đoạn có miền công bố, chưa có nguồn xoay chiều. 

[C03-5 đến C03-7](../../docs/evidence/C03-parts-3.md) thêm mười một biến thể ở mức L3, nâng tổng số lên 28 linh kiện có mã cùng nguồn ảo. Linh kiện nhiều chân cắm được lên bảng. Phase C03 còn mở ở bước 4 đến 6, gồm đối chứng SPICE, ghép GPIO với mạch tương tự và nhiệt.

## Các bước cho lõi điện

[Phiếu virtual-dc và bằng chứng](../../docs/evidence/C03.md). Các mục đã đánh dấu chỉ áp dụng cho mạng lý tưởng giới hạn trong phiếu. Bước 4–6 mới có diode từng đoạn, sự kiện nguồn và tiếp điểm ở lõi, cùng số đo công suất.

1. [x] Trong `packages/circuit`, dựng mạng theo dây, tiếp điểm và nhóm cố định. Tách phần tử có trở kháng khỏi cạnh thông. Kiểm tra nút tham chiếu, cực tính, nguồn xung đột, chân thả nổi và thông số thiếu trước khi giải.
2. [x] Bắt đầu với nghiệm DC tuyến tính. Dùng phân áp hai điện trở lý tưởng và hai nhánh song song làm ca chuẩn độc lập. Ghi giá trị từng nút, dòng nhánh và phần dư định luật Kirchhoff. Đổi thứ tự ID phải cho cùng nghiệm trong sai số công bố.
3. [x] Thêm trạng thái theo thời gian cho tụ và cuộn cảm. So đường nạp RC tại một hằng số thời gian với nghiệm giải tích, giảm nửa bước và đo hội tụ. Xác định điều kiện ban đầu, dừng, chạy từng bước và reset.
4. [ ] Với diode, transistor và bộ nguồn, chọn mô hình theo độ chính xác cần cho bài. Ghi miền làm việc, điều kiện tải, nhiệt độ và tham số nguồn. Phân biệt mô hình chuyển mạch lý tưởng với đặc tuyến đã đối chiếu. Làm thử phương án SPICE cho mạch nhỏ, đánh giá giấy phép, dung lượng, thời gian, khả năng dừng và chạy cục bộ trước khi chọn.
5. [ ] Ghép analog và số tại mốc sự kiện theo [đồng hồ](../../docs/runtime.md). Đặt giới hạn số vòng lặp, báo rõ mạng suy biến, không hội tụ hoặc thiếu mô hình. Không giữ số cũ như thể đó là kết quả mới. Thử thay tốc độ vẽ trong cùng kịch bản.
6. [ ] Thêm cảnh báo dòng, công suất, nhiệt và lỗi theo thông số có nguồn. Với pin, tách điện áp lý tưởng, mức nạp, tải và nhiệt thành năng lực riêng. Chưa có dữ liệu thì ẩn phép đo tương ứng.

**Điều kiện qua** — Từng mô hình có đầu vào chuẩn, kết quả dự đoán, dung sai tuyệt đối/tương đối có căn cứ ghi trước khi chạy, ca biên, hở mạch, mất nguồn và reset. Lưu trace máy đọc được, đồ thị sai số, ảnh lắp và kết quả đối chứng. Các bài C02 vẫn chạy khi tắt bộ giải nâng cao.

Tiếp theo trong tài liệu · [C04 · IC và thiết bị đo](C04-ic.md)
