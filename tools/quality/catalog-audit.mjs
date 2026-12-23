import {moduleFor,training} from '../../packages/catalog/training.ts'
import {hardware,hardwareFor} from '../../packages/catalog/hardware.ts'
import {readdirSync,existsSync,readFileSync} from 'node:fs'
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
assert.deepEqual([...families].sort(),[...planned.filter(p=>p.stage==='MVP').map(p=>p.id),'dht11',...hardware.map(m=>m.family)].sort())
assert.ok(hardware.every(m=>planned.some(p=>p.id===m.family)))
for(const mod of training){
  assert.equal(mod.pins.length,new Set(mod.pins.map(p=>p.id)).size,mod.type)
  assert.ok(mod.pins.every(p=>p.label&&p.id))
}
// Match the owning batch, never count an adapter as a verified physical variant.
const plans=new URL('../../plan/06-components/',import.meta.url)
const owners=new Map()
const phases=[]
for(const [index,total] of [15,29,17,34,11,10,30].entries()){
  const phase='C0'+(index+2)
  const files=readdirSync(plans).filter(f=>f.startsWith(phase+'-')&&f.endsWith('.md'))
  assert.equal(files.length,1,phase)
  const rows=readFileSync(new URL(files[0],plans),'utf8').split(/\r?\n/)
  const batch=[]
  for(const line of rows){
    const [,label,list]=line.split('|')
    if(!label?.trim().startsWith(phase+'-'))continue
    for(const [,id] of list.matchAll(/`([^`]+)`/g)){
      assert.ok(!owners.has(id),'Trùng ID '+id+' trong '+label+' và '+owners.get(id))
      owners.set(id,label.trim())
      batch.push(id)
    }
  }
  assert.equal(batch.length,total,phase)
  const onBoard=batch.filter(id=>families.includes(id))
  phases.push({phase,total,onBoard:onBoard.length,outsideCircuit:batch.filter(id=>!families.includes(id))})
}
assert.deepEqual([...owners.keys()].sort(),planned.map(p=>p.id).sort())
for(const part of planned)assert.equal(owners.get(part.id).startsWith('C02-'),part.stage==='MVP',part.id)
const coverage=planned.map(({id})=>({id,batch:owners.get(id),onBoard:families.includes(id)}))
if(process.argv.includes('--summary'))console.log(JSON.stringify({planned:planned.length,onBoard:coverage.filter(row=>row.onBoard).length,phases},null,2))
else console.log(JSON.stringify({planned:planned.length,coverage,partFiles:files,web,bom:bom.split('\r\n').slice(1),
  mapped:{[tactileButton]:'push-button',jumper:'jumper-wire'},variants:hardware.map(m=>[m.type,m.family]),functionalAdapters:training.map(m=>[m.type,m.family]),virtual:[virtualButton,'usb-power'],
  signals:signalStock.map(row=>row.id),outsideCircuit:planned.filter(p=>!families.includes(p.id)).map(p=>p.id)},null,2))
