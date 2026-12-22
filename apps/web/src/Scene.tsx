import {bands} from '../../../packages/model/resistance'
import {place,center} from '../../../packages/assembly-engine/place'
import {boardInfo,pinInfo,type Detail} from '../../../packages/scene-3d/inspect'
import {buildConnectivity} from '../../../packages/circuit/connectivity'
import {catalog} from '../../../packages/model/lab'
import { memo,useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useThree, type ThreeEvent } from '@react-three/fiber'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { Box, Focus, Grid2X2, Minus, Plus,Info,X } from 'lucide-react'
import {Contact,Rounded,Shield} from './SurfaceDetails'
import { board, plate, spec, type Lab, type Part } from '../../../packages/model/lab'
import { anchors, local, type Point } from '../../../packages/scene-3d/layout'
import type { Snapshot } from '../../../packages/circuit/digital'

type Props = {
  design: Lab, lights: Snapshot['lights'], start: string,
  wireId?:string, selectWire:(id:string)=>void, deselect:()=>void
  choose:(id:string,keepScene?:boolean)=>void, pin:(id:string,first?:string)=>void, move:(next:Lab,id:string)=>void
  projector:React.RefObject<((x:number,y:number,height:number)=>Point|null)|null>
}
const black = '#202730', gold = '#e8ae48', metal = '#cdd4d9'
const vector = (p:Point)=>new T.Vector3(...p)
const up = (p:Point,n:number):Point=>[p[0],p[1]+n,p[2]]
function Block({at,size,color}:{at:Point,size:Point,color:string}) {
  return <mesh castShadow position={at}><boxGeometry args={size}/><meshStandardMaterial color={color} roughness={0.48} metalness={color===metal?0.35:0}/></mesh>
}
function Rod({a,b,r,color,lit=false}:{a:Point,b:Point,r:number,color:string,lit?:boolean}) {
  const d=vector(b).sub(vector(a))
  return <mesh castShadow position={vector(a).lerp(vector(b),0.5)} quaternion={new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize())}>
    <cylinderGeometry args={[r,r,Math.max(.01,d.length()),24]}/>
    <meshStandardMaterial color={color} metalness={color===metal||color===gold?.3:0} roughness={.28} emissive={lit?'#ff2211':'#000'}/>
  </mesh>
}
const Surface=memo(function Surface({part}:{part:Part}) {
  const pcb = part.type===board
  const [w,h,y] = pcb?[28,54,2]:[36,48,5]
  const tex = useMemo(()=>{
    const canvas=document.createElement('canvas')
    canvas.width=w*32
    canvas.height=h*32
    const c=canvas.getContext('2d')!
    c.scale(32,32)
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
        const z=(i-9)*2.54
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
      c.strokeStyle='#ebbf57'; c.lineWidth=.44
      c.beginPath();c.moveTo(-7,-20)
      for(let i=0;i<7;i++) {
        const z=i%2?-21.6:-26
        c.lineTo(-7+2*i,z);c.lineTo(-5+2*i,z)
      }
      c.lineTo(7,-20);c.stroke()
      for(const x of [-9,9])for(const z of [-24.5,24.5]){
        c.fillStyle='#ca9d53';c.beginPath();c.arc(x,z,1.45,0,Math.PI*2);c.fill()
        c.fillStyle='#10141c';c.beginPath();c.arc(x,z,1.03,0,Math.PI*2);c.fill()
      }
    } else {
      const trough=c.createLinearGradient(-1.65,0,1.65,0)
      trough.addColorStop(0,'#bcb9b2');trough.addColorStop(.2,'#d7d4ce');trough.addColorStop(.95,'#f4f1e7');trough.addColorStop(1,'#aea69f')
      c.fillStyle=trough;c.fillRect(-1.65,-24,3.3,48)
    }
    const t=new T.CanvasTexture(canvas)
    t.colorSpace=T.SRGBColorSpace
    t.anisotropy=4
    return t
  },[part.type]) // geometry is shared across placements
  useEffect(()=>()=>tex.dispose(),[tex])
  return <>
    <Rounded at={[0,y/2,0]} size={[w,y,h]} color={pcb?black:'#edeadf'} r={.6}/>
    <mesh position={[0,y+.01,0]} rotation={[-Math.PI/2,0,0]} receiveShadow>
      <planeGeometry args={[w,h]}/><meshStandardMaterial map={tex} alphaTest={.5} roughness={.86}/>
    </mesh>
    {pcb && <>
      <Block at={[0,2.85,-10.5]} size={[17,1.6,21]} color={black}/>
      <Shield/>
      <Block at={[0,3,12]} size={[6,2,5]} color="#303338"/>
      <Rounded at={[0,3.6,24]} size={[8,3.8,7]} color={metal} metal={.25} r={.65}/>
      <Block at={[0,3.55,27.72]} size={[5.5,.53,.3]} color="#918a79"/>
      {[-1,1].map(s=><Block key={s} at={[s*1.82,5.53,25]} size={[.93,.1,1.6]} color="#373e49"/>)}
      <Block at={[0,3.6,27.55]} size={[6.9,2.3,.2]} color={black}/>
      {[-1,1].map(s=><group key={s}>
        <Block at={[s*12.7,2.5,0]} size={[1.96,.88,48]} color="#111722"/>
        {Array.from({length:8},(_,i)=><Block key={'pin'+i} at={[s*3.08,2.45,10+i*.55]} size={[.75,.43,.24]} color={metal}/>)}
        <Block at={[s*7,3,22]} size={[4,2,4]} color={metal}/>
        <Rod a={[s*7,4,22]} b={[s*7,5,22]} r={1.35} color={black}/>
        {Array.from({length:12},(_,i)=><Block key={i} at={[s*8.5,3,-19+i*1.6]} size={[1,.75,.75]} color={gold}/>)}
        {Array.from({length:6},(_,i)=><Block key={i} at={[s*(i%2?6:3),2.7,2+Math.floor(i/2)*2]} size={[2,1,1]} color={i%3?metal:gold}/>)}
        {Array.from({length:5},(_,i)=><Block key={i} at={[s*5,2.7,10+i*1.65]} size={[2,1,.9]} color={i%2?metal:black}/>)}
      </group>)}
    </>}
  </>
},(prev,next)=>prev.part.type===next.part.type&&prev.part.version===next.part.version)
const lensProfile=[new T.Vector2(2.4,-3.25),...Array.from({length:9},(_,i)=>
  new T.Vector2(2.4*Math.cos(i*Math.PI/16),2.4*Math.sin(i*Math.PI/16)))]
function Passive({part,map,on}:{part:Part,map:Map<string,Point>,on:boolean}) {
  const led=part.type==='led-red'
  const [a,b]=(led?['A','K']:['1','2']).map(k=>map.get(part.id+'.'+k)!)
  const mid=vector(a).lerp(vector(b),.5)
  mid.y=Math.max(a[1],b[1])+4
  const top=mid.toArray()
  const red=on?'#ff1508':'#ab0912'
  const d=vector(b).sub(vector(a)); d.y=0; d.normalize()
  const along=(v:number)=>mid.clone().addScaledVector(d,v).toArray()
  const stripes=bands(part.ohms??330)
  return <group>
    {[a,b].map((v,i)=><Rod key={i} a={v} b={along((i?1:-1)*(led?1:3.6))} color={metal} r={.24}/>)}
    {led?<group position={top} rotation={[0,Math.atan2(-d.z,d.x),0]}>
      <Rod a={[0,0,0]} b={[0,.7,0]} color={red} lit={on} r={2.8}/>
      <Rod a={[-.9,0,0]} b={[-.9,3.7,0]} color={metal} r={.22}/>
      <Rod a={[.9,0,0]} b={[.9,3.1,0]} color={metal} r={.28}/>
      <mesh position={[0,3.2,0]}><cylinderGeometry args={[1.22,.46,1.2,20]}/><meshStandardMaterial color={metal} emissive={on?'#ffb15b':'#460606'}/></mesh>
      <mesh position={[0,3.8,0]} castShadow>
        <latheGeometry args={[lensProfile,32]}/>
        <meshPhysicalMaterial color={red} roughness={.18} clearcoat={1} transparent opacity={on?.74:.84} emissive={on?'#ff1e04':'#350000'}/>
      </mesh>
      {on&&<pointLight color="#ff3315" intensity={90} distance={17}/>}
    </group>:<>
      <Rod a={along(-3.2)} b={along(3.2)} r={1.25} color="#e3bc80"/>
      {[-1,1].map(s=><mesh castShadow key={s} position={along(2.73*s)} quaternion={new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d)}>
        <sphereGeometry args={[1.37,20,16]}/><meshStandardMaterial color="#deb27c" roughness={.39}/>
      </mesh>)}
      {stripes.map(({color},i)=>{
        const x=-2.22+i*3.8/(stripes.length-1)+(i===stripes.length-1?.32:0)
        return <Rod key={i} a={along(x)} b={along(x+.43)} r={1.39} color={color}/>
      })}
    </>}
  </group>
}
function Wire({a,b,color,selected,pick}:{a:Point,b:Point,color:string,selected:boolean,pick?:(e:ThreeEvent<PointerEvent>)=>void}) {
  const path=useMemo(()=>{
    const middle=vector(a).lerp(vector(b),.5)
    middle.y=Math.max(a[1],b[1])+Math.min(23,6+vector(a).distanceTo(vector(b))*.22)
    return new T.CatmullRomCurve3([vector(a),vector(up(a,5)),middle,vector(up(b,5)),vector(b)])
  },[a,b])
  return <group onPointerDown={pick}>
    {pick&&<mesh>
      <tubeGeometry args={[path,60,1.05,12,false]}/>
      <meshBasicMaterial color="#00b89c" side={selected?T.BackSide:T.FrontSide} transparent opacity={selected?1:0} depthWrite={false}/>
    </mesh>}
    <mesh castShadow><tubeGeometry args={[path,60,.62,12,false]}/><meshStandardMaterial color={color} roughness={.26}/></mesh>
    {[a,b].map((v,i)=><Block key={i} at={up(v,1.7)} size={[1.85,3.5,1.85]} color="#303137"/>)}
  </group>
}
type View = { top:boolean, factor:number, reset:number }
type Press={x:number,y:number,pointer:number}
type PartGesture=Press & {part:Part,origin:Point,at:Point,pin?:string,detail?:Detail}
type Gesture=PartGesture | (Press & {wireId:string})
function Table(props: Props & {view:View,hover:(s:string)=>void,inspect:boolean,show:(info?:Detail)=>void}) {
  const {design,view,hover}=props
  const {camera,gl,invalidate,size}=useThree()
  const [preview,previewAt]=useState<Lab>()
  const [trace,draw]=useState<{x:number,y:number,ex:number,ey:number}>()
  const p=preview??design
  const map=useMemo(()=>anchors(p),[p.parts,p.insertions])
  const network=useMemo(()=>props.start?buildConnectivity(design,catalog):null,[design,props.start])
  const controls=useRef<OrbitControls|null>(null)
  const drag=useRef<Gesture|null>(null)
  useEffect(()=>{
    const orbit=new OrbitControls(camera,gl.domElement)
    controls.current=orbit
    orbit.addEventListener('change',()=>invalidate())
    return ()=>orbit.dispose()
  },[camera,gl,invalidate])
  useEffect(()=>{
    camera.position.set(view.top?-12:6,140,view.top?.001:70)
    controls.current!.target.set(-12,3,0)
    controls.current!.update()
    invalidate()
  },[camera,view.top,view.reset,invalidate])
  useEffect(()=>{
    camera.zoom=Math.min(size.width/123,size.height/(view.top?78:86))*view.factor
    camera.updateProjectionMatrix();invalidate()
  },[size,view.top,view.factor,view.reset,camera,invalidate])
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
    {line&&<primitive object={line}/>}
    <hemisphereLight intensity={1.55} groundColor="#c2ccdc"/>
    <directionalLight position={[-60,120,-48]} intensity={1.95} castShadow shadow-mapSize={[1024,1024]}
      shadow-camera-left={-81} shadow-camera-right={81} shadow-camera-top={75} shadow-camera-bottom={-75}
      shadow-normalBias={.12} shadow-bias={-.00012}/>
    <directionalLight position={[46,66,38]} intensity={.56} color="#ecf5ff"/>
    {p.parts.map(a=>{
      const solid=[board,plate].includes(a.type)
      return <group key={a.id}>
        {solid?<group position={a.positionMm} rotation={[0,a.turn*Math.PI/2,0]} onPointerDown={e=>press(e,{part:a})}>
          <Contact pcb={a.type===board}/>
          <Surface part={a}/>
        </group>:<group onPointerDown={e=>press(e,{part:a})}>
          <Passive part={a} map={map} on={!!props.lights.find(x=>x.id===a.id)?.ma}/>
        </group>}
        {spec(a).pins.map(pin=>{
          const id=a.id+'.'+pin.id, at=map.get(id)!
          const active=network?.connected(props.start,id)
          return <group key={id} position={at} onPointerDown={e=>press(e,{part:a,pin:pin.id})}
            onPointerOver={e=>{e.stopPropagation();hover(id+' '+(pin.label||''))}} onPointerOut={()=>hover('')}
            >
            {a.type===board && <Rod a={[0,-2,0]} b={[0,.15,0]} color={gold} r={.6}/>}
            <mesh><sphereGeometry args={[1.13,8,8]}/><meshBasicMaterial transparent opacity={active?.9:0} depthWrite={false} color="#00dcac"/></mesh>
          </group>
        })}
      </group>
    })}
    {p.wires.map(w=><Wire key={w.id} a={map.get(w.from)!} b={map.get(w.to)!} color={w.color}
      selected={props.wireId===w.id} pick={props.inspect?undefined:e=>press(e,{wireId:w.id})}/>)}
  </>
}
export default function Scene(props:Props) {
  const [view,set]=useState<View>({top:false,factor:1,reset:0})
  const [hover,setHover]=useState('')
  const [inspect,lookup]=useState(false)
  const [info,show]=useState<Detail>()
  useEffect(()=>{show(undefined)},[props.design])
  useEffect(()=>{
    function escape(e:KeyboardEvent){if(e.key==='Escape'){show(undefined);lookup(false)}}
    window.addEventListener('keydown',escape)
    return ()=>window.removeEventListener('keydown',escape)
  },[])
  const [available]=useState(()=>!!document.createElement('canvas').getContext('webgl2'))
  return <div className="scene">
    {available?<Canvas onPointerMissed={()=>{show(undefined);props.deselect()}} shadows orthographic camera={{near:.1,far:1000}} dpr={[1,2]} frameloop="demand" gl={{antialias:true}}>
      <Table {...props} view={view} hover={setHover} inspect={inspect} show={show}/>
    </Canvas>:<p>Không có WebGL 2. Dùng danh sách chân bên phải để lắp mạch và xem Serial.</p>}
    <div className="tools">
      <button className={!view.top?'active':''} onClick={()=>set({...view,top:false})}><Box/>3D</button>
      <button className={view.top?'active':''} onClick={()=>set({...view,top:true})}><Grid2X2/>Từ trên</button>
      <button title="Tra cứu chân và chip" className={inspect?'active':''} aria-pressed={inspect} onClick={()=>{props.deselect();lookup(!inspect);show(undefined)}}><Info/>Tra cứu</button>
    </div>
    {info&&<div className="detail" role="dialog" aria-label="Thông tin chi tiết">
      <button title="Đóng chi tiết" onClick={()=>show(undefined)}><X/></button><strong>{info.title}</strong><p>{info.text}</p></div>}
    <div className="zoom">
      <button title="Phóng to" onClick={()=>set({...view,factor:Math.min(5,view.factor*1.25)})}><Plus/></button>
      <button title="Thu nhỏ" onClick={()=>set({...view,factor:Math.max(.25,view.factor/1.25)})}><Minus/></button>
      <button title="Đặt lại góc nhìn" onClick={()=>set({top:false,factor:1,reset:view.reset+1})}><Focus/></button>
    </div>
    <div className="hint">{hover || (inspect?'Chọn chân, mô-đun, EN, BOOT hoặc USB':props.start ? props.start+' → Chọn chân thứ hai' : 'Kéo nền để xoay · Cuộn để thu phóng')}</div>
  </div>
}
