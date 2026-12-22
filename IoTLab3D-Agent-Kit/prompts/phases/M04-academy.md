# M04 · Kho linh kiện và học viện MVP

Đọc [quy ước](../../AGENTS.md), [prompt chính](../../PROMPT_IOTLAB_3D.md), [tài liệu liên quan](../../docs/academy.md) và [nhật ký](../../STATUS.md). Xem mã và bằng chứng thực tế trước khi sửa.

**Phạm vi chính** — packages/catalog, packages/learning-engine, content/vi, examples, tools.

## Triển khai

Hoàn chỉnh lô đầu theo planning/catalog.json. Dây là công cụ, mỗi linh kiện khác có mô hình, điểm cắm, hành vi, mô tả và test. Áp quy trình kiểm tra theo biến thể. Viết năm bài mẫu, mỗi bài có project ban đầu, đáp án tham khảo, đoạn code chạy và kiểm tra biến thể.

Thực hiện các API cần cho năm bài ngay tại mốc này, kể cả ADC, PWM, I²C và đo xung ở mức chức năng. Dùng mô hình hỗ trợ về nguồn, kéo lên và chuyển mức khi thiết kế yêu cầu. Chấm bằng dữ liệu quan sát sau chuỗi kích thích. Không gắn điểm với nội dung code hay tên dây.

## Nghiệm thu

Hoàn thành năm bài từ bàn trống và từ mẫu. Mỗi bài nhận đúng hai cách đấu tương đương, từ chối ít nhất một lỗi có giải thích. Kiểm tra tiến độ khi tải lại và khi nhân bản. Thử tiếng Việt không dấu trong tìm kiếm.

Ghi lệnh, kết quả thật, đường dẫn bằng chứng và giới hạn theo [mẫu báo cáo](../../templates/evidence.md). Chạy kiểm tra hồi quy, cập nhật trạng thái và tiếp tục theo phạm vi phiên làm việc.
