import {moduleFor,training} from '../../packages/catalog/training.ts'
import {hardware,hardwareFor} from '../../packages/catalog/hardware.ts'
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
const families=ids.filter(id=>id!==virtualButton).map(id=>id===tactileButton?'push-button':moduleFor(id)?.family??hardwareFor(id)?.family??id)
families.push('jumper-wire')
assert.deepEqual([...families].sort(),[...planned.filter(p=>p.stage==='MVP').map(p=>p.id),...hardware.map(m=>m.family)].sort())
assert.ok(hardware.every(m=>planned.some(p=>p.id===m.family)))
for(const mod of training){
  assert.equal(mod.pins.length,new Set(mod.pins.map(p=>p.id)).size,mod.type)
  assert.ok(mod.pins.every(p=>p.label&&p.id))
}
console.log(JSON.stringify({planned:planned.length,partFiles:files,web,bom:bom.split('\r\n').slice(1),
  mapped:{[tactileButton]:'push-button',jumper:'jumper-wire'},variants:hardware.map(m=>[m.type,m.family]),functionalAdapters:training.map(m=>[m.type,m.family]),virtual:[virtualButton,'usb-power'],
  signals:signalStock.map(row=>row.id),outsideCircuit:planned.filter(p=>!families.includes(p.id)).map(p=>p.id)},null,2))
