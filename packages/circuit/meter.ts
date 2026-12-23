import {blankProject,catalog,contactPairs,isPlate,plate,spec,tactileButton,validate,type Lab} from '../model/lab.ts'
import {bridgeRectifier,capacitors,coil,diodes,dividerModule,fullPlate,glassFuse,hardwareFor,levelShifter,lightModule,
  polarCapacitor,reedSwitch,settings,spdtSwitch,specs,thermistor,trimPot,usbSupply,zenerDiode} from '../catalog/hardware.ts'
import {meterDefaults,validMeter,type Meter} from '../model/analog.ts'
import {buildConnectivity} from './connectivity.ts'
import {analyze,AnalogFault,type Branch,type Sample} from './analog.ts'

export function dividerProject(parallel=false){
  const p=blankProject('circuit',parallel?'Hai nhánh song song':'Mạch phân áp DC')
  p.parts.push({id:'b1',type:plate,version:1,turn:0,positionMm:[-12,0,0]})
  for(const id of ['r1','r2'])p.parts.push({id,type:'resistor',version:1,turn:3,ohms:1000,positionMm:[0,0,0]})
  p.insertions=[['r1.1','b1.B3'],['r1.2','b1.B7'],['r2.1',parallel?'b1.D3':'b1.D7'],['r2.2',parallel?'b1.D7':'b1.D11']]
  p.meter={...meterDefaults,positive:'b1.A3',ground:parallel?'b1.A7':'b1.A11',probe:parallel?'b1.E3':'b1.E7'}
  return validate(p)
}

const link=(id:string,from:string,to:string,color:string,bendsMm?:[number,number,number][])=>({id,from,to,color,...(bendsMm?{bendsMm}:{})})
// USB feeds HV, the virtual supply feeds LV. Each button pulls one side low.
export function shifterProject(){
  const p=blankProject('circuit','Chuyển mức 3,3 V và 5 V')
  p.parts.push(
    {id:'b1',type:plate,version:1,turn:0,positionMm:[-12,0,0]},
    {id:'usb1',type:usbSupply,version:1,turn:0,positionMm:[-52,0,-20]},
    {id:'v1',type:levelShifter,version:1,turn:0,positionMm:[26,0,-14]},
    {id:'s1',type:tactileButton,version:1,turn:0,positionMm:[26,0,14]},
    {id:'s2',type:tactileButton,version:1,turn:0,positionMm:[44,0,-30]})
  p.wires=[
    link('w1','usb1.5V','v1.HV','#d83845'),link('w2','usb1.GND','b1.A1','#21242e'),link('w3','v1.GND_L','b1.E1','#21242e'),
    link('w4','s1.1','b1.D1','#21242e'),link('w5','s2.1','b1.C1','#21242e'),
    link('w6','s1.3','v1.LV1','#00947a'),link('w7','s2.3','v1.HV1','#3f7acb')]
  p.meter={...meterDefaults,volts:3.3,positive:'v1.LV',ground:'b1.B1',probe:'v1.HV1'}
  return validate(p)
}
export function dividerModuleProject(){
  const p=blankProject('circuit','Chia áp 1/5 với DFR0051')
  p.parts.push({id:'m1',type:dividerModule,version:1,turn:0,positionMm:[-12,0,0]})
  p.meter={...meterDefaults,volts:12,positive:'m1.IN',ground:'m1.GND_IN',probe:'m1.S'}
  return validate(p)
}
// Rail → switch → fuse → r1 → rail, on a full-size board.
export function fuseProject(){
  const p=blankProject('circuit','Công tắc và cầu chì')
  p.parts.push(
    {id:'b1',type:fullPlate,version:1,turn:0,positionMm:[-30,0,0]},
    {id:'s1',type:spdtSwitch,version:1,turn:0,positionMm:[14,0,-14]},
    {id:'f1',type:glassFuse,version:1,turn:0,positionMm:[14,0,8]},
    {id:'k1',type:reedSwitch,version:1,turn:0,positionMm:[14,0,28]},
    {id:'r1',type:'resistor',version:1,turn:3,ohms:100,positionMm:[0,0,0]},
    {id:'r2',type:'resistor',version:1,turn:3,ohms:1000,positionMm:[0,0,0]})
  p.insertions=[['r1.1','b1.H32'],['r1.2','b1.H36'],['r2.1','b1.H40'],['r2.2','b1.H44']]
  p.wires=[
    link('w1','b1.RP25','s1.2','#d83845'),link('w2','s1.3','f1.2','#ed8731'),link('w3','f1.1','b1.J32','#ed8731'),
    link('w4','b1.J36','b1.RN29','#21242e'),link('w5','b1.RP30','k1.1','#d83845'),link('w6','k1.2','b1.J40','#3f7acb'),
    link('w7','b1.J44','b1.RN36','#21242e')]
  p.meter={...meterDefaults,positive:'b1.RP1',ground:'b1.RN1',probe:'b1.F32'}
  return validate(p)
}

// 330 µF through 1 kΩ. Hold s1 to discharge through r2.
export function chargeProject(){
  const p=blankProject('circuit','Nạp và xả tụ hóa')
  p.parts.push(
    {id:'b1',type:plate,version:1,turn:0,positionMm:[-12,0,0]},
    {id:'r1',type:'resistor',version:1,turn:3,ohms:1000,positionMm:[0,0,0]},
    {id:'c1',type:polarCapacitor,version:1,turn:3,positionMm:[0,0,0]},
    {id:'r2',type:'resistor',version:1,turn:3,ohms:220,positionMm:[0,0,0]},
    {id:'s1',type:tactileButton,version:1,turn:0,positionMm:[26,0,0]})
  p.insertions=[['r1.1','b1.B2'],['r1.2','b1.B6'],['c1.1','b1.D6'],['c1.2','b1.D8'],['r2.1','b1.H6'],['r2.2','b1.H10']]
  p.wires=[link('w1','b1.E6','b1.F6','#ed8731'),link('w2','b1.J10','s1.1','#3f7acb'),link('w3','s1.3','b1.A8','#21242e')]
  p.meter={...meterDefaults,positive:'b1.A2',ground:'b1.C8',probe:'b1.A6',stepUs:5000}
  return validate(p)
}
// Three independent dividers across one 3.3 V supply.
export function sensorProject(){
  const p=blankProject('circuit','Nhiệt độ, ánh sáng và biến trở')
  p.parts.push(
    {id:'b1',type:plate,version:1,turn:0,positionMm:[-12,0,0]},
    {id:'r1',type:'resistor',version:1,turn:3,ohms:10000,positionMm:[0,0,0]},
    {id:'t1',type:thermistor,version:1,turn:3,setting:25,positionMm:[0,0,0]},
    {id:'m1',type:lightModule,version:1,turn:1,setting:50,positionMm:[-50,0,14]},
    {id:'v1',type:trimPot,version:1,turn:0,setting:50,positionMm:[24,0,0]})
  p.insertions=[['r1.1','b1.C2'],['r1.2','b1.C6'],['t1.1','b1.D6'],['t1.2','b1.D7']]
  p.wires=[link('w1','b1.A2','m1.V','#d83845'),link('w2','b1.A7','m1.GND','#21242e'),
    link('w3','b1.E2','v1.3','#d83845'),link('w4','b1.E7','v1.1','#21242e')]
  p.meter={...meterDefaults,volts:3.3,positive:'b1.B2',ground:'b1.B7',probe:'b1.A6'}
  return validate(p)
}
// Swap the two clips: the load keeps its polarity.
export function rectifierProject(){
  const p=blankProject('circuit','Cầu diode và ổn áp Zener')
  p.parts.push(
    {id:'b1',type:plate,version:1,turn:0,positionMm:[-12,0,0]},
    {id:'d1',type:bridgeRectifier,version:1,turn:0,positionMm:[26,0,0]},
    {id:'r1',type:'resistor',version:1,turn:3,ohms:100,positionMm:[0,0,0]},
    {id:'z1',type:zenerDiode,version:1,turn:3,positionMm:[0,0,0]},
    {id:'r2',type:'resistor',version:1,turn:3,ohms:1000,positionMm:[0,0,0]})
  p.insertions=[['r1.1','b1.G2'],['r1.2','b1.G6'],['z1.K','b1.H6'],['z1.A','b1.H10'],['r2.1','b1.F6'],['r2.2','b1.F10']]
  p.wires=[link('w1','d1.P','b1.J2','#d83845'),link('w2','d1.N','b1.J10','#21242e')]
  p.meter={...meterDefaults,volts:12,positive:'d1.AC1',ground:'d1.AC2',probe:'b1.J6'}
  return validate(p)
}

// Everything in the named catalogue except plates, supplies and bare contacts.
export const measurable=(p:Lab)=>p.parts.some(({type})=>type==='resistor'||!!hardwareFor(type)&&!isPlate(type)&&!Object.hasOwn(stateLabels,type))
// One reversible state per part. An unlisted part stays in its default state.
export const stateLabels:Record<string,string>={
  [tactileButton]:'Giữ',[spdtSwitch]:'Gạt sang chân 3',[reedSwitch]:'Đưa nam châm lại gần',
  [glassFuse]:'Cầu chì đã đứt',[usbSupply]:'Rút cáp USB'
}

// Vishay 29049: R/R25 = exp(A + B/T + C/T² + D/T³), T in kelvin.
export function thermistorOhms(celsius:number){
  const {ohms25,curve:[a,b,c,d]}=specs.ntc,t=celsius+273.15
  return ohms25*Math.exp(a+b/t+c/t**2+d/t**3)
}
export function ldrOhms(lux:number){
  const {ohms10,gamma,darkOhms}=specs.light.ldr
  return Math.min(darkOhms,ohms10*(lux/10)**-gamma)
}

export function terminals(p:Lab){
  return p.parts.flatMap(a=>spec(a).pins.map(pin=>a.id+'.'+pin.id))
}

// Clips are ideal virtual test points. They don't occupy a breadboard hole.
export function prepareMeter(p:Lab,m:Meter,active:string[]=[]){
  const unsupported=p.parts.find(a=>!isPlate(a.type)&&a.type!=='resistor'&&a.type!==tactileButton&&!hardwareFor(a.type))
  if(unsupported)throw new AnalogFault('MODEL',unsupported.id+' chưa có mô hình analog. Dùng bảng cắm, điện trở, B3F hoặc linh kiện có mã hãng.')
  const contacts=p.parts.filter(a=>a.type===tactileButton).flatMap(a=>contactPairs(a,active.includes(a.id)))
  const {nodeOf}=buildConnectivity(p,catalog,contacts)
  if(!validMeter(m,nodeOf))throw new AnalogFault('VALUE','Chọn đủ ba điểm đo và thông số trong giới hạn.')
  // Stable labels even when the project reorders its wires or fixed groups.
  const names=new Map<string,string>()
  for(const name of terminals(p).sort().reverse())names.set(nodeOf(name),name)
  for(const name of [m.probe,m.positive,m.ground])names.set(nodeOf(name),name)
  const node=(pin:string)=>names.get(nodeOf(pin))!
  const positive=node(m.positive),ground=node(m.ground),probe=node(m.probe)
  if(positive===ground)throw new AnalogFault('SHORT','Hai cực nguồn đang thông nhau.')
  const usb=p.parts.filter(a=>a.type===usbSupply&&!active.includes(a.id)).map(a=>({id:a.id,node:node(a.id+'.5V')}))
  for(const {id,node:vbus} of usb){
    if(node(id+'.GND')!==ground)throw new AnalogFault('REFERENCE',id+'.GND chưa nối với mốc 0 V.')
    if(vbus===ground)throw new AnalogFault('SHORT',id+' đang chập 5 V với GND.')
    if(vbus===positive&&m.volts!==specs.usb.ratings.volts)
      throw new AnalogFault('CONFLICT','Cực dương đang kẹp vào 5 V của '+id+'. Đặt 5 V hoặc dời cực dương.')
  }
  const rails=[...usb.map(u=>({node:u.node,volts:specs.usb.ratings.volts})),
    ...(usb.some(u=>u.node===positive)?[]:[{node:positive,volts:m.volts}])]
  const contactOhms:Record<string,number>={
    [spdtSwitch]:specs.spdt.contactOhms,[reedSwitch]:specs.reed.contactOhms,[glassFuse]:specs.fuse.coldOhms
  }
  const branches=p.parts.flatMap(({id,type,ohms,setting},index):Branch[]=>{
    const pin=(name:string)=>node(id+'.'+name)
    const level=setting??settings[type]?.initial
    const junction=(name:string,a:string,b:string,{points:[[i1,v1],[i2,v2]],leakOhms}:{points:number[][],leakOhms:number}):Branch=>{
      const slope=(v2-v1)/(i2-i1)
      return {kind:'diode',id:name,a,b,drop:v1-i1*slope,ohms:slope,leak:leakOhms}
    }
    if(Object.hasOwn(capacitors,type))return [{kind:'C',id,value:capacitors[type].farads,a:pin('1'),b:pin('2')}]
    if(type===coil)return [{kind:'L',id,value:specs.inductor.henries,a:pin('1'),b:id+'.(L)'},
      {kind:'R',id:id+'.RDC',value:specs.inductor.ohms,a:id+'.(L)',b:pin('2')}]
    if(type===zenerDiode){
      const {zener}=specs.zener
      return [{...junction(id,pin('A'),pin('K'),specs.zener),breakdown:zener.volts-zener.amps*zener.ohms,breakdownOhms:zener.ohms} as Branch]
    }
    if(Object.hasOwn(diodes,type))return [junction(id,pin('A'),pin('K'),diodes[type])]
    if(type===bridgeRectifier)return ([['D1','AC1','P'],['D2','AC2','P'],['D3','N','AC1'],['D4','N','AC2']] as const)
      .map(([name,a,b])=>junction(id+'.'+name,pin(a),pin(b),specs.bridge))
    if(type===thermistor)return [{kind:'R',id,value:thermistorOhms(level),a:pin('1'),b:pin('2')}]
    if(type===lightModule)return [{kind:'R',id:id+'.R1',value:specs.light.seriesOhms,a:pin('V'),b:pin('S')},
      {kind:'R',id:id+'.LDR',value:ldrOhms(level),a:pin('S'),b:pin('GND')}]
    if(type===trimPot){
      const {ohms:total,endOhms}=specs.trimmer,low=Math.min(Math.max(total*level/100,endOhms),total-endOhms)
      return [{kind:'R',id:id+'.12',value:low,a:pin('1'),b:pin('2')},{kind:'R',id:id+'.23',value:total-low,a:pin('2'),b:pin('3')}]
    }
    if(type==='resistor')return [{kind:'R',id,value:ohms!,a:pin('1'),b:pin('2')}]
    if(Object.hasOwn(contactOhms,type))return contactPairs(p.parts[index],active.includes(id))
      .map(([a,b])=>({kind:'R',id,value:contactOhms[type],a:node(a),b:node(b)}))
    if(type===dividerModule){
      const {topOhms,bottomOhms,led}=specs.divider
      return [{kind:'R',id:id+'.R2',value:topOhms,a:pin('IN'),b:pin('S')},{kind:'R',id:id+'.R1',value:bottomOhms,a:pin('S'),b:pin('GND')},
        {kind:'diode',id:id+'.LED',drop:led.drop,ohms:led.dynamicOhms,a:pin('IN'),b:id+'.(LED)'},
        {kind:'R',id:id+'.R3',value:led.ohms,a:id+'.(LED)',b:pin('GND')}]
    }
    if(type===levelShifter){
      if(pin('GND_L')!==ground)throw new AnalogFault('REFERENCE',id+'.GND chưa nối với mốc 0 V.')
      for(const side of ['LV','HV'])if(!rails.some(r=>r.node===pin(side)))
        throw new AnalogFault('SUPPLY',id+'.'+side+' chưa có nguồn. Nối trực tiếp với USB hoặc cực dương.')
      const {pullUpOhms:value,mosfet}=specs.shifter
      return [1,2,3,4].flatMap((n):Branch[]=>{
        const lv=pin('LV'+n),hv=pin('HV'+n),name=id+'.'+n
        return [{kind:'R',id:name+'.RL',value,a:pin('LV'),b:lv},{kind:'R',id:name+'.RH',value,a:pin('HV'),b:hv},
          {kind:'nmos',id:name+'.Q',gate:pin('LV'),drop:mosfet.threshold,ohms:mosfet.ohms,a:hv,b:lv},
          {kind:'diode',id:name+'.D',drop:mosfet.bodyDrop,ohms:mosfet.ohms,a:lv,b:hv}]
      })
    }
    return []
  })
  // An idle open-drain line has no DC path to ground, and that is not a fault.
  const shifting=branches.some(e=>e.kind==='nmos')
  const supports=(id:string)=>branches.some(e=>e.a===id||e.b===id)
  if(!shifting&&(!supports(positive)||!supports(ground)))throw new AnalogFault('OPEN','Nguồn chưa nối đủ hai đầu vào mạng điện trở.')
  if(!supports(probe))throw new AnalogFault('PROBE','Đầu đo đang ở một nút không có linh kiện đo được.')
  const reached=new Set([positive])
  for(let i=0;i<branches.length;i++){
    const before=reached.size
    for(const e of branches)if(reached.has(e.a)||reached.has(e.b)){reached.add(e.a);reached.add(e.b)}
    if(before===reached.size)break
  }
  if(!shifting&&!reached.has(ground))throw new AnalogFault('OPEN','Không có đường qua điện trở giữa hai cực nguồn.')
  if(m.load!=='none'){
    if(probe===ground||probe===positive)throw new AnalogFault('LOAD','Chọn nút đo ở giữa mạng để mắc tải thử.')
    const ends={id:'@load',a:probe,b:ground}
    if(m.load==='C'||m.load==='L')branches.push({...ends,kind:m.load,value:m.load==='C'?m.microfarads*1e-6:m.millihenry*.001})
    else branches.push({...ends,kind:'diode',drop:m.threshold,ohms:m.onOhms,...(m.load==='zener'?
      {a:ground,b:probe,breakdown:m.threshold}:{})})
  }
  const dynamic=branches.some(e=>e.kind==='C'||e.kind==='L')
  function step(previous?:Sample,enabled=true){
    return analyze({ground,rails:rails.map(r=>({...r,volts:enabled?r.volts:0})),branches},dynamic?m.stepUs:0,previous)
  }
  const amps=(s:Sample,id:string)=>Math.abs(s.amps[id]??0)
  // Steady current only. Below 210% the datasheet gives no maximum opening time.
  function blown(s:Sample){
    return dynamic?[]:p.parts.filter(a=>a.type===glassFuse&&amps(s,a.id)>=specs.fuse.opens*specs.fuse.ratings.amps).map(a=>a.id)
  }
  function warnings(s:Sample){
    const notes:string[]=[]
    const over=(id:string,value:number,limit:number,unit:string)=>{
      if(value>limit)notes.push(id+' vượt định mức '+limit+' '+unit+' (đang '+(+value.toPrecision(3))+' '+unit+').')
    }
    for(const {id,node} of usb)over(id,s.injections[node],specs.usb.ratings.amps,'A')
    for(const {id,type} of p.parts){
      const {spdt,reed,fuse,inductor,zener,bridge,ntc,trimmer,light}=specs
      const across=(a:string,b:string)=>s.volts[node(id+'.'+a)]-s.volts[node(id+'.'+b)]
      if(Object.hasOwn(capacitors,type))over(id,Math.abs(across('1','2')),capacitors[type].ratings.volts,'V')
      if(type===polarCapacitor&&across('1','2')<-.01)notes.push(id+' đang ngược cực. Tụ hóa thật có thể phồng hoặc nổ.')
      if(type===coil){
        over(id,amps(s,id),inductor.ratings.amps,'A')
        if(amps(s,id)>inductor.ratings.saturation)notes.push(id+' vượt dòng bão hòa, điện cảm thật giảm hơn 10%.')
      }
      if(type===zenerDiode){
        over(id,-s.amps[id],zener.ratings.amps,'A')
        over(id,s.watts[id],zener.ratings.watts,'W')
        if(-s.amps[id]>1e-4&&-s.amps[id]<zener.zener.knee)notes.push(id+' dưới 5 mA, điện áp ổn áp thật thấp hơn kết quả này.')
      }else if(Object.hasOwn(diodes,type))over(id,s.amps[id],diodes[type].ratings.amps,'A')
      if(type===bridgeRectifier)over(id,amps(s,id+'.D1')+amps(s,id+'.D2'),bridge.ratings.amps,'A')
      if(type===thermistor)over(id,s.watts[id],ntc.ratings.watts,'W')
      if(type===trimPot)for(const half of ['12','23'])
        over(id+'.'+half,amps(s,id+'.'+half),+Math.sqrt(trimmer.ratings.watts/trimmer.ohms).toPrecision(2),'A')
      if(type===lightModule)over(id,across('V','GND'),light.ratings.volts,'V')
      if(type===spdtSwitch)over(id,amps(s,id),spdt.ratings.amps,'A')
      if(type===reedSwitch)over(id,amps(s,id),reed.ratings.amps,'A')
      if(type===glassFuse){
        over(id,amps(s,id),fuse.ratings.amps,'A')
        if(dynamic&&amps(s,id)>fuse.ratings.amps)notes.push(id+' chưa tính thời gian đứt trong phép đo quá độ.')
        else if(amps(s,id)>fuse.holds*fuse.ratings.amps&&!blown(s).includes(id))
          notes.push(id+' nằm giữa 150% và 210%, tài liệu không cho biết khi nào đứt.')
      }
      if(type===levelShifter&&s.volts[node(id+'.LV')]>s.volts[node(id+'.HV')])notes.push(id+' cần LV không cao hơn HV.')
    }
    return notes
  }
  return {branches,ground,positive,probe,dynamic,step,blown,warnings}
}
