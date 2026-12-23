export type Meter={
  positive:string,ground:string,probe:string,volts:number
  load:'none'|'C'|'L'|'diode'|'zener'
  microfarads:number,millihenry:number,stepUs:number
  threshold:number,onOhms:number
}
export const meterDefaults:Meter={
  positive:'',ground:'',probe:'',volts:5,load:'none',microfarads:10,millihenry:100,
  stepUs:50,threshold:0.7,onOhms:10
}
export function validMeter(m:Meter,nodeOf:(id:string)=>string){
  if(!m||typeof m!=='object'||Array.isArray(m)||Object.keys(m).length!==Object.keys(meterDefaults).length||
    !Object.keys(meterDefaults).every(key=>Object.hasOwn(m,key)))return false
  const between=(v:number,min:number,max:number)=>Number.isFinite(v)&&min<=v&&v<=max
  return [m.positive,m.ground,m.probe].every(id=>typeof id==='string'&&!!nodeOf(id))&&
    ['none','C','L','diode','zener'].includes(m.load)&&between(m.volts,0,24)&&
    between(m.microfarads,.001,10000)&&between(m.millihenry,.001,10000)&&
    between(m.stepUs,1,1000000)&&Number.isInteger(m.stepUs)&&
    between(m.threshold,0,24)&&between(m.onOhms,1,10000)
}
