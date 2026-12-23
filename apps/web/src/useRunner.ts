import { useEffect, useRef, useState } from 'react'
import type { Lab } from '../../../packages/model/lab'
import {appendLog,type LogLine,type Frame} from '../../../packages/runtime/session'
import { circuit } from '../../../packages/circuit/digital'

import {session} from './runtimeSession'

export function useRunner() {
  const current = useRef<ReturnType<typeof session> | null>(null)
  const [mode,setMode] = useState<'idle'|'running'|'paused'|'done'|'error'>('idle')
  const [frame,setFrame] = useState<Frame>()
  const [log,setLog] = useState<LogLine[]>([])
  const [error,setError] = useState('')
  const [level,setLevel] = useState(0)
  const [buttons,setButtons] = useState(0)
  const [speed,setSpeed] = useState(1)
  useEffect(() => () => current.current?.close(),[])
  function stop() {
    current.current?.close()
    current.current = null
    setFrame(undefined)
    setLevel(0)
    setButtons(0)
    setError('')
    setMode('idle')
  }
  function run(p: Lab) {
    stop()
    setLog([])
    function fail(text: string) {
      setError(text)
      setMode('error')
      setFrame(undefined)
    }
    try {
      const errors = circuit(p).errors
      if (errors.length) return fail(errors.join('\n'))
      setMode('running')
      current.current = session(p,speed,msg => {
        if (msg.kind === 'error') return fail(msg.text)
        if (msg.kind === 'frame') {
          setFrame(msg)
          if (msg.wait === 0 && msg.event.startsWith('GPIO')){
            const match=msg.event.match(/^GPIO(\d+) → ([01])$/)
            const edge=match?{pin:Number(match[1]),level:Number(match[2])}:undefined
            setLog(l=>appendLog(l,{kind:'gpio',edge,us:msg.us,text:msg.event+'  '+msg.state.lights.map(x => x.id+' '+(x.ma?'ON':'OFF')).join(' ')}))
          }
        } else if (msg.kind === 'done') setMode('done')
        else setLog(l=>appendLog(l,{kind:'output',us:msg.us,text:msg.text}))
      })
    } catch (e) { fail(String(e)) }
  }
  return {run,stop,mode,frame,log,error,level,clear:()=>setLog([]),
    speed,rate:(value:number)=>{setSpeed(value);current.current?.rate(value)},
    send:(text:string)=>current.current?.send(text)??false,
    environment:(value:number)=>current.current?.environment(value),
    buttons,setButtons:(mask:number)=>{current.current?.setButtons(mask);setButtons(mask)},
    signal:(value:number)=>{current.current?.setInput(value);setLevel(value)},
    step:()=>current.current?.step(),
    toggle:()=>{current.current?.pause(mode==='running');setMode(mode==='running'?'paused':'running')}
  }
}
