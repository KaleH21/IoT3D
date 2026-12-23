import {useEffect,useMemo,useState} from 'react'
import {ArrowLeft,Activity,Download} from 'lucide-react'
import type {Lab} from '../../../packages/model/lab'
import {meterDefaults,type Meter} from '../../../packages/model/analog'
import {measurable,prepareMeter,stateLabels,terminals} from '../../../packages/circuit/meter'
import type {Sample} from '../../../packages/circuit/analog'
import {capacitors,coil,settings} from '../../../packages/catalog/hardware'
import {maxChannels,toolDefaults,type Tools} from '../../../packages/model/tools'
import {Multimeter,Scope} from './Instruments'
import './MeterPanel.css'

type Props={design:Lab,save:(p:Lab)=>boolean,close:()=>void,saved:string,exportText:(name:string,content:string)=>void}
const fmt=(v:number)=>String(+v.toPrecision(6))
const message=(e:unknown)=>e instanceof Error?e.message:String(e)

export default function MeterPanel({design:p,save,close,saved,exportText}:Props){
  const pins=terminals(p)
  const m=p.meter??{...meterDefaults,positive:pins[0],ground:pins[1],probe:pins[2]??pins[0]}
  const [load,choose]=useState(m.load)
  const tools:Tools=p.tools??toolDefaults
  const [shape,shapeWave]=useState(tools.wave.shape)
  const setChannels=(channels:string[],loaded=tools.loaded)=>{save({...p,tools:{...tools,channels,loaded}})}
  const [dirty,edit]=useState(false)
  const [error,warn]=useState('')
  const [active,press]=useState<string[]>([])
  const [notice,tell]=useState('')
  const ready=measurable(p)
  useEffect(()=>{
    function key(e:KeyboardEvent){if(e.key==='Escape')close()}
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[close])
  const resistors=p.parts.filter(a=>a.type==='resistor')
  const adjustable=p.parts.filter(a=>Object.hasOwn(settings,a.type))
  const timed=p.parts.some(a=>a.type===coil||Object.hasOwn(capacitors,a.type))
  const pin=(key:'positive'|'ground'|'probe',label:string)=><label>{label}
    <select name={key} defaultValue={m[key]}>{pins.map(id=><option key={id}>{id}</option>)}</select></label>
  const number=(key:keyof Meter,label:string,min:number,max:number,step='any',value=m[key])=>
    <label>{label}<input type="number" required name={key} defaultValue={value} min={min} max={max} step={step}/></label>
  return <div className="dc" role="main">
    <header><button onClick={close}><ArrowLeft/>Bàn 3D</button><strong>{p.title}</strong><small>{saved}</small></header>
    <div className="dc-grid">
      <form onChange={()=>{edit(true);warn('');tell('')}} onSubmit={event=>{
        event.preventDefault()
        const fields=new FormData(event.currentTarget)
        const meter={...m,load}
        for(const k of ['positive','ground','probe'] as const)meter[k]=String(fields.get(k))
        for(const k of ['volts','microfarads','millihenry','threshold','onOhms','stepUs'] as const)
          if(fields.has(k))meter[k]=Number(fields.get(k))
        const wave={...tools.wave,shape}
        for(const k of ['hz','low','duty'] as const)if(fields.has('wave-'+k))wave[k]=Number(fields.get('wave-'+k))
        const next={...p,meter,tools:{...tools,wave},parts:p.parts.map(a=>a.type==='resistor'?{...a,ohms:Number(fields.get('r:'+a.id))}:
          fields.has('s:'+a.id)?{...a,setting:Number(fields.get('s:'+a.id))}:a)}
        try{
          prepareMeter(next,meter,active)
          if(!save(next))throw Error('Không thể áp dụng cấu hình.')
          edit(false);warn('')
        }catch(e){warn(message(e))}
      }}>
        <h2><Activity/>Nguồn DC ảo</h2>
        {number('volts','Điện áp (V)',0,24)}
        <label>Dạng sóng<select aria-label="Dạng sóng" value={shape} onChange={e=>shapeWave(e.target.value as typeof shape)}>
          <option value="dc">Một chiều</option><option value="square">Vuông</option><option value="sine">Sin</option><option value="triangle">Tam giác</option></select></label>
        {shape!=='dc'&&<>
          <label>Tần số (Hz)<input type="number" required step="any" min="0.1" max="100000" name="wave-hz" defaultValue={tools.wave.hz}/></label>
          <label>Mức thấp (V)<input type="number" required step="any" min="0" max="24" name="wave-low" defaultValue={tools.wave.low}/></label>
          {shape==='square'&&<label>Tỷ lệ cao (%)<input type="number" required step="any" min="1" max="99" name="wave-duty" defaultValue={tools.wave.duty}/></label>}
        </>}
        {pin('positive','Cực dương')}{pin('ground','Mốc 0 V')}{pin('probe','Đầu đo')}
        {!!resistors.length&&<h3>Điện trở trên bàn</h3>}
        {resistors.map(a=><label key={a.id}>{a.id} (Ω)<input required type="number" min="1" max="10000000" name={'r:'+a.id} defaultValue={a.ohms}/></label>)}
        {!!adjustable.length&&<h3>Điều kiện</h3>}
        {adjustable.map(a=>{
          const {label,min,max,initial}=settings[a.type]
          return <label key={a.id}>{label} · {a.id}<input required type="number" step="any" min={min} max={max} name={'s:'+a.id} defaultValue={a.setting??initial}/></label>
        })}
        {p.parts.filter(a=>Object.hasOwn(stateLabels,a.type)).map(a=><label key={a.id}>{stateLabels[a.type]} · {a.id}
          <input type="checkbox" checked={active.includes(a.id)} onChange={e=>press(e.target.checked?[...active,a.id]:active.filter(id=>id!==a.id))}/></label>)}
        <h3>Tải thử từ đầu đo về 0 V</h3>
        <label>Loại<select aria-label="Loại" value={load} onChange={e=>choose(e.target.value as Meter['load'])}>
          <option value="none">Không tải</option><option value="C">Tụ điện</option><option value="L">Cuộn cảm</option>
          <option value="diode">Diode thuận</option><option value="zener">Zener ngược</option></select></label>
        <div key={load+shape}>
          {load==='C'&&number('microfarads','Điện dung (µF)',.001,10000)}
          {load==='L'&&number('millihenry','Điện cảm (mH)',.001,10000)}
          {(load==='L'||load==='C'||timed||shape!=='dc')&&number('stepUs','Bước (µs)',1,1000000,'1',load===m.load?m.stepUs:load==='L'?2:load==='C'?50:m.stepUs)}
          {(load==='diode'||load==='zener')&&<>
            {number('threshold','Ngưỡng (V)',load==='zener'?.001:0,24)}
            {number('onOhms','Khi dẫn (Ω)',1,10000)}</>}
        </div>
        <button className="dc-primary" disabled={!ready}>Áp dụng và đo</button>
        <small>Thông số lý tưởng cho bài tập. Chưa xét nhiệt và công suất định mức. Cảnh báo dòng chỉ có ở linh kiện ghi rõ mã.</small>
      </form>
      <div>{notice&&<section role="alert">{notice}</section>}
        {error?<section role="alert">{error}</section>:!ready?<section>Hãy thêm điện trở, module chia áp hoặc chuyển mức trên bàn 3D.</section>:
        dirty||!p.meter?<section>Chọn các điểm nối rồi nhấn “Áp dụng và đo” để bắt đầu phép đo mới.</section>:
        <Readings key={JSON.stringify([p.meter,p.tools?.wave,p.tools?.loaded,resistors,adjustable,active])} p={p} m={p.meter} active={active} exportText={exportText} setChannels={setChannels} blow={(ids,text)=>{press([...active,...ids]);tell(text)}}/>}</div>
    </div>
  </div>
}

function Readings({p,m,active,exportText,setChannels,blow}:{setChannels:(channels:string[],loaded?:boolean)=>void,p:Lab,m:Meter,active:string[],exportText:Props['exportText'],blow:(ids:string[],text:string)=>void}){
  const result=useMemo(()=>{
    try{
      const circuit=prepareMeter(p,m,active)
      return {circuit,first:circuit.step()}
    }catch(e){return {error:message(e)}}
  },[p,m,active])
  const [running,run]=useState(false)
  const [enabled,power]=useState(true)
  const [history,set]=useState<Sample[]>([])
  const [error,warn]=useState('')
  const {circuit,first}=result
  const last=history.at(-1)??first
  useEffect(()=>{
    const ids=circuit&&first?circuit.blown(first):[]
    if(ids.length)blow(ids,ids.map(id=>id+' đứt ở '+fmt(Math.abs(first!.amps[id]))+' A').join(', ')+
      '. Tăng điện trở tải, bỏ chọn “Cầu chì đã đứt” rồi đo lại để thay cầu chì.')
  },[circuit,first,blow])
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
  const {probe,dynamic,node}=circuit
  const branches=circuit.branchesAt(last)
  const pins=terminals(p),channels=p.tools?.channels??[]
  const lamps=p.parts.filter(a=>a.type==='led-red')
  const warnings=circuit.warnings(last)
  const samples=[first,...history]
  const inductive=m.load==='L'
  const values=[0,...samples.map(s=>inductive?s.amps['@load']*1000:s.volts[probe])]
  const max=Math.max(...values),min=Math.min(...values)
  return <>
    {dynamic&&<section>
      <div className="dc-actions">
        <button className="dc-primary" disabled={full||!!error} onClick={()=>run(!running)}>{running?'Dừng':'Chạy'}</button>
        <button disabled={running||full||!!error} onClick={()=>advance(1)}>Một bước</button>
        <button disabled={running||full||!!error} onClick={()=>advance(999)}>Ghi đủ 1000 mẫu</button>
        <button disabled={full||!!error||!circuit.clampable} onClick={()=>power(!enabled)}>{enabled?'Kẹp về 0 V':'Cấp lại nguồn'}</button>
        <button onClick={()=>{run(false);set([]);power(true);warn('')}}>Đặt lại</button>
      </div>
      <small>Khởi đầu tụ ở 0 V, cuộn cảm ở 0 A · Δt = {m.stepUs} µs · {samples.length}/1000 bước {circuit.clampable&&<> · Bước tiếp theo dùng {enabled?m.volts:0} V</>}</small>
      {!error&&<>
        <h3>{inductive?'Dòng cuộn cảm (mA)':'Điện áp đầu đo (V)'} · {fmt(min)} → {fmt(max)}</h3>
        <svg className="dc-chart" viewBox="0 0 600 144" preserveAspectRatio="none" aria-label="Đáp ứng theo thời gian">
          <polyline stroke="#5de9bb" strokeWidth="2.5" fill="none" vectorEffect="non-scaling-stroke"
            points={values.map((y,i)=>i*600/samples.length+','+(136-128*(y-min)/(max-min||1))).join(' ')}/>
        </svg>
        <div className="dc-actions">0 µs <span>{last.us} µs</span></div>
      </>}
    </section>}
    {error?<section role="alert">{error}</section>:<>
      {!!warnings.length&&<section role="status">{warnings.map(text=><p key={text}>{text}</p>)}</section>}
      <section className="dc-values">
        <div>Đầu đo · {m.probe}<strong>{fmt(last.volts[probe])} V</strong></div>
        <div>Dòng nguồn<strong>{fmt(circuit.supplied(last)*1000)} mA</strong></div>
      </section>
      {!!lamps.length&&<section><h2>Đèn</h2>{lamps.map(({id})=>{
        const ma=(last.amps[id]??0)*1000
        return <div className="dc-actions" key={id}>{id}<b>{ma>.05?'Sáng · '+fmt(ma)+' mA':'Tắt'}</b></div>
      })}</section>}
      <Multimeter samples={samples} node={node} pins={pins} branches={branches} start={[m.probe,m.ground]}/>
      {dynamic&&<section><h2>Kênh đo</h2>
        <div className="dc-tools">
          <label>Thêm kênh<select value="" disabled={channels.length>=maxChannels} onChange={e=>setChannels([...channels,e.target.value])}>
            <option value="">Chọn chân</option>{pins.filter(id=>!channels.includes(id)).map(id=><option key={id}>{id}</option>)}</select></label>
          <label>Đầu dò 10 MΩ<input type="checkbox" checked={p.tools?.loaded??false} onChange={e=>setChannels(channels,e.target.checked)}/></label>
        </div>
        <div className="dc-channels">{channels.map(id=><button key={id} title={'Bỏ kênh '+id} onClick={()=>setChannels(channels.filter(x=>x!==id))}>{id} ×</button>)}</div>
        <small>Đầu dò lý tưởng không làm đổi mạch. Bật 10 MΩ để thấy ảnh hưởng của đầu dò thật ở mạch có điện trở lớn.</small>
      </section>}
      {dynamic&&!!channels.length&&samples.length>1&&<Scope samples={samples} node={node} channels={channels} high={m.volts||1} exportText={exportText}/>}
      <section>
        <h2>Điện áp nút</h2>
        {Object.entries(last.volts).map(([key,v])=><div className="dc-actions" key={key}>{key}<b>{fmt(v)} V</b></div>)}
        <h2>Dòng và công suất</h2>
        <table><thead><tr><th>Nhánh</th><th>Chiều dương</th><th>V</th><th>mA</th><th>mW</th></tr></thead>
          <tbody>{branches.map(e=><tr key={e.id}><td>{e.id}</td><td>{e.a} → {e.b}</td><td>{fmt(last.volts[e.a]-last.volts[e.b])}</td>
            <td>{fmt(last.amps[e.id]*1000)}</td><td>{fmt(last.watts[e.id]*1000)}</td></tr>)}</tbody></table>
        <p>Phần dư KCL lớn nhất · {last.residual.toExponential(2)} A</p>
        <button onClick={()=>exportText('dc-trace.json',JSON.stringify({meter:m,active,branches,samples},null,2))}><Download/>Tải dữ liệu JSON</button>
      </section>
    </>}
  </>
}
