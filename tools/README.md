# tools

Công cụ nội bộ cho danh mục, asset và chất lượng.

Xem [chỉ dẫn gốc](../AGENTS.md) và prompt của mốc liên quan trước khi triển khai.

## Hồ sơ linh kiện

Từ gốc dự án, chạy với Node 24.

```powershell
node tools/component-generator/index.mjs tools/component-generator/b3f.example.json
node tools/asset-validator/index.mjs
node tools/quality/catalog-audit.mjs
```

[Phiếu JSON mẫu](component-generator/b3f.example.json) dùng các trường của [mẫu biên soạn](../templates/part.md). Điền type, version, bảng pins có tọa độ at theo mm, internalGroups, hướng nhìn và nguồn có số trang. Lệnh đầu tạo tệp trong `output/component-drafts`. Tên đã tồn tại sẽ báo EEXIST để bảo toàn tệp cũ. Bản nháp liệt kê trường thiếu và năm tình huống cần viết kết quả mong đợi. Không chép tự động vào kho. Kiểm tra thủ công revision, giấy phép, ảnh nhiều góc và nguồn trước khi duyệt.

Lệnh thứ hai kiểm tra part.json của từng thư mục và anchors.json nếu có. B3F-1000 v1 bắt buộc có bảng tọa độ đúng hướng. Với linh kiện khác, `anchors: false` cho biết chưa có bảng riêng. Lệnh thứ ba đối chiếu kho, BOM, giao diện và mục kế hoạch.

## Đo trên Chrome

Với B3F-1000, chạy các lệnh sau từ gốc dự án. Lệnh đầu in phiếu đã ghép tọa độ theo ID, không sửa dữ liệu gốc. Lệnh thứ hai giải nén GLB sau khi chạy `npm run check` và báo sai số XZ từng chân, đơn vị mm. Lệnh cuối cần Vite đang chạy, chụp nút và thử cả hai đầu vào ADC.

```powershell
node tools/pin-editor/index.mjs tools/component-generator/b3f.example.json packages/catalog/omron-b3f-1000/anchors.json
node apps/web/tools/check-button.mjs
node tools/quality/c02.mjs http://127.0.0.1:5197
node tools/quality/c00-roundtrip.mjs http://127.0.0.1:5197
```

Chạy `pnpm dev`, lấy URL do Vite in ra và truyền làm đối số cuối. Ví dụ với máy chủ ở cổng 5197.

```powershell
node tools/quality/underside.mjs http://127.0.0.1:5197
node tools/quality/room-export.mjs http://127.0.0.1:5197
```

Các kịch bản tạo phiên trình duyệt riêng, tạo lại ảnh và dữ liệu đo tương ứng trong `docs/evidence`. Kịch bản c00-roundtrip kiểm tra xuất và nhập lại Blink, nút ảo và nút B3F trong hồ sơ trình duyệt mới. Xem [bàn 3D](../docs/evidence/M01.md), [GPIO](../docs/evidence/M03.md), [kho linh kiện](../docs/evidence/M04.md) và [nhà kính](../docs/evidence/M08.md).
