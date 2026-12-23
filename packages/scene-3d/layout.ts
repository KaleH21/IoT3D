import {moduleFor} from '../catalog/training.ts'
import {fullPlate,hardwareFor} from '../catalog/hardware.ts'
import tactile from '../catalog/omron-b3f-1000/anchors.json' with {type:'json'}
import { board, isLeaded, plate, spec, tactileButton, virtualButton, type Lab, type Part } from '../model/lab.ts'

export type Point = [number,number,number]
// Approximate dimensions in mm for this educational view.
export function local(type: string, pin: string): Point {
  const mod=moduleFor(type)
  if(mod?.family==='dht11')return [(mod.pins.findIndex(p=>p.id===pin)-1.5)*2.54,2.75,11.75]
  if(mod)return [(mod.pins.findIndex(p=>p.id===pin)-(mod.pins.length-1)/2)*3.5,2.6,6]
  if (type === board) return [pin.startsWith('J2') ? -12.73 : 12.67, 4, (+pin.slice(3)-10)*2.54-.02]
  if (type === plate) {
    const i = pin.charCodeAt(0)-65
    return [(i-4.5+(i<5?-1:1))*2.54, 5, (+pin.slice(1)-9)*2.54]
  }
  if(type===fullPlate){
    // Rev 7 p.2, numbers along +Z. Rail holes sit in ten groups of five from row 3.
    const rail=/^([LR])([PN])(\d+)$/.exec(pin)
    if(rail){
      const i=+rail[3]-1
      const row=3+6*Math.floor(i/5)+i%5
      return [(rail[1]==='L'?(rail[2]==='P'?-9:-8):(rail[2]==='P'?8:9))*2.54,8.5,(row-32)*2.54]
    }
    const i=pin.charCodeAt(0)-65
    return [(i-4.5+(i<5?-1:1))*2.54,8.5,(+pin.slice(1)-32)*2.54]
  }
  const real=hardwareFor(type)
  if(real)return [...real.at[pin]]
  if(type===tactileButton)return [...tactile.pins[pin as keyof typeof tactile.pins]] as Point
  if (type === virtualButton) return [pin==='OUT'?-5:5,1,0]
  const side = ['1','A'].includes(pin) ? -1 : 1
  return [side*(type==='resistor'?5:1.27),1,0]
}
export function world(p: Part, [x,y,z]: Point): Point {
  for (let i=0;i<p.turn;i++) [x,z] = [z,-x]
  return [p.positionMm[0]+x,y,p.positionMm[2]+z]
}
export function anchors(p: Lab) {
  const map = new Map<string,Point>()
  for (const a of p.parts) for (const pin of spec(a).pins)
    map.set(a.id+'.'+pin.id,world(a,local(a.type,pin.id)))
  // A partly inserted component keeps its other leg beside the attached one.
  const attached=new Set(p.insertions.map(([lead])=>lead))
  for (const [lead,hole] of p.insertions) {
    const [id,pin]=lead.split('.')
    const other=id+'.'+({A:'K',K:'A','1':'2','2':'1'}[pin])
    const start=map.get(lead)!,end=map.get(hole)!
    if(isLeaded(p.parts.find(a=>a.id===id)?.type)&&!attached.has(other)){
      const old=map.get(other)!
      map.set(other,[end[0]+old[0]-start[0],end[1],end[2]+old[2]-start[2]])
    }
    map.set(lead,end)
  }
  return map
}

// Where a rigid body stands. Once plugged in, its terminals decide, so a moved
// or rotated board carries it along. Angle is about +Y, as in world().
export function pose(part:Part,map:Map<string,Point>):{at:Point,angle:number,plugged:boolean} {
  const real=hardwareFor(part.type)
  const [first,...rest]=Object.keys(real?.at??{}),last=rest.at(-1)
  const a=map.get(part.id+'.'+first),b=map.get(part.id+'.'+last)
  if(real?.plug===undefined||!last||!a||!b||a[1]<=real.at[first][1]+1e-6)
    return {at:part.positionMm,angle:part.turn*Math.PI/2,plugged:false}
  const [x,y,z]=real.at[first],[u,,w]=real.at[last]
  const angle=Math.atan2(w-z,u-x)-Math.atan2(b[2]-a[2],b[0]-a[0]),c=Math.cos(angle),s=Math.sin(angle)
  return {at:[a[0]-x*c-z*s,a[1]-y-real.plug,a[2]+x*s-z*c],angle,plugged:true}
}

// DevKitC V4, front face, origin at PCB centre, +Z towards USB.
// Reference derived from the PCB edges, independently of the scene anchors.
export function headerError(header:'J2'|'J3') {
  const refX=27.94/2-1.30-(header==='J2'?25.40:0)
  return Math.max(...Array.from({length:19},(_,i)=>{
    const [x,,z]=local(board,header+'-'+(i+1))
    return Math.hypot(x-refX,z-(48.26/2-1.29-(18-i)*2.54))
  }))
}
