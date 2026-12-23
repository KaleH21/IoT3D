import {analyze,type Branch,type Sample} from './analog.ts'
import {reachable} from './settle.ts'

// Instruments only read solved samples. Changing a scale never touches them.
export type Node=(pin:string)=>string
export const voltsAt=(s:Sample,node:Node,pin:string)=>s.volts[node(pin)]

// Interpolated crossing times in µs of one channel.
export function crossings(samples:Sample[],node:Node,pin:string,level:number,rising:boolean){
  const times:number[]=[]
  for(let i=1;i<samples.length;i++){
    const a=voltsAt(samples[i-1],node,pin),b=voltsAt(samples[i],node,pin)
    if(a===undefined||b===undefined)continue
    if(rising?a<level&&b>=level:a>level&&b<=level)times.push(samples[i-1].us+(samples[i].us-samples[i-1].us)*(level-a)/(b-a))
  }
  return times
}
export function measureChannel(samples:Sample[],node:Node,pin:string){
  const values=samples.map(s=>voltsAt(s,node,pin)).filter(v=>v!==undefined)
  if(!values.length)return
  const min=Math.min(...values),max=Math.max(...values),mean=values.reduce((a,b)=>a+b,0)/values.length
  const middle=(min+max)/2,up=crossings(samples,node,pin,middle,true),down=crossings(samples,node,pin,middle,false)
  const swing=max-min>1e-3&&up.length>1
  const period=swing?(up.at(-1)!-up[0])/(up.length-1):undefined
  const fall=swing?down.find(t=>t>up[0]):undefined
  return {min,max,mean,period,duty:period&&fall!==undefined?(fall-up[0])/period:undefined}
}

// Digital view: hysteresis between 30% and 70% of the chosen logic supply.
export function logicRow(samples:Sample[],node:Node,pin:string,supply:number):(0|1|undefined)[]{
  let last:0|1|undefined
  return samples.map(s=>{
    const v=voltsAt(s,node,pin)
    if(v===undefined)return last=undefined
    return last=v>=.7*supply?1:v<=.3*supply?0:last
  })
}

export type Mode='DC'|'AC'|'Ω'
export const meterRanges:Record<Mode,number[]>={DC:[.2,2,20,200],AC:[2,20,200],'Ω':[200,2000,20000,200000,2000000]}
// A 2000-count display: undefined means over range.
export const display=(value:number,range:number)=>Math.abs(value)>=range?undefined:Math.round(value/range*2000)*range/2000
export function voltmeter(samples:Sample[],node:Node,red:string,black:string,mode:'DC'|'AC'){
  const values=samples.map(s=>{
    const a=voltsAt(s,node,red),b=voltsAt(s,node,black)
    return a===undefined||b===undefined?undefined:a-b
  }).filter(v=>v!==undefined)
  if(!values.length)return
  if(mode==='DC'&&samples.length===1)return values[0]
  const mean=values.reduce((a,b)=>a+b,0)/values.length
  return mode==='DC'?mean:Math.sqrt(values.reduce((sum,v)=>sum+(v-mean)**2,0)/values.length)
}
// Supplies off, 1 mV test through 1 kΩ, too small to open a junction.
export function ohmmeter(branches:Branch[],node:Node,red:string,black:string){
  const a=node(red),b=node(black)
  if(a===b)return 0
  const passive=branches.filter(e=>['R','diode','L'].includes(e.kind)).map((e):Branch=>e.kind==='L'?{...e,kind:'R',value:1e-3}:e)
  const net:Branch[]=reachable([...passive,{kind:'R',id:'@test',a:'@source',b:a,value:1000}],[b,'@source'])
  const s=analyze({ground:b,rails:[{node:'@source',volts:1e-3}],branches:net})
  const amps=s.amps['@test']
  return Math.abs(amps)<1e-13?Infinity:s.volts[a]/amps
}

export function toCsv(samples:Sample[],node:Node,channels:string[],supply:number){
  const rows=channels.map(pin=>logicRow(samples,node,pin,supply))
  return ['us',...channels.map(pin=>pin+' V'),...channels.map(pin=>pin+' logic')].join(',')+'\r\n'+samples.map((s,i)=>
    [s.us,...channels.map(pin=>voltsAt(s,node,pin)??''),...rows.map(row=>row[i]??'')].join(',')).join('\r\n')
}
