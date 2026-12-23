# C11 · Phân phối, cộng đồng và đối chiếu thực nghiệm

[Chỉ mục](README.md) · M07–M09 · Phụ thuộc **C09 cho phát hành lớn** · [Phiếu nghiệm thu](phieu.md)

**Đích** — Dùng kho đã duyệt trên máy cá nhân khi mất mạng. Có thể cập nhật, kiểm chứng, chia sẻ và phục hồi mà không làm hỏng bài cũ. Áp dụng kiểm tra nguồn và phiên bản từ C00, thử phát hành cục bộ từ C02.

## 1. Gói cục bộ và web

- [ ] Đóng gói chỉ mục tối thiểu, ID phiên bản, phụ thuộc, dấu kiểm tra toàn vẹn, quyền và mức hỗ trợ. Tải gói theo bài, giới hạn bộ nhớ đệm, tách bản nhẹ trên bàn và bản xem gần. Cho ghim gói ngoại tuyến, xem dung lượng, thử hủy giữa chừng và tải lại.
- [ ] Cập nhật vào vùng tạm. Kiểm tra gói đầy đủ trước khi chuyển phiên bản đang dùng. Khi lỗi, mở được bản gần nhất. Không xóa bản đang được dự án tham chiếu. Tệp nhập thiếu version chỉ được mở kiểm tra và khôi phục, không thay bằng mẫu gần giống.
- [ ] Màn hình kho lọc theo nhóm, hãng, vỏ, giao thức, hỗ trợ và quyền sử dụng. Tìm tên tiếng Việt có/không dấu và mã. Thẻ chi tiết có ảnh thật từ scene, nút xem 360°, pinout, tình trạng kiểm chứng, mạch mẫu và cảnh báo giới hạn trước khi đặt.

## 2. Dịch vụ và cộng đồng tùy chọn

1. [ ] Hiện [apps/api](../../apps/api/README.md) là khung. Khi triển khai M07, thiết kế dữ liệu họ, biến thể, phiên bản bất biến, tệp, nguồn, giấy phép, người duyệt và hồ sơ kiểm chứng. Chỉ mục tìm kiếm tái tạo được từ dữ liệu đã duyệt.
2. [ ] Tách API đọc chỉ mục phân trang và tải đúng phiên bản khỏi API tạo bản nháp, gửi duyệt, công bố và thu hồi. Kiểm tra quyền từng tài nguyên phía server. Ghi lại người sửa và lý do, kiểm tra revision khi ghi đồng thời. Giữ bản gốc khi nhân bản.
3. [ ] Luồng đóng góp đi qua bản nháp riêng, kiểm tra tự động, duyệt kỹ thuật, duyệt quyền rồi phát hành. Từ chối đường dẫn thoát thư mục, tệp vượt giới hạn, tài nguyên ngoài gói, script, hình học hỏng và tham chiếu lạ. Chuyển CAD trong môi trường cô lập. Không chạy code được gửi lên như plugin.
4. [ ] Thử hai chủ sở hữu, thu hồi chia sẻ, đồng bộ xung đột, backup và phục hồi cả DB lẫn tệp. Lỗi dịch vụ không cản mở bài đã có. Áp dụng [kế hoạch nền tảng](../../docs/platform.md).

## 3. Đối chiếu phần cứng theo từng tính năng

| Hồ sơ | Nội dung cần lưu |
|---|---|
| Mẫu | Mã, revision, ảnh hai mặt được phép lưu, số mẫu, sai khác với nguồn |
| Thiết lập | Sơ đồ, phiên bản mã, điều kiện đo, dụng cụ, độ phân giải, tiêu chí sai số đặt trước |
| Hình học | Bảng đo chiều bao, bước chân, cao độ, vị trí cổng và khớp, ảnh đối chiếu C01 |
| Hành vi | Cùng kích thích trên mô hình và mẫu thử phù hợp, trace gốc, căn thời gian, sai lệch và độ lặp |
| Kết luận | Chức năng đạt, khoảng áp dụng, người kiểm tra, ngày, phiên bản và lý do phải đo lại |

- [ ] Ưu tiên kiểm chứng kích thước, tiếp điểm và tín hiệu của năm bài C02. Thử lỗi gây hại chỉ trong mô phỏng. Khi thiếu mẫu hoặc dụng cụ, lưu trạng thái chưa kiểm chứng. Việc có datasheet hoặc mô hình CAD không thay được kết quả đo.
- [ ] Khi thay revision, hành vi, hình học hoặc runtime, đánh dấu các bằng chứng liên quan cần đánh giá lại. Thử thu hồi gói lỗi và quay về bản trước trên bản sao dự án.

**Điều kiện qua từng bản phát hành** — Chạy lại A01–A14 theo [tiêu chí tổng](../../docs/acceptance.md), ghi riêng ca chưa áp dụng và ca còn thiếu. Có báo cáo độ phủ, log, ảnh, giới hạn, kết quả phục hồi, danh sách phiên bản đã thu hồi và hướng xử lý dự án bị ảnh hưởng. Chỉ đánh dấu mốc M tương ứng khi đủ tiêu chí của chính mốc đó.

[Quay về lộ trình](README.md)
