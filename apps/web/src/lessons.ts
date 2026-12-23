import blinkC from '../../../examples/blink/main.c?raw'
import buttonC from '../../../examples/button-pullup/main.c?raw'
import climateC from '../../../examples/climate/main.c?raw'
import streetC from '../../../examples/street/main.c?raw'
import gateC from '../../../examples/gate/main.c?raw'
import blink from '../../../examples/blink/main.py?raw'
import button from '../../../examples/button-pullup/main.py?raw'
import street from '../../../examples/street/main.py?raw'
import climate from '../../../examples/climate/main.py?raw'
import gate from '../../../examples/gate/main.py?raw'
import {lessonProject} from '../../../packages/learning-engine/projects'
import type {LessonId} from '../../../packages/model/lab'
export const lessons={
  blink:{title:'Nhịp sáng LED',source:blink,c:blinkC,goal:'Tạo hai chu kỳ sáng và tắt đều nhau.',
    predict:'Nếu đổi riêng lần chờ đầu tiên, đèn sáng lâu hơn hay tắt lâu hơn?',
    hints:['Dòng điện phải đi từ GPIO qua điện trở và LED về GND.','LED có cực A và K. Cực K ở hàng 8.','Dùng điện trở 330 Ω. Gọi on rồi off trong vòng lặp, sau mỗi lệnh chờ 100 hoặc 500 ms.'],
    tryIt:'Đảo cực LED rồi hoàn tác. Thử nhịp 100/500 ms.',
    answer:'Lần chờ sau on quyết định thời gian sáng. Lần chờ sau off quyết định thời gian tắt.',
    url:'https://docs.micropython.org/en/latest/library/machine.Pin.html'},
  button:{title:'Nút bấm và LED',source:button,c:buttonC,goal:'Giữ nút B3F-1000 để bật LED, nhả để tắt.',
    predict:'Vì sao GPIO33 đọc được 1 khi nút đang hở?',
    hints:['Cả nút và đèn đều cần đường về GND.','Chân 1 và 3 ở hai hàng khác nhau. Dùng điện trở kéo lên 10 kΩ.','Nối GPIO33 vào hàng 12. Bật LED khi key.value() bằng 0.'],
    tryIt:'Rút GND của nút, chạy lại rồi nối về một chân GND khác.',
    answer:'Điện trở 10 kΩ kéo đầu vào lên 3V3 khi nhả. Khi nhấn, đường nối GND thắng điện trở kéo lên nên mức tích cực là 0.',
    url:'https://docs.micropython.org/en/latest/library/machine.Pin.html'},
  street:{title:'Đèn đường tự động',source:street,c:streetC,goal:'Bật đèn khi trời tối, tắt khi trời sáng.',
    predict:'Nếu đảo V và G của bộ chia áp ảo thì số đo thay đổi ra sao?',
    hints:['LDR phía nguồn làm điện áp ra tăng khi ánh sáng tăng.','Đọc OUT bằng ADC trên GPIO34. Kiểm tra GND và cực LED.','So sánh light.read() với 2000. Bật GPIO25 khi kết quả nhỏ hơn ngưỡng.'],
    tryIt:'Thử ngưỡng 1500 rồi 2500. Đảo V và G, quan sát số ADC và sửa lại.',
    answer:'ADC ảo đổi từ 0–4095 sang 4095–0. Đây là quan hệ tuyến tính minh họa, không quy đổi ra lux.',
    url:'https://learn.adafruit.com/photocells/using-a-photocell/'},
  climate:{title:'Trạm thời tiết',source:climate,c:climateC,goal:'Đọc DHT22 và hiển thị nhiệt độ, độ ẩm trên OLED.',
    predict:'Điều gì xảy ra khi dùng đúng dây nhưng sai địa chỉ?',
    hints:['Cảm biến và màn hình cần chung nguồn ảo.','DATA vào GPIO27. SDA vào GPIO21, SCL vào GPIO22.','Dùng bus.display(0x3C, temp, rh) sau mỗi lần đọc. Chờ 2000 ms trước lần tiếp theo.'],
    tryIt:'Thử 0x3D rồi sửa lại. Thay riêng độ ẩm và chờ hai giây.',
    answer:'Địa chỉ chọn thiết bị trên bus. Màn hình ảo chỉ nhận 0x3C, vì vậy 0x3D không được phản hồi.',
    url:'https://learn.adafruit.com/dht'},
  gate:{title:'Cửa tự động',source:gate,c:gateC,goal:'Mở cửa khi vật ở gần, đóng khi vật đi xa hoặc mất echo.',
    predict:'Vì sao không thể chỉ kiểm tra echo nhỏ hơn ngưỡng?',
    hints:['Đo độ rộng xung phản hồi rồi điều khiển servo bằng độ rộng xung PWM.','TRIG nối GPIO26, ECHO nối GPIO34, PWM nối GPIO25.','Mở 180° bằng 2000 µs khi 0 < echo < 30 × 58. Trường hợp khác dùng 1000 µs để về 0°.'],
    tryIt:'Đặt khoảng cách về 0 để thử mất echo. Thay ngưỡng 30 cm bằng 40 cm.',
    answer:'Mất echo trả về −1. Điều kiện chỉ có giới hạn trên sẽ nhầm −1 với vật ở gần.',
    url:'https://cdn.sparkfun.com/datasheets/Sensors/Proximity/HCSR04.pdf'}
}
export function makeLesson(id:LessonId,empty=false){
  const item=lessons[id]
  const p=lessonProject(id,item.title,item.source.replaceAll('\r\n','\n'),empty)
  p.program.savedSources={c:item.c.replaceAll('\r\n','\n')}
  return p
}
