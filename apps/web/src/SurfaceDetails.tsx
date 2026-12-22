import {useMemo,useEffect} from 'react'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import type {Point} from '../../../packages/scene-3d/layout'

export function Rounded({size,at,color,r,metal=0}:{size:Point,at:Point,color:string,r:number,metal?:number}) {
  const [w,h,d]=size
  const geometry=useMemo(()=>new RoundedBoxGeometry(w,h,d,2,r),[w,h,d,r])
  useEffect(()=>()=>geometry.dispose(),[geometry])
  return <mesh position={at} geometry={geometry} receiveShadow castShadow>
    <meshStandardMaterial roughness={.35} metalness={metal} color={color}/>
  </mesh>
}

export function Shield() {
  const texture=useMemo(()=>{
    const el=document.createElement('canvas')
    el.width=480;el.height=600
    const ctx=el.getContext('2d')!
    const gradient=ctx.createLinearGradient(0,30,460,520)
    for(const [i,c] of ['#abb0b6','#edf0f3','#bcc0c5','#dadbdc','#989ba0'].entries())
      gradient.addColorStop(i/4,c)
    ctx.fillStyle=gradient
    ctx.fillRect(0,0,480,600)
    for(let i=0;i<600;i++){
      ctx.fillStyle='rgba(85,93,102,'+(.04+.04*Math.cos(i*987))+')'
      ctx.fillRect(0,i,480,1)
    }
    ctx.fillStyle='#4c545d'
    ctx.textAlign='center'
    ctx.font='bold 86px Arial'
    ctx.fillText('ESP32',240,247)
    ctx.font='bold 41px Arial'
    ctx.fillText('WROOM-32E',240,303)
    ctx.strokeStyle='#68737e'
    ctx.lineWidth=4
    ctx.strokeRect(13,13,454,574)
    ctx.fillRect(60,346,360,3)
    ctx.font='32px monospace'
    ctx.fillText('2.4 GHz',240,403)
    for(let i=0;i<9;i++)ctx.fillRect(166+17*i,470,i%3===0?11:5,44)
    const tex=new T.CanvasTexture(el)
    tex.colorSpace=T.SRGBColorSpace
    tex.anisotropy=4
    return tex
  },[])
  useEffect(()=>()=>texture.dispose(),[texture])
  return <>
    <Rounded at={[0,4.35,-10.5]} size={[15.8,1.6,19.7]} color="#cacdd2" metal={.32} r={.55}/>
    <mesh position={[0,5.16,-10.5]} rotation={[-Math.PI/2,0,0]} receiveShadow>
      <planeGeometry args={[15,18.8]}/>
      <meshStandardMaterial map={texture} roughness={.46} metalness={.18}/>
    </mesh>
  </>
}

// A soft contact shadow under each board, independent of the camera direction.
export function Contact({pcb}:{pcb:boolean}){
  const tex=useMemo(()=>{
    const canvas=document.createElement('canvas')
    canvas.width=256;canvas.height=384
    const ctx=canvas.getContext('2d')!
    ctx.shadowColor='#122435'
    ctx.shadowBlur=18
    ctx.shadowOffsetY=7
    ctx.fillRect(20,24,216,336)
    const map=new T.CanvasTexture(canvas)
    return map
  },[])
  useEffect(()=>()=>tex.dispose(),[tex])
  // The soft shadow extends beyond the board and must not select it.
  return <mesh raycast={()=>null} position={[0,-.1,0]} rotation={[-Math.PI/2,0,0]}>
    <planeGeometry args={pcb?[34,63]:[44,56]}/>
    <meshBasicMaterial map={tex} transparent opacity={.34} depthWrite={false}/>
  </mesh>
}
