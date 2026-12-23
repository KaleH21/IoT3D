import type {Instruments} from '../learning-engine/devices.ts'
import type {Trial} from '../learning-engine/grade.ts'
import type { Lab } from '../model/lab.ts'
import type { Snapshot } from '../circuit/digital.ts'

export type Start = { node?:"A"|"B", trial?:Trial, design: Lab, gate: SharedArrayBuffer }
export type Frame = { topic?:string, publication?:number, kind: 'frame', devices?:Instruments, readButton?:boolean, us: number, wait: number, state: Snapshot, event: string }
export type Output = Frame | {kind:'serial',text:string,us:number} | {kind:'error',text:string} | {kind:'done',text:string}
export type WorkerEvent = Output | {kind:'phase',phase:'compile'|'execute'}

export type LogLine={us:number,kind:'gpio'|'output',text:string,edge?:{pin:number,level:number}}

// Single producer (UI), single consumer (VM). Publish only complete UTF-8 messages.
const capacity=256
export const environmentIndex=5+capacity/4
export const gateBytes=(environmentIndex+1)*4
export function serialQueue(gate:SharedArrayBuffer){
  const indices=new Int32Array(gate,12,2)
  const data=new Uint8Array(gate,20,capacity)
  return {
    write(text:string){
      const bytes=new TextEncoder().encode(text)
      const tail=Atomics.load(indices,1)
      if(bytes.length>capacity-(tail-Atomics.load(indices,0)))return false
      bytes.forEach((byte,i)=>{data[(tail+i)%capacity]=byte})
      Atomics.store(indices,1,tail+bytes.length)
      return true
    },
    available:()=>Atomics.load(indices,1)-Atomics.load(indices,0),
    read(){
      const head=Atomics.load(indices,0)
      if(head===Atomics.load(indices,1))return -1
      const byte=data[head%capacity]
      Atomics.store(indices,0,head+1)
      return byte
    }
  }
}

export function diagnosticLine(error:string,source:string,python:boolean){
  const lines=source.split(/\r?\n/)
  if(python){
    const frame=Array.from(error.matchAll(/File "<(?:stdin|string)>", line (\d+)/g)).at(-1)
    const n=Number(frame?.[1])
    return n>=1&&n<=lines.length?n:undefined
  }
  // c2wasm reports expanded header lines. Match the marked source, never guess
  // from a preprocessor offset or choose between duplicate statements.
  const marked=error.match(/^L\d+: (.+)\r?\n[ \t]*\^/m)?.[1].trim()
  if(!marked)return
  const matches=lines.flatMap((line,i)=>line.trim()===marked?[i+1]:[])
  if(matches.length===1)return matches[0]
}

export function appendLog(log:LogLine[],line:LogLine){
  // Keep the last 100 messages per channel without losing their original order.
  const result=log.concat(line)
  if(result.length>100&&result.filter(l=>l.kind===line.kind).length>100)
    result.splice(result.findIndex(l=>l.kind===line.kind),1)
  return result
}

export function monitorCsv(lines:LogLine[]){
  const rows=lines.map(({us,kind,text})=>{
    const literal=/^[\s]*[=+@-]/.test(text)?"'"+text:text
    return us+','+kind+',"'+literal.replaceAll('"','""')+'"'
  })
  return ['simTimeUs,channel,message',...rows].join('\r\n')
}
