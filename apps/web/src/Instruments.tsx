import {useMemo,useState} from 'react'
import {Download} from 'lucide-react'
import type {Branch,Sample} from '../../../packages/circuit/analog'
import {crossings,display,logicRow,measureChannel,meterRanges,ohmmeter,toCsv,voltmeter,voltsAt,type Mode} from '../../../packages/circuit/instruments'

const ink=['#5de9bb','#ffc857','#7db8ff','#ff8fa3','#c79bff','#8ee36b','#ff9f5a','#e6edf3']
const fmt=(v:number)=>String(+v.toPrecision(4))
const spans=[10,20,50,100,200,500,1000,2000,5000,10000,20000,50000,100000,200000,500000]
const span=(us:number)=>us>=1000?us/1000+' ms':us+' µs'
const ohms=(v:number)=>v>=1e6?fmt(v/1e6)+' MΩ':v>=1000?fmt(v/1000)+' kΩ':fmt(v)+' Ω'
type Props={samples:Sample[],node:(pin:string)=>string,channels:string[],pins:string[],branches:Branch[],high:number,
  exportText:(name:string,text:string)=>void}

export function Multimeter({samples,node,pins,branches,start}:Pick<Props,'samples'|'node'|'pins'|'branches'>&{start:[string,string]}){
  const [red,setRed]=useState(start[0]),[black,setBlack]=useState(start[1])
  const [mode,setMode]=useState<Mode>('DC'),[range,setRange]=useState(20)
  const value=useMemo(()=>{
    try{return mode==='Ω'?ohmmeter(branches,node,red,black):voltmeter(samples,node,red,black,mode)}catch{return undefined}
  },[mode,branches,node,red,black,samples])
  const shown=value===undefined?undefined:display(value,range)
  return <section aria-label="Đồng hồ vạn năng"><h2>Đồng hồ vạn năng</h2>
    <div className="dc-tools">
      <label>Que đỏ<select value={red} onChange={e=>setRed(e.target.value)}>{pins.map(id=><option key={id}>{id}</option>)}</select></label>
      <label>Que đen<select value={black} onChange={e=>setBlack(e.target.value)}>{pins.map(id=><option key={id}>{id}</option>)}</select></label>
      <label>Chế độ<select value={mode} onChange={e=>{const next=e.target.value as Mode;setMode(next);setRange(meterRanges[next][next==='Ω'?2:next==='DC'?2:1])}}>
        <option value="DC">V một chiều</option><option value="AC">V xoay chiều (hiệu dụng)</option><option value="Ω">Điện trở, đã ngắt nguồn</option></select></label>
      <label>Thang đo<select value={range} onChange={e=>setRange(Number(e.target.value))}>{meterRanges[mode].map(r=><option key={r} value={r}>{mode==='Ω'?ohms(r):r+' V'}</option>)}</select></label>
    </div>
    <output className="dc-lcd">{value===undefined?'Thả nổi':shown===undefined?'OL · vượt thang':mode==='Ω'?ohms(shown):fmt(shown)+' V'}</output>
  </section>
}

export function Scope({samples,node,channels,high,exportText}:Omit<Props,'pins'|'branches'>){
  const total=samples.length?samples.at(-1)!.us:0
  const [perDivision,setSpan]=useState(()=>spans.find(s=>s*10>=total)??spans.at(-1)!)
  const [scale,setScale]=useState(()=>[.05,.1,.2,.5,1,2,5].find(v=>v*8>=high*1.1)??5)
  const [source,setSource]=useState(''),[level,setLevel]=useState(+(high/2).toFixed(2)),[rising,setRising]=useState(true)
  const from=channels.includes(source)?source:channels[0]
  const hit=crossings(samples,node,from,level,rising)[0]
  const start=hit??0,width=perDivision*10
  const visible=samples.filter(s=>s.us>=start&&s.us<=start+width)
  // Like a bench scope, measure from the trigger on, not the start-up. Keep
  // the sample just before it so that the trigger edge itself counts.
  const measured=samples.slice(Math.max(0,samples.findIndex(s=>s.us>=start)-1))
  const clipped=channels.filter(pin=>visible.some(s=>{const v=voltsAt(s,node,pin);return v!==undefined&&(v>scale*7||v<-scale)}))
  const x=(us:number)=>(us-start)/width*600
  const line=(pin:string,y:(v:number)=>number)=>visible.flatMap(s=>{const v=voltsAt(s,node,pin);return v===undefined?[]:[x(s.us).toFixed(1)+','+y(v).toFixed(1)]}).join(' ')
  return <section aria-label="Máy hiện sóng"><h2>Máy hiện sóng</h2>
    <div className="dc-tools">
      <label>Thời gian/ô<select value={perDivision} onChange={e=>setSpan(Number(e.target.value))}>{spans.map(s=><option key={s} value={s}>{span(s)}</option>)}</select></label>
      <label>Điện áp/ô<select value={scale} onChange={e=>setScale(Number(e.target.value))}>{[.05,.1,.2,.5,1,2,5].map(v=><option key={v} value={v}>{v} V</option>)}</select></label>
      <label>Kênh trigger<select value={from} onChange={e=>setSource(e.target.value)}>{channels.map(id=><option key={id}>{id}</option>)}</select></label>
      <label>Mức trigger (V)<input type="number" step="any" value={level} onChange={e=>setLevel(Number(e.target.value))}/></label>
      <label>Cạnh<select value={rising?'up':'down'} onChange={e=>setRising(e.target.value==='up')}><option value="up">Lên</option><option value="down">Xuống</option></select></label>
    </div>
    <svg className="dc-scope" viewBox="0 0 600 240" role="img" aria-label={'Dạng sóng '+channels.join(', ')}>
      {Array.from({length:9},(_,i)=><path key={'x'+i} d={'M'+(i+1)*60+' 0V240'}/>)}{Array.from({length:7},(_,i)=><path key={'y'+i} d={'M0 '+(i+1)*30+'H600'}/>)}
      <path d="M0 210H600" className="zero"/>
      {channels.map((pin,i)=><polyline key={pin} stroke={ink[i]} points={line(pin,v=>Math.max(-2,Math.min(242,210-v/scale*30)))}/>)}
    </svg>
    <small>{hit===undefined?'Không có trigger, hiện từ đầu bản ghi':'Trigger tại '+fmt(hit)+' µs'} · {samples.length} mẫu, bước {samples.length>1?samples[1].us-samples[0].us:0} µs · 0 V ở ô thứ bảy</small>
    {!!clipped.length&&<p role="status">Vượt thang: {clipped.join(', ')}. Tăng Điện áp/ô.</p>}
    <table><thead><tr><th>Kênh</th><th>Thấp nhất</th><th>Cao nhất</th><th>Trung bình</th><th>Chu kỳ</th><th>Tỷ lệ cao</th></tr></thead>
      <tbody>{channels.map((pin,i)=>{
        const m=measureChannel(measured,node,pin)
        return <tr key={pin}><td><i style={{background:ink[i]}}/>{pin}</td>{m?<><td>{fmt(m.min)} V</td><td>{fmt(m.max)} V</td><td>{fmt(m.mean)} V</td>
          <td>{m.period?span(+m.period.toPrecision(4))+' · '+fmt(1e6/m.period)+' Hz':'—'}</td><td>{m.duty===undefined?'—':fmt(m.duty*100)+'%'}</td></>:<td colSpan={5}>Thả nổi</td>}</tr>
      })}</tbody></table>
    <h2>Phân tích logic</h2>
    <svg className="dc-scope" style={{aspectRatio:'600/'+channels.length*26}} viewBox={'0 0 600 '+channels.length*26} role="img" aria-label="Mức logic theo thời gian">
      {channels.map((pin,i)=>{
        const row=logicRow(samples,node,pin,high)
        let path='',last:number|undefined
        samples.forEach((s,k)=>{
          const v=row[k]
          if(s.us<start||s.us>start+width||v===undefined)return
          const y=i*26+(v?5:21)
          path+=(last===undefined?"M":"H")+(last===undefined?x(s.us).toFixed(1)+' '+y:x(s.us).toFixed(1)+(last===y?'':'V'+y))
          last=y
        })
        return <path key={pin} d={path||'M0 0'} className="trace" style={{stroke:ink[i]}}/>
      })}
    </svg>
    <small>Cao từ 70%, thấp dưới 30% của {fmt(high)} V. Thứ tự từ trên xuống: {channels.join(', ')}.</small>
    <p><button onClick={()=>exportText('scope.csv',toCsv(samples,node,channels,high))}><Download/>Tải CSV</button></p>
  </section>
}
