# C10 · Từ 500 đến 1.000 rồi 2.500+

[Chỉ mục](README.md) · M04–M09 mở rộng · Phụ thuộc **C09** · [Phiếu nghiệm thu](phieu.md)

**Mục tiêu mở rộng đề xuất** — Giữ mốc 500–1.000 loại của [prompt sản phẩm](../../PROMPT_IOTLAB_3D.md). Sau đó mở rộng đến hơn 2.500 loại và biến thể có kiểm định. Phân bổ dưới đây cộng thành **2.580** và đã bao gồm các mẫu đạt trước đó. Không cộng thêm 146, 500 hoặc 1.000 vào tổng.

## Phân bổ công việc

| Nhóm chính | Mục tiêu | Họ ưu tiên hoặc hướng bổ sung | Khó nhất về 3D và phép thử quyết định |
|---|---:|---|---|
| Bo và vi điều khiển | 100 | ESP32, AVR, Arduino, STM32, PIC, RP2040 | Đúng chân theo bo và vỏ, thử vòng đọc/ghi từng ngoại vi |
| Máy tính nhúng | 20 | Raspberry Pi, Orange Pi, module và bo đế | Độ cao cổng, mặt đáy và header, thử cắm phụ kiện |
| Thụ động | 200 | R, L, C, mạng điện trở, biến trở, lọc | Cực, mã in, kiểu lắp, đối chiếu dung sai và đáp ứng |
| Bán dẫn rời | 300 | Diode, BJT, MOSFET, IGBT, opto | Tab, mặt vát, thứ tự chân, quét đặc tuyến có giới hạn |
| IC số | 300 | 74xx, 40xx, đếm, dịch, nhớ, chuyển mức | Kiểu vỏ và dấu định hướng, bảng trạng thái, thời gian |
| IC tương tự | 200 | Khuếch đại, so sánh, định thời, ADC, DAC | Đánh dấu kênh và pad đáy, kiểm tra bão hòa và sai số |
| IC và module nguồn | 150 | Ổn áp, hạ áp, tăng áp, sạc | Cọc, pad tản nhiệt và cuộn cảm, đáp ứng tải ảo |
| Cảm biến | 300 | Môi trường, khí, ánh sáng, chuyển động, đo lường | Cửa lấy mẫu và hướng trục, kiểm tra trễ và hiệu chuẩn |
| Hiển thị | 100 | LCD, OLED, TFT, LED và ma trận | Vùng hoạt động, cáp và thứ tự điểm ảnh, kiểm tra khung mẫu |
| Truyền thông | 150 | Wi-Fi, Bluetooth, LoRa, GNSS, GSM, Ethernet, RFID | Anten và đầu nối, thử ghép hai thiết bị ảo và mất liên lạc |
| Chuyển động và driver | 150 | Servo, stepper, BLDC, DC, cầu H | Khớp trục và cơ cấu quay, so lệnh với phản hồi khi đổi tải |
| Âm thanh | 80 | Microphone, loa, ampli, codec | Màng loa, lỗ âm và giắc, so dạng sóng theo kênh |
| Nguồn cấp | 100 | Pin, hộp pin, bộ cấp DC, adapter, pin mặt trời | Hình dáng, kích thước cực và đầu cắm, quan sát tải ảo |
| Đóng cắt và kết nối | 200 | Nút, công tắc, relay, jack, header, đầu chuyển | Khóa cơ, hành trình, ma trận thông mạch và độ khớp |
| Dụng cụ đo | 30 | Đồng hồ, máy hiện sóng, máy phát, máy phân tích | Núm, thang và ổ đo, đối chiếu với tín hiệu chuẩn |
| Robot và cơ khí | 200 | Khung, bánh, hộp số, khớp, cánh quạt | Vị trí lỗ, giới hạn khớp, va chạm và vòng phản hồi |
| **Tổng** | **2.580** | **16 nhóm** | Mỗi hồ sơ chỉ thuộc một nhóm chính |

## Mốc phát hành

1. [ ] **Đến 1.000 loại** — Bổ sung các họ còn trống. Hoàn thiện bộ dựng hình tham số cho các kiểu vỏ phổ biến, chân cắm, linh kiện dán, cổng và cơ cấu lặp. Đo tỷ lệ dùng lại bằng số biến thể có cùng nguồn hình học và vẫn qua C01. Kiểm tra tìm kiếm, mở bài và tải mẫu trên máy cấu hình thấp.
2. [ ] **Đến 1.500 hồ sơ được duyệt** — Xử lý biến thể khác vị trí chân, sơ đồ module và vỏ. Thêm bài ghép hai module cùng chip khác mạch phụ. Thử bộ chuyển chân và bo mang linh kiện dán. Duyệt riêng chức năng I²S, USB, DAC, CAN và bus khác theo nhu cầu thực tế.
3. [ ] **Đến 2.000 hồ sơ** — Ưu tiên bo dày chi tiết, chip nhiều chân, nguồn, âm thanh và cơ điện. Kiểm tra chi phí tải lần đầu, tải mô hình cận cảnh, mất WebGL và phục hồi với kho lớn. Mỗi họ phải có thiết kế mẫu chạy được.
4. [ ] **Đến 2.580 hồ sơ** — Rà lại từng nhóm, bỏ alias, kiểm tra phụ kiện lắp, chân, tài liệu, điều kiện mô phỏng và quyền phân phối. Công bố số loại riêng, số biến thể, mức hỗ trợ và phần chưa đối chiếu vật thật. Nếu thay chỉ tiêu nhóm, ghi lý do và chênh lệch.

**Sau mốc này** — Nhận yêu cầu linh kiện theo mã, đánh giá nguồn và chọn tiếp lô C09. Duy trì phiên bản cũ cho dự án lưu. Khi thiết bị thiếu tài liệu hoặc có chức năng độc quyền, giới hạn mô hình theo chứng cứ và ghi rõ phần chưa hỗ trợ.

Tiếp theo trong tài liệu · [C11 · Phân phối, cộng đồng và đối chiếu thực nghiệm](C11-phat-hanh.md)
