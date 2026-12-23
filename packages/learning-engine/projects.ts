import {blankProject,upgrade,validate,tactileButton,type Lab,type LessonId} from '../model/lab.ts'
import type {Project} from '../model/project.ts'
import blink from '../../examples/blink/project.json' with {type:'json'}
import dualAdc from '../../examples/dual-adc/project.json' with {type:'json'}

export function dualAdcProject(source:string){
  const p=structuredClone(dualAdc)
  if(p.schemaVersion!==1)throw Error('Cần mẫu ADC v1')
  const parts:Project['parts']=p.parts.map(part=>{
    if(part.positionMm.length!==3)throw Error('Sai tọa độ '+part.id)
    const [x,y,z]=part.positionMm
    return {...part,positionMm:[x,y,z]}
  })
  return upgrade({...p,schemaVersion:1,parts},source)
}

export function blinkProject(source:string){
  return upgrade(blink as Project,source)
}

export function dht11Project(){
  const p=lessonProject('climate','DHT11 và màn hình OLED',`from machine import LabDHT, LabI2C, sleep_ms
sensor = LabDHT(27)
screen = LabI2C(21, 22)
sleep_ms(1000)
while True:
    t, h = sensor.read()
    screen.display(0x3c, t, h)
    print("DHT11", t, h)
    sleep_ms(2500)`)
  delete p.lesson
  const sensor=p.parts.find(a=>a.id==='s1')!
  sensor.type='lab-dht11'
  sensor.positionMm=[-14,0,-14]
  p.parts.push({id:'r1',type:'resistor',version:1,turn:0,positionMm:[0,0,0],ohms:1000})
  p.insertions.push(['r1.1','b1.D3'],['r1.2','b1.D7'])
  p.wires.find(w=>w.from==='s1.DATA')!.to='b1.B7'
  p.wires.push({id:'gpio27',from:'u1.J2-11',to:'b1.A7',color:'#326cac'})
  return validate(p)
}

export function lessonProject(lesson:LessonId,title:string,source:string,empty=false):Lab{
  const p=empty?blankProject('circuit',title):blinkProject(source)
  p.title=title
  p.kind='circuit'
  p.lesson=lesson
  p.program.source=source
  if(empty)return p
  function add(id:string,type:string,x:number,z:number){
    p.parts.push({id,type,version:1,positionMm:[x,0,z],turn:0})
  }
  function wire(from:string,to:string,color='#326cac'){
    p.wires.push({id:'w'+p.wires.length,from,to,color})
  }
  if(lesson==='button'){
    p.parts.push({...p.parts[2],id:'r2',ohms:10000})
    p.insertions.push(['r2.1','b1.B12'],['r2.2','b1.B16'])
    add('s1',tactileButton,-12,13)
    wire('u1.J2-1','b1.A16','#da583c')
    wire('u1.J2-8','b1.A12')
    wire('s1.3','b1.C12','#16816d')
    wire('s1.1','u1.J3-1','#232f41')
  }
  if(lesson==='street'){
    add('s1','lab-ldr',-14,12)
    wire('s1.OUT','u1.J2-5')
    wire('s1.V','u1.J2-1','#da583c')
    wire('s1.G','u1.J3-1','#232f41')
  }
  if(lesson==='climate'||lesson==='gate'){
    const climate=lesson==='climate'
    p.parts=p.parts.slice(0,2)
    p.insertions=[]
    p.wires=[]
    add('s1',climate?'lab-dht22':'lab-hc-sr04',-14,-16)
    add('out1',climate?'lab-ssd1306-i2c':'lab-sg90',-14,15)
    for(const [a,b] of [['u1.J2-1','b1.A3'],['s1.V','b1.B3'],['out1.V','b1.C3']])wire(a,b,'#da583c')
    for(const [a,b] of [['u1.J2-14','b1.A14'],['s1.G','b1.B14'],['out1.G','b1.C14']])wire(a,b,'#232f41')
    if(climate){
      wire('s1.DATA','u1.J2-11')
      wire('out1.SDA','u1.J3-6','#16816d')
      wire('out1.SCL','u1.J3-3','#9551c2')
    }else{
      wire('s1.TRIG','u1.J2-10')
      wire('s1.ECHO','u1.J2-5','#16816d')
      wire('out1.PWM','u1.J2-9','#9551c2')
    }
  }
  return validate(p)
}
