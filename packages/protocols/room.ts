import {lessonProject} from '../learning-engine/projects.ts'
import {validate,type Lab} from '../model/lab.ts'
import {createBus,topic} from './greenhouse.ts'

export type Room=NonNullable<Lab['greenhouse']>
export type NodeId='A'|'B'
export const starter:Room={
  temperature:25,seed:0,
  A:`from machine import LabDHT, LabMQTT, sleep_ms
sensor = LabDHT(27)
while True:
    t, h = sensor.read()
    LabMQTT.publish("greenhouse/temperature", t)
    sleep_ms(2000)`,
  B:`from machine import Pin, LabMQTT, sleep_ms
fan = Pin(25, Pin.OUT)
threshold = 30
on = False
while True:
    t = LabMQTT.read("greenhouse/temperature")
    on = t is not None and (t >= threshold or
        (on and t > threshold - 2))
    fan.value(on)
    sleep_ms(500)`
}

export function boardProject(id:NodeId,source:string){
  const p=lessonProject('climate','ESP32 '+id,source)
  delete p.lesson
  p.parts=p.parts.filter(x=>x.id!=='out1')
  p.wires=p.wires.filter(x=>!x.from.startsWith('out1.'))
  if(id==='B'){
    p.parts.find(x=>x.id==='s1')!.type='lab-relay-module'
    const wire=p.wires.find(x=>x.from==='s1.DATA')!
    wire.from='s1.IN'
    wire.to='u1.J2-9'
  }
  p.parts.find(x=>x.id==='u1')!.id=id
  p.program.boardId=id
  for(const wire of p.wires){
    wire.from=wire.from.replace(/^u1\./,id+'.')
    wire.to=wire.to.replace(/^u1\./,id+'.')
  }
  return validate(p)
}

// Each VM yields before its first instruction and after every external effect.
export function nextNode(due:Partial<Record<NodeId,number>>){
  if(due.A===undefined||due.B===undefined)return
  return due.A<=due.B?'A':'B'
}
export function network(seed:number){
  const bus=createBus()
  let sample=-1,received=-Infinity,online=true
  bus.subscribe(topic,text=>{sample=Number(text)})
  return {
    connect(value:boolean){online=value;sample=-1},
    send(value:number,ms:number){
      if(seed)seed=(Math.imul(seed,1664525)+1013904223)>>>0
      const deliver=online&&(!seed||seed>=2**30)
      bus.publish(topic,String(value),deliver)
      if(deliver)received=ms
      return deliver
    },
    read:(ms:number)=>ms-received>=4000?-1:sample
  }
}
