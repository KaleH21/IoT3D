import {moduleFor} from '../catalog/training.ts'
import {hardwareFor} from '../catalog/hardware.ts'
import {board,plate,isPlate,isLeaded,isRigid,spec,tactileButton,type Lab,type Part} from '../model/lab.ts'
import {anchors,pose,world,local,type Point} from '../scene-3d/layout.ts'

export function center(p:Lab,part:Part):Point {
  if(isRigid(part.type)){
    const [x,,z]=pose(part,anchors(p)).at
    return [x,0,z]
  }
  if(moduleFor(part.type)||hardwareFor(part.type)&&!isLeaded(part.type)||part.type===plate||part.type===board||part.type===tactileButton)return part.positionMm
  const points=anchors(p)
  const [a,b]=spec(part).pins.map(pin=>points.get(part.id+'.'+pin.id)!)
  return [(a[0]+b[0])/2,0,(a[2]+b[2])/2]
}

// Try two contacts on the same strip, along the numbered rows. Never cross the trench.
function snap(p:Lab,part:Part,position:Point) {
  const gap=hardwareFor(part.type)?.leads?.gap??(part.type==='resistor'?4:1)
  const occupied=new Set([...p.insertions.flat(),...p.wires.flatMap(w=>[w.from,w.to])])
  const ends=spec(part).pins.map(pin=>part.id+'.'+pin.id)
  if(ends.some(end=>occupied.has(end)))return
  let best=1.82
  let pair:string[]|undefined
  for(const base of p.parts.filter(a=>isPlate(a.type))){
    for(const pin of spec(base).pins){
      const last=Number(pin.id.slice(1))+gap
      if(!(last<=(base.type===plate?17:63)))continue
      const a=local(base.type,pin.id)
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

// All terminals of a rigid part must meet free holes on separate strips.
function snapRigid(p:Lab,part:Part,position:Point) {
  const occupied=new Set([...p.insertions.flat(),...p.wires.flatMap(w=>[w.from,w.to])])
  const pins=spec(part).pins.map(pin=>pin.id)
  if(pins.some(pin=>occupied.has(part.id+'.'+pin)))return
  const holes:{id:string,x:number,z:number,strip:string}[]=[]
  const [wide,deep]=hardwareFor(part.type)!.body,reach=Math.hypot(wide,deep)/2+4
  for(const base of p.parts.filter(a=>isPlate(a.type)))spec(base).internalGroups.forEach((group,i)=>{
    for(const pin of group){
      const [x,,z]=world(base,local(base.type,pin))
      if(Math.hypot(x-position[0],z-position[2])<reach)holes.push({id:base.id+'.'+pin,x,z,strip:base.id+i})
    }
  })
  let best=1.9
  let found:{pairs:[string,string][],turn:number,at:Point}|undefined
  for(const turn of [part.turn,part.turn+1,part.turn+2,part.turn+3].map(t=>t%4)){
    const legs=pins.map(pin=>world({...part,turn,positionMm:[0,0,0]},local(part.type,pin)))
    for(const start of holes){
      const at:Point=[start.x-legs[0][0],0,start.z-legs[0][2]]
      const distance=Math.hypot(at[0]-position[0],at[2]-position[2])
      if(distance>=best-1e-6)continue
      const hits=legs.map(([x,,z])=>holes.find(h=>Math.hypot(h.x-at[0]-x,h.z-at[2]-z)<.35))
      if(hits.some(h=>!h||occupied.has(h.id))||new Set(hits.map(h=>h!.strip)).size<pins.length)continue
      best=distance
      found={turn,at,pairs:pins.map((pin,i)=>[part.id+'.'+pin,hits[i]!.id])}
    }
  }
  if(!found)return
  part.turn=found.turn
  part.positionMm=found.at
  p.insertions.push(...found.pairs)
}

// Use the same computed design for the live preview and the undoable placement.
export function place(p:Lab,item:Part,at:Point,trySnap=true):Lab {
  const part={...item,positionMm:at}
  const parts=p.parts.filter(a=>a.id!==item.id)
  const index=p.parts.indexOf(item)
  parts.splice(index<0?parts.length:index,0,part)
  const next={...p,parts}
  if(item.type===board)next.program={...p.program,boardId:item.id}
  if(item.type!==board&&!isPlate(item.type)){
    next.insertions=p.insertions.filter(([end])=>!end.startsWith(part.id+'.'))
    if(trySnap&&isLeaded(part.type))snap(next,part,at)
    if(trySnap&&isRigid(part.type))snapRigid(next,part,at)
  }
  return next
}

// Upright oriented boxes in mm. Test height and both pairs of horizontal axes.
type Volume={x:number,z:number,low:number,high:number,w:number,h:number,c:number,s:number}
function volume(x:number,z:number,low:number,high:number,w:number,h:number,c=1,s=0):Volume {
  return {x,z,low,high,w,h,c,s}
}
function volumes(part:Part,points:Map<string,Point>){
  const {type,id,turn}=part
  if(type===plate||type===board){
    const [x,,z]=world(part,[0,0,type===board?-1.15:0])
    const [w,h]=type===plate?[18,24]:[13.97,29.02]
    return [volume(x,z,0,type===plate?5:6,turn%2?h:w,turn%2?w:h)]
  }
  const real=hardwareFor(type)
  if(real&&!real.leads){
    const [w,d,h]=real.body
    const {at:[x,,z],angle,plugged}=pose(part,points)
    const low=plugged?points.get(id+'.'+Object.keys(real.at)[0])![1]:0
    return [volume(x,z,low,plugged?low+h-real.plug!:h,w/2,d/2,Math.cos(angle),-Math.sin(angle))]
  }
  if(type==='lab-dht11')return [volume(part.positionMm[0],part.positionMm[2],0,5.5,turn%2?11.75:6,turn%2?6:11.75)]
  if(moduleFor(type))return [volume(part.positionMm[0],part.positionMm[2],0,7,turn%2?8:10,turn%2?10:8)]
  if(type===tactileButton){
    const [x,,z]=part.positionMm
    return [volume(x,z,0,4.3,turn%2?3:3.85,turn%2?3.85:3)]
  }
  const [a,b]=spec(part).pins.map(pin=>points.get(id+'.'+pin.id)!)
  const x=(a[0]+b[0])/2,z=(a[2]+b[2])/2
  const dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz)
  const c=length?dx/length:1,s=length?dz/length:0
  const led=type==='led-red'
  if(!led&&type!=='resistor')return [volume(x,z,0,4.6,5.8,3.5,c,s)]
  if(real?.leads){
    const {rise,root,attach}=real.leads,[w,d,h]=real.body
    const low=Math.max(a[1],b[1])+rise
    return [volume(x,z,low,low+h,w/2,d/2,c,s),...[a,b].map(([px,py,pz],i)=>{
      const k=i?root:-root
      return volume((px+x+c*k)/2,(pz+z+s*k)/2,py,low+attach,Math.abs(length/2-root)/2+.24,.24,c,s)
    })]
  }
  const y=Math.max(a[1],b[1])+4
  const body=led?volume(x,z,y,y+6.2,2.8,2.8):volume(x,z,y-1.4,y+1.4,4.1,1.4,c,s)
  const offset=led?1:3.6
  return [body,...[a,b].map(([px,py,pz],i)=>{
    const d=i?offset:-offset
    return volume((px+x+c*d)/2,(pz+z+s*d)/2,py,y,Math.abs(length/2-offset)/2+.24,.24,c,s)
  })]
}
function overlaps(a:Volume,b:Volume){
  if(a.high<=b.low||b.high<=a.low)return false
  function separated(u:Volume,v:Volume){
    const dx=v.x-u.x,dz=v.z-u.z
    const cos=Math.abs(u.c*v.c+u.s*v.s),sin=Math.abs(u.c*v.s-u.s*v.c)
    return Math.abs(dx*u.c+dz*u.s)>=u.w+v.w*cos+v.h*sin ||
      Math.abs(dz*u.c-dx*u.s)>=u.h+v.h*cos+v.w*sin
  }
  return !separated(a,b)&&!separated(b,a)
}

// Clip each segment against the box expanded by the insulation radius.
function crosses(box:Volume,a:Point,b:Point){
  const {x,z,c,s}=box
  const local=([px,y,pz]:Point)=>[(px-x)*c+(pz-z)*s,y-(box.low+box.high)/2,(pz-z)*c-(px-x)*s]
  const start=local(a),end=local(b)
  let near=0,far=1
  return [box.w,(box.high-box.low)/2,box.h].every((half,i)=>{
    const r=half+.62,d=end[i]-start[i]
    if(!d)return Math.abs(start[i])<=r
    const t1=(-r-start[i])/d,t2=(r-start[i])/d
    near=Math.max(near,Math.min(t1,t2))
    far=Math.min(far,Math.max(t1,t2))
    return near<=far
  })
}
export function wireIssue(p:Lab,wire:Lab['wires'][number],path:Point[],points=anchors(p)){
  for(const part of p.parts){
    const boxes=volumes(part,points)
    const from=wire.from.startsWith(part.id+'.'),to=wire.to.startsWith(part.id+'.')
    for(const box of boxes){
      const hits=path.slice(1).map((b,i)=>crosses(box,path[i],b))
      // Only exempt the continuous contact at each plug.
      let first=0,last=hits.length-1
      if(from)while(first<=last&&crosses(box,path[first],path[first]))first++
      if(to)while(last>=first&&crosses(box,path[last+1],path[last+1]))last--
      if(first<=last&&hits.slice(first,last+1).some(Boolean))
        return 'WIRE_BODY · Dây '+wire.from+' → '+wire.to+' chạm '+part.id+'. Hãy đổi điểm uốn.'
    }
  }
}

export function placementIssue(p:Lab,id:string) {
  const points=anchors(p)
  const boxes=p.parts.map(part=>({shapes:volumes(part,points),part}))
  const attachments=p.insertions.map(pair=>pair.map(end=>end.split('.')[0]))
  const moving=new Set([id,...attachments.filter(([,base])=>base===id).map(([lead])=>lead)])
  for(const a of boxes){
    if(!moving.has(a.part.id))continue
    for(const b of boxes){
      if(a===b||attachments.some(pair=>pair.includes(a.part.id)&&pair.includes(b.part.id)))continue
      if(!a.shapes.some(u=>b.shapes.some(v=>overlaps(u,v))))continue
      if(isPlate(b.part.type)&&isRigid(a.part.type))
        return 'Không có đủ lỗ trống trên các hàng riêng cho '+a.part.id+'. Dịch linh kiện hoặc đặt ngoài bảng để nối dây.'
      if(isPlate(b.part.type)&&isLeaded(a.part.type))
        return 'Cần hai lỗ trống cùng cột. Thả vào giữa hai lỗ hoặc đặt ngoài bảng để nối thủ công.'
      return 'Va chạm giữa '+a.part.id+' và '+b.part.id+'. Hãy chọn vị trí khác.'
    }
  }
}

export function removePart(p:Lab,item:Part) {
  const has=(id:string)=>id.startsWith(item.id+'.')
  const next=structuredClone(p)
  if(p.meter&&[p.meter.positive,p.meter.ground,p.meter.probe].some(has))delete next.meter
  if(next.tools)next.tools.channels=next.tools.channels.filter(pin=>!has(pin))
  for(const a of next.parts){
    if(isPlate(item.type) && p.insertions.some(([lead,hole])=>has(hole)&&lead.startsWith(a.id+'.')))
    {
      a.positionMm=center(p,a)
      if(isRigid(a.type))a.turn=((Math.round(pose(a,anchors(p)).angle/(Math.PI/2))%4)+4)%4
    }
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
