import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {dividerProject,prepareMeter} from '../../packages/circuit/meter.ts'
import {transient} from '../../packages/circuit/transient.ts'

const dc=[false,true].map(parallel=>{
  const p=dividerProject(parallel)
  const {branches,step}=prepareMeter(p,p.meter)
  return {title:p.title,meter:p.meter,branches,sample:step()}
})
const rows=[]
for(const load of ['C','L']){
  const tauUs=load==='C'?5000:200
  const amplitude=load==='C'?2.5:.005
  const p=dividerProject()
  for(const n of [25,50,100,200]){
    const meter={...p.meter,load,stepUs:tauUs/n}
    const {positive,probe,branches,ground}=prepareMeter(p,meter)
    const events=[{us:tauUs,sequence:0,rail:positive,volts:0}]
    const trace=[...transient({ground,rails:[{node:positive,volts:5}],branches},meter.stepUs,2*tauUs,events)]
    const read=s=>load==='C'?s.volts[probe]:s.amps['@load']
    const expected=amplitude*(1-Math.exp(-1))
    const measured=read(trace[n-1])
    const error=Math.abs(measured-expected)/amplitude
    if(n>=100)assert.ok(error<=.002)
    if(n===200)assert.ok(error<=.55*rows.at(-1).error)
    const peakResidual=Math.max(...trace.map(s=>s.residual))
    assert.ok(peakResidual<=1e-10)
    rows.push({load,unit:load==='C'?'V':'A',tauUs,n,stepUs:meter.stepUs,amplitude,expected,measured,error,peakResidual,
      dischargeAt2Tau:read(trace.at(-1)),expectedAt2Tau:expected*Math.exp(-1),
      samples:trace.filter((_,i)=>(i+1)%(n/5)===0).map(s=>[s.us,read(s)])})
  }
}
const svg=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 660 340" font-family="sans-serif" fill="#163448">',
  '<rect width="660" height="340" fill="#f2f7f9"/>',
  '<text x="28" y="36" font-size="19" font-weight="bold">Sai số tại t = τ theo % biên độ bước</text>',
  '<text x="30" y="62" fill="#087769">RC · điện áp tụ</text><text x="185" y="62" fill="#b55418">RL · dòng cuộn cảm</text>']
for(const [i,r] of rows.entries()){
  const x=85+(i%4)*146+(i<4?0:44),h=24000*r.error
  svg.push('<rect x="'+x+'" y="'+(268-h)+'" width="36" height="'+h+'" rx="3" fill="'+(i<4?'#087769':'#b55418')+'"/>')
  if(i<4)svg.push('<text x="'+(x+40)+'" y="'+(258-h)+'" text-anchor="middle">'+(100*r.error).toFixed(4)+'%</text>',
    '<text x="'+(x+40)+'" y="297" text-anchor="middle">Δt = τ/'+r.n+'</text>')
}
svg.push('<path d="M40 268H625" stroke="#163448"/></svg>')
writeFileSync('docs/evidence/c03-error.svg',svg.join('\n')+'\n')
writeFileSync('docs/evidence/c03-trace.json',JSON.stringify({dc,sampleColumns:['us','value'],error:'absolute difference / step amplitude',rows},null,2)+'\n')
console.table(rows.map(({load,n,error,peakResidual})=>({load,n,error,peakResidual})))
