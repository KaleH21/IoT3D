import {readdirSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import planned from '../../planning/catalog.json' with {type:'json'}
import {catalog,blankProject,board,tactileButton,virtualButton} from '../../packages/model/lab.ts'
import {inventory} from '../../packages/model/inventory.ts'
import {circuitStock,signalStock} from '../../apps/web/src/catalog.ts'

const folder=new URL('../../packages/catalog/',import.meta.url)
const files=readdirSync(folder).filter(id=>existsSync(new URL(id+'/part.json',folder))).sort()
const web=circuitStock.map(row=>row.id)
const ids=catalog.map(part=>part.type).sort()
assert.deepEqual(files,ids)
assert.deepEqual(web.filter(id=>!['jumper','usb-power'].includes(id)).sort(),ids)
const project=blankProject('circuit','BOM')
project.parts=catalog.map(({type,version},i)=>({type,version,id:'p'+i,turn:0,positionMm:[0,0,0],
  ...(type===board?{power:'virtual-usb'}:{}),...(type==='resistor'?{ohms:330}:{})}))
const bom=inventory(project)
for(const id of ids)assert.ok(bom.includes(','+id+(id==='resistor'?' 330 Ω':'')+',1'),id)
const families=ids.filter(id=>id!==virtualButton).map(id=>id===tactileButton?'push-button':id)
families.push('jumper-wire')
for(const family of families)assert.ok(planned.some(p=>p.id===family),family)
console.log(JSON.stringify({planned:planned.length,partFiles:files,web,bom:bom.split('\r\n').slice(1),
  mapped:{[tactileButton]:'push-button',jumper:'jumper-wire'},virtual:[virtualButton,'usb-power'],
  signals:signalStock.map(row=>row.id),outsideCircuit:planned.filter(p=>!families.includes(p.id)).map(p=>p.id)},null,2))
