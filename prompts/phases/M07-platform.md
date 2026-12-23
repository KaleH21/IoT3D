# M07 · Quản lý dự án cục bộ và chia sẻ bằng tệp

Đọc [quy ước](../../AGENTS.md), [prompt chính](../../PROMPT_IOTLAB_3D.md), [tài liệu liên quan](../../docs/platform.md) và [nhật ký](../../STATUS.md). Xem mã và bằng chứng thực tế trước khi sửa.

**Phạm vi chính** — apps/web, packages/model, packages/project-manager.

## Triển khai

Dùng IndexedDB sẵn có để tự lưu trên máy. Giữ ID bản gốc khi có xung đột, hỗ trợ nhân bản và khôi phục bằng JSON. Xác thực trước khi nhập, mở bản sao riêng và không tự chạy mã. Xuất BOM, sơ đồ và mã nguồn cục bộ. Không yêu cầu tài khoản, backend hay dịch vụ dữ liệu.

## Nghiệm thu

Thử hai tab cùng sửa, nhập lại trong hồ sơ mới, phục hồi bản cũ, từ chối tệp lỗi và chạy với mạng ngoài bị chặn. Đối chiếu mã, BOM, dây, số lượng linh kiện và cấu hình nhà kính. Bản sao không sửa bản gốc.

Ghi lệnh, kết quả thật, đường dẫn bằng chứng và giới hạn theo [mẫu báo cáo](../../templates/evidence.md). Chạy kiểm tra hồi quy, cập nhật trạng thái và tiếp tục theo phạm vi phiên làm việc.
