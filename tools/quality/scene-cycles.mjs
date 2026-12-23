import {chromium} from '@playwright/test'

const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage({viewport:{width:1366,height:768}})
  page.on('pageerror',error=>console.error(error))
  page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text())})
  const cdp=await page.context().newCDPSession(page)
  await page.goto(process.argv.includes('--preview')?'http://127.0.0.1:4173':'http://127.0.0.1:5187')
  for(let cycle=1;cycle<=20;cycle++){
    if(cycle===1)await page.getByText('Đèn LED nhấp nháy',{exact:true}).click()
    else await page.locator('[aria-labelledby="saved-projects"] .projectCard').click()
    await page.getByTitle('Hiệu chỉnh điểm chọn').click()
    await page.locator('[data-point]').first().waitFor()
    await page.locator('.project>button').click()
    await page.getByText('Dự án và dự án mẫu').click()
    await page.locator('[aria-labelledby="saved-projects"] .projectCard').waitFor()
    if(cycle%5===0){
      // Let the renderer finish deferred disposal before sampling retained memory.
      await page.waitForTimeout(1500)
      await cdp.send('HeapProfiler.collectGarbage')
      const {usedSize}=await cdp.send('Runtime.getHeapUsage')
      console.log({cycle,usedSize,...await cdp.send('Memory.getDOMCounters')})
    }
  }
}finally{await browser.close()}
