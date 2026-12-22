# Môi trường thử sản phẩm

Giữ bản lắp và code khi đổi từ bàn 3D sang thế giới. Tạo body vật lý từ khung và chi tiết gắn, điểm quay theo trục local. Một chi tiết dùng cùng ID cho điện, mô hình và cơ khí. Tránh collider quá phức tạp. Dùng SI cho tính toán, lưu rõ hệ trục và quy ước dấu.

- **Xe tránh vật cản.** Lệnh GPIO và PWM đi qua driver để tác động hai bánh. Đo khoảng cách bằng truy vấn hình học từ pose cảm biến, loại thân xe khỏi kết quả. Trường hợp ngoài tầm có timeout. Buộc thử thay đổi vị trí tường và đảo hướng một motor.
- **Xe dò line.** Lấy mẫu phản xạ mặt đường tại đúng vị trí từng mắt đọc. Chuyển vạch làm đổi đầu vào. Thử mất vạch, cua và đổi chương trình. Không cấp sẵn tọa độ đường đi cho bộ điều khiển.
- **Drone ảo.** Tạo sân thử giới hạn, quadcopter có trọng lực, lực từng rotor và mô-men. Tạo phép đo IMU, ghi giả định về lực cản và độ trễ. Bài đầu dùng giữ độ cao. Tắt motor phải cho phản hồi vật lý. Đo sai số, thời gian ổn định và trường hợp mất cân bằng. Không tuyên bố sẵn sàng bay ngoài đời.
- **Mở rộng.** Nhà thông minh, nhà kính, bãi xe, băng chuyền và tay máy dùng lại môi trường cảm biến, khớp, tín hiệu và code. Tách bối cảnh khỏi thuật toán học viên.

Dùng bước vật lý cố định. Kiểm soát số bước bù mỗi frame, tránh tích lũy vô hạn, giảm tốc độ hiển thị nếu cần. Khi replay, phát lại input có dấu thời gian, seed và phiên bản. So sánh trong dung sai được ghi trước, không yêu cầu bit giống nhau trên mọi GPU.
