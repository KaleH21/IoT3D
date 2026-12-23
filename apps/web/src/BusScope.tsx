import {useState} from 'react'
import {busTrace,type Protocol} from '../../../packages/protocols/trace'

export function BusScope(){
  const [mode,select]=useState<Protocol>('I²C')
  const [byte,write]=useState(165)
  const [address,target]=useState(60)
  const {status,lines}=busTrace(mode,byte,address)
  return <details>
    <summary>Dạng sóng UART, SPI và I²C</summary>
    <p>Mẫu ghi một byte độc lập với hai bo. Trục ngang theo bước logic, không mô phỏng tốc độ truyền.</p>
    <div className="roomRow">
      <select aria-label="Giao thức" value={mode} onChange={e=>select(e.target.value as Protocol)}>
        <option>I²C</option><option>SPI</option><option>UART</option>
      </select>
      <label>Byte {byte}<input type="range" max="255" value={byte} onChange={e=>write(e.target.valueAsNumber)}/></label>
      {mode==='I²C'&&<label>Địa chỉ 0x{address.toString(16).toUpperCase()}
        <input type="range" max="127" value={address} onChange={e=>target(e.target.valueAsNumber)}/></label>}
      <strong>{status}</strong>
    </div>
    {Object.entries(lines).map(([label,bits])=><div key={label} className="roomRow">
      <b style={{width:50}}>{label}</b>
      <svg width="75%" height="36" viewBox={'0 0 '+bits.length*20+' 36'} preserveAspectRatio="none" aria-label={label+' '+bits.join('')}>
        <path d={bits.map((b,i)=>(i?'V':'M0 ')+(b?4:32)+'h20').join(' ')} fill="none" stroke="#007163" strokeWidth="2" vectorEffect="non-scaling-stroke"/>
      </svg>
    </div>)}
  </details>
}
