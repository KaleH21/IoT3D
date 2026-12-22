import { useEffect, useRef, useState } from 'react'
import type { Lab } from '../../../packages/model/lab'
import {appendLog,type LogLine,type Frame,type Output,type Start} from '../../../packages/runtime/session'
import { circuit } from '../../../packages/circuit/digital'

function session(design: Lab, receive: (event: Output) => void) {
  if (!crossOriginIsolated || typeof SharedArrayBuffer === 'undefined')
    throw Error('Cần mở bằng localhost hoặc HTTPS có COOP/COEP. Xem README.')
  // Word 0 releases the VM. Word 1 holds the test probe level at the next read.
  const gate = new SharedArrayBuffer(8)
  const worker = new Worker(new URL('./workers/simulation.ts',import.meta.url), {type:'module'})
  const sleep=design.program.language==='c'?'delay_ms':'sleep_ms'
  let timer = 0, paused = false, pending = false, delay = 0, due = 0, closed = false
  let last = -1, same = 0
  function close() {
    closed = true
    window.clearTimeout(timer)
    worker.terminate()
  }
  function fail(text: string) {
    if (closed) return
    close()
    receive({kind:'error',text})
  }
  function watchdog(ms = 3000) {
    timer = window.setTimeout(() => fail('Chương trình không nhường quyền. Thêm '+sleep+' trong vòng lặp.'),ms)
  }
  function release() {
    if (!pending || closed) return
    pending = false
    Atomics.store(new Int32Array(gate),0,1)
    Atomics.notify(new Int32Array(gate),0)
    watchdog()
  }
  function schedule() {
    due = performance.now()+delay
    timer = window.setTimeout(release,delay)
  }
  worker.onerror = e => fail(e.message || 'Không thể khởi tạo Worker.')
  worker.onmessage = ({data}: MessageEvent<Output>) => {
    if (closed) return
    if (data.kind === 'frame') {
      window.clearTimeout(timer)
      same = last === data.us ? same+1 : 0
      if (same > 250) return fail('Quá nhiều sự kiện cùng thời điểm. Hãy thêm '+sleep+'(1).')
      last = data.us
      pending = true
      delay = data.wait
      if (!paused) schedule()
    } else if (data.kind !== 'serial') close()
    receive(data)
  }
  watchdog(10000)
  worker.postMessage({gate,design} satisfies Start)
  return {
    close, step:release, setInput:(level:number)=>Atomics.store(new Int32Array(gate),1,level),
    pause(value: boolean) {
      paused = value
      if (!pending) return
      if (paused) {
        window.clearTimeout(timer)
        delay = Math.max(0,due-performance.now())
      } else schedule()
    }
  }
}

export function useRunner() {
  const current = useRef<ReturnType<typeof session> | null>(null)
  const [mode,setMode] = useState<'idle'|'running'|'paused'|'done'|'error'>('idle')
  const [frame,setFrame] = useState<Frame>()
  const [log,setLog] = useState<LogLine[]>([])
  const [error,setError] = useState('')
  const [level,setLevel] = useState(0)
  useEffect(() => () => current.current?.close(),[])
  function stop() {
    current.current?.close()
    current.current = null
    setFrame(undefined)
    setLevel(0)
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
      current.current = session(p,msg => {
        if (msg.kind === 'error') return fail(msg.text)
        if (msg.kind === 'frame') {
          setFrame(msg)
          if (msg.wait === 0 && msg.event.startsWith('GPIO'))
            setLog(l=>appendLog(l,{kind:'gpio',us:msg.us,text:msg.event+'  '+msg.state.lights.map(x => x.id+' '+(x.ma?'ON':'OFF')).join(' ')}))
        } else if (msg.kind === 'done') setMode('done')
        else setLog(l=>appendLog(l,{kind:'output',us:msg.us,text:msg.text}))
      })
    } catch (e) { fail(String(e)) }
  }
  return {run,stop,mode,frame,log,error,level,clear:()=>setLog([]),
    signal:(value:number)=>{current.current?.setInput(value);setLevel(value)},
    step:()=>current.current?.step(),
    toggle:()=>{current.current?.pause(mode==='running');setMode(mode==='running'?'paused':'running')}
  }
}
