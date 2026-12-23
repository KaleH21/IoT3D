import {useEffect,useRef,useState,type ReactNode} from 'react'
import {ArrowLeft,Check,Plus,RotateCcw} from 'lucide-react'
import {distance,kits,missing,origin,physicsClock,tick,toggleSlot,type Assembly,type Slot,type Vehicle} from '../../../packages/robotics/workshop'
import VehicleScene from './VehicleScene'
import {board,type Lab} from '../../../packages/model/lab'
import {useRunner} from './useRunner'
import {matchesPart,supportLabels} from './catalog'
import './workshop.css'

type Props={design:Lab,assembly:Assembly,save:(a:Assembly)=>void,close:()=>void,undo:()=>void,redo:()=>void,saved:string,
  projects:()=>void,editor:ReactNode}
const directions=[['w','↑ Tiến'],['a','↶ Trái'],['s','↓ Lùi'],['d','↷ Phải']]
function readout(p:ReturnType<typeof origin>){
  return [p.x,p.z,p.y,p.speed,p.yaw].map(n=>n.toFixed(2))
}
export default function Workshop({design,assembly,save,close,undo,redo,saved,projects,editor}:Props){
  const runner=useRunner()
  const [program,enable]=useState(false)
  const [vehicle,switchTo]=useState<Vehicle>(design.kind==='drone'?'drone':'car')
  const [search,query]=useState('')
  const [group,setGroup]=useState('')
  const [support,setSupport]=useState('')
  const [dragged,setDragged]=useState<Slot>()
  const [inside,setInside]=useState(false)
  const [wire,setWire]=useState<Slot>()
  const [first,setFirst]=useState('')
  const [issue,setIssue]=useState('')
  const [targetPoint,setTargetPoint]=useState<{x:number,y:number}>()
  const screenPoint=useRef<((slot:Slot)=>{x:number,y:number})|null>(null)
  const [running,run]=useState(false)
  const [paused,pause]=useState(false)
  const [picked,pick]=useState('')
  const [pose,reset]=useState(origin)
  const [advance,setClock]=useState(physicsClock)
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
  const automatic=program&&(car||design.kind==='drone')
  const levels=runner.mode==='running'?runner.frame?.state.levels:undefined
  const left=Number(levels?.[25]===1),right=Number(levels?.[26]===1)
  const range=distance(pose,wall,reverse)
  const near=Number(sense&&!cut&&range<.28)
  useEffect(()=>{
    if(car&&automatic&&running&&runner.mode==='running'&&runner.level!==near)runner.signal(near)
  },[car,automatic,running,runner,near])
  const name=(id:string)=>slots.find(s=>s.id===id)?.name
  function mount(slot:Slot) {
    const need=slot.needs.find(id=>!ids.includes(id))
    if(need){setIssue('Cần lắp '+name(need)+' trước.');return}
    save({...assembly,[vehicle]:toggleSlot(vehicle,ids,slot.id)})
    pick(ids.includes(slot.id)?'':slot.id)
    setIssue('')
  }
  function chooseSlot(slot:Slot) {
    if(slot.kind==='cable'&&!ids.includes(slot.id)&&design.kind){
      setWire(slot);setFirst('');setIssue('')
    }else mount(slot)
  }
  function endpoint(id:string) {
    if(!wire||!wire.needs.includes(id)||!ids.includes(id)){setIssue('Chọn đúng hai thiết bị đã lắp cho dây này.');return}
    if(first===id){setFirst('');return}
    if(!first){setFirst(id);setIssue('');return}
    mount(wire);setWire(undefined);setFirst('')
  }
  function stop(){
    runner.stop()
    keys.current.clear()
    run(false);pause(false);kill(false)
    const p=origin()
    setClock(physicsClock);reset(p);display(readout(p))
  }
  useEffect(()=>{
    function clear(){keys.current.clear()}
    function down(e:KeyboardEvent){
      if(e.key==='Escape'&&(wire||dragged)){setWire(undefined);setDragged(undefined);setFirst('');setIssue('');return}
      if((e.target as HTMLElement).closest('input,select,textarea,[contenteditable]'))return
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
    let last=performance.now(),frame=0,shown=0
    function loop(now:number){
      const elapsed=now-last
      last=now
      const held=(k:string)=>Number(keys.current.has(k))
      advance(elapsed,()=>{
        tick(vehicle,ids,pose,{forward:automatic?(car?(left+right)/2:0):held('w')-held('s'),
          turn:automatic?(car?(right-left)/2:right):held('a')-held('d'),
          lift:automatic&&!car&&!left?0:lift,wall,reverse,avoid,payload,cut})
      })
      if(now-shown>80){display(readout(pose));shown=now}
      frame=requestAnimationFrame(loop)
    }
    frame=requestAnimationFrame(loop)
    return ()=>cancelAnimationFrame(frame)
  },[advance,running,paused,vehicle,pose,ids,wall,reverse,avoid,lift,payload,cut,automatic,left,right,car])
  return <div className="workshop">
    <div className="workbar">
      <button onClick={projects}>Dự án</button>
      <strong>{design.title||'Chưa đặt tên'}</strong>
      <button onClick={close}><ArrowLeft/>Bàn điện</button>
      {(['car','drone'] as const).map(v=><button key={v} aria-pressed={vehicle===v} onClick={()=>{stop();pick('');setWire(undefined);setIssue('');switchTo(v)}}>{v==='car'?'Xe 2 bánh':'Drone 4 cánh'}</button>)}
      <span>{saved}</span>
      <button disabled={running} onClick={undo}>Hoàn tác</button><button disabled={running} onClick={redo}>Làm lại</button>
    </div>
    <div className="stock">
      <strong>Lắp từng chi tiết · {ids.length}/{slots.length}</strong>
      <p>Kéo chi tiết đến khớp sáng hoặc dùng nút lắp. Chọn hai đầu để nối dây ảo.</p>
      <input type="search" aria-label="Tìm linh kiện" placeholder="Tìm tên hoặc mã" value={search} onChange={e=>query(e.target.value)}/>
      <select aria-label="Nhóm linh kiện" value={group} onChange={e=>setGroup(e.target.value)}>
        <option value="">Mọi nhóm</option><option value="parts">Chi tiết và thiết bị</option><option value="wires">Dây ảo</option>
      </select>
      <select aria-label="Mức hỗ trợ" value={support} onChange={e=>setSupport(e.target.value)}>
        <option value="">Mọi mức hỗ trợ</option>
        {Object.entries(supportLabels).map(([key,value])=><option key={key} value={key}>{value}</option>)}
      </select>
      {slots.filter(s=>(!group||(group==='wires')===(s.kind==='cable'))&&
        (!support||support===(s.kind==='cable'?'connect':'simulate'))&&matchesPart(search,s.name+' '+s.kind+' '+s.id)).map(s=>{
        const on=ids.includes(s.id),need=s.needs.find(n=>!ids.includes(n))
        return <button key={s.id} id={'slot-'+s.id} aria-pressed={on} disabled={running||!!need}
          title={need?'Cần '+name(need):on?'Tháo':'Lắp'} draggable={!on&&!running&&!need&&s.kind!=='cable'}
          onDragStart={e=>{e.dataTransfer.setData('text/plain',s.id);setTargetPoint(screenPoint.current?.(s));setDragged(s);setInside(false);setIssue('')}}
          onDragEnd={()=>{setDragged(undefined);setInside(false)}} onClick={()=>chooseSlot(s)}
          >{on?<Check/>:<Plus/>}<span>{s.name}<small className="supportLevel">{supportLabels[s.kind==='cable'?'connect':'simulate']}</small></span></button>
      })}
    </div>
    <div className="yard" onDragOver={e=>{
      if(!dragged)return
      e.preventDefault()
      setInside(!!(e.target as HTMLElement).closest('.mountTarget'))
    }} onDrop={e=>{
      if(!dragged)return
      e.preventDefault()
      if((e.target as HTMLElement).closest('.mountTarget'))mount(dragged)
      else setIssue('Vị trí này không khớp. Thả '+dragged.name+' vào vòng tròn được đánh dấu.')
      setDragged(undefined);setInside(false)
    }}>
      <VehicleScene vehicle={vehicle} pose={pose} ids={ids} reverse={reverse} running={running} wall={wall}
        screenPoint={screenPoint} target={dragged} ready={inside} select={id=>{
        if(wire){endpoint(id);return}
        pick(id);document.getElementById('slot-'+id)?.scrollIntoView({block:'nearest'})
      }}/>
      {dragged&&targetPoint&&<div className="mountTarget" role="status" aria-label={'Khớp '+dragged.name}
        data-ready={inside} style={{left:targetPoint.x,top:targetPoint.y}}><Plus/></div>}
      {!ids.length&&!dragged&&<strong>Bắt đầu bằng cách gắn {name('base')?.toLowerCase()}</strong>}
      <span>{ids.includes(picked)?name(picked)+' · ':''}Kéo để xoay · Cuộn để thu phóng</span>
    </div>
    <div className="remote">
      <strong>{running?'Điều khiển trực tiếp':needs.length?'Cần lắp '+needs.length+' mục':'Sẵn sàng chạy'}</strong>
      {issue&&<p role="status">{issue}</p>}
      {wire&&<div className="robotWire"><strong>{wire.name}</strong><p>{first?'Chọn đầu thứ hai':'Chọn đầu thứ nhất'}</p>
        {wire.needs.map(id=><button key={id} aria-pressed={first===id} onClick={()=>endpoint(id)}>{name(id)}</button>)}
        <button onClick={()=>{setWire(undefined);setFirst('');setIssue('')}}>Hủy nối</button>
      </div>}
      {!running&&<p>{needs.length?'Tiếp theo · '+needs[0].name:automatic?'Chỉ chạy mã tin cậy.':'Dùng phím W A S D hoặc nhấn giữ nút.'}</p>}
      {(car||design.kind==='drone')&&<label><input type="checkbox" checked={program} disabled={running} onChange={e=>enable(e.target.checked)}/>Lái bằng mã ESP32</label>}
      {automatic&&<p>{car?'GPIO25 → trái · GPIO26 → phải. GPIO34 báo vật cản gần hơn 28 cm.':
        'GPIO25 bật độ cao mục tiêu. GPIO26 bật lệnh xoay. Bộ ổn định ảo điều khiển lực nâng.'} {runner.error||(runner.mode==='done'?'Chương trình đã kết thúc.':'')}</p>}
      {running?<div className="workbar">
        <button onClick={()=>{keys.current.clear();if(automatic)runner.toggle();pause(!paused)}}>{paused?'Tiếp tục':'Tạm dừng'}</button>
        <button onClick={stop}><RotateCcw/>Đặt lại</button>
      </div>:<button className="launch" disabled={!!needs.length} onClick={()=>{
        if(automatic){
          if(!design.parts.some(part=>part.type===board)){setIssue('Thêm ESP32 trong Bàn điện để chạy mã.');return}
          if(!design.program.source.trim()){setIssue('Viết chương trình ESP32 trước khi chạy thử.');return}
          runner.run(car?{...design,inputGpio:34}:design)
        }
        setIssue('')
        run(true)
      }}>Chạy thử</button>}
      <div className="meters">
        {['X (m)','Z (m)','Cao (m)','Vận tốc (m/s)','Góc (rad)'].map((label,i)=><div key={label}>{label}<b data-testid={'meter'+i}>{values[i]}</b></div>)}
      </div>
      {automatic?<p>{car?'Trái '+left+' · Phải '+right+' · Gần '+near:'Giữ cao '+left+' · Xoay '+right}</p>:<><strong>Nhấn giữ · W A S D</strong>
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
      {(design.kind==='car'||design.kind==='drone')&&<details className="robotCode"><summary>Code ESP32</summary>
        <p>Thêm ESP32 trong Bàn điện. Viết mã rồi chọn Lái bằng mã ESP32.</p>{!running&&editor}
        {runner.log.some(line=>line.kind==='output')&&<pre>{runner.log.filter(line=>line.kind==='output').map(line=>line.text).join('\n')}</pre>}
      </details>}
      <p>Mô phỏng đơn giản với dây ảo theo cổng cố định. Chưa đối chiếu phần cứng thật.</p>
    </div>
  </div>
}
