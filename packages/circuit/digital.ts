import { buildConnectivity } from './connectivity.ts'
import { board, catalog, spec, isButton, contactPairs, virtualButton, type Lab } from '../model/lab.ts'
import {glassFuse} from '../catalog/hardware.ts'

import {mixed,needsMixed} from './mixed.ts'

export type Snapshot = {
  lights: { id: string, ma: number, gpio?: number }[]
  notes: string[]
  levels: Record<number, number>
  inputs?: Record<number, number|'floating'|'unknown'>
}

export type Engine = {
  inspectInput:(n:number)=>number|'floating'|'unknown'
  readonly errors:string[], read:(n:number)=>number, drive:(n:number,v:number|null)=>void
  setInput:(v:number)=>void, setButtons:(mask:number)=>void, snapshot:()=>Snapshot
  // Present when named parts put the board on a real analogue network.
  advance?:(us:number)=>void, volts?:(n:number)=>number|undefined
  i2c?:(sda:number,scl:number,op:number,byte:number)=>number
}
export function circuit(p: Lab): Engine {
  if(needsMixed(p))return mixed(p)
  const switches=p.parts.filter(isButton)
  const outputs=new Map<number,number>()
  const signal={input:0}
  let mask=0
  // Join contact groups for the held switches. Keep the project immutable.
  const contacts=(held:number)=>[...switches.flatMap((part,i)=>contactPairs(part,!!(held&(1<<i)))),
    ...p.parts.filter(part=>part.type===glassFuse).flatMap(part=>contactPairs(part,false))]
  let active=network(p,contacts(0),outputs,signal)
  function setButtons(next:number){
    const changed=mask^next
    if(!changed)return
    if(switches.some((part,i)=>part.type!==virtualButton&&(changed&(1<<i)))){
      const updated=network(p,contacts(next),outputs,signal)
      updated.setButtons(next)
      if(!updated.errors.length)for(const pin of outputs.keys())updated.read(pin)
      active=updated
    }
    mask=next
    active.setButtons(next)
  }
  return {get errors(){return active.errors},setButtons,read:(n:number)=>active.read(n),
    inspectInput:(n:number)=>active.inspectInput(n),
    drive:(n:number,v:number|null)=>active.drive(n,v),setInput:(v:number)=>active.setInput(v),
    snapshot:()=>active.snapshot()}
}

function network(p:Lab,contacts:[string,string][],outputs:Map<number,number>,signal:{input:number}){
  const {connected, conflicts} = buildConnectivity(p,catalog,contacts)
  const esp = p.parts.find(x => x.type === board)
  if(!esp){
    const message='Thêm ESP32 để chạy chương trình.'
    const missing=():never=>{throw Error(message)}
    return {errors:[message],read:missing,inspectInput:missing,drive:missing,setInput:missing,setButtons:missing,
      snapshot:():Snapshot=>({levels:{},lights:[],notes:[message]})}
  }
  const pins = spec(esp).pins.map(pin => ({...pin,key: esp.id+'.'+pin.id}))
  const io = pins.filter(pin => pin.role === 'io' || pin.role === 'input-only')
  const rails = pins.filter(pin => pin.role === 'power' || pin.role === 'ground')
  const ground = rails.find(pin => pin.role === 'ground')!.key
  const resistors = p.parts.filter(x => x.type === 'resistor')
  const leds = p.parts.filter(x => x.type === 'led-red')
  const buttons=p.parts.filter(x=>x.type===virtualButton).map(({id})=>({
    id,index:p.parts.filter(isButton).findIndex(x=>x.id===id),output:id+'.OUT',grounded:connected(id+'.GND',ground)
  }))
  const drivenButtons=buttons.filter(button=>button.grounded)
  const errors: string[] = []
  if (esp.power !== 'virtual-usb') errors.push('Nguồn USB ảo đang tắt. Hãy bật nguồn trước khi chạy.')
  for (const pair of conflicts) errors.push('Chập nguồn giữa '+pair.join(' và ')+'. Rút dây xung đột.')
  for (const pin of io) {
    if (rails.some(r => r.label === '5V' && connected(pin.key,r.key)))
      errors.push(pin.key+' đang nối thẳng với 5V. Hãy rút dây.')
  }
  for(const button of drivenButtons){
    if(rails.some(rail=>connected(button.output,rail.key)))errors.push(button.id+'.OUT đang nối thẳng với đường nguồn. Nối OUT vào GPIO đầu vào.')
  }

  // Only isolated GPIO → R → LED → GND branches are modeled.
  const branches = leds.map(({id}) => {
    const a = id+'.A', k = id+'.K'
    const notes: string[] = []
    const near = (node: string) => [...pins, ...leds.flatMap(d => [{key:d.id+'.A'},{key:d.id+'.K'}]),
      ...resistors.flatMap(r => [{key:r.id+'.1'},{key:r.id+'.2'}])].filter(pin => connected(node,pin.key))
    if (connected(a,ground) && !connected(k,ground)) notes.push(id+' đảo cực. Đổi chân A và K.')
    else if (!connected(k,ground)) notes.push(k+' chưa nối GND. Kiểm tra đường về mass.')
    if (connected(a,k)) notes.push(a+' và '+k+' đang chung một nhóm lỗ.')
    // A switch may ground an input on the cathode net. Only a driver on
    // the opposite leg can bypass the series resistor through the LED.
    if ([[a,k],[k,a]].some(([end,other])=>connected(other,ground)&&
      pins.some(pin=>pin.role!=='ground'&&connected(end,pin.key))))
      errors.push(id+' nối trực tiếp, thiếu điện trở hạn dòng. Thêm điện trở nối tiếp.')
    const rs = resistors.filter(r => connected(a,r.id+'.1') || connected(a,r.id+'.2'))
    if (rs.length !== 1 || near(a).length !== 2) {
      if (!notes.length) notes.push(a+' cần nối riêng với một đầu điện trở. Chưa hỗ trợ nhánh khác.')
      return {id,notes}
    }
    const r = rs[0]
    const other = r.id+(connected(a,r.id+'.1') ? '.2' : '.1')
    const drivers = io.filter(pin => connected(other,pin.key))
    if (drivers.length !== 1 || near(other).length !== 2 || drivers[0].role !== 'io') {
      notes.push('Nối đầu còn lại của '+r.id+' với một GPIO xuất riêng.')
      return {id,notes}
    }
    return {id,notes,gpio: drivers[0].gpio!,ohms:r.ohms!}
  })

  const probe = io.find(pin=>pin.gpio===p.inputGpio)
  let pressedButtons = 0
  function setButtons(mask:number) { pressedButtons=mask }
  if(probe && rails.some(r=>connected(probe.key,r.key)))
    errors.push('Nguồn tín hiệu ảo đang nối với đường nguồn tại '+probe.key+'. Hãy ngắt một trong hai.')
  function setInput(level:number) {
    if (!probe || ![0,1].includes(level)) throw Error('Tín hiệu ảo không hợp lệ.')
    signal.input = level
  }
  const find = (n: number) => {
    const pin = io.find(x => x.gpio === n)
    if (!pin) throw Error('GPIO'+n+' không có hoặc dành cho flash.')
    return pin
  }
  function inspectInput(n: number) {
    const pin = find(n)
    const drivers = io.filter(q => outputs.has(q.gpio!) && connected(pin.key,q.key))
    const levels = new Set(drivers.map(d => outputs.get(d.gpio!)!))
    if(probe && connected(pin.key,probe.key)) levels.add(signal.input)
    for(const button of drivenButtons){
      if(connected(pin.key,button.output))levels.add((pressedButtons>>>button.index)&1)
    }
    for (const rail of rails) if (connected(pin.key,rail.key)) levels.add(rail.role === 'ground' ? 0 : 1)
    if (levels.size > 1) throw Error('Xung đột mức tại '+pin.key+'. Kiểm tra dây nguồn và GPIO.')
    // A passive pull-up only supplies a level when no active driver is present.
    if(!levels.size&&resistors.some(r=>['1','2'].some(end=>
      connected(pin.key,r.id+'.'+end)&&connected(esp!.id+'.J2-1',r.id+(end==='1'?'.2':'.1')))))
      levels.add(1)
    if (!levels.size) return 'floating' as const
    return [...levels][0]
  }
  function read(n:number){
    const result=inspectInput(n)
    if(result==='floating')throw Error('GPIO'+n+' đang thả nổi.')
    return result
  }
  function drive(n: number, value: number | null) {
    if (errors.length) throw Error(errors[0])
    const pin = find(n)
    if (value === null) { outputs.delete(n); return }
    if (pin.role !== 'io') throw Error('GPIO'+n+' chỉ nhận đầu vào.')
    if (probe && connected(pin.key,probe.key)) throw Error('GPIO'+n+' đã có nguồn tín hiệu ảo. Hãy dùng Pin.IN.')
    if (drivenButtons.some(button=>connected(pin.key,button.output)))
      throw Error('GPIO'+n+' đang nhận tín hiệu từ nút nhấn ảo. Hãy cấu hình đầu vào.')
    if (value !== 0 && value !== 1) throw Error('Cần mức 0 hoặc 1.')
    const before = outputs.get(n)
    outputs.set(n,value)
    try { read(n) } catch (e) {
      if (before === undefined) outputs.delete(n)
      else outputs.set(n,before)
      throw e
    }
  }
  function snapshot(): Snapshot {
    const notes = [...errors]
    for(const button of buttons){
      if(!button.grounded)notes.push(button.id+'.GND chưa nối về GND của ESP32.')
    }
    const lights = branches.map(({id,notes: issues,gpio,ohms}) => {
      notes.push(...issues)
      if (gpio !== undefined && !outputs.has(gpio) && outputs.size && !issues.length)
        notes.push(id+' đang nối GPIO'+gpio+'. Kiểm tra Pin trong code.')
      const on = !errors.length && !issues.length && gpio !== undefined && outputs.get(gpio) === 1
      return {id,gpio,ma: on ? 1300/ohms! : 0}
    })
    return {lights,notes,levels:Object.fromEntries(outputs)}
  }
  return { errors, drive, read, inspectInput, snapshot, setInput, setButtons }
}
