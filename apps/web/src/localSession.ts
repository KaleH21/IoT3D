import {defaults,pack} from '../../../packages/learning-engine/devices'
import type { Lab } from '../../../packages/model/lab'
import {environmentIndex,gateBytes,serialQueue,type Output,type Start,type WorkerEvent} from '../../../packages/runtime/session'

export function localSession(design: Lab, speed:number, receive: (event: Output) => void,trial?:Start['trial'],node?:Start['node']) {
  if (!crossOriginIsolated || typeof SharedArrayBuffer === 'undefined')
    throw Error('Cần mở bằng localhost hoặc HTTPS có COOP/COEP. Xem README.')
  // Word 0 releases the VM. Words 1 and 2 hold the probe and virtual buttons.
  const gate = new SharedArrayBuffer(gateBytes)
  const rx=serialQueue(gate)
  const environment=(value:number)=>Atomics.store(new Int32Array(gate),environmentIndex,value)
  environment(pack(defaults))
  const worker = new Worker(new URL('./workers/simulation.ts',import.meta.url), {type:'module'})
  const sleep={c:'delay_ms',arduino:'delay',micropython:'sleep_ms'}[design.program.language]
  let timer = 0, paused = !!node, pending = false, delay = 0, due = 0, closed = false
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
  function watchdog(ms = 3000,message='Chương trình không nhường quyền. Thêm '+sleep+' trong vòng lặp.') {
    window.clearTimeout(timer)
    timer = window.setTimeout(() => fail(message),ms)
  }
  function release() {
    if (!pending || closed) return
    pending = false
    Atomics.store(new Int32Array(gate),0,1)
    Atomics.notify(new Int32Array(gate),0)
    watchdog()
  }
  function schedule() {
    due = performance.now()+delay/speed
    timer = window.setTimeout(release,delay/speed)
  }
  worker.onerror = e => fail(e.message || 'Không thể khởi tạo Worker.')
  worker.onmessage = ({data}: MessageEvent<WorkerEvent>) => {
    if (closed) return
    if(data.kind==='phase'){
      if(data.phase==='compile')watchdog(5000,'Biên dịch C vượt 5 giây. Hãy giảm độ phức tạp của chương trình.')
      else watchdog()
      return
    }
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
  watchdog(10000,'Khởi tạo môi trường chạy vượt 10 giây.')
  worker.postMessage({gate,design,trial,node} satisfies Start)
  return {
    send:(text:string)=>!closed&&rx.write(text),
    rate(value:number){
      if(pending&&!paused&&!closed){
        window.clearTimeout(timer)
        delay=Math.max(0,due-performance.now())*speed
        speed=value
        schedule()
      }else speed=value
    },
    environment,close, step:release, setInput:(level:number)=>Atomics.store(new Int32Array(gate),1,level),
    setButtons:(mask:number)=>Atomics.store(new Int32Array(gate),2,mask),
    pause(value: boolean) {
      paused = value
      if (!pending) return
      if (paused) {
        window.clearTimeout(timer)
        delay = Math.max(0,due-performance.now())*speed
      } else schedule()
    }
  }
}
