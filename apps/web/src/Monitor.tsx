import {useState} from 'react'
import type {LogLine} from '../../../packages/runtime/session'

export function SerialInput({enabled,send}:{enabled:boolean,send:(value:string)=>boolean|Promise<boolean>}){
  const [ending,setEnding]=useState('LF')
  const [text,setText]=useState('')
  const [full,setFull]=useState(false)
  const [sending,setSending]=useState(false)
  return <form className="rx" onSubmit={async event=>{
    event.preventDefault()
    const value=text+ending.replace('CR','\r').replace('LF','\n')
    if(!enabled||!value||sending)return
    setSending(true)
    const ok=await send(value)
    setSending(false)
    setFull(!ok)
    if(ok)setText('')
  }}>
    <input aria-label="Dữ liệu Serial" maxLength={256} disabled={!enabled||sending} value={text}
      placeholder={enabled?'Gửi tới chương trình (UTF-8)':'Chạy mô phỏng để gửi'}
      onChange={event=>{setText(event.target.value);setFull(false)}}/>
    <select aria-label="Kết thúc dòng" disabled={!enabled} value={ending} onChange={event=>setEnding(event.target.value)}>
      <option value="">Không</option><option>LF</option><option>CR</option><option>CRLF</option>
    </select>
    <button disabled={!enabled||sending||(!text&&!ending)}>Gửi</button>
    {enabled&&full&&<span role="alert">Thiếu chỗ trong hàng đợi 256 byte.</span>}
  </form>
}

export function Waveform({log,us}:{log:LogLine[],us:number}){
  const edges=log.flatMap(line=>line.edge?[{...line.edge,us:line.us}]:[])
  if(!edges.length)return <p className="waveEmpty">Đang chờ lệnh ghi GPIO…</p>
  const start=edges[0].us,end=Math.max(us,edges.at(-1)!.us)
  const x=(time:number)=>1000*(time-start)/Math.max(1,end-start)
  return <div className="wave" aria-label="Đồ thị GPIO">
    {[...new Set(edges.map(e=>e.pin))].map(pin=>{
      const points=edges.filter(e=>e.pin===pin)
      const path=points.map((e,i)=>(i?'H':'M')+x(e.us)+(i?'V':' ')+(e.level?5:35)).join(' ')
      return <div className="track" key={pin}>
        <b>GPIO{pin}</b><span>1<br/>0</span>
        <svg viewBox="0 0 1000 40" preserveAspectRatio="none" role="img" aria-label={'GPIO'+pin}>
          <path d={path+(end>start?' H1000':' h5')} vectorEffect="non-scaling-stroke" fill="none" stroke="currentColor" strokeWidth="2"/>
        </svg>
      </div>
    })}
    <div className="axis"><span>{start/1000} ms</span><span>Thời gian ảo</span><span>{end/1000} ms</span></div>
  </div>
}
