import {levelFor} from '../packages/scene-3d/quality.ts'
import {training} from '../packages/catalog/training.ts'
import {hardware} from '../packages/catalog/hardware.ts'
import {draft,checkBatch} from '../tools/quality/catalog-batch.mjs'
import {validateCatalog,validateVariant,validatePart,validateMechanical,localAsset} from '../tools/asset-validator/index.mjs'
import {libraryStock,matchesPart} from '../apps/web/src/catalog.ts'
import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {makeDraft,saveDraft} from '../tools/component-generator/index.mjs'
import {mapTerminals} from '../tools/pin-editor/index.mjs'
import {measureButton} from '../apps/web/tools/check-button.mjs'
import type {PartSpec, Project} from '../packages/model/project.ts'
import {buildConnectivity} from '../packages/circuit/connectivity.ts'

const read = (path: string) => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'))
const example: Project = read('examples/blink/project.json')
const specs: PartSpec[] = example.parts.map(p => read('packages/catalog/' + p.type + '/part.json'))
const spec = (name: string) => specs.find(s => s.type === name)!

test('Ghép theo ID vật lý dù đảo dòng, từ chối sai mặt, thừa, thiếu và hoán đổi chân',()=>{
  const sheet=read('tools/component-generator/b3f.example.json')
  const layout=read('packages/catalog/omron-b3f-1000/anchors.json')
  const input=structuredClone(sheet)
  input.pins.reverse()
  for(const pin of input.pins)delete pin.at
  const mapped=mapTerminals(input,layout)
  assert.deepEqual(mapped.pins.reverse(),sheet.pins)
  assert.equal(input.pins[0].at,undefined)
  assert.throws(()=>mapTerminals(input,{...layout,view:'bottom'}),/nhìn từ trên/)
  assert.throws(()=>mapTerminals({...input,page:5},layout),/số trang/)
  assert.throws(()=>mapTerminals(input,{...layout,pins:{...layout.pins,5:[0,0,0]}}),/ngoài bảng/)
  assert.throws(()=>mapTerminals(input,{...layout,pins:{}}),/Thiếu điểm/)
  const reversed={...layout.pins,1:layout.pins[2],2:layout.pins[1]}
  assert.throws(()=>mapTerminals(input,{...layout,pins:reversed}),/pins/)
})

test('Phiếu có số trang tạo bản nháp ổn định và không ghi đè',()=>{
  const input=read('tools/component-generator/b3f.example.json')
  const draft=makeDraft(input)
  assert.deepEqual(draft,makeDraft(structuredClone(input)))
  assert.deepEqual(draft.part,read('packages/catalog/omron-b3f-1000/part.json'))
  assert.equal(draft.reference.page,4)
  assert.equal(draft.status,'draft')
  for(const field of ['license','revision','pins[0].logic'])assert.ok(draft.missing.includes(field))
  assert.equal(draft.missing.includes('photos'),false)
  assert.ok(makeDraft({...input,photos:input.photos.slice(0,1)}).missing.includes('photos'))
  assert.throws(()=>makeDraft({...input,type:'../other'}),/type/)
  assert.throws(()=>makeDraft({...input,pins:input.pins.slice(1)}),/internalGroups/)
  const dir=mkdtempSync(join(tmpdir(),'iotlab-draft-'))
  const folder=pathToFileURL(dir+'/')
  try{
    const {file}=saveDraft(input,folder)
    const before=readFileSync(new URL(file),'utf8')
    assert.throws(()=>saveDraft({...input,page:8},folder),/EEXIST/)
    assert.equal(readFileSync(new URL(file),'utf8'),before)
  }finally{rmSync(dir,{recursive:true})}
})

test('Hồ sơ kho và chân B3F v1 không được thiếu, đổi hướng hoặc trùng ID',()=>{
  const id='omron-b3f-1000'
  assert.ok(validateCatalog().some(row=>row.type===id&&row.anchors))
  const part=read('packages/catalog/'+id+'/part.json')
  const anchors=read('packages/catalog/'+id+'/anchors.json')
  const mechanical=read('packages/catalog/'+id+'/mechanical.json')
  assert.throws(()=>validateMechanical(part,anchors,{...mechanical,pitch:[5.08,5.08]}),/pitch/)
  assert.throws(()=>validateMechanical(part,anchors,{...mechanical,page:3}),/source/)
  assert.throws(()=>validatePart(id,part,{...anchors,view:'bottom'}),/view/)
  assert.throws(()=>validatePart(id,part,{...anchors,unit:'cm'}),/unit/)
  assert.throws(()=>validatePart(id,part,{...anchors,pins:{...anchors.pins,1:anchors.pins[2],2:anchors.pins[1]}}),/pins/)
  assert.throws(()=>validatePart(id,{...part,pins:part.pins.slice(1)},anchors),/internalGroups/)
  assert.throws(()=>validatePart(id,{...part,pins:[...part.pins,part.pins[0]]},anchors),/pins/)
  assert.throws(()=>validatePart(id,part,undefined),/view/)
  assert.throws(()=>validatePart('resistor',spec('resistor'),{unit:'mm',pins:{1:[0,0,Infinity],2:[0,1,0]}}),/pins.1/)
  assert.throws(()=>localAsset('packages/catalog','../model/lab.ts'),/ngoài gói/)
  assert.throws(()=>localAsset('packages/catalog','missing.glb'),/ENOENT/)
})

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

test('GLB B3F · cả bốn chân khớp điểm nối ở mặt tựa và đầu chân tại ba mức chi tiết',async()=>{
  for(const lod of [0,1,2])assert.equal((await measureButton(lod)).measured.length,8)
})

test('Tên linh kiện mới không chứa hoặc nằm trong tên khác của kho',()=>{
  for(const {type,title} of hardware)for(const other of libraryStock){
    if(other.id===type)continue
    assert.ok(!title.includes(other.title)&&!other.title.includes(title),title+' / '+other.title)
  }
})

test('Hồ sơ biến thể C03 đủ nguồn, giới hạn và chân nằm trong thân',()=>{
  const id='sparkfun-bob-12009'
  const [part,anchors,mechanical]=['part','anchors','mechanical'].map(name=>read('packages/catalog/'+id+'/'+name+'.json'))
  // Independent of the anchor file: rows 10.16 mm apart, 2.54 mm pitch, as in the .brd.
  assert.ok(Math.abs(anchors.pins.LV1[2]-anchors.pins.HV1[2]-10.16)<1e-9)
  assert.ok(Math.abs(anchors.pins.LV2[0]-anchors.pins.LV1[0]-2.54)<1e-9)
  assert.throws(()=>validateVariant(part,{...anchors,pins:{...anchors.pins,LV:[9,1,0]}},mechanical),/pins.LV/)
  assert.throws(()=>validateVariant(part,anchors,{...mechanical,photos:mechanical.photos.slice(1)}),/photos/)
  assert.throws(()=>validateVariant(part,anchors,{...mechanical,limits:[]}),/profile/)
})

test('GLB ba mức cho từng mô-đun, vật liệu và chi tiết động không bị mất',()=>{
  const extra=['esp32-devkitc-v4-wroom32e','breadboard-mini','omron-b3f-1000','led-red','resistor','fan',...hardware.map(m=>m.type)]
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
      if(family==='dht11'){
        const leads=doc.accessors[doc.meshes[doc.nodes[names.indexOf('headers')].mesh].primitives[0].attributes.POSITION]
        assert.equal(leads.max[2],11.75)
        assert.equal(leads.min[2],3.75)
        assert.ok(Math.abs((leads.max[1]+leads.min[1])/2-2.75)<.001)
        if(lod!==2)assert.ok(names.includes('ink'))
      }
      if(family==='fan')assert.ok(names.includes('rotor'))
      if(family==='led-red')assert.ok(names.includes('lens')&&names.includes('indicator'))
      if(family==='resistor')assert.ok([0,1,2,3,4].every(i=>names.includes('band'+i)))
      if(family==='omron-b3f-1000'){
        const bounds=(name:string)=>doc.accessors[doc.meshes[doc.nodes[names.indexOf(name)].mesh].primitives[0].attributes.POSITION]
        const leads=bounds('headers'),cap=bounds('plunger')
        assert.equal(leads.min[1],-3.5)
        assert.ok(Math.abs(leads.max[0]-leads.min[0]-7.7)<.001)
        assert.ok(Math.abs(cap.max[1]-4.3)<.001)
        assert.ok(Math.abs(cap.max[0]-cap.min[0]-3.5)<.001)
      }
      const real=hardware.find(m=>m.type===family)
      if(real){
        const all=doc.nodes.map((n:{mesh:number})=>doc.accessors[doc.meshes[n.mesh].primitives[0].attributes.POSITION])
        for(const [axis,size] of [[0,real.body[0]],[2,real.body[1]]] as const){
          const span=Math.max(...all.map((a:{max:number[]})=>a.max[axis]))-Math.min(...all.map((a:{min:number[]})=>a.min[axis]))
          assert.ok(Math.abs(span-size)<.45,family+' axis '+axis+' '+span+' vs '+size)
        }
        const top=Math.max(...all.map((a:{max:number[]})=>a.max[1])),floor=Math.min(...all.map((a:{min:number[]})=>a.min[1]))
        assert.ok(Math.abs(top-real.body[2])<.12&&Math.abs(floor)<.08,family+' height '+floor+' '+top)
      }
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
