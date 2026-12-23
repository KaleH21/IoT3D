import {compile,setFlags} from '@ictrobot/c2wasm'
import header from '../../../../packages/runtime/c/iotlab.h?raw'
import arduino from '../../../../packages/runtime/c/Arduino.h?raw'
import {adaptSketch,sketchEntry} from '../../../../packages/runtime/c/sketch'
import {limitMemory,utf8Strings} from '../../../../packages/runtime/c/limits'

type IO = (action:string,pin:number,value:number)=>number|string|null

/** Only declared host functions are linked. A new module is built for each run. */
export async function runC(source:string, io:IO, print:(bytes:Uint8Array)=>void, sketch:boolean,ready:()=>void) {
  // 0.1.0's optimizer removes the conditional writes in examples/gpio-input/main.c.
  setFlags('none')
  const files = new Map([['main.c',sketch ? sketchEntry : utf8Strings(source)],['iotlab.h',header]])
  if (sketch) {
    files.set('Arduino.h',arduino)
    files.set('main.ino',utf8Strings(adaptSketch(source)))
  }
  const unit=compile(files)
  limitMemory(unit)
  const modes=new Map<number,number>()
  const call=(action:string,pin:number,value=0)=>{
    const result=io(action,pin,value)
    if(typeof result==='string') throw Error(result)
    return result??0
  }
  const host={
    serial_available:()=>call('available',0),
    serial_read:()=>call('serial',0),
    __put_char:(ch:number)=>print(Uint8Array.of(ch)),
    gpio_set_direction(pin:number,mode:number) {
      if(mode!==1&&mode!==2) throw Error('Cần GPIO_MODE_INPUT hoặc GPIO_MODE_OUTPUT.')
      call(mode===1?'input':'write',pin)
      modes.set(pin,mode)
      return 0
    },
    gpio_set_level(pin:number,value:number) {
      if(modes.get(pin)!==2)throw Error('Cần đặt GPIO'+pin+' thành GPIO_MODE_OUTPUT trước khi ghi.')
      return call('write',pin,value)
    },
    gpio_get_level(pin:number) {
      if(modes.get(pin)!==1)throw Error('Cần đặt GPIO'+pin+' thành GPIO_MODE_INPUT trước khi đọc.')
      return call('read',pin)
    },
    delay_ms(ms:number) { call('sleep',0,ms) }
  }
  for(const entry of unit.functionImports) {
    if(entry.module!=='c2wasm'||!Object.hasOwn(host,entry.name))
      throw Error('Hàm C chưa hỗ trợ: '+entry.name)
  }
  const result=await unit.execute({c2wasm:host})
  if(typeof result.main!=='function'||result.main.length)throw Error('Chương trình cần int main(void).')
  ready()
  const status=result.main()
  if(status!==0&&status!==undefined)throw Error('main trả về mã '+status)
}
