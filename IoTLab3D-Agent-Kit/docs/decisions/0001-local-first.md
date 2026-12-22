# 0001 · Học và lưu trên máy trước

Bài LED, kéo thả và lưu cục bộ phải chạy khi không có backend. Lý do là người mới cần thực hành ngay, máy có thể chỉ dùng GPU tích hợp và dự án nên không cần tài khoản trả phí. Đóng gói tài nguyên cần thiết cùng ứng dụng. Nếu muốn dùng sau khi tắt mạng và tải lại trang, triển khai cache có phiên bản và kiểm thử offline riêng. Không tự khẳng định hỗ trợ offline khi mới có IndexedDB.

Dùng một định dạng dự án cho máy cá nhân và đồng bộ. Đổi lại cần xử lý migration, hạn mức lưu và xung đột. Chỉ gửi dự án lên dịch vụ khi người dùng chủ động chọn.
