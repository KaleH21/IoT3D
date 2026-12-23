import {useEffect,useMemo} from 'react'
import * as T from 'three'
import {bands} from '../../../packages/model/resistance'
import type {DetailLevel} from '../../../packages/scene-3d/quality'
import type {Point} from '../../../packages/scene-3d/layout'

// A single indexed surface of revolution. Duplicate the ring at each band
// boundary so colors remain sharp without a separate mesh per stripe.
function body(ohms:number,lod:DetailLevel){
  const stripes=bands(ohms)
  const profile=[[-3.6,.26],[-3.48,1.06],[-3.14,1.34],[-2.4,1.34],[-1.9,1.14],[1.9,1.14],[2.4,1.34],[3.14,1.34],[3.48,1.06],[3.6,.26]]
  const marks=stripes.map(({color},i)=>({color,x:-2.72+i*4.72/(stripes.length-1)+(i===stripes.length-1?.32:0)}))
  const rings=[...new Set([...profile.map(([x])=>x),...marks.flatMap(m=>[m.x,m.x+.42])])].sort((a,b)=>a-b)
  const positions:number[]=[],colors:number[]=[],indices:number[]=[]
  const segments=[24,12,8][lod]
  for(let i=1;i<rings.length;i++){
    const x0=rings[i-1],x1=rings[i]
    const band=marks.find(m=>m.x<=x0&&m.x+.42>=x1)
    const color=new T.Color(band?.color??'#edcb92')
    const base=positions.length/3
    for(const x of [x0,x1]){
      const j=profile.findIndex(([end])=>end>=x)
      const [end,b]=profile[j],[start,a]=profile[Math.max(0,j-1)]
      const radius=j?a+(x-start)*(b-a)/(end-start):b
      for(let k=0;k<segments;k++){
        const angle=k*Math.PI*2/segments
        positions.push(x,radius*Math.cos(angle),radius*Math.sin(angle))
        colors.push(color.r,color.g,color.b)
      }
    }
    for(let k=0;k<segments;k++){
      const u=base+k,v=base+(k+1)%segments
      indices.push(u,v,u+segments,v,v+segments,u+segments)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}
export function Resistor({ohms,lod,at,angle}:{ohms:number,lod:DetailLevel,at:Point,angle:number}){
  const geometry=useMemo(()=>body(ohms,lod),[ohms,lod])
  useEffect(()=>()=>geometry.dispose(),[geometry])
  return <mesh position={at} rotation-y={angle} geometry={geometry} castShadow>
    <meshStandardMaterial vertexColors roughness={.39}/>
  </mesh>
}
