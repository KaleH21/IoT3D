import {chromium} from '@playwright/test'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

// Run after pnpm build. A temporary browser profile keeps user projects intact.
const requireWeb=createRequire(new URL('../../apps/web/package.json',import.meta.url))
const {preview}=await import(pathToFileURL(requireWeb.resolve('vite')).href)
const server=await preview({root:'apps/web',preview:{host:'127.0.0.1',port:5187,strictPort:true}})
let browser
try{
  browser=await chromium.launch({channel:process.env.IOTLAB_BROWSER||'chrome'})
  const page=await browser.newPage({viewport:{width:1366,height:768}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const client=await page.context().newCDPSession(page)
  await page.goto('http://127.0.0.1:5187/')
  await page.getByText('Đèn LED nhấp nháy',{exact:true}).click()
  const project=page.locator('.project>button')
  const canvas=page.locator('canvas')
  const samples=[]
  for(let cycle=1;cycle<=20;cycle++){
    if(cycle>1)await page.goBack()
    await canvas.waitFor()
    await page.waitForFunction(()=>document.querySelector('canvas')?.dataset.lod)
    await page.waitForTimeout(700)
    await project.click()
    await page.getByText('Dự án và dự án mẫu',{exact:true}).click()
    await canvas.waitFor({state:'detached'})
    // R3F schedules disposal after unmount.
    await page.waitForTimeout(1100)
    if(cycle===1||cycle%5===0){
      await client.send('HeapProfiler.collectGarbage')
      const {usedSize}=await client.send('Runtime.getHeapUsage')
      const {nodes,jsEventListeners}=await client.send('Memory.getDOMCounters')
      samples.push({cycle,usedSize,nodes,jsEventListeners})
    }
  }
  console.log(JSON.stringify({chrome:browser.version(),samples,errors}))
  assert.deepEqual(errors,[])
}finally{
  await browser?.close()
  await server.close()
}
