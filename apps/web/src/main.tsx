import { useEffect, useMemo, useRef, useState, lazy, Suspense } from 'react'
import {createRoot} from 'react-dom/client'
import {BrowserRouter, Routes, Route, Navigate, useParams, useNavigate} from 'react-router-dom'
import Dexie from 'dexie'
import { CircuitBoard, Undo2, Redo2, Play, Square, Pause, StepForward, RotateCw, Trash2, CheckCheck, Terminal, Code2, Power, Upload, Download, Plus, Lightbulb, Cable, Save, FilePlus2, BookOpen, X, Activity, ArrowRight, Cpu, Search, ChevronDown } from 'lucide-react'
import { board,plate,spec,upgrade,validate,type Lab,type Part } from '../../../packages/model/lab'
import type {Project} from '../../../packages/model/project'
import { circuit } from '../../../packages/circuit/digital'
import sample from '../../../examples/blink/project.json'
import python from '../../../examples/blink/main.py?raw'
import inputProgram from '../../../examples/gpio-input/main.py?raw'
import carProgram from '../../../examples/car-stop/main.py?raw'
import { useRunner } from './useRunner'
import { Editor } from './Editor'
import { PartIcon } from './PartIcon'
import {PanelLeft,PanelRight,PanelBottom,ArrowDownToLine} from 'lucide-react'
import {Theory} from './Theory'
import {monitorCsv} from '../../../packages/runtime/session'
import {useLayout} from './useLayout'
import {switchLanguage,type Language} from '../../../packages/model/language'
import blinkC from '../../../examples/blink/main.c?raw'
import inputC from '../../../examples/gpio-input/main.c?raw'
import {LibraryCard} from './LibraryCard'
import {Ohms} from './Ohms'
import {place,placementIssue,removePart} from '../../../packages/assembly-engine/place'
import type {Point} from '../../../packages/scene-3d/layout'
import './style.css'
import {empty} from '../../../packages/robotics/workshop'
import {blankBench} from '../../../packages/model/bench'
import {inventory} from '../../../packages/model/inventory'
const SignalBench=lazy(()=>import('./SignalBench'))
const Workshop=lazy(()=>import('./Workshop'))

const Scene=lazy(()=>import('./Scene'))
const demo=()=>upgrade(sample as Project,python)
const db=new Dexie('IoTLab3D')
db.version(1).stores({projects:'id'})
type Saved = {id:string,design:Lab,updated?:number}
const table=db.table<Saved>('projects')
const names:Record<string,string>={[board]:'ESP32',[plate]:'Breadboard','led-red':'LED đỏ',resistor:'Điện trở'}
const colors=['#ed8731','#21242e','#d83845','#00947a','#3f7acb','#9456ca']
const normalize=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase()
const uid=()=> 'p'+crypto.randomUUID().slice(0,8)

function LabPage({initial,loadError,id}:{initial:Lab,loadError:string,id:string}) {
  const navigate=useNavigate()
  const [others,showOthers]=useState<{id:string,title:string}[]>([])
  const [p,set]=useState(initial)
  const [selected,choose]=useState<{kind:'part'|'wire',id:string}>()
  const [start,from]=useState('')
  const [color,paint]=useState(colors[0])
  const [notice,tell]=useState('')
  const [saved,save]=useState(loadError||'Đã mở')
  const [search,query]=useState('')
  const [guide,showGuide]=useState(false)
  const {layout,toggle,resize}=useLayout()
  const [learn,study]=useState('')
  const pane=useRef<HTMLDivElement>(null)
  const projector=useRef<((x:number,y:number,height:number)=>Point|null)>(null)
  const [ohm,setOhm]=useState<{item?:Part,at?:Point}|null>(null)
  const [codeOnly,expand]=useState(false)
  const [filter,filterBy]=useState('all')
  const [follow,autoScroll]=useState(true)
  const [menu,open]=useState(false)
  const [world,workshop]=useState(false)
  const [signals,benchMode]=useState(false)
  const [past,back]=useState<Lab[]>([])
  const [future,forward]=useState<Lab[]>([])
  const [mobile,panel]=useState('Bàn 3D')
  const file=useRef<HTMLInputElement>(null)
  const serial=useRef<HTMLPreElement>(null)
  const runner=useRunner()
  const isC=p.program.language==='c'
  const entries=runner.log.filter(line=>filter==='all'||line.kind===filter)
  const visible=entries.map(line=>line.kind==='gpio'?line.us/1000+' ms  '+line.text:line.text)
  if(runner.error)visible.push(runner.error)
  function reveal(){
    if(!layout.right)toggle('right')
    expand(false)
    showGuide(false)
    if(pane.current)pane.current.scrollTop=0
  }
  function theory(type:string,target?:Part){
    reveal()
    study(type)
    from('')
    choose(target?{kind:'part',id:target.id}:undefined)
    panel('Kết nối')
  }
  function select(id:string,keepScene=false) {
    const a=p.parts.find(x=>x.id===id)
    if(a)theory(a.type,a)
    if(keepScene)panel('Bàn 3D')
  }
  function deselect(){
    choose(undefined)
    study('')
    from('')
  }
  function selectWire(id:string){
    from('')
    study('')
    tell('')
    showGuide(false)
    choose({kind:'wire',id})
  }
  function connections(){
    reveal();study('');panel('Kết nối')
  }
  const busy=runner.mode==='running'||runner.mode==='paused'
  const sim=useMemo(()=>circuit(p),[p])
  const state=runner.frame?.state||sim.snapshot()
  const esp=p.parts.find(a=>a.type===board)
  const item=selected?.kind==='part'?p.parts.find(a=>a.id===selected.id):undefined
  const wire=selected?.kind==='wire'?p.wires.find(w=>w.id===selected.id):undefined
  const endpoints=p.parts.flatMap(a=>spec(a).pins.map(pin=>({id:a.id+'.'+pin.id,label:pin.label})))
  const label=(id:string)=>endpoints.find(e=>e.id===id)?.label||id.split('.')[1]
  const links=[...p.wires.map(({from,to})=>[from,to]),...p.insertions]
  useEffect(()=>{
    if(loadError) return
    let active=true
    save('Đang lưu…')
    table.put({id,design:p,updated:Date.now()}).then(()=>{if(active)save('Đã lưu')},()=>{if(active)save('Lỗi lưu · Hãy xuất tệp')})
    return ()=>{active=false}
  },[p,loadError,id])
  useEffect(()=>{
    if(menu) table.toArray().then(rows=>showOthers(rows.filter(row=>row.id!==id)
      .sort((a,b)=>(b.updated||0)-(a.updated||0))
      .map(row=>({id:row.id,title:row.design.title})))).catch(()=>tell('Không đọc được danh sách đã lưu.'))
  },[menu,id])
  async function create(design:Lab) {
    try {
      const key=uid()
      await table.add({id:key,design:validate(design),updated:Date.now()})
      navigate('/lab/'+key)
    } catch(e){open(false);tell('Không tạo được bản lưu. '+String(e))}
  }
  useEffect(()=>{
    if(serial.current&&follow) serial.current.scrollTop=serial.current.scrollHeight
  },[runner.log,runner.error,filter,follow,layout.bottom,mobile])
  function replace(next:Lab) {
    runner.stop()
    runner.clear()
    tell(busy?'Đã dừng do thay đổi. Bấm Chạy để dùng bản mới.':'')
    from('')
    set(next)
    if(selected){
      const list=selected.kind==='part'?next.parts:next.wires
      if(!list.some(a=>a.id===selected.id))deselect()
    }
    open(false)
  }
  function commit(next:Lab) {
    try {
      validate(next)
      back([...past.slice(-59),p])
      forward([])
      replace(next)
      return true
    } catch(e) { tell(String(e));return false }
  }
  function edit(fn:(next:Lab)=>void) {
    const next=structuredClone(p)
    fn(next)
    commit(next)
  }
  function undo() {
    if(!past.length)return
    forward([p,...future]);back(past.slice(0,-1));replace(past.at(-1)!)
  }
  function redo() {
    if(!future.length)return
    back([...past,p]);forward(future.slice(1));replace(future[0])
  }
  function update(id:string,fields:Partial<Part>) {
    edit(q=>Object.assign(q.parts.find(a=>a.id===id)!,fields))
  }
  function add(type:string,at?:Point,ohms?:number) {
    if(type==='resistor'&&ohms===undefined){setOhm({at});return}
    if(type===board&&esp&&!at){select(esp.id);return}
    const part:Part=type===board&&esp?esp:{
      id:uid(),type,version:1,turn:0,positionMm:[0,0,0],
      ...(type===board?{power:'virtual-usb'}:{}),...(type==='resistor'?{ohms}:{})
    }
    const n=p.parts.filter(a=>a.type===type).length
    const fallback:Point=type===plate?[20+40*n,0,0]:type===board?[-45,0,0]:[-12,0,(type==='resistor'?1:-1)*(7+7*n)]
    const next=place(p,part,at??fallback,!!at)
    const issue=at&&placementIssue(next,part.id)
    if(issue){tell(issue);return}
    if(commit(next)){
      theory(type,part)
      panel('Bàn 3D')
    }
  }
  function drop(type:string,x:number,y:number){
    const at=projector.current?.(x,y,type===board?2:5)
    if(at)add(type,at)
    else tell('Hãy thả linh kiện trong vùng bàn 3D.')
  }
  function remove() {
    if(wire)edit(q=>q.wires=q.wires.filter(w=>w.id!==wire.id))
    else if(item)commit(removePart(p,item))
  }
  function connect(id:string,first=start) {
    reveal()
    study('')
    tell('')
    const a=p.parts.find(x=>id.startsWith(x.id+'.'))!
    choose(undefined)
    if(first===id){from('');return}
    const used=[first,id].find(end=>links.some(pair=>pair.includes(end)))
    if(used){
      tell(used+' đã dùng. Rút kết nối trong danh sách trước khi cắm lại.')
      return
    }
    if(!first){from(id);return}
    const b=p.parts.find(x=>first.startsWith(x.id+'.'))!
    edit(q=>{
      const pair=[a,b]
      if(pair.some(x=>x.type===plate)&&pair.some(x=>['led-red','resistor'].includes(x.type)))
        q.insertions.push(a.type===plate?[first,id]:[id,first])
      else q.wires.push({id:uid(),from:first,to:id,color})
    })
  }
  function blank(car=false) {
    const q=demo()
    q.title='Dự án mới'
    q.parts=[q.parts[0]]
    q.insertions=[];q.wires=[];q.program.source=''
    if(car){
      q.title='Xe tự phanh'
      q.program.source=carProgram
      q.inputGpio=34
    }
    void create(q)
  }
  async function load(input:File) {
    try {
      if(input.size>512*1024)throw Error('Tệp vượt 512 KiB.')
      const q=validate(JSON.parse(await input.text()))
      await create(q)
    }catch(e){open(false);tell('Không mở được tệp. '+String(e))}
  }
  function exportMonitor(){
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob(['\ufeff',monitorCsv(entries)],{type:'text/csv;charset=utf-8'}))
    link.download='monitor-'+filter+'.csv'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1000)
  }
  function exportText(name:string,content:string){
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}))
    link.download=name
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1000)
    open(false)
  }
  function download() {
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:'application/json'}))
    link.download='iotlab.json'; link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1000)
    open(false)
  }
  useEffect(()=>{
    function key(e:KeyboardEvent) {
      if(ohm||world)return
      if(signals){if(e.key==='Escape')benchMode(false);return}
      if(e.key==='Escape'){deselect();tell('');open(false)}
      if((e.target as HTMLElement).closest('input,select,textarea,[contenteditable]'))return
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){
        e.preventDefault()
        if(e.shiftKey)redo();else undo()
      }
      if(e.key==='Delete'&&!e.repeat&&!e.defaultPrevented&&(wire||item)){
        e.preventDefault()
        remove()
      }
      if(e.key.toLowerCase()==='r' && !e.ctrlKey&&!e.metaKey && item && [plate,board].includes(item.type))update(item.id,{turn:(item.turn+1)%4})
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  })
  const controls=<>
    {busy?<><button className="run" onClick={runner.toggle}>{runner.mode==='running'?<><Pause/>Tạm dừng</>:<><Play/>Tiếp tục</>}</button>
      {runner.mode==='paused'&&<button title="Bước một sự kiện" onClick={runner.step}><StepForward/></button>}
      <button title="Dừng" onClick={runner.stop}><Square/>Dừng</button></>:
      <button className="run" onClick={()=>{tell('');runner.run(p)}}><Play fill="currentColor"/>Chạy mô phỏng</button>}
  </>
  const message=runner.error||notice||state.notes.join(' ')
  if(signals)return <Suspense fallback={<p>Đang mở bàn thử…</p>}><SignalBench design={p.bench??blankBench()}
    save={bench=>commit({...p,bench})} close={()=>benchMode(false)} saved={saved}/></Suspense>
  if(world)return <Suspense fallback={<p>Đang mở xưởng…</p>}><Workshop design={p} assembly={p.assembly??empty()} saved={saved}
    save={assembly=>commit({...p,assembly})} close={()=>workshop(false)} undo={undo} redo={redo}/></Suspense>
  return <>
    {ohm&&<Ohms initial={ohm.item?.ohms??330} close={()=>setOhm(null)} apply={value=>{
      if(ohm.item)update(ohm.item.id,{ohms:value})
      else add('resistor',ohm.at,value)
      setOhm(null)
    }}/>}
    <header>
      <div className="brand"><i><CircuitBoard size={25}/></i>IoTLab 3D</div>
      <div className="project">
        <button onClick={()=>open(!menu)}><strong>{p.title||'Chưa đặt tên'}</strong><ChevronDown/></button>
        {menu&&<div className="menu">
          <input aria-label="Tên dự án" maxLength={80} value={p.title} onChange={e=>set({...p,title:e.target.value})}/>
          <button onClick={()=>blank()}><FilePlus2/>Dự án mới với ESP32</button>
          <button onClick={()=>blank(true)}><Code2/>Mã xe tự phanh · Tự lắp</button>
          <button onClick={()=>void create(demo())}><BookOpen/>Tạo bản mẫu LED</button>
          <button onClick={()=>{
            const q=demo()
            q.title='LED theo tín hiệu ảo'
            q.inputGpio=34
            q.program.source=inputProgram
            void create(q)
          }}><Activity/>LED theo tín hiệu ảo</button>
          <button onClick={()=>void create({...p,title:(p.title+' (bản sao)').slice(0,80)})}><Plus/>Nhân bản dự án</button>
          <button onClick={download}><Download/>Xuất dự án</button>
          <button onClick={()=>exportText('bom.csv','\ufeff'+inventory(p))}><Download/>Xuất linh kiện BOM</button>
          <button onClick={()=>exportText(isC?'main.c':'main.py',p.program.source)}><Download/>Xuất mã nguồn {isC?'C':'MicroPython'}</button>
          <button onClick={()=>file.current?.click()}><Upload/>Nhập dự án v2</button>
          <small>Chỉ chạy mã tin cậy. Tệp nhập tạo bản mới.</small>
          {!!others.length&&<h3>Dự án trên máy</h3>}
          {others.map(row=><button key={row.id} onClick={()=>navigate('/lab/'+row.id)}>{row.title||'Chưa đặt tên'} · {row.id.slice(-4)}</button>)}
        </div>}
        <input type="file" hidden ref={file} accept=".json" onChange={e=>{const f=e.target.files?.[0];if(f)void load(f);e.target.value=''}}/>
      </div>
      <span className="saved"><Save/>{saved}</span>
      <div className="spacer"/>
      <div className="layout">
        {([['left','linh kiện',PanelLeft],['right','kết nối và code',PanelRight],['bottom','Monitor',PanelBottom]] as const).map(([side,label,Icon])=>
          <button key={side} title={(layout[side]?'Thu gọn ':'Mở ')+label} aria-expanded={layout[side]} onClick={()=>toggle(side)}><Icon/></button>)}
      </div>
      <button title="Hoàn tác" disabled={!past.length} onClick={undo}><Undo2/></button>
      <button title="Làm lại" disabled={!future.length} onClick={redo}><Redo2/></button>
      <button className="check" onClick={()=>tell(state.notes.join(' ')||'Không phát hiện lỗi trong phạm vi kiểm tra GPIO và LED.')}><CheckCheck/>Kiểm tra</button>
      {controls}
    </header>
    <nav>{['Linh kiện','Bàn 3D','Kết nối','Code'].map(t=><button className={mobile===t?'active':''} key={t} onClick={()=>panel(t)}>{t}</button>)}</nav>
    <main data-mobile={mobile} data-code={codeOnly} data-left={layout.left} data-right={layout.right} data-bottom={layout.bottom}
      style={layout.height?{'--tray':layout.height+'px'} as React.CSSProperties:{}}>
      <aside className="left">
        <h2>Linh kiện<button title="Đóng thanh linh kiện" onClick={()=>toggle('left')}><PanelLeft/></button></h2>
        <button className="active" style={{width:'100%',marginBottom:10}} onClick={()=>{runner.stop();deselect();open(false);workshop(true)}}>Xưởng xe và drone</button>
        <button style={{width:'100%',marginBottom:8}} onClick={()=>{runner.stop();deselect();open(false);benchMode(true)}}>Bàn thử tín hiệu</button>
        <label className="search"><Search/><input value={search} onChange={e=>query(e.target.value)} placeholder="Tìm linh kiện…"/></label>
        <div className="cards">{Object.entries(names).filter(([,v])=>normalize(v).includes(normalize(search))).map(([type,title])=>
          <LibraryCard key={type} type={type} title={title} existingBoard={type===board&&!!esp}
            info={()=>{theory(type);if(type==='resistor')setOhm({})}} add={()=>add(type)}
            drag={()=>panel('Bàn 3D')} drop={(x,y)=>drop(type,x,y)}/>)}</div>
        <small className="dragHelp">Kéo vào bàn hoặc bấm + để thêm.</small>
        <h3>Trên bàn <small>{p.parts.length}</small></h3>
        {p.parts.map(a=><button key={a.id} className={'row '+(item?.id===a.id?'active':'')} onClick={()=>theory(a.type,a)}>
          <PartIcon type={a.type} ohms={a.ohms}/>{names[a.type]} {a.ohms?a.ohms+' Ω':''}<small>{a.id}</small></button>)}
      </aside>
      <section className="work">
        {!layout.left&&<button className="reopen west" title="Mở lại linh kiện" onClick={()=>toggle('left')}><PanelLeft/></button>}
        {!layout.right&&<button className="reopen east" title="Mở lại kết nối và code" onClick={()=>toggle('right')}><PanelRight/></button>}
        {!layout.bottom&&<button className="reopen south" title="Mở lại Monitor" onClick={()=>toggle('bottom')}><Terminal/>Monitor</button>}
        <Suspense fallback={<div>Đang tải bàn 3D…</div>}><Scene design={p} wireId={wire?.id} selectWire={selectWire} deselect={deselect} choose={select} start={start} lights={state.lights} pin={connect}
          projector={projector} move={(next,id)=>{
            const issue=placementIssue(next,id)
            if(issue)tell(issue)
            else if(commit(next))select(id,true)
          }}/></Suspense>
        {wire&&<div className="wireSelection">
          <Cable/><span>{wire.from} → {wire.to}</span>
          <button className="danger" title="Xóa dây (Delete)" onClick={remove}><Trash2/>Xóa</button>
        </div>}
        <div className="readout"><Activity/>{({idle:'Sẵn sàng',running:'Đang chạy',paused:'Tạm dừng',done:'Hoàn tất',error:'Lỗi'})[runner.mode]}<span>{(runner.frame?.us||0)/1000} ms</span>
          {state.lights.map(l=><b key={l.id}><i className={l.ma?'on':''}/>{l.id} {l.ma?'sáng':'tắt'} · {l.ma.toFixed(2)} mA</b>)}</div>
      </section>
      <aside className="right">
        <div className="tabs">
          <button className={!guide&&!learn?'chosen':''} onClick={connections}><Cable/>Kết nối</button>
          <button className={learn?'chosen':''} disabled={!item&&!learn} onClick={()=>theory(item?.type||learn,item)}>Thông tin</button>
          <button className={guide?'chosen':''} onClick={()=>{study('');showGuide(true);if(pane.current)pane.current.scrollTop=0}}><BookOpen/>Hướng dẫn</button>
          <button title="Đóng thanh kết nối" onClick={()=>toggle('right')}><PanelRight/></button>
        </div>
        <div className="inspector" ref={pane}>
        {learn?<>{item&&item.type===learn&&(
        <div className="properties">
          <small>{item.id}</small>
          {[board,plate].includes(item.type)&&<button onClick={()=>update(item.id,{turn:(item.turn+1)%4})}><RotateCw/>Xoay 90°</button>}
          {item.type==='resistor'&&<button className="active" onClick={()=>setOhm({item})}>Đổi Ω</button>}
          {item.type==='led-red'&&<button onClick={()=>edit(q=>{
            const swap=(s:string)=>s===item.id+'.A'?item.id+'.K':s===item.id+'.K'?item.id+'.A':s
            for(const pair of q.insertions) pair[0]=swap(pair[0])
            for(const wire of q.wires){wire.from=swap(wire.from);wire.to=swap(wire.to)}
          })}><RotateCw/>Đảo cực LED</button>}
          <button className="danger" title="Xóa linh kiện" onClick={remove}><Trash2/>Xóa</button>

        </div>
        )}
          <Theory type={learn} ohms={item?.ohms} close={connections}/>
        </>:guide?<article>
          <h2>Đèn LED nhấp nháy</h2><p>Để tự lắp, tạo dự án mới trong menu tên dự án. Thêm breadboard, điện trở 330 Ω và LED đỏ.</p>
          <ol><li>Chọn IO25 (J2-9) rồi A3 trên bảng.</li><li>Cắm chân 1 và 2 của điện trở vào B3 và B7.</li><li>Cắm A của LED vào D7, K vào D8.</li><li>Nối GND (J2-14) với A8.</li></ol>
          <button className="check" onClick={()=>edit(q=>q.program.source=isC?blinkC:python)}>Dùng code mẫu LED</button>
          {isC&&<p>C dùng <code>int main(void)</code> và thư viện mô phỏng <code>iotlab.h</code>. Dùng gpio_set_direction, gpio_set_level, gpio_get_level và delay_ms. In bằng printf. Chưa hỗ trợ Arduino C++ hoặc ESP-IDF đầy đủ.</p>}
          <p>Chạy mô phỏng. Đổi cả hai lần chờ từ 500 thành 100 ms rồi chạy lại. Thử rút GND và xem Serial.</p>
          <small>Chỉ mô phỏng nhánh GPIO → điện trở → LED → GND với 3,3 V và LED 2 V lý tưởng. Chỉ chạy mã tin cậy.</small>
        </article>:<>
          {esp?<><button className={'power '+(esp.power==='virtual-usb'?'active':'')} onClick={()=>update(esp.id,{power:esp.power==='off'?'virtual-usb':'off'})}>
            <Power/>Nguồn USB ảo <strong>{esp.power==='off'?'Tắt':'Bật'}</strong></button>
          <details className="probe" open={p.inputGpio!==undefined}>
            <summary>Tín hiệu đầu vào ảo</summary>
            <select aria-label="Chân nhận tín hiệu ảo" value={p.inputGpio??''} onChange={e=>edit(q=>{
              if(e.target.value==='')delete q.inputGpio
              else q.inputGpio=Number(e.target.value)
            })}>
              <option value="">Ngắt nguồn tín hiệu</option>
              {spec(esp).pins.filter(pin=>pin.role==='io'||pin.role==='input-only').map(pin=>
                <option key={pin.id} value={pin.gpio!}>GPIO{pin.gpio} · {pin.id}</option>)}
            </select>
            {p.inputGpio!==undefined&&<>
              <button disabled={!busy} onClick={()=>runner.signal(1-runner.level)} aria-pressed={!!runner.level}>
                <Activity/>Mức {runner.level} → Đặt mức {1-runner.level}
              </button>
              <small>Chạy rồi đổi mức. Đọc lại bằng {isC?'gpio_get_level()':'Pin.value()'} ở vòng tiếp theo.</small>
            </>}
          </details></>:<button className="check" onClick={()=>add(board)}><Plus/>Thêm ESP32</button>}
          <h3>Nối chân</h3>
          <select aria-label="Chọn chân" value="" onChange={e=>connect(e.target.value)}>
            <option disabled value="">{start?'Chọn chân thứ hai':'Chọn chân đầu tiên'}</option>
            {p.parts.map(a=><optgroup key={a.id} label={names[a.type]+' · '+a.id}>{endpoints.filter(e=>e.id.startsWith(a.id+'.')).map(e=>
              <option key={e.id} value={e.id}>{e.id} {e.label}</option>)}</optgroup>)}
          </select>
          {start&&<button className="active" onClick={()=>from('')}>{start} · Hủy <X/></button>}
          <div className="palette">{colors.map(c=><button key={c} aria-label={'Màu '+c} className={color===c?'picked':''} style={{backgroundColor:c}} onClick={()=>paint(c)}/>)}</div>
          <h3>Dây nối <small>{p.wires.length}</small></h3>
          {p.wires.map((w,i)=><div className={'link'+(wire?.id===w.id?' active':'')} key={w.id}>
            <input type="color" title="Đổi màu dây" value={w.color} onChange={e=>edit(q=>q.wires[i].color=e.target.value)}/>
            <span title={w.from+' → '+w.to}>{label(w.from)} <ArrowRight/> {label(w.to)}</span>
            <button title={'Rút '+w.from+' → '+w.to} onClick={()=>edit(q=>q.wires.splice(i,1))}><X/></button>
          </div>)}
          <h3>Chân cắm <small>{p.insertions.length}</small></h3>
          {p.insertions.map(([a,b],i)=><div className="link" key={a}><span>{a} <ArrowRight/> {b}</span>
            <button title={'Rút '+a} onClick={()=>edit(q=>q.insertions.splice(i,1))}><X/></button></div>)}
          <div className="tip"><Lightbulb/>Các lỗ A–E cùng số hàng thông nhau. Rãnh giữa tách chúng khỏi F–J.</div>
        </>}
        </div>
      </aside>
        <div className="code"><h4><Code2/>{p.program.entry}<small><Cpu/>
          <select aria-label="Ngôn ngữ" value={p.program.language} onChange={e=>{
            const next=e.target.value as Language
            const input=p.inputGpio===34
            edit(q=>switchLanguage(q,next,next==='c'?(input?inputC:blinkC):(input?inputProgram:python)))
          }}>
            <option value="micropython">MicroPython</option><option value="c">C · WASM</option>
          </select></small><button className="expandCode" title={codeOnly?'Hiện thông tin':'Mở rộng code'} onClick={()=>expand(!codeOnly)}><PanelBottom/></button></h4>
          <Editor key={p.program.entry} isC={isC} source={p.program.source} change={text=>{if(text.length<=32768) edit(q=>q.program.source=text);else tell('Mã nguồn vượt 32.768 ký tự.')}}/></div>
      <section className="bottom">
        <div role="separator" aria-label="Chiều cao Monitor" aria-orientation="horizontal" tabIndex={0} className="resize"
          onPointerDown={e=>e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))resize(window.innerHeight-e.clientY)}}
          onKeyDown={e=>{if(['ArrowUp','ArrowDown'].includes(e.key))resize(e.currentTarget.parentElement!.clientHeight+(e.key==='ArrowUp'?25:-25))}}/>
        <div className="serial"><h4><Terminal/>Monitor
          <select aria-label="Lọc Monitor" value={filter} onChange={e=>filterBy(e.target.value)}>
            <option value="all">Tất cả</option><option value="output">Output</option><option value="gpio">GPIO</option>
          </select>
          <button title="Tự cuộn Monitor" aria-pressed={follow} className={follow?'active':''} onClick={()=>autoScroll(!follow)}><ArrowDownToLine/></button>
          <button title="Tải Monitor CSV" disabled={!entries.length} onClick={exportMonitor}><Download/></button>
          <button title="Xóa log" onClick={runner.clear}><Trash2/></button></h4>
          <pre ref={serial} aria-label="Monitor">{visible.join('\n')||(filter==='gpio'?'Chờ tín hiệu GPIO…':'Chờ dữ liệu từ '+(isC?'printf()':'print()')+'…')}</pre></div>
      </section>
      {message&&<div className="notice" role="status">{message}{notice&&!runner.error&&<button title="Đóng" onClick={()=>tell('')}><X/></button>}</div>}
    </main>
  </>
}

function ProjectRoute() {
  const {id='local'}=useParams()
  const [record,ready]=useState<{id:string,p:Lab,error:string}>()
  useEffect(()=>{
    let active=true
    table.get(id).then(row=>{
      if(!row&&id!=='local') throw Error('Thiếu bản lưu')
      if(active)ready({id,p:row?validate(row.design):demo(),error:''})
    }).catch(()=>{
      if(active)ready({id,p:demo(),error:'Không đọc được bản lưu · Đang xem mẫu, chưa lưu'})
    })
    return ()=>{active=false}
  },[id])
  if(!record||id!==record.id)return <p>Đang mở dự án…</p>
  return <LabPage key={id} initial={record.p} loadError={record.error} id={id}/>
}
createRoot(document.getElementById('root')!).render(<BrowserRouter><Routes>
  <Route path="/lab/:id" element={<ProjectRoute/>}/>
  <Route path="*" element={<Navigate to="/lab/local" replace/>}/>
</Routes></BrowserRouter>)
