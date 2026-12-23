import {useEffect,useMemo,useState} from 'react'
import {ArrowLeft,Activity,Download} from 'lucide-react'
import {tactileButton,type Lab} from '../../../packages/model/lab'
import {meterDefaults,type Meter} from '../../../packages/model/analog'
import {prepareMeter,terminals} from '../../../packages/circuit/meter'
import type {Sample} from '../../../packages/circuit/analog'
import './MeterPanel.css'

type Props={design:Lab,save:(p:Lab)=>boolean,close:()=>void,saved:string,exportText:(name:string,content:string)=>void}
const fmt=(v:number)=>String(+v.toPrecision(6))
const message=(e:unknown)=>e instanceof Error?e.message:String(e)

export default function MeterPanel({design:p,save,close,saved,exportText}:Props){
  const pins=terminals(p)
  const m=p.meter??{...meterDefaults,positive:pins[0],ground:pins[1],probe:pins[2]??pins[0]}
  const [load,choose]=useState(m.load)
  const [dirty,edit]=useState(false)
  const [error,warn]=useState('')
  const [closed,press]=useState<string[]>([])
  useEffect(()=>{
    function key(e:KeyboardEvent){if(e.key==='Escape')close()}
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[close])
  const resistors=p.parts.filter(a=>a.type==='resistor')
  const pin=(key:'positive'|'ground'|'probe',label:string)=><label>{label}
    <select name={key} defaultValue={m[key]}>{pins.map(id=><option key={id}>{id}</option>)}</select></label>
  const number=(key:keyof Meter,label:string,min:number,max:number,step='any',value=m[key])=>
    <label>{label}<input type="number" required name={key} defaultValue={value} min={min} max={max} step={step}/></label>
  return <div className="dc" role="main">
    <header><button onClick={close}><ArrowLeft/>Bàn 3D</button><strong>{p.title}</strong><small>{saved}</small></header>
    <div className="dc-grid">
      <form onChange={()=>{edit(true);warn('')}} onSubmit={event=>{
        event.preventDefault()
        const fields=new FormData(event.currentTarget)
        const meter={...m,load}
        for(const k of ['positive','ground','probe'] as const)meter[k]=String(fields.get(k))
        for(const k of ['volts','microfarads','millihenry','threshold','onOhms','stepUs'] as const)
          if(fields.has(k))meter[k]=Number(fields.get(k))
        const next={...p,meter,parts:p.parts.map(a=>a.type==='resistor'?{...a,ohms:Number(fields.get('r:'+a.id))}:a)}
        try{
          prepareMeter(next,meter,closed)
          if(!save(next))throw Error('Không thể áp dụng cấu hình.')
          edit(false);warn('')
        }catch(e){warn(message(e))}
      }}>
        <h2><Activity/>Nguồn DC ảo</h2>
        {number('volts','Điện áp (V)',0,24)}
        {pin('positive','Cực dương')}{pin('ground','Mốc 0 V')}{pin('probe','Đầu đo')}
        <h3>Điện trở trên bàn</h3>
        {resistors.map(a=><label key={a.id}>{a.id} (Ω)<input required type="number" min="1" max="10000000" name={'r:'+a.id} defaultValue={a.ohms}/></label>)}
        {p.parts.filter(a=>a.type===tactileButton).map(a=><label key={a.id}>Giữ {a.id}
          <input type="checkbox" checked={closed.includes(a.id)} onChange={e=>press(e.target.checked?[...closed,a.id]:closed.filter(id=>id!==a.id))}/></label>)}
        <h3>Tải thử từ đầu đo về 0 V</h3>
        <label>Loại<select aria-label="Loại" value={load} onChange={e=>choose(e.target.value as Meter['load'])}>
          <option value="none">Không tải</option><option value="C">Tụ điện</option><option value="L">Cuộn cảm</option>
          <option value="diode">Diode thuận</option><option value="zener">Zener ngược</option></select></label>
        <div key={load}>
          {load==='C'&&number('microfarads','Điện dung (µF)',.001,10000)}
          {load==='L'&&number('millihenry','Điện cảm (mH)',.001,10000)}
          {(load==='L'||load==='C')&&number('stepUs','Bước (µs)',1,1000000,'1',load===m.load?m.stepUs:load==='L'?2:50)}
          {(load==='diode'||load==='zener')&&<>
            {number('threshold','Ngưỡng (V)',load==='zener'?.001:0,24)}
            {number('onOhms','Khi dẫn (Ω)',1,10000)}</>}
        </div>
        <button className="dc-primary" disabled={!resistors.length}>Áp dụng và đo</button>
        <small>Thông số lý tưởng cho bài tập. Chưa xét nhiệt, giới hạn dòng hoặc công suất định mức.</small>
      </form>
      <div>{error?<section role="alert">{error}</section>:!resistors.length?<section>Hãy thêm điện trở trên bàn 3D.</section>:
        dirty||!p.meter?<section>Chọn các điểm nối rồi nhấn “Áp dụng và đo” để bắt đầu phép đo mới.</section>:
        <Readings key={JSON.stringify([p.meter,resistors,closed])} p={p} m={p.meter} closed={closed} exportText={exportText}/>}</div>
    </div>
  </div>
}

function Readings({p,m,closed,exportText}:{p:Lab,m:Meter,closed:string[],exportText:Props['exportText']}){
  const result=useMemo(()=>{
    try{
      const circuit=prepareMeter(p,m,closed)
      return {circuit,first:circuit.step()}
    }catch(e){return {error:message(e)}}
  },[p,m,closed])
  const [running,run]=useState(false)
  const [enabled,power]=useState(true)
  const [history,set]=useState<Sample[]>([])
  const [error,warn]=useState('')
  const {circuit,first}=result
  const last=history.at(-1)??first
  const full=history.length>=999
  function advance(count:number){
    if(!circuit||!last)return
    try{
      const next=[...history]
      for(let i=0;i<count&&next.length<999;i++)next.push(circuit.step(next.at(-1)??last,enabled))
      set(next)
      if(next.length===999)run(false)
    }catch(e){run(false);warn(message(e))}
  }
  useEffect(()=>{
    if(!running)return
    const id=setTimeout(()=>advance(5),40)
    return ()=>clearTimeout(id)
  })
  if(!circuit||!first||!last)return <section role="alert">{result.error}</section>
  const {probe,positive,branches,dynamic}=circuit
  const samples=[first,...history]
  const inductive=m.load==='L'
  const values=[0,...samples.map(s=>inductive?s.amps['@load']*1000:s.volts[probe])]
  const max=Math.max(...values),min=Math.min(...values)
  return <>
    {dynamic&&<section>
      <div className="dc-actions">
        <button className="dc-primary" disabled={full||!!error} onClick={()=>run(!running)}>{running?'Dừng':'Chạy'}</button>
        <button disabled={running||full||!!error} onClick={()=>advance(1)}>Một bước</button>
        <button disabled={full||!!error} onClick={()=>power(!enabled)}>{enabled?'Kẹp về 0 V':'Cấp lại nguồn'}</button>
        <button onClick={()=>{run(false);set([]);power(true);warn('')}}>Đặt lại</button>
      </div>
      <small>{inductive?'I(0) = 0 A':'U(0) = 0 V'} · Δt = {m.stepUs} µs · {samples.length}/1000 bước · Bước tiếp theo dùng {enabled?m.volts:0} V</small>
      {!error&&<>
        <h3>{inductive?'Dòng cuộn cảm (mA)':'Điện áp tụ (V)'} · {fmt(min)} → {fmt(max)}</h3>
        <svg className="dc-chart" viewBox="0 0 600 144" preserveAspectRatio="none" aria-label="Đáp ứng theo thời gian">
          <polyline stroke="#5de9bb" strokeWidth="2.5" fill="none" vectorEffect="non-scaling-stroke"
            points={values.map((y,i)=>i*600/samples.length+','+(136-128*(y-min)/(max-min||1))).join(' ')}/>
        </svg>
        <div className="dc-actions">0 µs <span>{last.us} µs</span></div>
      </>}
    </section>}
    {error?<section role="alert">{error}</section>:<>
      <section className="dc-values">
        <div>Đầu đo · {m.probe}<strong>{fmt(last.volts[probe])} V</strong></div>
        <div>Dòng nguồn<strong>{fmt(last.injections[positive]*1000)} mA</strong></div>
      </section>
      <section>
        <h2>Điện áp nút</h2>
        {Object.entries(last.volts).map(([key,v])=><div className="dc-actions" key={key}>{key}<b>{fmt(v)} V</b></div>)}
        <h2>Dòng và công suất</h2>
        <table><thead><tr><th>Nhánh</th><th>Chiều dương</th><th>mA</th><th>mW</th></tr></thead>
          <tbody>{branches.map(e=><tr key={e.id}><td>{e.id}</td><td>{e.a} → {e.b}</td>
            <td>{fmt(last.amps[e.id]*1000)}</td><td>{fmt(last.watts[e.id]*1000)}</td></tr>)}</tbody></table>
        <p>Phần dư KCL lớn nhất · {last.residual.toExponential(2)} A</p>
        <button onClick={()=>exportText('dc-trace.json',JSON.stringify({meter:m,closed,branches,samples},null,2))}><Download/>Tải dữ liệu JSON</button>
      </section>
    </>}
  </>
}
