# C09 · Kiểm kê 146 mục và mở rộng lên 500

[Chỉ mục](README.md) · M04–M06, M09 · Phụ thuộc **C02–C08** · [Phiếu nghiệm thu](phieu.md)

**Mục tiêu** — Kiểm toán danh mục gốc trước khi đặt chỉ tiêu cho kho mở rộng. Có thể phát triển công cụ từ C00. Chỉ công bố hoàn tất 146 mục khi từng ID có bằng chứng theo đúng loại.

## 1. Đối soát theo từng đợt

| Đợt | Mục gốc | Cộng dồn theo thứ tự bảng | Mạch hoặc trải nghiệm để duyệt |
|---|---:|---:|---|
| C02 | 15 | 15 | Năm bài bắt buộc và ca lẻ |
| C03 | 29 | 44 | Phân áp, nạp tụ, đóng cắt và nguồn |
| C04 | 17 | 61 | IC và đầu dò trên cùng mạng |
| C05 | 34 | 95 | Trạm đo, cân, bảng điều khiển |
| C06 | 11 | 106 | Hai chương trình độc lập |
| C07 | 10 | 116 | Nhà kính có gián đoạn liên lạc |
| C08 | 30 | 146 | Xe, cơ cấu và drone |

- [ ] So tập ID các bảng trong C02–C08 với [danh mục gốc](../../planning/catalog.json). Phát hiện ID trùng, thiếu, lạ và số lượng đổi. Mỗi mục có một lô chịu trách nhiệm, các lô khác tham chiếu lại. Tách 15 MVP và 131 mở rộng. Trạng thái `seed-data` và `planned` không đủ để xác nhận khả năng.
- [ ] Với ID chung như `nmos-logic`, ghi rõ mã thương mại đại diện và phiên bản đã thử. Một mẫu đạt không đại diện mọi sản phẩm cùng tên. Với mục bị chặn, ghi nguyên nhân, phép kiểm tra thiếu và việc có thể tiếp tục. Không dùng ID khác bù vào 146.
- [ ] Xuất bảng 3D, lắp, chức năng, giao thức, phần cứng và phạm vi còn thiếu theo từng ID. Nêu mẫu số áp dụng cho từng cột. Broker dùng kiểm thử dịch vụ, dây dùng thao tác và BOM, cơ khí dùng khớp và vật lý. Mục vật lý phải qua C01 và kiểm thử chức năng tương ứng để khép lô.

## 2. Quy trình lặp cho lô 10–20 loại

| Bước | Tác vụ | Điều kiện chuyển |
|---|---|---|
| Chọn | Xếp theo bài học mở khóa, nhu cầu sử dụng, mức dùng lại, khả năng xác minh, chi phí đồ họa | Chốt mã, vỏ, revision, mạch thử và đầu ra quan sát được |
| Thu thập | Nhập bảng chân, CAD, footprint, ảnh và mô hình điện khi được phép | Có nguồn, đơn vị, quyền, hướng nhìn và ghi nhận xung đột |
| Mẫu đầu | Dựng một mẫu trọn vẹn trong mỗi họ mới. Từ hồ sơ đến web, dự án và bài thử | Kiểm tra thủ công hai mặt, điểm cắm, trace, chi phí GPU và lỗi điển hình trước khi nhân rộng |
| Tạo biến thể | Dùng tham số, thay sơ đồ và chữ in theo từng mã. Kiểm tra lại dấu chân 1, thứ tự, cực tính | Thử từng biến thể, không kế thừa nhãn phần cứng tự động |
| Tích hợp | Sinh chỉ mục, ảnh, tài liệu Việt, ví dụ, BOM, gói ngoại tuyến | Tìm kiếm theo mã và không dấu, mở được dự án từ bản trước |
| Đánh giá | So báo cáo C01, kiểm thử lõi và ảnh thật. Thử tắt mạng và thu hồi bản lỗi | Duyệt từng hồ sơ đạt. Đưa hồ sơ lỗi vào lô sửa và giữ lịch sử |

## 3. Mở rộng lên 500

- [ ] Chốt số **loại đạt** theo [quy tắc đếm](README.md) sau kiểm toán, ký hiệu N. Cần thêm tối thiểu max(0, 500 − N) loại đạt. Tính thêm lô khi có hồ sơ thiếu nguồn, lỗi ảnh hoặc sai hành vi.
- [ ] Ưu tiên lô đầu gồm linh kiện phụ để bài đã có lắp đúng, kế đến là IC giao tiếp, nguồn, cảm biến và driver dùng cho nhiều bài. Mỗi đợt bổ sung ít nhất một mạch kết hợp với linh kiện lô cũ và kiểm tra hoán đổi đúng biến thể.
- [ ] Lưu thời gian dựng, sửa hình, xác minh pin, viết test, dung lượng và số lần trả lại trên hai lô đầu. Ước lượng các lô tiếp theo theo nhóm vỏ đơn giản, module, bo phức tạp và cơ cấu động. Không ngoại suy tốc độ dựng điện trở cho cả bo mạch.

**Điều kiện qua** — Có hai biên bản riêng cho 146 mục gốc và 500 loại đạt. Truy từ một dòng thống kê về mẫu, bản vẽ, ảnh kiểm định và kết quả chạy. Thử xóa một bằng chứng trên bản dữ liệu thử để chắc chắn số đạt giảm đúng.

Tiếp theo trong tài liệu · [C10 · Từ 500 đến 1.000 rồi 2.500+](C10-mo-rong.md)
