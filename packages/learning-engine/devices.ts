import {board,catalog,spec,type Lab,type Part} from '../model/lab.ts'
import {buildConnectivity} from '../circuit/connectivity.ts'
import {moduleFor} from '../catalog/training.ts'

export const defaults={light:70,temperature:25,humidity:60,distance:80}
export type Conditions=typeof defaults & {dial?:number}
// The upper nibble stores 11 dial positions. Zero preserves old recordings
// in which the light slider also controlled the potentiometer.
export function pack(e:Conditions){
  if(e.dial!==undefined&&(!(e.dial>=0&&e.dial<=100)||e.dial%10!==0))throw Error('Núm ảo nhận 0–100%, bước 10%.')
  const dial=e.dial===undefined?0:1+e.dial/10
  return e.temperature|(e.humidity<<6)|(e.light<<13)|(e.distance<<20)|(dial<<28)
}
export function unpack(n:number):Conditions{
  const dial=n>>>28
  return {temperature:n&63,humidity:(n>>6)&127,light:(n>>13)&127,distance:(n>>20)&255,
    ...(dial&&dial<=11?{dial:(dial-1)*10}:{})}
}
type Values={
  adc?:number, climate?:number, screen?:number, echo?:number, angle?:number, tone?:number, rgb?:number, relay?:number,color?:string
}
export type Instruments=Values&{byPart?:Record<string,Values>}
export function devices(p:Lab){
  const modules=p.parts.filter(x=>moduleFor(x.type))
  const esp=p.parts.find(x=>x.type===board)
  const {connected}=buildConnectivity(p,catalog)
  const state:Values={}
  const byPart:Record<string,Values>=Object.create(null)
  const duty=new Map<string,number>()
  function save(m:Part,key:Exclude<keyof Values,'color'>,value:number){
    state[key]=value
    byPart[m.id]??={}
    byPart[m.id][key]=value
    return value
  }
  const samples=new Map<string,number>()
  function linked(part:Part,port:string,pin:string){
    return !!esp&&connected(part.id+'.'+port,esp.id+'.'+pin)
  }
  function powered(m:Part,reverse=false){
    return esp?.power==='virtual-usb'&&linked(m,reverse?'G':'V','J2-1')&&linked(m,reverse?'V':'G','J2-14')
  }
  function device(family:string,port:string,gpio:number,drive=false){
    const pin=esp&&spec(esp).pins.find(x=>x.gpio===gpio&&(x.role==='io'||(!drive&&x.role==='input-only')))
    if(!pin)throw Error('GPIO'+gpio+' không hỗ trợ '+port+'.')
    const candidates=modules.filter(m=>(family==='DHT'?m.type==='lab-dht11'||m.type==='lab-dht22':m.type==='lab-'+family)&&linked(m,port,pin.id))
    if(family==='DHT'&&candidates.length>1)throw Error('Nhiều cảm biến DHT trên cùng GPIO. Hãy tách dây DATA.')
    if(candidates.length!==1)throw Error('Cần đúng một '+family+' nối '+port+' với GPIO'+gpio+'. Kiểm tra dây tín hiệu.')
    const m=candidates[0]
    if(!powered(m)&&!(family==='ldr'&&powered(m,true)))throw Error(m.id+' thiếu nguồn. Nối V tới 3V3 và G tới GND.')
    if(linked(m,port,'J2-1')||linked(m,port,'J2-14'))throw Error(m.id+'.'+port+' đang nối nguồn, hãy tách dây.')
    return m
  }
  function call(action:string,pin:number,value:number,ms:number,e:Conditions){
    switch(action){
      case 'adc': {
        if(![32,33,34,35,36,39].includes(pin))throw Error('ADC ảo hỗ trợ GPIO32–36 và 39.')
        const id=esp&&spec(esp).pins.find(x=>x.gpio===pin)?.id
        const sensors=modules.filter(m=>id&&['lab-potentiometer','lab-ldr'].includes(m.type)&&linked(m,'OUT',id))
        if(sensors.length>1)throw Error('GPIO'+pin+' nhận nhiều đầu ra ADC. Hãy tách các chân OUT.')
        const dial=sensors[0]?.type==='lab-potentiometer'
        const m=device(dial?'potentiometer':'ldr','OUT',pin)
        const percent=dial?(e.dial??e.light):(powered(m)?e.light:100-e.light)
        return save(m,'adc',Math.round(4095*percent/100))
      }
      case 'climate': {
        const m=device('DHT','DATA',pin,true)
        const elapsed=ms-(samples.get(m.id)??-Infinity)
        if(m.type==='lab-dht11'){
          if(p.wires.some(w=>[w.from,w.to].includes(m.id+'.NC')))throw Error('DHT11 cần để trống chân 3 (NC).')
          const pull=p.parts.some(r=>r.type==='resistor'&&r.ohms===1000&&['1','2'].some(end=>
            connected(m.id+'.DATA',r.id+'.'+end)&&connected(m.id+'.V',r.id+(end==='1'?'.2':'.1'))))
          if(!pull)throw Error('Mẫu DHT11 này cần điện trở 1 kΩ giữa DATA và 3V3.')
          if(ms<1000)throw Error('DHT11 cần chờ 1000 ms sau khi cấp nguồn.')
          if(elapsed<=2000)throw Error('DHT11 cần cách hai lần đọc trên 2000 ms.')
          if(!Number.isInteger(e.temperature)||e.temperature<0||e.temperature>50||
            !Number.isInteger(e.humidity)||e.humidity<20||e.humidity>90)
            throw Error('DHT11 hỗ trợ 0–50 °C và 20–90 %RH, bước 1.')
        }else if(elapsed<2000)throw Error('DHT22 cần cách hai lần đọc ít nhất 2000 ms.')
        samples.set(m.id,ms)
        return save(m,'climate',e.temperature*1000+e.humidity)
      }
      case 'screen': {
        const address=pin&255,scl=(pin>>8)&255,sda=pin>>16
        if(address!==60)throw Error('OLED không phản hồi. Địa chỉ I²C của mô-đun ảo là 0x3C.')
        const m=device('ssd1306-i2c','SDA',sda,true)
        if(sda===scl||m!==device('ssd1306-i2c','SCL',scl,true))
          throw Error('Nối SDA và SCL riêng vào cùng một OLED.')
        if(value<0||value>50000+100||value%1000>100)throw Error('Dữ liệu OLED ngoài phạm vi.')
        return save(m,'screen',value)
      }
      case 'pulse': {
        const trigger=pin>>8,echo=pin&255
        const m=device('hc-sr04','TRIG',trigger,true)
        if(trigger===echo||m!==device('hc-sr04','ECHO',echo))
          throw Error('Kiểm tra TRIG và ECHO trên cùng cảm biến.')
        const duration=e.distance*58
        return save(m,'echo',duration&&duration<=value?duration:-1)
      }
      case 'pwm':
        if(value<1000||value>2000)throw Error('Servo ảo nhận xung từ 1000 đến 2000 µs.')
        return save(device('sg90','PWM',pin,true),'angle',Math.round((value-1000)*.18))
      case 'tone':
        if(value<0||value>20000)throw Error('Còi ảo nhận 0–20000 Hz.')
        return save(device('buzzer-passive','PWM',pin,true),'tone',value)
      case 'duty': {
        if(value<0||value>255)throw Error('PWM RGB nhận mức từ 0 đến 255.')
        const port=esp&&spec(esp).pins.find(x=>x.gpio===pin)
        const channels=['R','GREEN','B'].filter(id=>port&&modules.some(m=>m.type==='lab-led-rgb'&&linked(m,id,port.id)))
        if(!channels.length)throw Error('Nối GPIO PWM tới R, GREEN hoặc B.')
        const targets=channels.map(channel=>[device('led-rgb',channel,pin,true).id,channel])
        for(const [id,channel] of targets)duty.set(id+'.'+channel,value)
        return value
      }
      default:throw Error('API không hỗ trợ')
    }
  }
  function observe(levels:Record<number,number>):Instruments{
    for(const m of modules){
      if(m.type!=='lab-led-rgb'&&m.type!=='lab-relay-module')continue
      const high=(port:string)=>Number(powered(m)&&!!esp&&spec(esp).pins.some(pin=>pin.gpio!=null&&levels[pin.gpio]===1&&linked(m,port,pin.id)))
      if(m.type==='lab-led-rgb'){
        const channels=['R','GREEN','B'].map(name=>powered(m)?(duty.get(m.id+'.'+name)??high(name)*255):0)
        save(m,'rgb',channels.reduce((bits,value)=>2*bits+Number(value>0),0))
        byPart[m.id].color='#'+channels.map(n=>n.toString(16).padStart(2,'0')).join('')
      }else save(m,'relay',high('IN'))
    }
    return Object.keys(byPart).length?{...state,byPart:structuredClone(byPart)}:{...state}
  }
  return {call,observe}
}
