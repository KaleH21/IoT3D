import {board,plate,spec,type Lab,type Part} from '../model/lab.ts'
import {anchors,world,local,type Point} from '../scene-3d/layout.ts'

export function center(p:Lab,part:Part):Point {
  if(part.type===plate||part.type===board)return part.positionMm
  const points=anchors(p)
  const [a,b]=spec(part).pins.map(pin=>points.get(part.id+'.'+pin.id)!)
  return [(a[0]+b[0])/2,0,(a[2]+b[2])/2]
}

// Try two contacts on the same strip, along the numbered rows. Never cross the trench.
function snap(p:Lab,part:Part,position:Point) {
  const gap=part.type==='resistor'?4:1
  const occupied=new Set([...p.insertions.flat(),...p.wires.flatMap(w=>[w.from,w.to])])
  const ends=spec(part).pins.map(pin=>part.id+'.'+pin.id)
  if(ends.some(end=>occupied.has(end)))return
  let best=1.82
  let pair:string[]|undefined
  for(const base of p.parts.filter(a=>a.type===plate)){
    for(const pin of spec(base).pins){
      const last=Number(pin.id.slice(1))+gap
      if(last>17)continue
      const a=local(plate,pin.id)
      const [x,,z]=world(base,[a[0],0,a[2]+1.27*gap])
      const distance=Math.hypot(x-position[0],z-position[2])
      const ids=[base.id+'.'+pin.id,base.id+'.'+pin.id[0]+last]
      if(distance<best&&!ids.some(id=>occupied.has(id))){
        best=distance
        pair=ids
        part.turn=(base.turn+3)%4
        part.positionMm=[x,0,z]
      }
    }
  }
  if(pair)for(let i=0;i<2;i++)p.insertions.push([ends[i],pair[i]])
}

// Use the same computed design for the live preview and the undoable placement.
export function place(p:Lab,item:Part,at:Point,trySnap=true):Lab {
  const part={...item,positionMm:at}
  const parts=p.parts.filter(a=>a.id!==item.id)
  const index=p.parts.indexOf(item)
  parts.splice(index<0?parts.length:index,0,part)
  const next={...p,parts}
  if(item.type===board)next.program={...p.program,boardId:item.id}
  if(item.type!==board&&item.type!==plate){
    next.insertions=p.insertions.filter(([end])=>!end.startsWith(part.id+'.'))
    if(trySnap)snap(next,part,at)
  }
  return next
}

// A free part inside the breadboard would look connected and sink into the plastic.
export function placementIssue(p:Lab,id:string) {
  const item=p.parts.find(a=>a.id===id)
  if(!item||item.type===plate||item.type===board)return
  if(p.insertions.some(([lead])=>lead.startsWith(id+'.')))return
  const [x,,z]=item.positionMm
  for(const base of p.parts){
    if(base.type!==plate&&base.type!==board)continue
    const [w,h]=base.type===plate?[18,24]:[14,27]
    if(Math.abs(x-base.positionMm[0])<(base.turn%2?h:w)&&Math.abs(z-base.positionMm[2])<(base.turn%2?w:h))
      return base.type===plate?'Cần hai lỗ trống cùng cột. Thả vào giữa hai lỗ hoặc đặt ngoài bảng để nối thủ công.':
        'Đặt linh kiện cạnh ESP32 hoặc trên breadboard.'
  }
}

export function removePart(p:Lab,item:Part) {
  const has=(id:string)=>id.startsWith(item.id+'.')
  const next=structuredClone(p)
  for(const a of next.parts){
    if(item.type===plate && p.insertions.some(([lead,hole])=>has(hole)&&lead.startsWith(a.id+'.')))
      a.positionMm=center(p,a)
  }
  next.parts=next.parts.filter(a=>a.id!==item.id)
  next.wires=next.wires.filter(w=>!has(w.from)&&!has(w.to))
  next.insertions=next.insertions.filter(pair=>!pair.some(has))
  if(item.type===board){
    next.program.boardId=''
    delete next.inputGpio
  }
  return next
}
