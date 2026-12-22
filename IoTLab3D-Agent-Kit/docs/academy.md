# Học viện tiếng Việt

Mỗi bài có mục tiêu một câu, kiến thức cần trước, danh sách linh kiện, dự đoán ban đầu, cách cắm từng bước, code chạy được, giải thích các dòng chính, thử làm sai, tự sửa, bài mở rộng và câu hỏi có lời giải. Giới thiệu thuật ngữ tiếng Việt trước và tiếng Anh trong ngoặc khi hữu ích. Khi cần ảnh kỹ thuật, lấy trực tiếp từ mô hình và pinout đã kiểm tra.

| Bài | Kích thích bắt buộc | Điều kiện hoàn thành | Lỗi để học |
| --- | --- | --- | --- |
| LED | Sửa một hoặc hai khoảng ngủ | Trace theo code và LED chỉ sáng khi có dòng thuận | Đổi cực và rút GND |
| Nút bấm | Nhấn, giữ, nhả, lặp lại | LED đi theo trạng thái nhấn. Giải thích pull-up và mức tích cực thấp | Đầu vào thả nổi |
| Đèn đường | Đổi ánh sáng hai phía ngưỡng | Phản hồi theo chiều phân áp đã giải thích và ngưỡng người học đặt | Đảo vị trí LDR |
| Trạm thời tiết | Đổi nhiệt độ và độ ẩm đủ lâu cho chu kỳ lấy mẫu | Đọc DHT22 và cập nhật dữ liệu thực trên OLED qua I²C | Sai địa chỉ hoặc mất dây dữ liệu |
| Cửa tự động | Đưa vật tới gần, giữ, lùi và mất echo | Góc servo thay đổi bởi PWM theo ngưỡng và cách xử lý mất tín hiệu | Timeout và thiếu đường hồi |

Thêm kiểm tra riêng cho RGB LED, biến trở, còi và tiếp điểm relay với tải ảo điện áp thấp. Không hướng dẫn đấu tải điện lưới. Xác minh đúng biến thể nguồn, driver, chuyển mức và kéo lên cần thiết. Mô hình chức năng không thay thế thiết kế phần cứng.

Bài chấm dùng cấu hình đầu vào và điều kiện trên trace, chấp nhận sơ đồ tương đương, dùng seed ổn định. Gợi ý theo ba cấp từ nguyên lý đến vùng chân rồi mới chỉ thao tác cụ thể. Khi chưa làm được, giữ nguyên dự án cho người học sửa. Dùng [mẫu bài](../templates/lesson.md) và [bài LED](../content/vi/lessons/blink.md).
