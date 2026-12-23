import {training} from '../../../packages/catalog/training.ts'
import {hardware} from '../../../packages/catalog/hardware.ts'
import {board,plate,tactileButton,virtualButton} from '../../../packages/model/lab.ts'
import {loads,sensors} from '../../../packages/model/bench.ts'

export const supportLabels = {
  view:'Chỉ xem',connect:'Có thể lắp hoặc đấu nối',simulate:'Có thể mô phỏng'
} as const
export type Support = keyof typeof supportLabels
export const normalizeName = (text:string)=>text.toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d')
export function matchesPart(search:string, text:string) {
  const name=normalizeName(text)
  return normalizeName(search).trim().split(/\s+/).every(word=>name.includes(word))
}
const hardwareStock:Record<string,{keywords:string,group:string}>={
  'usb-supply':{keywords:'micro usb nguồn 5V VBUS breakout',group:'Nguồn'},
  'level-shifter':{keywords:'logic level converter chuyển mức 3.3V 5V BSS138',group:'Nguồn'},
  'voltage-divider-module':{keywords:'voltage divider phân áp đo điện áp 25V',group:'Nguồn'},
  'breadboard-full':{keywords:'breadboard 830 lỗ test board thanh nguồn',group:'Đấu nối'},
  'switch-spdt':{keywords:'slide switch công tắc gạt SPDT',group:'Cảm biến'},
  'reed-switch':{keywords:'reed switch nam châm cửa từ',group:'Cảm biến'},
  fuse:{keywords:'fuse 5x20 bảo vệ quá dòng',group:'Thụ động'},
  'capacitor-ceramic':{keywords:'ceramic capacitor tụ điện 104 100nF',group:'Thụ động'},
  'capacitor-electrolytic':{keywords:'electrolytic capacitor tụ điện phân cực 330uF',group:'Thụ động'},
  inductor:{keywords:'inductor coil cuộn dây 1mH',group:'Thụ động'},
  'thermistor-ntc':{keywords:'thermistor cảm biến nhiệt 10k',group:'Cảm biến'},
  'photoresistor-module':{keywords:'LDR light sensor quang trở GL5528',group:'Cảm biến'},
  trimmer:{keywords:'trimpot trimmer biến trở tinh chỉnh',group:'Thụ động'},
  'diode-1n4148':{keywords:'diode tín hiệu DO-35',group:'Bán dẫn'},
  'diode-1n4007':{keywords:'diode chỉnh lưu DO-41',group:'Bán dẫn'},
  zener:{keywords:'zener diode ổn áp',group:'Bán dẫn'},
  'bridge-rectifier':{keywords:'bridge rectifier cầu chỉnh lưu',group:'Bán dẫn'},
  'npn-2n2222':{keywords:'2N2222 transistor BJT NPN',group:'Bán dẫn'},
  'pnp-2n3906':{keywords:'transistor BJT PNP',group:'Bán dẫn'},
  'nmos-logic':{keywords:'mosfet N channel logic level',group:'Bán dẫn'},
  pmos:{keywords:'mosfet P channel',group:'Bán dẫn'},
  pc817:{keywords:'optocoupler opto cách ly',group:'Bán dẫn'},
  'battery-aa':{keywords:'battery AA LR6 kiềm 1.5V',group:'Nguồn'},
  'battery-18650':{keywords:'battery li-ion lithium',group:'Nguồn'},
  'battery-lipo':{keywords:'battery lithium polymer JST',group:'Nguồn'},
  'ldo-3v3':{keywords:'LDO regulator AMS1117 3.3V',group:'Nguồn'},
  lm2596:{keywords:'buck step down converter giảm áp',group:'Nguồn'},
  'boost-converter':{keywords:'boost step up converter TPS61023',group:'Nguồn'},
  '74hc00':{keywords:'NAND cổng logic gate',group:'IC'},
  '74hc04':{keywords:'inverter đảo NOT gate',group:'IC'},
  '74hc08':{keywords:'AND cổng logic gate',group:'IC'},
  '74hc32':{keywords:'OR cổng logic gate',group:'IC'},
  '74hc86':{keywords:'XOR cổng logic gate',group:'IC'},
  '74hc595':{keywords:'shift register thanh ghi dịch',group:'IC'},
  '74hc165':{keywords:'shift register thanh ghi dịch đầu vào',group:'IC'},
  pcf8574:{keywords:'I2C expander mở rộng',group:'IC'},
  mcp23017:{keywords:'I2C expander mở rộng GPIO',group:'IC'},
  ads1115:{keywords:'ADC I2C analog',group:'IC'},
  ne555:{keywords:'timer 555 dao động',group:'IC'},
  lm358:{keywords:'op amp khuếch đại thuật toán',group:'IC'},
  lm393:{keywords:'comparator so sánh',group:'IC'}
}
export const circuitStock = [
  {id:board,title:'ESP32',keywords:'DevKitC V4 WROOM-32E vi điều khiển board bo',group:'Điều khiển',level:'simulate'},
  {id:'usb-power',title:'Nguồn USB ảo',keywords:'USB VBUS nguồn pin',group:'Nguồn',level:'simulate'},
  {id:plate,title:'Breadboard',keywords:'170 lỗ bảng cắm test board',group:'Đấu nối',level:'connect'},
  {id:'jumper',title:'Dây jumper',keywords:'dây nối dây điện jumper wire',group:'Đấu nối',level:'connect'},
  {id:'resistor',title:'Điện trở',keywords:'resistor 330 ohm Ω',group:'Thụ động',level:'simulate'},
  {id:'led-red',title:'LED đỏ',keywords:'diode phát quang light emitting diode',group:'Đầu ra',level:'simulate'},
  {id:tactileButton,title:'Omron B3F-1000',keywords:'nút nhấn bốn chân 4 chân tactile push button',group:'Cảm biến',level:'simulate'},
  ...training.map(({type:id,title,family})=>({id,title,keywords:family+' học viện',group:'Học viện',level:'simulate' as const})),
  // A draft without a library entry must not break search for published parts.
  ...hardware.filter(({family})=>Object.hasOwn(hardwareStock,family))
    .map(({type:id,title,family,product})=>({id,title,group:hardwareStock[family].group,
      keywords:hardwareStock[family].keywords+' '+product,level:'simulate' as const})),
  {id:virtualButton,title:'Nút nhấn ảo',keywords:'push button logic GPIO công tắc',group:'Cảm biến',level:'simulate'}
] as const
const signalKeywords:Record<string,string> = {
  button:'push button switch công tắc',dial:'potentiometer pot',light:'photoresistor ánh sáng',weather:'nhiệt độ độ ẩm',
  distance:'ultrasonic siêu âm khoảng cách',rgb:'RGB LED',buzzer:'còi piezo',servo:'động cơ servo',screen:'display màn hình',
  relay:'rơ le',fan:'quạt'
}
export const signalStock = [...Object.entries(sensors).map(([id,title])=>({id,title,group:'Cảm biến'})),
  ...Object.entries(loads).map(([id,title])=>({id,title,group:'Đầu ra'}))]
  .map(part=>({...part,keywords:signalKeywords[part.id],level:'simulate' as const}))

// The signal bench keeps its own saved identifiers. Search their aliases
// here, with one add action per physical part in the main library.
const signalParts:Record<string,string>={
  button:virtualButton,dial:'lab-potentiometer',light:'lab-ldr',weather:'lab-dht22',
  distance:'lab-hc-sr04',rgb:'lab-led-rgb',buzzer:'lab-buzzer-passive',servo:'lab-sg90',
  screen:'lab-ssd1306-i2c',relay:'lab-relay-module'
}
export const libraryStock=[
  ...circuitStock.map(part=>{
    const alias=signalStock.find(item=>signalParts[item.id]===part.id)
    return {...part,keywords:alias?[part.keywords,alias.id,alias.title,alias.keywords].join(' '):part.keywords}
  }),
  ...signalStock.filter(item=>!Object.hasOwn(signalParts,item.id))
]
