import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {makeDraft} from '../component-generator/index.mjs'

// Match by physical ID, never by row number, label or nearest hole.
export function mapTerminals(sheet,layout){
  if(layout?.unit!=='mm'||layout.view!=='top'||sheet.view!=='top'||sheet.unit!=='mm')
    throw Error('Cần hai bảng nhìn từ trên, đơn vị mm')
  if(!Array.isArray(sheet.pins)||!layout.pins||typeof layout.pins!=='object'||Array.isArray(layout.pins))
    throw Error('Thiếu bảng chân')
  if(!Number.isSafeInteger(sheet.page)||sheet.page<1||!sheet.datasheet||
    layout.source!==sheet.datasheet+'#page='+sheet.page)
    throw Error('Bảng chân và tọa độ phải cùng tài liệu và số trang')
  const ids=new Set(sheet.pins.map(pin=>pin.id))
  const extras=Object.keys(layout.pins).filter(id=>!ids.has(id))
  if(extras.length)throw Error('ID ngoài bảng chân: '+extras.join(', '))
  const pins=sheet.pins.map(pin=>{
    if(!Object.hasOwn(layout.pins,pin.id))throw Error('Thiếu điểm cắm '+pin.id)
    return {...pin,at:layout.pins[pin.id]}
  })
  const candidate=structuredClone({...sheet,pins})
  makeDraft(candidate)
  return candidate
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv.length!==4)throw Error('Cần phiếu JSON và tệp tọa độ JSON')
  const read=file=>JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''))
  const result=mapTerminals(read(process.argv[2]),read(process.argv[3]))
  process.stdout.write(JSON.stringify(result,null,2)+'\n')
}
