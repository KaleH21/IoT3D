import {training,moduleFor} from '../../../packages/catalog/training'
import {hardware,hardwareFor,fullPlate} from '../../../packages/catalog/hardware'
import {Environment,Lesson} from './Academy'
import {defaults,pack,type Conditions} from '../../../packages/learning-engine/devices'
import {makeLesson} from './lessons'
import {checkWires} from './wirePath'
import { useEffect, useMemo, useRef, useState, lazy, Suspense } from 'react'
import {createRoot} from 'react-dom/client'
import {BrowserRouter, Routes, Route, Navigate, Link, useParams, useNavigate} from 'react-router-dom'
import Dexie from 'dexie'
import { CircuitBoard, Undo2, Redo2, Play, Square, Pause, StepForward, RotateCw, Trash2, CheckCheck, Terminal, Code2, Power, Upload, Download, Plus, Lightbulb, Cable, Save, FilePlus2, BookOpen, X, Activity, ArrowRight, Cpu, Search, ChevronDown } from 'lucide-react'
import { blankProject,board,plate,isPlate,isLeaded,spec,validate,isButton,tactileButton,virtualButton,type Lab,type Part } from '../../../packages/model/lab'
import {blinkProject,dualAdcProject,dht11Project} from '../../../packages/learning-engine/projects'
import dualAdcSource from '../../../examples/dual-adc/main.py?raw'
import {gateProject,timerProject,shiftProject,busProject} from '../../../packages/circuit/icSamples'
import {dividerProject,shifterProject,dividerModuleProject,fuseProject,chargeProject,sensorProject,rectifierProject,transistorProject,isolationProject,batteryProject,buckProject,measurable,stateLabels} from '../../../packages/circuit/meter'
import { circuit } from '../../../packages/circuit/digital'
import python from '../../../examples/blink/main.py?raw'
import pairPython from '../../../examples/two-led/main.py?raw'
import pairC from '../../../examples/two-led/main.c?raw'
import pairArduino from '../../../examples/two-led/main.ino?raw'
import inputProgram from '../../../examples/gpio-input/main.py?raw'
import carProgram from '../../../examples/car-stop/main.py?raw'
import { useRunner } from './useRunner'
import {isolated} from './runtimeSession'
import { Editor } from './Editor'
import { PartIcon } from './PartIcon'
import {PanelLeft,PanelRight,PanelBottom,ArrowDownToLine,ChevronLeft,ChevronRight,CarFront,Sprout,AudioLines} from 'lucide-react'
import {Theory} from './Theory'
import {diagnosticLine,monitorCsv} from '../../../packages/runtime/session'
import {SerialInput,Waveform} from './Monitor'
import {useLayout} from './useLayout'
import {switchLanguage,type Language} from '../../../packages/model/language'
import blinkC from '../../../examples/blink/main.c?raw'
import inputC from '../../../examples/gpio-input/main.c?raw'
import blinkArduino from '../../../examples/blink/main.ino?raw'
import inputArduino from '../../../examples/gpio-input/main.ino?raw'
import {LibraryCard} from './LibraryCard'
import {Ohms} from './Ohms'
import {place,placementIssue,removePart} from '../../../packages/assembly-engine/place'
import {anchors,type Point} from '../../../packages/scene-3d/layout'
import './style.css'
import {empty} from '../../../packages/robotics/workshop'
import {blankBench,sensors,loads,type Sensor,type Load} from '../../../packages/model/bench'
import {inventory} from '../../../packages/model/inventory'
import {Projects} from './Projects'
import {matchesPart,libraryStock as stock,supportLabels,type Support} from './catalog'
const Greenhouse=lazy(()=>import('./Greenhouse'))
const MeterPanel=lazy(()=>import('./MeterPanel'))
const SignalBench=lazy(()=>import('./SignalBench'))
const Workshop=lazy(()=>import('./Workshop'))

const Scene=lazy(()=>import('./Scene'))
const db=new Dexie('IoTLab3D')
db.version(1).stores({projects:'id'})
type Saved = {id:string,design:Lab,updated?:number,thumbnail?:string}
const table=db.table<Saved>('projects')
const names:Record<string,string>={...Object.fromEntries([...training,...hardware].map(m=>[m.type,m.title])),[board]:'ESP32',[plate]:'Breadboard','led-red':'LED đỏ',resistor:'Điện trở',[tactileButton]:'Omron B3F-1000',[virtualButton]:'Nút nhấn ảo'}
const colors=['#ed8731','#21242e','#d83845','#00947a','#3f7acb','#9456ca']
const cardLevels:Record<Support,string>={simulate:'Mô phỏng',connect:'Đấu nối',view:'Chỉ xem'}
const uid=()=> 'p'+crypto.randomUUID().slice(0,8)
const template=(source:string)=>source.replaceAll('\r\n','\n')
const languages = {
  micropython: {name:'MicroPython',blink:template(python),input:template(inputProgram),read:'Pin.value()',print:'print()'},
  arduino: {name:'Arduino',blink:template(blinkArduino),input:template(inputArduino),read:'digitalRead()',print:'Serial.println()'},
  c: {name:'C',blink:template(blinkC),input:template(inputC),read:'gpio_get_level()',print:'printf()'}
}
const demo=()=>blinkProject(languages.micropython.blink)
const projectSamples = [
  {id:'blink',title:'Đèn LED nhấp nháy',kind:'circuit',description:'Mạch LED GPIO25 đã lắp và mã MicroPython.',design:demo},
  {id:'dc',title:'Mạch phân áp DC',kind:'circuit',description:'Đo điện áp giữa hai điện trở. Thử tải RC, RL và diode lý tưởng.',design:()=>dividerProject()},
  {id:'parallel',title:'Hai nhánh song song',kind:'circuit',description:'Đổi điện trở từng nhánh và so tổng dòng với dòng nguồn.',design:()=>dividerProject(true)},
  {id:'shifter',title:'Chuyển mức 3,3 V và 5 V',kind:'circuit',description:'Nhấn từng nút để kéo một phía xuống thấp và xem phía kia đổi theo.',design:shifterProject},
  {id:'dfr',title:'Chia áp 1/5 với DFR0051',kind:'circuit',description:'Đổi điện áp vào từ 0 đến 24 V và đo ngõ Signal.',design:dividerModuleProject},
  {id:'fuse',title:'Công tắc và cầu chì',kind:'circuit',description:'Gạt công tắc, đưa nam châm lại gần, giảm r1 để làm đứt cầu chì.',design:fuseProject},
  {id:'charge',title:'Nạp và xả tụ hóa',kind:'circuit',description:'Xem tụ 330 µF nạp qua 1 kΩ, giữ s1 để xả.',design:chargeProject},
  {id:'sensors',title:'Nhiệt độ, ánh sáng và biến trở',kind:'circuit',description:'Đổi nhiệt độ, độ rọi và vị trí xoay rồi đo từng cầu chia áp.',design:sensorProject},
  {id:'bridge',title:'Cầu diode và ổn áp Zener',kind:'circuit',description:'Đổi chỗ hai cực nguồn và xem tải giữ nguyên chiều.',design:rectifierProject},
  {id:'transistor',title:'Transistor đóng cắt tải',kind:'circuit',description:'Giữ s1 để dòng nhỏ ở base điều khiển dòng lớn qua r1.',design:transistorProject},
  {id:'isolation',title:'Cách ly quang hai nguồn',kind:'circuit',description:'LED và ngõ ra dùng hai nguồn riêng, không nối GND.',design:isolationProject},
  {id:'battery',title:'Nguồn 3,3 V từ pin LiPo',kind:'circuit',description:'Pin qua mạch tăng áp rồi ổn áp. Đổi mức pin và tải.',design:batteryProject},
  {id:'buck',title:'Hạ áp LM2596S',kind:'circuit',description:'Đổi điện áp vào và điện áp ra, so dòng hai phía.',design:buckProject},
  {id:'gates',title:'Bảng chân trị 74HC00',kind:'circuit',description:'Gạt hai công tắc và so đèn với bảng chân trị NAND.',design:gateProject},
  {id:'timer',title:'Nhấp nháy với NE555',kind:'circuit',description:'Xem chu kỳ trên máy hiện sóng rồi đổi điện trở.',design:timerProject},
  {id:'shift',title:'Đèn chạy với 74HC595',kind:'circuit',description:'ESP32 đẩy 8 bit qua ba dây để điều khiển bốn đèn.',design:shiftProject},
  {id:'bus',title:'I²C với ADS1115 và PCF8574',kind:'circuit',description:'Đọc điện áp chiết áp và bật đèn qua cùng một bus.',design:busProject},
  {id:'dht11',title:'DHT11 và màn hình OLED',kind:'circuit',description:'Đọc nhiệt độ và độ ẩm qua GPIO27. Thử tháo điện trở kéo lên 1 kΩ.',design:dht11Project},
  {id:'pair',title:'Hai LED độc lập',kind:'circuit',description:'Điều khiển hai nhánh GPIO25 và GPIO26 bằng hàm show().',design:():Lab=>{
    const q=demo()
    q.title='Hai LED độc lập'
    q.program.source=template(pairPython)
    q.program.savedSources={c:template(pairC),arduino:template(pairArduino)}
    q.parts.push({...q.parts[2],id:'r2'},{...q.parts[3],id:'d2'})
    q.insertions.push(['r2.1','b1.G10'],['r2.2','b1.G14'],['d2.A','b1.I14'],['d2.K','b1.I15'])
    q.wires.push({id:'w2',from:'u1.J2-10',to:'b1.F10',color:'#2773ae'},
      {id:'w3',from:'u1.J3-1',to:'b1.F15',color:'#21242e'})
    return q
  }},
  {id:'input',title:'LED theo tín hiệu ảo',kind:'circuit',description:'Đổi đầu vào GPIO34 và quan sát LED.',design:()=>{
    const q=demo()
    return {...q,title:'LED theo tín hiệu ảo',inputGpio:34,program:{...q.program,source:languages.micropython.input}}
  }},
  {id:'contacts',title:'Nút bốn chân B3F-1000',kind:'circuit',description:'Giữ GPIO25 ở mức cao. Nhấn s1 để khép đường về GND rồi nhả để tắt LED.',design:():Lab=>{
    const q=demo()
    q.title='Nút bốn chân B3F-1000'
    q.program.source=['from machine import Pin','from time import sleep_ms','# Dự đoán khi đổi dây từ chân 3 sang chân 2 của s1.','led = Pin(25, Pin.OUT)','led.on()','while True:','    sleep_ms(50)'].join('\n')
    q.parts.push({id:'s1',type:tactileButton,version:1,positionMm:[-13,0,12],turn:0})
    q.wires[1].to='s1.1'
    q.wires.push({id:'wContact',from:'s1.3',to:'b1.A8',color:'#2773ae'})
    return q
  }},
  {id:'button',title:'Nút nhấn điều khiển LED',kind:'circuit',description:'Đấu hai dây của nút vào GPIO34 và GND.',design:():Lab=>{
    const q=demo()
    q.title='Nút nhấn điều khiển LED'
    q.program.source=languages.micropython.input
    q.parts.push({id:'s1',type:virtualButton,version:1,positionMm:[5,0,30],turn:0})
    q.wires.push({id:'wButton',from:'s1.OUT',to:'u1.J2-5',color:'#2773ae'},
      {id:'wGround',from:'s1.GND',to:'u1.J3-1',color:'#171924'})
    return q
  }},
  {id:'dual-adc',title:'Hai đầu vào ADC',kind:'circuit',description:'Đổi ánh sáng và núm biến trở độc lập. So sánh GPIO34 và GPIO35 trên Monitor.',design:()=>dualAdcProject(template(dualAdcSource))},
  {id:'car',title:'Mã xe tự phanh · Tự lắp',kind:'car',description:'Mã có sẵn. Bạn tự lắp khung, động cơ và đầu đo.',design:()=>{
    const q=blankProject('car','Xe tự phanh')
    const esp=demo().parts[0]
    return {...q,parts:[esp],inputGpio:34,program:{...q.program,boardId:esp.id,source:template(carProgram)}}
  }}
] as const
const listProjects=async()=> (await table.toArray()).sort((a,b)=>(b.updated??0)-(a.updated??0))
async function storeProject(design:Lab) {
  const id=uid()
  await table.add({id,design:validate(design),updated:Date.now()})
  return id
}
async function readProject(input:File) {
  if(input.size>512*1024)throw Error('Tệp vượt 512 KiB.')
  return validate(JSON.parse(await input.text()))
}
function ProjectsRoute(){
  const navigate=useNavigate()
  const open=(id:string)=>navigate('/lab/'+id)
  const create=async(design:Lab)=>open(await storeProject(design))
  return <Projects startLesson={(id,empty)=>create(makeLesson(id,empty))} list={listProjects} open={open} samples={[...projectSamples]}
    create={(kind,title)=>create(blankProject(kind,title))}
    importFile={async file=>create(await readProject(file))}
    copy={async id=>{
      const sample=projectSamples.find(item=>item.id===id)
      if(sample)await create(sample.design())
    }}/>
}

function LabPage({initial,loadError,id}:{initial:Lab,loadError:string,id:string}) {
  const navigate=useNavigate()
  const [others,showOthers]=useState<{id:string,title:string}[]>([])
  const [p,set]=useState(initial)
  const [selected,choose]=useState<{kind:'part'|'wire',id:string}>()
  const [start,from]=useState('')
  const [color,paint]=useState(colors[0])
  const [notice,tell]=useState('')
  const persisted=useRef(initial)
  const writes=useRef(Promise.resolve())
  const [saved,save]=useState(loadError||'Đã mở')
  const [search,query]=useState('')
  const [group,setGroup]=useState('')
  const [support,setSupport]=useState<Support|''>('')
  const [stockPage,setStockPage]=useState(1)
  const searchBox=useRef<HTMLInputElement>(null)
  const results=useRef<HTMLDivElement>(null)
  function goToPage(page:number){
    setStockPage(page)
    results.current?.scrollTo(0,0)
    results.current?.parentElement?.scrollTo(0,0)
  }
  function changeSearch(value:string){
    query(value)
    goToPage(1)
  }
  function clearSearch(){
    changeSearch('')
    searchBox.current?.focus()
  }
  const [jumper,useJumper]=useState(false)
  const [placement,previewPlacement]=useState<{design:Lab,id:string}>()
  const [placementMessage,setPlacementMessage]=useState('')
  const dragId=useRef('')
  const [guide,showGuide]=useState(!!initial.lesson)
  const [conditions,adjust]=useState<Conditions>({...defaults,dial:50})
  const {layout,toggle,resize}=useLayout()
  const [learn,study]=useState('')
  const pane=useRef<HTMLDivElement>(null)
  const projector=useRef<((x:number,y:number,height:number)=>Point|null)>(null)
  const [ohm,setOhm]=useState<{item?:Part,at?:Point}|null>(null)
  const [codeOnly,expand]=useState(false)
  const [filter,filterBy]=useState('all')
  const [follow,autoScroll]=useState(true)
  const [menu,open]=useState(false)
  const [world,workshop]=useState(initial.kind==='car'||initial.kind==='drone')
  const [room,showRoom]=useState(false)
  const [meter,showMeter]=useState(false)
  const [signals,benchMode]=useState(false)
  const [past,back]=useState<Lab[]>([])
  const [future,forward]=useState<Lab[]>([])
  const [mobile,panel]=useState('Bàn 3D')
  const file=useRef<HTMLInputElement>(null)
  const serial=useRef<HTMLPreElement>(null)
  const runner=useRunner()
  const jump=useRef<((line:number)=>void)|null>(null)
  const errorLine=runner.error?diagnosticLine(runner.error,p.program.source,p.program.language==='micropython'):undefined
  const [graph,showGraph]=useState(false)
  const [input,showInput]=useState(false)
  const language=languages[p.program.language]
  const visibleStock=useMemo(()=>stock.filter(part=>(!group||part.group===group)&&(!support||part.level===support)&&
    matchesPart(search,part.title+' '+part.id+' '+part.keywords)),[group,support,search])
  const pageSize=8
  const pageCount=Math.ceil(visibleStock.length/pageSize)
  const offset=(stockPage-1)*pageSize
  const pageItems=visibleStock.slice(offset,offset+pageSize)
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
  const canRotate=!!item&&(isPlate(item.type)||item.type===board||!!p.kind&&!p.insertions.some(([lead])=>lead.startsWith(item.id+'.')))
  // Monitor ticks leave the physical terminals unchanged.
  const {pinOptions,pinLabels}=useMemo(()=>{
    const pinLabels=new Map<string,string>()
    const pinOptions=p.parts.map(a=><optgroup key={a.id} label={names[a.type]+' · '+a.id}>
      {spec(a).pins.map(pin=>{
        const id=a.id+'.'+pin.id
        if(pin.label)pinLabels.set(id,pin.label)
        return <option key={id} value={id}>{id} {pin.label}</option>
      })}
    </optgroup>)
    return {pinOptions,pinLabels}
  },[p.parts])
  const buttons=p.parts.filter(isButton)
  const label=(id:string)=>pinLabels.get(id)||id.split('.')[1]
  const links=[...p.wires.map(({from,to})=>[from,to]),...p.insertions]
  useEffect(()=>{
    if(loadError) return
    let active=true
    save('Đang lưu…')
    // Serialize this tab's edits. Compare and write inside one IndexedDB transaction.
    writes.current=writes.current.then(async()=>{
      const result=await db.transaction('rw',table,async()=>{
        const row=await table.get(id)
        if(!row)return 'Bản lưu đã bị xóa · Hãy nhân bản'
        const stored=JSON.stringify(row.design)
        if(stored!==JSON.stringify(persisted.current)&&stored!==JSON.stringify(p))
          return 'Xung đột giữa các tab · Hãy nhân bản'
        if(stored!==JSON.stringify(p))await table.put({...row,design:p,updated:Date.now()})
        return 'Đã lưu'
      })
      if(result==='Đã lưu')persisted.current=p
      if(active)save(result)
    }).catch(()=>{if(active)save('Lỗi lưu · Hãy xuất tệp')})
    return ()=>{active=false}
  },[p,loadError,id])
  useEffect(()=>{
    if(menu) table.toArray().then(rows=>showOthers(rows.filter(row=>row.id!==id)
      .sort((a,b)=>(b.updated||0)-(a.updated||0))
      .map(row=>({id:row.id,title:row.design.title})))).catch(()=>tell('Không đọc được danh sách đã lưu.'))
  },[menu,id])
  async function create(design:Lab) {
    try {
      navigate('/lab/'+await storeProject(design))
    } catch(e){open(false);tell('Không tạo được bản lưu. '+String(e))}
  }
  useEffect(()=>{
    if(serial.current&&follow) serial.current.scrollTop=serial.current.scrollHeight
  },[runner.log,runner.error,filter,follow,layout.bottom,mobile,graph,input])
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
    const next=structuredClone(p)
    Object.assign(next.parts.find(a=>a.id===id)!,fields)
    const issue=fields.turn!==undefined&&placementIssue(next,id)
    if(issue)tell(issue)
    else commit(next)
  }
  function makePart(type:string,id:string,ohms?:number):Part {
    return {id,type,version:1,turn:0,positionMm:[0,0,0],
      ...(type===board?{power:'virtual-usb'}:{}),...(type==='resistor'?{ohms:ohms??330}:{})}
  }
  function add(type:string,at?:Point,ohms?:number) {
    if(type==='resistor'&&ohms===undefined){setOhm({at});return}
    if(type===board&&esp&&!at){select(esp.id);return}
    const part=type===board&&esp?esp:makePart(type,uid(),ohms)
    const n=p.parts.filter(a=>a.type===type).length
    const fallback:Point=type===fullPlate?[60+60*n,0,0]:type===plate?[20+40*n,0,0]:type===board?[-45,0,0]:
      hardwareFor(type)?[(hardwareFor(type)!.body[0]>40?-20:4)+18*n,0,32]:moduleFor(type)?[-14,0,p.parts.some(a=>moduleFor(a.type)||a.type==='led-red')?15:-16]:
      (type===tactileButton||type===virtualButton)?[4+12*n,0,32]:[-12,0,(type==='resistor'?1:-1)*(7+7*n)]
    let next=place(p,part,at??fallback,!!at)
    if(!at)for(let i=1;i<=48&&placementIssue(next,part.id);i++){
      next=place(p,part,[fallback[0]+(i%8)*16,0,fallback[2]+Math.ceil(i/8)*12],false)
    }
    const issue=placementIssue(next,part.id)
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
  function preview(type:string,point?:{x:number,y:number}) {
    const at=point&&projector.current?.(point.x,point.y,type===board?2:5)
    if(!at){previewPlacement(undefined);setPlacementMessage('');return}
    const part=type===board&&esp?esp:makePart(type,dragId.current)
    const next=place(p,part,at)
    const issue=placementIssue(next,part.id)
    previewPlacement(issue?undefined:{design:next,id:part.id})
    setPlacementMessage(issue??(next.insertions.some(([leg])=>leg.startsWith(part.id+'.'))?'Đã bắt dính vào lỗ trống':'Thả để đặt linh kiện'))
  }
  function shiftPart(part:Part,dx:number,dz:number) {
    const [x,,z]=part.positionMm
    const next=place(p,part,[x+dx,0,z+dz])
    const issue=placementIssue(next,part.id)
    if(issue)tell(issue)
    else commit(next)
  }
  function addSignal(id:string) {
    const bench=structuredClone(p.bench??blankBench())
    if(Object.hasOwn(sensors,id)){
      const sensor=id as Sensor
      if(!bench.inputs.includes(sensor))bench.inputs.push(sensor)
    }else if(Object.hasOwn(loads,id)&&!Object.hasOwn(bench.links,id)){
      bench.links[id as Load]=''
    }
    if(commit({...p,bench}))benchMode(true)
  }
  function bend(index:number,point?:Point){
    if(!wire)return
    edit(q=>{
      const w=q.wires.find(entry=>entry.id===wire.id)!
      const points=w.bendsMm??=[]
      if(point)points[index]=point
      else points.splice(index,1)
      if(!points.length)delete w.bendsMm
    })
  }
  function addBend(){
    if(!wire)return
    const map=anchors(p)
    const a=wire.bendsMm?.at(-1)??map.get(wire.from)!
    const b=map.get(wire.to)!
    bend(wire.bendsMm?.length??0,[Math.round((a[0]+b[0])/2),Math.min(80,Math.max(16,a[1]+2)),Math.round((a[2]+b[2])/2)])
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
    const next=structuredClone(p)
    const pair=[a,b]
    if(!jumper&&pair.some(x=>isPlate(x.type))&&pair.some(x=>isLeaded(x.type))){
      const lead=isPlate(a.type)?first:id
      next.insertions.push([lead,isPlate(a.type)?id:first])
      const issue=placementIssue(next,lead.split('.')[0])
      if(issue){tell('PIN_BODY · '+lead+' · '+issue);return}
    }else next.wires.push({id:uid(),from:first,to:id,color})
    commit(next)
  }
  async function load(input:File) {
    try {
      await create(await readProject(input))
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
      if(meter)return
      if(room){if(e.key==='Escape')showRoom(false);return}
      if(signals){if(e.key==='Escape')benchMode(false);return}
      if(e.key==='Escape'){deselect();tell('');open(false);from('');useJumper(false)}
      if((e.target as HTMLElement).closest('input,select,textarea,[contenteditable]'))return
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){
        e.preventDefault()
        if(e.shiftKey)redo();else undo()
      }
      if(e.key==='Delete'&&!e.repeat&&!e.defaultPrevented&&(wire||item)){
        e.preventDefault()
        remove()
      }
      if(e.key.toLowerCase()==='r' && !e.ctrlKey&&!e.metaKey && item && canRotate)update(item.id,{turn:(item.turn+1)%4})
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  })
  const measuring=!!p.meter&&!esp
  function openMeter(){runner.stop();deselect();open(false);showMeter(true)}
  const controls=measuring?<button className="run" onClick={openMeter}><Activity/>Đo mạch DC</button>:<>
    {busy?<><button className="run" onClick={runner.toggle}>{runner.mode==='running'?<><Pause/>Tạm dừng</>:<><Play/>Tiếp tục</>}</button>
      {runner.mode==='paused'&&<button title="Bước một sự kiện" onClick={runner.step}><StepForward/></button>}
      <button title="Dừng" onClick={runner.stop}><Square/>Dừng</button></>:
      <button className="run" onClick={()=>{if(!p.program.source.trim()){tell('Viết chương trình trước khi chạy mô phỏng.');return}tell('');runner.run(p);runner.environment(pack(conditions))}}><Play fill="currentColor"/>Chạy mô phỏng</button>}
  </>
  const message=runner.error||notice||(p.parts.length&&!measuring?state.notes.join(' '):'')
  const programEditor=<div className="code"><h4><Code2/>{p.program.entry}<small><Cpu/>
    <select aria-label="Ngôn ngữ" value={p.program.language} onChange={e=>{
      const next=e.target.value as Language
      const examples=languages[next]
      edit(q=>switchLanguage(q,next,p.kind?'':p.inputGpio===34?examples.input:examples.blink))
    }}>
      <option value="micropython">MicroPython</option><option value="arduino">Arduino · GPIO cơ bản</option><option value="c">C · Tương thích dự án cũ</option>
    </select></small>
    {!world&&<button className="expandCode" title={codeOnly?'Hiện thông tin':'Mở rộng code'} onClick={()=>expand(!codeOnly)}><PanelBottom/></button>}</h4>
    <Editor jump={jump} key={p.program.entry} entry={p.program.entry} source={p.program.source} change={text=>{if(text.length<=32768) edit(q=>q.program.source=text);else tell('Mã nguồn vượt 32.768 ký tự.')}}/>
  </div>
  if(meter)return <Suspense fallback={<p>Đang mở bàn đo…</p>}><MeterPanel design={p} save={commit}
    close={()=>showMeter(false)} saved={saved} exportText={exportText}/></Suspense>
  if(room)return <Suspense fallback={<p>Đang mở nhà kính…</p>}><Greenhouse config={p.greenhouse} exportText={exportText}
    save={greenhouse=>commit({...p,greenhouse})} close={()=>showRoom(false)} saved={saved}/></Suspense>
  if(signals)return <Suspense fallback={<p>Đang mở bàn thử…</p>}><SignalBench design={p.bench??blankBench()}
    save={bench=>commit({...p,bench})} close={()=>benchMode(false)} saved={saved}/></Suspense>
  if(world)return <Suspense fallback={<p>Đang mở xưởng…</p>}><Workshop design={p} assembly={p.assembly??empty()} saved={saved}
    save={assembly=>commit({...p,assembly})} close={()=>workshop(false)} projects={()=>navigate('/projects')}
    editor={programEditor} undo={undo} redo={redo}/></Suspense>
  return <>
    {ohm&&<Ohms initial={ohm.item?.ohms??330} close={()=>setOhm(null)} apply={value=>{
      if(ohm.item)update(ohm.item.id,{ohms:value})
      else add('resistor',ohm.at,value)
      setOhm(null)
    }}/>}
    <header>
      <div className="brand"><i><CircuitBoard size={25}/></i>{isolated?'VM tách biệt':'IoTLab 3D'}</div>
      <div className="project">
        <button onClick={()=>open(!menu)}><strong>{p.title||'Chưa đặt tên'}</strong><ChevronDown/></button>
        {menu&&<div className="menu">
          <input aria-label="Tên dự án" maxLength={80} value={p.title} onChange={e=>set({...p,title:e.target.value})}/>
          <button onClick={()=>navigate('/projects')}><FilePlus2/>Dự án và dự án mẫu</button>
          <button onClick={()=>void create({...p,title:(p.title+' (bản sao)').slice(0,80)})}><Plus/>Nhân bản dự án</button>
          <button onClick={download}><Download/>Xuất dự án</button>
          <button onClick={()=>exportText('bom.csv','\ufeff'+inventory(p))}><Download/>Xuất linh kiện BOM</button>
          <button onClick={()=>exportText(p.program.entry,p.program.source)}><Download/>Xuất mã nguồn {language.name}</button>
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
      <button className="check" onClick={()=>tell([...(measuring?[]:state.notes),checkWires(p)].filter(Boolean).join(' ')||(measuring?'Không phát hiện va chạm dây. Mở Đo mạch DC để kiểm tra điện.':'Không phát hiện lỗi trong phạm vi kiểm tra GPIO và LED.'))}><CheckCheck/>Kiểm tra</button>
      {controls}
    </header>
    <nav>{['Linh kiện','Bàn 3D','Kết nối','Code'].map(t=><button className={mobile===t?'active':''} key={t} onClick={()=>panel(t)}>{t}</button>)}</nav>
    <main data-mobile={mobile} data-code={codeOnly} data-left={layout.left} data-right={layout.right} data-bottom={layout.bottom}
      style={layout.height?{'--tray':layout.height+'px'} as React.CSSProperties:{}}>
      <aside className="left">
        <h2>Linh kiện<button title="Đóng thanh linh kiện" onClick={()=>toggle('left')}><PanelLeft/></button></h2>
        <div className="labLinks">
          <button onClick={()=>{runner.stop();deselect();open(false);workshop(true)}}><CarFront/>Xưởng xe và drone</button>
          <button onClick={()=>{runner.stop();deselect();open(false);benchMode(true)}}><AudioLines/>Bàn thử tín hiệu</button>
          <button onClick={()=>{runner.stop();deselect();open(false);showRoom(true)}}><Sprout/>Nhà kính IoT</button>
          {!esp&&!measuring&&measurable(p)&&<button onClick={openMeter}><Activity/>Đo mạch DC</button>}
        </div>
        <div className="search" onClick={()=>searchBox.current?.focus()}>
          <Search aria-hidden="true"/>
          <input ref={searchBox} aria-label="Tìm linh kiện" value={search} onChange={e=>changeSearch(e.target.value)}
            onKeyDown={e=>{if(e.key==='Escape'&&!e.nativeEvent.isComposing&&search){e.stopPropagation();clearSearch()}}}
            placeholder="Tìm linh kiện…" autoComplete="off"/>
          {search&&<button aria-label="Xóa từ khóa" onClick={clearSearch}><X/></button>}
        </div>
        <div className="catalogFilters">
          <select aria-label="Nhóm linh kiện" value={group} onChange={e=>{setGroup(e.target.value);goToPage(1)}}>
            <option value="">Mọi nhóm</option>
            {[...new Set(stock.map(part=>part.group))].map(value=><option key={value}>{value}</option>)}
          </select>
          <select aria-label="Mức hỗ trợ" value={support} onChange={e=>{setSupport(e.target.value as Support|'');goToPage(1)}}>
            <option value="">Mọi mức hỗ trợ</option>
            {Object.entries(supportLabels).map(([key,value])=><option key={key} value={key}>{value}</option>)}
          </select>
        </div>
        <div className="stockSummary">
          <small aria-live="polite" aria-atomic="true">{pageCount>1?offset+1+'–'+(offset+pageItems.length)+' / ':''}{visibleStock.length} linh kiện</small>
          {(search||group||support)&&<button onClick={()=>{setGroup('');setSupport('');clearSearch()}}>Đặt lại</button>}
        </div>
        <div className="stockResults" ref={results}>
          <div className="cards">{pageItems.map(({id:type,title,level})=>{
            if(type==='jumper')return <button key={type} className="stockTool" aria-pressed={jumper} onClick={()=>{connections();from('');useJumper(!jumper)}}><Cable/><span>{title}<small className="supportLevel">{cardLevels[level]}</small></span></button>
            if(type==='usb-power')return <button key={type} className="stockTool" onClick={()=>{connections();if(!esp)tell('Thêm ESP32 trước khi bật nguồn USB ảo.')}}><Power/><span>{title}<small className="supportLevel">{cardLevels[level]}</small></span></button>
            if(!Object.hasOwn(names,type))return <button key={type} className="stockTool" onClick={()=>addSignal(type)}><Plus/><span>{title}<small className="supportLevel">{cardLevels[level]} · Bàn tín hiệu</small></span></button>
            return <LibraryCard key={type} type={type} title={title} existingBoard={type===board&&!!esp} level={cardLevels[level]}
              info={()=>{theory(type);if(type==='resistor')setOhm({})}} add={()=>add(type)} preview={point=>preview(type,point)}
              drag={()=>{dragId.current=uid();panel('Bàn 3D')}} drop={(x,y)=>drop(type,x,y)}/>
          })}</div>
          {!visibleStock.length?<p className="stockEmpty">Không tìm thấy linh kiện.</p>:
            <small className="dragHelp">Kéo vào bàn hoặc bấm + để thêm.</small>}
          <h3>Trên bàn <small>{p.parts.length}</small></h3>
          {p.parts.map(a=><button key={a.id} className={'row '+(item?.id===a.id?'active':'')} onClick={()=>theory(a.type,a)}>
            <PartIcon type={a.type} ohms={a.ohms}/>{names[a.type]} {a.ohms?a.ohms+' Ω':''}<small>{a.id}</small></button>)}
        </div>
        {pageCount>1&&<div className="stockPages" role="navigation" aria-label="Phân trang linh kiện">
          <button aria-label="Trang trước" disabled={stockPage===1} onClick={()=>goToPage(stockPage-1)}><ChevronLeft/></button>
          <select aria-label="Trang linh kiện" value={stockPage} onChange={e=>goToPage(Number(e.target.value))}>
            {Array.from({length:pageCount},(_,i)=><option key={i} value={i+1}>Trang {i+1}/{pageCount}</option>)}
          </select>
          <button aria-label="Trang sau" disabled={stockPage===pageCount} onClick={()=>goToPage(stockPage+1)}><ChevronRight/></button>
        </div>}
      </aside>
      <section className="work">
        {!layout.left&&<button className="reopen west" title="Mở lại linh kiện" onClick={()=>toggle('left')}><PanelLeft/></button>}
        {!layout.right&&<button className="reopen east" title="Mở lại kết nối và code" onClick={()=>toggle('right')}><PanelRight/></button>}
        {!layout.bottom&&<button className="reopen south" title="Mở lại Monitor" onClick={()=>toggle('bottom')}><Terminal/>Monitor</button>}
        <Suspense fallback={<div>Đang tải bàn 3D…</div>}><Scene thumbnail={url=>{
            writes.current.then(()=>db.transaction('rw',table,async()=>{
              const row=await table.get(id)
              if(!row||JSON.stringify(row.design)!==JSON.stringify(p))return false
              return table.update(id,{thumbnail:url})
            })).then(count=>{
              tell(count?'Đã lưu ảnh thu nhỏ trong Dự án.':'Bản lưu đã thay đổi hoặc bị xóa. Hãy nhân bản dự án.')
            },()=>tell('Không lưu được ảnh. Kiểm tra dung lượng trình duyệt.'))
          }} design={p} selectedId={item?.id} placement={placement} wireId={wire?.id} selectWire={selectWire} deselect={deselect} choose={select} start={start} lights={state.lights} levels={state.levels} inputs={state.inputs} devices={runner.frame?.devices} buttons={runner.buttons} pin={connect}
          projector={projector} move={(next,id)=>{
            const issue=placementIssue(next,id)
            if(issue)tell(issue)
            else if(commit(next))select(id,true)
          }}/></Suspense>
        {placementMessage?<div className="placementHint" role="status">{placementMessage}</div>:
          !p.parts.length&&<div className="placementHint">Bàn trống · Kéo linh kiện từ kho hoặc dùng nút Thêm.</div>}
        {wire&&<div className="wireSelection">
          <Cable/><span>{wire.from} → {wire.to}</span>
          <button disabled={(wire.bendsMm?.length??0)>=8} onClick={addBend}>+ Điểm uốn</button>
          {wire.bendsMm?.map((point,i)=><div className="bend" key={i}>
            <b>{i+1} · mm</b>{point.map((v,j)=><label key={j}>{'XYZ'[j]}
              <input type="number" aria-label={'Điểm '+(i+1)+' '+'XYZ'[j]} min={j===1?6:-300} max={j===1?80:300}
                step="any" key={v} defaultValue={v} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}
                onBlur={e=>{
                  const input=e.currentTarget
                  if(!input.checkValidity()||!input.value){input.value=String(v);return}
                  if(input.valueAsNumber!==v){
                    const next:Point=[...point]
                    next[j]=input.valueAsNumber
                    bend(i,next)
                  }
                }}/>
            </label>)}<button title={'Xóa điểm '+(i+1)} onClick={()=>bend(i)}><Trash2/></button>
          </div>)}
          <button className="danger" title="Xóa dây (Delete)" onClick={remove}><Trash2/>Xóa</button>
        </div>}
        <div className="readout"><Activity/>{measuring&&p.meter?
          <span>+ {p.meter.positive} · 0 V {p.meter.ground} · Đo {p.meter.probe}</span>:
          <>{({idle:'Sẵn sàng',running:'Đang chạy',paused:'Tạm dừng',done:'Hoàn tất',error:'Lỗi'})[runner.mode]}<span>{(runner.frame?.us||0)/1000} ms</span></>}
          {state.lights.map(l=><b key={l.id}><i className={l.ma?'on':''}/>{l.id} {l.ma?'sáng':'tắt'} · {l.ma.toFixed(2)} mA</b>)}</div>
        {!!buttons.length&&<div className="virtualButtons">
          {buttons.map((button,index)=>{
            const pressed=!!(runner.buttons&(1<<index))
            return <button key={button.id} disabled={!busy} aria-pressed={pressed} onClick={()=>runner.setButtons(runner.buttons^(1<<index))}>
              {hardwareFor(button.type)?(pressed?'Bỏ: ':'')+stateLabels[button.type]:pressed?'Nhả nút':'Nhấn nút'} {button.id}
            </button>
          })}
        </div>}
      </section>
      <aside className="right">
        <div className="tabs">
          <button className={!guide&&!learn?'chosen':''} onClick={connections}><Cable/>Kết nối</button>
          <button className={learn?'chosen':''} disabled={!item&&!learn} onClick={()=>theory(item?.type||learn,item)}>Thông tin</button>
          <button className={guide?'chosen':''} onClick={()=>{study('');showGuide(true);if(pane.current)pane.current.scrollTop=0}}><BookOpen/>Hướng dẫn</button>
          <button title="Đóng thanh kết nối" onClick={()=>toggle('right')}><PanelRight/></button>
        </div>
        <div className="inspector" ref={pane}>
        {p.parts.some(a=>moduleFor(a.type))&&(guide||busy)&&<Environment design={p} env={conditions} change={(next,n)=>{adjust(next);runner.environment(n)}} values={runner.frame?.devices}/>}
        {learn?<>{item&&item.type===learn&&(
        <div className="properties">
          <small>{item.id}</small>
          {p.kind&&<div className="positionControls" aria-label="Di chuyển linh kiện">
            <button title="Dịch trái" onClick={()=>shiftPart(item,-5,0)}>←</button><button title="Dịch lên" onClick={()=>shiftPart(item,0,-5)}>↑</button>
            <button title="Dịch xuống" onClick={()=>shiftPart(item,0,5)}>↓</button><button title="Dịch phải" onClick={()=>shiftPart(item,5,0)}>→</button>
          </div>}
          {canRotate&&<button onClick={()=>update(item.id,{turn:(item.turn+1)%4})}><RotateCw/>Xoay 90°</button>}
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
        </>:guide&&p.lesson?<Lesson design={p} id={id} lesson={p.lesson} busy={busy} names={names} stop={runner.stop}/>:guide?<article>
          <h2>Đèn LED nhấp nháy</h2><p>Thêm ESP32, breadboard, điện trở 330 Ω và LED đỏ vào bàn.</p>
          <ol><li>Chọn IO25 (J2-9) rồi A3 trên bảng.</li><li>Cắm chân 1 và 2 của điện trở vào B3 và B7.</li><li>Cắm A của LED vào D7, K vào D8.</li><li>Nối GND (J2-14) với A8.</li></ol>
          <button className="check" onClick={()=>edit(q=>q.program.source=language.blink)}>Dùng code mẫu LED</button>
          {p.program.language==='arduino'&&<p>Viết <code>setup()</code> và <code>loop()</code>. Mô phỏng hỗ trợ GPIO số, <code>delay()</code> và Serial cơ bản. Chưa hỗ trợ thư viện Arduino hoặc nạp bo.</p>}
          {p.program.language==='c'&&<p>C dùng <code>int main(void)</code> và thư viện mô phỏng <code>iotlab.h</code>. In ra Monitor bằng <code>printf()</code>.</p>}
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
              <small>Chạy rồi đổi mức. Đọc lại bằng {language.read} ở vòng tiếp theo.</small>
            </>}
          </details></>:<button className="check" onClick={()=>add(board)}><Plus/>Thêm ESP32</button>}
          <h3>{jumper?'Nối dây jumper':'Nối chân'}</h3>
          <select aria-label="Chọn chân" value="" onChange={e=>connect(e.target.value)}>
            <option disabled value="">{start?'Chọn chân thứ hai':'Chọn chân đầu tiên'}</option>
            {pinOptions}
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
      {programEditor}
      <section className="bottom">
        <div role="separator" aria-label="Chiều cao Monitor" aria-orientation="horizontal" tabIndex={0} className="resize"
          onPointerDown={e=>e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))resize(window.innerHeight-e.clientY)}}
          onKeyDown={e=>{if(['ArrowUp','ArrowDown'].includes(e.key))resize(e.currentTarget.parentElement!.clientHeight+(e.key==='ArrowUp'?25:-25))}}/>
        <div className="serial"><h4><Terminal/>Monitor
          <button aria-pressed={graph} title="Đồ thị GPIO" onClick={()=>showGraph(!graph)}><Activity/>Đồ thị</button>
          <button aria-pressed={input} title="Nhập Serial" onClick={()=>showInput(!input)}>Serial</button>
          <select aria-label="Tốc độ mô phỏng" value={runner.speed} onChange={e=>runner.rate(Number(e.target.value))}>
            {[.5,1,2,4].map(n=><option key={n} value={n}>{n}×</option>)}
          </select>
          <select aria-label="Lọc Monitor" value={filter} onChange={e=>filterBy(e.target.value)}>
            <option value="all">Tất cả</option><option value="output">Output</option><option value="gpio">GPIO</option>
          </select>
          <button title="Tự cuộn Monitor" aria-pressed={follow} className={follow?'active':''} onClick={()=>autoScroll(!follow)}><ArrowDownToLine/></button>
          <button title="Tải Monitor CSV" disabled={!entries.length} onClick={exportMonitor}><Download/></button>
          <button title="Xóa log" onClick={runner.clear}><Trash2/></button></h4>
          {graph?<Waveform log={runner.log} us={runner.frame?.us??0}/>:
            <pre ref={serial} aria-label="Monitor">{visible.join('\n')||(filter==='gpio'?'Chờ tín hiệu GPIO…':'Chờ dữ liệu từ '+language.print+'…')}</pre>}
          {input&&<SerialInput key={p.program.entry} enabled={busy} send={runner.send}/>}
        </div>
      </section>
      {message&&<div className="notice" role="status">{errorLine&&<button className="jump" onClick={()=>{
        reveal();panel('Code');requestAnimationFrame(()=>jump.current?.(errorLine))
      }}>Đến dòng {errorLine}</button>}{message}{notice&&!runner.error&&<button title="Đóng" onClick={()=>tell('')}><X/></button>}</div>}
    </main>
  </>
}

function ProjectRoute() {
  const {id='local'}=useParams()
  const [record,ready]=useState<{id:string,p:Lab,error:string}>()
  useEffect(()=>{
    let active=true
    table.get(id).then(row=>{
      if(!row) throw Error('Thiếu bản lưu')
      if(active)ready({id,p:validate(row.design),error:''})
    }).catch(()=>{
      if(active)ready({id,p:blankProject('circuit',''),error:'Không đọc được bản lưu.'})
    })
    return ()=>{active=false}
  },[id])
  if(!record||id!==record.id)return <p>Đang mở dự án…</p>
  if(record.error)return <div role="alert">{record.error} <Link to="/projects">Về Dự án</Link></div>
  return <LabPage key={id} initial={record.p} loadError={record.error} id={id}/>
}
createRoot(document.getElementById('root')!).render(<BrowserRouter><Routes>
  <Route path="/" element={<ProjectsRoute/>}/>
  <Route path="/projects" element={<ProjectsRoute/>}/>
  <Route path="/lab/:id" element={<ProjectRoute/>}/>
  <Route path="*" element={<Navigate to="/projects" replace/>}/>
</Routes></BrowserRouter>)
