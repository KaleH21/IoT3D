import test from 'node:test'
import {wireHost} from '../../packages/runtime/c/wire.ts'
import {adaptSketch} from '../../packages/runtime/c/sketch.ts'

test('Wire và C dùng cùng bus, xử lý NACK, giới hạn bộ đệm và đặt lại',()=>{
  const sim=circuit(busProject())
  const bus=wireHost((_,pins,value)=>sim.i2c!(pins>>8,pins&255,value>>8,value&255))
  assert.throws(()=>bus.lab_i2c_request(0x20,1),/begin/)
  assert.throws(()=>bus.lab_i2c_begin(21,21),/GPIO/)
  bus.lab_i2c_begin(21,22)
  assert.throws(()=>bus.lab_i2c_begin_tx(128),/0x77/)
  bus.lab_i2c_begin_tx(0x21)
  assert.equal(bus.lab_i2c_end_tx(),2)
  assert.equal(bus.lab_i2c_request(0x21,1),0)
  bus.lab_i2c_begin_tx(0x20)
  bus.lab_i2c_write(254)
  assert.equal(bus.lab_i2c_end_tx(),0)
  assert.equal(bus.lab_i2c_request(0x20,1),1)
  assert.equal(bus.lab_i2c_read(),254)
  assert.equal(bus.lab_i2c_read(),-1)
  assert.throws(()=>bus.lab_i2c_request(0x20,33),/32/)
  bus.lab_i2c_request(0x20,1)
  bus.lab_i2c_begin_tx(0x20)
  for(let i=0;i<32;i++)bus.lab_i2c_write(i)
  assert.throws(()=>bus.lab_i2c_write(0),/32/)
  bus.lab_i2c_begin(21,22)
  assert.equal(bus.lab_i2c_available(),0)
  assert.throws(()=>bus.lab_i2c_end_tx(),/giao dịch/)
  assert.equal(adaptSketch('Wire.begin(); // Wire.read()'),'lab_i2c_begin (21,22); // Wire.read()')
  assert.equal(adaptSketch('"Wire.write(4)"'),'"Wire.write(4)"')
  assert.equal(adaptSketch('#include <Wire.h>'), '#include "Wire.h"')
})
import assert from 'node:assert/strict'
import {circuit} from '../../packages/circuit/digital.ts'
import {prepareMeter} from '../../packages/circuit/meter.ts'
import {chips,fullPlate} from '../../packages/catalog/hardware.ts'
import {blankProject,board,validate,type Lab} from '../../packages/model/lab.ts'
import {meterDefaults,type Meter} from '../../packages/model/analog.ts'
import {toolDefaults,waveAt} from '../../packages/model/tools.ts'
import type {Sample} from '../../packages/circuit/analog.ts'
import {busProject,gateProject,shiftProject,timerProject} from '../../packages/circuit/icSamples.ts'
import {display,logicRow,measureChannel,ohmmeter,toCsv,voltmeter} from '../../packages/circuit/instruments.ts'
import {placementIssue} from '../../packages/assembly-engine/place.ts'
import {inventory} from '../../packages/model/inventory.ts'

const near=(v:number,target:number,tolerance=1e-9)=>assert.ok(Math.abs(v-target)<=tolerance,v+' vs '+target)
// Each net is a list of pins joined on one strip, or a rail when longer.
type Part=[string,string,({ohms?:number,setting?:number})?]
function wired(parts:Part[],nets:string[][],meter:Partial<Meter>={}):Lab {
  const p=blankProject('circuit','ics'),rails=['LP','LN','RP','RN']
  p.parts.push({id:'bb',type:fullPlate,version:1,turn:0,positionMm:[0,0,0]})
  parts.forEach(([id,type,more],i)=>p.parts.push({id,type,version:1,turn:0,positionMm:[60+30*(i%8),0,40*Math.floor(i/8)],
    ...(type===board?{power:'virtual-usb'}:{}),...more}))
  nets.forEach((net,k)=>{
    const rail=net.length>5?rails.shift():undefined
    net.forEach((pin,i)=>p.wires.push({id:'w'+p.wires.length,from:pin,to:'bb.'+(rail?rail+(i+1):'ABCDE'[i]+(k+1)),color:'#000000'}))
  })
  const esp=p.parts.find(a=>a.type===board)
  if(esp)p.program.boardId=esp.id
  else p.meter={...meterDefaults,...meter}
  return validate(p)
}
const bench=(p:Lab,active:string[]=[])=>prepareMeter(p,p.meter!,active)
const solved=(p:Lab,active:string[]=[])=>{const c=bench(p,active),s=c.step();return {c,s,v:s.volts[c.probe]}}

const table:Record<string,(a:number,b:number)=>number>={
  'ti-sn74hc00n':(a,b)=>a&&b?0:1,'ti-sn74hc08n':(a,b)=>a&&b?1:0,'ti-sn74hc32n':(a,b)=>a||b?1:0,'ti-sn74hc86n':(a,b)=>a===b?0:1
}
for(const [type,truth] of Object.entries(table))test('Bảng chân trị đủ bốn cổng · '+type,()=>{
  for(const gate of '1234')for(const a of [0,1])for(const b of [0,1]){
    const rail=(x:number)=>x?'x1.VCC':'x1.GND'
    // Inputs share a strip with the supply pin that sets their level.
    const nets=[['x1.VCC'],['x1.GND']]
    nets[a?0:1].push('x1.'+gate+'A');nets[b?0:1].push('x1.'+gate+'B')
    const p=wired([['x1',type]],nets,{positive:rail(1),ground:rail(0),probe:'x1.'+gate+'Y'})
    near(solved(p).v,truth(a,b)*5,1e-9)
  }
})
test('Sáu cổng đảo, tải ngõ ra, đầu vào hở, thiếu nguồn và quá áp',()=>{
  for(const gate of '123456')for(const a of [0,1]){
    const nets=[['x1.VCC'],['x1.GND']];nets[a?0:1].push('x1.'+gate+'A')
    near(solved(wired([['x1','ti-sn74hc04n']],nets,{positive:'x1.VCC',ground:'x1.GND',probe:'x1.'+gate+'Y'})).v,a?0:5)
  }
  const load=(nets:string[][],volts=5)=>wired([['x1','ti-sn74hc04n'],['r1','resistor',{ohms:1000}]],
    [['x1.GND','r1.2',...nets[0]],['x1.1Y','r1.1']],{volts,positive:'x1.VCC',ground:'x1.GND',probe:'x1.1Y'})
  near(solved(load([['x1.1A']])).v,5*1000/1050)
  const open=solved(load([[]]))
  near(open.v,0);assert.match(open.c.warnings(open.s).join(),/x1 có đầu vào thả nổi: 1A/)
  const low=solved(load([['x1.1A']],1.5))
  near(low.v,0);assert.match(low.c.warnings(low.s).join(),/x1 thiếu nguồn/)
  const high=solved(load([['x1.1A']],9));assert.match(high.c.warnings(high.s).join(),/vượt mức 6 V/)
})
test('Chốt RS bằng NAND nhớ trạng thái, vòng một cổng đảo báo dao động',()=>{
  const p=wired([['x1','ti-sn74hc00n'],['s','omron-b3f-1000'],['r','omron-b3f-1000'],['r1','resistor',{ohms:10000}],['r2','resistor',{ohms:10000}],['c1','vishay-k104k15x7r']],
    [['x1.VCC','r1.1','r2.1','c1.1'],['x1.GND','s.1','r.1','c1.2'],['x1.1A','r1.2','s.3'],['x1.2B','r2.2','r.3'],['x1.1Y','x1.2A'],['x1.2Y','x1.1B']],
    {positive:'x1.VCC',ground:'x1.GND',probe:'x1.1Y',stepUs:10})
  let s:Sample|undefined
  const run=(held:string[])=>{const c=bench(p,held);s=c.step(s);return s.volts[c.probe]>2.5?1:0}
  assert.deepEqual([run(['s']),run([]),run(['r']),run([]),run(['s']),run([])],[1,1,0,0,1,1])
  const ring=wired([['x1','ti-sn74hc04n'],['r1','resistor',{ohms:10000}]],[['x1.VCC'],['x1.GND','r1.2'],['x1.1A','x1.1Y','r1.1']],{positive:'x1.VCC',ground:'x1.GND',probe:'x1.1Y'})
  assert.throws(()=>solved(ring),/OSCILLATION/)
  s=undefined;run([]);assert.equal(typeof s!.volts['x1.1Y'],'number')
})

const pulse=(sim:ReturnType<typeof circuit>,pin:number)=>{sim.drive(pin,1);sim.drive(pin,0)}
const lamps=(sim:ReturnType<typeof circuit>)=>sim.snapshot().lights.map(l=>l.ma>1?1:0).join('')
test('Hai 74HC595 nối tiếp, thứ tự bit, xung chốt, OE và SRCLR',()=>{
  const p=wired([['u1',board],['a','ti-sn74hc595n'],['b','ti-sn74hc595n'],['r1','resistor',{ohms:330}],['d1','led-red'],['r2','resistor',{ohms:330}],['d2','led-red'],['r3','resistor',{ohms:330}],['d3','led-red']],
    [['u1.J2-1','a.VCC','b.VCC'],['u1.J2-14','a.GND','b.GND','d1.K','d2.K','d3.K'],['u1.J2-9','a.SER'],['u1.J2-10','a.SRCLK','b.SRCLK'],
      ['u1.J2-11','a.RCLK','b.RCLK'],['a.QHS','b.SER'],['a.QA','r1.1'],['r1.2','d1.A'],['a.QH','r2.1'],['r2.2','d2.A'],['b.QA','r3.1'],['r3.2','d3.A'],
      ['u1.J2-12','a.OE','b.OE'],['u1.J2-8','a.SRCLR','b.SRCLR']])
  const sim=circuit(p)
  assert.deepEqual(sim.errors,[])
  // J2-8 is IO33, J2-9 IO25, J2-10 IO26, J2-11 IO27, J2-12 IO14.
  for(const [n,v] of [[25,0],[26,0],[27,0],[14,0],[33,1]])sim.drive(n,v)
  const send=(value:number,bits=16)=>{for(let i=bits-1;i>=0;i--){sim.drive(25,(value>>i)&1);pulse(sim,26)}}
  send(0x0101);assert.equal(lamps(sim),'000')
  pulse(sim,27);assert.equal(lamps(sim),'101')
  send(0x0080);pulse(sim,27);assert.equal(lamps(sim),'010')
  sim.drive(14,1);assert.equal(lamps(sim),'000')
  sim.drive(14,0);assert.equal(lamps(sim),'010')
  sim.drive(33,0);sim.drive(33,1);assert.equal(lamps(sim),'010')
  pulse(sim,27);assert.equal(lamps(sim),'000')
  near(sim.snapshot().lights[0].ma,0)
})
test('74HC165 nạp song song rồi đọc nối tiếp H trước, khóa xung',()=>{
  const p=wired([['u1',board],['x','ti-sn74hc165n']],[['u1.J2-1','x.VCC','x.A','x.C','x.H'],['u1.J2-14','x.GND','x.B','x.D','x.E','x.F','x.G','x.SER'],
    ['u1.J2-9','x.SHLD'],['u1.J2-10','x.CLK'],['u1.J2-11','x.CLKINH'],['u1.J2-5','x.QH'],['u1.J2-6','x.QHN']])
  const sim=circuit(p)
  for(const [n,v] of [[25,1],[26,0],[27,0]])sim.drive(n,v)
  sim.drive(25,0);sim.drive(25,1)
  const read=()=>{let out='';for(let i=0;i<8;i++){assert.equal(sim.read(35),1-sim.read(34));out+=sim.read(34);pulse(sim,26)}return out}
  assert.equal(read(),'10000101')
  // CLK INH may only change while CLK is high, otherwise it makes an edge.
  sim.drive(26,1);sim.drive(25,0);sim.drive(25,1);sim.drive(27,1);sim.drive(26,0);pulse(sim,26)
  assert.equal(sim.read(34),1)
  sim.drive(26,1);sim.drive(27,0);sim.drive(26,0);sim.drive(26,1);assert.equal(sim.read(34),0)
  sim.drive(26,0);sim.drive(25,0);sim.drive(25,1);sim.drive(27,1);assert.equal(sim.read(34),0)
})

function master(sim:ReturnType<typeof circuit>){
  const op=(o:number,b=0)=>sim.i2c!(21,22,o,b)
  return {
    scan:()=>{const out:number[]=[];for(let a=8;a<120;a++){if(op(0,a<<1))out.push(a);op(3)}return out},
    write:(a:number,...data:number[])=>{assert.equal(op(0,a<<1),1);data.forEach(b=>op(1,b));op(3)},
    read:(a:number,n:number)=>{assert.equal(op(0,a<<1|1),1);const out=Array.from({length:n},()=>op(2));op(3);return out}
  }
}
// IO21 is J3-6, IO22 is J3-3.
const bus=['u1.J3-6','u1.J3-3']
test('Hai PCF8574 khác địa chỉ, đọc lại chân, trùng địa chỉ và thiếu kéo lên',()=>{
  const make=(second:string,pull=true)=>wired([['u1',board],['a','ti-pcf8574n'],['b','ti-pcf8574n'],['r1','resistor',{ohms:4700}],['r2','resistor',{ohms:4700}],['r3','resistor',{ohms:330}],['d1','led-red']],
    [['u1.J2-1','a.VCC','b.VCC','r1.1','r2.1','r3.1',...(second==='VCC'?['b.A0']:[])],['u1.J2-14','a.GND','b.GND','a.A0','a.A1','a.A2','b.A1','b.A2',...(second==='GND'?['b.A0']:[]),'a.P7'],
      [bus[0],'a.SDA','b.SDA',...(pull?['r1.2']:[])],[bus[1],'a.SCL','b.SCL','r2.2'],['r3.2','d1.A'],['d1.K','b.P0']])
  const sim=circuit(make('VCC')),m=master(sim)
  assert.deepEqual(m.scan(),[0x20,0x21])
  assert.deepEqual(m.read(0x20,1),[0x7f])
  assert.equal(lamps(sim),'0')
  m.write(0x21,0xfe);assert.equal(lamps(sim),'1')
  assert.deepEqual(m.read(0x21,1),[0xfe]);assert.deepEqual(m.read(0x20,1),[0x7f])
  m.write(0x21,0xff);assert.equal(lamps(sim),'0')
  assert.throws(()=>master(circuit(make('GND'))).scan(),/cùng địa chỉ 0x20/)
  assert.throws(()=>master(circuit(make('VCC',false))).scan(),/SDA.*không lên mức cao/)
})
test('MCP23017 hướng, chốt ra, kéo lên, đảo cực, tự tăng địa chỉ và thanh ghi lạ',()=>{
  const p=wired([['u1',board],['x','microchip-mcp23017sp'],['r1','resistor',{ohms:4700}],['r2','resistor',{ohms:4700}],['r3','resistor',{ohms:330}],['d1','led-red']],
    [['u1.J2-1','x.VDD','x.RESET','r1.1','r2.1','x.A1'],['u1.J2-14','x.VSS','x.A0','x.A2','d1.K','x.GPB0'],[bus[0],'x.SDA','r1.2'],[bus[1],'x.SCL','r2.2'],['x.GPA0','r3.1'],['r3.2','d1.A']])
  const sim=circuit(p),m=master(sim)
  assert.deepEqual(m.scan(),[0x22])
  m.write(0x22,0x00,0xfe,0xff);m.write(0x22,0x12,0x01)
  assert.equal(lamps(sim),'1')
  near(sim.snapshot().lights[0].ma,1300/(330+230+1),1e-3)
  m.write(0x22,0x0d,0xff);m.write(0x22,0x13)
  assert.deepEqual(m.read(0x22,1),[0xfe])
  m.write(0x22,0x03,0x01);m.write(0x22,0x13);assert.deepEqual(m.read(0x22,1),[0xff])
  m.write(0x22,0x00);assert.deepEqual(m.read(0x22,2),[0xfe,0xff])
  assert.throws(()=>m.write(0x22,0x0a,0),/0x0a chưa mô phỏng/)
})
test('ADS1115 đo chiết áp theo PGA, địa chỉ, chờ chuyển đổi và chân hở',()=>{
  const make=(address:string,setting=25,strong=true)=>wired([['u1',board],['x','adafruit-1085'],['v1','bourns-3362p-103',{setting}],['r1','resistor',{ohms:2200}]],
    [['u1.J2-1','x.VDD','v1.3',...(strong?['r1.1']:[]),...(address==='VDD'?['x.ADDR']:[])],['u1.J2-14','x.GND','v1.1'],[bus[0],'x.SDA','r1.2',...(address==='SDA'?['x.ADDR']:[])],[bus[1],'x.SCL'],['x.AIN0','v1.2']])
  const sim=circuit(make('')),m=master(sim)
  assert.deepEqual(m.scan(),[0x48])
  assert.deepEqual(master(circuit(make('VDD'))).scan(),[0x49]);assert.deepEqual(master(circuit(make('SDA'))).scan(),[0x4a])
  // The board pulls ADDR down with 10 kΩ, which halves a bus held by 10 kΩ.
  assert.throws(()=>master(circuit(make('SDA',25,false))).scan(),/SDA.*không lên mức cao/)
  const value=(config:number,wait=8000)=>{
    m.write(0x48,1,config>>8,config&255);sim.advance!(wait)
    m.write(0x48,1);const [high]=m.read(0x48,2)
    m.write(0x48,0);const [a,b]=m.read(0x48,2)
    return {ready:high>>7,raw:a<<8|b}
  }
  // AIN0 single-ended, ±4.096 V, single shot, 128 SPS: 0.825 V → 6600.
  assert.deepEqual(value(0xc383),{ready:1,raw:6600})
  assert.equal(value(0xc383,1000).ready,0)
  assert.equal(value(0xc583).raw,13200)
  assert.equal(value(0xcb83).raw,0x7fff)
  assert.throws(()=>value(0xd383),/thả nổi/)
  assert.throws(()=>m.write(0x48,2,0,0),/chỉ hỗ trợ ghi/)
})

test('NE555 đúng chu kỳ và tỷ lệ theo công thức, RESET giữ mức thấp',()=>{
  const make=(reset:'VCC'|'GND',ra=10000,rb=47000)=>wired([['t','ti-ne555p'],['ra','resistor',{ohms:ra}],['rb','resistor',{ohms:rb}],['c1','vishay-k104k15x7r']],
    [['t.VCC','ra.1',...(reset==='VCC'?['t.RESET']:[])],['t.GND','c1.2',...(reset==='GND'?['t.RESET']:[])],['ra.2','rb.1','t.DISCH'],['rb.2','c1.1','t.TRIG','t.THRES']],
    {positive:'t.VCC',ground:'t.GND',probe:'t.OUT',stepUs:20})
  for(const [ra,rb] of [[10000,47000],[22000,10000]]){
    const c=bench(make('VCC',ra,rb)),edges:[number,number][]=[]
    let s:Sample|undefined,level=-1
    for(let i=0;i<2500;i++){
      s=c.step(s)
      const next=s.volts[c.probe]>1.5?1:0
      if(next!==level){edges.push([s.us,next]);level=next}
    }
    const full=edges.slice(2),rises=full.filter(e=>e[1]).map(e=>e[0]),fall=full.find(e=>!e[1]&&e[0]>rises[0])![0]
    const period=(rises.at(-1)!-rises[0])/(rises.length-1)
    assert.ok(Math.abs(period-Math.LN2*(ra+2*rb)*.1)<45,period+'')
    assert.ok(Math.abs(fall-rises[0]-Math.LN2*(ra+rb)*.1)<45)
  }
  const held=bench(make('GND'))
  let s:Sample|undefined
  for(let i=0;i<50;i++)s=held.step(s)
  assert.ok(s!.volts[held.probe]<.01)
})
test('LM358 khuếch đại, theo điện áp, chạm trần; LM393 so ngưỡng cần kéo lên',()=>{
  const amp=(rf:number,input:number)=>wired([['x','ti-lm358p'],['r1','resistor',{ohms:10000}],['r2','resistor',{ohms:rf}],['v','bourns-3362p-103',{setting:input}]],
    [['x.VCC','v.3'],['x.GND','v.1','r1.2'],['v.2','x.1INP'],['x.1INN','r1.1','r2.2'],['x.1OUT','r2.1']],{volts:12,positive:'x.VCC',ground:'x.GND',probe:'x.1OUT'})
  near(solved(amp(20000,10)).v,1.2*3,1e-4)
  near(solved(amp(90000,2)).v,.24*10,1e-3)
  const top=solved(amp(90000,50));assert.ok(top.v<10.5&&top.v>10.3,top.v+'')
  const follow=wired([['x','ti-lm358p'],['v','bourns-3362p-103',{setting:30}],['r1','resistor',{ohms:1000}]],
    [['x.VCC','v.3'],['x.GND','v.1','r1.2'],['v.2','x.2INP'],['x.2INN','x.2OUT','r1.1']],{volts:5,positive:'x.VCC',ground:'x.GND',probe:'x.2OUT'})
  near(solved(follow).v,1.5,1e-4)
  const compare=(input:number,pull=true)=>wired([['x','ti-lm393p'],['v','bourns-3362p-103',{setting:input}],['r1','resistor',{ohms:10000}],['r2','resistor',{ohms:10000}],['r3','resistor',{ohms:4700}]],
    [['x.VCC','v.3','r1.1','r3.1'],['x.GND','v.1','r2.2'],['v.2','x.1INP'],['r1.2','r2.1','x.1INN'],['x.1OUT',...(pull?['r3.2']:[])]],{positive:'x.VCC',ground:'x.GND',probe:'x.1OUT'})
  near(solved(compare(60)).v,5,1e-3)
  near(solved(compare(40)).v,5*37.5/4737.5,1e-6)
  near(solved(compare(60,false)).v,0,1e-6)
})

test('ESP32 điều khiển mạch tương tự: transistor, ADC, quá áp chân, tụ theo thời gian',()=>{
  const p=wired([['u1',board],['q1','onsemi-p2n2222a'],['r1','resistor',{ohms:1000}],['r2','resistor',{ohms:220}],['d1','led-red'],['v1','bourns-3362p-103',{setting:75}]],
    [['u1.J2-1','v1.3'],['u1.J2-14','q1.E','v1.1'],['u1.J2-9','r1.1'],['r1.2','q1.B'],['u1.J2-19','r2.1'],['r2.2','d1.A'],['d1.K','q1.C'],['v1.2','u1.J2-5']])
  const sim=circuit(p)
  assert.equal(lamps(sim),'0');sim.drive(25,1);assert.equal(lamps(sim),'1')
  near(sim.snapshot().lights[0].ma,3000/223,.01)
  near(sim.volts!(34)!,2.475,1e-9);assert.equal(sim.read(34),1)
  sim.drive(25,0);assert.equal(lamps(sim),'0')
  const over=structuredClone(p);over.wires.find(w=>w.from==='v1.3')!.to='bb.E5'
  assert.throws(()=>circuit(validate(over)).read(34),/ngoài miền 0 đến 3,3 V/)
  const rc=circuit(wired([['u1',board],['r1','resistor',{ohms:10000}],['c1','nichicon-uvr1c331mpd']],[['u1.J2-9','r1.1'],['r1.2','c1.1','u1.J2-5'],['c1.2','u1.J2-14']]))
  rc.drive(25,1);rc.advance!(3300000)
  near(rc.volts!(34)!,3.3*(1-Math.exp(-1/1.0017)),.01)
  assert.throws(()=>{const s=circuit(wired([['u1',board],['c1','vishay-k104k15x7r']],[['u1.J2-9','u1.J2-14','c1.1'],['c1.2','u1.J2-1']]));s.drive(25,1)},/quá mức 40 mA/)
})
test('Bộ phát sóng và đầu dò: mẫu theo thời gian ảo, đầu dò lý tưởng không đổi mạch',()=>{
  const wave=(shape:'square'|'sine'|'triangle')=>({shape,hz:100,low:1,duty:25})
  assert.deepEqual([0,2400,2500,9999,10000].map(us=>waveAt(wave('square'),5,us)),[5,5,1,1,5])
  near(waveAt(wave('sine'),5,2500),5);near(waveAt(wave('triangle'),5,5000),5);near(waveAt(wave('triangle'),5,2500),3)
  const p=wired([['r1','resistor',{ohms:1e6}],['r2','resistor',{ohms:1e6}]],[['r1.2','r2.1']],{positive:'r1.1',ground:'r2.2',probe:'r1.2',stepUs:100})
  const read=(tools?:Lab['tools'])=>{const c=bench(validate({...p,...(tools?{tools}:{})}));let s:Sample|undefined;return Array.from({length:120},()=>(s=c.step(s)).volts[c.probe])}
  const square={...toolDefaults,wave:{...toolDefaults.wave,shape:'square' as const}}
  const bare=read(square)
  assert.deepEqual(read({...square,channels:['r1.2','r1.1']}),bare)
  near(bare[0],2.5);near(bare[60],0);near(bare[110],2.5)
  // A 10 MΩ probe across 500 kΩ reads 1/1.05 of the true value.
  near(read({...square,channels:['r1.2'],loaded:true})[0],2.5/1.05)
  assert.throws(()=>validate({...p,tools:{...square,channels:['zz.1']}}))
  assert.throws(()=>validate({...p,tools:{...square,wave:{...square.wave,hz:0}}}),/dụng cụ/)
})
test('Mỗi IC có đủ chân nguồn và định mức',()=>{
  assert.equal(Object.keys(chips).length,13)
  for(const {chip,ratings} of Object.values(chips))assert.ok(chip.supply.min<chip.supply.max&&ratings.amps>0)
})

test('Bốn mẫu IC đặt không va chạm, lưu mở giữ nguyên và chạy đúng',()=>{
  for(const p of [gateProject(),timerProject(),shiftProject(),busProject()]){
    for(const part of p.parts)assert.equal(placementIssue(p,part.id),undefined,p.title+' '+part.id)
    assert.deepEqual(validate(JSON.parse(JSON.stringify(p))),p)
    for(const part of p.parts)assert.ok(inventory(p).includes(','+part.type))
  }
  const gate=gateProject()
  const lamp=(held:string[])=>{const {s}=solved(gate,held);return s.amps.d1>.001?1:0}
  assert.deepEqual([lamp([]),lamp(['s1']),lamp(['s2']),lamp(['s1','s2'])],[1,1,1,0])
  const shift=circuit(shiftProject())
  assert.deepEqual(shift.errors,[])
  for(const n of [25,26,27])shift.drive(n,0)
  for(let i=7;i>=0;i--){shift.drive(25,(0b00100>>i)&1);pulse(shift,26)}
  pulse(shift,27);assert.equal(lamps(shift),'0100')
  const i2c=circuit(busProject()),m=master(i2c)
  assert.deepEqual(m.scan(),[0x20,0x48]);m.write(0x20,0xfe);assert.equal(lamps(i2c),'1')
})
test('Dụng cụ đo so với dữ liệu chuẩn: chu kỳ, thang đo, điện trở, mức logic và CSV',()=>{
  const c=bench(timerProject()),samples:Sample[]=[]
  for(let i=0;i<1500;i++)samples.push(c.step(samples.at(-1)))
  // The first charge starts from 0 V, not from a third of the supply.
  samples.splice(0,500)
  const out=measureChannel(samples,c.node,'t1.OUT')!,tank=measureChannel(samples,c.node,'t1.THRES')!
  near(out.period!,Math.LN2*104000*.1,45);near(out.duty!,57/104,.01)
  near(tank.min,5/3,.02);near(tank.max,10/3,.02)
  const known=(f:(us:number)=>number):Sample[]=>Array.from({length:1000},(_,i)=>({us:i*10,volts:{a:f(i*10),g:0},amps:{},watts:{},injections:{},residual:0}))
  const node=(pin:string)=>pin,sine=known(us=>2+Math.sin(2*Math.PI*us/1000))
  near(voltmeter(sine,node,'a','g','DC')!,2,1e-9);near(voltmeter(sine,node,'a','g','AC')!,Math.SQRT1_2,1e-9)
  near(voltmeter(sine,node,'g','a','DC')!,-2,1e-9)
  assert.equal(voltmeter(sine,node,'zz','g','DC'),undefined)
  near(measureChannel(sine,node,'a')!.period!,1000,1e-6)
  assert.equal(display(2.5,2),undefined);assert.equal(display(1.2345,2),1.235);assert.equal(display(1.2345,20),1.23)
  assert.deepEqual(logicRow(known(us=>us<20?0:us<40?2.5:us<60?5:2.5),node,'a',5).slice(0,8),[0,0,0,0,1,1,1,1])
  const csv=toCsv(sine.slice(0,3),node,['a'],3).split('\r\n')
  assert.equal(csv[0],'us,a V,a logic');assert.equal(csv[1],'0,2,');assert.equal(csv.length,4)
  const p=wired([['r1','resistor',{ohms:1000}],['r2','resistor',{ohms:3000}],['d1','vishay-1n4148']],[['r1.2','r2.1'],['r1.1','r2.2','d1.A']],{positive:'r1.1',ground:'r1.2',probe:'r1.1'})
  const r=bench(p),s=r.step()
  near(ohmmeter(r.branchesAt(s),r.node,'r1.1','r1.2'),750,1e-6);assert.equal(ohmmeter(r.branchesAt(s),r.node,'r1.1','r2.2'),0)
  assert.ok(ohmmeter(r.branchesAt(s),r.node,'d1.A','d1.K')>1e8)
})
