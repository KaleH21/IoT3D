import {devices,unpack} from '../../../../packages/learning-engine/devices'
import {validTopic} from '../../../../packages/protocols/greenhouse'
import {stimulus} from '../../../../packages/learning-engine/grade'
import {environmentIndex} from '../../../../packages/runtime/session'
import {tactileButton,catalog,board,spec} from '../../../../packages/model/lab'
import {buildConnectivity} from '../../../../packages/circuit/connectivity'
import {wasmPath} from '../../../../packages/runtime/micropython/budget'
import wrapper from '@micropython/micropython-webassembly-pyscript/micropython.mjs?url'
import shim from '../../../../packages/runtime/micropython/board.py?raw'
import { circuit } from '../../../../packages/circuit/digital'
import {serialQueue,type Start,type WorkerEvent} from '../../../../packages/runtime/session'

const send = (msg: WorkerEvent) => self.postMessage(msg)
const ready=()=>send({kind:'phase',phase:'execute'})
self.onmessage = async ({data}: MessageEvent<Start>) => {
  const {design,gate,trial} = data
  const {language,source} = design.program
  const sleepLabel = language === 'arduino' ? 'delay' : 'sleep_ms'
  const lock = new Int32Array(gate)
  const rx=serialQueue(gate)
  const sim = circuit(design)
  const inputs=new Set<number>()
  const hardware=devices(design)
  const btnPins=new Set<number>()
  if(trial?.lesson==='button'){
    const esp=design.parts.find(p=>p.type===board)
    const {connected}=buildConnectivity(design,catalog)
    if(esp)for(const pin of spec(esp).pins){
      if(pin.gpio!=null&&design.parts.some(p=>p.type===tactileButton&&
        ['1','3'].some(end=>connected(esp.id+'.'+pin.id,p.id+'.'+end)&&
          connected(p.id+(end==='1'?'.3':'.1'),esp.id+'.J2-14'))))btnPins.add(pin.gpio)
    }
  }
  let readButton=false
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
  function frame(event: string, wait = 0, publication?:number,topic?:string) {
    if (++count > 50000) throw Error('Đã đạt 50.000 sự kiện. Hãy chạy lại.')
    Atomics.store(lock,0,0)
    const state=sim.snapshot()
    if(inputs.size){
      state.inputs={}
      for(const pin of inputs){
        try{state.inputs[pin]=sim.inspectInput(pin)}
        catch{state.inputs[pin]='unknown'}
      }
    }
    send({kind:'frame',publication,topic,us,wait,event,state,devices:hardware.observe(state.levels),readButton})
    if(wait)readButton=false
    Atomics.wait(lock,0,0)
    us += wait*1000
  }
  const io = (action: string, pin: number|string, value: number) => {
    try {
      if(action==='publish'||action==='receive'){
        if(!validTopic(pin))throw Error('Topic tối đa 64 ký tự, dùng chữ không dấu, số, _ và - trong từng phần ngăn bằng /.')
        if(action==='publish'){
          if(data.node!=='A'||!Number.isInteger(value)||value<0||value>65535)throw Error('Cần bo A và số nguyên 0–65535.')
          frame('publish',0,value,pin)
          return null
        }
        if(data.node!=='B')throw Error('Cần bo B.')
        frame('receive',0,undefined,pin)
        return Atomics.load(lock,1)
      }
      if (typeof pin!=='number'||!Number.isInteger(pin) || !Number.isInteger(value)) throw Error('Tham số không hợp lệ')
      if(['write','read','sleep','input','adc','i2c'].includes(action)){
        sim.setButtons(trial?stimulus(trial,us/1000).buttons:Atomics.load(lock,2))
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
          sim.advance?.(value*1000)
          break
        // Two GPIO numbers in pin, operation and byte in value.
        case 'i2c':
          if(!sim.i2c)throw Error('I2C cần IC như PCF8574, MCP23017 hoặc ADS1115 trên bàn điện.')
          return sim.i2c(pin>>8,pin&255,value>>8,value&255)
        case 'read':
          if(btnPins.has(pin))readButton=true
          if(design.inputGpio!==undefined)sim.setInput(Atomics.load(lock,1))
          return sim.read(pin)
        case 'input': sim.drive(pin,null); inputs.add(pin); frame('GPIO'+pin+' IN'); break
        case 'write': sim.drive(pin,value); inputs.delete(pin); frame('GPIO'+pin+' → '+value); break
        case 'adc': {
          const v=[32,33,34,35,36,39].includes(pin)?sim.volts?.(pin):undefined
          if(v!==undefined)return Math.round(Math.max(0,Math.min(1,v/3.3))*4095)
        }
        // falls through to the training adapters
        default: return hardware.call(action,pin,value,us/1000,trial?stimulus(trial,us/1000):unpack(Atomics.load(lock,environmentIndex)))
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
    if(data.node)frame('sync')
    mp.runPython(source)
    flush()
    send({kind:'done',text:'Đã chạy xong.'})
  } catch (e) { flush(); send({kind:'error',text:String(e).slice(0,3000)}) }
}
