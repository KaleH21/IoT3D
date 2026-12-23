import {training} from '../../packages/catalog/training.ts'
import {chromium} from '@playwright/test'

// Instrument only the Vite response in this isolated browser. Stress is render-only.
function stress(design) {
  const [board,base,resistor,led]=design.parts
  const parts=[board,base,{...base,id:'second',positionMm:[61,0,0]}],wires=[]
  for(let i=0;i<40;i++){
    const id='part'+i
    parts.push({...i%2?led:resistor,id,positionMm:[-52+14*(i%10),0,(i<20?-1:1)*(33+9*(Math.floor(i/10)%2))]})
    wires.push({id:'wire'+i,color:'#ed8731',from:id+(i%2?'.A':'.1'),to:(i<20?'b1':'second')+'.'+(i%20<10?'A':'J')+(1+i%10)})
  }
  return {...design,parts,wires,insertions:[]}
}
const modules=process.argv.includes('--modules')
const running=process.argv.includes('--running')
const slow=process.argv.includes('--slow')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1366,height:768}})
  page.on('pageerror',error=>console.error(error))
  page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text())})
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/Scene.tsx*',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('const { controls } = props;',
      'const { controls } = props; window.probe={gl,controls,invalidate};')
      .replace('const p = preview', 'const p = window.loadScene ? (window.fixture ??= ('+stress+')(design)) : preview')
    await route.fulfill({response,body})
  })
  await page.goto('http://127.0.0.1:5187')
  await page.getByText('Đèn LED nhấp nháy',{exact:true}).click()
  await page.waitForFunction(()=>window.probe?.controls.current)
  console.log(browser.version(),await page.evaluate(()=>{
    const ctx=window.probe.gl.getContext()
    return ctx.getParameter(ctx.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
  }))
  await page.waitForTimeout(1500)
  const frame=()=>page.evaluate(()=>window.probe.gl.info.render.frame)
  const idle=await frame()
  await page.waitForTimeout(1000)
  console.log('idle frames/s',await frame()-idle)
  if(running){
    await page.locator('.run').click()
    await page.locator('.readout i.on').waitFor()
  }
  if(slow){
    const disabled=await page.evaluate(async()=>{
      const {gl,invalidate}=window.probe
      if(!gl.shadowMap.enabled)return false
      for(let i=0;i<24&&gl.shadowMap.enabled;i++){
        await new Promise(resolve=>setTimeout(resolve,50))
        invalidate()
        await new Promise(requestAnimationFrame)
      }
      return !gl.shadowMap.enabled
    })
    console.log('shadows disabled after simulated slow frames',disabled)
    if(!disabled)process.exitCode=1
  }
  if(modules){
    const parts=[...training,...training].map(({type,version},i)=>({
      type,version,id:'m'+i,turn:0,positionMm:[-67+(i%6)*22,0,-22+Math.floor(i/6)*22]
    }))
    await page.evaluate(parts=>{
      window.fixture={parts,wires:[],insertions:[]}
      window.loadScene=true
    },parts)
    await page.getByText('Từ trên',{exact:true}).click()
    await page.getByText('3D',{exact:true}).click()
    for(const quality of ['balanced','eco','ultra','balanced']){
      await page.getByLabel('Chất lượng 3D').selectOption(quality)
      await page.waitForTimeout(1600)
      console.log('modules',quality,await page.evaluate(async()=>{
        const {gl,controls,invalidate}=window.probe
        const orbit=controls.current
        const frames=[]
        let prev=await new Promise(requestAnimationFrame)
        for(let i=0;i<300;i++){
          orbit.object.position.sub(orbit.target).applyAxisAngle(orbit.object.up,Math.PI/150).add(orbit.target)
          orbit.update()
          invalidate()
          const now=await new Promise(requestAnimationFrame)
          frames.push(now-prev)
          prev=now
        }
        return {lod:gl.domElement.dataset.lod,p95:frames.sort((a,b)=>a-b)[284],
          calls:gl.info.render.calls,triangles:gl.info.render.triangles,...gl.info.memory}
      }))
    }
  }
  for(const load of slow||modules?[]:running?[false]:[false,true]){
    if(load){
      await page.evaluate(()=>window.loadScene=true)
      await page.getByText('Từ trên',{exact:true}).click()
      await page.getByText('3D',{exact:true}).click()
      await page.waitForFunction(()=>window.fixture?.parts.length===43)
    }
    for(let run=1;run<=3;run++)console.log(load?'stress':running?'running':'blink',run,await page.evaluate(async()=>{
      const {gl,controls,invalidate}=window.probe
      const orbit=controls.current
      const frames=[]
      const start=performance.now()
      let prev=start
      while(prev-start<35000){
        const now=await new Promise(requestAnimationFrame)
        if(prev-start>=5000)frames.push(now-prev)
        orbit.object.position.sub(orbit.target).applyAxisAngle(orbit.object.up,(now-prev)*Math.PI/15000).add(orbit.target)
        orbit.update()
        invalidate()
        prev=now
      }
      return {p95:frames.sort((a,b)=>a-b)[Math.ceil(.95*frames.length)-1],frames:frames.length,calls:gl.info.render.calls,dpr:gl.getPixelRatio(),shadows:gl.shadowMap.enabled,...gl.info.memory,clock:document.querySelector('.readout span')?.textContent}
    }))
  }
}finally{await browser.close()}
