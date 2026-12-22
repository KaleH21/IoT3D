import type {Lab} from './lab.ts'
import {kits} from '../robotics/workshop.ts'
import {loads,sensors,type Load} from './bench.ts'

export function inventory(p:Lab){
  const rows=new Map<string,number>()
  function add(area:string,item:string,count=1){
    const key=area+','+item
    if(count)rows.set(key,(rows.get(key)??0)+count)
  }
  for(const part of p.parts)add('Bàn điện',part.type+(part.ohms?' '+part.ohms+' Ω':''))
  add('Bàn điện','jumper-wire',p.wires.length)
  for(const v of ['car','drone'] as const){
    for(const s of kits[v])if(p.assembly?.[v].includes(s.id)){
      add(v,s.kind==='cable'?'Dây '+s.name:s.name)
    }
  }
  if(p.bench){
    for(const s of p.bench.inputs)add('Tín hiệu',sensors[s])
    for(const l of Object.keys(p.bench.links))add('Tín hiệu',loads[l as Load])
    add('Tín hiệu','Liên kết ảo',Object.values(p.bench.links).filter(Boolean).length)
  }
  return ['Khu vực,Linh kiện,Số lượng',...Array.from(rows,([key,n])=>key+','+n)].join('\r\n')
}
