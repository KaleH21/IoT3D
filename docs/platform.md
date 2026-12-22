# Dịch vụ và biên dịch

## Dữ liệu và quyền

Thiết kế User, Project, ProjectRevision, Membership, ShareGrant, Asset, LessonProgress, BuildJob và AuditEvent. Dùng UUID cho định danh, revision bất biến và checksum cho artifact. Project riêng tư mặc định. Kiểm tra quyền theo người dùng và project ở từng thao tác đọc, sửa, tải asset, build và sao chép. Không chấp nhận ownerId tùy ý từ client.

| Nghiệp vụ | Hợp đồng gợi ý | Trường hợp cần thử |
| --- | --- | --- |
| Dự án | GET /projects, POST /projects, GET /projects/:id | Phân trang và giới hạn theo quyền |
| Lưu | PUT /projects/:id với If-Match | Hai client cùng revision, cho phép lưu bản sao |
| Phiên bản | GET /projects/:id/revisions, POST /projects/:id/restore | Khôi phục tạo phiên bản mới |
| Chia sẻ | POST /projects/:id/shares, DELETE /shares/:id | Hết hạn, thu hồi và quyền khách |
| Sao chép | POST /projects/:id/forks | ID mới, nguồn ghi nhận, không sao chép secret |
| Build | POST /builds, GET /builds/:id, DELETE /builds/:id | Timeout, job hủy, artifact thuộc đúng người |

Dùng validation ở ranh giới, giới hạn tải và phân trang. Không thực thi MDX do người dùng gửi. Tài liệu cộng đồng chỉ dùng định dạng đã lọc. Không log token, mã riêng tư hoặc thông tin kết nối thiết bị. Không buộc đưa project cục bộ lên server. Thử migration và restore bằng dữ liệu giả.

## Biên dịch và phần cứng

Cô lập job khỏi API và cơ sở dữ liệu. Khóa toolchain, board và thư viện. Không cho truyền lệnh tùy ý. Worker không đặc quyền, không gắn socket quản trị, không có secret, tách filesystem tạm và chính sách mạng chặt. Giới hạn CPU, RAM, PID, thời gian, log và dung lượng đầu ra. Dọn tài nguyên sau cả lỗi và hủy. Chưa có môi trường cô lập phù hợp thì không bật chạy code công cộng.

Giao diện có bốn trạng thái riêng là xuất mã, build, mô phỏng và ghi thiết bị. Chỉ bật nút tương ứng khi backend báo capability thực. Web Serial yêu cầu thao tác chủ động của người dùng, kiểm tra trình duyệt, xác nhận bo và artifact. Ưu tiên kiểm tra bằng adapter giả lập ở lớp I/O trước. Không tự ghi lên phần cứng khi chạy test.
