import m0 from './lab-ldr/part.json' with {type:'json'}
import m1 from './lab-dht22/part.json' with {type:'json'}
import m2 from './lab-ssd1306-i2c/part.json' with {type:'json'}
import m3 from './lab-hc-sr04/part.json' with {type:'json'}
import m4 from './lab-sg90/part.json' with {type:'json'}
import m5 from './lab-potentiometer/part.json' with {type:'json'}
import m6 from './lab-led-rgb/part.json' with {type:'json'}
import m7 from './lab-buzzer-passive/part.json' with {type:'json'}
import m8 from './lab-relay-module/part.json' with {type:'json'}

import dht11 from './lab-dht11/part.json' with {type:'json'}

export const training=[m0,m1,m2,m3,m4,m5,m6,m7,m8,dht11]
export const moduleFor=(type:string)=>training.find(m=>m.type===type)
