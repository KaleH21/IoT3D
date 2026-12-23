export type Vehicle='car'|'drone'
export type Assembly={version:1,car:string[],drone:string[]}
export const empty=():Assembly=>({version:1,car:[],drone:[]})
export type Slot={id:string,name:string,kind:string,x:number,y:number,z:number,needs:string[]}
// Mount coordinates in mm. Forward is -Z. Each cable is an independent virtual harness.
function slot(id:string,name:string,kind:string,x:number,y:number,z:number,...needs:string[]):Slot {
  return {id,name,kind,x,y,z,needs}
}
function cable(id:string,name:string,a:string,b:string){
  return slot(id,name,'cable',0,0,0,a,b)
}
const common=[
  slot('battery','Pin ảo','battery',0,55,45,'base'),
  slot('control','Bộ điều khiển','control',0,57,-31,'base'),
  cable('power','Pin → điều khiển','battery','control')
]
const sides=['trái','phải']
export const kits:Record<Vehicle,Slot[]>={
  car:[
    slot('base','Khung xe 2WD','frame',0,36,0),
    slot('caster','Bánh tự do','caster',0,16,85,'base'),
    ...common,
    slot('driver','Driver hai kênh','driver',0,50,-86,'base'),
    cable('supply','Pin → driver','battery','driver'),
    cable('signal','Điều khiển → driver','control','driver'),
    ...sides.flatMap((side,i)=>{
      const d=i?1:-1
      return [
        slot('motor'+i,'Động cơ DC '+side,'motor',d*64,30,-20,'base'),
        slot('wheel'+i,'Bánh '+side,'wheel',d*102,30,-20,'motor'+i),
        cable('lead'+i,'Driver → DC '+side,'driver','motor'+i)
      ]
    }),
    slot('range','Đầu đo khoảng cách','range',0,64,-118,'base'),
    cable('echo','Đầu đo → điều khiển','range','control')
  ],
  drone:[
    slot('base','Đế trung tâm','hub',0,36,0),
    ...common,
    ...['trước trái','trước phải','sau trái','sau phải'].flatMap((side,i)=>{
      const x=i%2?135:-135,z=i<2?-135:135
      const spin=i===0||i===3?'CW':'CCW'
      return [
        slot('arm'+i,'Tay '+side,'arm',x/2,34,z/2,'base'),
        slot('esc'+i,'ESC '+side,'esc',x*.62,49,z*.62,'arm'+i),
        slot('rotor'+i,'BLDC '+side,'rotor',x,56,z,'arm'+i),
        slot('prop'+i,'Cánh '+spin+' '+side,spin,x,82,z,'rotor'+i),
        cable('feed'+i,'Pin → ESC '+side,'battery','esc'+i),
        cable('input'+i,'Điều khiển → ESC '+side,'control','esc'+i),
        cable('phase'+i,'ESC → BLDC '+side,'esc'+i,'rotor'+i)
      ]
    })
  ]
}
export function validAssembly(a:Assembly){
  return !!a&&a.version===1&&Object.keys(a).length===3&&(['car','drone'] as const).every(v=>{
    const ids=a[v]
    return Array.isArray(ids)&&ids.length<=kits[v].length&&new Set(ids).size===ids.length&&
      ids.every(id=>kits[v].find(s=>s.id===id)?.needs.every(n=>ids.includes(n)))
  })
}
export function toggleSlot(v:Vehicle,ids:string[],id:string){
  const result=new Set(ids)
  if(result.has(id))result.delete(id)
  else result.add(id)
  // Slots are topologically sorted, so removing a mount detaches all descendants.
  return kits[v].filter(s=>{
    if(!s.needs.every(n=>result.has(n)))result.delete(s.id)
    return result.has(s.id)
  }).map(s=>s.id)
}
export function missing(v:Vehicle,ids:string[]){
  return kits[v].filter(s=>!ids.includes(s.id)&&!['range','echo'].includes(s.id))
}

export const origin=()=>({x:0,z:0,y:0,yaw:0,vy:0,speed:0,angle:[0,0,0,0],time:0})
export type Pose=ReturnType<typeof origin>
export const stepSeconds=1/120
// Retain fractional steps across frames and command changes. Limit catch-up after a long pause.
export function physicsClock(){
  let fraction=0
  return (elapsedMs:number,advance:()=>void)=>{
    if(!Number.isFinite(elapsedMs)||elapsedMs<=0)return
    fraction+=Math.min(elapsedMs,150)/(stepSeconds*1000)
    const count=Math.floor(fraction+1e-9)
    fraction-=count
    for(let i=0;i<count;i++)advance()
  }
}
const clamp=(x:number,max:number)=>Math.max(-max,Math.min(max,x))
export function distance(p:Pose,wall:number,reverse:boolean){
  const cos=Math.cos(p.yaw)
  const ray=(p.z-.118*cos+wall)/(reverse?-cos:cos)
  return ray>=0&&ray<=3?ray:Infinity
}
export type Command={forward:number,turn:number,lift:number,wall:number,reverse:boolean,avoid:boolean,payload:number,cut:boolean}
export function tick(v:Vehicle,ids:string[],p:Pose,c:Command){
  const dt=stepSeconds
  p.time++
  const enabled=!c.cut&&ids.includes('power')
  if(v==='car'){
    const stop=c.avoid&&ids.includes('echo')&&distance(p,c.wall,c.reverse)<.28
    const drive=enabled&&ids.includes('supply')&&ids.includes('signal')
    const [l,r]=[0,1].map(i=>drive&&ids.includes('lead'+i)&&ids.includes('wheel'+i)?
      .48*clamp((stop?Math.min(0,c.forward):c.forward)+(i?1:-1)*c.turn,1):0)
    p.angle[0]-=l*dt/.03
    p.angle[1]-=r*dt/.03
    p.speed=(l+r)/2
    p.yaw+=(r-l)*dt/.204
  }else{
    // Ideal level stabilizer, vertical PD feedback, yaw via differential rotor thrust.
    const mass=.6+c.payload/1000
    const thrust=enabled?Math.max(0,Math.min(3,.6*(9.81+12*(c.lift-p.y)-5*p.vy)/4)):0
    let total=0,torque=0
    for(let i=0;i<4;i++){
      const sign=i===0||i===3?1:-1
      const force=['feed','input','phase','prop'].every(k=>ids.includes(k+i))?
        thrust*(1+sign*c.turn*.15):0
      total+=force
      torque+=sign*force*.018
      p.angle[i]+=sign*Math.sqrt(force)*32*dt
    }
    p.vy+=(total/mass-9.81)*dt
    p.y=Math.max(0,Math.min(1.5,p.y+p.vy*dt))
    if(!p.y||p.y===1.5)p.vy=0
    p.yaw+=torque*30*dt
    p.speed=p.y>0?c.forward*total/mass*.05:0
  }
  p.x=clamp(p.x-Math.sin(p.yaw)*p.speed*dt,2)
  p.z=Math.max(v==='car'?-.999*c.wall+.17:-2,Math.min(2,p.z-Math.cos(p.yaw)*p.speed*dt))
}
