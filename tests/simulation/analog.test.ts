import test from 'node:test'
import assert from 'node:assert/strict'
import {analyze,type Network,type Sample} from '../../packages/circuit/analog.ts'
import {dividerProject,prepareMeter} from '../../packages/circuit/meter.ts'
import {validate,tactileButton,board} from '../../packages/model/lab.ts'
import {placementIssue,removePart} from '../../packages/assembly-engine/place.ts'
import {transient,type Drive} from '../../packages/circuit/transient.ts'

test('Biên sự kiện nguồn, tiếp điểm và thứ tự cùng µs độc lập nhịp đọc',()=>{
  const p=dividerProject(),m={...p.meter!,load:'C' as const}
  const {branches,ground,positive,probe}=prepareMeter(p,m)
  const net={ground,branches,rails:[{node:positive,volts:5}]}
  const events:Drive[]=[
    {us:75,sequence:2,rail:positive,volts:0},
    {us:75,sequence:1,rail:positive,volts:3},
    {us:100,sequence:3,contact:'r2',closed:false},
    {us:150,sequence:4,contact:'r2',closed:true}
  ]
  const generate=()=>transient(net,50,200,events)
  const trace=[...generate()]
  assert.deepEqual(trace.map(x=>x.us),[50,75,100,150,200])
  assert.ok(trace[1].volts[probe]>trace[0].volts[probe]&&trace[2].volts[probe]<trace[1].volts[probe])
  assert.equal(trace[2].volts[positive],0)
  assert.equal(trace[3].amps.r2,undefined)
  assert.ok(trace[4].amps.r2>0)
  const paused=generate()
  assert.deepEqual(paused.next().value,trace[0])
  assert.deepEqual([...paused],trace.slice(1))
  assert.equal(net.rails[0].volts,5)
  assert.throws(()=>[...transient(net,50,200,[events[0],events[0]])],/EVENT/)
  assert.throws(()=>[...transient(net,50,200,[{us:0,sequence:1,contact:'@load',closed:true}])],/CONTACT/)
})

function near(v:number,target:number,tolerance=1e-10){
  assert.ok(Math.abs(v-target)<=tolerance,v+' vs '+target)
}

for(const parallel of [false,true])test(parallel?'Hai nhánh độc lập':'Phân áp, dòng và công suất',()=>{
  const p=dividerProject(parallel),m=p.meter!
  for(const a of p.parts)assert.equal(placementIssue(p,a.id),undefined)
  const s=prepareMeter(p,m).step()
  near(s.volts[m.positive],5)
  near(s.volts[m.ground],0)
  near(s.volts[parallel?m.positive:m.probe],parallel?5:2.5,1e-9)
  near(s.injections[m.positive],parallel?.01:.0025)
  near(s.injections[m.ground],-s.injections[m.positive])
  for(const id of ['r1','r2']){
    near(s.amps[id],parallel?.005:.0025)
    near(s.watts[id],parallel?.025:.00625)
  }
  near(s.residual,0)
  p.parts.reverse();p.insertions.reverse()
  assert.deepEqual(prepareMeter(p,m).step(),s)
  p.parts[0].ohms=3000
  const changed=prepareMeter(p,m).step()
  if(parallel)near(changed.injections[m.positive],5/1000+5/3000)
  else near(changed.volts[m.probe],3.75,1e-9)
  near(prepareMeter(p,m).step(undefined,false).injections[m.positive],0)
})

const network:Network={ground:'g',rails:[{node:'p',volts:6}],branches:[
  {kind:'R',id:'a',a:'p',b:'x',value:1000},
  {kind:'R',id:'b',a:'x',b:'y',value:1000},
  {kind:'R',id:'c',a:'y',b:'g',value:1000}
]}
test('Nhiều nút và thứ tự ID',()=>{
  const n=structuredClone(network)
  n.branches.reverse().forEach((e,i)=>e.id='r'+i)
  for(const net of [network,n]){
    const s=analyze(net)
    near(s.volts.x,4);near(s.volts.y,2);near(s.residual,0)
    for(const i of Object.values(s.amps))near(i,.002)
  }
})
test('Thiếu mốc, xung đột, nút thả nổi, sai thông số, mạng suy biến',()=>{
  const run=(change:Partial<Network>)=>analyze({...network,...change})
  assert.throws(()=>run({ground:''}),/NO_REFERENCE/)
  assert.throws(()=>run({rails:[]}),/NO_SOURCE/)
  assert.throws(()=>run({rails:[...network.rails,{node:'p',volts:3}]}),/CONFLICT/)
  assert.throws(()=>run({branches:[network.branches[1]]}),/FLOATING/)
  assert.throws(()=>run({branches:[{kind:'R',id:'r',a:'p',b:'g',value:NaN}]}),/VALUE/)
  assert.throws(()=>run({branches:[{kind:'diode',id:'d',a:'x',b:'p',drop:1,ohms:10}]}),/SINGULAR/)
})
test('Dây, tiếp điểm B3F, chập, hở, mất đầu đo và thiếu mô hình',()=>{
  const p=dividerProject(),m=p.meter!
  assert.throws(()=>prepareMeter(p,{...m,probe:'b1.A2'}),/PROBE/)
  p.insertions[2][1]='b1.D8'
  assert.throws(()=>prepareMeter(p,m),/OPEN/)
  p.parts.push({type:tactileButton,id:'s1',version:1,positionMm:[60,0,0],turn:0})
  p.wires.push({id:'w1',from:'s1.1',to:'b1.A7',color:'#000000'},{id:'w2',from:'s1.3',to:'b1.A8',color:'#000000'})
  assert.throws(()=>prepareMeter(p,m),/OPEN/)
  near(prepareMeter(p,m,['s1']).step().volts[m.probe],2.5)
  p.wires.push({id:'w3',from:m.positive,to:m.ground,color:'#000000'})
  assert.throws(()=>prepareMeter(p,m),/SHORT/)
  p.parts.push({type:board,id:'u1',version:1,positionMm:[80,0,0],turn:0})
  assert.throws(()=>prepareMeter(p,m),/MODEL/)
})
test('Cấu hình dự án được kiểm tra và xóa khi mất chân tham chiếu',()=>{
  const p=dividerProject()
  assert.deepEqual(validate(JSON.parse(JSON.stringify(p))),p)
  for(const change of [{stepUs:0},{positive:'unknown'},{extra:1},{volts:25},{load:'unknown'}])
    assert.throws(()=>validate({...p,meter:{...p.meter,...change}}))
  const next=removePart(p,p.parts[0])
  assert.ok(p.meter&&!validate(next).meter)
})
for(const load of ['C','L'] as const)test(load+' · nạp, xả, hội tụ, reset',()=>{
  const p=dividerProject()
  const errors=[100,200].map(n=>{
    const m={...p.meter!,load,stepUs:(load==='C'?5000:200)/n}
    const circuit=prepareMeter(p,m)
    let s:Sample|undefined
    const read=(x:Sample)=>load==='C'?x.volts[m.probe]/2.5:x.amps['@load']/.005
    const first=circuit.step()
    for(let i=0;i<n;i++)s=circuit.step(s)
    const charged=read(s!)
    assert.equal(s!.us,n*m.stepUs)
    for(let i=0;i<n;i++)s=circuit.step(s,false)
    near(read(s!),charged*Math.exp(-1),.002)
    assert.deepEqual(circuit.step(),first)
    return Math.abs(charged-1+Math.exp(-1))
  })
  assert.ok(errors[0]<.002&&errors[1]<.55*errors[0])
})
test('Diode thuận, khóa ngược và đánh thủng tuyến tính từng đoạn',()=>{
  const p=dividerProject()
  for(const load of ['diode','zener'] as const){
    const m={...p.meter!,load,threshold:1}
    const s=prepareMeter(p,m).step()
    near(s.volts[m.probe],1+1.5*10/510)
    near(s.amps['@load'],(load==='diode'?1:-1)*1.5/510)
    near(prepareMeter(p,{...m,volts:1}).step().amps['@load'],0)
  }
  const s=analyze({...network,branches:[...network.branches,{id:'d',kind:'diode',a:'g',b:'x',drop:.7,ohms:10}]})
  near(s.amps.d,0)
})
