import test from 'node:test'
import assert from 'node:assert/strict'
import {lessonIds,validate} from '../../packages/model/lab.ts'
import {dht11Project,dualAdcProject,lessonProject} from '../../packages/learning-engine/projects.ts'
import {devices,defaults,pack,unpack} from '../../packages/learning-engine/devices.ts'
import {evaluator,stimulus} from '../../packages/learning-engine/grade.ts'
import {anchors} from '../../packages/scene-3d/layout.ts'
import {training} from '../../packages/catalog/training.ts'
import {placementIssue} from '../../packages/assembly-engine/place.ts'
import {circuit} from '../../packages/circuit/digital.ts'

test('DHT11 bốn chân · nguồn, dây, thời gian, môi trường và khởi động lại',()=>{
  const p=dht11Project()
  assert.deepEqual(validate(JSON.parse(JSON.stringify(p))),p)
  for(const part of p.parts)assert.equal(placementIssue(p,part.id),undefined)
  assert.deepEqual(circuit(p).errors,[])
  const points=anchors(p)
  for(const [i,id] of ['V','DATA','NC','G'].entries()){
    const [x,y,z]=points.get('s1.'+id)!
    assert.ok(Math.abs(x+14-(i-1.5)*2.54)<1e-6)
    assert.equal(y,2.75)
    assert.equal(z,-2.25)
  }
  const hw=devices(p)
  const sample=(ms:number,humidity=60,temperature=25)=>hw.call('climate',27,0,ms,{...defaults,humidity,temperature})
  assert.throws(()=>sample(999),/1000 ms/)
  assert.equal(sample(1000),25060)
  assert.throws(()=>sample(3000),/2000 ms/)
  assert.equal(sample(3001,90,50),50090)
  assert.throws(()=>sample(6000,19),/20–90/)
  assert.throws(()=>sample(6000,91),/20–90/)
  assert.equal(sample(6000,20,0),20)
  assert.equal(devices(p).call('climate',27,0,1000,defaults),25060)
  const read=()=>devices(p).call('climate',27,0,1000,defaults)
  p.wires.push({id:'nc',from:'s1.NC',to:'b1.A4',color:'#123456'})
  assert.throws(read,/NC/)
  p.wires.pop()
  for(const id of ['V','G','DATA']){
    const index=p.wires.findIndex(w=>w.from==='s1.'+id)
    const [w]=p.wires.splice(index,1)
    assert.throws(read,id==='DATA'?/DATA/:/nguồn/)
    p.wires.push(w)
  }
  p.insertions.pop()
  assert.throws(read,/1 kΩ/)
})

test('Học viện · mẫu và bàn trống độc lập, không cho nhập ID bài lạ',()=>{
  for(const lesson of lessonIds){
    const full=lessonProject(lesson,'mẫu','pass')
    const empty=lessonProject(lesson,'bàn','pass',true)
    assert.equal(empty.parts.length,0)
    assert.deepEqual(validate(JSON.parse(JSON.stringify(full))),full)
    for(const part of full.parts)assert.equal(placementIssue(full,part.id),undefined)
    assert.throws(()=>validate({...full,lesson:'toString'}))
    assert.throws(()=>validate({...full,completed:true}))
  }
  for(const mod of training){
    const p=lessonProject('gate','test','',true)
    p.parts.push({id:'m',type:mod.type,turn:0,version:1,positionMm:[0,0,0]})
    const coords=Array.from(anchors(p).values())
    assert.equal(new Set(coords.map(String)).size,mod.pins.length)
    assert.ok(coords.flat().every(Number.isFinite))
  }
})

test('ADC ảo, đảo phân áp, biến trở và ngắt nguồn',()=>{
  const p=lessonProject('street','test','')
  const env={...defaults,light:100}
  assert.deepEqual(unpack(pack(env)),env)
  const read=()=>devices(p).call('adc',34,0,0,env)
  assert.equal(read(),4095)
  const v=p.wires.find(w=>w.from==='s1.V')!,g=p.wires.find(w=>w.from==='s1.G')!
  ;[v.to,g.to]=[g.to,v.to]
  assert.equal(read(),0)
  ;[v.to,g.to]=[g.to,v.to]
  p.parts.at(-1)!.type='lab-potentiometer'
  assert.equal(read(),4095)
  env.light=0
  assert.equal(read(),0)
  p.parts[0].power='off'
  assert.throws(read,/nguồn/)
})

test('Hai kênh ADC độc lập, từ chối nối chung OUT và đọc lại dữ liệu cũ',()=>{
  const p=dualAdcProject('')
  const sensor=p.wires.find(w=>w.from==='s1.OUT')!,dial=p.wires.find(w=>w.from==='out1.OUT')!
  const hardware=devices(validate(p))
  for(let step=0;step<=100;step+=10){
    const env={...defaults,temperature:50,humidity:100,distance:200,light:20,dial:step}
    const state=unpack(pack(env))
    assert.deepEqual(state,env)
    assert.equal(hardware.call('adc',34,0,0,state),819)
    assert.equal(hardware.call('adc',35,0,0,state),Math.round(step*4095/100))
  }
  assert.throws(()=>pack({...defaults,dial:105}),/10%/)
  assert.deepEqual(unpack(pack(defaults)),defaults)
  sensor.to='b1.A6'
  dial.to='b1.B6'
  p.wires.push({from:'u1.J2-5',to:'b1.C6',id:'shared',color:'#112233'})
  assert.throws(()=>devices(validate(p)).call('adc',34,0,0,defaults),/nhiều đầu ra/)
})

test('DHT22 và OLED · chu kỳ đọc, sai địa chỉ, đổi dữ liệu, mất dây, khởi động lại',()=>{
  const p=lessonProject('climate','test',''),d=devices(p)
  const address=(21<<16)|(22<<8)|60
  assert.equal(d.call('climate',27,0,0,defaults),25060)
  assert.throws(()=>d.call('climate',27,0,1999,defaults),/2000/)
  const next=d.call('climate',27,0,2000,{...defaults,humidity:86})
  assert.equal(next,25086)
  assert.throws(()=>d.call('screen',address+1,next,2000,defaults),/0x3C/)
  d.call('screen',address,next,2000,defaults)
  assert.equal(d.observe({}).screen,next)
  assert.deepEqual(devices(p).observe({}),{})
  p.wires.pop()
  assert.throws(()=>devices(p).call('screen',address,next,2000,defaults),/SCL/)
})

test('Khoảng cách, timeout, mất echo, góc servo và trạng thái mới',()=>{
  const p=lessonProject('gate','test',''),d=devices(p)
  const pins=(26<<8)|34
  assert.equal(d.call('pulse',pins,20000,0,defaults),4640)
  assert.equal(d.call('pulse',pins,1000,0,defaults),-1)
  assert.equal(d.call('pulse',pins,20000,0,{...defaults,distance:0}),-1)
  assert.equal(d.call('pwm',25,1500,0,defaults),90)
  assert.throws(()=>d.call('pwm',25,500,0,defaults),/1000/)
  assert.deepEqual(devices(p).observe({}),{})
  p.wires=p.wires.filter(w=>w.from!=='out1.G')
  assert.throws(()=>devices(p).call('pwm',25,1500,0,defaults),/nguồn/)
})

test('Còi, RGB và tiếp điểm tải ảo phụ thuộc nguồn và GPIO',()=>{
  const p=lessonProject('gate','test','')
  const out=p.parts.at(-1)!
  out.type='lab-buzzer-passive'
  assert.equal(devices(p).call('tone',25,440,0,defaults),440)
  assert.throws(()=>devices(p).call('tone',25,-1,0,defaults),/Hz/)
  out.type='lab-relay-module'
  const w=p.wires.at(-1)!
  w.from='out1.IN'
  const sim=circuit(p)
  sim.drive(25,1)
  assert.equal(devices(p).observe(sim.snapshot().levels).relay,1)
  assert.equal(devices(p).observe({}).relay,0)
  out.type='lab-led-rgb'
  w.from='out1.R'
  p.wires.push({id:'green',from:'out1.GREEN',to:'u1.J3-6',color:'#119922'})
  p.wires.push({id:'blue',from:'out1.B',to:'u1.J3-3',color:'#1111ee'})
  validate(p)
  const rgb=devices(p)
  assert.equal(rgb.observe({25:1,21:1,22:1}).rgb,7)
  assert.equal(rgb.observe({25:0,21:1,22:0}).rgb,2)
  rgb.call('duty',21,128,0,defaults)
  assert.equal(rgb.observe({}).byPart?.out1.color,'#008000')
  assert.throws(()=>rgb.call('duty',21,256,0,defaults),/255/)
  w.to='b1.A6'
  p.wires.find(w=>w.id==='blue')!.to='b1.B6'
  p.wires.push({from:'u1.J2-9',to:'b1.C6',id:'shared',color:'#112233'})
  const shared=devices(validate(p))
  shared.call('duty',25,128,0,defaults)
  assert.equal(shared.observe({}).byPart?.out1.color,'#800080')
  p.parts[0].power='off'
  assert.equal(devices(p).observe({25:1,21:1,22:1}).rgb,0)
  // The green channel and ground must always be distinct physical contacts.
  assert.equal(new Set(training.find(m=>m.family==='led-rgb')!.pins.map(x=>x.id)).size,5)
})

test('Chấm theo phản ứng, chặn đèn luôn sáng và chuỗi phát lại sai đầu vào',()=>{
  const trial={lesson:'street',variant:0} as const
  assert.notDeepEqual(stimulus(trial,0),stimulus({...trial,variant:1},0))
  const evaluate=evaluator(trial)
  const result=evaluate({kind:'frame',event:'test',us:0,wait:600,devices:{adc:3686},
    state:{notes:[],levels:{25:1},lights:[{id:'any',ma:4}]}})
  assert.equal(result?.pass,false)
})

test('Nút B3F kéo lên ngoài, giữ, nhả, mất dây và khởi tạo lại',()=>{
  const p=lessonProject('button','test','')
  const sim=circuit(p)
  for(const state of [0,1,1,0,1,0]){
    sim.setButtons(state)
    assert.deepEqual(sim.errors,[])
    assert.equal(sim.read(33),1-state)
    sim.drive(25,1-sim.read(33))
    assert.equal(sim.snapshot().lights[0].ma>0,!!state)
  }
  sim.setButtons(1)
  assert.equal(circuit(p).read(33),1)
  p.wires=p.wires.filter(w=>w.to!=='b1.A16')
  assert.throws(()=>circuit(p).read(33),/thả nổi/)
})

test('Vẫn chặn đấu trực tiếp LED vào GPIO khi chân kia đã về GND',()=>{
  const p=lessonProject('blink','test','')
  p.insertions=p.insertions.filter(([lead])=>lead!=='d1.A')
  p.wires[0].to='d1.A'
  assert.match(circuit(p).errors.join(' '),/thiếu điện trở/)
})
