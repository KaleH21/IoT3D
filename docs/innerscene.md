# Xem GLB và nhập file Innerscene

Chạy `pnpm --filter @iotlab/web dev` rồi mở [IoTLab](http://localhost:5180/review.html) hoặc [Innerscene](http://localhost:5180/review.html#innerscene). Mục IoTLab dùng GLB mức 0 của kho hiện có.

[Danh mục](../apps/web/innerscene.json) ghi 49 mục GLB chọn từ trang đầu của các nhóm [bo mạch](https://www.innerscene.com/tools/library/3d-parts/tag/electronics-boards), [đầu nối](https://www.innerscene.com/tools/library/3d-parts/tag/connectors), [điện trở](https://www.innerscene.com/tools/library/3d-parts/tag/resistors), [tụ](https://www.innerscene.com/tools/library/3d-parts/tag/capacitors) và [IC](https://www.innerscene.com/tools/library/3d-parts/tag/ic-packages). Innerscene công bố CC0 và chặn tải hàng loạt. GLB cảnh báo vẫn có thể mở trong WebGL. Vì vậy cần đối chiếu kích thước và SHA-256 từ danh mục.

Chọn một mục và bấm **Nguồn ↗**. Có thể xem tạm file gốc bằng ô chọn file. Để lưu lâu dài, đặt các file gốc trong một thư mục rồi chạy từ gốc dự án với Node 24, ví dụ:

```powershell
node apps/web/tools/import-innerscene.mjs D:\GLB
```

Tệp khớp được sao chép vào `apps/web/src/innerscene/<category>/<id>.glb`. Giữ nguyên file nguồn, bỏ qua file đích đã có. Tải lại trang sau khi nhập, hoặc build lại nếu dùng preview. Các thư mục gồm boards, connectors, displays, sensors, pcb, prototyping, resistors, capacitors, ic-packages, crystals, radio, power và tools. Git bỏ qua GLB cục bộ.

Trang này chỉ để đánh giá ngoại hình. Cần xác minh phiên bản, kích thước, chân, LOD và hành vi điện trước khi đưa vào bàn thực hành.
