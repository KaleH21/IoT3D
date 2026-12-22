# M07 · Đồng bộ và cộng đồng

Đọc [quy ước](../../AGENTS.md), [prompt chính](../../PROMPT_IOTLAB_3D.md), [tài liệu liên quan](../../docs/platform.md) và [nhật ký](../../STATUS.md). Xem mã và bằng chứng thực tế trước khi sửa.

**Phạm vi chính** — apps/api, packages/project-manager, apps/web/src/features/community, infrastructure.

## Triển khai

Dựng NestJS, PostgreSQL, Prisma và lưu trữ đối tượng tùy nhu cầu. Thêm đăng nhập, lịch sử bất biến, quyền xem/sửa, lưu revision, giải quyết xung đột và khôi phục. Giữ trải nghiệm offline. Tài nguyên riêng tư mặc định. Không tự đồng bộ tài liệu cục bộ lên server.

Triển khai kho dự án cộng đồng nội bộ, preview an toàn, sao chép có nguồn, ẩn/thu hồi chia sẻ, báo cáo nội dung, xuất BOM, sơ đồ dẫn xuất từ mạng và mã nguồn. Dùng seed cục bộ, không đăng ra Internet.

## Nghiệm thu

Thử hai tài khoản và một khách, đọc/ghi sai quyền, link hết hiệu lực, xung đột hai tab, mất mạng, nhập lại và kho dữ liệu mới. Bản sao không sửa bản gốc. Kiểm tra BOM có đúng dây và số lượng linh kiện.

Ghi lệnh, kết quả thật, đường dẫn bằng chứng và giới hạn theo [mẫu báo cáo](../../templates/evidence.md). Chạy kiểm tra hồi quy, cập nhật trạng thái và tiếp tục theo phạm vi phiên làm việc.
