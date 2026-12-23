import {levelFor} from '../packages/scene-3d/quality.ts'
import {training} from '../packages/catalog/training.ts'
import {draft,checkBatch} from '../tools/quality/catalog-batch.mjs'
import {libraryStock,matchesPart} from '../apps/web/src/catalog.ts'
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

test('Gộp công cụ Bàn tín hiệu vào tìm kiếm, giữ quạt riêng',()=>{
  assert.equal(libraryStock.length,new Set(libraryStock.map(x=>x.id)).size)
  for(const query of ['DHT22','HC-SR04','servo','nhiệt độ','photoresistor','relay','quạt']){
    const results=libraryStock.filter(p=>matchesPart(query,p.title+' '+p.keywords))
    assert.equal(results.length,1,query)
  }
})

test('Lô tiếp theo phải có mã riêng, nguồn, ảnh và chân',()=>{
  const rows=draft('boards')
  assert.throws(()=>checkBatch(rows))
  const row={...rows[0],revision:'test',datasheet:'https://example.org/doc',
    photos:['https://example.org/a','https://example.org/b'],pins:['a','b']}
  assert.equal(checkBatch([row]),1)
  assert.throws(()=>checkBatch([row,row]))
  assert.throws(()=>checkBatch([{...row,pins:['a','a']}]))
  assert.throws(()=>checkBatch([{...row,photos:['https://example.org/a','https://example.org/a']}]))
})

test('LOD giữ vùng đệm, chế độ tiết kiệm giới hạn thân chi tiết',()=>{
  assert.equal(levelFor(3,'auto',0),2)
  assert.equal(levelFor(4,'auto',2),2)
  assert.equal(levelFor(4,'auto',1),1)
  assert.equal(levelFor(8.5,'auto',1),1)
  assert.equal(levelFor(8.5,'auto',0),0)
  assert.equal(levelFor(12,'auto',2),0)
  assert.equal(levelFor(60,'eco',0),1)
})

test('GLB ba mức cho từng mô-đun, vật liệu và chi tiết động không bị mất',()=>{
  const extra=['esp32-devkitc-v4-wroom32e','breadboard-mini','omron-b3f-1000','led-red','resistor','fan']
  for(const family of [...training.map(m=>m.family),...extra]){
    let previous=Infinity
    for(const lod of [0,1,2]){
      const file=readFileSync(new URL('../apps/web/src/models/'+family+'-'+lod+'.glb',import.meta.url))
      assert.equal(file.toString('utf8',0,4),'glTF')
      assert.equal(file.readUInt32LE(4),2)
      assert.equal(file.readUInt32LE(8),file.length)
      const length=file.readUInt32LE(12)
      const doc=JSON.parse(file.toString('utf8',20,20+length))
      assert.equal(file.readUInt32LE(20+length),doc.buffers[0].byteLength)
      assert.deepEqual(doc.extensionsRequired,['EXT_meshopt_compression'])
      let triangles=0
      for(const {primitives} of doc.meshes){
        for(const primitive of primitives){
          const {attributes,indices,material}=primitive
          assert.ok(doc.materials[material].pbrMetallicRoughness)
          assert.equal(doc.accessors[attributes.NORMAL].count,doc.accessors[attributes.POSITION].count)
          triangles+=doc.accessors[indices].count/3
        }
      }
      for(const view of doc.bufferViews){
        const data=view.extensions?.EXT_meshopt_compression??view
        assert.ok(data.byteOffset+data.byteLength<=doc.buffers[0].byteLength)
      }
      for(const node of doc.nodes)assert.deepEqual(node.scale,[.001,.001,.001])
      const names=doc.nodes.map((n:{name:string})=>n.name)
      if(family==='fan')assert.ok(names.includes('rotor'))
      if(family==='led-red')assert.ok(names.includes('lens')&&names.includes('indicator'))
      if(family==='resistor')assert.ok([0,1,2,3,4].every(i=>names.includes('band'+i)))
      if(family==='omron-b3f-1000')assert.ok(names.includes('plunger'))
      if(family.startsWith('esp32'))assert.ok(names.includes('headers')&&names.includes('ink'))
      if(family==='breadboard-mini')assert.ok(names.includes('ink'))
      if(family==='sg90')assert.ok(names.includes('horn'))
      if(family==='led-rgb')assert.ok(names.includes('lens'))
      if(['relay-module','buzzer-passive'].includes(family))assert.ok(names.includes('indicator'))
      assert.ok(triangles>0&&triangles<previous,family+' LOD '+lod)
      previous=triangles
    }
  }
})
