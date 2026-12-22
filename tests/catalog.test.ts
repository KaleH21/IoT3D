import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import type {PartSpec, Project} from '../packages/model/project.ts'
import {buildConnectivity} from '../packages/circuit/connectivity.ts'

const read = (path: string) => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'))
const example: Project = read('examples/blink/project.json')
const specs: PartSpec[] = example.parts.map(p => read('packages/catalog/' + p.type + '/part.json'))
const spec = (name: string) => specs.find(s => s.type === name)!

test('Không có chân trùng hay nhóm tham chiếu chân lạ', () => {
  for (const part of specs) {
    const ids = new Set(part.pins.map(pin => pin.id))
    assert.equal(ids.size, part.pins.length)
    for (const group of part.internalGroups) {
      assert.ok(group.length > 1)
      for (const pin of group) assert.ok(ids.has(pin))
    }
  }
})
test('Mỗi lỗ trong 170 lỗ chỉ thuộc một trong 34 nhóm năm', () => {
  const board = spec('breadboard-mini')
  assert.equal(board.pins.length, 170)
  assert.equal(board.internalGroups.length, 34)
  assert.equal(new Set(board.internalGroups.flat()).size, 170)
  for (const group of board.internalGroups) assert.equal(group.length,5)
})
test('Mọi hàng đều đúng chiều thông mạch và không nối sang hàng bên cạnh',()=>{
  const {connected} = buildConnectivity(example, specs)
  for(let i=1; i<=17; i++) {
    assert.ok(connected('b1.A'+i,'b1.E'+i))
    assert.ok(connected('b1.F'+i,'b1.J'+i))
    assert.ok(!connected('b1.E'+i,'b1.F'+i))
    if(i<17) assert.ok(!connected('b1.E'+i,'b1.E'+(i+1)))
  }
})
test('Ba chân GND trên bo thuộc một mạng',()=>{
  const {connected} = buildConnectivity(example,specs)
  assert.ok(connected('u1.J2-14','u1.J3-1'))
  assert.ok(connected('u1.J2-14','u1.J3-7'))
  assert.ok(!connected('u1.J2-14','u1.J2-1'))
})
test('Đổi điểm cắm trong cùng hàng và đảo thứ tự vẫn thông mạch',()=>{
  const p = structuredClone(example)
  p.parts.reverse()
  p.wires[0].to='b1.C3'
  p.wires.reverse()
  const result = buildConnectivity(p,specs)
  assert.ok(result.connected('u1.J2-9','r1.1'))
  assert.deepEqual(result.conflicts,[])
})
test('Tách GPIO khi chuyển đầu dây sang hàng khác',()=>{
  const p = structuredClone(example)
  p.wires[0].to='b1.A4'
  assert.ok(!buildConnectivity(p,specs).connected('u1.J2-9','r1.1'))
})
test('Không chấp nhận trùng ID linh kiện',()=>{
  const p = structuredClone(example)
  p.parts.push({...p.parts[0]})
  assert.throws(()=>buildConnectivity(p,specs),/trùng/)
})
test('Thiếu đúng phiên bản thì không tự đổi sang phiên bản khác',()=>{
  const p = structuredClone(example)
  p.parts[0].version=9999
  assert.throws(()=>buildConnectivity(p,specs),/Thiếu định nghĩa/)
})
