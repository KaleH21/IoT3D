import {chromium,expect} from '@playwright/test'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {dualAdcProject} from '../../packages/learning-engine/projects.ts'

const browser=await chromium.launch({channel:process.env.IOTLAB_BROWSER||'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1366,height:768}})
  page.setDefaultTimeout(12000)
  const errors=[],views=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const origin=process.argv[2]||'http://127.0.0.1:4173'
  const title=text=>page.getByTitle(text,{exact:true}).click()
  await page.goto(origin)
  await page.locator('[data-lesson="button"]').getByText('Tự lắp').click()
  await page.getByLabel('Chất lượng 3D').selectOption('high')
  const model=page.waitForResponse(r=>r.ok()&&r.url().includes('omron-b3f-1000-0'))
  await title('Thêm Omron B3F-1000')
  await title('Tập trung vào linh kiện')
  await model
  for(let i=0;i<3;i++)await title('Phóng to')
  for(const [name,label] of [['front','3D'],['top','Từ trên'],['bottom','Mặt dưới']]){
    await page.locator('.tools').getByText(label,{exact:true}).click()
    await title('Hiệu chỉnh điểm chọn')
    const rows=page.locator('[data-point]')
    await expect(rows).toHaveCount(4)
    const points=await rows.evaluateAll(nodes=>nodes.map(n=>({...n.dataset})))
    assert.deepEqual(points.filter(p=>!['Đúng','Bị che'].includes(p.status)),[])
    if(name!=='front')assert.ok(points.every(p=>p.status==='Đúng'),JSON.stringify(points))
    views.push({name,points})
    await title('Đóng hiệu chỉnh')
    await page.locator('canvas').screenshot({path:'docs/evidence/c01-b3f-'+name+'.png'})
  }
  await title('Chỉ hiện chân và dây')
  await title('Hiệu chỉnh điểm chọn')
  await expect(page.locator('[data-status="Đúng"]')).toHaveCount(4)
  await title('Đóng hiệu chỉnh')
  await page.keyboard.press('r')
  await title('Hiệu chỉnh điểm chọn')
  await expect(page.locator('[data-status="Đúng"]')).toHaveCount(4)
  const p=dualAdcProject(readFileSync('examples/dual-adc/main.py','utf8'))
  const json=JSON.stringify(p,null,2)+'\n'
  await page.goto(origin)
  await page.getByText(p.title,{exact:true}).click()
  await expect(page.locator('.project>button')).toHaveText(p.title)
  await page.locator('.run').click()
  const log=page.locator('pre')
  await expect(log).toContainText('LDR 2867 POT 2048',{timeout:15000})
  await page.getByLabel('Núm biến trở',{exact:true}).press('End')
  await expect(log).toContainText('LDR 2867 POT 4095')
  await page.getByLabel('Ánh sáng',{exact:true}).press('Home')
  await expect(log).toContainText('LDR 0 POT 4095')
  await expect(page.locator('.lessonEnv output')).toContainText('LDR · s1 · ADC 0')
  await expect(page.locator('.lessonEnv output')).toContainText('Biến trở · out1 · ADC 4095')
  await page.screenshot({path:'docs/evidence/c02-adc.png'})
  await page.getByLabel('Núm biến trở',{exact:true}).press('Home')
  await expect(log).toContainText('LDR 0 POT 0')
  assert.deepEqual(errors,[])
  writeFileSync('docs/evidence/c01-b3f.json',JSON.stringify({views,errors},null,2)+'\n')
  writeFileSync('docs/evidence/c02-dual-adc.json',json)
  console.log('B3F three views, four anchors and independent ADC channels passed')
}finally{await browser.close()}
