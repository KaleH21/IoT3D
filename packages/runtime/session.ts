import type { Lab } from '../model/lab.ts'
import type { Snapshot } from '../circuit/digital.ts'

export type Start = { design: Lab, gate: SharedArrayBuffer }
export type Frame = { kind: 'frame', us: number, wait: number, state: Snapshot, event: string }
export type Output = Frame | {kind:'serial',text:string,us:number} | {kind:'error',text:string} | {kind:'done',text:string}

export type LogLine={us:number,kind:'gpio'|'output',text:string}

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
