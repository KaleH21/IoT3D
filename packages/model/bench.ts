export const sensors={
  button:'Nút nhấn',dial:'Biến trở',light:'Quang trở LDR',weather:'DHT22',distance:'HC-SR04'
}
export const loads={
  rgb:'LED RGB',buzzer:'Buzzer thụ động',servo:'Servo SG90',screen:'OLED SSD1306',relay:'Relay ảo',fan:'Quạt qua driver'
}
export type Sensor=keyof typeof sensors
export type Load=keyof typeof loads
export type Bench={
  version:1,inputs:Sensor[],links:Partial<Record<Load,Sensor|''>>,threshold:number
}
export const blankBench=():Bench=>({version:1,inputs:[],links:{},threshold:30})
export function validBench(b:Bench){
  return !!b&&b.version===1&&Object.keys(b).length===4&&Array.isArray(b.inputs)&&
    b.inputs.length<=5&&new Set(b.inputs).size===b.inputs.length&&
    b.inputs.every(s=>typeof s==='string'&&Object.hasOwn(sensors,s))&&
    !!b.links&&typeof b.links==='object'&&!Array.isArray(b.links)&&
    Object.entries(b.links).every(([k,s])=>Object.hasOwn(loads,k)&&(s===''||b.inputs.includes(s)))&&
    Number.isInteger(b.threshold)&&b.threshold>=10&&b.threshold<=45
}

export const environment=()=>({button:false,dial:50,light:70,weather:25,humidity:60,distance:80,power:true,network:true})
export type Environment=ReturnType<typeof environment>
// Normalized teaching signals only. No bus, pinout or electrical assumptions.
export function sample(s:Sensor,e:Environment){
  switch(s){
    case 'button':return {level:Number(e.button),text:e.button?'Đang nhấn':'Đã nhả'}
    case 'weather':return {level:e.weather/50,text:e.weather+' °C · '+e.humidity+' % RH'}
    case 'distance':return {level:1-e.distance/200,text:e.distance+' cm'}
    case 'light':return {level:1-e.light/100,text:e.light+' % sáng'}
    case 'dial':return {level:e.dial/100,text:e.dial+' %'}
  }
}
export function output(b:Bench,k:Load,e:Environment,previousFan=false){
  const source=b.links[k]
  if(!source||!b.inputs.includes(source)||!e.power)return {text:!e.power?'Mất nguồn':'Chưa nối',level:0}
  const {level,text}=sample(source,e)
  const active=level>=b.threshold/50
  switch(k){
    case 'screen':return {text,level}
    case 'rgb':return {text:active?'Đỏ':'Tắt',level:Number(active)}
    case 'relay':return {text:active?'Đóng':'Mở',level:Number(active)}
    case 'buzzer':return {text:level?Math.round(200+level*800)+' Hz':'Im lặng',level}
    case 'servo':return {text:Math.round(180*level)+'°',level}
    case 'fan':{
      if(source!=='weather'||!e.network)return {text:e.network?'Cần DHT22':'Mất kết nối',level:0}
      const on=e.weather>=b.threshold||(previousFan&&e.weather>b.threshold-2)
      return {text:on?'Đang quay':'Dừng',level:Number(on)}
    }
  }
}
