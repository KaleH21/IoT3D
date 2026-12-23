import {wasmPath} from '../../../../packages/runtime/micropython/budget'
import wrapper from '@micropython/micropython-webassembly-pyscript/micropython.mjs?url'
import shim from '../../../../packages/runtime/micropython/board.py?raw'
import { circuit } from '../../../../packages/circuit/digital'
import {serialQueue,type Start,type WorkerEvent} from '../../../../packages/runtime/session'

const send = (msg: WorkerEvent) => self.postMessage(msg)
const ready=()=>send({kind:'phase',phase:'execute'})
self.onmessage = async ({data}: MessageEvent<Start>) => {
  const {design,gate} = data
  const {language,source} = design.program
  const sleepLabel = language === 'arduino' ? 'delay' : 'sleep_ms'
  const lock = new Int32Array(gate)
  const rx=serialQueue(gate)
  const sim = circuit(design)
  let us = 0, count = 0, bytes = 0, lines = 0, buffer = ''
  const decoder = new TextDecoder()
  function flush() {
    if (buffer && ++lines <= 500) send({kind:'serial',us,text:buffer})
    if (lines === 501 && buffer) send({kind:'serial',us,text:'Đã giới hạn Serial ở 500 dòng.'})
    buffer = ''
  }
  function print(chunk: Uint8Array) {
    bytes+=chunk.byteLength
    if (bytes > 65536) throw Error('Monitor vượt 64 KiB. Hãy giảm số lần in.')
    const parts=decoder.decode(chunk,{stream:true}).split('\n')
    buffer+=parts[0]
    for(let i=1;i<parts.length;i++){flush();buffer=parts[i]}
  }
  function frame(event: string, wait = 0) {
    if (++count > 50000) throw Error('Đã đạt 50.000 sự kiện. Hãy chạy lại.')
    Atomics.store(lock,0,0)
    send({kind:'frame',us,wait,event,state:sim.snapshot()})
    Atomics.wait(lock,0,0)
    us += wait*1000
  }
  const io = (action: string, pin: number, value: number) => {
    try {
      if (!Number.isInteger(pin) || !Number.isInteger(value)) throw Error('Tham số không hợp lệ')
      if(action==='write'||action==='read'||action==='sleep'||action==='input'){
        sim.setButtons(Atomics.load(lock,2))
        if(sim.errors.length)throw Error(sim.errors[0])
      }
      switch (action) {
        case 'available': return rx.available()
        case 'serial': return rx.read()
        case 'ticks': return us/1000
        case 'sleep':
          if (value < 0 || value > 60000) return sleepLabel+': 0..60000'
          flush()
          frame(sleepLabel+'('+value+')',value)
          break
        case 'read':
          if(design.inputGpio!==undefined)sim.setInput(Atomics.load(lock,1))
          return sim.read(pin)
        case 'input': sim.drive(pin,null); frame('GPIO'+pin+' IN'); break
        case 'write': sim.drive(pin,value); frame('GPIO'+pin+' → '+value); break
        default: return 'API không hỗ trợ'
      }
      return null
    } catch (e) { return String(e) }
  }
  try {
    if(language==='c'||language==='arduino'){
      const {runC}=await import('./c')
      send({kind:'phase',phase:'compile'})
      await runC(source,io,print,language==='arduino',ready)
      flush()
      send({kind:'done',text:'Đã chạy xong.'})
      return
    }
    const { loadMicroPython } = await import(/* @vite-ignore */ wrapper)
    const mp = await loadMicroPython({url:'/'+wasmPath,stdout:print,stderr:print,linebuffer:false,heapsize:1024*1024})
    // This pinned port maps "js" to proxy slot zero. Fail closed on ABI change.
    const refs = (globalThis as typeof globalThis & { proxy_js_ref: unknown[] }).proxy_js_ref
    if (refs?.[0] !== globalThis) throw Error('Không thể tách quyền JS.')
    refs[0] = Object.freeze(Object.create(null))
    // The port invokes methods via f.call(receiver, ...args).
    const call = (_receiver: unknown, ...args: Parameters<typeof io>) => io(...args)
    Object.setPrototypeOf(io,null)
    Object.defineProperty(io,'call',{value:Object.freeze(Object.setPrototypeOf(call,null))})
    mp.registerJsModule('_lab',Object.freeze(Object.assign(Object.create(null),{io:Object.freeze(io)})))
    mp.FS.writeFile('/machine.py',shim)
    mp.runPython('import machine')
    ready()
    mp.runPython(source)
    flush()
    send({kind:'done',text:'Đã chạy xong.'})
  } catch (e) { flush(); send({kind:'error',text:String(e).slice(0,3000)}) }
}
