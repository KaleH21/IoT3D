import {useEffect,useLayoutEffect,useMemo,useState} from 'react'
import {paintBands} from './Resistor'
import {useFrame,useThree} from '@react-three/fiber'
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
type Props={family:string,lod:DetailLevel,data?:Instruments,lit?:boolean,ohms?:number,pressed?:boolean,spinning?:boolean}
type Lease={key:string,root:T.Group,release:()=>void}
export function ComponentBody({family,lod,data,lit,ohms,pressed,spinning}:Props){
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

  // Share geometry and static materials. Each lamp and resistor has its own colors.
  const instance=useMemo(()=>{
    if(!lease)return
    const scene=lease.root.clone()
    const materials:T.MeshStandardMaterial[]=[]
    scene.traverse(child=>{
      if(!(child instanceof T.Mesh))return
      child.castShadow=true
      child.receiveShadow=true
      if(child.name==='headers')child.raycast=()=>{}
      if(child.name.startsWith('band')||child.name==='lens'||child.name==='indicator'){
        child.material=child.material.clone()
        materials.push(child.material)
      }
    })
    return {scene,materials,rotor:scene.getObjectByName('rotor'),horn:scene.getObjectByName('horn')}
  },[lease])
  useEffect(()=>()=>instance?.materials.forEach(material=>material.dispose()),[instance])
  useFrame((_,delta)=>{
    if(spinning&&instance?.rotor){
      instance.rotor.rotation.y+=Math.min(delta,.06)*8
      invalidate()
    }
  })
  useLayoutEffect(()=>{
    if(!instance)return
    const button=instance.scene.getObjectByName('plunger')
    if(button)button.position.y=pressed?-.00025:0
    const slider=instance.scene.getObjectByName('actuator')
    if(slider)slider.position.x=pressed?.0025:0
    if(instance.scene.getObjectByName('band0'))paintBands(instance.scene,ohms??330)
    if(instance.horn)instance.horn.rotation.y=-(data?.angle??0)*Math.PI/180
    for(const mat of instance.materials){
      if(mat.name.startsWith('band'))continue
      if(family==='led-red'){
        mat.emissive.set(lit?(mat.name==='lens'?'#ff1e04':'#ffb15b'):'#000')
        if(mat.name==='lens')mat.opacity=lit?.74:.84
        continue
      }
      mat.emissive.set(data?.rgb&&data.color?data.color:data?.relay?'#4aff84':data?.tone?'#ffc238':'#000')
    }
    gl.shadowMap.needsUpdate=true
    invalidate()
  },[instance,family,lit,ohms,pressed,spinning,data?.angle,data?.rgb,data?.color,data?.relay,data?.tone,invalidate,gl])
  useLayoutEffect(()=>()=>{
    gl.shadowMap.needsUpdate=true
    invalidate()
  },[gl,invalidate])
  const [scale,z]=placement[family]??[1,0]
  if(!instance||!lease?.key.startsWith(family+'-')){
    if(failed===key&&placement[family])return <ReferenceModel family={family} angle={data?.angle} color={data?.color} on={!!data?.relay}/>
    return null
  }
  return <primitive object={instance.scene} scale={1000*scale} position={[0,placement[family] ? .12 : 0,z]} dispose={null}/>
}
