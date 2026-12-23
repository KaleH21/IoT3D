import {ComponentBody} from './ComponentBody'
import {profiles,levelFor,type Quality,type DetailLevel} from '../../../packages/scene-3d/quality'
import {moduleFor} from '../../../packages/catalog/training'
import type {Instruments} from '../../../packages/learning-engine/devices'
import {wirePath,wireSegments} from './wirePath'
import {Calibration,Probe,type Reading} from './Calibration'
import {Camera,Scan,ScanSearch,ScanLine} from 'lucide-react'
import {Resistor} from './Resistor'
import {place,center} from '../../../packages/assembly-engine/place'
import {boardInfo,pinInfo,type Detail} from '../../../packages/scene-3d/inspect'
import {buildConnectivity} from '../../../packages/circuit/connectivity'
import {catalog} from '../../../packages/model/lab'
import { memo,useLayoutEffect,useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { Box, Focus, Grid2X2, Minus, Plus,Info,X } from 'lucide-react'
import {Contact,Rounded,Shield} from './SurfaceDetails'
import { board, plate, spec, isButton, tactileButton, type Lab, type Part } from '../../../packages/model/lab'
import { anchors, local, type Point } from '../../../packages/scene-3d/layout'
import type { Snapshot } from '../../../packages/circuit/digital'

type Props = {
  devices?:Instruments
  thumbnail:(url:string)=>void, design: Lab, selectedId?:string, lights: Snapshot['lights'], buttons:number, start: string,
  placement?:{design:Lab,id:string},
  wireId?:string, selectWire:(id:string)=>void, deselect:()=>void
  choose:(id:string,keepScene?:boolean)=>void, pin:(id:string,first?:string)=>void, move:(next:Lab,id:string)=>void
  projector:React.RefObject<((x:number,y:number,height:number)=>Point|null)|null>
}
const black = '#202730', gold = '#e8ae48', metal = '#cdd4d9'
const vector = (p:Point)=>new T.Vector3(...p)
const up = (p:Point,n:number):Point=>[p[0],p[1]+n,p[2]]
function Block({at,size,color}:{at:Point,size:Point,color:string}) {
  return <mesh castShadow position={at}><boxGeometry args={size}/><meshStandardMaterial onBeforeCompile={trackLookup} color={color} roughness={0.48} metalness={color===metal?0.35:0}/></mesh>
}
function Rod({a,b,r,color,lit=false}:{a:Point,b:Point,r:number,color:string,lit?:boolean}) {
  const d=vector(b).sub(vector(a))
  return <mesh castShadow position={vector(a).lerp(vector(b),0.5)} quaternion={new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize())}>
    <cylinderGeometry args={[r,r,Math.max(.01,d.length()),24]}/>
    <meshStandardMaterial onBeforeCompile={trackLookup} color={color} metalness={color===metal||color===gold?.3:0} roughness={.28} emissive={lit?'#ff2211':'#000'}/>
  </mesh>
}
// Three r181 shares one DFG texture across renderers. Its dispose listeners
// otherwise retain every WebGL context after leaving the workbench.
let lookupUniform:T.IUniform|undefined
function trackLookup(shader:{uniforms:Record<string,T.IUniform>}){
  lookupUniform=shader.uniforms.dfgLUT
}

// All dimensions are local to the board. Keep the parent as the picking target.
type Pad=[Point,Point]
const copper:Pad[]=[],silver:Pad[]=[],chips:Pad[]=[]
for(let i=0;i<7;i++)copper.push([[-6+2*i,3.69,-26],[.36,.08,5]])
for(let i=0;i<6;i++)copper.push([[-5+2*i,3.69,i%2?-23.5:-28.5],[2.36,.08,.36]])
for(const s of [-1,1]){
  for(let i=0;i<8;i++)silver.push([[s*3.08,2.45,10+i*.55],[.75,.43,.24]])
  silver.push([[s*7,3,22],[4,2,4]])
  for(let i=0;i<12;i++)copper.push([[s*8.5,3,-19+i*1.6],[1,.75,.75]])
  for(let i=0;i<6;i++)(i%3?silver:copper).push([[s*(i%2?6:3),2.7,2+Math.floor(i/2)*2],[2,1,1]])
  for(let i=0;i<5;i++)(i%2?silver:chips).push([[s*5,2.7,10+i*1.65],[2,1,.9]])
}
function BoardPads({pads,color}:{pads:Pad[],color:string}){
  const ref=useRef<T.InstancedMesh>(null)
  useLayoutEffect(()=>{
    const mesh=ref.current!
    const matrix=new T.Matrix4()
    pads.forEach(([at,size],i)=>mesh.setMatrixAt(i,matrix.makeScale(...size).setPosition(...at)))
    mesh.instanceMatrix.needsUpdate=true
    mesh.computeBoundingSphere()
  },[pads])
  return <instancedMesh ref={ref} args={[undefined,undefined,pads.length]} castShadow>
    <boxGeometry/>
    <meshStandardMaterial color={color} roughness={.48} metalness={color===metal?.35:0}/>
  </instancedMesh>
}
function HeaderPins(){
  const ref=useRef<T.InstancedMesh>(null)
  useLayoutEffect(()=>{
    for(let i=0;i<38;i++){
      const [x,y,z]=local(board,(i<19?'J2-':'J3-')+(1+i%19))
      ref.current!.setMatrixAt(i,new T.Matrix4().makeTranslation(x,y-.925,z))
    }
    ref.current!.instanceMatrix.needsUpdate=true
  },[])
  return <instancedMesh ref={ref} args={[undefined,undefined,38]} castShadow raycast={()=>null}>
    <cylinderGeometry args={[.6,.6,2.15,16]}/>
    <meshStandardMaterial color={gold} metalness={.3} roughness={.28}/>
  </instancedMesh>
}

const Surface=memo(function Surface({part,pixels}:{part:Part,pixels:number}) {
  const pcb = part.type===board
  const [w,h,y] = pcb?[27.94,48.26,2]:[36,48,5]
  const tex = useMemo(()=>{
    const canvas=document.createElement('canvas')
    canvas.width=Math.ceil(w*pixels/h)
    canvas.height=pixels
    const c=canvas.getContext('2d')!
    c.scale(canvas.width/w,canvas.height/h)
    c.translate(w/2,h/2)
    c.beginPath()
    c.roundRect(-w/2,-h/2,w,h,.8)
    c.clip()
    c.fillStyle=pcb?'#212832':'#fffcf4'
    c.fillRect(-w/2,-h/2,w,h)
    if(pcb) {
      c.strokeStyle='#354049'
      c.lineWidth=.11
      for(let i=0;i<19;i++) for(const s of [-1,1]){
        const z=(i-9)*2.54-.02
        c.beginPath();c.moveTo(12*s,z);c.lineTo(7.8*s,z);c.lineTo(6*s,z-1.8);c.lineTo(1.5*s,z-1.8);c.stroke()
      }
    }
    c.textAlign='center'
    c.textBaseline='middle'
    c.font='bold 1.3px Arial'
    for (const pin of spec(part).pins) {
      const [x,,z]=local(part.type,pin.id)
      if(pcb) {
        c.fillStyle='#fff'
        c.fillText(pin.label!.replace('IO',''),x-Math.sign(x)*2.65,z,2.9)
        c.fillStyle='#bd8941'
        c.beginPath(); c.arc(x,z,.92,0,Math.PI*2); c.fill()
      } else {
        const lip=c.createLinearGradient(x-.8,z-.8,x+.8,z+.8)
        lip.addColorStop(0,'#6c655a');lip.addColorStop(.55,'#b8b1a4');lip.addColorStop(1,'#f3eee4')
        c.fillStyle=lip; c.fillRect(x-.86,z-.86,1.72,1.72)
        c.fillStyle='#252526'; c.fillRect(x-.54,z-.54,1.08,1.08)
        c.fillStyle='#827864'; c.fillRect(x-.42,z+.31,.84,.12)
        c.fillStyle='#394755'
        if(pin.id.startsWith('A') || pin.id.startsWith('J')) c.fillText(pin.id.slice(1),Math.sign(x)*16.5,z)
        if(pin.id.slice(1)==='1') for(const side of [-22.6,22.6]) c.fillText(pin.id[0],x,side)
      }
    }
    if(pcb) {
      c.fillStyle='#f8f8ed'; c.fillText('ESP32-DevKitC V4',0,8)
      c.fillText('EN',-7,19); c.fillText('BOOT',7,19)
    } else {
      const trough=c.createLinearGradient(-1.65,0,1.65,0)
      trough.addColorStop(0,'#bcb9b2');trough.addColorStop(.2,'#d7d4ce');trough.addColorStop(.95,'#f4f1e7');trough.addColorStop(1,'#aea69f')
      c.fillStyle=trough;c.fillRect(-1.65,-24,3.3,48)
    }
    const t=new T.CanvasTexture(canvas)
    t.colorSpace=T.SRGBColorSpace
    t.anisotropy=4
    return t
  },[part.type,pixels])
  useEffect(()=>()=>tex.dispose(),[tex])
  return <>
    <Rounded at={[0,y/2,0]} size={[w,y,h]} color={pcb?black:'#edeadf'} r={.6}/>
    <mesh position={[0,y+.01,0]} rotation={[-Math.PI/2,0,0]} receiveShadow>
      <planeGeometry args={[w,h]}/><meshStandardMaterial map={tex} alphaTest={.5} roughness={.86}/>
    </mesh>
    {pcb && <>
      <Block at={[0,2.85,-10.5]} size={[17,1.6,21]} color={black}/>
      <Block at={[0,2.85,-25.585]} size={[18,1.6,9.17]} color={black}/>
      <BoardPads pads={copper} color={gold}/>
      <BoardPads pads={silver} color={metal}/>
      <BoardPads pads={chips} color={black}/>
      <Shield/><HeaderPins/>
      <Block at={[0,3,12]} size={[6,2,5]} color="#303338"/>
      <Rounded at={[0,3.6,24]} size={[8,3.8,7]} color={metal} metal={.25} r={.65}/>
      <Block at={[0,3.55,27.72]} size={[5.5,.53,.3]} color="#918a79"/>
      {[-1,1].map(s=><Block key={s} at={[s*1.82,5.53,25]} size={[.93,.1,1.6]} color="#373e49"/>)}
      <Block at={[0,3.6,27.55]} size={[6.9,2.3,.2]} color={black}/>
      {[-1,1].map(s=><group key={s}>
        <Block at={[s*12.7-.03,2.5,-.02]} size={[1.96,.88,48]} color="#111722"/>
        <Rod a={[s*7,4,22]} b={[s*7,5,22]} r={1.35} color={black}/>
      </group>)}
    </>}
  </>
},(prev,next)=>prev.part.type===next.part.type&&prev.part.version===next.part.version&&prev.pixels===next.pixels)
const lensProfile=[new T.Vector2(2.4,-3.25),...Array.from({length:9},(_,i)=>
  new T.Vector2(2.4*Math.cos(i*Math.PI/16),2.4*Math.sin(i*Math.PI/16)))]
const Passive=memo(function Passive({part,map,on,lod}:{part:Part,map:Map<string,Point>,on:boolean,lod:DetailLevel}) {
  const led=part.type==='led-red'
  const [a,b]=(led?['A','K']:['1','2']).map(k=>map.get(part.id+'.'+k)!)
  const mid=vector(a).lerp(vector(b),.5)
  mid.y=Math.max(a[1],b[1])+4
  const top=mid.toArray()
  const red=on?'#ff1508':'#ab0912'
  const d=vector(b).sub(vector(a)); d.y=0; d.normalize()
  const along=(v:number)=>mid.clone().addScaledVector(d,v).toArray()
  return <group>
    {[a,b].map((v,i)=><Rod key={i} a={v} b={along((i?1:-1)*(led?1:3.6))} color={metal} r={.24}/>)}
    {led?<group position={top} rotation={[0,Math.atan2(-d.z,d.x),0]}>
      <Rod a={[0,0,0]} b={[0,.7,0]} color={red} lit={on} r={2.8}/>
      {lod!==2&&<>
      <Rod a={[-.9,0,0]} b={[-.9,3.7,0]} color={metal} r={.22}/>
      <Rod a={[.9,0,0]} b={[.9,3.1,0]} color={metal} r={.28}/>
      <mesh position={[0,3.2,0]}><cylinderGeometry args={[1.22,.46,1.2,20]}/><meshStandardMaterial color={metal} emissive={on?'#ffb15b':'#460606'}/></mesh>
      </>}
      <mesh position={[0,3.8,0]} castShadow>
        <latheGeometry args={[lensProfile,[32,16,8][lod]]}/>
        <meshPhysicalMaterial color={red} roughness={.18} clearcoat={lod===0?1:0} transparent opacity={on?.74:.84} emissive={on?'#ff1e04':'#350000'}/>
      </mesh>
      {on&&lod!==2&&<pointLight color="#ff3315" intensity={90} distance={17}/>}
    </group>:<Resistor ohms={part.ohms??330} lod={lod} at={top} angle={Math.atan2(-d.z,d.x)}/>}
  </group>
})
function Display({value}:{value?:number}){
  const texture=useMemo(()=>{
    const buffer=document.createElement('canvas')
    buffer.width=256;buffer.height=128
    const ctx=buffer.getContext('2d')!
    ctx.fillStyle='#101c2c'
    ctx.fillRect(0,0,256,128)
    ctx.font='bold 48px monospace'
    ctx.fillStyle='#6ff8ff'
    if(value!=null){
      ctx.fillText(Math.floor(value/1000)+' °C',28,53)
      ctx.fillText(value%1000+' %',28,111)
    }
    const map=new T.CanvasTexture(buffer)
    map.colorSpace=T.SRGBColorSpace
    return map
  },[value])
  useEffect(()=>()=>texture.dispose(),[texture])
  return <mesh position={[0,1.52,-1.8]} rotation-x={-Math.PI/2}>
    <planeGeometry args={[10.4,5.2]}/><meshBasicMaterial map={texture}/>
  </mesh>
}

function TrainingModule({part,data,lod}:{part:Part,data?:Instruments,lod:DetailLevel}){
  const mod=moduleFor(part.type)!
  const strip=useMemo(()=>{
    const c=document.createElement('canvas')
    c.width=mod.pins.length*96;c.height=80
    const ctx=c.getContext('2d')!
    ctx.fillStyle='#202c37'
    ctx.fillRect(0,0,c.width,c.height)
    ctx.textAlign='center'
    ctx.font='bold 25px Arial'
    mod.pins.forEach(({id},i)=>{
      ctx.fillStyle=id==='V'?'#ff947a':id==='G'?'#dae0e4':'#80ebdb'
      ctx.fillText(id,96*i+48,73,88)
    })
    const texture=new T.CanvasTexture(c)
    texture.colorSpace=T.SRGBColorSpace
    return texture
  },[mod])
  useEffect(()=>()=>strip.dispose(),[strip])
  const pins=useRef<T.InstancedMesh>(null)
  useLayoutEffect(()=>{
    const terminals=pins.current!
    mod.pins.forEach(({id},index)=>{
      const [x,y,z]=local(mod.type,id)
      terminals.setMatrixAt(index,new T.Matrix4().makeTranslation(x,y-.36,z))
    })
    terminals.instanceMatrix.needsUpdate=true
    terminals.computeBoundingSphere()
  },[mod])
  const width=mod.pins.length*3.5
  return <group position={part.positionMm} rotation-y={part.turn*Math.PI/2}>
    <ComponentBody family={mod.family} lod={lod} data={data}/>
    <Block at={[0,.92,6.4]} size={[width,1.84,3.2]} color="#202c37"/>
    <mesh position={[0,1.86,6.4]} rotation-x={-Math.PI/2}>
      <planeGeometry args={[width,3.2]}/><meshBasicMaterial map={strip}/>
    </mesh>
    <instancedMesh ref={pins} args={[undefined,undefined,mod.pins.length]} castShadow raycast={()=>null}>
      <cylinderGeometry args={[.69,.69,.72,[20,12,8][lod]]}/>
      <meshStandardMaterial color={gold} metalness={.3} roughness={.28}/>
    </instancedMesh>
    {mod.family==='ssd1306-i2c'&&<Display value={data?.screen}/>}
  </group>
}

function LogicButton({part,pressed}:{part:Part,pressed:boolean}) {
  if(part.type===tactileButton)return <group position={part.positionMm} rotation-y={part.turn*Math.PI/2}>
    <Block at={[0,1.55,0]} size={[6,3.1,6]} color="#202932"/>
    <Block at={[0,3.25,0]} size={[6,.3,6]} color={metal}/>
    <Rod a={[0,3.4,0]} b={[0,pressed?3.65:4.3,0]} r={1.75} color="#242c32"/>
    {spec(part).pins.map(({id})=>{
      const [x,,z]=local(part.type,id)
      return <group key={id}>
        <Block at={[x,.45,z]} size={[.3,.9,.7]} color={metal}/>
        <Block at={[x*.92,.9,z]} size={[.8,.3,.7]} color={metal}/>
        <Rod a={[x*.7,3.4,z]} b={[x*.7,3.55,z]} r={.32} color="#23272e"/>
      </group>
    })}
  </group>
  return <group position={part.positionMm} rotation-y={part.turn*Math.PI/2}>
    <Block at={[0,1,0]} size={[9,1.6,7]} color="#194d54"/>
    <Block at={[0,2.6,0]} size={[6,2,5.8]} color="#262d34"/>
    <Rod a={[0,3,0]} b={[0,pressed?3.65:4.6,0]} r={1.7} color="#ea8a33"/>
    {[-1,1].map(side=><Block key={side} at={[side*4.7,1,0]} size={[2.2,.8,1.8]} color={gold}/>)}
  </group>
}
function Wire({id,a,b,color,selected,pick,bends,lod}:{lod:DetailLevel,id:string,bends?:Point[],a:Point,b:Point,color:string,selected:boolean,pick?:(e:ThreeEvent<PointerEvent>)=>void}) {
  const path=useMemo(()=>wirePath(a,b,bends),[a,b,bends])
  return <group userData={{target:id}} onPointerDown={pick}>
    {pick&&<mesh>
      <tubeGeometry args={[path,wireSegments,1.05,6,false]}/>
      <meshBasicMaterial color="#00b89c" visible={selected} side={selected?T.BackSide:T.FrontSide} transparent depthWrite={false}/>
    </mesh>}
    <mesh castShadow><tubeGeometry args={[path,wireSegments,.62,[12,8,6][lod],false]}/><meshStandardMaterial color={color} roughness={.26}/></mesh>
    {[a,b].map((v,i)=><Block key={i} at={up(v,1.7)} size={[1.85,3.5,1.85]} color="#303137"/>)}
  </group>
}
type View = { top:boolean, factor:number, reset:number, frame?:{target:Point,width:number,height:number} }
type Press={x:number,y:number,pointer:number}
type PartGesture=Press & {part:Part,origin:Point,at:Point,pin?:string,detail?:Detail}
type Gesture=PartGesture | (Press & {wireId:string})
function RendererState({lost,capture,quality,reduce}:{quality:Quality,reduce:()=>void,lost:(value:boolean)=>void,capture:React.RefObject<(()=>string)|null>}){
  const {gl,scene,camera,invalidate}=useThree()
  const slow=useRef(0)
  useLayoutEffect(()=>{
    slow.current=0
    gl.shadowMap.enabled=quality!=='eco'
    gl.shadowMap.needsUpdate=true
    invalidate()
  },[gl,quality,invalidate])
  useFrame((_,delta)=>{
    if(!gl.shadowMap.enabled)return
    slow.current=delta>.034&&delta<.25?slow.current+1:0
    if(slow.current>=12){gl.shadowMap.enabled=false;if(quality==='auto')reduce()}
  })
  useEffect(()=>{
    const canvas=gl.domElement
    function pause(e:Event){e.preventDefault();lost(true);window.dispatchEvent(new Event('blur'))}
    function resume(){gl.shadowMap.autoUpdate=false;gl.shadowMap.needsUpdate=true;lost(false);invalidate()}
    canvas.addEventListener('webglcontextlost',pause)
    canvas.addEventListener('webglcontextrestored',resume)
    capture.current=()=>{
      const image=document.createElement('canvas')
      image.width=320;image.height=180
      const ctx=image.getContext('2d')!
      ctx.fillStyle='white';ctx.fillRect(0,0,320,180)
      const scale=Math.min(320/canvas.width,180/canvas.height)
      const w=canvas.width*scale,h=canvas.height*scale
      gl.render(scene,camera)
      ctx.drawImage(canvas,(320-w)/2,(180-h)/2,w,h)
      return image.toDataURL('image/webp',.85)
    }
    return ()=>{
      capture.current=null
      canvas.removeEventListener('webglcontextlost',pause)
      canvas.removeEventListener('webglcontextrestored',resume)
    }
  },[gl,camera,scene,lost,capture,invalidate])
  return null
}

type ViewProps=Omit<Props,'lights'> & {active:ReadonlySet<string>}
function Table(props: ViewProps & {quality:Quality,controls:React.RefObject<OrbitControls|null>,view:View,report?:(rows:Reading[])=>void,hover:(s:string)=>void,inspect:boolean,show:(info?:Detail)=>void}) {
  const {design,view,hover}=props
  const {camera,gl,invalidate,size}=useThree()
  const [lod,setLod]=useState<DetailLevel>(1)
  useFrame(()=>{
    const next=levelFor(camera.zoom,props.quality,lod)
    if(gl.domElement.dataset.lod!==String(lod))gl.domElement.dataset.lod=String(lod)
    if(next!==lod)setLod(next)
  })
  const [preview,previewAt]=useState<Lab>()
  const [trace,draw]=useState<{x:number,y:number,ex:number,ey:number}>()
  const p=preview??props.placement?.design??design
  // The directional light is fixed. Orbit and GPIO brightness never move casters.
  useLayoutEffect(()=>{
    gl.shadowMap.autoUpdate=false
    gl.shadowMap.needsUpdate=true
    invalidate()
  },[gl,invalidate,p.parts,p.wires,p.insertions,props.buttons])
  const map=useMemo(()=>anchors(p),[p.parts,p.insertions])
  const network=useMemo(()=>props.start?buildConnectivity(design,catalog):null,[design,props.start])
  const {controls}=props
  const {pinShape,idlePin,activePin}=useMemo(()=>({
    pinShape:new T.SphereGeometry(1.13,8,8),
    idlePin:new T.MeshBasicMaterial({visible:false}),
    activePin:new T.MeshBasicMaterial({transparent:true,opacity:.9,depthWrite:false,color:'#00dcac'})
  }),[])
  useEffect(()=>()=>{pinShape.dispose();idlePin.dispose();activePin.dispose()},[pinShape,idlePin,activePin])
  const drag=useRef<Gesture|null>(null)
  useEffect(()=>{
    const orbit=new OrbitControls(camera,gl.domElement)
    controls.current=orbit
    orbit.addEventListener('change',()=>invalidate())
    return ()=>{
      if(controls.current===orbit){orbit.dispose();controls.current=null}
    }
  },[camera,gl,invalidate,controls])
  useEffect(()=>{
    const target=view.frame?.target??[-12,3,0] as Point
    camera.position.set(view.top?0:18,137,view.top?.001:70)
    if(view.frame)camera.position.setLength(600)
    camera.position.add(vector(target))
    controls.current!.target.copy(vector(target))
    controls.current!.update()
    invalidate()
  },[camera,view.top,view.reset,view.frame,invalidate])
  useEffect(()=>{
    camera.zoom=Math.min(size.width/(view.frame?.width??123),size.height/(view.frame?.height??(view.top?78:86)))*view.factor
    camera.updateProjectionMatrix();invalidate()
  },[size,view.frame,view.top,view.factor,view.reset,camera,invalidate])
  useEffect(()=>{
    const target=props.projector
    target.current=(x,y,height)=>{
      const r=gl.domElement.getBoundingClientRect()
      if(!r.width||!r.height||x<r.left||x>r.right||y<r.top||y>r.bottom)return null
      const ray=new T.Raycaster()
      ray.setFromCamera(new T.Vector2(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height),camera)
      const pos=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-height),new T.Vector3())
      if(!pos||Math.abs(pos.x)>300||Math.abs(pos.z)>300)return null
      return [pos.x,0,pos.z]
    }
    return ()=>{target.current=null}
  },[gl,camera,props.projector])
  useEffect(()=>{
    const canvas=gl.domElement
    function active(e:PointerEvent,d:Gesture){
      return Math.hypot(e.clientX-d.x,e.clientY-d.y)>4
    }
    function aim(e:PointerEvent,d:PartGesture) {
      const at=props.projector.current?.(e.clientX,e.clientY,0)
      if(!at)return
      const pos:Point=[d.at[0]+at[0]-d.origin[0],0,d.at[2]+at[2]-d.origin[2]]
      return place(design,d.part,pos,!e.altKey)
    }
    function closest(e:PointerEvent,d:PartGesture) {
      const rect=canvas.getBoundingClientRect()
      let result='',min=12
      for(const [id,at] of anchors(design)){
        if(id===d.pin)continue
        const pos=vector(at).project(camera)
        const distance=Math.hypot((pos.x+1)*rect.width/2+rect.left-e.clientX,(1-pos.y)*rect.height/2+rect.top-e.clientY)
        if(distance<min){min=distance;result=id}
      }
      return result
    }
    function move(e:PointerEvent) {
      const d=drag.current
      if(!d||d.pointer!==e.pointerId||'wireId' in d)return
      if(!active(e,d)){previewAt(undefined);draw(undefined);return}
      if(d.pin){
        if(props.inspect)return
        draw({x:d.x,y:d.y,ex:e.clientX,ey:e.clientY})
        hover(d.pin+' → '+(closest(e,d)||'Thả ở chân khác'))
      }else previewAt(aim(e,d))
    }
    function end(e:Event){
      const d=drag.current
      if(!d||(e instanceof KeyboardEvent&&e.key!=='Escape')||(e instanceof PointerEvent&&e.pointerId!==d.pointer))return
      drag.current=null
      controls.current!.enabled=true
      previewAt(undefined);draw(undefined);hover('')
      if(canvas.hasPointerCapture(d.pointer))canvas.releasePointerCapture(d.pointer)
      if(!(e instanceof PointerEvent)||e.type!=='pointerup')return
      if('wireId' in d){
        if(!active(e,d)&&design.wires.some(w=>w.id===d.wireId))props.selectWire(d.wireId)
        return
      }
      if(!design.parts.includes(d.part))return
      if(!active(e,d)){
        if(d.pin&&!props.inspect)props.pin(d.pin)
        else props.choose(d.part.id,!!d.detail)
        if(d.detail&&(props.inspect||!d.pin))props.show(d.detail)
      }else if(d.pin){
        const target=closest(e,d)
        if(target&&!props.inspect)props.pin(target,d.pin)
      }else{
        const next=aim(e,d)
        if(next)props.move(next,d.part.id)
      }
    }
    window.addEventListener('pointermove',move)
    const types=['pointerup','pointercancel','keydown','blur']
    types.forEach(t=>window.addEventListener(t,end))
    return ()=>{window.removeEventListener('pointermove',move);types.forEach(t=>window.removeEventListener(t,end))}
  },[props,gl,camera,design,hover])
  function press(e:ThreeEvent<PointerEvent>,target:{part:Part,pin?:string}|{wireId:string}) {
    e.stopPropagation()
    if(e.button!==0||drag.current||!controls.current)return
    const origin=props.projector.current?.(e.clientX,e.clientY,0)
    if(!origin)return
    props.show()
    controls.current.enabled=false
    gl.domElement.setPointerCapture(e.pointerId)
    const point={x:e.clientX,y:e.clientY,pointer:e.pointerId}
    if('wireId' in target){
      drag.current={...point,wireId:target.wireId}
      return
    }
    const {part,pin}=target
    const detail=pin?pinInfo(part,pin):part.type===board?boardInfo(e.eventObject.worldToLocal(e.point.clone()).toArray()):undefined
    drag.current={...point,origin,part,at:center(design,part),pin:pin?part.id+'.'+pin:undefined,detail}
  }
  const latest=useRef(press)
  useLayoutEffect(()=>{latest.current=press})
  const wires=useMemo(()=>p.wires.map(w=><Wire lod={lod} key={w.id} id={w.id} bends={w.bendsMm}
    a={map.get(w.from)!} b={map.get(w.to)!} color={w.color} selected={props.wireId===w.id}
    pick={props.inspect?undefined:e=>latest.current(e,{wireId:w.id})}/>),
    [p.wires,map,props.wireId,props.inspect,lod])
  const pinGroups=useMemo(()=>new Map(p.parts.map(a=>[a.id,spec(a).pins.map(pin=>{
    const id=a.id+'.'+pin.id
    const active=network?.connected(props.start,id)||props.placement?.design.insertions.some(([leg,hole])=>
      leg.startsWith(props.placement!.id+'.')&&(id===leg||id===hole))
    return <mesh key={id} userData={{target:id}} position={map.get(id)!} geometry={pinShape}
      material={active?activePin:idlePin} dispose={null}
      onPointerDown={e=>latest.current(e,{part:a,pin:pin.id})}
      onPointerOver={e=>{e.stopPropagation();hover(id+' '+(pin.label||''))}} onPointerOut={()=>hover('')}/>
  })])),[p.parts,map,network,props.start,props.placement,hover,pinShape,idlePin,activePin])
  const line=useMemo(()=>{
    if(!trace)return null
    const r=gl.domElement.getBoundingClientRect()
    const pts=[[trace.x,trace.y],[trace.ex,trace.ey]].map(([x,y])=>
      new T.Vector3((x-r.left)*2/r.width-1,1-(y-r.top)*2/r.height,-.9).unproject(camera))
    const wire=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineDashedMaterial({
      color:'#007e70',dashSize:1.4,gapSize:.7,depthTest:false}))
    wire.computeLineDistances()
    wire.renderOrder=1000
    return wire
  },[trace,gl,camera])
  useEffect(()=>()=>{line?.geometry.dispose();line?.material.dispose()},[line])
  return <>
    {props.report&&<Probe map={map} controls={controls} report={props.report}/>}
    {line&&<primitive object={line}/>}
    <hemisphereLight intensity={1.55} groundColor="#c2ccdc"/>
    <directionalLight position={[-60,120,-48]} intensity={1.95} castShadow shadow-mapSize={[1024,1024]}
      shadow-camera-left={-81} shadow-camera-right={81} shadow-camera-top={75} shadow-camera-bottom={-75}
      shadow-normalBias={.12} shadow-bias={-.00012}/>
    <directionalLight position={[46,66,38]} intensity={.56} color="#ecf5ff"/>
    {p.parts.map(a=>{
      const solid=[board,plate].includes(a.type)
      return <group key={a.id} userData={{target:a.id}}>
        {solid?<group position={a.positionMm} rotation={[0,a.turn*Math.PI/2,0]} onPointerDown={e=>press(e,{part:a})}>
          <Contact pcb={a.type===board}/>
          <Surface part={a} pixels={profiles[props.quality].pixels}/>
        </group>:<group onPointerDown={e=>press(e,{part:a})}>
          {moduleFor(a.type)?<TrainingModule lod={lod} part={a} data={props.devices?.byPart?.[a.id]}/>:isButton(a)?<LogicButton part={a} pressed={!!(props.buttons&(1<<design.parts.filter(isButton).findIndex(part=>part.id===a.id)))}/>:
            <Passive lod={lod} part={a} map={map} on={props.active.has(a.id)}/>}
        </group>}
        {pinGroups.get(a.id)}
      </group>
    })}
    {wires}
  </>
}
export default function Scene(props:Props) {
  // Monitor ticks recreate callbacks. Keep event handlers current without
  // reconciling the canvas until an input visible on the table changes.
  const latest=useRef(props)
  useLayoutEffect(()=>{latest.current=props})
  const actions=useMemo(()=>({
    thumbnail:url=>latest.current.thumbnail(url),
    choose:(id,keep)=>latest.current.choose(id,keep),
    deselect:()=>latest.current.deselect(),
    pin:(id,first)=>latest.current.pin(id,first),
    move:(next,id)=>latest.current.move(next,id),
    selectWire:id=>latest.current.selectWire(id)
  } satisfies Pick<Props,'thumbnail'|'choose'|'deselect'|'pin'|'move'|'selectWire'>),[])
  const deviceKey=props.devices?.byPart?JSON.stringify(props.devices):undefined
  const devices=useMemo(()=>deviceKey?JSON.parse(deviceKey) as Instruments:undefined,[deviceKey])
  const lit=JSON.stringify(props.lights.filter(light=>light.ma).map(light=>light.id))
  const active=useMemo(()=>new Set<string>(JSON.parse(lit)),[lit])
  const {design,selectedId,buttons,start,placement,wireId,projector}=props
  return <Workbench {...actions} devices={devices} design={design} selectedId={selectedId} buttons={buttons}
    start={start} placement={placement} wireId={wireId} projector={projector} active={active}/>
}

const Workbench=memo(function Workbench(props:ViewProps) {
  const controls=useRef<OrbitControls|null>(null)
  // OrbitControls.disconnect uses canvas.getRootNode(). Dispose before React
  // detaches the canvas, while the root is still the original document.
  useLayoutEffect(()=>()=>{
    controls.current?.dispose()
    controls.current=null
    lookupUniform?.value?.dispose()
    lookupUniform=undefined
  },[])
  const [mode,chooseMode]=useState<Quality>(()=>{
    try{
      const value=localStorage.getItem('iotlab.graphics')
      if(value&&Object.hasOwn(profiles,value))return value as Quality
    }catch{/* Storage is optional. */}
    return 'auto'
  })
  const [reduced,reduce]=useState(false)
  const quality=mode==='auto'&&reduced?'eco':mode
  const [view,set]=useState<View>({top:false,factor:1,reset:0})
  const [calibrating,calibrate]=useState(false)
  const [rows,report]=useState<Reading[]>([])
  function fit(id?:string){
    const map=anchors(props.design)
    const box=new T.Box3()
    for(const part of props.design.parts){
      if(id&&part.id!==id)continue
      for(const pin of spec(part).pins){
        const point=vector(map.get(part.id+'.'+pin.id)!)
        box.expandByPoint(point)
        box.expandByPoint(point.clone().add(new T.Vector3(0,12,0)))
      }
    }
    if(!id)for(const wire of props.design.wires){
      for(const bend of wire.bendsMm??[])box.expandByPoint(vector(bend))
      for(const end of [wire.from,wire.to])box.expandByPoint(vector(up(map.get(end)!,28)))
    }
    if(box.isEmpty())return
    const target=box.getCenter(new T.Vector3()).toArray()
    const {x,y,z}=box.getSize(new T.Vector3())
    set({...view,factor:1,frame:{target,width:(x+z*.26+16)*1.18,height:(z+x*.26+y*.5+16)*1.28}})
  }
  const [hover,setHover]=useState('')
  const [inspect,lookup]=useState(false)
  const [info,show]=useState<Detail>()
  useEffect(()=>{show(undefined)},[props.design])
  useEffect(()=>{
    function escape(e:KeyboardEvent){if(e.key==='Escape'){show(undefined);lookup(false);calibrate(false)}}
    window.addEventListener('keydown',escape)
    return ()=>window.removeEventListener('keydown',escape)
  },[])
  const [lost,markLost]=useState(false)
  const capture=useRef<(()=>string)|null>(null)
  const [available]=useState(()=>{
    const test=document.createElement('canvas').getContext('webgl2')
    test?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!test
  })
  return <div className="scene">
    {available?<Canvas onPointerMissed={()=>{show(undefined);props.deselect()}} shadows orthographic camera={{near:.1,far:1500}} dpr={[1,profiles[quality].dpr]} frameloop="demand" gl={{antialias:true}}>
      <RendererState quality={quality} reduce={()=>reduce(true)} lost={markLost} capture={capture}/>
      <Table {...props} quality={quality} controls={controls} report={calibrating?report:undefined} view={view} hover={setHover} inspect={inspect} show={show}/>
    </Canvas>:<p>Không có WebGL 2. Dùng danh sách chân bên phải để lắp mạch và xem Serial.</p>}
    {lost&&<div className="contextLost" role="alert">Mất WebGL. Đang chờ khôi phục. Bạn vẫn có thể xuất dự án.</div>}
    <div className="tools">
      <button className={!view.top?'active':''} onClick={()=>set({...view,top:false})}><Box/>3D</button>
      <button className={view.top?'active':''} onClick={()=>set({...view,top:true})}><Grid2X2/>Từ trên</button>
      <button title="Tra cứu chân và chip" className={inspect?'active':''} aria-pressed={inspect} onClick={()=>{props.deselect();lookup(!inspect);show(undefined)}}><Info/>Tra cứu</button>
    </div>
    <select className="graphics" aria-label="Chất lượng 3D" title="Chất lượng 3D" value={mode}
      onChange={e=>{
        const value=e.target.value as Quality
        chooseMode(value);reduce(false)
        try{localStorage.setItem('iotlab.graphics',value)}catch{/* Session only. */}
      }}>
      {Object.entries(profiles).map(([key,p])=><option key={key} value={key}>{p.label}{key==='auto'&&reduced?' · Tiết kiệm':''}</option>)}
    </select>
    {calibrating&&<Calibration rows={rows} close={()=>calibrate(false)} choose={id=>{
      calibrate(false)
      const [part,pin]=id.split('.')
      if(inspect)show(pinInfo(props.design.parts.find(a=>a.id===part)!,pin))
      else props.pin(id)
    }}/>}
    {info&&<div className="detail" role="dialog" aria-label="Thông tin chi tiết">
      <button title="Đóng chi tiết" onClick={()=>show(undefined)}><X/></button><strong>{info.title}</strong><p>{info.text}</p></div>}
    <div className="zoom">
      <button title="Lưu ảnh thu nhỏ của dự án" disabled={lost||!available} onClick={()=>{if(capture.current)props.thumbnail(capture.current())}}><Camera/></button>
      <button title="Hiệu chỉnh điểm chọn" aria-pressed={calibrating} className={calibrating?'active':''} onClick={()=>{show(undefined);report([]);calibrate(!calibrating)}}><ScanLine/></button>
      <button title="Tập trung vào linh kiện" disabled={!props.selectedId} onClick={()=>fit(props.selectedId)}><ScanSearch/></button>
      <button title="Vừa toàn mạch" onClick={()=>fit()}><Scan/></button>
      <button title="Phóng to" onClick={()=>set({...view,factor:Math.min(5,view.factor*1.25)})}><Plus/></button>
      <button title="Thu nhỏ" onClick={()=>set({...view,factor:Math.max(.25,view.factor/1.25)})}><Minus/></button>
      <button title="Đặt lại góc nhìn" onClick={()=>set({top:false,factor:1,reset:view.reset+1})}><Focus/></button>
    </div>
    <div className="hint">{hover || (inspect?'Chọn chân, mô-đun, EN, BOOT hoặc USB':props.start ? props.start+' → Chọn chân thứ hai' : 'Kéo nền để xoay · Cuộn để thu phóng')}</div>
  </div>
})
