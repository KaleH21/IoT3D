import type {BufferGeometry,Group,Mesh,MeshStandardMaterial} from 'three'
import {bands} from '../../../packages/model/resistance'

// Stripe nodes share geometry, but visibility and color belong to one part.
export function paintBands(root:Group,ohms:number){
  const colors=bands(ohms)
  for(let i=0;i<5;i++){
    const stripe=root.getObjectByName('band'+i) as Mesh<BufferGeometry,MeshStandardMaterial>
    const index=i===4?colors.length-1:i
    stripe.visible=colors.length>0&&(i===4||i<colors.length-1)
    if(!stripe.visible)continue
    stripe.material.color.set(colors[index].color)
  }
}
