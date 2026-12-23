import {blankProject,board,plate,validate,type Lab,type Part} from '../model/lab.ts'
import {fullPlate,hardwareFor,spdtSwitch,trimPot} from '../catalog/hardware.ts'
import {meterDefaults} from '../model/analog.ts'
import {toolDefaults} from '../model/tools.ts'

type Extra=Partial<Pick<Part,'ohms'|'setting'|'power'|'turn'>>
function builder(kind:Lab){
  const add=(id:string,type:string,x=0,z=0,more:Extra={})=>kind.parts.push({id,type,version:1,turn:0,positionMm:[x,0,z],...more})
  // Pin 1 in column E of the given row, the package across the trench.
  const dip=(id:string,type:string,row:number)=>{
    add(id,type)
    const pins=hardwareFor(type)!.pins,half=pins.length/2
    pins.forEach((pin,i)=>kind.insertions.push([id+'.'+pin.id,'b1.'+(i<half?'E'+(row+i):'F'+(row+2*half-1-i))]))
  }
  const lead=(id:string,type:string,first:string,second:string,more:Extra={})=>{
    add(id,type,0,0,{turn:3,...more})
    const [a,b]=type==='led-red'?['A','K']:['1','2']
    kind.insertions.push([id+'.'+a,'b1.'+first],[id+'.'+b,'b1.'+second])
  }
  const wire=(from:string,to:string,color='#3f7acb')=>kind.wires.push({id:'w'+(kind.wires.length+1),from,to,color})
  return {add,dip,lead,wire}
}
const red='#d83845',black='#21242e'

// Two slide switches set 1A and 1B, the lamp shows 1Y.
export function gateProject(){
  const p=blankProject('circuit','Bảng chân trị 74HC00'),{add,dip,lead,wire}=builder(p)
  add('b1',plate,-12);dip('u1','ti-sn74hc00n',3)
  add('s1',spdtSwitch,22,-14);add('s2',spdtSwitch,22,0)
  lead('r1','resistor','F11','F15',{ohms:330});lead('d1','led-red','I15','I16')
  wire('b1.A9','b1.C17',black);wire('b1.J3','b1.H17',red)
  wire('s1.2','b1.D3');wire('s2.2','b1.D4','#00947a')
  wire('s1.1','b1.A17',black);wire('s2.1','b1.B17',black);wire('s1.3','b1.J17',red);wire('s2.3','b1.I17',red)
  wire('b1.C5','b1.J11','#ed8731');wire('b1.J16','b1.D17',black)
  p.meter={...meterDefaults,positive:'b1.G17',ground:'b1.E17',probe:'b1.D5'}
  return validate(p)
}
export function timerProject(){
  const p=blankProject('circuit','Nhấp nháy với NE555'),{add,dip,lead,wire}=builder(p)
  add('b1',plate,-12);dip('t1','ti-ne555p',4)
  lead('r1','resistor','G12','G16',{ohms:10000});lead('r2','resistor','C12','C16',{ohms:47000})
  lead('c1','vishay-k104k15x7r','D16','D17');lead('r3','resistor','B6','B10',{ohms:330});lead('d1','led-red','D10','D11')
  wire('b1.J4','b1.A7',red);wire('b1.I4','b1.I12',red);wire('b1.I5','b1.I16');wire('b1.J16','b1.A12')
  wire('b1.I6','b1.A16','#ed8731');wire('b1.A5','b1.B16','#ed8731');wire('b1.A4','b1.A17',black);wire('b1.A11','b1.B17',black)
  p.meter={...meterDefaults,positive:'t1.VCC',ground:'t1.GND',probe:'t1.OUT',stepUs:20}
  p.tools={...toolDefaults,channels:['t1.OUT','t1.THRES']}
  return validate(p)
}
const espPart=(p:Lab,x:number,z:number)=>{builder(p).add('u1',board,x,z,{power:'virtual-usb'});p.program.boardId='u1'}

export const shiftSource=`from machine import Pin
from time import sleep_ms

data = Pin(25, Pin.OUT)
clock = Pin(26, Pin.OUT)
latch = Pin(27, Pin.OUT)

def show(value):
    for i in range(7, -1, -1):
        data.value((value >> i) & 1)
        clock.on()
        clock.off()
    latch.on()
    latch.off()

while True:
    for step in range(1, 5):
        show(1 << step)
        print('QB QC QD QE:', step)
        sleep_ms(300)
`
export function shiftProject(){
  const p=blankProject('circuit','Đèn chạy với 74HC595'),{add,dip,lead,wire}=builder(p)
  espPart(p,-50,-10);add('b1',fullPlate,14);dip('c1','ti-sn74hc595n',24)
  for(const [i,[side,row]] of ([['A',34],['A',40],['J',34],['J',40]] as const).entries()){
    const inner=side==='A'?'E':'F'
    lead('r'+(i+1),'resistor',side+row,side+(row+4),{ohms:330})
    lead('d'+(i+1),'led-red',inner+(row+4),inner+(row+5))
    wire('b1.A'+(24+i),'b1.'+(side==='A'?'C':'H')+row,'#ed8731')
    wire('b1.'+(side==='A'?'B':'I')+(row+5),'b1.LN'+(28+i),black)
  }
  wire('u1.J2-1','b1.RP20',red);wire('u1.J2-14','b1.LN20',black)
  wire('b1.J24','b1.RP21',red);wire('b1.J30','b1.RP26',red);wire('b1.A31','b1.LN25',black);wire('b1.J27','b1.LN24',black)
  wire('u1.J2-9','b1.J26');wire('u1.J2-10','b1.J29','#00947a');wire('u1.J2-11','b1.J28','#9456ca')
  p.program.source=shiftSource
  return validate(p)
}

export const busSource=`from machine import I2C
from time import sleep_ms

bus = I2C(scl=22, sda=21)
print('I2C:', [hex(a) for a in bus.scan()])

ADC, PORT = 0x48, 0x20

def volts():
    # AIN0, +/-4.096 V, single shot, 128 SPS
    bus.writeto_mem(ADC, 1, b'\\xc3\\x83')
    sleep_ms(10)
    high, low = bus.readfrom_mem(ADC, 0, 2)
    return ((high << 8) | low) * 4.096 / 32768

while True:
    v = volts()
    # P0 sinks the LED current, so 0 turns it on.
    bus.writeto(PORT, bytes([0xfe if v > 1.65 else 0xff]))
    print('AIN0 = %.3f V' % v)
    sleep_ms(500)
`
export function busProject(){
  const p=blankProject('circuit','I²C với ADS1115 và PCF8574'),{add,dip,lead,wire}=builder(p)
  espPart(p,-54,0);add('b1',plate,2);dip('x1','ti-pcf8574n',2)
  add('a1','adafruit-1085',48,-24);add('v1',trimPot,48,6,{setting:25})
  lead('r1','resistor','G17','G13',{ohms:330});lead('d1','led-red','J13','J12')
  wire('b1.F12','b1.A5','#ed8731')
  wire('u1.J2-1','b1.J17',red);wire('a1.VDD','b1.I17',red);wire('v1.3','b1.H17',red);wire('b1.F17','b1.J2',red)
  wire('u1.J2-14','b1.A17',black);wire('a1.GND','b1.B17',black);wire('v1.1','b1.C17',black);wire('b1.D17','b1.D16',black);wire('b1.A9','b1.E17',black)
  wire('b1.A2','b1.A16',black);wire('b1.A3','b1.B16',black);wire('b1.A4','b1.C16',black)
  wire('a1.SDA','b1.J3');wire('u1.J3-6','b1.I3');wire('a1.SCL','b1.J4','#9456ca');wire('u1.J3-3','b1.I4','#9456ca')
  wire('v1.2','a1.AIN0','#00947a')
  p.program.source=busSource
  return validate(p)
}
