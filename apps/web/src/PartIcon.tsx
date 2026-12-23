import {referencePhoto} from './photos'
import {moduleFor} from '../../../packages/catalog/training'
import {hardware,hardwareFor} from '../../../packages/catalog/hardware'
import {board,plate,tactileButton,virtualButton} from '../../../packages/model/lab'
import {bands} from '../../../packages/model/resistance'
import {useId} from 'react'
const tint:Record<string,string>={'usb-supply':'#164a9c','level-shifter':'#c4161d','voltage-divider-module':'#1d2025',
  'breadboard-full':'#f4f0e6','switch-spdt':'#2a2c30','reed-switch':'#9fd3c4',fuse:'#dfeceb','capacitor-ceramic':'#2b2d33','capacitor-electrolytic':'#1d1e23',
  inductor:'#26282e','thermistor-ntc':'#2c2f35','photoresistor-module':'#15171b',trimmer:'#1f63b5','diode-1n4148':'#d0622b',
  'diode-1n4007':'#1b1c20',zener:'#33353b','bridge-rectifier':'#1d1e22',
  'npn-2n2222':'#1b1c1f','pnp-2n3906':'#33363c','nmos-logic':'#1b1c1f',pmos:'#33363c',pc817:'#1b1c1f','battery-aa':'#c47a45',
  'battery-18650':'#2f8f5b','battery-lipo':'#c9cdd1','ldo-3v3':'#26282c',lm2596:'#173a7a','boost-converter':'#17191d',ads1115:'#123f8c'}
// Plan view from the catalogued body and terminal coordinates.
function Outline({part}:{part:typeof hardware[number]}){
  const [w,d]=part.body,turned=d>w
  const long=Math.max(turned?d:w,part.leads?part.leads.gap*2.54+2:0)
  const scale=Math.min(66/long,44/(turned?w:d))
  return <g transform={'translate(40 30) scale('+scale+')'+(turned?' rotate(90)':'')}>
    {part.leads&&<path d={'M'+-part.leads.gap*1.27+' 0H'+part.leads.gap*1.27} stroke="#9aa3ab" strokeWidth={2/scale}/>}
    <rect x={-w/2} y={-d/2} width={w} height={d} rx={Math.min(w,d)*.08} fill={tint[part.family]??'#1b1c1f'} stroke="#59646e" strokeWidth={1/scale}/>
    {part.family==='breadboard-full'&&<path d={'M0 '+-d/2+'V'+d/2} stroke="#bdb7a9" strokeWidth={3}/>}
    {(part.family==='zener'||part.family.startsWith('diode-'))&&<rect x={w/2-1.15} y={-d/2} width={.55} height={d} fill="#e3e6e9"/>}
    {part.plug===3.2&&<circle cy={-d/2} r={1.1} fill="#59646e"/>}
    {part.family==='fuse'&&[-1,1].map(s=><rect key={s} x={s*7.45-2.55} y={-2.6} width={5.1} height={5.2} fill="#b8c0c6"/>)}
    {Object.entries(part.at).map(([id,[x,,z]])=><circle key={id} cx={x} cy={z} r={Math.min(1,2.2/scale)} fill="#e8ae48" stroke="#4a3a17" strokeWidth={.5/scale}/>)}
  </g>
}
export function PartIcon({type,ohms=330}:{type:string,ohms?:number}) {
  const id=useId()
  const photo=referencePhoto(type,ohms)
  if(photo)return <img className="partIcon" style={{objectFit:'contain',pointerEvents:'none'}} draggable={false} src={photo.src} alt=""/>
  const fill=(name:string)=>'url(#'+id+name+')'
  return <svg aria-hidden="true" viewBox="0 0 80 60" className="partIcon">
    <defs>
      <linearGradient id={id+'steel'} x2="70%" y2="100%">
        <stop stopColor="#8b949b"/><stop offset=".42" stopColor="#eff3f4"/><stop offset="1" stopColor="#8c939b"/>
      </linearGradient>
      <linearGradient id={id+'body'} x2="0" y2="100%">
        <stop stopColor="#a26239"/><stop offset=".28" stopColor="#ffdfae"/><stop offset=".64" stopColor="#e1af75"/><stop offset="1" stopColor="#93603b"/>
      </linearGradient>
      <radialGradient id={id+'glass'} cx="32%" cy="27%" r="80%">
        <stop stopColor="#ffafa5"/><stop offset=".27" stopColor="#ff3029"/><stop offset=".85" stopColor="#b4020e"/><stop offset="1" stopColor="#ed1b28"/>
      </radialGradient>
    </defs>
    {type==='lab-dht11'?<g>
      {[-1.5,-.5,.5,1.5].map(n=><path key={n} d={'M'+(40+n*6)+' 37v19'} stroke="#aab5be" strokeWidth="1.5"/>)}
      <rect x="26" y="3" width="28" height="36" rx="2" fill="#079fc9"/>
      {[-1,0,1].map(n=><path key={n} d={'M'+(40+n*6)+' 4v28'} stroke="#114f68" strokeWidth="3" strokeDasharray="3 2"/>)}
    </g>:hardwareFor(type)?<Outline part={hardwareFor(type)!}/>:moduleFor(type)?<g>
      <rect x="12" y="10" width="56" height="37" rx="5" fill="#146861"/>
      <rect x="17" y="15" width="46" height="23" rx="3" fill="#123449"/>
      <text x="40" y="30" textAnchor="middle" fontSize="9" fontWeight="700" fill="#bdfbee">{type.slice(4,12).toUpperCase()}</text>
      {moduleFor(type)!.pins.map((p,i,list)=><path key={p.id} d={'M'+(40+8*(i-(list.length-1)/2))+' 41v13'} stroke="#dca54a" strokeWidth="4"/>)}
    </g>:type===board?<g transform="translate(40 30) rotate(-30) skewX(13) scale(1 .85)">
      <rect x="-30" y="-18" width="60" height="38" fill="#111921" rx="3"/>
      <rect x="-30" y="-19" width="60" height="36" fill="#30363d" rx="3"/>
      <path strokeDasharray="1.7 1.3" strokeWidth="3" stroke="#ebbd61" d="M-27 -16H27M-27 14H27M-20 -10V8"/>
      <rect x="-17" y="-12" width="21" height="22" rx="1" fill={fill('steel')}/>
      <text fontSize="4.6" fontWeight="bold" fill="#555e66" x="-14" y="0">ESP32</text>
      <path stroke="#9199a5" d="M-15 -9H1M-15 6H0"/>
      <path stroke="#f7bf47" fill="none" d="M-18 -10H-27V-7H-21V-4H-27V-1H-21V2H-27V5H-21V9H-18"/>
      <rect x="8" y="-6" width="9" height="9" fill="#141819"/>
      <path stroke="#b3bbbf" strokeWidth="5" d="M9 9H14M22 9H26M22 -10H26"/>
      <rect x="22" y="-6" width="11" height="10" fill={fill('steel')} rx="1"/>
      <path stroke="#333" strokeWidth="1.5" d="M32 -5V3M11 -8H14M10 6H12"/>
      <circle cx="24" cy="-10" r="1.8"/><circle cx="24" cy="9" r="1.8"/>
    </g>:type===plate?<g transform="translate(40 30) rotate(-25) skewX(16) scale(1 .84)">
      <rect x="-29" y="-20" width="58" height="46" fill="#c6c4bc" rx="3"/>
      <rect x="-29" y="-22" width="58" height="42" fill="#f9f6ee" stroke="#e0dcd1" rx="2"/>
      <path strokeWidth="3" stroke="#d6d2c8" d="M-29 -1H29"/>
      {Array.from({length:10},(_,i)=><path key={i} d={'M-25 '+(-18+i*3.3+(i>4?4:0))+'H26'} stroke="#767676" strokeDasharray="1.4 1.7" strokeWidth="1.5"/>)}
    </g>:type===tactileButton?<g>
      <path stroke="#82929d" strokeWidth="5" d="M12 19H68M12 45H68"/>
      <rect x="20" y="12" width="40" height="40" rx="5" fill="#c9d2d8" stroke="#354550" strokeWidth="3"/>
      <circle cx="40" cy="32" r="12" fill="#23343f"/>
    </g>:type===virtualButton?<g>
      <rect x="12" y="28" width="56" height="14" rx="4" fill="#194d54"/>
      <path stroke="#e8ae48" strokeWidth="4" d="M8 35H25M55 35H72"/>
      <rect x="25" y="21" width="30" height="18" rx="3" fill="#262d34"/>
      <circle cx="40" cy="26" r="8" fill="#ea8a33"/>
    </g>:type==='led-red'?<g>
      <path stroke="#9ba3af" strokeWidth="2.8" d="M35 30V56M45 30V51"/>
      <ellipse fill="#ac0911" cx="40" cy="32" rx="16" ry="5"/>
      <path fill={fill('glass')} d="M27 32V20a13 13 0 0 1 26 0V32Q40 37 27 32"/>
      <path stroke="#ffafa1" fill="none" opacity=".6" d="M29 21V31Q40 35 51 31M35 33V23H43L45 26V33"/>
      <ellipse fill="#fff" cx="34" cy="17" rx="3" ry="5"/>
    </g>:<g>
      <path stroke="#93999c" fill="none" strokeWidth="3" d="M7 46V31Q7 24 14 24H66Q73 24 73 31V46"/>
      <path fill={fill('body')} d="M15 25Q15 10 26 14Q40 16 54 14Q65 10 65 25Q65 39 54 35Q40 33 26 35Q15 39 15 25"/>
      {bands(ohms).map(({color},i,all)=><rect key={i} x={22+i*30/(all.length-1)+(i===all.length-1?3:0)} y="14" width="4" height="21" fill={color}/>)}
      <path stroke="#ffffff75" strokeWidth="3" d="M20 19H59"/>
    </g>}
  </svg>
}
