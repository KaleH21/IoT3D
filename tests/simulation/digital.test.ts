import {inventory} from '../../packages/model/inventory.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { circuit } from '../../packages/circuit/digital.ts'
import {bands} from '../../packages/model/resistance.ts'
import {center,place,placementIssue,wireIssue,removePart} from '../../packages/assembly-engine/place.ts'
import {boardInfo,pinInfo,pinAliases,connectionsAt} from '../../packages/scene-3d/inspect.ts'
import {appendLog,monitorCsv,diagnosticLine,gateBytes,serialQueue,type LogLine} from '../../packages/runtime/session.ts'
import { blankProject, upgrade, validate, spec, tactileButton, virtualButton } from '../../packages/model/lab.ts'
import { anchors, headerError, local } from '../../packages/scene-3d/layout.ts'
import { switchLanguage } from '../../packages/model/language.ts'
import {limitMemory,utf8Strings} from '../../packages/runtime/c/limits.ts'
import {boundedPython,pythonPages} from '../../packages/runtime/micropython/budget.ts'
import {createRequire} from 'node:module'

const read=(name:string)=>readFileSync(new URL('../../examples/blink/'+name,import.meta.url),'utf8')
const demo=()=>upgrade(JSON.parse(read('project.json')),read('main.py'))
test('Tra cứu GPIO không đổi trạng thái mạch và giữ lỗi đọc chân thả nổi',()=>{
  const sim=circuit(demo())
  const before=sim.snapshot()
  assert.equal(sim.inspectInput(26),'floating')
  assert.throws(()=>sim.read(26),/thả nổi/)
  assert.deepEqual(sim.snapshot(),before)
  sim.drive(26,1)
  assert.equal(sim.inspectInput(26),1)
  sim.drive(26,null)
  assert.equal(sim.inspectInput(26),'floating')
  assert.equal(boardInfo([0,0,12])?.reference,'U1 · CP2102N-A02-GQFN28')
  assert.equal(boardInfo([0,0,22])?.reference,'J1 · USB_CON8')
})
test('MicroPython áp dụng trần trang khi nạp và từ chối cấu trúc không khớp',async()=>{
  const require=createRequire(new URL('../../apps/web/package.json',import.meta.url))
  const original=readFileSync(require.resolve('@micropython/micropython-webassembly-pyscript/micropython.wasm'))
  const copy=Buffer.from(original)
  const bounded=boundedPython(original)
  assert.deepEqual(original,copy)
  assert.throws(()=>boundedPython(new Uint8Array()),/memory section/)
  const module=await WebAssembly.compile(bounded)
  const imports:WebAssembly.Imports={}
  for(const item of WebAssembly.Module.imports(module)){
    assert.equal(item.kind,'function')
    ;(imports[item.module]??={})[item.name]=()=>0
  }
  const instance=await WebAssembly.instantiate(module,imports)
  const memory=instance.exports.memory as WebAssembly.Memory
  assert.equal(memory.buffer.byteLength,pythonPages*65536)
  assert.throws(()=>memory.grow(1),RangeError)
})
test('C giới hạn số trang WASM, bảo toàn mức tối đa thấp hơn và từ chối compiler lạ',()=>{
  const unit={setupMemory:(min:number,max?:number)=>[min,max]}
  limitMemory(unit)
  assert.throws(()=>unit.setupMemory(129),/8 MiB/)
  assert.throws(()=>limitMemory({}),/Compiler/)
  const pages:number[]=[]
  const other={setupMemory:(_min:number,max?:number)=>pages.push(max!)}
  limitMemory(other)
  other.setupMemory(17)
  other.setupMemory(17,32)
  assert.deepEqual(pages,[128,32])
})
test('C chỉ mã hóa chuỗi thường và giữ nguyên số dòng, comment, ký tự và escape',()=>{
  const prefix='// "Đèn"\n/* "đ" */\nchar c=\'đ\';\n'
  assert.equal(utf8Strings(prefix+'puts("đ7\\n");'),prefix+'puts("\\304\\2217\\n");')
})
test('Serial UTF-8 qua vòng đệm, từ chối cả gói khi đầy, phiên mới rỗng',()=>{
  const gate=new SharedArrayBuffer(gateBytes)
  const tx=serialQueue(gate),rx=serialQueue(gate)
  assert.ok(tx.write('a'.repeat(255)))
  assert.equal(tx.write('đ'),false)
  assert.equal(rx.available(),255)
  for(let i=0;i<255;i++)assert.equal(rx.read(),97)
  assert.ok(tx.write('đ\r\n'))
  assert.deepEqual(Array.from({length:5},rx.read),[196,145,13,10,-1])
  assert.ok(tx.write('b'))
  assert.equal(serialQueue(new SharedArrayBuffer(gateBytes)).read(),-1)
})
test('Không nhảy nhầm dòng trong header hoặc câu lệnh trùng',()=>{
  const error='Location:\nL20: int a = ;\n           ^'
  assert.equal(diagnosticLine(error,'#include <stdio.h>\nint a = ;',false),2)
  assert.equal(diagnosticLine(error,'int a = ;\nint a = ;',false),undefined)
  assert.equal(diagnosticLine('File "<stdin>", line 2','a\nb',true),2)
})
test('Dự án mới giữ loại xưởng và bắt đầu với thiết kế trống',()=>{
  for(const kind of ['circuit','car','drone'] as const){
    const p=validate(JSON.parse(JSON.stringify(blankProject(kind,'Bài tự lắp'))))
    assert.equal(p.kind,kind)
    assert.deepEqual([p.parts,p.wires,p.insertions,p.program.source,p.program.boardId],[[],[],[],'',''])
    assert.equal(p.assembly,undefined)
  }
})
test('Nút nhấn ảo truyền mức số qua dây và trở về mức thấp khi reset',()=>{
  const p=demo()
  p.parts.push({id:'s1',type:virtualButton,version:1,positionMm:[0,0,30],turn:0})
  p.wires.push({id:'signal',from:'s1.OUT',to:'u1.J2-5',color:'#2773ae'})
  assert.throws(()=>circuit(validate(p)).read(34),/thả nổi/)
  p.wires.push({id:'reference',from:'s1.GND',to:'u1.J3-1',color:'#171924'})
  const sim=circuit(validate(p))
  assert.equal(sim.read(34),0)
  sim.setButtons(1)
  assert.equal(sim.read(34),1)
  sim.setButtons(0)
  assert.equal(sim.read(34),0)
  assert.equal(circuit(p).read(34),0)
})
test('Mở bản MicroPython cũ, giữ cả hai tệp khi chuyển ngôn ngữ và nhập lại',()=>{
  const p=demo()
  const py=p.program.source
  switchLanguage(p,'c',read('main.c'))
  assert.equal(validate(p).program.entry,'main.c')
  p.program.source='int main(void) { return 0; }'
  const copy=validate(JSON.parse(JSON.stringify(p)))
  switchLanguage(copy,'micropython','')
  assert.equal(copy.program.source,py)
  switchLanguage(copy,'c','')
  assert.equal(copy.program.source,p.program.source)
  assert.throws(()=>validate({...p,program:{...p.program,entry:'main.py'}}))
  assert.throws(()=>validate({...p,program:{...p.program,alternateSource:123}}))
})
test('Giữ sketch và cả hai nguồn từ dự án v2 cũ khi đổi ngôn ngữ',()=>{
  const p=demo()
  const python=p.program.source
  p.program.alternateSource=''
  switchLanguage(p,'arduino',read('main.ino'))
  const restored=validate(JSON.parse(JSON.stringify(p)))
  assert.equal(restored.program.entry,'main.ino')
  assert.equal(restored.program.source,read('main.ino'))
  switchLanguage(restored,'c',read('main.c'))
  assert.equal(restored.program.source,'')
  switchLanguage(restored,'micropython','')
  assert.equal(restored.program.source,python)
  switchLanguage(restored,'arduino','')
  assert.equal(restored.program.source,read('main.ino'))
  assert.throws(()=>validate({...restored,program:{...restored.program,savedSources:{other:'code'}}}))
})
test('Tín hiệu ảo theo mạng, từ chối lái chồng và reset',()=>{
  const p=demo()
  p.inputGpio=34
  p.wires.push({id:'w3',from:'u1.J2-5',to:'u1.J2-10',color:'#000000'})
  const sim=circuit(validate(p))
  sim.setInput(1)
  assert.equal(sim.read(26),1)
  assert.throws(()=>sim.drive(26,0),/tín hiệu ảo/)
  assert.equal(circuit(p).read(26),0)
  assert.throws(()=>validate({...p,inputGpio:6}))
})
test('v1 → v2 giữ nguồn, nội dung và chân khi xuất nhập',()=>{
  const p=demo()
  assert.deepEqual(validate(JSON.parse(JSON.stringify(p))),p)
  assert.equal(p.program.source,read('main.py'))
  assert.equal(p.wires[1].id,'w1')
  assert.equal(anchors(p).size,212)
  for (const turn of [0,1,2,3]){
    p.parts[1].turn=turn
    const map=anchors(p)
    assert.deepEqual(map.get('d1.A'),map.get('b1.D7'))
  }
})
test('Từ chối tệp hỏng, vị trí vô hạn, đường dẫn lạ, chân bận và phiên bản mới',()=>{
  const p=demo()
  assert.throws(()=>validate({...p,schemaVersion:3}))
  assert.throws(()=>validate({...p,program:{...p.program,entry:'../main.py'}}))
  assert.throws(()=>validate({...p,program:{...p.program,source:'x'.repeat(32769)}}))
  assert.throws(()=>validate({...p,wires:[...p.wires,{...p.wires[0],id:'other'}]}))
  p.parts[0].positionMm[0]=Infinity
  assert.throws(()=>validate(p))
})
test('Dòng qua LED, reset, đổi ID, vị trí, thứ tự, màu và nhóm tương đương',()=>{
  const p=demo()
  p.parts.reverse()
  p.parts[0].id='light'
  p.parts[3].positionMm=[1,0,0]
  p.parts[3].turn=1
  p.wires[0].to='b1.C3'
  p.wires[0].color='#55ccdd'
  for(const pair of p.insertions)pair[0]=pair[0].replace('d1','light')
  const sim=circuit(validate(p))
  sim.drive(25,1)
  assert.equal(sim.snapshot().lights[0].ma.toFixed(2),'3.94')
  sim.drive(25,0)
  assert.equal(sim.snapshot().lights[0].ma,0)
  assert.equal(circuit(p).snapshot().lights[0].ma,0)
})
test('GND hở, đảo LED, đổi GPIO, mất nguồn và chập nguồn',()=>{
  const p=demo()
  const wire=p.wires.pop()!
  const off=()=>{const s=circuit(p);s.drive(25,1);assert.equal(s.snapshot().lights[0].ma,0)}
  off()
  p.wires.push(wire)
  const s=circuit(p);s.drive(26,1);assert.equal(s.snapshot().lights[0].ma,0)
  p.insertions[2][1]='b1.D8';p.insertions[3][1]='b1.D7'
  off()
  assert.match(circuit(p).snapshot().notes[0],/đảo cực/)
  p.parts[0].power='off'
  assert.throws(()=>circuit(p).drive(25,1),/đang tắt/)
  p.parts[0].power='virtual-usb'
  p.wires.push({id:'short',from:'u1.J2-1',to:'b1.B8',color:'#ff0000'})
  assert.throws(()=>circuit(p).drive(25,1),/Chập nguồn/)
})
test('Đầu vào, thả nổi, chân flash và xung đột động',()=>{
  const p=demo()
  p.wires.push({id:'link',from:'u1.J2-5',to:'u1.J2-10',color:'#000000'})
  const sim=circuit(p)
  assert.throws(()=>sim.drive(34,1),/chỉ nhận/)
  assert.throws(()=>sim.drive(7,1),/flash/)
  assert.throws(()=>sim.read(34),/thả nổi/)
  sim.drive(26,1)
  assert.equal(sim.read(34),1)
  p.wires[2].to='u1.J2-11';p.wires[2].from='u1.J2-10'
  const other=circuit(p)
  other.drive(26,1)
  assert.throws(()=>other.drive(27,0),/Xung đột/)
  assert.equal(other.read(27),1)
})
test('Hai LED có trạng thái độc lập',()=>{
  const p=demo()
  p.parts.push({...p.parts[2],id:'r2',ohms:1000},{...p.parts[3],id:'d2'})
  for(const [from,to] of [['u1.J2-10','r2.1'],['r2.2','d2.A'],['d2.K','u1.J3-1']])
    p.wires.push({id:'w'+p.wires.length,from,to,color:'#555555'})
  const s=circuit(validate(p))
  s.drive(26,1)
  assert.deepEqual(s.snapshot().lights.map(l=>l.ma),[0,1.3])
  s.drive(25,1);s.drive(26,0)
  assert.deepEqual(s.snapshot().lights.map(l=>l.ma.toFixed(2)),['3.94','0.00'])
})
test('Màu điện trở 4 và 5 vòng giữ đúng giá trị',()=>{
  const names=(n:number)=>bands(n).map(b=>b.name)
  assert.deepEqual(names(1),['Nâu','Đen','Vàng kim','Vàng kim'])
  assert.deepEqual(names(4700),['Vàng','Tím','Đỏ','Vàng kim'])
  assert.deepEqual(names(123),['Nâu','Đỏ','Cam','Đen','Vàng kim'])
  assert.deepEqual(names(10000000),['Nâu','Đen','Lam','Vàng kim'])
  for(const r of [0,1234,2.5,1e8])assert.deepEqual(names(r),[])
})
test('Kéo breadboard giữ tất cả chân, dây và nhóm lỗ sau khi lưu',()=>{
  const p=demo()
  const old=anchors(p)
  const next=place(p,p.parts[1],[31,0,-7])
  const loaded=validate(JSON.parse(JSON.stringify(next)))
  const moved=anchors(loaded)
  assert.equal(moved.size,212)
  for(const [id,[x,y,z]] of old){
    const [a,b,c]=moved.get(id)!
    const delta=id.startsWith('u1.')?[0,0]:[11,-7]
    assert.ok(Math.abs(a-x-delta[0])<1e-6&&Math.abs(c-z-delta[1])<1e-6&&y===b,id)
  }
  assert.deepEqual(loaded.wires,p.wires)
  assert.deepEqual(loaded.insertions,p.insertions)
  assert.deepEqual(anchors(p),old)
  assert.equal(removePart(loaded,loaded.parts[1]).insertions.length,0)
})
test('Tự cắm LED, rút và không chiếm lỗ đang dùng',()=>{
  const p=demo()
  const led={...p.parts[3],id:'d2'}
  const at=center(p,p.parts[3])
  const blocked=place(p,led,at)
  assert.deepEqual(blocked.insertions,p.insertions)
  assert.match(placementIssue(blocked,led.id)!,/lỗ trống/)
  const next=validate(place(p,led,[at[0],0,at[2]+6*2.54]))
  assert.equal(placementIssue(next,led.id),undefined)
  assert.deepEqual(next.insertions.slice(-2),[['d2.A','b1.D13'],['d2.K','b1.D14']])
  assert.deepEqual(place(next,next.parts.at(-1)!,[-10,0,0]).insertions,p.insertions)
})
test('Xóa và thêm lại bo giữ code, bỏ dây và tín hiệu cũ',()=>{
  const p=demo()
  p.inputGpio=34
  const empty=validate(removePart(p,p.parts[0]))
  assert.equal(empty.program.boardId,'')
  assert.equal(empty.inputGpio,undefined)
  assert.equal(empty.wires.length,0)
  assert.throws(()=>circuit(empty).drive(25,1))
  const restored=validate(place(empty,p.parts[0],[-45,0,0]))
  assert.deepEqual(restored.program,p.program)
})
test('Tra cứu đúng GPIO, dây hai chiều và các chân GND riêng của V4',()=>{
  const p=demo()
  const aliases=pinAliases(p.parts)
  assert.equal(aliases.get('u1.J2-9'),'IO25 GPIO25')
  assert.equal(aliases.get('u1.J3-14'),'IO0 GPIO0')
  assert.deepEqual([...aliases].filter(([,label])=>label==='GND').map(([id])=>id),['u1.J2-14','u1.J3-1','u1.J3-7'])
  const info=pinInfo(p.parts[0],'J2-9')
  assert.equal(info.gpio,25)
  assert.ok(info.source?.endsWith('#j2'))
  assert.deepEqual(connectionsAt(p,info.terminal!),['b1.A3'])
  assert.deepEqual(connectionsAt(p,'b1.A3'),['u1.J2-9'])
  assert.deepEqual(connectionsAt(p,'d1.A'),['b1.D7'])
  p.wires=[]
  assert.deepEqual(connectionsAt(p,info.terminal!),[])
})
test('Tra cứu 212 điểm và năm vùng của bo',()=>{
  const p=demo()
  for(const a of p.parts)for(const pin of spec(a).pins)assert.ok(pinInfo(a,pin.id).text)
  for(const [x,z] of [[0,-10],[0,12],[0,24],[-7,22],[7,22]])assert.ok(boardInfo([x,0,z]))
  assert.equal(boardInfo([0,0,7]),undefined)
})
test('Monitor giới hạn riêng từng kênh, thoát dấu nháy và công thức CSV',()=>{
  let lines:LogLine[]=[]
  for(let i=0;i<110;i++)lines=appendLog(lines,{us:i,kind:'output',text:'ok'})
  for(let i=0;i<125;i++)lines=appendLog(lines,{us:200+i,kind:'gpio',text:'on'})
  assert.equal(lines.length,200)
  assert.equal(lines[0].us,10)
  assert.equal(lines[100].us,225)
  assert.ok(monitorCsv([{us:12,kind:'output',text:'=1,"x"'}]).endsWith(`12,output,"'=1,""x"""`))
})

test('DevKitC V4 nhìn từ trước, khoảng cách tâm và mép PCB theo mm',()=>{
  const esp=demo().parts[0]
  for(const header of ['J2','J3'] as const)assert.ok(headerError(header)<1e-10)
  const [left,,front]=local(esp.type,'J2-1')
  const [right,,back]=local(esp.type,'J3-19')
  assert.ok(Math.abs(right-left-25.4)<1e-10)
  assert.ok(Math.abs(13.97-right-1.30)<1e-10)
  assert.ok(Math.abs(24.13-back-1.29)<1e-10)
  assert.ok(Math.abs(back-front-18*2.54)<1e-10)
})

test('Điểm uốn giao nhau, di chuyển và xoay giữ mạch và dữ liệu v2',()=>{
  const original=demo()
  const current=(p:typeof original)=>{
    const sim=circuit(validate(p))
    sim.drive(25,1)
    return sim.snapshot()
  }
  const expected=current(original)
  const p=structuredClone(original)
  for(const wire of p.wires)wire.bendsMm=[[0,12,0],[12,20,-4]]
  for(let turn=0;turn<4;turn++){
    p.parts[0].turn=turn
    p.parts[1].positionMm=[25+turn,0,10]
    const restored=validate(JSON.parse(JSON.stringify(p)))
    assert.deepEqual(restored,p)
    assert.deepEqual(current(restored),expected)
    assert.equal(anchors(restored).size,212)
  }
  for(const point of [[0,0,0],[301,10,0],[0,81,0],[0,NaN,0],['0',12,2],[0,12]]){
    assert.throws(()=>validate({...p,wires:[{...p.wires[0],bendsMm:[point]}]}))
  }
  assert.throws(()=>validate({...p,wires:[{...p.wires[0],bendsMm:Array(9).fill([1,12,3])}]}))
  assert.deepEqual(original,demo())
})

test('Vùng bao theo góc quay, cả khi tâm nằm ngoài bo và hai LED cắm lỗ khác nhau',()=>{
  const p=demo()
  const esp=p.parts[0]
  const near=place(p,esp,[-18,0,0])
  assert.equal(placementIssue(near,esp.id),undefined)
  near.parts[0].turn=1
  assert.match(placementIssue(near,esp.id)!,/Va chạm/)
  const extra={...p.parts[3],id:'second'}
  const [x,,z]=center(p,p.parts[3])
  const adjacent=place(p,extra,[x+2.54,0,z])
  assert.equal(adjacent.insertions.length,6)
  assert.match(placementIssue(adjacent,extra.id)!,/Va chạm/)
  assert.equal(placementIssue(p,'b1'),undefined)
})

test('Dây xuyên thân LED, đi cao, trở lại thân bo và tiếp xúc đúng đầu cắm',()=>{
  const p=demo(),wire=p.wires[0]
  const [x,,z]=center(p,p.parts[3])
  const saved=structuredClone(p)
  assert.match(wireIssue(p,wire,[[x-12,11,z],[x+12,11,z]])!,/WIRE_BODY.*d1/)
  assert.equal(wireIssue(p,wire,[[x-12,17,z],[x+12,17,z]]),undefined)
  assert.equal(wireIssue(p,wire,[[-45,4,0],[-45,12,0],[10,12,0],[10,5,0]]),undefined)
  assert.match(wireIssue(p,wire,[[-45,4,0],[-45,12,0],[-45,4,0],[10,12,0]])!,/u1/)
  assert.deepEqual(p,saved)
})

test('B3F-1000 nhìn từ trên, đổi tiếp điểm, nhả và nạp lại không mất chương trình',()=>{
  const p=demo()
  p.parts.push({id:'s1',type:tactileButton,version:1,turn:0,positionMm:[-13,0,12]})
  p.wires[1].to='s1.1'
  p.wires.push({id:'wContact',from:'s1.3',to:'b1.A8',color:'#2773ae'})
  const restored=validate(JSON.parse(JSON.stringify(p)))
  assert.deepEqual(restored,p)
  assert.match(inventory(restored),/omron-b3f-1000,1/)
  assert.match(inventory(restored),/jumper-wire,3/)
  const pins=spec(p.parts[4]).pins.map(pin=>pin.id)
  assert.deepEqual(pins,['1','2','3','4'])
  assert.deepEqual(pins.map(id=>local(tactileButton,id)),[[3.25,0,2.25],[-3.25,0,2.25],[3.25,0,-2.25],[-3.25,0,-2.25]])
  for(const end of ['2','3','4']){
    p.wires[2].from='s1.'+end
    const sim=circuit(p)
    sim.drive(25,1)
    for(const state of [0,1,0]){
      sim.setButtons(state)
      assert.equal(sim.snapshot().lights[0].ma>0,end==='2'||!!state)
    }
  }
  p.wires[2].to='u1.J2-1'
  const sim=circuit(p)
  assert.deepEqual(sim.errors,[])
  sim.setButtons(1)
  assert.match(sim.errors.join(' '),/Chập nguồn/)
  sim.setButtons(0)
  assert.deepEqual(sim.errors,[])
})
