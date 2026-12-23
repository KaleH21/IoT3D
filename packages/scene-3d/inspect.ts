import {moduleFor} from '../catalog/training.ts'
import {hardwareFor} from '../catalog/hardware.ts'
import {board,isPlate,spec,tactileButton,virtualButton,type Part,type Lab} from '../model/lab.ts'
import esp from '../catalog/esp32-devkitc-v4-wroom32e/part.json' with {type:'json'}
import type {Point} from './layout.ts'

export type Detail={title:string,text:string,terminal?:string,gpio?:number,source?:string,reference?:string}
export function pinAliases(parts:Part[]){
  const names=new Map<string,string>()
  for(const part of parts)for(const pin of spec(part).pins){
    const label=[pin.label,pin.gpio==null?'':'GPIO'+pin.gpio].filter(Boolean).join(' ')
    if(label&&label!==pin.id)names.set(part.id+'.'+pin.id,label)
  }
  return names
}

export function connectionsAt(design:Lab,terminal:string){
  const links=[...design.insertions,...design.wires.map(w=>[w.from,w.to])]
  return links.flatMap(([a,b])=>a===terminal?[b]:b===terminal?[a]:[])
}
export function pinInfo(part:Part,id:string):Detail {
  const pin=spec(part).pins.find(x=>x.id===id)!
  const mod=moduleFor(part.type)
  if(mod)return {title:mod.title+' · '+id,text:pin.label+'. '+mod.concept}
  if(isPlate(part.type)){
    const holes=spec(part).internalGroups.find(group=>group.includes(id))!
    return {title:'Lỗ '+id,text:'Các lỗ thông nhau: '+(holes.length>5?holes[0]+' đến '+holes.at(-1):holes.join(', '))+'.'}
  }
  const real=hardwareFor(part.type)
  if(real)return {title:part.id+'.'+id,text:pin.label+'. '+real.product+'.'}
  if(part.type===tactileButton)return {title:part.id+'.'+id,text:'Thông với chân '+({1:2,2:1,3:4,4:3}[Number(id) as 1|2|3|4])+'. Khi nhấn, cả bốn chân thông nhau.'}
  if(part.type===virtualButton)return {title:part.id+'.'+id,text:id==='OUT'?'Mức số do nút nhấn ảo điều khiển.':'Mốc logic. Nối về GND ESP32.'}
  if(part.type!==board)return {title:part.id+'.'+id,text:part.type==='resistor'?'Chân điện trở không phân cực.':
    id==='A'?'Anode · nối qua điện trở tới GPIO.':'Cathode · nối về GND trong bài LED.'}
  const roles:Record<string,string>={
    io:'Chân vào/ra số.', 'input-only':'Chỉ nhận tín hiệu, không có kéo lên hoặc kéo xuống nội.',
    'flash-reserved':'Dành cho bộ nhớ flash. Không dùng làm GPIO trong lab.',
    power:'Đường nguồn của bo.',ground:'Mốc 0 V chung của mạch.',enable:'Chân cho phép hoạt động và đặt lại chip.'
  }
  return {title:pin.id+' · '+pin.label,text:(pin.gpio!=null?'GPIO'+pin.gpio+' · ':'')+(roles[pin.role!]??'Xem sơ đồ J2 và J3 của Espressif.'),
    terminal:part.id+'.'+pin.id,gpio:pin.gpio??undefined,source:esp.source+'#'+pin.id.split('-')[0].toLowerCase()}
}

// Regions match the parametric educational model, not a measured hardware footprint.
export function boardInfo([x,,z]:Point):Detail|undefined {
  if(Math.abs(x)<8&&z>=-20.35&&z<=-.65)return {title:'ESP32-WROOM-32E',text:'Mô-đun chứa chip ESP32, thực thi chương trình và điều khiển các chân GPIO.'}
  if(Math.abs(x)<3&&Math.abs(z-12)<2.5)return {title:'Cầu USB–UART',reference:'U1 · CP2102N-A02-GQFN28',text:'Chuyển dữ liệu giữa USB của máy tính và cổng nối tiếp của ESP32.'}
  if(Math.abs(x)<=4&&z>=20.5)return {title:'Micro-USB',reference:'J1 · USB_CON8',text:'Cổng cấp nguồn và trao đổi dữ liệu với máy tính.'}
  if(Math.abs(Math.abs(x)-7)<=2&&Math.abs(z-22)<=2)return x<0?
    {title:'EN',text:'Nút đặt lại ESP32.'}:{title:'BOOT',text:'Nút chọn chế độ nạp khi đặt lại bo.'}
}
