# LED theo tín hiệu ảo

Chọn tên dự án → **LED theo tín hiệu ảo**. Ứng dụng sao chép [thiết kế LED](../blink/project.json), gắn [main.py](main.py) vào bo và thêm nguồn mức logic thử nghiệm trên GPIO34. Nhấn **Chạy mô phỏng** rồi đổi mức trong **Kết nối**.

GPIO34 là chân chỉ nhập trên biến thể này. Mỗi 100 ms ảo, chương trình đọc mức, ghi GPIO25 khi có thay đổi và in mức mới. Đặt mức 1 thì LED sáng, đặt lại 0 thì tắt. Rút GND, chạy lại và đặt mức 1. Serial vẫn báo IN bằng 1 nhưng LED tắt. Mức đầu mỗi lần chạy là 0. Nguồn thử này chưa mô phỏng tiếp điểm, điện trở kéo hay rung phím của nút nhấn.
