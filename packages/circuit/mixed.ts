import {board,catalog,contactPairs,isButton,isPlate,spec,tactileButton,virtualButton,type Lab} from '../model/lab.ts'
import {chips,glassFuse,hardwareFor,usbSupply} from '../catalog/hardware.ts'
import {buildConnectivity} from './connectivity.ts'
import type {Branch,Sample} from './analog.ts'
import {checkDomain,nodeNames,partBranches,ratingNotes,terminals} from './meter.ts'
import {chipNetwork} from './settle.ts'
import {i2cAddress,i2cRead,i2cWrite,supplyVolts} from './chips.ts'
import type {Snapshot} from './digital.ts'

// Typical ESP32 pad: 2.64 V at 40 mA high, 0.495 V at 28 mA low.
const padOhms=17,padAmps=.04,supply=3.3
const logicHigh=.75*supply,logicLow=.25*supply

// Only designs with a named part that the plain logic engine cannot model.
export const needsMixed=(p:Lab)=>p.parts.some(a=>a.type===board)&&
  p.parts.some(a=>!!hardwareFor(a.type)&&!isPlate(a.type)&&!isButton(a)&&a.type!==glassFuse)

const explain=(e:unknown)=>e instanceof Error?e.message:String(e)
export function mixed(p:Lab){
  const esp=p.parts.find(a=>a.type===board)!
  const io=spec(esp).pins.filter(pin=>pin.role==='io'||pin.role==='input-only')
  const key=(pin:string)=>esp.id+'.'+pin
  const switches=p.parts.filter(isButton)
  const outputs=new Map<number,number>()
  const errors:string[]=[]
  let mask=0,stimulus=0,us=0,bus:{address:number,index:number,read:boolean}|undefined
  let circuit=build(),sample:Sample|undefined

  function build(){
    const held=switches.filter((_,i)=>mask&(1<<i)).map(a=>a.id)
    const contacts=p.parts.filter(a=>a.type===tactileButton).flatMap(a=>contactPairs(a,held.includes(a.id)))
    const {nodeOf,conflicts}=buildConnectivity(p,catalog,contacts)
    for(const pair of conflicts)errors.push('Chập nguồn giữa '+pair.join(' và ')+'. Rút dây xung đột.')
    const node=nodeNames(p,nodeOf,[key('J2-14'),key('J2-1'),key('J2-19')])
    const ground=node(key('J2-14')),v3=node(key('J2-1')),v5=node(key('J2-19'))
    const rails=[{node:v3,volts:supply},{node:v5,volts:5}]
    for(const a of p.parts)if(a.type===usbSupply&&node(a.id+'.GND')===ground&&node(a.id+'.5V')!==v5)rails.push({node:node(a.id+'.5V'),volts:5})
    let base:Branch[]=[]
    if(!errors.length)try{base=partBranches(p,node,held,ground,rails)}catch(e){errors.push(explain(e))}
    const level=(id:string,at:string,high:unknown):Branch=>high?{kind:'R',id,a:v3,b:at,value:padOhms}:{kind:'R',id,a:at,b:ground,value:padOhms}
    for(const a of switches)if(a.type===virtualButton&&node(a.id+'.GND')===ground)base.push(level(a.id,node(a.id+'.OUT'),held.includes(a.id)))
    const timed=base.some(e=>e.kind==='C'||e.kind==='L')
    const network=chipNetwork(p,node,base)
    function drive(){
      const list=[...base]
      for(const [gpio,value] of outputs)list.push(level('GPIO'+gpio,node(key(find(gpio).id)),value))
      if(p.inputGpio!==undefined)list.push(level('@input',node(key(find(p.inputGpio).id)),stimulus))
      return list.filter(e=>e.a!==e.b)
    }
    return {node,held,base,ground,rails,timed,network,drive}
  }
  function find(n:number){
    const pin=io.find(x=>x.gpio===n)
    if(!pin)throw Error('GPIO'+n+' không có hoặc dành cho flash.')
    return pin
  }
  // A static circuit has no history except the chips' own registers.
  function solve(stepUs:number,from=sample){
    const {ground,rails,timed,network,drive}=circuit
    const next=network.solve({ground,rails},timed?Math.max(1,stepUs):0,from,drive())
    for(const [name,amps] of Object.entries(next.amps))if(name.startsWith('GPIO')&&Math.abs(amps)>padAmps)
      throw Error(name+' phải chịu '+Math.round(Math.abs(amps)*1000)+' mA, quá mức 40 mA. Kiểm tra chập hoặc thêm điện trở.')
    checkDomain(p,circuit.node,circuit.base,next)
    return next
  }
  if(esp.power!=='virtual-usb')errors.push('Nguồn USB ảo đang tắt. Hãy bật nguồn trước khi chạy.')
  if(!errors.length)try{sample=solve(1)}catch(e){errors.push(explain(e))}

  const ready=()=>{if(errors.length||!sample)throw Error(errors[0]??'Mạch chưa sẵn sàng.');return sample}
  const volts=(n:number)=>ready().volts[circuit.node(key(find(n).id))]
  function safe(n:number){
    const v=volts(n)
    if(v!==undefined&&(v>supply+.3||v<-.3))throw Error('GPIO'+n+' nhận '+(+v.toPrecision(3))+' V, ngoài miền 0 đến 3,3 V. Dùng chia áp hoặc chuyển mức.')
    return v
  }
  const levels=new Map<number,0|1>()
  // Inspection must not update the hysteresis state used by firmware reads.
  function inspectInput(n:number){
    const v=safe(n)
    if(v===undefined)return 'floating' as const
    return v>=logicHigh?1:v<=logicLow?0:levels.get(n)??'unknown' as const
  }
  function read(n:number):number{
    const level=inspectInput(n)
    if(level==='floating')throw Error('GPIO'+n+' đang thả nổi.')
    if(level==='unknown')throw Error('GPIO'+n+' ở '+(+safe(n)!.toPrecision(3))+' V, giữa hai ngưỡng logic 0,825 và 2,475 V.')
    levels.set(n,level)
    return level
  }
  function drive(n:number,value:number|null){
    ready()
    const pin=find(n),before=outputs.get(n)
    if(value!==null){
      if(pin.role!=='io')throw Error('GPIO'+n+' chỉ nhận đầu vào.')
      if(value!==0&&value!==1)throw Error('Cần mức 0 hoặc 1.')
      outputs.set(n,value)
    }else outputs.delete(n)
    try{sample=solve(1)}catch(e){
      if(before===undefined)outputs.delete(n)
      else outputs.set(n,before)
      throw Error(explain(e))
    }
  }
  function setInput(value:number){
    if(p.inputGpio===undefined||![0,1].includes(value))throw Error('Tín hiệu ảo không hợp lệ.')
    if(value===stimulus)return
    stimulus=value
    sample=solve(1)
  }
  function setButtons(next:number){
    if(next===mask||errors.length)return
    const old=circuit,was=sample
    mask=next
    circuit=build()
    // Closing a contact merges nodes. Carry voltages over by terminal so that
    // capacitors keep their charge.
    if(was){
      const kept:Record<string,number>={...was.volts}
      for(const name of terminals(p)){
        const v=was.volts[old.node(name)]
        if(v!==undefined)kept[circuit.node(name)]=v
      }
      sample=solve(1,{...was,volts:kept})
    }
  }
  // Move virtual time. Up to 400 steps per call, each at least 20 µs.
  function advance(deltaUs:number){
    us+=deltaUs
    if(!circuit.timed||errors.length||!deltaUs)return
    const count=Math.min(400,Math.max(1,Math.ceil(deltaUs/20)))
    for(let i=0;i<count;i++)sample=solve(Math.max(1,Math.round(deltaUs/count)))
  }

  function lines(sda:number,scl:number){
    const at=[sda,scl].map(n=>circuit.node(key(find(n).id)))
    for(const [i,name] of ['SDA','SCL'].entries()){
      const v=safe([sda,scl][i])
      if(v===undefined||v<logicHigh)throw Error(name+' trên GPIO'+[sda,scl][i]+' không lên mức cao. Thêm điện trở kéo lên 4,7 kΩ tới 3V3.')
    }
    return at
  }
  // op 0 start with address byte, 1 write, 2 read, 3 stop.
  function i2c(sda:number,scl:number,op:number,byte:number):number{
    let state=ready()
    if(op===3){bus=undefined;return 0}
    const [data,clock]=lines(sda,scl)
    const targets=circuit.network.ics.filter(({id,type,at})=>{
      const {chip}=chips[type]
      return chip.address!==undefined&&at('SDA')===data&&at('SCL')===clock&&state.memory?.[id]&&
        supplyVolts(type,at,state)>=chip.supply.min
    }).filter(({id,type,at})=>i2cAddress(type,state.memory![id],at)===(op?bus?.address:byte>>1))
    if(targets.length>1)throw Error('Hai IC cùng địa chỉ 0x'+(byte>>1).toString(16)+': '+targets.map(t=>t.id).join(' và ')+'. Đổi chân địa chỉ của một IC.')
    const [target]=targets
    if(op===0){
      bus=target&&{address:byte>>1,index:0,read:!!(byte&1)}
      return target?1:0
    }
    if(!target||!bus)throw Error('Chưa có thiết bị I²C nào nhận địa chỉ.')
    const {id,type,at}=target,ic=state.memory![id]
    const view={address:bus.address,us,volts:(pin:string)=>state.volts[at(pin)]===undefined?undefined:state.volts[at(pin)]-state.volts[at('GND')]}
    let result=1,regs:Record<string,number>
    if(op===1)regs=i2cWrite(type,ic.regs,bus.index,byte,view)
    else{
      const answer=i2cRead(type,ic,bus.index,view)
      result=answer.byte;regs=answer.regs
    }
    bus.index++
    state={...state,memory:{...state.memory,[id]:{...ic,regs}}}
    sample=solve(1,state)
    return result
  }

  function snapshot():Snapshot{
    const notes=[...errors]
    if(sample)notes.push(...circuit.network.notes(sample),...ratingNotes(p,circuit.node,circuit.held,sample,circuit.timed))
    return {notes,levels:Object.fromEntries(outputs),lights:p.parts.filter(a=>a.type==='led-red').map(({id})=>{
      const ma=(sample?.amps[id]??0)*1000
      if(ma>20)notes.push(id+' nhận '+ma.toFixed(1)+' mA, vượt mức 20 mA thường dùng. Tăng điện trở nối tiếp.')
      return {id,ma:ma>.01?ma:0}
    })}
  }
  return {errors,read,inspectInput,drive,setInput,setButtons,snapshot,advance,volts:safe,i2c}
}
