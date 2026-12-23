import * as T from 'three'
import {anchors,type Point} from '../../../packages/scene-3d/layout'
import {wireIssue} from '../../../packages/assembly-engine/place'
import type {Lab} from '../../../packages/model/lab'

const vector=(p:Point)=>new T.Vector3(...p)
const up=([x,y,z]:Point,n:number):Point=>[x,y+n,z]
export const wireSegments=60
export function wirePath(a:Point,b:Point,bends?:Point[]){
    const middle=vector(a).lerp(vector(b),.5)
    middle.y=Math.max(a[1],b[1])+Math.min(23,6+vector(a).distanceTo(vector(b))*.22)
    return new T.CatmullRomCurve3([vector(a),vector(up(a,5)),...(bends?.length?bends.map(vector):[middle]),vector(up(b,5)),vector(b)])
}

export function checkWires(p:Lab){
  const map=anchors(p)
  for(const w of p.wires){
    const curve=wirePath(map.get(w.from)!,map.get(w.to)!,w.bendsMm)
    const issue=wireIssue(p,w,curve.getSpacedPoints(wireSegments).map(v=>v.toArray()),map)
    if(issue)return issue
  }
}
