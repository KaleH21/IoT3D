// Run with node apps/web/tools/bake-models.mjs. Only local geometry and artwork.
import {chromium} from '@playwright/test'
import {existsSync,mkdirSync,statSync,writeFileSync} from 'node:fs'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {batch} from './pack-model.mjs'
import {training} from '../../../packages/catalog/training.ts'
import button from '../../../packages/catalog/omron-b3f-1000/mechanical.json' with {type:'json'}

import {local} from '../../../packages/scene-3d/layout.ts'
import {board as esp,plate as bread,tactileButton,spec} from '../../../packages/model/lab.ts'
const extra=[esp,bread,tactileButton,'led-red','resistor','fan']
const output=new URL('../src/models/',import.meta.url)
mkdirSync(output,{recursive:true})
const metal='#d5d9db',ivory='#fffdf1',dark='#171c24',blue='#194aa6',gold='#efb853'
const opposite=[-1,1]
const labels={
  dht22:['#efece2','#676451','AOSONG AM2302','DHT22'],
  'hc-sr04':['#09648e','#fff','HC-SR04','Vcc Trig Echo Gnd'],
  sg90:['#14161e','#ffc34e','TOWER PRO','Micro Servo','9g   SG90'],
  'relay-module':['#1864aa','#fff','SONGLE','SRD-05VDC-SL-C'],
  'ssd1306-i2c':['#144b8c','#fff','SSD1306'],
  'buzzer-passive':['#212327','#a8aaaf','PS1240']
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
  ctx.strokeRect(3,3,size-6,size/2-6)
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
    if(!mid&&family!==esp&&family!==bread)return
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
  function board(w,d,dx,dz,c){
    const holes=opposite.flatMap(a=>opposite.map(b=>[a*dx,b*dz,.9]))
    plate([[-w,-d],[w,-d],[w,d],[-w,d]],holes,1.5,c)
    if(mid)for(const [x,z] of holes)ring(x,1.51,z,1.08,.16,gold)
  }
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
    default:throw Error(family)
  }
  return finish(pivot,atlas)
}

const families=[...training.map(m=>m.family),...extra]
const latest=Math.max(...['bake-models.mjs','pack-model.mjs','../../../packages/scene-3d/layout.ts',
  '../../../packages/catalog/omron-b3f-1000/mechanical.json',
  '../../../packages/catalog/omron-b3f-1000/anchors.json','../../../packages/catalog/training.ts',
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
      const glb=make(family,lod,atlas)
      writeFileSync(new URL(family+'-'+lod+'.glb',output),glb)
      sizes.push(glb.length)
    }
    console.log(family,sizes)
  }
}finally{await browser.close()}
