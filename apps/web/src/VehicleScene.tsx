import {useEffect,useMemo,useRef} from 'react'
import {Canvas,useFrame,useThree} from '@react-three/fiber'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {Group,QuadraticBezierCurve3,Vector3} from 'three'
import {kits,type Slot,type Vehicle,type Pose} from '../../../packages/robotics/workshop'

const ink='#233545',teal='#00877b',gold='#ffae31',steel='#acbfcb'
const half=Math.PI/2
type Shape={at?:[number,number,number],color:string,size:[number,number,number]}
function Box({at,color,size}:Shape){
  return <mesh position={at}><boxGeometry args={size}/><meshStandardMaterial color={color}/></mesh>
}
function Disc({at,color,size}:Shape){
  return <mesh position={at}><cylinderGeometry args={[...size,32]}/><meshStandardMaterial color={color}/></mesh>
}
function Part({slot:s}:{slot:Slot}){
  switch(s.kind){
    case 'hub':case 'frame':return <>
      <Box size={s.kind==='hub'?[115,10,140]:[169,10,240]} color={teal}/>
      {[-1,1].flatMap(x=>[-1,1].map(z=><Disc key={x+','+z} at={[x*(s.kind==='hub'?48:74),6,z*(s.kind==='hub'?60:100)]} color={steel} size={[4,4,3]}/>))}
      <Box size={[26,2,6]} color={gold} at={[0,6,s.kind==='hub'?-62:-114]}/>
    </>
    case 'motor':return <group rotation-z={half}><Disc size={[16,16,48]} color={gold}/><Disc size={[4,4,80]} color={steel}/></group>
    case 'wheel':return <group rotation-z={half}>
      <Disc size={[30,30,24]} color="#18232b"/><Disc size={[20,20,26]} color={gold}/><Disc size={[7,7,28]} color={ink}/>
      {Array.from({length:12},(_,i)=><group key={i} rotation-y={i*Math.PI/6}><Box color="#41505a" size={[5,23,3]} at={[0,0,29]}/></group>)}
    </group>
    case 'caster':return <><Disc size={[15,11,16]} color={steel} at={[0,8,0]}/><mesh position-y={-5}><sphereGeometry args={[11]}/><meshStandardMaterial color={ink}/></mesh></>
    case 'arm':return <group rotation-y={Math.atan2(s.x,s.z)}><Box size={[25,14,199]} color={ink}/><Box size={[10,2,50]} at={[0,7,70]} color={s.z<0?gold:teal}/></group>
    case 'rotor':return <><Disc size={[18,18,30]} color={ink}/><Disc size={[19,19,9]} color="#d96f26"/><Disc size={[5,5,50]} color={steel}/></>
    case 'CW':case 'CCW':return <>
      {[-1,1].map(i=><group key={i} rotation-y={i*half}><mesh position-z={54} scale={[13,3,53]} rotation-z={s.kind==='CW'?.2:-.2}><sphereGeometry/><meshStandardMaterial color={s.z<0?gold:teal}/></mesh></group>)}
      <Disc size={[10,10,12]} color={steel}/>
    </>
    case 'battery':return <><Box size={[76,28,45]} color="#304761"/><Box size={[16,30,46]} color={gold}/></>
    case 'range':return <group rotation-x={-half}><Box size={[60,5,30]} color="#186ca1"/>{[-16,16].map(x=><group key={x} position-x={x}><Disc at={[0,8,0]} size={[12,12,15]} color={steel}/><Disc at={[0,16,0]} size={[10,10,2]} color={ink}/></group>)}</group>
    default:return <group rotation-y={Math.atan2(s.x,s.z)}>
      <Box size={s.kind==='esc'?[23,6,46]:[60,6,35]} color="#1667a2"/>
      <Box size={[18,8,18]} at={[0,5,0]} color={ink}/>
      {[-1,1].flatMap(i=>[-1,0,1].map(j=><Box key={i+','+j} size={[3,7,3]} at={[j*7,5,i*14]} color={gold}/>))}
    </group>
  }
}
function Harness({slot,vehicle}:{slot:Slot,vehicle:Vehicle}){
  const curve=useMemo(()=>{
    const [a,b]=slot.needs.map(id=>{
      const s=kits[vehicle].find(n=>n.id===id)!
      return new Vector3(s.x,s.y+4,s.z)
    })
    const mid=a.clone().lerp(b,.5)
    mid.y+=55
    mid.x+=slot.id.startsWith('feed')?20:-10
    return new QuadraticBezierCurve3(a,mid,b)
  },[slot,vehicle])
  return <mesh><tubeGeometry args={[curve,20,2,8,false]}/><meshStandardMaterial color={slot.needs[0]==='battery'?'#e63e42':'#8c4fd3'}/></mesh>
}

type Props={vehicle:Vehicle,ids:string[],pose:Pose,wall:number,reverse:boolean,running:boolean,select:(id:string)=>void,
  target?:Slot,ready?:boolean,screenPoint:React.RefObject<((slot:Slot)=>{x:number,y:number})|null>}
function Stage({vehicle,ids,pose,wall,reverse,running,select,target,ready,screenPoint}:Props){
  const body=useRef<Group>(null)
  const {camera,gl}=useThree()
  const orbit=useMemo(()=>new OrbitControls(camera,gl.domElement),[camera,gl])
  useEffect(()=>{
    screenPoint.current=slot=>{
      const rect=gl.domElement.getBoundingClientRect()
      camera.updateMatrixWorld()
      const projected=new Vector3(slot.x,slot.y,slot.z).multiplyScalar(.001).project(camera)
      return {x:(projected.x+1)*rect.width/2,y:(1-projected.y)*rect.height/2}
    }
    return ()=>{screenPoint.current=null}
  },[screenPoint,camera,gl])
  useEffect(()=>{
    orbit.enablePan=false
    orbit.maxPolarAngle=1.54
    orbit.minDistance=.22
    orbit.maxDistance=6
    return ()=>orbit.dispose()
  },[orbit])
  useEffect(()=>{
    const k=running?1.8:vehicle==='car'?.55:1
    camera.position.set(k*.58,k*.68,k*.85)
    orbit.target.set(0,.04,0)
    orbit.update()
  },[camera,orbit,vehicle,running])
  useFrame(()=>{
    const root=body.current!
    root.position.set(pose.x,pose.y,pose.z)
    root.rotation.y=pose.yaw
    for(const child of root.children){
      if(child.name.startsWith('wheel'))child.rotation.x=pose.angle[Number(child.name.at(-1))]
      if(child.name.startsWith('prop'))child.rotation.y=pose.angle[Number(child.name.at(-1))]
    }
    camera.position.sub(orbit.target)
    orbit.target.copy(root.position)
    orbit.target.y+=.04
    camera.position.add(orbit.target)
    orbit.update()
  })
  return <>
    <color attach="background" args={['#edf4f5']}/>
    <hemisphereLight intensity={2.1}/><directionalLight position={[3,6,2]} intensity={2.4}/>
    <gridHelper args={[6,60,'#7d9fa6','#cedfe3']}/>
    {vehicle==='car'&&<Box size={[4.4,.15,.025]} at={[0,.075,-wall]} color="#f39a43"/>}
    <group ref={body} scale={.001}>
      {target&&<mesh position={[target.x,target.y+2,target.z]} rotation-x={-half}>
        <ringGeometry args={[12,18,32]}/><meshBasicMaterial color={ready?'#00a086':'#df861d'} side={2} depthTest={false}/>
      </mesh>}
      {kits[vehicle].filter(s=>ids.includes(s.id)).map(s=><group key={s.id} name={s.id} position={[s.x,s.y,s.z]} rotation-y={s.id==='range'&&reverse?Math.PI:0}
        onClick={e=>{e.stopPropagation();select(s.id)}}>
        {s.kind==='cable'?<Harness slot={s} vehicle={vehicle}/>:<Part slot={s}/>}
      </group>)}
    </group>
  </>
}
export default function VehicleScene(props:Props){
  return <Canvas dpr={[1,1.5]} camera={{near:.005,far:20,fov:40}} fallback={<p>Cần WebGL để xem mô hình.</p>}><Stage {...props}/></Canvas>
}
