import test from 'node:test'
import assert from 'node:assert/strict'
import {kits,empty,origin,tick,distance,toggleSlot,missing,validAssembly} from '../../packages/robotics/workshop.ts'
import {validBench,environment,output,type Bench} from '../../packages/model/bench.ts'
import {inventory} from '../../packages/model/inventory.ts'
import {upgrade,validate} from '../../packages/model/lab.ts'
import demo from '../../examples/blink/project.json' with {type:'json'}
import type {Project} from '../../packages/model/project.ts'
import {createBus,greenhouse,topic} from '../../packages/protocols/greenhouse.ts'

test('Cách ly topic, mất mạng, nối lại và hủy đăng ký',()=>{
  const a=greenhouse(),b=greenhouse()
  assert.equal(a.transmit(32,true),32)
  assert.equal(a.transmit(29,false),undefined)
  assert.deepEqual(a.history,['32'])
  assert.deepEqual(b.history,[])
  assert.equal(a.transmit(27,true),27)
  const bus=createBus(),messages:string[]=[]
  const unsubscribe=bus.subscribe(topic,value=>messages.push(value))
  bus.publish(topic+'/x','1',true)
  bus.publish(topic,'2',true)
  unsubscribe()
  bus.publish(topic,'3',true)
  assert.deepEqual(messages,['2'])
})

const car=kits.car.map(s=>s.id),drone=kits.drone.map(s=>s.id)
const cmd={turn:0,forward:1,wall:1,reverse:false,lift:.6,payload:0,cut:false,avoid:true}
test('Khớp và dây độc lập, tháo lan truyền, kiểm tra dữ liệu nhập',()=>{
  for(const v of ['car','drone'] as const){
    let ids:string[]=[]
    for(const s of kits[v])ids=toggleSlot(v,ids,s.id)
    assert.equal(missing(v,ids).length,0)
    assert.deepEqual(toggleSlot(v,ids,'base'),[])
  }
  assert.ok(!validAssembly({...empty(),car:['wheel0']}))
  assert.ok(!validAssembly({...empty(),drone:['base','base']}))
  assert.ok(!toggleSlot('car',car,'motor0').includes('lead0'))
  assert.ok(toggleSlot('car',car,'lead0').includes('wheel0'))
})
test('Đầu đo và phanh, ngắt từng kênh và reset',()=>{
  const p=origin()
  assert.equal(distance(p,1,false),.882)
  assert.equal(distance(p,1,true),Infinity)
  for(let i=0;i<360;i++)tick('car',car,p,cmd)
  assert.ok(Math.abs(distance(p,1,false)-.28)<.005)
  assert.equal(p.speed,0)
  tick('car',car,p,{...cmd,reverse:true})
  assert.ok(p.speed>0)
  tick('car',toggleSlot('car',car,'lead0'),p,{...cmd,avoid:false})
  assert.ok(p.yaw>0)
  tick('car',toggleSlot('car',car,'power'),p,cmd)
  assert.equal(p.speed,0)
  assert.equal(origin().z,0)
})
test('Giữ cao, tải, lệch rotor, mất lực và reset',()=>{
  const p=origin()
  for(let i=0;i<600;i++)tick('drone',drone,p,cmd)
  assert.ok(Math.abs(p.y-.6)<.001)
  assert.equal(p.yaw,0)
  for(let i=0;i<600;i++)tick('drone',drone,p,{...cmd,payload:150})
  assert.ok(p.y<.45)
  tick('drone',toggleSlot('drone',drone,'phase0'),p,cmd)
  assert.ok(p.yaw<0)
  for(let i=0;i<120;i++)tick('drone',drone,p,{...cmd,cut:true})
  assert.equal(p.y,0)
  assert.equal(origin().time,0)
})
const bench:Bench={version:1,inputs:['weather','button','dial','light','distance'],threshold:30,
  links:{fan:'weather',screen:'weather',rgb:'light',buzzer:'dial',servo:'distance',relay:'button'}}
test('Truyền tín hiệu, ngưỡng quạt, mất mạng, mất nguồn',()=>{
  const e=environment()
  assert.equal(output(bench,'screen',e).text,'25 °C · 60 % RH')
  assert.equal(output(bench,'rgb',e).level,0)
  assert.equal(output(bench,'rgb',{...e,light:20}).level,1)
  assert.equal(output(bench,'buzzer',e).text,'600 Hz')
  assert.equal(output(bench,'servo',e).text,'108°')
  assert.equal(output(bench,'relay',{...e,button:true}).level,1)
  assert.equal(output(bench,'fan',{...e,weather:30}).level,1)
  assert.equal(output(bench,'fan',{...e,weather:29},true).level,1)
  assert.equal(output(bench,'fan',{...e,weather:28},true).level,0)
  assert.equal(output(bench,'fan',{...e,weather:35,network:false}).level,0)
  for(const k of Object.keys(bench.links))assert.equal(output(bench,k as keyof Bench['links'],{...e,power:false}).level,0)
  assert.equal(output(bench,'fan',environment()).level,0)
  assert.ok(!validBench({...bench,inputs:[]}))
})
test('Giữ thiết kế v2, BOM và từ chối khóa lạ',()=>{
  const p=upgrade(demo as Project,'print(1)')
  const q=validate(JSON.parse(JSON.stringify({...p,bench,assembly:{version:1,car,drone}})))
  assert.deepEqual(q.bench,bench)
  assert.deepEqual(q.assembly?.drone,drone)
  assert.match(inventory(q),/jumper-wire,2/)
  assert.match(inventory(q),/Liên kết ảo,6/)
  assert.throws(()=>validate({...q,assembly:{...empty(),car:['bad']}}))
  assert.throws(()=>validate({...q,bench:{...bench,links:{constructor:'dial'}}}))
})
