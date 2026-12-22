import {useEffect,useRef,useState} from 'react'
import {bands} from '../../../packages/model/resistance'
import {PartIcon} from './PartIcon'

export function Ohms({initial,apply,close}:{initial:number,apply:(ohms:number)=>void,close:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null)
  const [raw,set]=useState(String(initial))
  const ohms=Number(raw)
  const strips=bands(ohms)
  const valid=/^\d+$/.test(raw)&&ohms>=1&&ohms<=1e7
  useEffect(()=>{
    ref.current?.showModal()
    ref.current?.querySelector('input')?.select()
  },[])
  return <dialog ref={ref} onCancel={close} aria-labelledby="res-heading">
    <form onSubmit={e=>{e.preventDefault();if(valid)apply(ohms)}}>
      <h2 id="res-heading">Giá trị điện trở</h2>
      <PartIcon type="resistor" ohms={ohms}/>
      <label><input inputMode="numeric" maxLength={8} value={raw} aria-label="Điện trở (Ω)" onChange={e=>set(e.target.value)}/> Ω</label>
      <p aria-live="polite">{!valid?'Nhập số nguyên từ 1 đến 10.000.000 Ω.':strips.length?strips.map(s=>s.name).join(' · '):'Giá trị này cần hơn 3 chữ số có nghĩa. Giữ đúng số Ω và hiển thị thân trơn.'}</p>
      <footer><button type="button" onClick={close}>Hủy</button><button type="submit" className="run" disabled={!valid}>Áp dụng</button></footer>
    </form>
  </dialog>
}
