# Lưu dự án và biên dịch cục bộ

## Dữ liệu trên máy

Trình duyệt tự lưu dự án bằng IndexedDB qua Dexie. Giữ nguyên tên kho và phiên bản hiện tại. Mỗi địa chỉ có kho riêng. Dùng cùng trình duyệt, hồ sơ và địa chỉ để mở lại bản lưu. Xóa dữ liệu trang hoặc đóng phiên riêng tư có thể làm mất dữ liệu.

1. Xuất dự án JSON trước khi đổi máy, đổi cổng hoặc xóa dữ liệu trình duyệt.
2. Nhập vào hồ sơ mới, kiểm tra mạch, mã, cấu hình nhà kính và BOM. Nhập tạo bản sao có ID riêng. Không tự chạy mã nhập.
3. Khi hai tab cùng sửa, giữ bản lưu mới nhất đã ghi và cho phép nhân bản hoặc xuất phần đang sửa.
4. Chia sẻ bằng tệp do người dùng chủ động chuyển. Không có tài khoản, đồng bộ nền hay khả năng thu hồi tệp đã gửi.

Không yêu cầu API, dịch vụ dữ liệu hay broker bên ngoài. Máy chủ tĩnh cung cấp ứng dụng và các header cho WebAssembly. Dùng dữ liệu thử để kiểm tra chuyển phiên bản và phục hồi.

## Biên dịch và phần cứng

Tách tiến trình biên dịch cục bộ khỏi dữ liệu người dùng. Khóa toolchain, board và thư viện. Không cho truyền lệnh tùy ý. Worker không đặc quyền, không gắn socket quản trị, không có secret, tách filesystem tạm và chính sách mạng chặt. Giới hạn CPU, RAM, PID, thời gian, log và dung lượng đầu ra. Dọn tài nguyên sau cả lỗi và hủy. Chưa có môi trường cô lập phù hợp thì không bật chạy code công cộng.

Giao diện có bốn trạng thái riêng là xuất mã, build, mô phỏng và ghi thiết bị. Chỉ bật nút tương ứng khi đã kiểm tra khả năng thực tế trên máy. Web Serial yêu cầu thao tác chủ động của người dùng, kiểm tra trình duyệt, xác nhận bo và artifact. Ưu tiên kiểm tra bằng adapter giả lập ở lớp I/O trước. Không tự ghi lên phần cứng khi chạy test.
