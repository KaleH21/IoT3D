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
    if(trySnap&&(part.type==='led-red'||part.type==='resistor'))snap(next,part,at)
  }
  return next
}

// Conservative plan-view envelopes. Attached leads may enter their own base.
export function footprint(p:Lab,item:Part,points=anchors(p)) {
  const {type,id,turn}=item
  if(type===board||type===plate){
    const [w,h]=type===plate?[18,24]:[13.97,29.02]
    const [x,,z]=world(item,[0,0,type===board?-1.15:0])
    return {x,z,w:turn%2?h:w,h:turn%2?w:h}
  }
  const [a,b]=spec(item).pins.map(pin=>points.get(id+'.'+pin.id)!)
  const dx=Math.abs(a[0]-b[0]),dz=Math.abs(a[2]-b[2])
  const length=Math.hypot(dx,dz)||1
  const [half,radius]=type==='resistor'?[4.1,1.4]:type==='led-red'?[0,2.8]:[5.8,3.5]
  return {x:(a[0]+b[0])/2,z:(a[2]+b[2])/2,
    w:Math.max(dx/2+.24,(dx*half+dz*radius)/length,type==='led-red'?radius:0),
    h:Math.max(dz/2+.24,(dz*half+dx*radius)/length,type==='led-red'?radius:0)}
}

export function placementIssue(p:Lab,id:string) {
  const points=anchors(p)
  const boxes=p.parts.map(part=>({...footprint(p,part,points),part}))
  const attachments=p.insertions.map(pair=>pair.map(end=>end.split('.')[0]))
  const moving=new Set([id,...attachments.filter(([,base])=>base===id).map(([lead])=>lead)])
  for(const a of boxes){
    if(!moving.has(a.part.id))continue
    for(const b of boxes){
      if(a===b||attachments.some(pair=>pair.includes(a.part.id)&&pair.includes(b.part.id)))continue
      if(Math.abs(a.x-b.x)>=a.w+b.w||Math.abs(a.z-b.z)>=a.h+b.h)continue
      if(b.part.type===plate&&['led-red','resistor'].includes(a.part.type))
        return 'Cần hai lỗ trống cùng cột. Thả vào giữa hai lỗ hoặc đặt ngoài bảng để nối thủ công.'
      return 'Va chạm giữa '+a.part.id+' và '+b.part.id+'. Hãy chọn vị trí khác.'
    }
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
