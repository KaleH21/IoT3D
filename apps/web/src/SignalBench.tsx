import {Fan} from './Fan'
import {useState} from 'react'
import {environment,loads,output,sample,sensors,type Bench,type Load,type Sensor} from '../../../packages/model/bench'
import './signals.css'
import {greenhouse,topic} from '../../../packages/protocols/greenhouse'

type Props={design:Bench,save:(b:Bench)=>void,close:()=>void,saved:string}
const inputs=Object.keys(sensors) as Sensor[]
const outputs=Object.keys(loads) as Load[]
export default function SignalBench({design:b,save,close,saved}:Props){
  const [e,set]=useState(environment)
  const [fan,latch]=useState(false)
  const [room]=useState(greenhouse)
  const [received,receive]=useState<number|undefined>(()=>b.inputs.includes('weather')?room.transmit(e.weather,e.network):undefined)
  const [search,query]=useState('')
  const normalize=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d')
  function transmit(design:Bench,next:typeof e,previous=fan){
    const value=design.inputs.includes('weather')&&next.power?room.transmit(next.weather,next.network):undefined
    receive(value)
    latch(value!==undefined&&!!output(design,'fan',{...next,weather:value},previous).level)
  }
  function change(next:typeof e){
    set(next)
    transmit(b,next)
  }
  function edit(next:Bench){
    save(next)
    transmit(next,e)
  }
  function source(s:Sensor){
    const next=structuredClone(b)
    if(next.inputs.includes(s)){
      next.inputs=next.inputs.filter(key=>key!==s)
      for(const k of outputs)if(next.links[k]===s)next.links[k]=''
    }else next.inputs.push(s)
    edit(next)
  }
  function load(k:Load){
    const next=structuredClone(b)
    if(k in next.links)delete next.links[k]
    else next.links[k]=''
    edit(next)
  }
  return <div className="signals">
    <div className="signalbar">
      <button onClick={close}>← Bàn điện</button><strong>Bàn thử tín hiệu</strong><span>{saved}</span>
      <button onClick={()=>change({...e,power:!e.power})}>{e.power?'Tắt nguồn':'Bật nguồn'}</button>
      <button onClick={()=>change({...e,network:!e.network})}>{e.network?'Ngắt mạng':'Nối lại mạng'}</button>
      <button onClick={()=>{room.history.length=0;const next=environment();set(next);transmit(b,next,false)}}>Đặt lại môi trường</button>
    </div>
    <p>Chọn đầu vào và đầu ra rồi nối tín hiệu trong từng ô. Thử LDR → LED RGB hoặc DHT22 → OLED và quạt. Bấm lại linh kiện để tháo.</p>
    <div className="signalgrid">
      <div>
        <h3>Kho mô phỏng chức năng</h3>
        <input type="search" placeholder="Tìm tên hoặc mã" value={search} onChange={ev=>query(ev.target.value)}/>
        {inputs.filter(s=>normalize(sensors[s]+' '+s).includes(normalize(search))).map(s=><button key={s} aria-pressed={b.inputs.includes(s)} onClick={()=>source(s)}>{b.inputs.includes(s)?'✓':'+'} {sensors[s]}</button>)}
        <hr/>
        {outputs.filter(k=>normalize(loads[k]+' '+k).includes(normalize(search))).map(k=><button key={k} aria-pressed={k in b.links} onClick={()=>load(k)}>{k in b.links?'✓':'+'} {loads[k]}</button>)}
      </div>
      <div>
        <h3>Đầu vào · Môi trường</h3>
        {b.inputs.map(s=><div className="instrument" key={s}>
          <b>{sensors[s]}</b><p>{e.power?sample(s,e).text:'Mất nguồn'}</p>
          {s==='button'?<button aria-pressed={e.button} onClick={()=>change({...e,button:!e.button})}>{e.button?'Nhả nút':'Nhấn nút'}</button>:
            <input aria-label={sensors[s]} type="range" min="0" max={s==='distance'?200:s==='weather'?50:100} value={e[s]} onChange={ev=>change({...e,[s]:+ev.target.value})}/>}
          {s==='weather'&&<input aria-label="Độ ẩm" type="range" value={e.humidity} onChange={ev=>change({...e,humidity:+ev.target.value})}/>}
        </div>)}
        <label>Ngưỡng bật · {b.threshold*2}% tín hiệu hoặc {b.threshold} °C cho quạt
          <input type="range" min="10" max="45" value={b.threshold} onChange={ev=>edit({...b,threshold:+ev.target.value})}/>
        </label>
        <p>Ánh sáng và khoảng cách càng nhỏ thì tín hiệu càng cao. Quạt nhận nhiệt độ qua mạng ảo và tắt khi nhiệt độ thấp hơn ngưỡng 2 °C.</p>
      </div>
      <div>
        <h3>Đầu ra · Nối tín hiệu</h3>
        {outputs.filter(k=>k in b.links).map(k=>{
          const result=output(b,k,k==='fan'?{...e,network:received!==undefined,weather:received??0}:e,fan)
          return <div key={k} className="instrument">
            <b>{loads[k]}</b>
            <select aria-label={'Nguồn cho '+loads[k]} value={b.links[k]} onChange={ev=>edit({...b,links:{...b.links,[k]:ev.target.value as Sensor|''}})}>
              <option value="">Chưa nối</option>
              {b.inputs.map(s=><option key={s} value={s}>{sensors[s]}</option>)}
            </select>
            <output>{result.text}</output>
            {k==='fan'&&<Fan running={!!result.level}/>}
            {k==='servo'&&<meter min="0" max="1" value={result.level}/>}
            {k==='rgb'&&<i style={{background:result.level?'#ff4242':'#89979a'}}/>}
          </div>
        })}
        {b.inputs.includes('weather')&&<div className="instrument">
          <b>Bản tin nội bộ · {topic}</b>
          <p>Mới nhất trước · {room.history.join(' / ')||'Chưa nhận'} °C</p>
        </div>}
      </div>
    </div>
    <p>Liên kết logic ảo, chưa đấu chân hay chạy code ESP32. Các giá trị minh họa không mô tả giới hạn phần cứng. LED dùng kênh đỏ, còi hiển thị tần số. Bản tin chỉ truyền nội bộ khi thay đổi thiết lập. Dự án lưu liên kết và ngưỡng.</p>
  </div>
}
