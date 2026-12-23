import {analyze,AnalogFault,type Network,type Sample} from './analog.ts'

export type Drive={us:number,sequence:number} & (
  |{rail:string,volts:number}
  |{contact:string,closed:boolean}
)

// The drive at t applies to [t, next). A sample at the right edge is
// evaluated just before the next transition. A contact controls a series
// resistor path, without a leakage term or a guessed switch resistance.
export function* transient(net:Network,stepUs:number,endUs:number,events:Drive[]=[]){
  if(!Number.isSafeInteger(stepUs)||stepUs<=0||stepUs>1e9||
     !Number.isSafeInteger(endUs)||endUs<=0||events.length>4096||Math.ceil(endUs/stepUs)>100000)
    throw new AnalogFault('LIMIT','Kiểm tra bước, thời lượng và số sự kiện.')
  const queue=[...events].sort((a,b)=>a.us-b.us||a.sequence-b.sequence)
  const rails=net.rails.map(r=>({...r}))
  const paths=new Set(net.branches.filter(e=>e.kind==='R').map(e=>e.id))
  const open=new Set<string>()
  for(const [i,e] of queue.entries()){
    if(!Number.isSafeInteger(e.us)||e.us<0||e.us>=endUs||!Number.isSafeInteger(e.sequence)||e.sequence<0||
        (i>0&&e.us===queue[i-1].us&&e.sequence===queue[i-1].sequence))
      throw new AnalogFault('EVENT','Thời điểm hoặc thứ tự sự kiện không hợp lệ.')
    if('rail' in e){
      if(!Number.isFinite(e.volts)||rails.filter(r=>r.node===e.rail).length!==1)
        throw new AnalogFault('SOURCE','Sự kiện cần một nguồn xác định.')
    }else if(!paths.has(e.contact)||typeof e.closed!=='boolean')
      throw new AnalogFault('CONTACT','Chỉ đóng cắt được đường điện trở đã khai báo.')
  }
  let cursor=0,us=0,previous:Sample|undefined
  while(us<endUs){
    while(queue[cursor]?.us===us){
      const e=queue[cursor++]
      if('rail' in e)rails.find(r=>r.node===e.rail)!.volts=e.volts
      else if(e.closed)open.delete(e.contact)
      else open.add(e.contact)
    }
    const next=Math.min(us+stepUs,queue[cursor]?.us??endUs,endUs)
    const branches=net.branches.filter(e=>!open.has(e.id))
    previous=analyze({ground:net.ground,rails,branches},next-us,previous)
    us=next
    yield previous
  }
}
