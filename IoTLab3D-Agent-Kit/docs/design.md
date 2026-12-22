# Thiết kế giao diện và bàn 3D

## Hệ thống thị giác đề xuất

| Vai trò | Giá trị khởi đầu |
| --- | --- |
| Nền / panel | #F3F6F7 / #FFFFFF |
| Chữ / chữ phụ | #152A32 / #48616B |
| Chính / đang chọn | #006B61 / #D6F4EF |
| Lỗi / cảnh báo | #B42318 / #854D0E |
| Khoảng cách | 4, 8, 12, 16, 24, 32 px |
| Chữ | Be Vietnam Pro hoặc system-ui có dấu Việt, 14–16 px, mã nguồn monospace |

Chữ, icon và trạng thái đủ tương phản. Không trang trí bằng gradient lớn hoặc thẻ lồng nhiều tầng. Giữ phong cách dụng cụ học kỹ thuật. Trạng thái lỗi có cả màu, mô tả và liên kết tới vật thể. Ưu tiên mô hình chiếm màn hình ngay khi mở lab.

| Khung nhìn | Bố cục cần thử |
| --- | --- |
| 1920×1080 | Thanh 52 px, trái 280 px, phải 340 px, giữa co giãn, khay code cao 280 px |
| 1366×768 | Thanh 48 px, trái 232 px, phải 288 px, khay 190 px có thể gập. Tự gập panel phụ khi cần |
| 1024×768 | Một panel mỗi lần, tab chuyển Code và Bàn, nút chạy luôn truy cập được |
| 390×844 | Canvas co đúng chiều, bottom sheet, chọn linh kiện rồi chạm để đặt. Cho ẩn nhãn khi dày |

## Tương tác

- Trái chọn, kéo vật thể bằng tay nắm, kéo nền để orbit, Shift+kéo để pan, lăn để zoom về con trỏ, F tập trung, R xoay theo bước, Delete xóa có thể hoàn tác. Tránh chặn phím trong editor và ô nhập.
- Trạng thái công cụ là idle, placing, dragging, wiring, inspecting. Esc, pointercancel hoặc mất focus phải giải phóng pointer capture và camera. Không ghi một lần kéo thành hàng trăm lệnh undo.
- Vẽ đầu dây đang chờ bằng nét đứt. Vùng chọn có ưu tiên theo độ gần tới con trỏ, độ sâu và mặt đang thấy. Khi nhiều chân quá gần, hiện bảng tên cho người dùng chọn. Rút pin và cắm lại bằng bàn phím.
- Bề mặt bảng cắm có tên hàng/cột, rãnh giữa rõ. Dây có đầu bọc, đường cong hợp lý và bán kính nhất quán. Kiểm tra clipping của LED, chân xuyên PCB và dây bám sai khi xoay.
- Tạo ảnh chuẩn cùng seed, camera và kích thước viewport cho mạch mẫu, cảnh dây dày và chế độ thiếu WebGL. Kiểm tra vị trí hit-test bằng thao tác người dùng và ID trả về, không chỉ so ảnh.
