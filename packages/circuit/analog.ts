// Volt, ampere, ohm, farad, henry. A positive current flows from a to b.
type Terminals={id:string,a:string,b:string}
export type Branch=Terminals & (
  |{kind:'R'|'C'|'L',value:number}
  |{kind:'diode',drop:number,ohms:number,breakdown?:number,breakdownOhms?:number,leak?:number}
  // Drain a, source b. Conducts both ways while gate minus source exceeds the drop.
  |{kind:'nmos',gate:string,drop:number,ohms:number}
)
export type Network={
  ground:string
  rails:{node:string,volts:number}[]
  branches:Branch[]
}
export type Sample={
  us:number
  volts:Record<string,number>
  amps:Record<string,number>
  watts:Record<string,number>
  injections:Record<string,number>
  residual:number
}
export class AnalogFault extends Error{
  constructor(code:string,message:string){super(code+' · '+message)}
}
function fail(code:string,message:string):never{throw new AnalogFault(code,message)}
function positive(x:number){return Number.isFinite(x)&&x>0}

// Scaled partial pivoting. Reject poorly resolved pivots instead of adding
// a hidden conductance to ground, which would change the measured circuit.
function solve(a:number[][]){
  const n=a.length
  const scale=a.map(row=>Math.max(...row.slice(0,n).map(Math.abs)))
  for(let i=0;i<n;i++){
    let best=i
    for(let j=i+1;j<n;j++){
      if(Math.abs(a[j][i])*scale[best]>Math.abs(a[best][i])*scale[j])best=j
    }
    if(!(Math.abs(a[best][i])>1e-13*scale[best]))fail('SINGULAR','Mạng suy biến hoặc có nút thả nổi.')
    const row=a[best]
    a[best]=a[i];a[i]=row
    scale[best]=scale[i]
    for(let j=i+1;j<n;j++){
      const factor=a[j][i]/row[i]
      for(let k=i;k<=n;k++)a[j][k]-=factor*row[k]
    }
  }
  const x=new Array<number>(n)
  for(let i=n-1;i>=0;i--){
    let v=a[i][n]
    for(let j=i+1;j<n;j++)v-=a[i][j]*x[j]
    x[i]=v/a[i][i]
  }
  return x
}

// State is supplied by the caller, so a rejected step never mutates history.
// A zero source means a voltage clamp, not a disconnected wire.
export function analyze(net:Network,stepUs=0,previous?:Sample):Sample{
  if(!net.ground)fail('NO_REFERENCE','Thiếu mốc 0 V.')
  if(!net.rails.length)fail('NO_SOURCE','Thiếu nguồn.')
  if(!net.branches.length)fail('OPEN','Chưa có nhánh tải.')
  if(net.branches.length>96||net.rails.length>16)fail('LIMIT','Mạch vượt giới hạn 96 nhánh hoặc 16 nguồn.')
  if(!Number.isSafeInteger(stepUs)||stepUs<0||stepUs>1e9||(!stepUs&&previous))fail('STEP','Bước thời gian không hợp lệ.')
  const dt=stepUs/1e6
  const fixed=new Map([[net.ground,0]])
  for(const {node,volts} of net.rails){
    if(!node||!Number.isFinite(volts))fail('SOURCE','Kiểm tra nguồn và cực cấp.')
    if(fixed.has(node)&&fixed.get(node)!==volts)fail('CONFLICT','Hai mức áp khác nhau trên '+node+'.')
    fixed.set(node,volts)
  }
  const nodes=new Set(fixed.keys()),ids=new Set<string>()
  const edges=net.branches
  for(const e of edges){
    if(!e.id||ids.has(e.id)||!e.a||!e.b)fail('TERMINAL','Thiếu đầu nối hoặc trùng ID '+e.id)
    ids.add(e.id);nodes.add(e.a);nodes.add(e.b)
    if(e.kind==='diode'||e.kind==='nmos'){
      if(!positive(e.ohms)||!Number.isFinite(e.drop)||e.drop<0||
        (e.kind==='diode'&&e.breakdown!==undefined&&!positive(e.breakdown))||
        (e.kind==='diode'&&(e.breakdownOhms!==undefined&&!positive(e.breakdownOhms)||e.leak!==undefined&&!positive(e.leak))))fail('VALUE','Sai tham số '+e.id)
      if(e.kind==='nmos'&&!e.gate)fail('TERMINAL','Thiếu cực điều khiển '+e.id)
    }else{
      if(!['R','L','C'].includes(e.kind))fail('MODEL','Chưa hỗ trợ '+e.id)
      if(!positive(e.value))fail('VALUE','Thiếu hoặc sai thông số '+e.id)
      if(e.kind!=='R'&&!dt)fail('STEP','C và L cần bước thời gian.')
    }
  }
  for(const e of edges)if(e.kind==='nmos'&&!nodes.has(e.gate))fail('FLOATING','Không có mốc điện áp cho '+e.gate+'.')
  const reachable=new Set(fixed.keys())
  for(let i=0;i<nodes.size;i++){
    const before=reachable.size
    for(const e of edges)if(reachable.has(e.a)||reachable.has(e.b)){reachable.add(e.a);reachable.add(e.b)}
    if(reachable.size===before)break
  }
  for(const name of nodes)if(!reachable.has(name))fail('FLOATING','Không có mốc điện áp cho '+name+'.')
  const unknown=[...nodes].filter(node=>!fixed.has(node)).sort()
  const n=unknown.length
  const indices=new Map(unknown.map((node,i)=>[node,i]))
  // Piecewise linear diode modes: reverse breakdown, blocked, forward.
  // Start conducting to avoid a singular first guess on a series diode.
  let modes=edges.map(e=>e.kind==='diode'||e.kind==='nmos'?1:0) as number[]
  for(let iteration=0;iteration<32;iteration++){
    const matrix=Array.from({length:n},()=>Array<number>(n+1).fill(0))
    const stamps=edges.map((e,i)=>{
      let g=0,bias=0
      if(e.kind==='diode'){
        // A blocked junction carries only its stated leakage, if one is given.
        g=modes[i]===0?(e.leak?1/e.leak:0):1/(modes[i]<0?e.breakdownOhms??e.ohms:e.ohms)
        bias=modes[i]===0?0:g*(modes[i]<0?e.breakdown!: -e.drop)
      }else if(e.kind==='nmos')g=modes[i]?1/e.ohms:0
      else if(e.kind==='C'){
        g=e.value/dt
        bias=previous?-g*(previous.volts[e.a]-previous.volts[e.b]):0
      }else if(e.kind==='L'){
        g=dt/e.value
        bias=previous?previous.amps[e.id]:0
      }else g=1/e.value
      if(!Number.isFinite(g)||!Number.isFinite(bias))fail('NUMERIC','Kiểm tra giá trị và trạng thái '+e.id)
      function stamp(a:string,b:string,current:number){
        const j=indices.get(a),k=indices.get(b)
        if(j===undefined)return
        matrix[j][j]+=g
        if(k===undefined)matrix[j][n]+=g*fixed.get(b)!
        else matrix[j][k]-=g
        matrix[j][n]-=current
      }
      stamp(e.a,e.b,bias);stamp(e.b,e.a,-bias)
      return {g,bias}
    })
    const x=solve(matrix)
    const voltage=new Map(fixed)
    unknown.forEach((node,i)=>voltage.set(node,x[i]))
    const delta=edges.map(e=>voltage.get(e.a)!-voltage.get(e.b)!)
    const next=edges.map((e,i)=>e.kind==='nmos'?Number(voltage.get(e.gate)!-voltage.get(e.b)!>e.drop):e.kind!=='diode'?0:delta[i]>e.drop?1:delta[i]<-(e.breakdown??Infinity)?-1:0)
    if(next.some((mode,i)=>mode!==modes[i])){modes=next;continue}
    const sums=new Map([...nodes].map(id=>[id,0]))
    const currents=edges.map((e,i)=>{
      const value=stamps[i].g*delta[i]+stamps[i].bias
      if(!Number.isFinite(value*delta[i]))fail('NUMERIC','Kết quả vượt miền số.')
      sums.set(e.a,sums.get(e.a)!+value)
      sums.set(e.b,sums.get(e.b)!-value)
      return value
    })
    const residual=Math.max(0,...unknown.map(node=>Math.abs(sums.get(node)!)))
    if(!(residual<=1e-10+1e-9*Math.max(...currents.map(Math.abs))))fail('KCL','Sai số dòng quá lớn. Hãy giảm tỷ lệ các thông số.')
    return {us:(previous?.us??0)+stepUs,volts:Object.fromEntries(voltage),residual,
      amps:Object.fromEntries(edges.map((e,i)=>[e.id,currents[i]])),
      watts:Object.fromEntries(edges.map((e,i)=>[e.id,currents[i]*delta[i]])),
      injections:Object.fromEntries([...fixed.keys()].map(node=>[node,sums.get(node)!]))}
  }
  return fail('NO_CONVERGENCE','Không hội tụ sau 32 vòng. Kiểm tra cực tính và tải.')
}
