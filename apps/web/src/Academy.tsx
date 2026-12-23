import {useEffect,useRef,useState} from 'react'
import {lessons,makeLesson} from './lessons'
import {session} from './runtimeSession'
import {evaluator,type Result} from '../../../packages/learning-engine/grade'
import {pack,type Conditions,type Instruments} from '../../../packages/learning-engine/devices'
import {circuit} from '../../../packages/circuit/digital'
import {tactileButton,type Lab,type LessonId} from '../../../packages/model/lab'
import {matchesPart} from './catalog'
import './academy.css'

function explain(message:string){
  const line=message.match(/File "<stdin>", line (\d+)/)?.[1]
  const detail=message.trim().split('\n').at(-1)?.replace(/^(?:\w*Error: )+/,'')
  return line&&detail?'Dòng '+line+' · '+detail:message
}
const storageKey=(id:string,lesson:LessonId)=>'iotlab.progress.v1.'+id+'.'+lesson
type Progress={attempts:number,completed:boolean,last?:Result,previousError?:string}
export function progress(id:string,lesson:LessonId):Progress{
  try{
    const value=JSON.parse(localStorage.getItem(storageKey(id,lesson))||'null')
    if(value&&Number.isSafeInteger(value.attempts)&&typeof value.completed==='boolean'&&typeof value.last?.reason==='string'&&
      typeof value.last.pass==='boolean'&&Array.isArray(value.last.observations)&&value.last.observations.every((v:unknown)=>typeof v==='string')&&
      (!value.previousError||typeof value.previousError==='string'))return value
  }catch{/* Reading storage is optional. */}
  return {attempts:0,completed:false}
}

export function Courses({open,disabled}:{open:(id:LessonId,empty:boolean)=>void,disabled:boolean}){
  const [search,filter]=useState('')
  const ids=(Object.keys(lessons) as LessonId[]).filter(id=>matchesPart(search,lessons[id].title+' '+lessons[id].goal))
  return <section className="courses">
    <div className="projectsSection"><h2>Học viện · 5 bài thực hành</h2>
      <input type="search" placeholder="Tìm bài học" aria-label="Tìm bài học" value={search} onChange={e=>filter(e.target.value)}/>
    </div>
    <div className="courseGrid">{ids.map(id=><article key={id} data-lesson={id}>
      <small>Bài 0{Object.keys(lessons).indexOf(id)+1}</small>
      <strong>{lessons[id].title}</strong><p>{lessons[id].goal}</p>
      <div><button disabled={disabled} onClick={()=>open(id,false)}>Mở mẫu</button>
        <button disabled={disabled} onClick={()=>open(id,true)}>Tự lắp</button></div>
    </article>)}</div>
    {!ids.length&&<p>Không tìm thấy bài phù hợp.</p>}
  </section>
}

type Props={design:Lab,id:string,lesson:LessonId,busy:boolean,names:Record<string,string>,stop:()=>void}
export function Lesson({design,id,lesson,busy,names,stop}:Props){
  const spec=lessons[lesson],reference=makeLesson(lesson)
  const [history,record]=useState(()=>progress(id,lesson))
  const [running,set]=useState(false)
  const [warning,warn]=useState('')
  const [hint,show]=useState(0)
  const cancel=useRef<()=>void>(()=>{})
  useEffect(()=>{
    set(false)
    return ()=>cancel.current()
  },[design,busy])
  function grade(){
    warn('')
    if(!design.program.source.trim()){warn('Nhập chương trình trước khi chấm.');return}
    stop()
    set(true)
    let closed=false
    let vm:ReturnType<typeof session>|undefined
    const timeout=window.setTimeout(()=>finish({pass:false,reason:'Hết thời gian chấm. Kiểm tra vòng lặp và lệnh chờ.',observations:[]}),30000)
    cancel.current=()=>{closed=true;vm?.close();window.clearTimeout(timeout)}
    function finish(last:Result){
      if(closed)return
      cancel.current()
      set(false)
      const next={attempts:history.attempts+1,completed:history.completed||last.pass,last,
        previousError:last.pass?history.previousError:last.reason}
      record(next)
      try{localStorage.setItem(storageKey(id,lesson),JSON.stringify(next))}
      catch{warn('Không lưu được tiến độ. Hãy kiểm tra dung lượng trình duyệt.')}
    }
    const fail=(reason:string)=>finish({pass:false,reason:explain(reason),observations:[]})
    const run=(variant:0|1)=>{
      const trial={lesson,variant}
      const evaluate=evaluator(trial)
      try{
        const errors=circuit(design).errors
        if(errors.length)return fail(errors[0])
        if(lesson==='button'&&!design.parts.some(a=>a.type===tactileButton))return fail('Hãy thêm nút bốn chân Omron B3F-1000.')
        if(['blink','button','street'].includes(lesson)&&design.parts.filter(a=>a.type==='led-red').length!==1)
          return fail('Bài này cần một LED đỏ và điện trở nối tiếp.')
        vm=session(design,100,msg=>{
          if(closed)return
          if(msg.kind==='error')return fail(msg.text)
          if(msg.kind==='done')return fail('Chương trình dừng trước khi đủ mẫu. Hãy lặp lại thao tác.')
          if(msg.kind!=='frame')return
          const result=evaluate(msg)
          if(!result)return
          if(result.pass&&variant===0&&lesson!=='blink'){
            vm?.close()
            run(1)
          }else finish(result)
        },trial)
      }catch(e){fail(String(e))}
    }
    run(0)
  }
  return <article className="lesson">
    <strong>{spec.title}</strong><p>{spec.goal}</p>
    <button className="check" disabled={busy||running} onClick={grade}>{running?'Đang chấm…':'Chấm bài'}</button>
    {running&&<button onClick={()=>{cancel.current();set(false)}}>Hủy chấm</button>}
    {busy&&<small>Dừng mô phỏng để chấm bài.</small>}
    {warning&&<p role="alert">{warning}</p>}
    {history.last&&<div className="grade" data-pass={history.last.pass} aria-live="polite">
      <b>{history.last.pass?'Đạt':'Thử lại'} · Lượt {history.attempts}</b>
      <p>{history.last.reason}</p>
      <details><summary>Xem lại lần chấm</summary>
        {!history.last.pass&&<p>{spec.hints[0]} {spec.hints[1]}</p>}{history.last.observations.map((row,i)=><div key={i}>{row}</div>)}
        {history.last.pass&&history.previousError&&<p>Lỗi gần nhất · {history.previousError}</p>}</details>
    </div>}
    <details open><summary>Lắp mạch · {reference.parts.length} linh kiện</summary>
      <p>Thêm từng linh kiện từ kho. Trong Kết nối, chọn hai đầu theo danh sách dưới đây. Thay mã mẫu bằng mã trên bàn của bạn.</p>
      {reference.parts.map(a=><div key={a.id}><b>{a.id}</b> · {names[a.type]} {a.ohms?a.ohms+' Ω':''}</div>)}
      <ol>{[...reference.insertions,...reference.wires.map(w=>[w.from,w.to])].map(([a,b])=><li key={a}>{a} → {b}</li>)}</ol>
    </details>
    <p>{spec.predict}</p>
    {spec.hints.slice(0,hint).map(text=><p key={text}>{text}</p>)}
    {hint<3&&<button onClick={()=>show(hint+1)}>Gợi ý {hint+1}/3</button>}
    <details><summary>Lời giải và thử sai</summary><p>{spec.answer}</p><p>{spec.tryIt}</p>
      <code>{design.program.language==='c'?spec.c:spec.source}</code><a href={spec.url} target="_blank" rel="noreferrer">Đọc tài liệu tham khảo</a></details>
    <small>Chỉ chạy mã bạn tin cậy. Có sẵn MicroPython và C. Các API cảm biến chỉ mô phỏng chức năng, chưa hỗ trợ sketch Arduino. Kết quả thuộc từng dự án.</small>
  </article>
}

export function Environment({design,env,change,values}:{design:Lab,env:Conditions,change:(e:Conditions,n:number)=>void,values?:Instruments}){
  const has=(family:string)=>design.parts.some(a=>a.type==='lab-'+family)
  const inputs=design.parts.filter(p=>p.type==='lab-ldr'||p.type==='lab-potentiometer')
  function slider(key:keyof Conditions,title:string,max:number,unit:string){
    return <label>{title} · {key==='distance'&&!env.distance?'Mất echo':env[key]+unit}
      <input type="range" aria-label={title} min={0} max={max} step={key==='dial'?10:1} value={env[key]} onChange={e=>{
        const next={...env,[key]:+e.target.value}
        change(next,pack(next))
      }}/></label>
  }
  return <div className="lessonEnv">
    <strong>Môi trường ảo</strong>
    {has('ldr')&&slider('light',has('potentiometer')?'Ánh sáng':'Ánh sáng / núm',100,'%')}
    {has('potentiometer')&&slider('dial','Núm biến trở',100,'%')}
    {(has('dht22')||has('dht11'))&&<>{slider('temperature','Nhiệt độ',50,' °C')}{slider('humidity','Độ ẩm',100,'%')}</>}
    {has('dht11')&&<small>DHT11 · 20–90 %RH · Đọc cách nhau trên 2 giây.</small>}
    {has('hc-sr04')&&slider('distance','Khoảng cách',200,' cm')}
    <output>{inputs.length>1?inputs.map(p=>
      <div key={p.id}>{p.type==='lab-ldr'?'LDR':'Biến trở'} · {p.id} · ADC {values?.byPart?.[p.id]?.adc??'—'}</div>
    ):values?.adc!=null&&'ADC '+values.adc}
      {values?.screen!=null&&'OLED '+Math.floor(values.screen/1000)+' °C · '+values.screen%1000+'%'}
      {values?.angle!=null&&'Servo '+values.angle+'°'}
      {values?.tone!=null&&' · '+values.tone+' Hz'}
      {values?.relay!=null&&(values.relay?' · Relay đóng':' · Relay mở')}</output>
    <small>V và G là cổng nguồn của bộ chuyển đổi ảo. Không dùng sơ đồ này để đấu thiết bị thật.</small>
  </div>
}
