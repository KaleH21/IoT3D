# C01 · Dựng hình 3D và kiểm định ngoại quan

23/12/2026 · [B3F-1000](../../docs/evidence/M04.md) đã đo chân tại mặt tựa và đầu chân trên từng GLB, thử cả ba góc. Chưa kiểm chứng bán kính uốn, chữ đúc mặt đáy và khả năng cắm bảng. Các mẫu khác vẫn cần đối chiếu riêng.

[Chỉ mục](README.md) · M01–M02 · Phụ thuộc **C00** · [Phiếu nghiệm thu](phieu.md)

**Kết quả mong muốn** — Khi phóng gần, người học nhận ra đúng biến thể qua hình dáng, ký hiệu, mặt dưới và chi tiết lắp ráp. Khi thu nhỏ, vẫn phân biệt được chiều cắm và chọn đúng chân. Áp dụng quy trình này cho mọi lô vật lý ở các phase sau.

## A. Bộ mẫu chuẩn trước khi nhân rộng

| Mẫu | Chi tiết tạo nên độ chân thực | Phép đối chiếu bắt buộc |
|---|---|---|
| ESP32 DevKitC V4 WROOM-32E | Biên dạng và độ dày PCB, lõi cạnh bo, mặt nạ hàn, vùng anten, vỏ chắn, miệng cổng USB rỗng, hai nút, hàng chân, linh kiện SMD, chữ và mối hàn mặt dưới | Theo [kế hoạch 05](../05-esp32-inspector.md). Chồng hình chiếu hai mặt lên bản bố trí, kiểm tra đầu và cuối mỗi dãy, chiều cổng, mã tham chiếu |
| Breadboard mini | Mép bo, vát miệng lỗ, độ sâu, rãnh giữa, ký hiệu hàng cột, đáy và ngàm nếu có | So hàng đầu, giữa và cuối trên cả hai nửa. Thử cắm sát mép và qua rãnh |
| Điện trở và LED đỏ | Chân kim loại uốn theo vị trí cắm, vòng màu ôm thân, thấu kính có vành, cạnh phẳng, điện cực bên trong nếu có tư liệu | Quan sát từ bên để phát hiện chân lơ lửng. Kiểm tra cực tính và vòng màu khi xoay, LED tắt vẫn đọc được hình dáng |
| Nút bốn chân | Thân nhựa, nắp dập, núm có hành trình, chân gập và điểm chặn | So hai trạng thái nhấn/nhả, tâm bốn chân và mức chìm tại mặt bảng |
| IC, màn hình và bộ truyền động ở lô sau | Chấm chân 1, khe định hướng, chân gập, viền kính, cáp mềm, vấu bắt vít, mặt bích, trục và bánh răng | Duyệt một mẫu đầu mỗi họ vỏ trước khi dùng chung. Không sao chép chữ in giữa các revision |

## B. Từ hiện vật đến mô hình

1. [ ] Thu ảnh tham chiếu được phép sử dụng ở trên, dưới, trước, bên và góc xiên. Ghi ống kính hoặc thước chuẩn nếu biết. Lấy số đo từ bản vẽ hoặc mẫu đo, lưu nguồn từng kích thước. Phân biệt hình nhìn từ dưới của datasheet với mặt lắp.
2. [ ] Chọn mốc A ở mặt tựa, B ở tâm chân định hướng, C ở chân xa nhất để khóa chiều. Với cơ khí dùng tâm trục và lỗ chuẩn. Lưu tọa độ cục bộ mm, Y hướng lên. Khai báo rõ phép đổi trục, tỷ lệ khi nhập CAD/GLB và chuyển mm sang m tại biên vật lý. Dùng một đoạn chuẩn để bắt lỗi tỷ lệ ×1.000 và lật gương.
3. [ ] Dựng tham số cho chân, vỏ IC, LED, điện trở và hàng lỗ. Với bo phức tạp, dùng CAD có quyền hoặc dựng lại từ kích thước đã xác minh. Tách PCB, linh kiện, chữ, chi tiết động và vùng chọn. Không tự dựng đường mạch, cấu trúc bên trong hay logo chưa có căn cứ.
4. [ ] Trong Blender hoặc công cụ tương đương, sửa pháp tuyến, cạnh hở ngoài chủ đích, UV đảo và bề mặt trùng. Bo cạnh theo bán kính có căn cứ. Đặt pivot tại trục quay, bản lề hoặc mặt trượt. Lưu nguồn, bản xuất và giấy phép theo [quy ước assets](../../assets/README.md).
5. [ ] Xuất GLB hoặc hàm tạo hình học. Dùng cùng mô hình cho kho, bàn và trang khám phá 360°. Cho bật lớp chân, nhãn và chế độ tách cụm nếu đã xác minh cấu tạo. Tách cụm chỉ đổi cách xem, không di chuyển dây hay sửa dự án.

## C. Vật liệu, ánh sáng và chi tiết theo khoảng cách

- [ ] Làm thư viện PBR cho nhựa mờ, nhựa trong, kính, thiếc, thép, đồng và PCB. Tách mặt nạ hàn khỏi pad kim loại, vết in và cạnh bo. Chỉnh độ nhám theo ảnh dưới ánh sáng trung tính. Dùng phản xạ mềm để hiện mép, bóng tiếp xúc nhẹ và nền bàn hiện có. Chữ không bị bóng hoặc phát sáng che mất.
- [ ] Kiểm tra LED ở hai mức tắt và sáng, các điểm ảnh OLED theo dữ liệu hiển thị. Dùng vùng phát sáng riêng, không nhuộm cả vỏ. Kiểm tra mặt kính không chặn thao tác chọn chân. Màu dây không làm đổi kết quả điện.
- [ ] **Gần** — giữ chữ nhỏ, mối hàn, chân cong và khe cổng. **Trên bàn** — giữ biên dạng, dấu cực, tên chân, gom phần tĩnh và dùng chung vật liệu. **Xa** — giảm chi tiết khuất, thay chi tiết nhỏ bằng bản đồ bề mặt. Dùng ngưỡng theo kích thước trên màn hình có khoảng trễ. Mọi mức chi tiết (LOD) giữ nguyên ID, điểm cắm, vùng chọn và pivot.
- [ ] Dùng `tools/model-optimizer` để so kích thước tệp, số tam giác, lệnh vẽ, bộ nhớ và sai lệch hình trước/sau. Tải chi tiết gần theo nhu cầu, dùng instancing cho lỗ và chân lặp. Khi tải lỗi, giữ bản thiết kế và cho thử lại. Ảnh thu nhỏ chỉ dùng trong kho.

## D. Nghiệm thu đo được

| Lớp kiểm tra | Cách đo | Điều kiện qua đề xuất |
|---|---|---|
| Tỷ lệ và vị trí | So kích thước bao, bước chân, lỗ, mép cổng và chiều cao từng mốc với bản vẽ. Đo khoảng cách 3D từ tâm tiếp điểm đã biến đổi tới mốc độc lập | Trong dung sai nguồn ở từng điểm. Nếu thiếu dung sai, ghi sai số, độ phân giải và nhãn gần đúng. Không tự xác nhận đạt chuẩn cơ khí |
| Nhận dạng | Kết xuất trực giao trên, dưới, trước, cạnh và hai góc xiên, cùng tỷ lệ. So đường biên và ảnh chồng có các mốc B, C. Duyệt cận cảnh cạnh bo, chữ, mối hàn | Đúng số chân và chiều đếm, không lật chữ, không xuyên chi tiết, không nhấp nháy mặt, không thiếu dấu cực hay chân 1. Lưu nhận xét từng điểm khác ảnh |
| Khả năng lắp | Mở [bộ hiệu chỉnh](../../tests/e2e/calibration.spec.ts), chạy lại 212 điểm nền và thêm mọi điểm của biến thể. Xoay 0°, 90°, 180°, 270°, thử góc trên, xiên, kéo, zoom, đổi LOD | 100% điểm nhìn thấy chọn đúng ID, thống kê riêng điểm bị che và thử chọn thay thế bằng bàn phím. Không có dây bật khỏi chân sau lưu/mở |
| Trình duyệt | 1366×768, 1920×1080, 1024×768, 390×844. Chụp ảnh trên cùng phiên bản trình duyệt, DPR, ánh sáng, camera, trạng thái và seed | Không mất nhãn thiết yếu hoặc che thao tác. Lưu ảnh so sánh trước/sau và giải thích sai khác. Không tự cập nhật ảnh chuẩn khi test lỗi |
| Hiệu năng | Theo [cảnh chuẩn](../../docs/acceptance.md), thêm cảnh cận bo dày chi tiết. Làm nóng 5 giây, xoay 30 giây × 3, đo riêng khi chạy mã, đóng/mở 20 lần | Mục tiêu p95 dưới 33,4 ms trên Iris Xe ở 1366×768, tài nguyên ổn định sau đóng. [Kết quả GT 1030](../../docs/evidence/M01.md) chỉ dùng đối chiếu đúng máy |

**Bàn giao** — Bộ mẫu nền có ảnh thật từ trình duyệt, tệp nguồn được phép lưu, bảng sai số từng mốc, danh sách chi tiết gần đúng và kết quả chọn chân. Thiếu máy đích thì giữ mục hiệu năng mở. Cho phép làm tiếp mô hình độc lập.

Tiếp theo trong tài liệu · [C02 · 15 mục đầu và 5 mạch thực hành](C02-nen-tang.md)
