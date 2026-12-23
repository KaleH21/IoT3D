import {Fan} from './Fan'
import {BusScope} from './BusScope'
import {useEffect,useRef,useState} from 'react'
import {defaults,pack} from '../../../packages/learning-engine/devices'
import {topic} from '../../../packages/protocols/greenhouse'
import {boardProject,network,nextNode,starter,type Room,type NodeId} from '../../../packages/protocols/room'
import type {Output} from '../../../packages/runtime/session'
import {session} from './runtimeSession'
import './room.css'

type Reading={ms:number,value:number,delivered:boolean}
type Props={config?:Room,save:(v:Room)=>void,close:()=>void,saved:string,exportText:(name:string,source:string)=>void}
export default function Greenhouse({config=starter,save,close,saved,exportText}:Props){
  const [running,run]=useState(false)
  const [online,connect]=useState(true)
  const [fan,drive]=useState(false)
  const [history,log]=useState<Reading[]>([])
  const [error,report]=useState('')
  const temperature=useRef(config.temperature)
  const link=useRef<ReturnType<typeof network>|null>(null)
  const {A,B,seed}=config
  useEffect(()=>{
    if(!running)return
    const bus=network(seed)
    link.current=bus
    const vms:Partial<Record<NodeId,ReturnType<typeof session>>>={}
    const due:Partial<Record<NodeId,number>>={}
    let now=0,timer=0,closed=false
    function stop(){
      closed=true
      clearTimeout(timer)
      vms.A?.close()
      vms.B?.close()
      link.current=null
    }
    function receive(id:NodeId,event:Output){
      if(closed||event.kind==='serial')return
      if(event.kind!=='frame'){
        stop()
        report('Bo '+id+' · '+event.text)
        run(false)
        return
      }
      if(event.publication!==undefined){
        const value=event.publication
        const delivered=bus.send(value,now)
        const row={ms:now,value,delivered}
        log(previous=>[row,...previous.slice(0,9)])
      }
      if(id==='B')drive(event.devices?.relay===1)
      due[id]=event.us/1000+event.wait
      const next=nextNode(due)
      if(!next)return
      const at=due[next]!
      delete due[next]
      timer=window.setTimeout(()=>{
        if(closed)return
        now=at
        const vm=vms[next]!
        if(next==='A')vm.environment(pack({...defaults,temperature:temperature.current}))
        else vm.setInput(bus.read(now))
        vm.step()
      },(at-now)/4)
    }
    try{
      for(const id of ['A','B'] as const)
        vms[id]=session(boardProject(id,id==='A'?A:B),1,e=>receive(id,e),undefined,id)
    }catch(e){stop();report(String(e));run(false)}
    return stop
  },[running,A,B,seed])
  return <div className="room"><div className="roomBody">
    <div className="roomRow">
      <button onClick={close}>← Về bàn 3D</button><h2>Nhà kính IoT</h2><small>{saved}</small>
      <button className="active" onClick={()=>{
        if(!running){log([]);report('');drive(false);connect(true)}
        run(!running)
      }}>{running?'Tắt nguồn':'Cấp nguồn'}</button>
      <button disabled={!running} onClick={()=>{link.current?.connect(!online);connect(!online)}}>{online?'Ngắt broker':'Nối lại broker'}</button>
    </div>
    <div className="roomRow">
      <label>Nhiệt độ · {config.temperature} °C <input aria-label="Nhiệt độ" type="range" min="0" max="50" value={config.temperature}
        onChange={e=>{temperature.current=e.target.valueAsNumber;save({...config,temperature:temperature.current})}}/></label>
      <label>Seed <input type="number" min="0" max="65535" value={seed} disabled={running} onChange={e=>{
        const n=Number(e.target.value)
        if(Number.isInteger(n)&&n>=0&&n<=65535)save({...config,seed:n})
      }}/></label>
      <small>0 giữ mọi gói, 1–65535 mô phỏng mất khoảng 25% gói.</small>
      <Fan running={running&&fan}/>
      <strong role="status">{running&&fan?'Quạt đang quay':'Quạt dừng'}</strong>
    </div>
    {error&&<pre role="alert">{error}</pre>}
    <div className="roomBoards">{(['A','B'] as const).map(id=><label key={id}>
      ESP32 {id} · {id==='A'?'DHT22 trên GPIO27':'GPIO25 → relay ảo → quạt'}
      <textarea aria-label={'Mã bo '+id} spellCheck={false} readOnly={running} maxLength={32768} value={config[id]}
        onChange={e=>save({...config,[id]:e.target.value})}/>
    </label>)}</div>
    <div className="roomRow">
      {(['A','B'] as const).map(id=><button key={id} onClick={()=>exportText('greenhouse-'+id+'.py',config[id])}>Xuất mã bo {id}</button>)}
      <small>Mã MicroPython dùng thư viện ảo của IoTLab. Chưa hỗ trợ nạp trực tiếp lên bo.</small>
    </div>
    <p>Tắt nguồn để sửa MicroPython. Thử tăng lên 30 °C rồi giảm xuống 29 và 28 °C. Mẫu mất hiệu lực sau 4 giây mô phỏng.</p>
    <BusScope/>
    <h3>MQTT ảo · {topic}</h3>
    <p>Đồng hồ ×4 · A chạy trước B khi trùng thời điểm. Chỉ truyền số nguyên trong dự án, không kết nối Internet.</p>
    <table><thead><tr><th>Thời gian</th><th>Payload</th><th>Bo A → B</th></tr></thead>
      <tbody>{history.map((row,i)=><tr key={i}><td>{row.ms} ms</td><td>{row.value} °C</td><td>{row.delivered?'Đã nhận':'Mất gói'}</td></tr>)}</tbody></table>
  </div></div>
}
