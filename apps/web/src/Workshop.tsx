import {useEffect,useRef,useState} from 'react'
import {ArrowLeft,Check,Plus,RotateCcw} from 'lucide-react'
import {distance,kits,missing,origin,stepSeconds,tick,toggleSlot,type Assembly,type Vehicle} from '../../../packages/robotics/workshop'
import VehicleScene from './VehicleScene'
import type {Lab} from '../../../packages/model/lab'
import {useRunner} from './useRunner'
import './workshop.css'

type Props={design:Lab,assembly:Assembly,save:(a:Assembly)=>void,close:()=>void,undo:()=>void,redo:()=>void,saved:string}
const directions=[['w','↑ Tiến'],['a','↶ Trái'],['s','↓ Lùi'],['d','↷ Phải']]
function readout(p:ReturnType<typeof origin>){
  return [p.x,p.z,p.y,p.speed,p.yaw].map(n=>n.toFixed(2))
}
export default function Workshop({design,assembly,save,close,undo,redo,saved}:Props){
  const runner=useRunner()
  const [program,enable]=useState(false)
  const [vehicle,switchTo]=useState<Vehicle>('car')
  const [running,run]=useState(false)
  const [paused,pause]=useState(false)
  const [picked,pick]=useState('')
  const [pose,reset]=useState(origin)
  const [values,display]=useState(()=>readout(pose))
  const [wall,move]=useState(1)
  const [reverse,flip]=useState(false)
  const [avoid,brake]=useState(false)
  const [lift,height]=useState(.6)
  const [payload,load]=useState(0)
  const [cut,kill]=useState(false)
  const keys=useRef(new Set<string>())
  const car=vehicle==='car',ids=assembly[vehicle],slots=kits[vehicle]
  const needs=missing(vehicle,ids)
  const sense=ids.includes('echo')
  const automatic=car&&program
  const levels=runner.mode==='running'?runner.frame?.state.levels:undefined
  const left=Number(levels?.[25]===1),right=Number(levels?.[26]===1)
  const range=distance(pose,wall,reverse)
  const near=Number(sense&&!cut&&range<.28)
  useEffect(()=>{
    if(automatic&&running&&runner.mode==='running'&&runner.level!==near)runner.signal(near)
  },[automatic,running,runner,near])
  const name=(id:string)=>slots.find(s=>s.id===id)?.name
  function stop(){
    runner.stop()
    keys.current.clear()
    run(false);pause(false);kill(false)
    const p=origin()
    reset(p);display(readout(p))
  }
  useEffect(()=>{
    function clear(){keys.current.clear()}
    function down(e:KeyboardEvent){
      if(e.key==='Escape'){stop();close();return}
      if(!running&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){
        e.preventDefault()
        if(e.shiftKey)redo();else undo()
      }
      if(running&&!paused&&!e.ctrlKey&&!e.metaKey)keys.current.add(e.key.toLowerCase())
    }
    function up(e:KeyboardEvent){keys.current.delete(e.key.toLowerCase())}
    window.addEventListener('keydown',down)
    window.addEventListener('keyup',up)
    window.addEventListener('blur',clear)
    return ()=>{
      window.removeEventListener('keydown',down)
      window.removeEventListener('keyup',up)
      window.removeEventListener('blur',clear)
    }
  })
  useEffect(()=>{
    if(!running||paused)return
    let last=performance.now(),pending=0,frame=0,shown=0
    function loop(now:number){
      pending+=Math.min(.15,(now-last)/1000)
      last=now
      const held=(k:string)=>Number(keys.current.has(k))
      while(pending>=stepSeconds){
        tick(vehicle,ids,pose,{forward:automatic?(left+right)/2:held('w')-held('s'),
          turn:automatic?(right-left)/2:held('a')-held('d'),lift,wall,reverse,avoid,payload,cut})
        pending-=stepSeconds
      }
      if(now-shown>80){display(readout(pose));shown=now}
      frame=requestAnimationFrame(loop)
    }
    frame=requestAnimationFrame(loop)
    return ()=>cancelAnimationFrame(frame)
  },[running,paused,vehicle,pose,ids,wall,reverse,avoid,lift,payload,cut,automatic,left,right])
  return <div className="workshop">
    <div className="workbar">
      <button onClick={close}><ArrowLeft/>Bàn điện</button>
      {(['car','drone'] as const).map(v=><button key={v} aria-pressed={vehicle===v} onClick={()=>{stop();pick('');switchTo(v)}}>{v==='car'?'Xe 2 bánh':'Drone 4 cánh'}</button>)}
      <span>{saved}</span>
      <button disabled={running} onClick={undo}>Hoàn tác</button><button disabled={running} onClick={redo}>Làm lại</button>
    </div>
    <div className="stock">
      <strong>Lắp từng chi tiết · {ids.length}/{slots.length}</strong>
      <p>Chọn dấu + để gắn vào đúng khớp. Bấm lại để tháo cả chi tiết phụ thuộc.</p>
      {slots.map(s=>{
        const on=ids.includes(s.id),need=s.needs.find(n=>!ids.includes(n))
        return <button key={s.id} id={'slot-'+s.id} aria-pressed={on} disabled={running||!!need}
          title={need?'Cần '+name(need):on?'Tháo':'Lắp'} onClick={()=>{
            save({...assembly,[vehicle]:toggleSlot(vehicle,ids,s.id)})
            pick(on?'':s.id)
          }}>{on?<Check/>:<Plus/>}{s.name}</button>
      })}
    </div>
    <div className="yard">
      <VehicleScene vehicle={vehicle} pose={pose} ids={ids} reverse={reverse} running={running} wall={wall} select={id=>{
        pick(id);document.getElementById('slot-'+id)?.scrollIntoView({block:'nearest'})
      }}/>
      {!ids.length&&<strong>Bắt đầu bằng cách gắn {name('base')?.toLowerCase()}</strong>}
      <span>{ids.includes(picked)?name(picked)+' · ':''}Kéo để xoay · Cuộn để thu phóng</span>
    </div>
    <div className="remote">
      <strong>{running?'Điều khiển trực tiếp':needs.length?'Cần lắp '+needs.length+' mục':'Sẵn sàng chạy'}</strong>
      {!running&&<p>{needs.length?'Tiếp theo · '+needs[0].name:automatic?'Chỉ chạy mã tin cậy.':'Dùng phím W A S D hoặc nhấn giữ nút.'}</p>}
      {car&&<label><input type="checkbox" checked={program} disabled={running} onChange={e=>enable(e.target.checked)}/>Lái bằng mã ESP32</label>}
      {automatic&&<p>GPIO25 → trái · GPIO26 → phải. Mức 1 chạy tiến. Trong phiên này GPIO34 nhận 1 khi vật cản gần hơn 28 cm. {runner.error|| (runner.mode==='done'?'Chương trình đã kết thúc.':'')}</p>}
      {running?<div className="workbar">
        <button onClick={()=>{keys.current.clear();if(automatic)runner.toggle();pause(!paused)}}>{paused?'Tiếp tục':'Tạm dừng'}</button>
        <button onClick={stop}><RotateCcw/>Đặt lại</button>
      </div>:<button className="launch" disabled={!!needs.length} onClick={()=>{
        if(automatic)runner.run({...design,inputGpio:34})
        run(true)
      }}>Chạy thử</button>}
      <div className="meters">
        {['X (m)','Z (m)','Cao (m)','Vận tốc (m/s)','Góc (rad)'].map((label,i)=><div key={label}>{label}<b data-testid={'meter'+i}>{values[i]}</b></div>)}
      </div>
      {automatic?<p>Trái {left} · Phải {right} · Gần {near}</p>:<><strong>Nhấn giữ · W A S D</strong>
      <div className="pad">{directions.map(([key,title])=><button key={key} disabled={!running||paused}
        onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);keys.current.add(key)}}
        onLostPointerCapture={()=>keys.current.delete(key)}
        onPointerCancel={()=>keys.current.delete(key)}
        onPointerUp={()=>keys.current.delete(key)}>{title}</button>)}</div></>}
      {car?<>
        <label>Vị trí tường · Z = −{wall} m<input type="range" min=".4" max="2" step=".05" value={wall} onChange={e=>move(+e.target.value)}/></label>
        <p>{sense?'Khoảng cách · '+(Number.isFinite(range)?range.toFixed(2)+' m':'ngoài tầm'):'Gắn đầu đo và nối dây để bật phanh.'}</p>
        <label><input type="checkbox" disabled={!sense} checked={reverse} onChange={e=>flip(e.target.checked)}/>Đảo hướng đầu đo</label>
        <label><input type="checkbox" disabled={!sense} checked={avoid} onChange={e=>brake(e.target.checked)}/>Phanh tự động dưới 28 cm</label>
      </>:<>
        <label>Độ cao mục tiêu · {lift} m<input type="range" min="0" max="1.4" step=".05" value={lift} onChange={e=>height(+e.target.value)}/></label>
        <label>Tải thêm · {payload} g<input type="range" min="0" max="500" step="10" value={payload} onChange={e=>load(+e.target.value)}/></label>
      </>}
      <button disabled={!running} className="cut" onClick={()=>kill(!cut)}>{cut?'Cấp lại nguồn':'Ngắt nguồn'}</button>
      <p>Mô phỏng đơn giản với dây ảo theo cổng cố định. Chưa đối chiếu phần cứng thật.</p>
    </div>
  </div>
}
