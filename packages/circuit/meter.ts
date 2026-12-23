import {blankProject,catalog,plate,spec,tactileButton,validate,type Lab} from '../model/lab.ts'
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

export function terminals(p:Lab){
  return p.parts.flatMap(a=>spec(a).pins.map(pin=>a.id+'.'+pin.id))
}

// Clips are ideal virtual test points. They don't occupy a breadboard hole.
export function prepareMeter(p:Lab,m:Meter,closed:string[]=[]){
  const unsupported=p.parts.find(a=>![plate,tactileButton,'resistor'].includes(a.type))
  if(unsupported)throw new AnalogFault('MODEL',unsupported.id+' chưa có mô hình analog. Dùng bảng mini, điện trở và B3F.')
  const contacts=p.parts.filter(a=>a.type===tactileButton&&closed.includes(a.id))
    .map((a):[string,string]=>[a.id+'.1',a.id+'.3'])
  const {nodeOf}=buildConnectivity(p,catalog,contacts)
  if(!validMeter(m,nodeOf))throw new AnalogFault('VALUE','Chọn đủ ba điểm đo và thông số trong giới hạn.')
  // Stable labels even when the project reorders its wires or fixed groups.
  const names=new Map<string,string>()
  for(const name of terminals(p).sort().reverse())names.set(nodeOf(name),name)
  for(const name of [m.probe,m.positive,m.ground])names.set(nodeOf(name),name)
  const node=(pin:string)=>names.get(nodeOf(pin))!
  const positive=node(m.positive),ground=node(m.ground),probe=node(m.probe)
  if(positive===ground)throw new AnalogFault('SHORT','Hai cực nguồn đang thông nhau.')
  const branches:Branch[]=p.parts.filter(a=>a.type==='resistor').map(a=>({
    kind:'R',id:a.id,value:a.ohms!,a:node(a.id+'.1'),b:node(a.id+'.2')
  }))
  const supports=(id:string)=>branches.some(e=>e.a===id||e.b===id)
  if(!supports(positive)||!supports(ground))throw new AnalogFault('OPEN','Nguồn chưa nối đủ hai đầu vào mạng điện trở.')
  if(!supports(probe))throw new AnalogFault('PROBE','Đầu đo đang ở một nút không có điện trở.')
  const reached=new Set([positive])
  for(let i=0;i<branches.length;i++){
    const before=reached.size
    for(const e of branches)if(reached.has(e.a)||reached.has(e.b)){reached.add(e.a);reached.add(e.b)}
    if(before===reached.size)break
  }
  if(!reached.has(ground))throw new AnalogFault('OPEN','Không có đường qua điện trở giữa hai cực nguồn.')
  if(m.load!=='none'){
    if(probe===ground||probe===positive)throw new AnalogFault('LOAD','Chọn nút đo ở giữa mạng để mắc tải thử.')
    const ends={id:'@load',a:probe,b:ground}
    if(m.load==='C'||m.load==='L')branches.push({...ends,kind:m.load,value:m.load==='C'?m.microfarads*1e-6:m.millihenry*.001})
    else branches.push({...ends,kind:'diode',drop:m.threshold,ohms:m.onOhms,...(m.load==='zener'?
      {a:ground,b:probe,breakdown:m.threshold}:{})})
  }
  const dynamic=m.load==='C'||m.load==='L'
  function step(previous?:Sample,enabled=true){
    return analyze({ground,rails:[{node:positive,volts:enabled?m.volts:0}],branches},dynamic?m.stepUs:0,previous)
  }
  return {branches,ground,positive,probe,dynamic,step}
}
