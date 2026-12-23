# Hợp đồng dữ liệu và chuyển phiên bản

## Bản v2 đang dùng

Trường tùy chọn `kind` lưu `circuit`, `car` hoặc `drone` và chọn môi trường mở đầu. Bản lưu cũ thiếu trường này vẫn mở ở bàn điện. Dự án trắng có danh sách linh kiện, dây và chân cắm rỗng, mã nguồn rỗng và chưa chỉ định bo. Bản lắp cơ khí và bàn tín hiệu chỉ được ghi sau khi có thay đổi.

Hai trường tùy chọn mới đều có version 1. `assembly` lưu hai danh sách ID vị trí car và drone. Mỗi ID xuất hiện tối đa một lần và phải đủ khớp, thiết bị phụ thuộc. `bench` lưu inputs, links và threshold. Mỗi liên kết chỉ tham chiếu đến đầu vào đã gắn hoặc chuỗi rỗng. Xem [bộ xác thực](../packages/model/lab.ts) và [hướng dẫn khôi phục](workshop.md). Không lưu trạng thái chạy hoặc bản tin.

Xem [bộ xác thực](../packages/model/lab.ts) và [chuyển ngôn ngữ](../packages/model/language.ts). Các cặp `program.language` và `entry` hợp lệ là `micropython` / `main.py`, `arduino` / `main.ino` và `c` / `main.c`. `source` chứa mã đang chọn. `savedSources` lưu mã của các ngôn ngữ khác theo khóa ngôn ngữ, mỗi nguồn tối đa 32.768 ký tự. Tệp v2 cũ dùng `alternateSource` vẫn đọc được và chuyển sang `savedSources` khi đổi ngôn ngữ. Mẫu chỉ dùng khi chưa có mã đã lưu. Mã rỗng được giữ nguyên. Cần phiên bản web có hỗ trợ Arduino để mở tệp chứa sketch hoặc `savedSources`. Trạng thái khay, bộ lọc và log không xuất cùng mạch.

Xem [kiểu TypeScript nền](../packages/model/project.ts), [ví dụ v1](../examples/blink/project.json) và [mã gộp tiếp điểm](../packages/circuit/connectivity.ts). Kiểu TypeScript không xác thực JSON lúc chạy. M00–M02 cần bổ sung parser với giới hạn kích thước và độ sâu.

| Thực thể | Khóa và quy tắc |
| --- | --- |
| Định nghĩa | type và version bất biến, pins[].id duy nhất, internalGroups chỉ tham chiếu chân hợp lệ |
| Bản đặt | ID duy nhất không chứa dấu chấm, tham chiếu type/version, vị trí mm hữu hạn và tham số riêng |
| Đầu nối | ghép ID bản đặt, dấu chấm và ID chân. Ví dụ u1.J2-9 khác GPIO số 9 |
| Dây | Hai đầu, màu, ID ổn định từ v2. Trường tùy chọn `bendsMm` là tối đa 8 bộ [X,Y,Z] hữu hạn theo mm trong hệ tọa độ bàn. X và Z từ −300 đến 300, Y từ 6 đến 80. Thiếu hoặc rỗng dùng đường tự động. Không đưa điểm uốn vào netlist. |
| Chân cắm | cặp chân linh kiện và lỗ bảng. Hình học chân suy ra từ liên kết, ưu tiên liên kết đã chấp nhận |
| Khớp | hai điểm gắn cơ khí, loại trục, chiều và giới hạn. Không tạo tiếp xúc điện ngầm |
| Mã | v1 có entry và tệp kèm. Bản dùng được cần đóng gói nội dung và gắn chương trình theo bo |
| Phiên chạy | sessionId, revision, seed, thời gian ảo, hàng đợi, trạng thái, lỗi và trace. Tách khỏi bản thiết kế |

## Hướng nâng v1

1. Đọc tệp dự án và mã nguồn kèm theo bằng bộ đọc giới hạn. Cấm đường dẫn tuyệt đối, đi ngược thư mục, tên lặp và tệp giải nén quá lớn. Khi thiếu main.py, báo thiếu mã thay vì tự thêm chương trình mặc định.
2. Sao lưu bản gốc. Kiểm tra version. Bản mới hơn ứng dụng cho phép tải lại dữ liệu gốc, không tự hạ cấp. Với v1, chuyển v2 bằng hàm thuần, tạo ID dây ổn định, góc mặc định và gắn mã vào bo được chọn. Nếu nhiều bo chưa rõ đích, yêu cầu chọn.
3. Xác thực lại, lập index tiếp điểm và kiểm tra các đầu dangling. Nếu thất bại giữ nguyên dự án cũ, chỉ báo lỗi. Nếu thành công lưu nguyên tử. Test v1 → v2 → xuất → nhập sao cho nội dung và mạng tương đương.
4. Undo/redo dùng command và inverse hoặc patch. Xóa linh kiện kèm dây và insertion phải khôi phục trọn vẹn. Autosave debounce, không ghi bản cũ đè bản mới khi đổi project. Theo dõi revision riêng với schemaVersion.

## Điện

Lõi hiện có gộp chân bằng cấu trúc tập hợp rời nhau. Nhãn rail chỉ là kiểm tra sơ bộ cho mẫu. Không tự gộp hai đường chỉ vì cùng nhãn. Sau thao tác tách có thể lập lại toàn bộ netlist rồi tối ưu sau khi đo. Quy tắc kiểm tra cần mã, mức, danh sách endpoint và gợi ý sửa. Không đánh đồng chân chưa nối với LOW.
