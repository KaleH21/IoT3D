import {useEffect,useLayoutEffect,useMemo,useState} from 'react'
import {useThree} from '@react-three/fiber'
import * as T from 'three'
import type {DetailLevel} from '../../../packages/scene-3d/quality'
import type {Instruments} from '../../../packages/learning-engine/devices'
import {acquire} from './modelLibrary'
import {ReferenceModel} from './ReferenceModels'

// GLB is in metres. The table uses millimetres and retains the educational
// v1 footprints. These are uniform display scales, never electrical positions.
const placement:Record<string,[number,number]>={
  dht22:[.36,-2.24],'hc-sr04':[.42,-2.58],sg90:[.47,-1.5],
  potentiometer:[.58,-2.4],ldr:[1,-1],'led-rgb':[1,-1],
  'relay-module':[.58,-1.9],'ssd1306-i2c':[.44,-1.8],'buzzer-passive':[.94,-1.95]
}
type Props={family:string,lod:DetailLevel,data?:Instruments}
type Lease={key:string,root:T.Group,release:()=>void}
export function ComponentBody({family,lod,data}:Props){
  const key=family+'-'+lod
  const [lease,setLease]=useState<Lease>()
  const [failed,fail]=useState('')
  const {invalidate,gl}=useThree()
  useEffect(()=>{
    let live=true,delivered=false
    const request=acquire(key)
    request.asset.then(root=>{
      if(!live)return
      delivered=true
      setLease({key,root,release:request.release})
    },error=>{
      if(live){console.error('GLB '+key,error);fail(key)}
    })
    return ()=>{live=false;if(!delivered)request.release()}
  },[key])
  useEffect(()=>()=>lease?.release(),[lease])

  // Geometry and static materials are shared. Only the emissive parts have
  // private materials, so changing a single lamp cannot affect its neighbours.
  const instance=useMemo(()=>{
    if(!lease)return
    const scene=lease.root.clone()
    const materials:T.MeshStandardMaterial[]=[]
    scene.traverse(child=>{
      if(!(child instanceof T.Mesh))return
      child.castShadow=true
      child.receiveShadow=true
      if(child.name==='lens'||child.name==='indicator'){
        child.material=child.material.clone()
        materials.push(child.material)
      }
    })
    return {scene,materials,horn:scene.getObjectByName('horn')}
  },[lease])
  useEffect(()=>()=>instance?.materials.forEach(material=>material.dispose()),[instance])
  useLayoutEffect(()=>{
    if(!instance)return
    if(instance.horn)instance.horn.rotation.y=-(data?.angle??0)*Math.PI/180
    for(const mat of instance.materials){
      mat.emissive.set(data?.rgb&&data.color?data.color:data?.relay?'#4aff84':data?.tone?'#ffc238':'#000')
    }
    gl.shadowMap.needsUpdate=true
    invalidate()
  },[instance,data?.angle,data?.rgb,data?.color,data?.relay,data?.tone,invalidate,gl])
  useLayoutEffect(()=>()=>{
    gl.shadowMap.needsUpdate=true
    invalidate()
  },[gl,invalidate])
  const [scale,z]=placement[family]
  if(!instance||!lease?.key.startsWith(family+'-')){
    if(failed===key)return <ReferenceModel family={family} angle={data?.angle} color={data?.color} on={!!data?.relay}/>
    return null
  }
  return <primitive object={instance.scene} scale={1000*scale} position={[0,.12,z]} dispose={null}/>
}
