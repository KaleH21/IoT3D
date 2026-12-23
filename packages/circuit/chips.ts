import {chips} from '../catalog/hardware.ts'
import type {Branch,Sample} from './analog.ts'

// One behavioural description per IC, shared by the DC bench and the ESP32
// engine. Drives are what each output pin does now, regs is any stored state.
export type Drive=0|1|'z'|'weak'
export type ChipState={levels:Record<string,0|1>,out:Record<string,Drive>,regs:Record<string,number>}
export type Memory=Record<string,ChipState>
type Levels=Record<string,0|1|undefined>
type Result={out:Record<string,Drive>,regs:Record<string,number>}

const letters=[...'ABCDEFGH']
const gates:Record<string,(a:number,b:number)=>number>={nand:(a,b)=>1-(a&b),and:(a,b)=>a&b,or:(a,b)=>a|b,xor:(a,b)=>a^b}
const inputs:Record<string,string[]>={
  ...Object.fromEntries(Object.keys(gates).map(k=>[k,['1A','1B','2A','2B','3A','3B','4A','4B']])),
  not:['1A','2A','3A','4A','5A','6A'],
  595:['OE','SRCLR','SRCLK','RCLK','SER'],165:['SHLD','CLK','CLKINH','SER',...letters],
  pcf8574:['A0','A1','A2'],mcp23017:['A0','A1','A2','RESET'],ads1115:[]
}
export const supplyPins=(logic:string)=>logic==='mcp23017'?['VDD','VSS']:logic==='ads1115'?['VDD','GND']:['VCC','GND']
const bit=(value:number,i:number)=>((value>>i)&1) as 0|1
export const freshRegs=(logic:string):Record<string,number>=>logic==='pcf8574'?{latch:255}:
  logic==='mcp23017'?{pointer:0,r0:255,r1:255}:logic==='ads1115'?{pointer:0,config:0x8583&0x7fff,result:0,ready:0}:{}

// Missing means no defined level reaches the pin. Never treat it as 0.
export function logicStep(logic:string,at:Levels,regs:Record<string,number>):Result {
  const out:Record<string,Drive>={}
  if(gates[logic])for(const n of '1234'){
    const a=at[n+'A'],b=at[n+'B']
    // One known input can settle the gate: a 0 on NAND, a 1 on OR.
    const possible=new Set((a===undefined?[0,1]:[a]).flatMap(x=>(b===undefined?[0,1]:[b]).map(y=>gates[logic](x,y))))
    out[n+'Y']=possible.size>1?'z':[...possible][0] as 0|1
  }
  if(logic==='not')for(const n of '123456'){
    const a=at[n+'A']
    out[n+'Y']=a===undefined?'z':a?0:1
  }
  if(logic==='595'){
    const {SRCLR:clear,SRCLK:clock,RCLK:latch,OE:off}=at
    let {shift=0,store=0}=regs
    const before=shift
    if(clear===0)shift=0
    // A rising edge needs a known earlier low. Power-up is not an edge.
    else if(clear===1&&clock===1&&regs.clock===0&&at.SER!==undefined)shift=((shift<<1)|at.SER)&255
    // With both clocks tied, storage takes the value before this shift.
    if(latch===1&&regs.latch===0)store=before
    letters.forEach((name,i)=>{out['Q'+name]=off===0?bit(store,i):'z'})
    out.QHS=clear===undefined?'z':bit(shift,7)
    return {out,regs:{shift,store,clock:clock??-1,latch:latch??-1}}
  }
  if(logic==='165'){
    let {shift=0}=regs
    const clock=at.CLK===undefined||at.CLKINH===undefined?undefined:at.CLK|at.CLKINH
    const known=letters.every(name=>at[name]!==undefined)
    if(at.SHLD===0&&known)shift=letters.reduce((sum,name,i)=>sum|(at[name]!<<(7-i)),0)
    else if(at.SHLD===1&&clock===1&&regs.clock===0)shift=(shift>>1)|((at.SER??0)<<7)
    const ready=at.SHLD!==undefined&&(at.SHLD===1||known)
    out.QH=ready?bit(shift,0):'z'
    out.QHN=ready?(1-bit(shift,0)) as 0|1:'z'
    return {out,regs:{shift,clock:clock??-1}}
  }
  if(logic==='pcf8574')for(let i=0;i<8;i++)out['P'+i]=bit(regs.latch,i)?'weak':0
  if(logic==='mcp23017'){
    if(at.RESET===0)regs=freshRegs(logic)
    for(const port of [0,1])for(let i=0;i<8;i++)
      out[(port?'GPB':'GPA')+i]=bit(regs['r'+port]??0,i)?(bit(regs['r'+(12+port)]??0,i)?'weak':'z'):bit(regs['r'+(20+port)]??0,i)
  }
  return {out,regs}
}

type Node=(pin:string)=>string
export function chipBranches(id:string,type:string,node:Node,state:ChipState|undefined,used:Set<string>):Branch[] {
  const {chip}=chips[type],[plus,minus]=supplyPins(chip.logic),vcc=node(plus),gnd=node(minus)
  const list:Branch[]=[]
  if(chip.logic==='opamp'||chip.logic==='comparator'){
    for(const n of ['1','2']){
      const [out,inp,inn]=['OUT','INP','INN'].map(name=>node(n+name))
      if([inp,inn].some(name=>name!==out&&!used.has(name)))continue
      const {gain,source,sink}=chip
      if(source)list.push({kind:'valve',id:id+'.'+n+'OUT',a:vcc,b:out,plus:inp,minus:inn,drop:0,gain:gain!,sat:source,leak:1e9})
      list.push({kind:'valve',id:id+'.'+n+(source?'SINK':'OUT'),a:out,b:gnd,plus:inn,minus:inp,drop:0,gain:gain!,sat:sink!,leak:1e9})
    }
    return list
  }
  if(chip.logic==='555'){
    const ohms=chip.dividerOhms!,cont=node('CONT'),low=id+'.(1/3)'
    list.push({kind:'R',id:id+'.RA',a:vcc,b:cont,value:ohms},{kind:'R',id:id+'.RB',a:cont,b:low,value:ohms},
      {kind:'R',id:id+'.RC',a:low,b:gnd,value:ohms},{kind:'R',id:id+'.IQ',a:vcc,b:gnd,value:chip.quiescentOhms!})
    if(state?.regs.q)list.push({kind:'diode',id:id+'.OUT',a:vcc,b:node('OUT'),...chip.high!,leak:1e9})
    else if(state)list.push({kind:'R',id:id+'.OUT',a:node('OUT'),b:gnd,value:chip.outLowOhms!},
      {kind:'R',id:id+'.DISCH',a:node('DISCH'),b:gnd,value:chip.dischargeOhms!})
    return list
  }
  if(chip.logic==='ads1115')for(const [pin,rail] of [['SDA',vcc],['SCL',vcc],['ALRT',vcc],['ADDR',gnd]])
    list.push({kind:'R',id:id+'.'+pin,a:node(pin),b:rail,value:pin==='ADDR'?chip.addressPullOhms!:chip.busPullOhms!})
  for(const [pin,drive] of Object.entries(state?.out??{})){
    if(drive==='z')continue
    list.push(drive===0?{kind:'R',id:id+'.'+pin,a:node(pin),b:gnd,value:chip.outLowOhms!}:
      {kind:'R',id:id+'.'+pin,a:vcc,b:node(pin),value:drive===1?chip.outHighOhms!:chip.pullOhms!})
  }
  // A shorted pair, such as an output tied to its own rail, carries no branch.
  return list.filter(e=>e.a!==e.b)
}

export function supplyVolts(type:string,node:Node,s:Sample){
  const [plus,minus]=supplyPins(chips[type].chip.logic).map(pin=>s.volts[node(pin)])
  return plus===undefined||minus===undefined?0:plus-minus
}
// Read the pins from a solved sample and work out what the chip does next.
export function nextState(id:string,type:string,node:Node,s:Sample,before?:ChipState,driven?:Set<string>):ChipState|undefined {
  const {chip}=chips[type],{logic,supply}=chip,power=supplyVolts(type,node,s)
  if(power<supply.min)return
  const zero=s.volts[node(supplyPins(logic)[1])]
  if(logic==='opamp'||logic==='comparator')return {levels:{},out:{},regs:{}}
  if(logic==='555'){
    const volt=(name:string)=>s.volts[name]===undefined?undefined:s.volts[name]-zero
    const trigger=volt(node('TRIG')),threshold=volt(node('THRES')),reset=volt(node('RESET'))
    let q=before?.regs.q??0
    if(threshold!==undefined&&threshold>=volt(node('CONT'))!-1e-9)q=0
    if(trigger!==undefined&&trigger<s.volts[id+'.(1/3)']-zero)q=1
    if(reset!==undefined&&reset<chip.resetVolts!)q=0
    return {levels:{},out:{},regs:{q}}
  }
  const levels:Record<string,0|1>={}
  const pins=[...inputs[logic]]
  if(logic==='pcf8574')for(let i=0;i<8;i++)pins.push('P'+i)
  if(logic==='mcp23017')for(let i=0;i<8;i++)pins.push('GPA'+i,'GPB'+i)
  for(const pin of pins){
    const v=s.volts[node(pin)]
    if(v===undefined){
      // Another gate owns this net but cannot decide yet, as in a latch at
      // power-up. A real one lands either way, the lab picks 0.
      if(driven?.has(node(pin)))levels[pin]=before?.levels[pin]??0
      continue
    }
    const part=(v-zero)/power,{low,high}=chip.input!
    levels[pin]=part>=high?1:part<=low?0:before?.levels[pin]??(part>.5?1:0)
  }
  const {out,regs}=logicStep(logic,levels,before?.regs??freshRegs(logic))
  return {levels,out,regs}
}
export const sameState=(a:Memory,b:Memory)=>JSON.stringify(a)===JSON.stringify(b)

export function chipNotes(id:string,type:string,node:Node,s:Sample,used:(pin:string)=>boolean){
  const {chip,ratings}=chips[type],{logic,supply}=chip,power=supplyVolts(type,node,s),notes:string[]=[]
  if(power<supply.min)return [id+' thiếu nguồn, cần '+supply.min+' đến '+supply.max+' V giữa '+supplyPins(logic).join(' và ')+'.']
  if(power>supply.max)notes.push(id+' nhận '+(+power.toPrecision(3))+' V, vượt mức '+supply.max+' V.')
  const state=s.memory?.[id]
  const open=(inputs[logic]??[]).filter(pin=>state?.levels[pin]===undefined)
  const matters=gates[logic]||logic==='not'?open.filter(pin=>used(pin[0]+'Y')):open
  if(matters.length)notes.push(id+' có đầu vào thả nổi: '+matters.join(', ')+'. Nối lên nguồn hoặc GND.')
  else if(open.length)notes.push(id+' có cổng chưa dùng. Trên mạch thật nên nối đầu vào thừa xuống GND.')
  if(logic==='555'&&s.volts[node('RESET')]===undefined)notes.push(id+' chưa nối RESET. Trên mạch thật nên nối lên VCC.')
  for(const [name,amps] of Object.entries(s.amps))if(name.startsWith(id+'.')&&Math.abs(amps)>ratings.amps)
    notes.push(name+' vượt định mức '+ratings.amps*1000+' mA (đang '+(+(Math.abs(amps)*1000).toPrecision(3))+' mA).')
  if(chip.headroom)for(const n of ['1','2']){
    const [p,q]=[n+'INP',n+'INN'].map(pin=>s.volts[node(pin)]-s.volts[node('GND')])
    if(Math.min(p,q)>power-chip.headroom)notes.push(id+' cổng '+n+' có cả hai đầu vào cao hơn V+ trừ '+chip.headroom+' V, ngoài miền làm việc.')
  }
  return notes
}

// Byte-level I²C target. Returns whether the byte was acknowledged.
export type Bus={address:number,volts:(pin:string)=>number|undefined,us:number}
export function i2cAddress(type:string,state:ChipState,node:Node){
  const {logic,address}=chips[type].chip
  if(logic==='ads1115'){
    const at=node('ADDR')
    return address!+(at===node('SCL')?3:at===node('SDA')?2:at===node('VDD')?1:0)
  }
  const pins=['A0','A1','A2'].map(pin=>state.levels[pin])
  if(pins.some(x=>x===undefined))return
  return address!+pins[0]!+2*pins[1]!+4*pins[2]!
}
const mcpRegisters=new Set([0,1,2,3,12,13,18,19,20,21])
function mcpCheck(pointer:number){
  if(!mcpRegisters.has(pointer))throw Error('MCP23017 thanh ghi 0x'+pointer.toString(16).padStart(2,'0')+' chưa mô phỏng.')
}
const ranges=[6.144,4.096,2.048,1.024,.512,.256,.256,.256],rates=[8,16,32,64,128,250,475,860]
function convert(regs:Record<string,number>,volts:Bus['volts']){
  const mux=(regs.config>>12)&7,pair=mux>3?[mux-4,-1]:[[0,1],[0,3],[1,3],[2,3]][mux]
  const pin=(i:number)=>i<0?0:volts('AIN'+i)
  const [a,b]=pair.map(pin)
  if(a===undefined||b===undefined)throw Error('ADS1115 đang đọc chân AIN thả nổi.')
  return Math.max(-32768,Math.min(32767,Math.round((a-b)/ranges[(regs.config>>9)&7]*32768)))&0xffff
}
export function i2cWrite(type:string,regs:Record<string,number>,index:number,byte:number,bus:Bus):Record<string,number> {
  const {logic}=chips[type].chip
  if(logic==='pcf8574')return {...regs,latch:byte}
  if(!index)return {...regs,pointer:byte}
  if(logic==='mcp23017'){
    mcpCheck(regs.pointer)
    // GPIO writes land in OLAT.
    const target=regs.pointer===18||regs.pointer===19?regs.pointer+2:regs.pointer
    return {...regs,['r'+target]:byte,pointer:(regs.pointer+1)%22}
  }
  if(regs.pointer!==1)throw Error('ADS1115 chỉ hỗ trợ ghi thanh ghi cấu hình 0x01.')
  if(index===1)return {...regs,high:byte}
  if(index>2)return regs
  const config=(regs.high<<8)|byte,next={...regs,config:config&0x7fff}
  if(!(config&0x8000)&&(config&0x100))return next
  return {...next,result:convert(next,bus.volts),ready:bus.us+Math.ceil(1e6/rates[(config>>5)&7])}
}
export function i2cRead(type:string,state:ChipState,index:number,bus:Bus):{byte:number,regs:Record<string,number>} {
  const {logic}=chips[type].chip,{regs,levels}=state
  if(logic==='pcf8574'){
    let byte=0
    for(let i=0;i<8;i++)byte|=(levels['P'+i]??1)<<i
    return {byte,regs}
  }
  if(logic==='mcp23017'){
    const {pointer}=regs
    mcpCheck(pointer)
    let byte=regs['r'+pointer]??0
    if(pointer===18||pointer===19){
      byte=0
      for(let i=0;i<8;i++)byte|=(levels[(pointer===19?'GPB':'GPA')+i]??0)<<i
      byte^=regs['r'+(pointer-16)]??0
    }
    return {byte,regs:{...regs,pointer:(pointer+1)%22}}
  }
  if(regs.pointer>1)throw Error('ADS1115 chỉ hỗ trợ đọc thanh ghi 0x00 và 0x01.')
  const live=!(regs.config&0x100)
  const result=live&&!regs.pointer?convert(regs,bus.volts):regs.result
  // In single-shot mode OS reads 0 until the conversion time has passed.
  const word=regs.pointer?regs.config|(live||bus.us<regs.ready?0:0x8000):result
  return {byte:index%2?word&255:word>>8,regs:{...regs,result}}
}
