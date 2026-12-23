import test from 'node:test'
import assert from 'node:assert/strict'
import {analyze} from '../../packages/circuit/analog.ts'
import {circuit} from '../../packages/circuit/digital.ts'
import {buildConnectivity} from '../../packages/circuit/connectivity.ts'
import {batteryProject,buckProject,chargeProject,isolationProject,transistorProject,dividerModuleProject,fuseProject,ldrOhms,prepareMeter,rectifierProject,sensorProject,shifterProject,thermistorOhms} from '../../packages/circuit/meter.ts'
import type {Sample} from '../../packages/circuit/analog.ts'
import {fullPlate,glassFuse,hardware,levelShifter,reedSwitch,spdtSwitch} from '../../packages/catalog/hardware.ts'
import {blankProject,board,catalog,validate,type Lab} from '../../packages/model/lab.ts'
import {place,placementIssue,removePart} from '../../packages/assembly-engine/place.ts'
import {anchors,local,pose,world} from '../../packages/scene-3d/layout.ts'
import {inventory} from '../../packages/model/inventory.ts'

const near=(v:number,target:number,tolerance=1e-9)=>assert.ok(Math.abs(v-target)<=tolerance,v+' vs '+target)
function volts(p:Lab,active:string[]=[],change={}){
  const c=prepareMeter(p,{...p.meter!,...change},active)
  const s=c.step()
  assert.ok(s.residual<=1e-10)
  return s.volts[c.probe]
}

test('Dự án mẫu đặt không va chạm, lưu mở giữ nguyên và BOM đủ mã',()=>{
  for(const p of [shifterProject(),dividerModuleProject(),fuseProject(),chargeProject(),sensorProject(),rectifierProject(),transistorProject(),isolationProject(),batteryProject(),buckProject()]){
    for(const part of p.parts)assert.equal(placementIssue(p,part.id),undefined,part.id)
    assert.deepEqual(validate(JSON.parse(JSON.stringify(p))),p)
    for(const part of p.parts)assert.ok(inventory(p).includes(','+part.type))
  }
})
test('Chuyển mức hai chiều theo từng miền nguồn',()=>{
  const p=shifterProject()
  const low={probe:'v1.LV1'},high={probe:'v1.HV1'}
  near(volts(p,[],low),3.3);near(volts(p,[],high),5)
  // One 10 kΩ pull-up through the 6 Ω channel into a hard 0 V.
  near(volts(p,['s1'],high),5*6/10006);near(volts(p,['s1'],low),0)
  near(volts(p,['s2'],low),3.3*6/10006);near(volts(p,['s2'],high),0)
  // The other channels keep their levels.
  near(volts(p,['s1'],{probe:'v1.LV2'}),3.3);near(volts(p,['s1'],{probe:'v1.HV2'}),5)
  near(volts(p,['s1'],{...high,volts:1.8}),5*6/10006)
  // Gate below threshold: only the body diode conducts, LV1 stays near 0.8 V.
  near(volts(p,['s2'],{...low,volts:1.2}),.8+.4*6/10006)
})
test('Chuyển mức báo thiếu nguồn, thiếu mốc chung, chập và LV cao hơn HV',()=>{
  const p=shifterProject()
  assert.throws(()=>volts(p,['usb1']),/SUPPLY.*HV/)
  assert.throws(()=>volts({...p,wires:p.wires.filter(w=>w.id!=='w3')}),/REFERENCE.*v1/)
  assert.throws(()=>volts({...p,wires:p.wires.filter(w=>w.id!=='w2')}),/REFERENCE.*usb1/)
  assert.throws(()=>volts(p,[],{positive:'usb1.5V'}),/CONFLICT/)
  const c=prepareMeter(p,{...p.meter!,volts:12})
  assert.match(c.warnings(c.step()).join(),/LV không cao hơn HV/)
  assert.throws(()=>analyze({ground:'g',rails:[{node:'p',volts:5}],branches:[
    {kind:'R',id:'r',a:'p',b:'g',value:1},{kind:'nmos',id:'q',gate:'x',drop:1,ohms:1,a:'p',b:'g'}]}),/FLOATING/)
})
test('DFR0051 cho 1/5 ngõ vào và đổi theo tải ngoài',()=>{
  const p=dividerModuleProject()
  for(const v of [0,1,5,12,24])near(volts(p,[],{volts:v}),v/5)
  p.parts.push({id:'r1',type:'resistor',version:1,turn:0,ohms:7500,positionMm:[40,0,0]})
  p.wires.push({id:'w1',from:'m1.S',to:'r1.1',color:'#000000'},{id:'w2',from:'m1.GND',to:'r1.2',color:'#000000'})
  near(volts(p,[]),12*3750/33750)
  assert.throws(()=>volts(p,[],{probe:'m1.NC'}),/PROBE/)
  assert.throws(()=>volts(p,[],{positive:'m1.GND'}),/SHORT/)
})
test('Cầu chì, công tắc gạt và công tắc từ trong mạch DC',()=>{
  const p=fuseProject(),r1=p.parts.find(a=>a.id==='r1')!
  const loop=(ohms:number)=>5*ohms/(ohms+.02+.0964)
  const run=(active:string[],ohms=100,change={})=>{
    r1.ohms=ohms
    const c=prepareMeter(p,{...p.meter!,...change},active),s=c.step()
    return {c,s,blown:c.blown(s),notes:c.warnings(s).join()}
  }
  assert.throws(()=>run([]),/OPEN/)
  const ok=run(['s1'])
  near(ok.s.volts[ok.c.probe],loop(100));assert.deepEqual(ok.blown,[]);assert.equal(ok.notes,'')
  near(run(['k1'],100,{probe:'b1.F40'}).s.amps.r2,5/1000.12)
  // 210% opens, the 150-210% band has no stated maximum, 150% holds.
  assert.deepEqual(run(['s1'],2.2).blown,['f1'])
  const middle=run(['s1'],2.7)
  assert.deepEqual(middle.blown,[]);assert.match(middle.notes,/150% và 210%/)
  assert.doesNotMatch(run(['s1'],4).notes,/150%/)
  assert.throws(()=>run(['s1','f1'],2),/OPEN/)
  assert.deepEqual(run(['s1'],2,{load:'C',probe:'b1.F32'}).blown,[])
  near(run(['s1'],100).s.volts[ok.c.probe],loop(100))
})
test('BB830 đủ 830 lỗ, 130 nhóm, tọa độ riêng và thanh nguồn thông suốt',()=>{
  const part=hardware.find(m=>m.type===fullPlate)!
  assert.equal(part.pins.length,830)
  assert.equal(part.internalGroups.length,130)
  assert.equal(new Set(part.internalGroups.flat()).size,830)
  const at=(id:string)=>local(fullPlate,id)
  assert.equal(new Set(part.pins.map(p=>at(p.id).join())).size,830)
  for(const {id} of part.pins){
    const [x,,z]=at(id)
    assert.ok(Math.abs(x)<part.body[0]/2&&Math.abs(z)<part.body[1]/2,id)
  }
  near(at('F1')[0]-at('E1')[0],7.62);near(at('LP6')[2]-at('LP5')[2],5.08);near(at('LP2')[2]-at('LP1')[2],2.54)
  const {connected}=buildConnectivity(fuseProject(),catalog)
  assert.ok(connected('b1.RP1','b1.RP50')&&!connected('b1.RP1','b1.LP1')&&!connected('b1.RP1','b1.RN1'))
  assert.ok(connected('b1.A63','b1.E63')&&!connected('b1.E63','b1.F63')&&!connected('b1.A62','b1.A63'))
})
test('Điện trở bắt dính trên BB830 tới hàng 63, tháo bảng trả lại linh kiện',()=>{
  const p=blankProject('circuit','bb')
  p.parts.push({id:'b1',type:fullPlate,version:1,turn:0,positionMm:[0,0,0]})
  const [x,,z]=local(fullPlate,'C59')
  const r={id:'r1',type:'resistor',version:1,turn:0,ohms:330,positionMm:[0,0,0] as [number,number,number]}
  const next=place(p,r,[x,0,z+5.08])
  assert.deepEqual(next.insertions,[['r1.1','b1.C59'],['r1.2','b1.C63']])
  assert.equal(anchors(validate(next)).get('r1.2')![1],8.5)
  assert.deepEqual(removePart(next,next.parts[0]).insertions,[])
})
test('ESP32 đọc công tắc gạt và công tắc từ, cầu chì luôn thông, giống nhau ở hai engine',()=>{
  const p=blankProject('circuit','gpio')
  const add=(id:string,type:string,x:number)=>p.parts.push({id,type,version:1,turn:0,positionMm:[x,0,0],...(type===board?{power:'virtual-usb'}:{})})
  add('u1',board,0);add('s1',spdtSwitch,40);add('f1',glassFuse,70);add('k1',reedSwitch,100)
  p.program.boardId='u1'
  const wire=(from:string,to:string)=>p.wires.push({id:'w'+p.wires.length,from,to,color:'#000000'})
  wire('u1.J2-14','s1.1');wire('u1.J2-1','f1.1');wire('f1.2','s1.3');wire('s1.2','u1.J2-5')
  wire('u1.J3-1','k1.1');wire('k1.2','u1.J2-9')
  const sim=circuit(validate(p))
  assert.equal(sim.read(34),0)
  sim.setButtons(1);assert.equal(sim.read(34),1)
  sim.setButtons(0);assert.equal(sim.read(34),0)
  assert.throws(()=>sim.read(25),/thả nổi/)
  sim.setButtons(2);assert.equal(sim.read(25),0)
  // A named part moves the board onto the analogue engine, same answers.
  add('t1','bourns-3362p-103',130)
  const full=circuit(validate(p))
  assert.equal(full.read(34),0);full.setButtons(1);assert.equal(full.read(34),1)
  assert.throws(()=>full.read(25),/thả nổi/);full.setButtons(2);assert.equal(full.read(25),0)
  add('v1',levelShifter,160)
  assert.match(circuit(p).errors.join(),/v1.GND chưa nối/)
})

// One part in series with r1 between the clips, probed at their junction.
function series(type:string,first:string,second:string,ohms:number,change={}){
  const p=blankProject('circuit','series')
  p.parts.push({id:'r1',type:'resistor',version:1,turn:0,ohms,positionMm:[0,0,0]},{id:'x1',type,version:1,turn:0,positionMm:[40,0,0]})
  p.wires.push({id:'w1',from:'r1.2',to:'x1.'+first,color:'#000000'})
  p.meter={...dividerModuleProject().meter!,volts:5,positive:'r1.1',ground:'x1.'+second,probe:'r1.2',...change}
  return validate(p)
}
const circuitOf=(p:Lab,active:string[]=[])=>prepareMeter(p,p.meter!,active)
test('NTC khớp bảng Vishay trang 10, LDR theo hai điểm chuẩn, biến trở chia tỷ lệ',()=>{
  for(const [t,r] of [[-40,332094],[-20,96358],[0,32554],[25,10000],[50,3605],[85,1070],[100,677.3],[125,338.7]])
    assert.ok(Math.abs(thermistorOhms(t)/r-1)<.001,t+' °C')
  near(ldrOhms(10),15000);near(ldrOhms(100),15000/10**.6,1e-6);assert.equal(ldrOhms(1e-6),1e6)
  const p=sensorProject()
  const at=(id:string,setting:number,probe:string)=>volts({...p,parts:p.parts.map(a=>a.id===id?{...a,setting}:a)},[],{probe})
  near(at('t1',50,'b1.A6'),3.3*thermistorOhms(50)/(10000+thermistorOhms(50)))
  assert.ok(at('m1',100,'m1.S')<at('m1',10,'m1.S'))
  near(at('m1',10,'m1.S'),3.3*15/25)
  near(at('v1',25,'v1.2'),.825);near(at('v1',0,'v1.2'),.033);near(at('v1',100,'v1.2'),3.267)
  for(const setting of [-41,126,NaN])assert.throws(()=>validate({...p,parts:p.parts.map(a=>a.id==='t1'?{...a,setting}:a)}),/ngoài miền/)
  assert.throws(()=>validate({...p,parts:p.parts.map(a=>a.id==='r1'?{...a,setting:1}:a)}),/ngoài miền/)
})
test('Tụ và cuộn cảm đúng hằng số thời gian, xả qua nút, cảnh báo quá áp và ngược cực',()=>{
  for(const [type,ohms,tau] of [['vishay-k104k15x7r',1000,1e-4],['nichicon-uvr1c331mpd',1000,.33]] as const){
    const p=series(type,'1','2',ohms,{stepUs:tau*1e6/100}),c=circuitOf(p)
    let s:Sample|undefined
    for(let i=0;i<100;i++)s=c.step(s)
    near(s!.volts[c.probe]/5,1-Math.exp(-1),.002)
  }
  const coil=circuitOf(series('bourns-rlb0914-102kl','1','2',98,{stepUs:1}))
  let s:Sample|undefined
  for(let i=0;i<10;i++)s=coil.step(s)
  near(s!.amps.x1/(5/100.1),1-Math.exp(-1.001),.02)
  for(let i=0;i<300;i++)s=coil.step(s)
  near(s!.volts[coil.probe],5*2.1/100.1,1e-6)
  const p=chargeProject(),charge=circuitOf(p),drain=circuitOf(p,['s1'])
  let v:Sample|undefined
  for(let i=0;i<999;i++)v=charge.step(v)
  near(v!.volts[charge.probe],5,1e-4)
  let held:Sample|undefined
  for(let i=0;i<999;i++)held=drain.step(held)
  near(held!.volts[drain.probe],5*220/1220,1e-4)
  const high=circuitOf({...p,meter:{...p.meter!,volts:24}})
  let w:Sample|undefined
  for(let i=0;i<300;i++)w=high.step(w)
  assert.match(high.warnings(w!).join(),/c1 vượt định mức 16 V/)
  const back=circuitOf(series('nichicon-uvr1c331mpd','2','1',1000,{stepUs:5000}))
  assert.match(back.warnings(back.step(back.step())).join(),/ngược cực/)
})
test('Diode đi qua điểm trên đồ thị, chặn ngược, chỉ còn dòng rò và báo quá dòng',()=>{
  // Supply chosen so that the datasheet point itself is the solution.
  for(const [type,i,v,leak] of [['vishay-1n4148',.01,.73,8e8],['vishay-1n4148',.1,.87,8e8],['vishay-1n4007',.1,.74,2e8],['vishay-1n4007',1,.91,2e8]] as const){
    const ohms=i===1?10:100,c=circuitOf(series(type,'A','K',ohms,{volts:v+i*ohms})),s=c.step()
    near(s.volts[c.probe],v);near(s.amps.x1,i)
    const off=circuitOf(series(type,'K','A',ohms)).step()
    near(off.amps.x1,-5/(leak+ohms),1e-15)
  }
  const hot=circuitOf(series('vishay-1n4148','A','K',10))
  assert.match(hot.warnings(hot.step()).join(),/x1 vượt định mức 0.15 A/)
})
test('Zener giữ áp quanh 5,1 V tại 49 mA, ngừng khi thiếu áp, cầu diode giữ chiều tải',()=>{
  const z=circuitOf(series('vishay-1n4733a','K','A',100,{volts:10})),s=z.step()
  near(s.volts[z.probe],5.1,.001);near(s.amps.x1,-.049,1e-4)
  const weak=circuitOf(series('vishay-1n4733a','K','A',100,{volts:4})).step()
  near(weak.amps.x1,-4/100100)
  const over=circuitOf(series('vishay-1n4733a','K','A',10,{volts:24}))
  assert.match(over.warnings(over.step()).join(),/x1 vượt định mức/)
  const p=rectifierProject(),m=p.meter!
  const load=(change:object)=>{
    const c=prepareMeter(p,{...m,...change}),x=c.step()
    return {drop:x.amps.r2*1000,x}
  }
  const plus=load({}),minus=load({positive:m.ground,ground:m.positive})
  near(plus.drop,minus.drop);assert.ok(plus.drop>5&&plus.drop<5.15)
  assert.ok(plus.x.amps['d1.D1']>.05&&Math.abs(plus.x.amps['d1.D2'])<1e-6)
  assert.ok(minus.x.amps['d1.D2']>.05&&Math.abs(minus.x.amps['d1.D1'])<1e-6)
  near(load({volts:0}).drop,0)
  assert.ok(load({volts:24}).drop-plus.drop<.9)
})
test('Linh kiện hai chân bắt dính đúng số lỗ và rút ra',()=>{
  const p=blankProject('circuit','snap')
  p.parts.push({id:'b1',type:'breadboard-mini',version:1,turn:0,positionMm:[0,0,0]})
  for(const part of hardware.filter(m=>m.leads)){
    const {gap}=part.leads!,[x,,z]=local('breadboard-mini','C5')
    const next=place(p,{id:'x1',type:part.type,version:1,turn:0,positionMm:[0,0,0]},[x,0,z+gap*1.27])
    const [a,b]=part.pins.map(pin=>'x1.'+pin.id)
    assert.deepEqual(validate(next).insertions,[[a,'b1.C5'],[b,'b1.C'+(5+gap)]],part.type)
    assert.equal(placementIssue(next,'x1'),undefined,part.type)
    const loose=removePart(next,next.parts[0])
    assert.deepEqual(loose.insertions,[]);assert.ok(Math.abs(loose.parts[0].positionMm[0]-x)<1e-9)
  }
})

// Load r1 between two nodes, plus free wires. Every clip is a named terminal.
function bench(parts:[string,string,number?][],wires:[string,string][],meter:object){
  const p=blankProject('circuit','bench')
  parts.forEach(([id,type,value],i)=>p.parts.push({id,type,version:1,turn:0,positionMm:[i*70-140,0,0],
    ...(type==='resistor'?{ohms:value!}:value===undefined?{}:{setting:value})}))
  p.wires=wires.map(([from,to],i)=>({id:'w'+i,from,to,color:'#000000'}))
  p.meter={...dividerModuleProject().meter!,...meter}
  return validate(p)
}
test('NPN bão hòa, khuếch đại theo hFE và tắt',()=>{
  const p=transistorProject(),r2=p.parts.find(a=>a.id==='r2')!
  near(volts(p,[]),5-100*5/(6e9+100),1e-9)
  const on=circuitOf(p,['s1']),s=on.step()
  near(s.amps.q1,5/102);near(s.volts[on.probe],2*5/102);assert.deepEqual(on.warnings(s),[])
  r2.ohms=10000
  // Base node by hand: (5−v)/10k = v/10k + (v−0.65)/13.
  const v=(5/1e4+.65/13)/(2/1e4+1/13),ib=(v-.65)/13
  const a=circuitOf(p,['s1']).step()
  near(a.amps.q1,100*ib,1e-9);assert.ok(a.volts['b1.C6']>1&&a.volts['b1.C6']<2)
  r2.ohms=100000
  assert.ok(circuitOf(p,['s1']).step().amps.q1<1e-8)
})
test('PNP đóng phía dương, MOSFET N và P theo điện áp cổng, cổng thả nổi báo lỗi',()=>{
  const pnp=(to:'r1.2'|'q1.E')=>bench([['b1','breadboard-mini'],['q1','onsemi-2n3906'],['r1','resistor',470],['r2','resistor',4700]],
    [['q1.E','b1.A1'],['q1.C','r1.1'],['r1.2','b1.A2'],['q1.B','r2.1'],['r2.2',to==='r1.2'?'b1.B2':'b1.B1']],
    {volts:5,positive:'b1.C1',ground:'b1.C2',probe:'q1.C'})
  near(volts(pnp('r1.2')),470*(5-.2125)/(470+3.75));assert.ok(volts(pnp('q1.E'))<1e-4)
  const mos=(type:string,gate:number,supply:number)=>{
    const high=type==='onsemi-fqp27p06'
    // The gate sits on a stiff divider so its voltage is known.
    const p=bench([['b1','breadboard-mini'],['q1',type],['r1','resistor',100],['r2','resistor',1+Math.round(1000*(supply-gate))],['r3','resistor',1+Math.round(1000*gate)]],
      [['r2.1','b1.A1'],['r2.2','b1.A3'],['r3.1','b1.B3'],['r3.2','b1.A2'],['q1.G','b1.C3'],
        ['q1.S',high?'b1.B1':'b1.B2'],['q1.D','r1.1'],['r1.2',high?'b1.C2':'b1.C1']],
      {volts:supply,positive:'b1.D1',ground:'b1.D2',probe:'q1.D'})
    const c=circuitOf(p),s=c.step()
    return {amps:Math.abs(s.amps.r1),notes:c.warnings(s).join()}
  }
  near(mos('infineon-irlz44n',5,5).amps,5/100.035,1e-9)
  const logic=mos('infineon-irlz44n',3.3,5)
  near(logic.amps,5/100.035,1e-9);assert.match(logic.notes,/dưới mức 4 V/)
  assert.ok(mos('infineon-irlz44n',1,5).amps<1e-5)
  near(mos('onsemi-fqp27p06',0,12).amps,12/100.07,1e-9);assert.ok(mos('onsemi-fqp27p06',12,12).amps<1e-5)
  assert.ok(mos('onsemi-fqp27p06',2,5).amps<1e-5)
  const open=bench([['q1','infineon-irlz44n'],['r1','resistor',100]],[['r1.2','q1.D']],{volts:5,positive:'r1.1',ground:'q1.S',probe:'q1.D'})
  assert.throws(()=>volts(open),/FLOATING.*q1.G/)
})
test('Cách ly quang không có dòng qua mốc riêng, mất nguồn phụ thì mất mốc',()=>{
  const p=isolationProject()
  near(volts(p),4.2,1e-3)
  const c=circuitOf(p,['s1']),s=c.step()
  near(s.amps['u1.IN'],(3.3-1.1)/335,1e-6)
  near(s.volts[c.probe],.05+50*(4.2-.05)/(10000+50+.065),1e-6)
  assert.ok(Math.abs(s.injections['b1.F7'])<1e-12)
  assert.match(c.warnings(s).join(),/cách ly/)
  assert.throws(()=>volts(p,['s1','v1']),/FLOATING/)
  // A weak LED current limits the output through the 50% transfer ratio.
  p.parts.find(a=>a.id==='r1')!.ohms=33000
  const weak=circuitOf(p,['s1']).step()
  near(weak.amps.u1,.5*weak.amps['u1.IN'],1e-7)
})
test('Pin theo mức nạp, nối tiếp, tháo pin và nạp ngược',()=>{
  const one=(type:string,setting:number,ohms=10)=>{
    const p=bench([['v1',type,setting],['r1','resistor',ohms]],[['v1.P','r1.1'],['v1.N','r1.2']],{positive:'v1.P',ground:'v1.N',probe:'r1.1'})
    return {p,c:circuitOf(p),s:circuitOf(p).step()}
  }
  for(const [type,level,emf,r] of [['duracell-mn1500',100,1.6,.12],['duracell-mn1500',50,1.27,.29],['duracell-mn1500',80,1.345,.185],['panasonic-ncr18650b',100,4.2,.065],['adafruit-258',75,3.95,.15]] as const){
    const {c,s}=one(type,level)
    near(s.volts[c.probe],emf*10/(10+r));near(c.supplied(s),emf/(10+r))
  }
  const heavy=one('adafruit-258',100,1)
  assert.match(heavy.c.warnings(heavy.s).join(),/v1 vượt định mức 1.2 A/)
  assert.throws(()=>volts(one('duracell-mn1500',100).p,['v1']),/NO_SOURCE/)
  assert.throws(()=>one('duracell-mn1500',2),/ngoài miền/)
  const pair=(flip:boolean)=>bench([['v1','duracell-mn1500',100],['v2','duracell-mn1500',100],['r1','resistor',10]],
    [['v1.P',flip?'v2.P':'v2.N'],[flip?'v2.N':'v2.P','r1.1'],['v1.N','r1.2']],{positive:'v2.P',ground:'v1.N',probe:'r1.1'})
  near(volts(pair(false)),3.2*10/10.24);near(volts(pair(true)),0,1e-9)
  const back=bench([['v1','duracell-mn1500',100],['r1','resistor',10]],[['r1.2','v1.P']],{positive:'r1.1',ground:'v1.N',probe:'v1.P'})
  assert.match(circuitOf(back).warnings(circuitOf(back).step()).join(),/nạp ngược/)
})
test('LDO, tăng áp và hạ áp giữ công suất, báo ngoài miền và quá tải',()=>{
  const ldo=(input:number,ohms:number)=>{
    const p=bench([['b1','breadboard-mini'],['u1','st-ld1117v33'],['r1','resistor',ohms]],[['u1.GND','b1.A1'],['r1.2','b1.B1'],['u1.OUT','r1.1']],
      {volts:input,positive:'u1.IN',ground:'b1.C1',probe:'r1.1'})
    return {c:circuitOf(p),s:circuitOf(p).step()}
  }
  const good=ldo(5,33);near(good.s.volts[good.c.probe],3.3*33/33.0125)
  const low=ldo(4,33);near(low.s.volts[low.c.probe],(4-.986)*33/33.143)
  const hot=ldo(12,10);assert.match(hot.c.warnings(hot.s).join(),/u1 vượt định mức 2 W/)
  assert.throws(()=>ldo(16,33),/DOMAIN/)
  const buck=buckProject(),step=circuitOf(buck).step()
  near(step.injections['m1.INP']*12*.73,step.volts['m1.OUTP']**2/10,1e-9)
  assert.throws(()=>volts(buck,[],{volts:6}),/DOMAIN.*6.5/)
  const p=batteryProject()
  const run=(setting:number)=>{
    const q={...p,parts:p.parts.map(a=>a.id==='v1'?{...a,setting}:a)},c=circuitOf(q),s=c.step()
    return {v:s.volts[c.probe],supply:c.supplied(s),s}
  }
  const full=run(100),empty=run(10)
  near(full.v,empty.v,1e-6);assert.ok(empty.supply>full.supply*1.2)
  const input=full.s.watts['m1.IN'],output=-full.s.watts.m1
  assert.ok(output/input>.95&&output/input<.96,output/input+'')
  const off=structuredClone(p)
  off.wires.push({id:'w9',from:'m1.EN',to:'b1.E8',color:'#000000'})
  assert.ok(Math.abs(volts(off))<1e-6)
})
test('Linh kiện nhiều chân cắm đủ chân trên hàng riêng, đi theo bảng khi kéo và xoay',()=>{
  const rigid=hardware.filter(m=>m.plug!==undefined)
  assert.equal(rigid.length,21)
  for(const {type,pins} of rigid)for(const turn of [0,1]){
    const p=blankProject('circuit','rigid')
    p.parts.push({id:'b1',type:'breadboard-mini',version:1,turn,positionMm:[10,0,-5]})
    // Two-row packages straddle the trench, the others sit on one side of it.
    const rows=new Set(pins.map(pin=>local(type,pin.id)[type==='onsemi-df04m'?0:2])).size
    const drop:[number,number,number]=pins.length>=4?[0,0,rows%2?0:1.27]:[-6.35,0,0]
    const next=place(p,{id:'x1',type,version:1,turn:0,positionMm:[0,0,0]},world(p.parts[0],drop))
    assert.equal(next.insertions.length,pins.length,type+' '+turn)
    assert.deepEqual(validate(structuredClone(next)),next)
    assert.equal(placementIssue(next,'x1'),undefined,type)
    const {nodeOf}=buildConnectivity(next,catalog)
    assert.equal(new Set(pins.map(pin=>nodeOf('x1.'+pin.id))).size,pins.length,type)
    // Body origin recomputed from the holes agrees with the snapped position.
    const before=pose(next.parts[1],anchors(next))
    assert.ok(before.plugged&&Math.hypot(before.at[0]-next.parts[1].positionMm[0],before.at[2]-next.parts[1].positionMm[2])<.2,type)
    const moved=place(next,next.parts[0],[60,0,20]),after=pose(moved.parts.find(a=>a.id==='x1')!,anchors(moved))
    near(after.at[0]-before.at[0],50,1e-6);near(after.at[2]-before.at[2],25,1e-6)
    assert.throws(()=>validate({...next,insertions:next.insertions.slice(1)}),/đủ mọi chân/)
    const loose=removePart(next,next.parts[0])
    assert.equal(loose.insertions.length,0)
    assert.ok(!pose(loose.parts[0],anchors(loose)).plugged)
  }
  const full=blankProject('circuit','full')
  full.parts.push({id:'b1',type:'breadboard-mini',version:1,turn:0,positionMm:[0,0,0]})
  const crowded=place(full,{id:'q1',type:'onsemi-2n3906',version:1,turn:0,positionMm:[0,0,0]},[0,0,60])
  assert.equal(crowded.insertions.length,0)
})
