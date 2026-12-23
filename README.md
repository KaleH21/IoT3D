# IoTLab 3D · Phòng thực hành ESP32 trên trình duyệt

Mở **Dự án → Tạo dự án** rồi chọn **Mạch điện**, **Xe hai bánh** hoặc **Drone** để bắt đầu với bàn trống. Chọn bài trong **Dự án mẫu** nếu muốn tạo bản sao có mạch hoặc mã sẵn. Xem [cách tự lắp](docs/workshop.md).

**Có thể lắp mạch và chạy MicroPython, sketch Arduino cơ bản hoặc C ngay trên trình duyệt.** Xem [hướng dẫn lắp](content/vi/lessons/blink.md), [bài nút bốn chân Omron](content/vi/lessons/b3f.md), [Arduino, C và Monitor](docs/c-monitor.md), [ảnh giao diện](docs/evidence/assembly.png) và [kế hoạch phát triển](plan/README.md).

## Học viện · M04

Trên trang Dự án, chọn [một trong năm bài](content/vi/lessons/academy.md), rồi chọn **Mở mẫu** hoặc **Tự lắp**. Chọn MicroPython hoặc C. Bấm **Chạy mô phỏng** để thử thủ công. Dừng, mở **Hướng dẫn → Chấm bài** để chạy chuỗi kiểm tra riêng. Điểm và lần thử được lưu tại trình duyệt, độc lập với bản nhân đôi. Các mô-đun có nhãn ảo dùng [giao diện chức năng của IoTLab](docs/catalog.md), chưa đối chiếu chân và điện áp thiết bị vật lý.

## Chạy trên máy

Dùng Node.js 24 và pnpm 10.15.0. Mở terminal trong thư mục chứa tệp này.

Các mô hình GLB được tạo cục bộ và Git bỏ qua. Cần Chrome hoặc Chromium của Playwright để vẽ nhãn và kiểm tra WebGL 2. Nếu máy chưa có Chrome, chạy `pnpm exec playwright install chromium` sau khi cài dependency. Các lệnh `pnpm dev`, `pnpm build` và `npm run check` tự dựng lại khi thiếu GLB hoặc mã dựng mới hơn. Để tạo lại toàn bộ tệp, chạy `node apps/web/tools/bake-models.mjs`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Mở [http://localhost:5180](http://localhost:5180). Nếu cổng này đang bận, Vite sẽ báo lỗi. Chỉ cần ứng dụng web. Dự án tự lưu trong IndexedDB của trình duyệt. Không cần tài khoản, API, máy chủ cơ sở dữ liệu hay broker MQTT. Trước khi đổi máy, đổi cổng hoặc xóa dữ liệu trang, hãy xuất JSON và [kiểm tra bản sao](docs/platform.md).

Để thử nhanh, chọn **Dự án mẫu → Đèn LED nhấp nháy → Chạy mô phỏng**. Quan sát LED và Serial. Thay hai số 500 bằng 100 rồi chạy lại. Rút dây GND bằng dấu × và thử lại. Dùng **Hoàn tác** để nối lại.

Mở **Đèn LED nhấp nháy → Nhà kính IoT → Cấp nguồn** để thử hai ESP32 cục bộ. Bo A gửi nhiệt độ và độ ẩm. Bo B mặc định đọc nhiệt độ. Xem [cách đổi chủ đề](docs/evidence/M05.md). Dùng `pnpm catalog:check` để kiểm kê 146 ID theo lô.

Để thử **Hai LED độc lập** với môi trường thực thi riêng, chạy `pnpm build` rồi `pnpm isolated` và mở [http://localhost:5190](http://localhost:5190). Chọn mẫu, chạy và xem GPIO25 cùng GPIO26 trong **Đồ thị**. Có sẵn mã MicroPython, C và Arduino. Chế độ này có kho dự án riêng theo địa chỉ. Chỉ chạy mã tin cậy. Xem [cách hoạt động và giới hạn](docs/web-lab.md) và [nhập Serial](docs/c-monitor.md).

- Mở **Dự án** để tạo hoặc chọn bản lưu. Trong xưởng, bấm tên dự án để đổi tên, nhân bản, xuất hoặc nhập. Các dự án được lưu trong IndexedDB riêng theo địa chỉ web, cổng và hồ sơ trình duyệt. Xuất JSON để sao lưu hoặc chuyển máy.
- Thử **Nút nhấn điều khiển LED** trong **Dự án mẫu**. Chạy rồi bấm **Nhấn nút** hoặc **Nhả nút** trên bàn. Dây OUT nối vào GPIO34. Dây GND làm mốc logic cho nút nhấn ảo.
- Kéo hình từ thư viện vào bàn trắng hoặc nhấn **+**. Mỗi dự án có tối đa một ESP32. Khi bo đã có trên bàn, kéo thẻ ESP32 để đặt lại vị trí. Kéo thân linh kiện để di chuyển. Các chân, dây và linh kiện đã cắm đi theo breadboard.
- Ở góc **Từ trên**, thả LED vào giữa hai lỗ trống cùng cột cách nhau một hàng, ví dụ D7 và D8. Điện trở dùng khoảng cách bốn hàng, ví dụ B3 và B7. Để nối thủ công, đặt linh kiện ngoài bảng rồi chọn chân và lỗ trong **Kết nối**. Có thể kéo trực tiếp từ chân tới chân.
- Thêm điện trở để nhập số Ω. Bấm thân điện trở và chọn **Đổi Ω** để sửa. Giá trị có tối đa ba chữ số có nghĩa dùng 4–5 vạch. Các số còn lại được giữ nguyên và hiển thị thân trơn.
- Trong chế độ lắp mạch, bấm **thân linh kiện** hoặc **sợi dây** rồi nhấn **Delete**. [Dây được chọn](docs/evidence/wire-selection.png) có viền xanh, tên hai đầu và nút **Xóa** ngay trên bàn. Xóa linh kiện sẽ rút các kết nối của nó. Nhấn Esc hoặc bấm nền trống để bỏ chọn, Ctrl+Z để hoàn tác. Khi nhập code, Delete chỉ sửa văn bản.
- Bật **Tra cứu** để xem chức năng chân. Bấm vào mô-đun, cầu USB–UART, cổng USB, EN hoặc BOOT để xem mô tả. Bấm Esc để nối dây trở lại. Xem [kế hoạch tra cứu ESP32](plan/05-esp32-inspector.md).
- Viết code bên phải, chọn **Arduino · GPIO cơ bản** để mở sketch `main.ino` có sẵn. Dùng **Hướng dẫn** để lấy code mẫu. Mỗi ngôn ngữ lưu bản mã riêng. Sau khi sửa mạch hoặc code, bấm chạy lại. Monitor dưới bàn hỗ trợ lọc và tải CSV. Dùng ba nút bố cục để thu gọn hai bên và Monitor. Kéo thanh chia ngang để đổi chiều cao Monitor.
- Chỉ chạy mã đáng tin cậy. Chế độ Arduino mô phỏng GPIO số, thời gian chờ và Serial cơ bản. Thư viện Arduino, build firmware ESP32 và nạp bo thật vẫn thuộc phạm vi phát triển tiếp theo.

## Kiểm tra và build

Chạy riêng `pnpm models:check` để kiểm tra GLB và WebGL 2. Lệnh `pnpm build` tự chạy bước này trước khi đóng gói. Trình duyệt và máy chủ kiểm tra trên máy tự đóng sau khi chạy. Xem [quy tắc thêm linh kiện](AGENTS.md) và [kết quả kiểm tra](docs/evidence/M04.md).

```sh
npm run check
pnpm lint
pnpm typecheck
pnpm build
pnpm e2e
pnpm --filter @iotlab/web preview
```

Nếu đã có Chrome, trong PowerShell có thể chạy `$env:IOTLAB_BROWSER='chrome'` trước `pnpm e2e` và bỏ bước cài Chromium. Preview dùng cổng 4173. Xem [cấu hình máy chủ và giới hạn](docs/web-lab.md) trước khi triển khai.

## Hướng dẫn tiếp tục phát triển

**Mở cả thư mục này trong Codex, Claude Code, Cursor hoặc IDE bạn dùng.** Thư mục gốc chứa [prompt chính](PROMPT_IOTLAB_3D.md), [quy ước](AGENTS.md) và [tiến độ](STATUS.md). Dán yêu cầu ngắn sau vào Agent khi muốn triển khai trọn dự án.

> Đọc AGENTS.md, PROMPT_IOTLAB_3D.md và STATUS.md tại thư mục gốc. Kiểm tra repo, chạy npm run check rồi thực thi prompt chính từ mốc chưa đạt đầu tiên. Hãy viết code, tự chạy và sửa lỗi, ghi bằng chứng, tiếp tục qua các mốc khả thi. Trao đổi bằng tiếng Việt.

Để làm theo từng phiên, chọn [một mốc](STATUS.md) và nêu rõ mã mốc. Khi mở phiên mới dùng [prompt tiếp tục](prompts/RESUME.md). Có [prompt rà soát](prompts/REVIEW.md) và [prompt thêm linh kiện](prompts/ADD_PART.md).

## Kiểm tra nền độc lập

Dùng Node.js 24. Trong terminal tại thư mục gốc, chạy lần lượt các lệnh sau. Không cần tải thư viện cho ba lệnh này.

```sh
npm run check
npm test
npm run status
```

Lệnh đầu đã bao gồm các kiểm thử Node. Lệnh thứ hai chỉ chạy test Node. Lệnh cuối cho biết mốc còn mở.

## Bản đồ tài liệu

- [Kiến trúc](docs/architecture.md) và [phần nền đã có](docs/baseline.md).
- [Cấu trúc mã](docs/repository.md), [hợp đồng dữ liệu](docs/data-contracts.md) và [thiết kế 3D](docs/design.md).
- [Mô phỏng và code](docs/runtime.md), [robotics](docs/world.md), [lưu cục bộ và firmware](docs/platform.md).
- [Kho linh kiện](docs/catalog.md), [danh sách dự kiến](planning/catalog.json), [học viện](docs/academy.md) và [bài mẫu](content/vi/lessons/blink.md).
- [Tiêu chí nghiệm thu](docs/acceptance.md), [lịch mốc](STATUS.md), [quyết định](docs/decisions/0001-local-first.md).

Các thư mục có mỗi README hoặc .gitkeep vẫn là kế hoạch. Không sử dụng kết quả kiểm tra đấu nối để xác nhận an toàn của phần cứng ngoài đời.
