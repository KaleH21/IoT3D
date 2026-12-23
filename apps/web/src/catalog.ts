import {training} from '../../../packages/catalog/training.ts'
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
export const circuitStock = [
  {id:board,title:'ESP32',keywords:'DevKitC V4 WROOM-32E vi điều khiển board bo',group:'Điều khiển',level:'simulate'},
  {id:'usb-power',title:'Nguồn USB ảo',keywords:'USB VBUS nguồn pin',group:'Nguồn',level:'simulate'},
  {id:plate,title:'Breadboard',keywords:'170 lỗ bảng cắm test board',group:'Đấu nối',level:'connect'},
  {id:'jumper',title:'Dây jumper',keywords:'dây nối dây điện jumper wire',group:'Đấu nối',level:'connect'},
  {id:'resistor',title:'Điện trở',keywords:'resistor 330 ohm Ω',group:'Thụ động',level:'simulate'},
  {id:'led-red',title:'LED đỏ',keywords:'diode phát quang light emitting diode',group:'Đầu ra',level:'simulate'},
  {id:tactileButton,title:'Omron B3F-1000',keywords:'nút nhấn bốn chân 4 chân tactile push button',group:'Cảm biến',level:'simulate'},
  ...training.map(({type:id,title,family})=>({id,title,keywords:family+' học viện',group:'Học viện',level:'simulate' as const})),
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
