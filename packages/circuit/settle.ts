import {chips,hardwareFor} from '../catalog/hardware.ts'
import type {Lab} from '../model/lab.ts'
import {analyze,AnalogFault,type Branch,type Network,type Sample} from './analog.ts'
import {chipBranches,chipNotes,nextState,sameState,type ChipState,type Memory} from './chips.ts'

const passive=/^(INP|INN|\d+IN[PN]|TRIG|THRES|RESET|VCC|VDD|VSS|GND|NC\d?)$/
// Keep only what has a path to a reference. Loose parts do nothing.
export function reachable(branches:Branch[],references:string[]){
  const seen=new Set(references)
  for(let size=-1;size!==seen.size;){
    size=seen.size
    for(const e of branches)if(seen.has(e.a)||seen.has(e.b)){seen.add(e.a);seen.add(e.b)}
  }
  return branches.filter(e=>seen.has(e.a))
}

// Solve the analogue network and the chips on it together. Every chip reads
// the same solved sample, so chips on one clock edge see the values before it.
// Gates that switch in perfect step can chase each other forever, as in a
// latch at power-up. Real ones never tie, so after a while change one at a time.
function oneGate(now:Memory,next:Memory):Memory {
  for(const [id,state] of Object.entries(next)){
    const before=now[id]
    if(!before||Object.keys(state.regs).length)continue
    const pin=Object.keys(state.out).find(name=>state.out[name]!==before.out[name])
    if(pin)return {...now,[id]:{...before,levels:state.levels,out:{...before.out,[pin]:state.out[pin]}}}
  }
  return next
}

export function chipNetwork(p:Lab,node:(pin:string)=>string,base:Branch[]){
  const ics=p.parts.filter(a=>Object.hasOwn(chips,a.type)).map(({id,type})=>({id,type,at:(pin:string)=>node(id+'.'+pin)}))
  const driven=new Set(ics.filter(({type})=>/^(nand|and|or|xor|not|595|165)$/.test(chips[type].chip.logic))
    .flatMap(({type,at})=>hardwareFor(type)!.pins.filter(({id})=>/^\dY$|^QHN?S?$/.test(id)).map(({id})=>at(id))))
  const touched=new Set(base.flatMap(e=>[e.a,e.b]))
  const used=new Set(touched)
  for(const {type,at} of ics)for(const {id:pin} of hardwareFor(type)!.pins)if(!passive.test(pin))used.add(at(pin))
  function solve(net:Omit<Network,'branches'>,stepUs:number,previous?:Sample,live=base):Sample {
    const references=[net.ground,...net.rails.map(r=>r.node)]
    for(const name of references)used.add(name)
    let memory:Memory=previous?.memory??{}
    for(let pass=0;pass<64;pass++){
      const branches=reachable([...live,...ics.flatMap(({id,type,at})=>chipBranches(id,type,at,memory[id],used))],references)
      const sample:Sample=branches.length?analyze({...net,branches},stepUs,stepUs?previous:undefined):
        {us:(previous?.us??0)+stepUs,volts:Object.fromEntries([[net.ground,0],...net.rails.map(r=>[r.node,r.volts])]),amps:{},watts:{},injections:{},residual:0}
      const next:Memory={}
      for(const {id,type,at} of ics){
        const state:ChipState|undefined=nextState(id,type,at,sample,memory[id],driven)
        if(state)next[id]=state
      }
      if(sameState(memory,next))return {...sample,memory:next}
      memory=pass<16?next:oneGate(memory,next)
    }
    throw new AnalogFault('OSCILLATION','Các IC đổi trạng thái liên tục trong cùng một thời điểm. Kiểm tra vòng phản hồi.')
  }
  // Branches in force for a solved sample, for tables and exports.
  const branchesAt=(s:Sample)=>[...base,...ics.flatMap(({id,type,at})=>chipBranches(id,type,at,s.memory?.[id],used))].filter(e=>s.amps[e.id]!==undefined)
  const notes=(s:Sample)=>ics.flatMap(({id,type,at})=>chipNotes(id,type,at,s,pin=>touched.has(at(pin))))
  return {ics,solve,branchesAt,notes}
}
