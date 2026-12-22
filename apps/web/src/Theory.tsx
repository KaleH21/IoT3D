import {ExternalLink,X} from 'lucide-react'
import {bands} from '../../../packages/model/resistance'
import {PartIcon} from './PartIcon'
import notes from '../../../content/vi/components/notes.json'

export function Theory({type,ohms,close}:{type:string,ohms?:number,close:()=>void}) {
  const note=notes[type as keyof typeof notes]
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
