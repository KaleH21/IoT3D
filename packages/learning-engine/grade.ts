import type {LessonId} from '../model/lab.ts'
import type {Frame} from '../runtime/session.ts'
import {defaults} from './devices.ts'

export type Trial={lesson:LessonId,variant:0|1}
export const interval=(id:LessonId)=>id==='climate'?2000:600
export function stimulus({lesson,variant}:Trial,ms:number){
  const i=Math.min(5,Math.floor(ms/interval(lesson)))
  const values=variant?
    {light:[8,14,98,15,90,86],temperature:[21,34,16,30,18,27],humidity:[40,41,70,39,38,62],
      distance:[9,80,22,0,18,160],buttons:[1,0,1,1,0,0]}:
    {light:[90,10,12,85,5,91],temperature:[25,32,18,18,26,29],humidity:[55,79,45,88,62,54],
      distance:[110,15,12,90,16,0],buttons:[0,1,1,0,1,0]}
  return {...defaults,light:values.light[i],temperature:values.temperature[i],humidity:values.humidity[i],
    distance:values.distance[i],buttons:values.buttons[i]?-1:0}
}
export type Result={pass:boolean,reason:string,observations:string[]}
export function evaluator(trial:Trial){
  const id=trial.lesson
  const observations:string[]=[]
  const edges:number[]=[]
  let last=false,next=0
  const result=(pass:boolean,reason:string):Result=>({pass,reason,observations})
  return (frame:Frame):Result|undefined=>{
    const ms=frame.us/1000,light=frame.state.lights[0]
    const on=!!light?.ma
    if(id==='blink'){
      if(on!==last){
        last=on
        edges.push(ms)
        observations.push(ms+' ms · '+(on?'sáng':'tắt'))
      }
      if(edges.length>=5){
        const [a,b,c,d,e]=edges
        if(b-a===d-c&&c-b===e-d&&[100,500].includes(b-a)&&[100,500].includes(c-b))
          return result(true,'Đèn lặp đúng hai chu kỳ.')
        return result(false,'Cần hai chu kỳ đều. Thử thời gian sáng và tắt 100 hoặc 500 ms.')
      }
      if(ms+frame.wait>=4000)return result(false,frame.state.notes[0]??'Thiếu cạnh sáng hoặc tắt. Kiểm tra cực LED và vòng lặp.')
      return
    }
    if(!frame.wait)return
    const span=interval(id),i=Math.floor(ms/span)
    if(i!==next||ms+frame.wait>(next+1)*span+span/2)
      return result(false,'Bỏ lỡ lần lấy mẫu. Kiểm tra thời gian chờ.')
    if(ms+frame.wait<(next+1)*span)return
    const s=stimulus(trial,ms),dev=frame.devices??{}
    let ok=false,reason=''
    if(id==='street'||id==='button'){
      const street=id==='street'
      const expected=street?s.light<50:!!s.buttons
      observations.push((street?s.light+'% sáng':s.buttons?'Nhấn':'Nhả')+' → '+(on?'sáng':'tắt'))
      ok=!!light&&expected===on&&(street?dev.adc===Math.round(s.light*4095/100):!!frame.readButton)
      reason=frame.state.notes[0]??(street?'Kiểm tra chiều V/G, chân ADC và ngưỡng sáng.':'Kiểm tra hai hàng tiếp điểm, GND và lệnh đọc mức thấp.')
    }else if(id==='climate'){
      const expected=s.temperature*1000+s.humidity
      observations.push(s.temperature+' °C · '+s.humidity+'% → '+(dev.screen===expected?'khớp':'sai'))
      ok=dev.climate===expected&&dev.screen===expected
      reason='OLED cần hiển thị cả nhiệt độ và độ ẩm vừa đọc.'
    }else{
      const near=s.distance>0&&s.distance<30
      observations.push((s.distance?s.distance+' cm':'Mất echo')+' → '+(dev.angle??'—')+'°')
      ok=dev.echo===(s.distance?s.distance*58:-1)&&dev.angle===(near?180:0)
      reason='Mở 180° khi gần, đóng 0° khi xa hoặc mất echo.'
    }
    if(!ok)return result(false,reason)
    next++
    if(next===6)return result(true,'Đáp ứng đúng cả sáu lần thử.')
  }
}
