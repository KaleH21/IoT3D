import usb from './adafruit-1833/part.json' with {type:'json'}
import usbPins from './adafruit-1833/anchors.json' with {type:'json'}
import usbSize from './adafruit-1833/mechanical.json' with {type:'json'}
import shifter from './sparkfun-bob-12009/part.json' with {type:'json'}
import shifterPins from './sparkfun-bob-12009/anchors.json' with {type:'json'}
import shifterSize from './sparkfun-bob-12009/mechanical.json' with {type:'json'}
import divider from './dfrobot-dfr0051/part.json' with {type:'json'}
import dividerPins from './dfrobot-dfr0051/anchors.json' with {type:'json'}
import dividerSize from './dfrobot-dfr0051/mechanical.json' with {type:'json'}
import bb830 from './busboard-bb830/part.json' with {type:'json'}
import bb830Size from './busboard-bb830/mechanical.json' with {type:'json'}
import spdt from './e-switch-eg1218/part.json' with {type:'json'}
import spdtPins from './e-switch-eg1218/anchors.json' with {type:'json'}
import spdtSize from './e-switch-eg1218/mechanical.json' with {type:'json'}
import reed from './littelfuse-mdsm-10/part.json' with {type:'json'}
import reedPins from './littelfuse-mdsm-10/anchors.json' with {type:'json'}
import reedSize from './littelfuse-mdsm-10/mechanical.json' with {type:'json'}
import fuse from './littelfuse-0217001/part.json' with {type:'json'}
import fusePins from './littelfuse-0217001/anchors.json' with {type:'json'}
import fuseSize from './littelfuse-0217001/mechanical.json' with {type:'json'}
import ceramic from './vishay-k104k15x7r/part.json' with {type:'json'}
import ceramicSize from './vishay-k104k15x7r/mechanical.json' with {type:'json'}
import electrolytic from './nichicon-uvr1c331mpd/part.json' with {type:'json'}
import electrolyticSize from './nichicon-uvr1c331mpd/mechanical.json' with {type:'json'}
import inductor from './bourns-rlb0914-102kl/part.json' with {type:'json'}
import inductorSize from './bourns-rlb0914-102kl/mechanical.json' with {type:'json'}
import ntc from './vishay-ntcle100e3103/part.json' with {type:'json'}
import ntcSize from './vishay-ntcle100e3103/mechanical.json' with {type:'json'}
import light from './joy-it-ky-018/part.json' with {type:'json'}
import lightPins from './joy-it-ky-018/anchors.json' with {type:'json'}
import lightSize from './joy-it-ky-018/mechanical.json' with {type:'json'}
import trimmer from './bourns-3362p-103/part.json' with {type:'json'}
import trimmerPins from './bourns-3362p-103/anchors.json' with {type:'json'}
import trimmerSize from './bourns-3362p-103/mechanical.json' with {type:'json'}
import signalDiode from './vishay-1n4148/part.json' with {type:'json'}
import signalDiodeSize from './vishay-1n4148/mechanical.json' with {type:'json'}
import rectifier from './vishay-1n4007/part.json' with {type:'json'}
import rectifierSize from './vishay-1n4007/mechanical.json' with {type:'json'}
import zener from './vishay-1n4733a/part.json' with {type:'json'}
import zenerSize from './vishay-1n4733a/mechanical.json' with {type:'json'}
import bridge from './onsemi-df04m/part.json' with {type:'json'}
import bridgePins from './onsemi-df04m/anchors.json' with {type:'json'}
import bridgeSize from './onsemi-df04m/mechanical.json' with {type:'json'}

type Point=[number,number,number]
// gap counts 2.54 mm holes. rise is the body above the hole, root and attach
// are where each leg meets the body, from its centre and underside.
export type Leads={gap:number,rise:number,root:number,attach:number}
// Named physical variants at true scale, unlike the lab-* training adapters.
const entry=(part:{type:string,version:number,family:string,title:string,pins:{id:string,label?:string}[],internalGroups:string[][]},
  size:{body:number[],product:string,leads?:Leads},pins?:Record<string,number[]>)=>{
  // Two-lead parts have no fixed footprint. Loose legs rest one snap gap apart.
  const {leads}=size
  const at=pins??(leads?Object.fromEntries(part.pins.map(({id},i)=>[id,[(i?1:-1)*leads.gap*1.27,1,0]])):{})
  return {...part,product:size.product,body:size.body as Point,at:at as Record<string,Point>,leads}
}
export const hardware=[
  entry(usb,usbSize,usbPins.pins),entry(shifter,shifterSize,shifterPins.pins),entry(divider,dividerSize,dividerPins.pins),
  entry(bb830,bb830Size),entry(spdt,spdtSize,spdtPins.pins),entry(reed,reedSize,reedPins.pins),entry(fuse,fuseSize,fusePins.pins),
  entry(ceramic,ceramicSize),
  entry(electrolytic,electrolyticSize),
  entry(inductor,inductorSize),
  entry(ntc,ntcSize),
  entry(light,lightSize,lightPins.pins),
  entry(trimmer,trimmerSize,trimmerPins.pins),
  entry(signalDiode,signalDiodeSize),
  entry(rectifier,rectifierSize),
  entry(zener,zenerSize),
  entry(bridge,bridgeSize,bridgePins.pins)
]
export const hardwareFor=(type:string)=>hardware.find(m=>m.type===type)
export const specs={usb:usbSize,shifter:shifterSize,divider:dividerSize,spdt:spdtSize,reed:reedSize,fuse:fuseSize,
  ntc:ntcSize,light:lightSize,trimmer:trimmerSize,inductor:inductorSize,zener:zenerSize,bridge:bridgeSize}
export const capacitors:Record<string,{farads:number,ratings:{volts:number}}>={[ceramic.type]:ceramicSize,[electrolytic.type]:electrolyticSize}
export const diodes:Record<string,{points:number[][],leakOhms:number,ratings:{amps:number}}>={
  [signalDiode.type]:signalDiodeSize,[rectifier.type]:rectifierSize,[zener.type]:zenerSize}
export const usbSupply=usb.type,levelShifter=shifter.type,dividerModule=divider.type,
  fullPlate=bb830.type,spdtSwitch=spdt.type,reedSwitch=reed.type,glassFuse=fuse.type,
  polarCapacitor=electrolytic.type,coil=inductor.type,thermistor=ntc.type,lightModule=light.type,
  trimPot=trimmer.type,zenerDiode=zener.type,bridgeRectifier=bridge.type
// Conditions the learner sets on a part. Saved with the project, default when absent.
export const settings:Record<string,{label:string,min:number,max:number,initial:number}>={
  [thermistor]:{label:'Nhiệt độ (°C)',min:-40,max:125,initial:25},
  [lightModule]:{label:'Độ rọi (lux)',min:1,max:1000,initial:50},
  [trimPot]:{label:'Vị trí xoay thuận (%)',min:0,max:100,initial:50}
}
