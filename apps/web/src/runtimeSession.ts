import type {Lab} from '../../../packages/model/lab'
import type {Start,Output} from '../../../packages/runtime/session'
import {localSession} from './localSession'

export type Reply=Output|{kind:'ready'}|{kind:'accepted',ok:boolean}
export type Command={op:'send',text:string}|{op:'step'}|{op:'pause',value:boolean}|
  {op:'environment'|'rate'|'setInput'|'setButtons',value:number}

export const isolated=document.querySelector('meta[name="iotlab-isolated"]')!==null
const origin='http://127.0.0.1:5191'

export function session(project:Lab,speed:number,receive:(event:Output)=>void,trial?:Start['trial'],node?:Start['node']){
  const {parts,wires,insertions,inputGpio,program:{language,entry,boardId,source}}=project
  const design:Lab={schemaVersion:2,title:'',parts,wires,insertions,inputGpio,program:{language,entry,boardId,source}}
  if(!isolated)return localSession(design,speed,receive,trial,node)
  const frame=document.createElement('iframe')
  frame.hidden=true
  frame.title='Môi trường mô phỏng'
  frame.allow='cross-origin-isolated'
  frame.src=origin+'/runner.html'
  const {port1,port2}=new MessageChannel()
  let closed=false
  let pending:((ok:boolean)=>void)|undefined
  const timer=window.setTimeout(()=>finish({kind:'error',text:'Không mở được môi trường tách biệt.'}),10000)
  function close(){
    closed=true
    clearTimeout(timer)
    pending?.(false)
    port1.close()
    frame.remove()
  }
  function finish(event:Output){
    if(closed)return
    if(event.kind==='done'||event.kind==='error')close()
    receive(event)
  }
  port1.onmessage=({data}:MessageEvent<Reply>)=>{
    if(closed)return
    if(data.kind==='ready'){clearTimeout(timer);return}
    if(data.kind==='accepted'){pending?.(data.ok);pending=undefined;return}
    finish(data)
  }
  frame.addEventListener('load',()=>{
    if(!closed)frame.contentWindow?.postMessage({design,speed,trial,node},origin,[port2])
  },{once:true})
  document.body.append(frame)
  function post(command:Command){if(!closed)port1.postMessage(command)}
  return {
    close,step:()=>post({op:'step'}),
    environment:(value:number)=>post({op:'environment',value}),
    setInput:(value:number)=>post({op:'setInput',value}),
    setButtons:(value:number)=>post({op:'setButtons',value}),
    pause:(value:boolean)=>post({op:'pause',value}),
    rate:(value:number)=>post({op:'rate',value}),
    send:(text:string)=>new Promise<boolean>(resolve=>{
      if(closed||pending)return resolve(false)
      pending=resolve
      post({op:'send',text})
    })
  }
}
