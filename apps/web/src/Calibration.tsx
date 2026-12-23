import { useThree } from '@react-three/fiber'
import { X } from 'lucide-react'
import { useEffect, useState } from 'react'
import * as T from 'three'
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { headerError, type Point } from '../../../packages/scene-3d/layout'

export type Reading={id:string,at:Point,hit:string,status:string,reason?:'Trùng vị trí'|'Dây che'|'Thân che'}
export function Probe({map,controls,report,view}:{map:Map<string,Point>,controls:React.RefObject<OrbitControls|null>,report:(rows:Reading[])=>void,view:{factor:number,pinsOnly?:boolean}}){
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
        const reason=status!=='Bị che'?undefined:map.has(hit)?'Trùng vị trí':
          node?.userData.wire?'Dây che':'Thân che'
        rows.push({id,at,hit,status,reason})
      }
      report(rows)
    }
    function schedule(){clearTimeout(timer);timer=window.setTimeout(scan,140)}
    schedule()
    orbit?.addEventListener('change',schedule)
    return ()=>{clearTimeout(timer);orbit?.removeEventListener('change',schedule)}
  },[map,camera,scene,size,controls,report,view])
  return null
}

export function Calibration({rows,close,choose,aliases}:{rows:Reading[],close:()=>void,choose:(id:string)=>void,aliases:Map<string,string>}){
  const [filter,setFilter]=useState('')
  const [issues,only]=useState(false)
  const [reason,setReason]=useState('')
  const correct=rows.filter(r=>r.status==='Đúng').length
  const query=filter.trim().toLowerCase()
  const matches=rows.filter(r=>(!reason||r.reason===reason)&&(!issues||r.status!=='Đúng')&&
    (r.id+' '+(aliases.get(r.id)??'')).toLowerCase().includes(query))
  return <section className="calibration" aria-label="Hiệu chỉnh điểm chọn" onKeyDown={e=>{
    if(e.nativeEvent.isComposing||e.altKey||e.ctrlKey||e.shiftKey||e.metaKey)return
    if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return
    const target=e.target as HTMLElement
    if(!target.matches('[data-point],input[aria-label="Tìm ID chân"]'))return
    const buttons=Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[data-point]'))
    if(!buttons.length)return
    e.preventDefault()
    e.stopPropagation()
    const index=buttons.findIndex(b=>b===target)
    const next=e.key==='ArrowDown'?index+1:index<0?buttons.length-1:index-1
    if(next<0||next>=buttons.length)e.currentTarget.querySelector<HTMLInputElement>('input')?.focus()
    else buttons[next].focus()
  }}>
    <strong>Hiệu chỉnh điểm chọn <button title="Đóng hiệu chỉnh" onClick={close}><X/></button></strong>
    <p>DevKitC V4 · Mặt trước, USB phía dưới<br/>Tâm PCB · X, Y, Z (mm) · Y hướng lên</p>
    <a href="https://dl.espressif.com/dl/schematics/esp32_devkitc_v4_dimensions.pdf" target="_blank" rel="noreferrer">Sai lệch tối đa XZ theo bản vẽ</a>
    <div>J2 {headerError('J2').toFixed(2)} mm · J3 {headerError('J3').toFixed(2)} mm</div>
    <p>Độ cao và thân linh kiện gần đúng. Tọa độ theo bàn. Dùng ↑ ↓ để duyệt chân, Enter để chọn.</p>
    <b>{correct}/{rows.length} đúng · {rows.filter(r=>r.status==='Bị che').length} bị che</b>
    <input aria-label="Tìm ID chân" placeholder="Tìm J2-9, IO25, GPIO25…" value={filter} onChange={e=>setFilter(e.target.value)}
      onKeyDown={e=>{if(e.key==='Enter'&&matches.length===1&&!e.nativeEvent.isComposing)choose(matches[0].id)}}/>
    <label><input type="checkbox" checked={issues} onChange={e=>only(e.target.checked)}/> Chỉ hiện điểm cần kiểm tra</label>
    <select aria-label="Lọc nguyên nhân bị che" value={reason} onChange={e=>setReason(e.target.value)}>
      <option value="">Tất cả điểm</option>
      {['Trùng vị trí','Dây che','Thân che'].map(value=>
        <option key={value} value={value}>{value} ({rows.filter(r=>r.reason===value).length})</option>)}
    </select>
    <div className="readings">
      {!matches.length&&<p role="status">{rows.length?'Không tìm thấy chân phù hợp.':'Đang kiểm tra…'}</p>}
      {matches.map(r=>
      <button key={r.id} data-point={r.id} data-hit={r.hit} data-status={r.status} data-reason={r.reason} onClick={()=>choose(r.id)}>
        <b>{r.id} {aliases.get(r.id)}</b><span>{r.reason??r.status}{r.hit!==r.id&&r.hit?' · '+r.hit:''}</span>
        <small>{r.at.map(v=>v.toFixed(2)).join('  ·  ')}</small>
      </button>)}</div>
  </section>
}
