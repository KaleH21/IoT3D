// Run with node apps/web/tools/bake-models.mjs. Only local geometry and artwork.
import {chromium} from '@playwright/test'
import {existsSync,mkdirSync,statSync,writeFileSync} from 'node:fs'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {batch} from './pack-model.mjs'
import {training} from '../../../packages/catalog/training.ts'
import {hardware,hardwareFor,usbSupply,levelShifter,dividerModule,fullPlate,spdtSwitch,reedSwitch,glassFuse,
  polarCapacitor,coil,thermistor,lightModule,trimPot,zenerDiode,bridgeRectifier,regulator,buckModule,boostModule} from '../../../packages/catalog/hardware.ts'
import button from '../../../packages/catalog/omron-b3f-1000/mechanical.json' with {type:'json'}

import {local} from '../../../packages/scene-3d/layout.ts'
import {board as esp,plate as bread,tactileButton,spec} from '../../../packages/model/lab.ts'
const extra=[esp,bread,tactileButton,'led-red','resistor','fan',...hardware.map(m=>m.type)]
const output=new URL('../src/models/',import.meta.url)
mkdirSync(output,{recursive:true})
const metal='#d5d9db',ivory='#fffdf1',dark='#171c24',blue='#194aa6',gold='#efb853'
const opposite=[-1,1]
const labels={
  dht11:['#089ec7','#114960','AOSONG   DHT11'],
  dht22:['#efece2','#676451','AOSONG AM2302','DHT22'],
  'hc-sr04':['#09648e','#fff','HC-SR04','Vcc Trig Echo Gnd'],
  sg90:['#14161e','#ffc34e','TOWER PRO','Micro Servo','9g   SG90'],
  'relay-module':['#1864aa','#fff','SONGLE','SRD-05VDC-SL-C'],
  'ssd1306-i2c':['#144b8c','#fff','SSD1306'],
  'buzzer-passive':['#212327','#a8aaaf','PS1240'],
  // Bodies marked straight on the moulding, without the printed frame.
  'onsemi-p2n2222a':['#1b1c1f','#c3c7cb','P2N2','222A'],'onsemi-2n3906':['#1b1c1f','#c3c7cb','2N','3906'],
  'infineon-irlz44n':['#1b1c1f','#c3c7cb','IRLZ44N'],'onsemi-fqp27p06':['#1b1c1f','#c3c7cb','FQP27P06'],
  'st-ld1117v33':['#1b1c1f','#c3c7cb','LD1117V33'],'sharp-pc817x':['#1b1c1f','#c3c7cb','PC817'],
  ...Object.fromEntries([['ti-sn74hc00n','SN74HC00N'],['ti-sn74hc04n','SN74HC04N'],['ti-sn74hc08n','SN74HC08N'],['ti-sn74hc32n','SN74HC32N'],
    ['ti-sn74hc86n','SN74HC86N'],['ti-sn74hc595n','SN74HC595N'],['ti-sn74hc165n','SN74HC165N'],['ti-pcf8574n','PCF8574N'],
    ['microchip-mcp23017sp','MCP23017'],['ti-ne555p','NE555P'],['ti-lm358p','LM358P'],['ti-lm393p','LM393P']].map(([type,mark])=>[type,['#1b1c1f','#c3c7cb',mark]]))
}
// Art is baked once. Relief comes from the gradients of the ink and rim mask.
function artwork({label,size}){
  const c=document.createElement('canvas')
  c.width=size;c.height=size/2
  const ctx=c.getContext('2d',{willReadFrequently:true})
  const [bg,ink,...lines]=label
  ctx.fillStyle=bg;ctx.fillRect(0,0,size,size/2)
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillStyle=ink
  ctx.strokeStyle=ink
  ctx.lineWidth=Math.max(1,size/180)
  if(bg!=='#1b1c1f')ctx.strokeRect(3,3,size-6,size/2-6)
  lines.forEach((line,i)=>{
    ctx.font='bold '+size/(lines.length*2.8)+'px Arial'
    ctx.fillText(line,size/2,size*(i+.5)/(2*lines.length),size*.9)
  })
  const base=c.toDataURL().split(',')[1]
  const img=ctx.getImageData(0,0,size,size/2)
  const pixels=img.data.slice()
  const height=i=>pixels[i]??0
  for(let i=0;i<pixels.length;i+=4){
    const x=(height(i-4)-height(i+4))/160,y=(height(i+4*size)-height(i-4*size))/160
    const len=Math.hypot(x,y,1)
    img.data.set([128+127*x/len,128+127*y/len,128+127/len,255],i)
  }
  ctx.putImageData(img,0,0)
  return [base,c.toDataURL().split(',')[1]]
}

function surface({pcb,pins,pixels}){
    const [w,h]=pcb?[27.94,48.26]:[35,47]
    const canvas=document.createElement('canvas')
    canvas.width=Math.ceil(w*pixels/h)
    canvas.height=pixels
    const c=canvas.getContext('2d')
    c.scale(canvas.width/w,canvas.height/h)
    c.translate(w/2,h/2)
    c.beginPath()
    c.roundRect(-w/2,-h/2,w,h,.8)
    c.clip()
    c.fillStyle=pcb?'#212832':'#fffcf4'
    c.fillRect(-w/2,-h/2,w,h)
    if(pcb) {
      c.strokeStyle='#354049'
      c.lineWidth=.11
      for(let i=0;i<19;i++) for(const s of [-1,1]){
        const z=(i-9)*2.54-.02
        c.beginPath();c.moveTo(12*s,z);c.lineTo(7.8*s,z);c.lineTo(6*s,z-1.8);c.lineTo(1.5*s,z-1.8);c.stroke()
      }
    }
    c.textAlign='center'
    c.textBaseline='middle'
    c.font='bold 1.3px Arial'
    for (const pin of pins) {
      const [x,,z]=pin.at
      if(pcb) {
        c.fillStyle='#fff'
        c.fillText(pin.label.replace('IO',''),x-Math.sign(x)*2.65,z,2.9)
        c.fillStyle='#bd8941'
        c.beginPath(); c.arc(x,z,.92,0,Math.PI*2); c.fill()
      } else {
        c.fillStyle='#b8b1a4'; c.fillRect(x-.86,z-.86,1.72,1.72)
        c.fillStyle='#827a6d'; c.fillRect(x-.86,z-.86,1.72,.21)
        c.fillStyle='#252526'; c.fillRect(x-.54,z-.54,1.08,1.08)
        c.fillStyle='#827864'; c.fillRect(x-.42,z+.31,.84,.12)
        c.fillStyle='#394755'
        if(pin.id.startsWith('A') || pin.id.startsWith('J')) c.fillText(pin.id.slice(1),Math.sign(x)*16.5,z)
        if(pin.id.slice(1)==='1') for(const side of [-22.6,22.6]) c.fillText(pin.id[0],x,side)
      }
    }
    if(pcb) {
      c.fillStyle='#f8f8ed'; c.fillText('ESP32-DevKitC V4',0,8)
      c.fillText('EN',-7,19); c.fillText('BOOT',7,19)
    } else {
      const trough=c.createLinearGradient(-1.65,0,1.65,0)
      trough.addColorStop(0,'#bcb9b2');trough.addColorStop(.2,'#d7d4ce');trough.addColorStop(.95,'#f4f1e7');trough.addColorStop(1,'#aea69f')
      c.fillStyle=trough;c.fillRect(-1.65,-23.5,3.3,47)
    }
    return canvas.toDataURL().split(',')[1]
}

// Silkscreen drawn from the board files and datasheet figures, in mm from the centre.
const silk={
  [usbSupply]:{size:[20.32,10.16],corner:2.54,bg:'#123f8c',ink:'#f4f6fa',
    holes:[[-7.62,-2.54,1.25],[7.62,-2.54,1.25]],
    texts:[['GND',-5.08,2.159,1],['ID',-2.54,2.159,1],['D+',0,2.159,1],['D-',2.54,2.159,1],['5V',5.08,2.159,1],
      ['Micro',-8,2.03,1.2,-90],['USB',-9.27,.89,1.2,-90]]},
  [levelShifter]:{size:[15.24,12.7],corner:0,bg:'#c4161d',ink:'#fff',holes:[],
    texts:['LV1','LV2','LV','GND','LV3','LV4'].map((t,i)=>[t,-6.35+2.54*i,3.6,.85])
      .concat(['HV1','HV2','HV','GND','HV3','HV4'].map((t,i)=>[t,-6.35+2.54*i,-3.6,.85]))},
  [dividerModule]:{analog:true,size:[30,22],corner:3,bg:'#14161a',ink:'#fff',holes:[[-11.3,-7.5,1.6],[-11.3,7.5,1.6]],
    texts:[['Input<25V',2.6,-8.2,1.6],['GND',-8.6,-2.4,1.2,90],['Input',-8.6,2.7,1.2,90],
      ['V2',12,7,1.5],['Analog Voltage Divider',3.2,9,1.65]]},
  // Hole and header positions scaled from the vendor's drawing by its 2.54 mm pins.
  [lightModule]:{rim:'#b4b6b2',size:[15,20],corner:0,bg:'#101215',ink:'#fff',
    holes:[[-3.7,-5.7,.9],[4.3,-5.7,.9],[-5,-2.4,1.25],[5.4,-2.4,1.25],[-3.8,.7,1.15],[4.4,.7,1.15],[-3.6,5.8,.9],[4,5.8,.9]],
    texts:[['KY-018',-6.4,2.1,1.7,-90],['S',-4.6,8.2,1.9],['−',5.3,8.2,1.9]]},
  // Corner pads and labels estimated from the vendor photo, outline as published.
  [buckModule]:{rim:'#c9ccc8',size:[43.6,21],corner:0,bg:'#173a7a',ink:'#fff',holes:[[-15.6,-7.9,1.5],[15.6,7.9,1.5]],
    texts:[['IN+',-20,-6.6,1.3],['IN-',-20,6.6,1.3],['OUT+',20.1,-6.8,1],['OUT-',20.1,6.8,1],['LM2596S',-6.5,8.9,1.3]]},
  [boostModule]:{size:[11.43,17.78],corner:2,bg:'#17191d',ink:'#fff',holes:[[-3.175,-6.35,1.25]],
    texts:[['TPS',1.9,-7.3,1.25],['61023',1.7,-5.6,1.25],['Vin',-3.94,8.13,1],['GND',-1.27,8.13,.88],['5V',1.4,8.13,1],['En',3.94,8.13,1]]},
  'adafruit-1085':{size:[27.94,17.145],corner:2.54,bg:'#123f8c',ink:'#f4f6fa',holes:[[-11.43,-6.03,1.25],[11.43,-6.03,1.25]],
    texts:[...['VDD','GND','SCL','SDA','ADDR','ALRT','A0','A1','A2','A3'].map((t,i)=>[t,-11.43+2.54*i,3.6,1.15,90]),
      ['16Bit I2C ADC+PGA',-1.6,-7.1,1.25],['ADS1115',-2,-5.2,1.3]]}
}
function boardArt({rim='#d8b260',size:[w,h],corner,bg,ink,holes,texts,pads,pixels,analog}){
  const canvas=document.createElement('canvas')
  canvas.width=pixels;canvas.height=Math.round(pixels*h/w)
  const c=canvas.getContext('2d')
  c.scale(canvas.width/w,canvas.height/h);c.translate(w/2,h/2)
  c.beginPath();c.roundRect(-w/2,-h/2,w,h,corner);c.fillStyle=bg;c.fill()
  c.fillStyle=rim
  for(const [x,z,r] of holes){c.beginPath();c.arc(x,z,r+.85,0,7);c.fill()}
  c.fillStyle='#d9d5c4'
  for(const [x,z] of pads){c.beginPath();c.arc(x,z,.9,0,7);c.fill()}
  c.globalCompositeOperation='destination-out'
  for(const [x,z,r] of holes){c.beginPath();c.arc(x,z,r,0,7);c.fill()}
  c.globalCompositeOperation='source-over'
  c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle'
  for(const [text,x,z,mm,turn=0] of texts){
    c.save();c.translate(x,z);c.rotate(turn*Math.PI/180);c.font='bold '+mm+'px Arial';c.fillText(text,0,0);c.restore()
  }
  if(analog){
    // Gravity analogue mark, apex towards the terminal, and the input warning.
    c.fillRect(9.8,-9.5,2.8,3)
    c.save();c.translate(11.2,-8);c.rotate(-Math.PI/2);c.fillStyle=bg;c.font='bold 2.5px Arial';c.fillText('A',0,.1);c.restore()
    c.strokeStyle=ink;c.lineWidth=.3;c.beginPath();c.moveTo(-4.6,-9.6);c.lineTo(-6.3,-6.7);c.lineTo(-2.9,-6.7);c.closePath();c.stroke()
    c.font='bold 1.9px Arial';c.fillText('!',-4.6,-7.8)
  }
  return canvas.toDataURL().split(',')[1]
}
function plateArt({w,h,holes,pixels}){
  const canvas=document.createElement('canvas')
  canvas.height=pixels;canvas.width=Math.round(pixels*w/h)
  const c=canvas.getContext('2d')
  c.scale(canvas.width/w,canvas.height/h);c.translate(w/2,h/2)
  c.fillStyle='#fbf9f3';c.fillRect(-w/2,-h/2,w,h)
  c.fillStyle='#d2cec4';c.fillRect(-1.5,-h/2,3,h)
  for(const s of [-1,1]){c.fillStyle='#c9c5bb';c.fillRect(s*18.2-.15,-h/2,.3,h)}
  // Rev 7 p.2: red beside each plus rail, black beside each minus rail.
  for(const [x,color,mark] of [[-24.5,'#e2131a','+'],[-18.95,'#16181b','−'],[18.95,'#e2131a','+'],[24.5,'#16181b','−']]){
    c.fillStyle=color;c.fillRect(x-.3,-74.5,.6,149)
    c.textAlign='center';c.textBaseline='middle';c.font='bold 4px Arial'
    for(const z of [-77.5,77.5])c.fillText(mark,x,z)
  }
  c.font='bold 1.7px Arial'
  for(const [id,x,z] of holes){
    c.fillStyle='#8c877c';c.fillRect(x-.75,z-.75,1.5,1.5)
    c.fillStyle='#1d1e20';c.fillRect(x-.52,z-.52,1.04,1.04)
    c.fillStyle='#30343a'
    const n=/^([AJ])(\d+)$/.exec(id)
    if(n&&(n[2]==='1'||n[2]%5===0))c.fillText(n[2],x+(n[1]==='A'?-2.2:2.2),z)
    if(/^[A-J]1$/.test(id))c.fillText(id[0],x,z-2.3)
  }
  return canvas.toDataURL().split(',')[1]
}

const dipType=family=>hardwareFor(family)?.pins.length>=8&&family!=='adafruit-1085'&&hardwareFor(family).plug===3.2
function make(family,lod,atlas){
  const {add,finish}=batch()
  const fine=lod===0,mid=lod<2,n=[32,16,10][lod]
  const pivot=[5.2,0,0]
  function box(x,y,z,w,h,d,c,r=0,group){
    const geo=fine&&r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d)
    add(geo.translate(x,y,z),c,group??(c===metal?'metal':'plastic'))
  }
  function disk(x,y,z,r,h,c,group,count=n){
    add(new T.CylinderGeometry(r,r,h,count).translate(x,y,z),c,group??(c===metal?'metal':'plastic'))
  }
  function ring(x,y,z,r,t,c){
    add(new T.TorusGeometry(r,t,fine?6:4,n).rotateX(-Math.PI/2).translate(x,y,z),c,'metal')
  }
  function print(x,y,z,w,h,front=false){
    if(!mid&&family!==esp&&family!==bread&&!hardwareFor(family))return
    const geo=new T.PlaneGeometry(w,h)
    const uv=geo.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setY(i,1-uv.getY(i))
    if(!front)geo.rotateX(-Math.PI/2)
    add(geo.translate(x,y,z),'white','ink')
  }
  function plate(points,holes,height,c,y=0,group){
    const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)))
    for(const [x,z,r] of holes){
      const path=new T.Path()
      path.absarc(x,-z,r,0,Math.PI*2)
      shape.holes.push(path)
    }
    add(new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false,curveSegments:fine?6:3})
      .rotateX(-Math.PI/2).translate(0,y,0),c,group)
  }
  // PCB blank with its rounded outline and mounting holes, copper face on top.
  function pcb(type,thick,edge){
    const {size:[w,d],corner:r,holes,rim}=silk[type]
    const outline=[]
    for(const [sx,sz,start] of [[1,-1,-90],[1,1,0],[-1,1,90],[-1,-1,180]]){
      const steps=r?(fine?6:mid?3:1):0
      for(let i=0;i<=steps;i++){
        const a=(start+(steps?90*i/steps:0))*Math.PI/180
        outline.push([sx*(w/2-r)+r*Math.cos(a),sz*(d/2-r)+r*Math.sin(a)])
      }
    }
    plate(outline,holes,thick,edge)
    print(0,thick+.012,0,w,d)
    for(const [x,z,q] of holes)if(mid)ring(x,thick,z,q+.35,.1,rim??gold)
  }
  // Two-terminal chip component with solder ends.
  function chip(x,y,z,w,h,d,c,along='x'){
    const X=along==='x'
    box(x,y+h/2,z,X?w*.62:d,h,X?d:w*.62,c)
    if(mid)for(const s of opposite)box(x+(X?s*w*.4:0),y+h/2,z+(X?0:s*w*.4),X?w*.2:d,h*.95,X?d:w*.2,metal)
  }
  function board(w,d,dx,dz,c){
    const holes=opposite.flatMap(a=>opposite.map(b=>[a*dx,b*dz,.9]))
    plate([[-w,-d],[w,-d],[w,d],[-w,d]],holes,1.5,c)
    if(mid)for(const [x,z] of holes)ring(x,1.51,z,1.08,.16,gold)
  }
  // PDIP from its own outline: 6.35 mm body, 7.62 mm rows, notch towards -Z.
  function dip(){
    const {at,body:[,length]}=hardwareFor(family),low=3.65,high=7,mid2=5.3
    const profile=[[-2.95,low],[2.95,low],[3.175,mid2],[2.95,high],[-2.95,high],[-3.175,mid2]]
    const side=new T.Shape(profile.map(([a,b])=>new T.Vector2(a,b)))
    add(new T.ExtrudeGeometry(side,{depth:length-.02,bevelEnabled:false}).translate(0,0,-length/2+.01),'#1b1c1f')
    add(new T.CylinderGeometry(1.1,1.1,.03,[20,12,8][lod],1,false,-Math.PI/2,Math.PI).translate(0,high+.01,-length/2+.02),'#565a62')
    disk(-2,high+.012,-length/2+1.5,.42,.03,'#6b7078')
    if(mid){
      const wide=Math.min(length-3.4,13),art=new T.PlaneGeometry(wide,wide/2>5?5:wide/2),uv=art.attributes.uv
      for(let i=0;i<uv.count;i++)uv.setY(i,1-uv.getY(i))
      add(art.rotateX(-Math.PI/2).rotateY(-Math.PI/2).translate(.2,high+.016,.7),'white','ink')
    }
    for(const [x,,z] of Object.values(at)){
      const s=Math.sign(x)
      box(s*3.45,mid2,z,.8,.27,1.5,metal,0,'headers')
      box(s*3.93,(mid2+3)/2,z,.24,mid2-2.75,1.5,metal,0,'headers')
      box(s*3.93-s*.12,1.55,z,.26,3.1,.47,metal,0,'headers')
      if(fine)box(s*3.81,.04,z,.18,.08,.3,metal,0,'headers')
    }
  }
  if(dipType(family)){dip();return finish(pivot,atlas)}
  switch(family){
    case esp:{
      print(0,2.01,0,27.94,48.26)
      box(0,1,0,27.94,2,48.26,dark,.6)
      box(0,2.85,-10.5,17,1.6,21,dark)
      box(0,2.85,-25.585,18,1.6,9.17,'#17232c')
      box(0,4.35,-10.5,15.8,1.6,19.7,metal,.55)
      for(let i=0;i<7;i++)box(-6+2*i,3.69,-26,.36,.08,5,gold)
      for(let i=0;i<6;i++)box(-5+2*i,3.69,i%2?-23.5:-28.5,2.36,.08,.36,gold)
      box(0,3,12,6,2,5,'#303338')
      box(0,3.6,24,8,3.8,7,metal,.65)
      box(0,3.55,27.67,5.5,.53,.3,'#918a79')
      box(0,3.6,27.55,6.9,2.3,.2,dark)
      for(const s of opposite){
        box(s*1.82,5.53,25,.93,.1,1.6,dark)
        box(s*7,3,22,4,2,4,metal)
        disk(s*7,4.5,22,1.35,1,dark)
        box(s*12.7-.03,2.5,-.02,1.96,.88,48,'#111722')
        for(let i=1;i<=19;i++){
          const [x,y,z]=local(esp,(s<0?'J2-':'J3-')+i)
          disk(x,y-.925,z,.6,2.15,gold,'headers',[16,10,6][lod])
        }
        if(mid){
          for(let i=0;i<8;i++)box(s*3.08,2.45,10+i*.55,.75,.43,.24,metal)
          for(let i=0;i<12;i++)box(s*8.5,3,-19+i*1.6,1,.75,.75,gold)
          for(let i=0;i<6;i++)box(s*(i%2?6:3),2.7,2+Math.floor(i/2)*2,2,1,1,i%3?metal:gold)
          for(let i=0;i<5;i++)box(s*5,2.7,10+i*1.65,2,1,.9,i%2?metal:dark)
        }
      }
      break
    }
    case bread:{
      print(0,5.01,0,35,47)
      // The v1 workbench exposes 5 mm above the surface. Keep the top at y=5.
      box(0,0,0,35,10,47,'#edeadf',.7)
      for(const s of opposite){
        for(const z of [-12,12])box(s*17.8,1,z,.7,6,3,ivory,.22)
        if(mid)for(let i=0;i<17;i++)for(const col of (s<0?'ABCDE':'FGHIJ')){
          const [x,y,z]=local(bread,col+(i+1))
          // Inset contacts above the printed aperture, batched into one mesh.
          box(x,y+.025,z+.36,.78,.05,.12,'#ac9567')
        }
      }
      break
    }
    case tactileButton:{
      const {body,coverHeight:cap,height,plungerDiameter,leadLength,leadWidth,leadThickness,leadSpan}=button
      const radius=plungerDiameter/2
      box(0,1.72,0,body,2.92,body,'#303036',.26)
      for(const side of opposite)box(0,.14,side*2.23,4.85,.28,1.05,'#3d3c41',.08)
      box(0,cap-.11,0,body,.22,body,metal,.11)
      const profile=[[0,cap-.28],[radius,cap-.28],[radius,height-.12],
        ...(mid?[[radius-.035,height-.04]]:[]),[radius-.12,height],[0,height]]
      add(new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),Math.max(12,n)),'#efdfbe','plunger')
      if(mid)ring(0,cap,0,radius+.12,.065,metal)
      // The mounting plane is Y=0. The fold is illustrative between the
      // dimensioned shoulder, outside span and tip centres (A070-E1-08 p.4).
      for(const id of ['1','2','3','4']){
        const [x,,z]=local(tactileButton,id)
        const side=Math.sign(x),root=Math.abs(x),outer=leadSpan/2,t=leadThickness
        const contour=[[2.8,1.15],[root,1.15],[root+t/2,.96],[root+t/2,0],
          [outer,-1.85],[root+t/2,-2.78],[root+t/2,-leadLength],[root-t/2,-leadLength],
          [root-t/2,-2.7],[outer-t,-1.8],[root-t/2,0],[root-t/2,.82],[2.8,.82]]
        const shape=new T.Shape(contour.map(([a,b])=>new T.Vector2(side*a,b)))
        // Like the DevKit headers, the metal must not intercept its own pin target.
        add(new T.ExtrudeGeometry(shape,{depth:leadWidth,bevelEnabled:false}).translate(0,0,z-leadWidth/2),metal,'headers')
        box(side*2.36,.19,z,.82,.38,.88,'#201f23',.075)
        disk(side*2.18,cap+.1,z,.53,.2,dark)
        if(mid){
          add(new T.SphereGeometry(.53,n,6,0,Math.PI*2,0,Math.PI/2).scale(1,.36,1)
            .translate(side*2.18,cap+.2,z),'#19181a')
          box(side*2.48,cap-.44,z,.92,.55,.13,metal,.04)
        }
      }
      break
    }
    case 'led-red':{
      const red='#bb0a14'
      disk(0,.5,0,2.95,1,red,'lens')
      const steps=[12,7,4][lod]
      const profile=[new T.Vector2(2.5,.95)]
      for(let i=0;i<=steps;i++){
        const a=Math.PI*.5*i/steps
        profile.push(new T.Vector2(2.5*Math.cos(a),6.1+2.5*Math.sin(a)))
      }
      add(new T.LatheGeometry(profile,n),red,'lens')
      for(const s of opposite)box(s*1.27,2,0,.5,4,.5,metal)
      add(new T.CylinderGeometry(1.16,.45,1.15,n).translate(.42,4,0),metal,'indicator')
      break
    }
    case 'resistor':{
      const profile=[[-3.15,.25],[-3.06,.94],[-2.76,1.2],[-2.1,1.2],[-1.66,1.02],
        [1.66,1.02],[2.1,1.2],[2.76,1.2],[3.06,.94],[3.15,.25]]
      add(new T.LatheGeometry(profile.map(([x,r])=>new T.Vector2(r,x)),n).rotateZ(-Math.PI/2),'#edcb92')
      // A separate node for each stripe allows 4 or 5 bands per instance.
      for(const [i,x] of [-2.45,-1.24,.03,1.27,2.45].entries()){
        const radius=i===0||i===4?1.21:1.03
        add(new T.CylinderGeometry(radius,radius,.38,n,1,true).rotateZ(-Math.PI/2).translate(x,0,0),'white','band'+i)
      }
      break
    }
    case 'fan':{
      const beige='#ead8b9',brown='#813b28'
      const holes=[[0,0,18.6]]
      for(const x of [-16,16])for(const z of [-16,16]){
        holes.push([x,z,2.2])
        for(const y of [-5,5])ring(x,y,z,2.85,.5,brown)
      }
      plate([[-18,-20],[18,-20],[20,-18],[20,18],[18,20],[-18,20],[-20,18],[-20,-18]],holes,10,beige,-5)
      for(let i=0;i<4;i++)add(new T.BoxGeometry(1.7,1.3,15).translate(0,-4.2,11.5)
        .rotateY(Math.PI*(i/2+.25)),beige)
      disk(0,.45,0,7.2,7.7,brown,'rotor')
      disk(0,4.35,0,5.85,.2,'#69311e','rotor')
      for(let i=0;i<7;i++){
        const shape=new T.Shape()
        shape.moveTo(5,-2)
        shape.bezierCurveTo(9,-2,13,-1,17,-5)
        shape.quadraticCurveTo(19,0,17,5)
        shape.quadraticCurveTo(11,8,5,2)
        shape.closePath()
        const blade=new T.ExtrudeGeometry(shape,{depth:.62,bevelEnabled:false,curveSegments:[10,6,3][lod]})
        blade.rotateX(-Math.PI/2+.52).rotateY(i*2*Math.PI/7)
        add(blade,brown,'rotor')
      }
      break
    }
    case 'dht11':{
      // Front grille faces +Y. Centre the full 23.5 mm length, including leads.
      const shell='#089ec7',rim='#0889af'
      box(0,1.95,-4,11.95,2.6,15.45,shell,.28)
      box(0,3.6,-4,11.6,.8,15.1,'#124456',.18)
      box(0,4.75,2,12,1.5,3.5,shell,.18)
      for(let i=0;i<6;i++){
        const z=-10.75+2*i
        box(0,4.75,z+0.75,12,1.5,.72,shell,.08)
        for(const x of [-1.25,1.25])box(x,4.75,z-.25,1.15,1.5,1.32,shell,.06)
        if(i===0||i===2||i===4){
          for(const x of [-5,5])box(x,4.75,z-.25,2,1.5,1.32,shell,.08)
        }
        if(mid)for(const x of [-2.5,0,2.5])box(x,4.02,z-.25,.88,.06,.78,i<2?metal:'#315357')
      }
      for(const x of [-3.74,3.74])box(x,4.75,-5.75,.82,1.5,12,shell,.07)
      for(const x of [-5.8,5.8])box(x,3.48,-4,.4,.72,15.25,rim,.08)
      // Two narrow openings on the rear cover in the Aosong outline drawing.
      for(const x of [-4.15,4.15])box(x,.33,-4,3.7,.66,15.5,shell,.16)
      box(0,.33,-4,2.65,.66,15.5,shell,.12)
      for(const z of [-10.35,2.35])box(0,.33,z,4.8,.66,2.8,shell,.1)
      if(mid){
        const mark=new T.PlaneGeometry(9.8,1.95)
        const uv=mark.attributes.uv
        for(let i=0;i<uv.count;i++)uv.setY(i,1-uv.getY(i))
        add(mark.rotateX(Math.PI/2).translate(0,-.01,-10.35),'white','ink')
      }
      for(const pin of moduleForDht.pins){
        const [x,y,z]=local(moduleForDht.type,pin.id)
        box(x,y,z-4,.49,.32,8,metal,.04,'headers')
        if(mid)box(x,y,z-7.35,.76,.38,1.3,metal,.05,'headers')
      }
      break
    }
    case 'dht22':{
      plate([[-7.55,-10],[-5.1,-15.1],[5.1,-15.1],[7.55,-10]],[[0,-12.2,1.5]],1.5,ivory)
      box(0,2.92,0,15.1,5.84,20,ivory,.5)
      box(0,5.9,-1.8,14.9,.15,14.6,'#5f6059')
      for(const z of [-8.7,-6.2,-3.7,-1.2,1.3,3.8])box(0,6.85,z,15.1,1.7,1.2,ivory)
      for(const x of [-3.65,-1.22,1.22,3.65])box(x,6.82,-2.45,1,1.72,14.7,ivory)
      box(0,6.8,7.55,15.1,1.8,4.9,ivory)
      box(0,6.8,-9.65,15.1,1.8,.7,ivory)
      print(0,7.74,7.45,12,4.5)
      for(const x of [-3.75,-1.25,1.25,3.75])box(x,2.5,14.25,.5,.5,8.5,metal)
      break
    }
    case 'hc-sr04':{
      board(22.6,10.2,21.2,8.7,'#09648e')
      print(0,1.55,1.5,10,6.8)
      box(0,2.4,-6.7,9,1.8,3.4,metal,.8)
      for(const x of [-13,13]){
        disk(x,7.5,0,8,12,metal)
        disk(x,13.54,0,7.1,.12,dark)
        disk(x,13.65,0,3.4,.15,'#575963')
        if(mid){
          ring(x,13.64,0,7.45,.46,metal)
          const steps=fine?10:5
          for(let i=-steps;i<=steps;i++){
            const d=i*6.6/steps,w=2*Math.sqrt(49-d*d)
            box(x+d,13.82,0,.16,.12,w,metal)
            box(x,13.86,d,w,.12,.16,metal)
          }
        }
      }
      box(0,2.65,10.3,10.16,2.3,2.4,dark)
      for(const i of [-1.5,-.5,.5,1.5]){
        box(i*2.54,2.5,12,.64,.64,7.8,metal)
        disk(i*2.54,1.9,8.6,.8,.9,metal,undefined,8)
      }
      break
    }
    case 'sg90':{
      box(0,9,0,22.2,18,11.8,blue,.65)
      plate([[-16.1,-5.9],[16.1,-5.9],[16.1,5.9],[-16.1,5.9]],[[-13.5,0,1.5],[13.5,0,1.5]],1.9,'#285cca',15)
      box(0,19.7,0,22.2,3.4,11.8,'#2658bd',.45)
      print(0,8,5.94,18,11,true)
      disk(5.2,23.1,0,5.9,3.5,blue)
      disk(5.2,26.3,0,2.5,3.1,ivory)
      const holes=fine?[-8,-6,-4,4,6,8].flatMap(x=>[[x,0,.6],[0,x,.6]]):[]
      plate([[-10,-1.4],[-2,-1.9],[-1.4,-10],[1.4,-10],[2,-1.9],[10,-1.4],[10,1.4],[2,1.9],[1.4,10],[-1.4,10],[-2,1.9],[-10,1.4]],holes,1.7,ivory,27.8,'horn')
      disk(0,29,0,2.75,2.7,ivory,'horn')
      disk(0,30.6,0,1.4,.8,metal,'horn')
      for(const [i,c] of ['#602c1f','#dc3822','#ff9722'].entries()){
        const curve=new T.CatmullRomCurve3([[10,3,i],[16,3,i],[19,2,i+3],[17,1,7+i],[6,1,7+i]].map(p=>new T.Vector3(...p)))
        add(new T.TubeGeometry(curve,mid?16:7,.47,mid?6:4),c)
      }
      box(3,1.5,8,6,2.8,4,dark,.15)
      break
    }
    case 'ldr':{
      for(const x of [-1.5,1.5])disk(x,1.1,0,.23,2.2,metal,undefined,8)
      disk(0,3.25,0,2.55,2.1,'#b65b29')
      disk(0,4.32,0,2.15,.05,'#ffe5c3')
      for(let i=-2;i<=2;i++){
        box(i*.7,4.37,0,.26,.05,2.7,'#772b1d')
        if(i<2)box(i*.7+.35,4.37,i%2?1.22:-1.22,.7,.05,.26,'#772b1d')
      }
      break
    }
    case 'potentiometer':{
      disk(0,3.4,0,8.5,6.8,metal)
      disk(0,7,0,8.4,.9,'#815638')
      for(const x of [-5,0,5]){
        box(x,6.5,8,2,1,6,metal)
        box(x,3.3,10.5,1,6.6,.7,metal)
      }
      disk(0,10,0,3.5,6,metal)
      if(fine)for(let j=0;j<6;j++)ring(0,8+j*.75,0,3.52,.13,metal)
      disk(0,18.5,0,2.8,11,'#909da4','metal')
      if(mid)for(let i=0;i<18;i++)add(new T.BoxGeometry(.3,8,.45).translate(2.85,20,0).rotateY(i*Math.PI/9),metal,'metal')
      box(0,24.05,0,5.6,.1,.7,dark)
      break
    }
    case 'led-rgb':{
      for(const x of [-1.5,-.5,.5,1.5])box(x,3.2,0,.36,6.4,.36,metal)
      disk(0,2.5,0,2.9,1,'#cedcdf','lens')
      disk(0,6.1,0,2.5,6.2,'#cedcdf','lens')
      add(new T.SphereGeometry(2.5,n,n/2,0,Math.PI*2,0,Math.PI/2).translate(0,9.2,0),'#cedcdf','lens')
      disk(0,6.5,0,1.25,.8,metal)
      break
    }
    case 'relay-module':{
      box(0,.75,0,32,1.5,20,'#172633')
      box(0,9.15,0,19.1,15.3,15.5,'#1864aa',.55)
      print(0,16.85,0,17,11)
      for(const z of [-5,0,5]){
        box(-12.8,5.75,z,6.1,8.5,4.95,'#1883ad',.25)
        disk(-12.8,10.05,z,1.65,.2,metal)
        box(-12.8,10.19,z,3,.12,.45,dark)
        box(-15.89,4.9,z,.11,3,3.5,dark)
      }
      box(12.4,2.7,-1.5,3.8,2.4,6,dark)
      if(mid)for(let i=-2;i<=2;i++)box(12.4,2,-1.5+1.15*i,5.4,.6,.45,metal)
      disk(12.4,2.6,5.5,1.35,2.2,'#446855','indicator')
      break
    }
    case 'buzzer-passive':{
      for(const x of [-2.5,2.5])disk(x,.8,0,.24,1.6,metal,undefined,8)
      disk(0,4.85,0,6.1,6.5,'#20232a')
      if(mid)ring(0,8.04,0,5.86,.2,'#3b3f45')
      disk(0,8.16,0,1.35,.12,'#050607','indicator')
      print(0,8.2,3.3,5.8,2.6)
      break
    }
    case 'ssd1306-i2c':{
      board(13.75,13.85,11.5,11.5,'#144b8c')
      box(0,2.32,0,26,1.6,16,'#101821',.48)
      print(0,1.56,-10.75,10,4)
      for(const i of [-1.5,-.5,.5,1.5]){
        disk(i*2.54,1.63,11,.94,.3,gold,'metal',12)
        box(i*2.54,2.6,11,.64,2,.64,metal)
      }
      break
    }
    case usbSupply:{
      const t=1.02
      pcb(family,t,'#0e3270')
      // Outline from the 4UCONN_20329 package. Its 2.5 mm height is approximate.
      box(0,t+1.25,-2.61,7.5,2.5,4.9,metal,.5)
      box(0,t+1.3,-5.13,6.9,1.75,.16,dark)
      box(0,t+1.55,-5.2,4.4,.45,.14,'#d9d5c8')
      if(mid)for(const s of opposite){
        box(s*4.05,t+.3,-2.66,.9,.6,1.6,metal)
        box(s*1.7,t+2.52,-1.7,.75,.06,1.5,dark)
      }
      for(const [x,y,z] of Object.values(hardwareFor(family).at)){
        for(const face of [y-.01,-.01])disk(x,face,z,.88,.05,gold,'headers')
        for(const face of [y+.02,-.03])disk(x,face,z,.5,.05,dark,'headers')
      }
      break
    }
    case levelShifter:{
      const t=1.6
      pcb(family,t,'#8f1015')
      for(const [x,y,z] of Object.values(hardwareFor(family).at)){
        for(const face of [y-.01,-.01])disk(x,face,z,.94,.05,metal,'headers')
        for(const face of [y+.02,-.03])disk(x,face,z,.51,.05,dark,'headers')
      }
      for(const x of [-5.66,-1.8,1.98,5.74]){
        box(x,t+.6,-.08,2.9,1,1.3,'#1c1d20',.12)
        for(const [dx,dz] of [[-.95,1.05],[.95,1.05],[0,-1.2]])box(x+dx,t+.12,dz-.08,.42,.22,.75,metal)
        for(const z of [2.62,-2.62])chip(x,t,z,1.6,.45,.8,'#1a1b1e')
      }
      break
    }
    case dividerModule:{
      const t=1.6
      pcb(family,t,'#24262b')
      // Screw terminal, wire entry towards -X, sloped shoulder.
      const profile=[[-8,t],[-8,t+5.6],[-6.3,t+10.3],[-.2,t+10.3],[.8,t+6],[.8,t]]
      const side=new T.Shape(profile.map(([x,y])=>new T.Vector2(x,y)))
      add(new T.ExtrudeGeometry(side,{depth:11,bevelEnabled:false}).translate(0,0,-5.5),'#5cab54')
      for(const z of [-2.54,2.54]){
        disk(-3.7,-.02,z,1,.08,metal)
        disk(-3.7,t+10.3,z,1.95,.1,'#2e5f2a')
        disk(-3.7,t+10.33,z,1.75,.14,metal)
        if(mid)for(const turn of [0,Math.PI/2])
          add(new T.BoxGeometry(2.7,.05,.5).rotateY(turn+.6).translate(-3.7,t+10.41,z),'#55585c')
        box(-8.01,t+2.7,z,.1,3.4,3.4,'#23431f')
      }
      // Horizontal PH2.0 housing, opening towards +X.
      box(11.7,t+2.4,0,6.8,4.8,10,ivory,.3)
      box(15.05,t+2.7,0,.2,3.4,7.6,'#b9b5a8')
      for(const s of opposite){box(8,t+1.6,s*4.5,2.4,3.2,1,ivory,.1);box(12.4,t+4.82,s*2.6,3,.06,.8,'#c2beb0')}
      for(const z of [-2,0,2]){box(7,t+.15,z,2.6,.28,.55,metal);box(8.2,t+1,z,.4,1.8,.5,metal)}
      chip(2.8,t,-3.8,2,.5,1.25,'#1c1c1f');chip(2.8,t,-.5,2,.5,1.25,'#1c1c1f');chip(2.8,t,2.8,2,.5,1.25,'#1c1c1f')
      box(3,t+.45,6.2,2.2,.9,1.25,'#e9f1e4')
      if(mid)for(const s of opposite)box(3+s*1.45,t+.3,6.2,.8,.6,1.25,metal)
      break
    }
    case fullPlate:{
      const [w,d,h]=hardwareFor(family).body
      box(0,h/2-.01,0,w,h-.02,d,'#eeebe1',.6)
      print(0,h+.005,0,w-.4,d-.4)
      // The centre trench is open at both short ends.
      if(mid)for(const s of opposite)box(0,h-1.6,s*d/2,3,3.2,.08,'#bdb8ac')
      if(fine)for(const {id} of hardwareFor(family).pins){
        const [x,,z]=local(family,id)
        box(x,h+.02,z+.3,.72,.03,.12,'#ac9567')
      }
      break
    }
    case spdtSwitch:{
      // Catalogue p.187: 11.6 x 4.0 x 5.4 body on 4.7 mm terminals.
      const foot=4.7
      box(0,foot+2.7,0,11.6,5.4,4,'#1d1e20',.2)
      box(0,foot+5.42,0,6.4,.05,2.3,'#0b0c0d')
      box(-1.25,foot+6.4,0,2,2,2,'#2f3135',.1,'actuator')
      if(mid)for(let i=-1;i<2;i++)box(-1.25+i*.55,foot+7.42,0,.2,.06,1.9,'#45484d',0,'actuator')
      if(mid)for(const s of opposite)box(s*5.82,foot+2.6,0,.06,3,2.4,'#2b2c2f')
      box(0,foot-.02,0,11,.1,3.4,'#8a5a34')
      for(const x of [-2.5,0,2.5]){
        box(x,foot/2+.3,0,.6,foot-.6,.5,metal,0,'headers')
        add(new T.ConeGeometry(.35,.6,fine?8:4).rotateX(Math.PI).translate(x,.3,0),metal,'headers')
      }
      break
    }
    case reedSwitch:{
      const y=1.1,r=.9
      const glass=[[-5.08,.2],[-4.8,.6],[-4.3,r],[4.3,r],[4.8,.6],[5.08,.2]]
      add(new T.LatheGeometry(glass.map(([x,q])=>new T.Vector2(q,x)),[32,16,12][lod]).rotateZ(-Math.PI/2).translate(0,y,0),'#8ccbb9','lens')
      // Overlapping blades with an open gap. The contact state is not drawn.
      box(-2,y-.13,0,5.4,.12,.75,metal)
      box(2,y+.13,0,5.4,.12,.75,metal)
      for(const s of opposite){
        box(s*5.6,y,0,1.3,.22,.5,metal)
        box(s*6.22,y/2+.05,0,.2,y,.6,metal)
        box(s*7.02,.1,0,1.58,.2,1,metal,.05)
        if(mid)disk(s*7.02,.21,0,.3,.02,'#aeb5ba')
      }
      break
    }
    case glassFuse:{
      const y=2.6
      const tube=(r,length,x,c,group)=>add(new T.CylinderGeometry(r,r,length,[32,16,12][lod]).rotateZ(Math.PI/2).translate(x,y,0),c,group??'metal')
      for(const s of opposite){
        tube(2.6,5.1,s*7.45,metal)
        if(mid)tube(2.35,.12,s*10.0,'#aab0b4')
      }
      tube(2.3,10,0,'#dfeceb','lens')
      tube(.09,10.4,0,'#8f8a80','metal')
      if(mid)tube(2.62,.25,-5.3,'#b8bec2')
      break
    }
    case 'vishay-k104k15x7r':{
      // Dipped epoxy: a rounded bead over the seating plane, size code 15.
      const bead=new T.SphereGeometry(1,n,[20,10,6][lod])
      const at=bead.attributes.position
      for(let i=0;i<at.count;i++){
        const f=q=>Math.sign(q)*Math.abs(q)**.72
        at.setXYZ(i,2*f(at.getX(i)),2+2*f(at.getY(i)),1.3*at.getZ(i))
      }
      bead.computeVertexNormals()
      add(bead,'#23242a')
      break
    }
    case polarCapacitor:{
      const tall=11.5
      disk(0,tall/2+.1,0,4,tall-.5,'#17181c')
      disk(0,tall-.12,0,3.55,.24,'#c3c8cc')
      if(mid)for(const turn of [0,Math.PI/2])add(new T.BoxGeometry(5.2,.04,.18).rotateY(turn).translate(0,tall-.02,0),'#7c8287','metal')
      ring(0,tall-.25,0,3.72,.26,'#1f2025')
      disk(0,.12,0,3.6,.24,'#2b2622')
      // The light stripe faces the negative lead, +X.
      add(new T.CylinderGeometry(4.02,4.02,tall-1,[12,6,3][lod],1,true,Math.PI/2-.42,.84).translate(0,tall/2+.1,0),'#cfd3d8')
      if(mid)for(const y of [3,5.7,8.4])box(4.03,y,0,.05,1.3,.42,'#24262b')
      break
    }
    case coil:{
      disk(0,6,0,4.35,11.6,'#16171b')
      disk(0,11.9,0,3.9,.2,'#5b5f66')
      ring(0,11.75,0,4.05,.25,'#202227')
      disk(0,.1,0,3.9,.2,'#5b5f66')
      if(fine)for(const y of [2.4,9.6])ring(0,y,0,4.33,.06,'#2a2c32')
      break
    }
    case thermistor:{
      const bead=new T.SphereGeometry(1,n,[18,10,6][lod]).scale(1.65,2.3,1.5).translate(0,3.7,0)
      add(bead,'#2c2f35')
      add(new T.CylinderGeometry(.72,1.5,1.7,n).scale(1,1,.8).translate(0,.85,0),'#2c2f35')
      add(new T.SphereGeometry(.62,Math.max(8,n/2),6).translate(0,5.4,0),'#2f6fd0')
      break
    }
    case 'vishay-1n4148':case 'vishay-1n4007':case zenerDiode:{
      const [length,wide]=hardwareFor(family).body,r=wide/2,signal=family==='vishay-1n4148'
      const count=[32,16,12][lod],e=signal?.35:.12
      const outline=[[-length/2,signal?r*.55:r-.1],[-length/2+e,r],[length/2-e,r],[length/2,signal?r*.55:r-.1]]
      for(const s of opposite)outline[s<0?'unshift':'push']([s*length/2,.02])
      add(new T.LatheGeometry(outline.map(([x,q])=>new T.Vector2(q,x)),count).rotateZ(-Math.PI/2).translate(0,r,0),signal?'#d0622b':'#1b1c20',signal?'lens':'plastic')
      // Cathode band towards the second lead, +X.
      const wide2=signal?.62:.55
      add(new T.CylinderGeometry(r+.012,r+.012,wide2,count,1,true).rotateZ(Math.PI/2).translate(length/2-(signal?.75:.85),r,0),signal?'#141416':'#c9ccd0')
      if(signal){
        for(const s of opposite)add(new T.CylinderGeometry(.42,.42,1.25,count).rotateZ(Math.PI/2).translate(s*.85,r,0),metal,'metal')
        box(0,r,0,.4,.5,.5,'#3a3d44')
      }else if(mid)add(new T.TorusGeometry(r-.05,.05,4,count).rotateY(Math.PI/2).translate(-length/2+.12,r,0),'#26282d')
      break
    }
    case bridgeRectifier:{
      // MKT-N04D: 8.28 x 6.35 x 2.75 body on 4.25 mm leads. Chamfer on the plus side.
      const y=4.25,h=2.75
      const side=new T.Shape([[-4.14,y],[4.14,y],[4.14,y+h-1],[3.2,y+h],[-4.14,y+h]].map(([a,b])=>new T.Vector2(a,b)))
      add(new T.ExtrudeGeometry(side,{depth:6.35,bevelEnabled:false}).translate(0,0,-3.175),'#1d1e22')
      for(const x of [-2.55,2.55])for(const s of opposite){
        box(x,y+1.45,s*3.5,1,.28,.9,metal,0,'headers')
        box(x,y+.45,s*3.81,1,2.1,.28,metal,0,'headers')
        box(x,1.75,s*3.81,.52,3.5,.28,metal,0,'headers')
      }
      const mark=(x,z,w,d)=>box(x,y+h+.012,z,w,.03,d,'#e8eaec')
      mark(-2.55,-2,1,.22);mark(2.35,-2,1,.22);mark(2.35,-2,.22,1)
      for(const x of [-2.55,2.35]){mark(x-.3,1.95,.5,.2);mark(x+.3,2.1,.5,.2)}
      if(mid)for(const s of opposite)box(0,y+1.45,s*3.18,8.1,.06,.03,'#33353b')
      if(fine)for(const x of [-2.55,2.55])for(const s of opposite)disk(x,.05,s*3.81,.2,.1,metal,'headers',8)
      break
    }
    case trimPot:{
      // 6.60 x 4.88 x 6.99 body on 5.46 mm pins. Rotor centre 3.84 mm from the front.
      const y=5.46,blue='#1f63b5'
      box(0,y+2.44,.35,6.6,4.88,6.29,blue,.15)
      box(0,y+2.1,-3.1,5.2,4.2,.79,blue)
      for(const x of [-2.2,0,2.2])if(mid)box(x,y+2.2,3.48,.55,3.6,.03,'#184f92')
      disk(0,y+4.86,-.345,2.45,.06,'#12386a')
      disk(0,y+4.87,-.345,1.95,.08,'#e9ecef')
      for(const turn of [0,Math.PI/2])add(new T.BoxGeometry(2.77,.05,.64).rotateY(turn+.5).translate(0,y+4.9,-.345),'#5d646c')
      box(-2.5,y+4.875,2.9,.5,.01,.5,'#dfe7f2')
      for(const [x,,z] of Object.values(hardwareFor(family).at)){
        disk(x,y/2,z,.23,y,metal,'headers',[12,8,6][lod])
      }
      break
    }
    case lightModule:{
      const t=1.6
      pcb(family,t,'#1b1d20')
      box(.25,t+1.25,8.15,7.62,2.5,2.4,dark)
      for(const [x,,z] of Object.values(hardwareFor(family).at)){
        box(x,t+1.4,8.15,.64,3,.64,metal,0,'headers')
        box(x,3,(8.15+z+1.2)/2,.64,.64,z+1.2-8.15,metal,0,'headers')
      }
      chip(.25,t,4.6,2,.5,1.25,'#1c1c1f')
      // LDR folded over the board edge, GL5528 outline.
      const face=new T.CylinderGeometry(2.55,2.55,2.1,[32,16,12][lod]).scale(1,1,.86).rotateX(-Math.PI/2).translate(.25,3.8,-12.6)
      add(face,'#b4573a')
      add(new T.CylinderGeometry(2.3,2.3,.05,[32,16,12][lod]).scale(1,1,.84).rotateX(-Math.PI/2).translate(.25,3.8,-13.68),'#f0dcc0')
      if(mid)for(let i=-2;i<=2;i++)add(new T.BoxGeometry(2.6,.24,.05).translate(.25,3.8+i*.62,-13.72),'#8a2a1c')
      for(const x of [-1.7,2.2]){
        const wire=new T.CatmullRomCurve3([[x,t,.8],[x,t+1.1,-.6],[x,3.5,-6],[x*.77+.05,3.8,-11.6]].map(q=>new T.Vector3(...q)))
        add(new T.TubeGeometry(wire,[14,7,4][lod],.25,[8,5,4][lod]),metal,'metal')
        disk(x,t+.05,.8,.85,.12,metal)
      }
      break
    }
    case 'onsemi-p2n2222a':case 'onsemi-2n3906':{
      // Case 29-11 with leads formed to 2.54 mm. The flat, marked side faces +Z.
      const shape=new T.Shape(),r=2.4,flat=1.3,start=Math.asin(flat/r),steps=[28,14,8][lod]
      for(let i=0;i<=steps;i++){
        const a=start-i*(Math.PI+2*start)/steps
        shape[i?'lineTo':'moveTo'](r*Math.cos(a),-r*Math.sin(a))
      }
      shape.closePath()
      add(new T.ExtrudeGeometry(shape,{depth:4.8,bevelEnabled:false}).rotateX(-Math.PI/2).translate(0,8,0),'#1b1c1f')
      if(mid)print(0,10.4,flat+.012,3.6,1.8,true)
      for(const i of [-1,0,1]){
        const path=new T.CatmullRomCurve3([[i*1.27,8.1,0],[i*1.35,7.4,0],[i*2.48,5.9,0],[i*2.54,5.2,0],[i*2.54,0,0]].map(q=>new T.Vector3(...q)))
        add(new T.TubeGeometry(path,[16,8,5][lod],.24,[8,6,4][lod]),metal,'headers')
      }
      break
    }
    case 'infineon-irlz44n':case 'onsemi-fqp27p06':case regulator:{
      // TO-220: marked face +Z, metal tab at the back, 13.5 mm leads.
      const y=13.5
      const tab=new T.Shape([[-5.1,y+7.4],[5.1,y+7.4],[5.1,y+15.4],[-5.1,y+15.4]].map(([a,b])=>new T.Vector2(a,b)))
      const hole=new T.Path();hole.absarc(0,y+12.4,1.9,0,Math.PI*2);tab.holes.push(hole)
      add(new T.ExtrudeGeometry(tab,{depth:1.3,bevelEnabled:false,curveSegments:[14,7,4][lod]}).translate(0,0,-2.5),metal,'metal')
      box(0,y+4.4,-2.44,8.4,8.6,.12,metal)
      box(0,y+4.4,-.2,10.2,8.8,4.4,'#1b1c1f',.25)
      if(mid)print(0,y+4.6,2.012,8,4,true)
      for(const x of [-2.54,0,2.54]){
        box(x,y-1.9,0,1.35,3.8,.5,metal,0,'headers')
        box(x,(y-3.8)/2+.3,0,.75,y-4.4,.5,metal,0,'headers')
        if(mid)add(new T.ConeGeometry(.42,.6,4).rotateY(Math.PI/4).rotateX(Math.PI).translate(x,.3,0),metal,'headers')
        else box(x,.3,0,.5,.6,.4,metal,0,'headers')
      }
      break
    }
    case 'sharp-pc817x':{
      const y=3
      box(0,y+1.75,0,6.5,3.5,4.58,'#1b1c1f',.3)
      disk(-2.4,y+3.5,-1.4,.42,.03,'#8d9196')
      if(mid)print(.4,y+3.515,.5,4.2,2.1)
      for(const s of opposite)for(const z of [-1.27,1.27]){
        box(s*3.5,y+1.85,z,.7,.26,1.2,metal,0,'headers')
        box(s*3.81,y+.95,z,.26,2,1.2,metal,0,'headers')
        box(s*3.81,1.4,z,.26,2.8,.5,metal,0,'headers')
        if(fine)disk(s*3.81,.03,z,.13,.06,metal,'headers',8)
      }
      break
    }
    case 'duracell-mn1500':case 'panasonic-ncr18650b':{
      const small=family==='duracell-mn1500',[length,wide]=hardwareFor(family).body,r=wide/2,count=[36,20,12][lod]
      const tube=(q,from,to,c,group)=>add(new T.CylinderGeometry(q,q,to-from,count).rotateZ(Math.PI/2).translate((from+to)/2,r,0),c,group)
      const nub=small?1:.6,left=-length/2,right=length/2
      if(small){tube(r,left+.4,right-nub-17,'#1b1c1f');tube(r,right-nub-17,right-nub-.4,'#c47a45','metal')}
      else tube(r,left+.3,right-nub-.3,'#2f8f5b')
      tube(r-.7,left,left+.5,metal,'metal')
      tube(r-.9,right-nub-.5,right-nub,small?metal:'#e8ece9',small?'metal':'plastic')
      tube(small?2.6:3.3,right-nub-.1,right,metal,'metal')
      if(mid)for(const x of [left+.45,right-nub-.45])add(new T.TorusGeometry(r-.18,.18,fine?8:4,count).rotateY(Math.PI/2).translate(x,r,0),small&&x>0?'#c47a45':small?'#1b1c1f':'#2f8f5b')
      // Polarity marks along the top of the sleeve.
      box(right-nub-6,wide-.02,0,3,.06,.6,'#f4f5f4');box(right-nub-6,wide-.02,0,.6,.06,3,'#f4f5f4')
      box(left+6,wide-.02,0,3,.06,.6,'#f4f5f4')
      break
    }
    case 'adafruit-258':{
      // 5.0 x 35 x 62 pouch, protection board under the tape, JST-PH plug.
      box(-16.2,2.5,0,55.6,5,34.2,'#c9cdd1',1.1)
      box(-16.2,2.5,0,55.6,1.2,35,'#b4b9be',.2)
      box(14.5,2.5,0,7,4.4,33.4,'#d39a35',.5)
      if(mid)for(const z of [-9,9])box(17.9,2.6,z,.2,2.4,8,'#e0a848')
      for(const [z,c] of [[-1,'#d02a2e'],[1,'#1b1c1f']]){
        const path=new T.CatmullRomCurve3([[17,3,z*2],[22,4,z*2.4],[27,3,z+3],[32,3,z*1.1],[38,2.6,z]].map(q=>new T.Vector3(...q)))
        add(new T.TubeGeometry(path,[26,12,6][lod],.7,[10,6,4][lod]),c)
        box(43.4,2.5,z,.5,1.1,1.1,metal,0,'metal')
      }
      box(40.2,2.4,0,7,4.6,6,ivory,.25)
      box(42.4,4.72,0,2.4,.1,2.4,'#d8d4c8')
      break
    }
    case buckModule:{
      const t=1.6
      pcb(family,t,'#122c5c')
      for(const [x,z] of [[-13.6,3.2],[14.4,-3.2]]){
        box(x,t+.8,z,8.3,1.6,8.3,dark,.2)
        disk(x,t+5.6,z,4,8.2,'#d5d9db')
        add(new T.CylinderGeometry(3.96,3.96,.05,n,1,false,0,Math.PI*.8).translate(x,t+9.72,z),'#5d6166')
      }
      box(-4.6,t+2.3,-3.6,10,4.5,8.6,'#1b1c1f',.2)
      box(-4.6,t+.7,-8.6,10,1.3,1.6,metal)
      if(mid)for(let i=-2;i<=2;i++)box(-4.6+i*1.7,t+.6,2.2,.8,.5,3.4,metal)
      box(5.4,t+3.2,3,12,6.2,12,'#25272b',1.4)
      disk(5.4,t+6.35,3,4.6,.2,'#36393e')
      box(5,t+5,-8,9.5,10,4.8,'#2467b8',.15)
      disk(1.6,t+10.6,-8,1.1,1.4-.6,'#c9a24a','metal')
      box(1.6,t+11.1,-8,1.8,.6,.35,'#7d6426')
      box(-10.2,t+1,-6.6,2.6,2,4.4,dark,.1)
      for(const [x,,z] of Object.values(hardwareFor(family).at)){
        box(x,t+.03,z,2.6,.06,2.6,metal,0,'headers')
        disk(x,t+.07,z,.65,.03,dark,'headers')
        box(x,-.01,z,2.6,.04,2.6,metal,0,'headers')
      }
      break
    }
    case boostModule:{
      const t=1.6
      pcb(family,t,'#101114')
      box(-2.03,t+1.5,.13,5,3,5,'#2b2d31',.35)
      box(2.16,t+.3,.13,1.6,.6,1.6,'#1b1c1f')
      if(mid)for(const s of opposite)for(const dz of [-.5,0,.5])box(2.16+s*.95,t+.08,.13+dz,.35,.12,.24,metal)
      for(const [x,z] of [[2.54,2.29],[-2.54,4.19],[2.54,4.17]])chip(x,t,z,2,.9,1.25,'#c29a5c')
      for(const [x,z] of [[2.41,-2.67],[3.94,-.1],[3.94,-3.17]])chip(x,t,z,1.6,.45,.8,'#1a1b1e','z')
      for(const [x,y,z] of Object.values(hardwareFor(family).at)){
        for(const face of [y-.01,-.01])disk(x,face,z,.9,.05,gold,'headers')
        for(const face of [y+.02,-.03])disk(x,face,z,.5,.05,dark,'headers')
      }
      break
    }
    case 'adafruit-1085':{
      const t=1.6
      pcb(family,t,'#0e3270')
      box(7.62,t+.5,-.95,3,.9,3,'#1b1c1f',.12)
      if(mid)for(const s of opposite)for(let i=-2;i<=2;i++)box(7.62+s*1.95,t+.12,-.95+i*.5,1,.16,.24,metal)
      for(const [x,z,c,along] of [[7.62,-3.75,'#b58a55','x'],[-10.16,1.33,'#b58a55','x'],[-6.35,-1.71,'#1a1b1e','z'],[-3.81,-1.71,'#1a1b1e','z'],
        [-1.27,-1.71,'#1a1b1e','z'],[1.27,-1.71,'#1a1b1e','z'],[-11.18,-1.71,'#4a4d54','z'],[-8.89,-1.71,'#4a4d54','z']])chip(x,t,z,2,.6,1.25,c,along)
      for(const [x,y,z] of Object.values(hardwareFor(family).at)){
        for(const face of [y-.01,-.01])disk(x,face,z,.89,.05,gold,'headers')
        for(const face of [y+.02,-.03])disk(x,face,z,.5,.05,dark,'headers')
      }
      break
    }
    default:throw Error(family)
  }
  return finish(pivot,atlas)
}

const moduleForDht=training.find(m=>m.family==='dht11')
const families=[...training.map(m=>m.family),...extra]
const latest=Math.max(...['bake-models.mjs','pack-model.mjs','../../../packages/scene-3d/layout.ts',
  '../../../packages/catalog/omron-b3f-1000/mechanical.json',
  '../../../packages/catalog/omron-b3f-1000/anchors.json','../../../packages/catalog/training.ts','../../../packages/catalog/lab-dht11/part.json',
  '../../../packages/catalog/hardware.ts',...hardware.flatMap(({type})=>['part','anchors','mechanical']
    .filter(name=>name!=='anchors'||existsSync(new URL('../../../packages/catalog/'+type+'/anchors.json',import.meta.url))).map(name=>'../../../packages/catalog/'+type+'/'+name+'.json')),
  ...[esp,bread].map(type=>'../../../packages/catalog/'+type+'/part.json')]
  .map(path=>statSync(new URL(path,import.meta.url)).mtimeMs))
if(process.argv.includes('--ensure')&&families.every(f=>[0,1,2].every(i=>{
  const file=statSync(new URL(f+'-'+i+'.glb',output),{throwIfNoEntry:false})
  return file?.size&&file.mtimeMs>=latest
})))process.exit(0)
const channel=process.env.IOTLAB_BROWSER||(existsSync(chromium.executablePath())?'chromium':'chrome')
const browser=await chromium.launch({channel})
try{
  const page=await browser.newPage()
  for(const family of families){
    const sizes=[]
    for(const lod of [0,1,2]){
      const label=labels[family]
      const atlas=label&&lod<2?(await page.evaluate(artwork,{label,size:lod===0?512:128}))
        .slice(0,lod===0?2:1).map(b=>Buffer.from(b,'base64')):[]
      if(family===esp||family===bread){
        const pins=spec({type:family,version:1}).pins.map(({id,label})=>({id,label,at:local(family,id)}))
        const png=await page.evaluate(surface,{pcb:family===esp,pins,pixels:[1024,512,256][lod]})
        atlas.push(Buffer.from(png,'base64'))
      }
      if(silk[family]){
        const pads=Object.values(hardwareFor(family).at).filter(([,y])=>y<1.7).map(([x,,z])=>[x,z])
        atlas.push(Buffer.from(await page.evaluate(boardArt,{...silk[family],pads,pixels:[1024,512,256][lod]}),'base64'))
      }
      if(family===fullPlate){
        const {body:[w,,],pins}=hardwareFor(family),holes=pins.map(({id})=>{const [x,,z]=local(family,id);return [id,x,z]})
        atlas.push(Buffer.from(await page.evaluate(plateArt,{w:w-.4,h:hardwareFor(family).body[1]-.4,holes,pixels:[2048,1024,512][lod]}),'base64'))
      }
      const glb=make(family,lod,atlas)
      writeFileSync(new URL(family+'-'+lod+'.glb',output),glb)
      sizes.push(glb.length)
    }
    console.log(family,sizes)
  }
}finally{await browser.close()}
