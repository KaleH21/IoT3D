import {localSession} from './localSession'
import type {Command,Reply} from './runtimeSession'
import {validate} from '../../../packages/model/lab'

function connect(event:MessageEvent){
  if(location.origin!=='http://127.0.0.1:5191'||event.origin!=='http://localhost:5190'||
    event.source!==parent||!event.ports[0])return
  window.removeEventListener('message',connect)
  const port=event.ports[0]
  const reply=(value:Reply)=>port.postMessage(value)
  try{
    const vm=localSession(validate(event.data.design),event.data.speed,reply,event.data.trial,event.data.node)
    window.addEventListener('pagehide',vm.close,{once:true})
    port.onmessage=({data}:MessageEvent<Command>)=>{
      switch(data.op){
        case 'step':vm.step();break
        case 'pause':vm.pause(data.value);break
        case 'rate':vm.rate(data.value);break
        case 'setButtons':vm.setButtons(data.value);break
        case 'environment':vm.environment(data.value);break
        case 'setInput':vm.setInput(data.value);break
        case 'send':reply({kind:'accepted',ok:vm.send(data.text)});break
      }
    }
    reply({kind:'ready'})
  }catch(error){reply({kind:'error',text:String(error)})}
}
window.addEventListener('message',connect)
