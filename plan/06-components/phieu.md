# Phiếu triển khai và nghiệm thu một biến thể

[Chỉ mục](README.md) · [Mẫu gốc](../../templates/part.md) · [Mẫu báo cáo mốc](../../templates/evidence.md)

Sao chép phiếu này cho từng biến thể khi triển khai. Dấu □ nghĩa là chưa kiểm tra. Dùng “không áp dụng” kèm lý do cho dịch vụ, dây hoặc cơ cấu thuần cơ khí. Để trống các kết quả chưa đo. Không đưa bản nháp vào số đạt.

## Danh tính và nguồn

| Trường | Giá trị cần điền |
|---|---|
| Phase, lô, ID kế hoạch, nhóm chính | |
| Tên tiếng Việt, mã hãng, từ khóa, vỏ và revision | |
| Họ, chip bên trong, mã bo mang, phiên bản định nghĩa | |
| Cách dùng, bài thực hành, điều kiện còn thiếu | |
| Nguồn datasheet, bản vẽ, trang, hướng nhìn, ngày truy cập | |
| Nguồn ảnh, CAD, vật liệu, giấy phép và ghi công từng tài sản | |
| Phụ thuộc, phiên bản tương thích, ánh xạ từ bản cũ | |
| Phạm vi chức năng và giới hạn công bố cho người học | |

## Bảng đo hình học

| Mốc hoặc kích thước | Nguồn, trang | Danh định mm | Dung sai nguồn | Đo mô hình mm | Sai lệch | Kết luận |
|---|---|---:|---:|---:|---:|---|
| Chiều dài, rộng, cao ghi từng dòng | | | | | | |
| Chân đầu, chân cuối, bước chân, mặt tựa | | | | | | |
| Lỗ gá, tâm cổng, trục, điểm dừng | | | | | | |

Ghi hệ trục, gốc, mặt trước, chiều đánh số, công cụ đo và sai số. Dùng nguồn độc lập với tọa độ đã nhập vào mô hình. Đính kèm ảnh đối chiếu và ảnh chồng mốc theo [C01](C01-mo-hinh-3d.md).

| ID tiếp điểm hoặc khớp | Nhãn, chức năng | X, Y, Z cục bộ mm | Hướng | Nhóm điện hoặc khớp | Điều kiện, giới hạn và nguồn | Kết quả chọn |
|---|---|---|---|---|---|---|
| | | | | | | |

## Hành vi và thử nghiệm

| Ca | Kích thích, seed, code, dây | Kỳ vọng và dung sai đặt trước | Kết quả | Bằng chứng |
|---|---|---|---|---|
| Khởi động và hoạt động bình thường | | | | |
| Biên, điều kiện môi trường hoặc tải | | | | |
| Đấu sai, mất nguồn hoặc mất tín hiệu | | | | |
| Sửa mã, đổi dây hoặc đổi chiều cơ cấu | | | | |
| Đổi góc nhìn, màu, tên và LOD | | | | |
| Dừng, reset, xuất nhập và nâng phiên bản | | | | |

## Quyết định đưa vào kho

- [ ] **Hình học** — kiểm tra sáu hướng ảnh, tỷ lệ, vật liệu, nhãn, mặt dưới, pivot, ảnh thu nhỏ và cảnh tải.
- [ ] **Lắp** — kiểm tra mọi chân, điểm bị che, va chạm, đầu dây, xoay, undo/redo và bàn phím.
- [ ] **Mô phỏng** — chạy thử trong lõi và trên trình duyệt, ghi rõ giả định và liên hệ nguyên nhân với kết quả.
- [ ] **Giao thức** — liệt kê giao dịch đã thử, địa chỉ, lỗi và mức thời gian hỗ trợ.
- [ ] **Phần cứng** — lưu phép đo theo [C11](C11-phat-hanh.md) cho từng khả năng được công bố.
- [ ] **Học và phát hành** — tra cứu tiếng Việt, dự án mẫu, BOM, tài liệu, quyền sử dụng và cách quay lại phiên bản trước.

Ghi bằng chứng trong thư mục theo mốc, đề xuất `docs/evidence/catalog/<type>/<version>/` và liên kết từ biên bản M tương ứng. Ghi môi trường, phiên bản, lệnh, người duyệt, ngày, kết luận từng chức năng, giới hạn, lỗi còn mở và bước tiếp theo.
