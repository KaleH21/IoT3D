import {useState} from 'react'
import {Canvas} from '@react-three/fiber'
import {ComponentBody} from './ComponentBody'

// Speed is illustrative. The simulation provides an on/off signal only.
export function Fan({running}:{running:boolean}){
  const [available]=useState(()=>{
    const gl=document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  })
  const [top,change]=useState(false)
  if(!available)return null
  return <button type="button" className="fanView" onClick={()=>change(!top)}
    aria-label="Nhìn quạt từ trên" title="Đổi góc nhìn quạt" aria-pressed={top}>
    <Canvas orthographic camera={{position:[0,90,0],zoom:2.35,near:.1,far:220}}
      dpr={[1,1.5]} frameloop="demand" gl={{antialias:true}}>
      <hemisphereLight intensity={1.8} groundColor="#cadae2"/>
      <directionalLight position={[-30,70,20]} intensity={2}/>
      <group rotation={[top?0:.42,top?0:-.32,0]}>
        <ComponentBody family="fan" lod={1} spinning={running}/>
      </group>
    </Canvas>
  </button>
}
