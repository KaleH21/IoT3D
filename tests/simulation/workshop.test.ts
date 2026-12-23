import {boardProject,network,nextNode,starter} from '../../packages/protocols/room.ts'
import {busTrace} from '../../packages/protocols/trace.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import {kits,empty,origin,physicsClock,tick,distance,toggleSlot,missing,validAssembly} from '../../packages/robotics/workshop.ts'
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
test('BOM nhà kính tách hai bo, không trộn dây Blink, không xuất mã người học',()=>{
  const p=upgrade(demo as Project,'print(1)')
  const before=inventory(p)
  assert.doesNotMatch(before,/Nhà kính/)
  const room={...starter,A:'print("mã riêng")'}
  const q=validate({...p,greenhouse:room})
  const rows=inventory(q).split('\r\n')
  for(const id of ['A','B'] as const){
    const model=boardProject(id,room[id])
    assert.ok(rows.includes('Nhà kính '+id+',jumper-wire,'+model.wires.length))
    for(const part of model.parts)assert.ok(rows.includes('Nhà kính '+id+','+part.type+',1'))
  }
  assert.ok(rows.includes('Nhà kính B,Quạt ảo,1'))
  assert.ok(rows.includes('Bàn điện,jumper-wire,2'))
  assert.doesNotMatch(inventory(q),/mã riêng/)
  assert.equal(inventory(p),before)
})
test('Tháo bộ điều khiển chỉ bỏ dây phụ thuộc của phương tiện đó khỏi BOM',()=>{
  for(const vehicle of ['car','drone'] as const){
    const p=upgrade(demo as Project,'')
    p.assembly={version:1,car,drone}
    const before=inventory(p).split('\r\n')
    p.assembly[vehicle]=toggleSlot(vehicle,p.assembly[vehicle],'control')
    const after=inventory(validate(p)).split('\r\n')
    assert.ok(before.includes(vehicle+',Dây Pin → điều khiển,1'))
    assert.ok(!after.includes(vehicle+',Dây Pin → điều khiển,1'))
    assert.ok(after.includes(vehicle+',Pin ảo,1'))
    const other=(row:string)=>!row.startsWith(vehicle+',')
    assert.deepEqual(after.filter(other),before.filter(other))
  }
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

test('Xe và drone chạy cùng chuỗi lệnh tại 30, 60 và 144 FPS',()=>{
  for(const v of ['car','drone'] as const){
    function replay(fps:number){
      const p=origin(),advance=physicsClock(),trace:ReturnType<typeof origin>[]=[]
      const ids=v==='car'?car:drone
      for(let i=0;i<fps*5;i++)advance(1000/fps,()=>{
        tick(v,ids,p,{...cmd,turn:p.time<120?.2:0,wall:p.time<180?1:.6,
          payload:p.time<240?0:150,cut:p.time>=480})
        if(p.time%30===0)trace.push(structuredClone(p))
      })
      assert.equal(p.time,600)
      return trace
    }
    const reference=replay(30)
    assert.deepEqual(replay(60),reference)
    assert.deepEqual(replay(144),reference)
  }
  let steps=0
  const advance=physicsClock()
  for(const elapsed of [NaN,-1,0,5000])advance(elapsed,()=>steps++)
  assert.equal(steps,18)
})

test('Chủ đề cục bộ tách dữ liệu, hết hạn riêng và không lưu gói sau khi mất mạng',()=>{
  const bus=network(0)
  bus.send(0,0)
  bus.send(100,500,'greenhouse/humidity')
  bus.send(65535,600,'room-2/adc_raw')
  assert.equal(bus.read(1),0)
  assert.equal(bus.read(4000),-1)
  assert.equal(bus.read(4000,'greenhouse/humidity'),100)
  assert.equal(bus.read(4500,'greenhouse/humidity'),-1)
  assert.equal(bus.read(4500,'room-2/adc_raw'),65535)
  assert.equal(bus.read(4500,'room-2/adc'),-1)
  for(const key of ['','/a','a//b','x/#','x/+','x'.repeat(65)])assert.throws(()=>bus.send(1,5000,key))
  for(const value of [-1,65536,1.5])assert.throws(()=>bus.send(value,5000))
  for(let i=0;i<32;i++)assert.equal(bus.send(i,5000,'a/'+i),true)
  assert.equal(bus.send(0,5000,'extra'),false)
  assert.equal(bus.send(0,9000,'extra'),true)
  bus.connect(false)
  bus.connect(true)
  assert.equal(bus.read(9000,'extra'),-1)
  const p=boardProject('A',starter.A)
  const old={A:starter.A,B:starter.B,temperature:25,seed:0}
  assert.deepEqual(validate({...p,greenhouse:old}).greenhouse,old)
  for(const humidity of [-1,101,1.5,null])assert.throws(()=>validate({...p,greenhouse:{...old,humidity}}))
})

test('Nhà kính tách VM, dự án, lịch và thời hạn mẫu',()=>{
  const a=boardProject('A',starter.A),b=boardProject('B',starter.B)
  assert.notEqual(a.program.boardId,b.program.boardId)
  assert.equal(nextNode({A:20}),undefined)
  assert.equal(nextNode({B:30,A:30}),'A')
  assert.equal(nextNode({A:31,B:30}),'B')
  const x=network(0),y=network(0)
  x.send(33,10)
  assert.equal(y.read(10),-1)
  assert.equal(x.read(4009),33)
  assert.equal(x.read(4010),-1)
  x.connect(false)
  assert.equal(x.send(32,5000),false)
  x.connect(true)
  assert.equal(x.read(5001),-1)
  const run=()=>{const n=network(37);return Array.from({length:24},(_,i)=>n.send(31,i))}
  assert.deepEqual(run(),run())
  assert.equal(new Set(run()).size,2)
  assert.deepEqual(validate({...a,greenhouse:starter}).greenhouse,starter)
  for(const patch of [{A:null},{seed:1.2},{temperature:51},{B:'a'.repeat(32769)},{extra:true}])
    assert.throws(()=>validate({...a,greenhouse:{...starter,...patch}}))
})

test('UART 8N1, SPI lấy mẫu cạnh lên, I²C ghi 0x3C và NACK',()=>{
  assert.deepEqual(busTrace('UART',1).lines.TX,[1,0,1,0,0,0,0,0,0,0,1])
  const spi=busTrace('SPI',0x83).lines
  assert.deepEqual(spi.MOSI!.filter((_,i)=>spi.SCK![i]),[1,0,0,0,0,0,1,1])
  for(const address of [60,61]){
    const {SCL,SDA}=busTrace('I²C',255,address).lines
    assert.deepEqual(SDA!.slice(2,-3).filter((_,i)=>SCL![i+2]),
      address===60?[0,1,1,1,1,0,0,0,0,1,1,1,1,1,1,1,1,0]:[0,1,1,1,1,0,1,0,1])
  }
  assert.throws(()=>busTrace('SPI',256))
})
