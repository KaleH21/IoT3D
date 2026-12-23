import {ExternalLink,X} from 'lucide-react'
import {bands} from '../../../packages/model/resistance'
import {PartIcon} from './PartIcon'
import notes from '../../../content/vi/components/notes.json'
import {virtualButton} from '../../../packages/model/lab'

export function Theory({type,ohms,close}:{type:string,ohms?:number,close:()=>void}) {
  const note=type===virtualButton?{
    title:'Nút nhấn ảo',concept:'Nguồn logic của IoTLab, dùng để học cách đọc đầu vào GPIO.',
    pins:'Nối GND về GND của ESP32 và OUT đến chân nhập, ví dụ GPIO34.',
    tryIt:'Khi chạy, bấm Nhấn nút để OUT lên 1, bấm Nhả nút để về 0. Đây là mô hình logic ảo.',
    sources:[]
  }:notes[type as keyof typeof notes]
  const value=ohms??330
  return <article className="theory">
    <div className="summary"><PartIcon type={type} ohms={value}/><strong>{note.title}{type==='resistor'?' · '+value+' Ω':''}</strong>
      <button title="Đóng lý thuyết" onClick={close}><X/></button></div>
    <p>{note.concept} {note.pins}</p>
    {type==='resistor'&&<div className="formula">
      {bands(value).map(s=>s.name).join(' · ')||'Không có mã màu 4–5 vòng chính xác.'}<br/>
      Dòng lý tưởng khi bật LED đỏ<br/>(3,3 − 2) V / {value} Ω ≈ {(1300/value).toLocaleString('vi-VN',{maximumFractionDigits:5})} mA
    </div>}
    <details><summary>Thử nghiệm và nguồn</summary>
      <p>{note.tryIt}</p>
      {note.sources.map(([title,url])=><a key={url} href={url} target="_blank" rel="noopener noreferrer">{title}<ExternalLink/></a>)}
    </details>
  </article>
}
