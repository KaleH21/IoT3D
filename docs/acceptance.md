# Tiêu chí nghiệm thu

Dùng từng prompt mốc trong [STATUS](../STATUS.md) làm danh sách bắt buộc. Bảng dưới kiểm tra xuyên suốt sản phẩm. Chưa thể kiểm tra thì ghi chưa xác minh. Mức hỗ trợ công bố phải dựa trên bằng chứng nhỏ nhất có thể lặp lại.

| Mã | Bài thử | Kết quả cần thấy |
| --- | --- | --- |
| A01 | Từ checkout sạch, dùng cấu hình được ghi trong README | Cài đặt đúng lockfile, build, chạy app và mở bài mẫu không cần khóa |
| A02 | Cắm bo, xoay camera, chọn J2-9 từ bảng và trực tiếp | Cả hai thao tác chọn IO25 và cùng một đầu dây |
| A03 | Đặt dây sai, sửa, rút, undo, redo, đổi lỗ cùng nhóm | Kết quả chỉ thay đổi khi mạng thay đổi |
| A04 | Thực thi [ca blink](../tests/fixtures/acceptance.json) | Cạnh tín hiệu do code thật phát sinh. Không đạt nếu renderer tự tạo timer |
| A05 | Tắt nguồn, đảo LED, chập nguồn, dùng GPIO chỉ nhập làm output | Không sáng sai. Lỗi chỉ đúng chân và cách xử lý |
| A06 | Chạy code lỗi, loop vô hạn, spam Serial và reset | Giao diện vẫn thao tác được, dừng được và không có log lẫn phiên |
| A07 | Export, reload, import ở profile sạch và nhập tệp lỗi | Giữ code, thiết kế và kết nối. Lỗi không làm mất bản đang mở |
| A08 | Đi qua 5 bài học, thay đổi dòng code và thứ tự lắp | Chấm theo hành vi và tín hiệu, lưu tiến độ độc lập với bản sao |
| A09 | Hai bo, hai dự án, cùng topic, mất mạng | Định tuyến đúng dự án và có chẩn đoán khi mất kết nối |
| A10 | Dời vật cản, đổi hướng motor và tăng tải drone | Đường đi, đo lường và điều khiển phản hồi theo vật lý |
| A11 | Hai người dùng, thu hồi link, xung đột revision và bản sao | Không ghi đè hoặc truy cập dữ liệu trái quyền |
| A12 | Xuất code, build, mô phỏng, thiết bị | Có bằng chứng riêng cho từng khả năng. Không gộp trạng thái |
| A13 | Kiểm tra bàn phím, cảm ứng, không WebGL, mạng yếu | Có đường phục hồi, thông báo tiếng Việt rõ ràng, không mất dự án |
| A14 | Tạo lại DB mẫu, sao lưu, khôi phục và rollback | Mở được bản cũ, quyền và revision giữ nguyên |

## Cách đo

Cảnh nhỏ dùng ví dụ blink. Cảnh tải gồm 1 bo, 2 bảng, 20 LED, 20 điện trở và 40 dây để thử rendering, không dùng làm thiết kế điện tham chiếu. Ở 1366×768, ghi máy, trình duyệt, DPR, chất lượng, phiên bản và số draw call. Làm nóng 5 giây, xoay 30 giây, lặp 3 lần. Mục tiêu p95 thời gian khung hình dưới 33,4 ms khi thao tác, không vẽ liên tục khi tĩnh. Đo riêng khi code đang chạy. Thử mở/đóng dự án 20 lần và kiểm tra tài nguyên sau khi ổn định. Phân biệt hệ thống test phần mềm với máy Iris Xe thực.

## Mức bằng chứng

Kit ban đầu chỉ chạy phân tích kết nối, kiểm tra dữ liệu và cấu trúc. Các ca integration chưa được thực thi ở giai đoạn kit. M00 bổ sung lint, typecheck, build và khởi tạo E2E. M01 trở đi lưu ảnh ở các kích thước chính. M03 ghi trace từ runtime. M04 trở đi lưu kết quả chấm đúng/sai. M07–M09 kèm kiểm thử lưu trên máy, nhập JSON trong hồ sơ mới và biên bản phục hồi.
