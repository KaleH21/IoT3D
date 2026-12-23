import {useEffect,useState} from 'react'
import {useThree} from '@react-three/fiber'
import * as T from 'three'
import {X} from 'lucide-react'
import type {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {headerError,type Point} from '../../../packages/scene-3d/layout'

export type Reading={id:string,at:Point,hit:string,status:string}
export function Probe({map,controls,report}:{map:Map<string,Point>,controls:React.RefObject<OrbitControls|null>,report:(rows:Reading[])=>void}){
  const {scene,camera,size}=useThree()
  useEffect(()=>{
    let timer:number
    const orbit=controls.current
    function scan(){
      camera.updateMatrixWorld()
      scene.updateMatrixWorld(true)
      const ray=new T.Raycaster()
      const rows:Reading[]=[]
      for(const [id,at] of map){
        const v=new T.Vector3(...at).project(camera)
        ray.setFromCamera(new T.Vector2(v.x,v.y),camera)
        const first=ray.intersectObjects(scene.children,true)[0]
        let node:T.Object3D|null=first?.object
        while(node&&!node.userData.target)node=node.parent
        const hit:string=node?.userData.target??''
        const status=Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))>1?'Ngoài khung':
          hit===id?'Đúng':!hit?'Trượt':map.has(hit)&&!new T.Vector3(...map.get(hit)!).equals(new T.Vector3(...at))?'Lệch':'Bị che'
        rows.push({id,at,hit,status})
      }
      report(rows)
    }
    function schedule(){clearTimeout(timer);timer=window.setTimeout(scan,140)}
    schedule()
    orbit?.addEventListener('change',schedule)
    return ()=>{clearTimeout(timer);orbit?.removeEventListener('change',schedule)}
  },[map,camera,scene,size,controls,report])
  return null
}

export function Calibration({rows,close,choose}:{rows:Reading[],close:()=>void,choose:(id:string)=>void}){
  const [filter,setFilter]=useState('')
  const [issues,only]=useState(false)
  const correct=rows.filter(r=>r.status==='Đúng').length
  return <section className="calibration" aria-label="Hiệu chỉnh điểm chọn">
    <strong>Hiệu chỉnh điểm chọn <button title="Đóng hiệu chỉnh" onClick={close}><X/></button></strong>
    <p>DevKitC V4 · Mặt trước, USB phía dưới<br/>Tâm PCB · X, Y, Z (mm) · Y hướng lên</p>
    <a href="https://dl.espressif.com/dl/schematics/esp32_devkitc_v4_dimensions.pdf" target="_blank" rel="noreferrer">Sai lệch tối đa XZ theo bản vẽ</a>
    <div>J2 {headerError('J2').toFixed(2)} mm · J3 {headerError('J3').toFixed(2)} mm</div>
    <p>Độ cao và thân linh kiện gần đúng. Tọa độ bên dưới tính theo bàn.</p>
    <b>{correct}/{rows.length} đúng · {rows.filter(r=>r.status==='Bị che').length} bị che</b>
    <input aria-label="Tìm ID chân" placeholder="Tìm chân, ví dụ J2-9" value={filter} onChange={e=>setFilter(e.target.value)}/>
    <label><input type="checkbox" checked={issues} onChange={e=>only(e.target.checked)}/> Chỉ hiện điểm cần kiểm tra</label>
    <div className="readings">{rows.filter(r=>(!issues||r.status!=='Đúng')&&r.id.toLowerCase().includes(filter.trim().toLowerCase())).map(r=>
      <button key={r.id} data-point={r.id} data-hit={r.hit} data-status={r.status} onClick={()=>choose(r.id)}>
        <b>{r.id}</b><span>{r.status}{r.hit!==r.id&&r.hit?' · '+r.hit:''}</span>
        <small>{r.at.map(v=>v.toFixed(2)).join('  ·  ')}</small>
      </button>)}</div>
  </section>
}
