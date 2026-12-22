import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildConnectivity} from '../packages/circuit/connectivity.ts'
import type {Project, PartSpec} from '../packages/model/project.ts'

const read = (file: string) => JSON.parse(readFileSync(new URL('../'+file,import.meta.url),'utf8'))
const sample: Project = read('examples/blink/project.json')
const specs: PartSpec[] = sample.parts.map(p=>read('packages/catalog/'+p.type+'/part.json'))
const build = (p = sample) => buildConnectivity(p,specs)
test('Đúng biến thể và đúng chân GPIO25',()=>{
  assert.equal(specs[0].pins.length,38)
  assert.equal(specs[0].pins.find(p=>p.id==='J2-9')?.gpio,25)
  assert.equal(specs[0].pins.find(p=>p.id==='J2-5')?.role,'input-only')
})
test('Mạch mẫu có đủ ba nhóm kết nối cần thiết',()=>{
  const {connected,conflicts} = build()
  assert.deepEqual(conflicts,[])
  assert.ok(connected('u1.J2-9','r1.1'))
  assert.ok(connected('r1.2','d1.A'))
  assert.ok(connected('d1.K','u1.J3-7'))
  assert.ok(!connected('r1.1','r1.2'))
  assert.ok(!connected('d1.A','d1.K'))
})
test('Hai bên rãnh giữa tách biệt',()=>{
  assert.ok(!build().connected('b1.E7','b1.F7'))
})
test('Đổi màu dây không đổi kết nối',()=>{
  const p=structuredClone(sample)
  p.wires[0].color='#000000'
  assert.ok(build(p).connected('u1.J2-9','r1.1'))
})
test('Rút dây GND làm hở mạch',()=>{
  const p=structuredClone(sample)
  p.wires.pop()
  assert.ok(!build(p).connected('d1.K','u1.J2-14'))
})
test('Báo chập 3V3 với GND qua bảng cắm',()=>{
  const p=structuredClone(sample)
  p.wires.push({from:'u1.J2-1',to:'b1.B8',color:'red'})
  assert.ok(build(p).conflicts.length>0)
})
test('Phát hiện chân lạ',()=>{
  const p=structuredClone(sample)
  p.wires[0].to='b1.A20'
  assert.throws(()=>build(p),/Không tìm thấy/)
})
test('Không cắm hai lần vào cùng một lỗ',()=>{
  const p=structuredClone(sample)
  p.wires[0].to='b1.B3'
  assert.throws(()=>build(p),/đã được dùng/)
})
