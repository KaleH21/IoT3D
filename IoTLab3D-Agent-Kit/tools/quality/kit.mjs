import assert from 'node:assert/strict'
import {existsSync, readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../../', import.meta.url)))
const load = file => JSON.parse(readFileSync(file,'utf8'))
const phases = load('planning/phases.json')
const catalog = load('planning/catalog.json')
if(process.argv.includes('--status')){
  console.table(phases.map(({id, title, status}) => ({id, title, status})))
  const next = phases.find(p => p.status !== 'done')
  console.log(next ? 'Đọc tiếp ' + next.prompt : 'Đã đánh dấu xong mọi mốc. Đối chiếu bằng chứng trước phát hành.')
  process.exit(0)
}
for(const f of ['PROMPT_IOTLAB_3D.md','AGENTS.md','STATUS.md','docs/acceptance.md','docs/architecture.md','examples/blink/main.py','tests/fixtures/acceptance.json']){
  assert.ok(readFileSync(f,'utf8').trim().length>0,'Thiếu nội dung '+f)
}
const seen = new Map()
assert.ok(phases.length>=10)
for (const p of phases){
  assert.ok(!seen.has(p.id) && /^M[0-9]+$/.test(p.id), p.id)
  assert.ok(['todo','doing','blocked','done'].includes(p.status),p.id)
  assert.ok(existsSync(p.prompt), p.prompt)
  for(const parent of p.dependsOn) {
    assert.ok(seen.has(parent),parent)
    if(p.status==='done') assert.equal(seen.get(parent),'done','Thiếu mốc '+parent)
  }
  if(p.status==='done'){
    const evidence=readFileSync('docs/evidence/'+p.id+'.md','utf8')
    assert.ok(evidence.trim().length>100,'Thiếu bằng chứng '+p.id)
  }
  seen.set(p.id,p.status)
}
assert.equal(new Set(catalog.map(part=>part.id)).size, catalog.length, 'Trùng ID catalog')
assert.ok(catalog.filter(p=>p.stage==='MVP').length>=15)
for (const p of catalog.filter(p=>p.state==='seed-data')){
  const spec=load('packages/catalog/'+p.id+'/part.json')
  assert.equal(p.id,spec.type)
  assert.ok(spec.pins.length>0)
}
const cases=load('tests/fixtures/acceptance.json')
assert.equal(new Set(cases.map(c=>c.id)).size,cases.length)
for(const c of cases.filter(c=>c.edgesUs)){
  assert.deepEqual(c.edgesUs,[[0,1],[c.highMs*1000,0],[(c.highMs+c.lowMs)*1000,1]])
}
console.log('Đã kiểm tra cấu trúc '+phases.length+' mốc, '+catalog.length+' mục kế hoạch, '+cases.length+' mô tả ca thử. Chưa chạy mô phỏng bằng lệnh này.')
