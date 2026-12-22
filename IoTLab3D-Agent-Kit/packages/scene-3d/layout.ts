import { board, plate, spec, type Lab, type Part } from '../model/lab.ts'

export type Point = [number,number,number]
// Approximate dimensions in mm for this educational view.
export function local(type: string, pin: string): Point {
  if (type === board) return [pin.startsWith('J2') ? -12.7 : 12.7, 4, (+pin.slice(3)-10)*2.54]
  if (type === plate) {
    const i = pin.charCodeAt(0)-65
    return [(i-4.5+(i<5?-1:1))*2.54, 5, (+pin.slice(1)-9)*2.54]
  }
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
    if(!attached.has(other)){
      const old=map.get(other)!
      map.set(other,[end[0]+old[0]-start[0],end[1],end[2]+old[2]-start[2]])
    }
    map.set(lead,end)
  }
  return map
}
