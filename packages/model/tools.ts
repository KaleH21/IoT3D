// Bench instruments saved with a project. They read the circuit, except the
// generator, which shapes the virtual supply, and a probe set to 10 MΩ.
export type Wave={shape:'dc'|'square'|'sine'|'triangle',hz:number,low:number,duty:number}
export type Tools={wave:Wave,channels:string[],loaded:boolean}
export const toolDefaults:Tools={wave:{shape:'dc',hz:100,low:0,duty:50},channels:[],loaded:false}
export const maxChannels=8

export function validTools(t:Tools,nodeOf:(id:string)=>string){
  const exact=(o:object,keys:string[])=>!!o&&typeof o==='object'&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k))
  if(!exact(t,['wave','channels','loaded'])||!exact(t.wave,['shape','hz','low','duty']))return false
  const {shape,hz,low,duty}=t.wave,between=(v:number,min:number,max:number)=>Number.isFinite(v)&&v>=min&&v<=max
  return ['dc','square','sine','triangle'].includes(shape)&&between(hz,.1,100000)&&between(low,0,24)&&between(duty,1,99)&&
    typeof t.loaded==='boolean'&&Array.isArray(t.channels)&&t.channels.length<=maxChannels&&
    new Set(t.channels).size===t.channels.length&&t.channels.every(id=>typeof id==='string'&&!!nodeOf(id))
}
// Value at a virtual time. High is the supply voltage. Square starts high.
export function waveAt({shape,hz,low,duty}:Wave,high:number,us:number){
  if(shape==='dc')return high
  const phase=(us*hz/1e6)%1
  const part=shape==='square'?Number(phase<duty/100):shape==='sine'?(1+Math.sin(2*Math.PI*phase))/2:1-Math.abs(2*phase-1)
  return low+(high-low)*part
}
