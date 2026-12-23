// One in-memory bus per open project. Exact topic delivery only.
export function createBus(){
  const subscribers=new Map<string,Set<(payload:string)=>void>>()
  return {
    subscribe(topic:string,receive:(payload:string)=>void){
      const listeners=subscribers.get(topic)??new Set()
      listeners.add(receive)
      subscribers.set(topic,listeners)
      return ()=>listeners.delete(receive)
    },
    publish(topic:string,payload:string,online:boolean){
      if(!online)return
      for(const receive of subscribers.get(topic)??[])receive(payload)
    }
  }
}
export const topic='greenhouse/temperature'
export const humidityTopic='greenhouse/humidity'
export function validTopic(name:unknown):name is string{
  return typeof name==='string'&&name.length<=64&&/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/.test(name)
}
export function greenhouse(){
  const bus=createBus()
  const history:string[]=[]
  let temperature:number|undefined
  bus.subscribe(topic,payload=>{
    temperature=Number(payload)
    history.unshift(payload)
    history.length=Math.min(6,history.length)
  })
  return {
    history,
    transmit(value:number,online:boolean):number|undefined{
      temperature=undefined
      bus.publish(topic,String(value),online)
      return temperature
    }
  }
}
