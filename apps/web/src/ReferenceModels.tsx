import {useEffect,useMemo} from 'react'
import {Shape,Path,CanvasTexture,SRGBColorSpace} from 'three'
import type {Point} from '../../../packages/scene-3d/layout'

const silver='#bec9d2',white='#faf9ea',blue='#1745a6',dark='#17232b'
function Body({at,size,color}:{at:Point,size:Point,color:string}){
  return <mesh position={at}><boxGeometry args={size}/><meshStandardMaterial color={color} metalness={color===silver?.55:0} roughness={.36}/></mesh>
}
function Disk({at,r,h,color}:{at:Point,r:number,h:number,color:string}){
  return <mesh position={at}><cylinderGeometry args={[r,r,h,40]}/><meshStandardMaterial color={color} metalness={color===silver?.5:0} roughness={.34}/></mesh>
}
function labelTexture(text:string){
  const canvas=document.createElement('canvas')
  canvas.width=512
  canvas.height=64
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle='#fff'
  ctx.font='bold 48px sans-serif'
  ctx.textAlign='center'
  ctx.fillText(text,256,50,508)
  const texture=new CanvasTexture(canvas)
  texture.colorSpace=SRGBColorSpace
  return texture
}
function Print({text,at,width}:{text:string,at:Point,width:number}){
  const map=useMemo(()=>labelTexture(text),[text])
  useEffect(()=>()=>map.dispose(),[map])
  return <mesh position={at} rotation-x={-Math.PI/2}><planeGeometry args={[width,width/8]}/>
    <meshBasicMaterial map={map} transparent depthWrite={false}/></mesh>
}
function hole(shape:Shape,x:number,y:number,r:number){
  const path=new Path()
  path.absarc(x,y,r,0,2*Math.PI,true)
  shape.holes.push(path)
}
function Plate({shape,depth,color,y}:{shape:Shape,depth:number,color:string,y:number}){
  const options=useMemo(()=>({depth,bevelEnabled:false,curveSegments:16}),[depth])
  return <mesh rotation-x={-Math.PI/2} position-y={y}>
    <extrudeGeometry args={[shape,options]}/><meshStandardMaterial color={color}/>
  </mesh>
}
const tab=new Shape()
tab.moveTo(-7.55,10)
tab.lineTo(-5.1,15.1)
tab.lineTo(5.1,15.1)
tab.lineTo(7.55,10)
hole(tab,0,12.2,1.5)
function DHT22(){
  return <group scale={.36} position={[0,1.12,-2]}>
    <Plate shape={tab} depth={1.5} y={0} color={white}/>
    <Body at={[0,3.35,0]} size={[15.1,6.7,20]} color={white}/>
    <Body at={[0,6.73,-.5]} size={[15,.1,13]} color="#595d5b"/>
    {[-7.55,-5,-2.5,0,2.5,5,7.55].map(z=>
      <Body key={z} at={[0,7.2,z]} size={[15.1,1,1.2]} color={white}/>)}
    {[-3.65,-1.22,1.22,3.65].map(x=>
      <Body key={x} at={[x,7.2,0]} size={[1,1,15]} color={white}/>)}
    {[-9,9].map(z=><Body key={z} at={[0,7.2,z]} size={[15.1,1,2]} color={white}/>)}
    {[-3.75,-1.25,1.25,3.75].map(x=>
      <Body key={x} at={[x,2.5,14.25]} size={[.5,.5,8.5]} color={silver}/>)}
  </group>
}
const pcb=new Shape()
pcb.moveTo(-22.6,-10.2)
pcb.lineTo(22.6,-10.2)
pcb.lineTo(22.6,10.2)
pcb.lineTo(-22.6,10.2)
for(const x of [-21.2,21.2])for(const z of [-8.7,8.7])hole(pcb,x,z,.9)
function Sonar(){
  return <group scale={.42} position={[0,1.2,-2.65]}>
    <Plate shape={pcb} depth={1.5} color="#08679c" y={0}/>
    <Print at={[0,1.55,-1]} width={10} text="HC-SR04"/>
    <Print at={[0,1.56,5.6]} width={13} text="Vcc Trig Echo Gnd"/>
    <Body at={[0,2.1,-7]} size={[9,1.2,3]} color={silver}/>
    {[-13,13].map(x=><group key={x} position-x={x}>
      <Disk at={[0,7.5,0]} h={12} r={8} color={silver}/>
      <Disk at={[0,13.55,0]} h={.15} r={7} color={dark}/>
      <Disk at={[0,13.67,0]} h={.1} r={3.5} color="#60686c"/>
      {[-5,-4,-3,-2,-1,0,1,2,3,4,5].map(i=>{
        const d=i*1.2,w=2*Math.sqrt(46-d*d)
        return <group key={i}>
          <Body at={[d,13.8,0]} size={[.18,.1,w]} color={silver}/>
          <Body at={[0,13.84,d]} size={[w,.1,.18]} color={silver}/>
        </group>
      })}
    </group>)}
    <Body at={[0,2.55,10.3]} size={[10.16,2.2,2.4]} color={dark}/>
    {[-1.5,-.5,.5,1.5].map(i=><group key={i} position-x={i*2.54}>
      <Body at={[0,2.5,12]} size={[.6,.6,7.8]} color={silver}/>
      <Disk at={[0,1.9,8.6]} r={.8} h={.9} color={silver}/>
    </group>)}
  </group>
}
const horn=new Shape()
horn.moveTo(-10,-1.6)
horn.lineTo(10,-1.6)
horn.lineTo(10,1.6)
horn.lineTo(-10,1.6)
for(const x of [-8,-6,-4,4,6,8])hole(horn,x,0,.62)
function Servo({angle}:{angle:number}){
  return <group scale={.47} position={[-.6,1.1,-1]}>
    <Body at={[0,9,0]} size={[22.2,18,11.8]} color={blue}/>
    <Body at={[0,16,0]} size={[32.2,1.9,11.8]} color="#2659ce"/>
    {[-13.5,13.5].map(x=><Disk key={x} at={[x,17,0]} h={.2} r={1.5} color={dark}/>)}
    <Body at={[0,19.7,0]} size={[22.2,3.4,11.8]} color="#2355c4"/>
    <Body at={[0,8,6]} size={[18,11,.3]} color={dark}/>
    <group position={[0,8,6.2]} rotation-x={Math.PI/2}>
      <Print at={[0,0,-2]} text="TOWER PRO" width={16}/>
      <Print at={[0,0,1.5]} text="SG90" width={17}/>
    </group>
    <Disk at={[5.2,23.1,0]} r={5.9} h={3.5} color={blue}/>
    <Disk at={[5.2,26.3,0]} r={2.5} h={3.1} color={white}/>
    <group position-x={5.2} rotation-y={-angle*Math.PI/180}>
      {[0,Math.PI/2].map(a=><group key={a} rotation-y={a}><Plate y={27.8} shape={horn} color={white} depth={1.7}/></group>)}
      <Disk at={[0,29,0]} r={2.75} h={2.7} color={white}/>
      <Disk at={[0,30.6,0]} r={1.4} h={.8} color={silver}/>
    </group>
    {['#673428','#bc3122','#fa982a'].map((color,i)=>
      <Body key={color} at={[15,3,i-1]} size={[8,.9,.9]} color={color}/>)}
  </group>
}
// Uniform reductions for the educational 20 × 16 mm carrier. Connections
// always use the separate front terminal strip defined by layout.local.
function Photoresistor(){
  return <group position={[0,1.1,-1]}>
    {[-1.5,1.5].map(x=><Disk key={x} at={[x,1.1,0]} h={2.2} r={.23} color={silver}/>)}
    <Disk at={[0,3.25,0]} h={2.1} r={2.55} color="#bb6636"/>
    <Disk at={[0,4.31,0]} h={.04} r={2.15} color="#eee4c7"/>
    {[-2,-1,0,1,2].map(i=><group key={i} position-x={i*.7}>
      <Body at={[0,4.35,0]} size={[.27,.04,2.7]} color="#823629"/>
      {i<2&&<Body at={[.35,4.35,i%2?1.22:-1.22]} size={[.7,.04,.26]} color="#823629"/>}
    </group>)}
  </group>
}
function Potentiometer(){
  return <group position={[0,1.1,-2.5]} scale={.6}>
    <Disk at={[0,3.4,0]} h={6.8} r={8.5} color={silver}/>
    <Disk at={[0,7,0]} h={.9} r={8.4} color="#87603e"/>
    {[-5,0,5].map(x=><group key={x}>
      <Body at={[x,6.5,8]} size={[2,1,6]} color={silver}/>
      <Body at={[x,3.3,10.5]} size={[1,6.6,.7]} color={silver}/>
    </group>)}
    <Disk at={[0,10,0]} h={6} r={3.5} color={silver}/>
    <Disk at={[0,18.5,0]} h={11} r={2.8} color="#859197"/>
    {Array.from({length:18},(_,i)=><group key={i} rotation-y={i*Math.PI/9}>
      <Body at={[2.85,20,0]} size={[.3,8,.45]} color={silver}/>
    </group>)}
    <Body at={[0,24.05,0]} size={[5.6,.1,.7]} color={dark}/>
  </group>
}
function RGB({color}:{color?:string}){
  return <group position={[0,1.1,-1]}>
    {[-1.5,-.5,.5,1.5].map(x=><Body key={x} at={[x,3.2,0]} size={[.36,6.4,.36]} color={silver}/>)}
    <Disk at={[0,2.5,0]} r={2.9} h={1} color="#d0dce2"/>
    <mesh position-y={6.1}>
      <cylinderGeometry args={[2.5,2.5,6.2,32]}/>
      <meshStandardMaterial transparent opacity={.65} color={color??'#bacada'} roughness={.15}/>
    </mesh>
    <mesh position-y={9.2}>
      <sphereGeometry args={[2.5,32,16,0,2*Math.PI,0,Math.PI/2]}/>
      <meshStandardMaterial transparent opacity={.82} color={color??'#bacada'} emissive={color??'#000000'} roughness={.15}/>
    </mesh>
  </group>
}
function Relay({on}:{on:boolean}){
  return <group position={[0,1.11,-2]}>
    <group scale={.58}>
      <Body at={[0,7.65,0]} size={[19.1,15.3,15.5]} color="#2463a4"/>
      <Print at={[0,15.34,-3]} width={16} text="SONGLE"/>
      <Print at={[0,15.34,3]} width={18} text="SRD-05VDC-SL-C"/>
    </group>
    {[-3,0,3].map(z=><group key={z} position={[-7.55,0,z]}>
      <Body at={[0,2.5,0]} size={[3.6,5,2.95]} color="#2486ab"/>
      <Disk at={[0,5.04,0]} r={1} h={.1} color={silver}/>
      <Body at={[0,5.12,0]} size={[1.9,.08,.25]} color={dark}/>
      <Body at={[-1.82,2,0]} size={[.1,2,2]} color={dark}/>
    </group>)}
    <Body at={[7.4,1,-1]} size={[2.4,2,4]} color={dark}/>
    <Disk at={[7.4,.8,3]} r={1} h={1.6} color={on?'#41ef99':dark}/>
  </group>
}
export function ReferenceModel({family,angle=0,color,on}:{family:string,angle?:number,color?:string,on:boolean}){
  switch(family){
    case 'dht22':return <DHT22/>
    case 'hc-sr04':return <Sonar/>
    case 'sg90':return <Servo angle={angle}/>
    case 'potentiometer':return <Potentiometer/>
    case 'ldr':return <Photoresistor/>
    case 'led-rgb':return <RGB color={color}/>
    case 'relay-module':return <Relay on={on}/>
    default:return null
  }
}
