import planned from '../../planning/catalog.json' with {type:'json'}
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const pending=planned.filter(p=>p.stage==='expansion'&&p.state==='planned')
export function draft(category){
  const rows=pending.filter(p=>p.category===category)
  assert.ok(rows.length&&rows.length<=20,'Cần một nhóm có từ 1 tới 20 mục chưa triển khai')
  return rows.map(({id})=>({id,revision:'',datasheet:'',photos:[],pins:[]}))
}
export function checkBatch(rows){
  assert.ok(Array.isArray(rows)&&rows.length>0&&rows.length<=20)
  const ids=new Set()
  const url=value=>typeof value==='string'&&URL.canParse(value)&&new URL(value).protocol==='https:'
  const text=value=>typeof value==='string'&&value.trim().length>0
  for(const {id,revision,datasheet,photos,pins} of rows){
    assert.ok(pending.some(p=>p.id===id)&&!ids.has(id),'Mục trùng hoặc ngoài danh sách mở rộng')
    ids.add(id)
    assert.ok(text(revision)&&url(datasheet),id+' thiếu phiên bản hoặc tài liệu')
    assert.ok(Array.isArray(photos)&&new Set(photos).size>=2&&photos.every(url),id+' cần ảnh nhiều góc')
    assert.ok(Array.isArray(pins)&&pins.length>0&&pins.every(text)&&new Set(pins).size===pins.length,id+' cần danh sách chân riêng biệt')
  }
  return ids.size
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [, ,op,arg,out]=process.argv
  if(op==='draft'&&out)writeFileSync(out,JSON.stringify(draft(arg),null,2)+'\n',{flag:'wx'})
  else if(op==='check'&&arg)console.log(checkBatch(JSON.parse(readFileSync(arg,'utf8'))),'mục đủ trường hồ sơ, cần đối chiếu thủ công.')
  else throw Error('catalog-batch.mjs draft boards file.json | check file.json')
}
