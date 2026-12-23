import {chromium,expect} from '@playwright/test'
import {writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:process.env.IOTLAB_BROWSER||'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1366,height:768},hasTouch:true})
  page.setDefaultTimeout(10000)
  const errors=[],matrix=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  async function download(){
    await page.locator('.project>button').click()
    const file=page.waitForEvent('download')
    await page.getByText('Xuất dự án').click()
    return JSON.parse(readFileSync(await (await file).path(),'utf8'))
  }
  await page.goto(process.argv[2]||'http://127.0.0.1:5197')
  await page.getByText('Đèn LED nhấp nháy',{exact:true}).click()
  const button=name=>page.getByRole('button',{name,exact:true})
  const scan=button('Hiệu chỉnh điểm chọn')
  const rows=page.locator('[data-point]')
  await button('Từ trên').click()
  await scan.click()
  await expect(rows).toHaveCount(212)
  await button('Đóng hiệu chỉnh').click()
  const initial=await download()
  await button('Tra cứu').click()
  await scan.click()
  await expect(rows).toHaveCount(212)
  const search=page.getByLabel('Tìm ID chân')
  await search.fill('GND')
  await expect(page.locator('[data-point^="u1."]')).toHaveCount(3)
  await search.press('Enter')
  await expect(search).toBeVisible()
  await search.fill('gpio25')
  await expect(rows).toHaveCount(1)
  await search.press('Enter')
  const info=page.locator('.detail')
  await expect(info).toContainText('J2-9')
  await expect(info).toContainText('b1.A3')
  await expect(info).toContainText('Chưa có dữ liệu')
  await page.locator('.run').click()
  await expect(info).toContainText('HIGH (1)',{timeout:15000})
  await expect(info).toContainText('LOW (0)')
  await page.locator('.run').click()
  await page.screenshot({path:'docs/evidence/m03-gpio-inspect.png'})
  await button('Dừng').click()
  await expect(info).toContainText('Chưa có dữ liệu')
  await page.keyboard.press('Escape')
  await expect(info).toHaveCount(0)
  assert.deepEqual(await download(),initial)
  await page.mouse.move(395,210)
  await page.mouse.down()
  await page.mouse.move(426,227,{steps:8})
  await page.mouse.up()
  await button('Kết nối').click()
  const select=page.getByLabel('Chọn chân')
  for(const id of ['u1.J2-7','b1.A16','u1.J2-15','b1.A1'])await select.selectOption(id)
  const moved=await download()
  assert.notDeepEqual(moved.parts[0].positionMm,initial.parts[0].positionMm)
  assert.equal(moved.wires.length,initial.wires.length+2)
  await page.locator('.row').first().click()
  for(const [width,height] of [[1366,768],[1920,1080],[1024,768],[390,844]]){
    await page.setViewportSize({width,height})
    if(width===390)await page.locator('nav').getByText('Bàn 3D').tap()
    for(let turn=0;turn<4;turn++){
      for(const angle of ['Từ trên','Mặt dưới']){
        await button(angle).tap()
        for(const pinsOnly of angle==='Mặt dưới'?[false,true]:[false]){
          const toggle=button('Chỉ hiện chân và dây')
          if(pinsOnly)await toggle.tap()
          await scan.tap()
          await expect(rows).toHaveCount(212)
          const points=await rows.evaluateAll(nodes=>nodes.map(n=>({...n.dataset})))
          assert.equal(new Set(points.map(p=>p.point)).size,212)
          const blocked=points.filter(p=>p.status!=='Đúng')
          assert.deepEqual(blocked.filter(p=>p.status!=='Bị che'||!p.reason),[])
          const counts=Object.fromEntries(['Trùng vị trí','Dây che','Thân che'].map(reason=>[reason,blocked.filter(p=>p.reason===reason).length]))
          if(pinsOnly){
            assert.equal(counts['Thân che'],0)
            assert.equal(counts['Trùng vị trí'],4)
            assert.ok(blocked.length<20)
          }
          matrix.push({width,height,turn,angle,pinsOnly,first:await rows.first().innerText(),direct:212-blocked.length,...counts})
          if(width===1366&&!turn&&pinsOnly){
            await page.getByLabel('Lọc nguyên nhân bị che').selectOption('Trùng vị trí')
            await expect(rows).toHaveCount(4)
            await page.screenshot({path:'docs/evidence/m01-overlap.png'})
          }
          await button('Đóng hiệu chỉnh').tap()
          if(pinsOnly)await toggle.tap()
        }
      }
      await page.keyboard.press('r')
    }
  }
  for(const width of new Set(matrix.map(m=>m.width))){
    assert.equal(new Set(matrix.filter(m=>m.width===width&&m.pinsOnly).map(m=>m.first.split('\n').at(-1))).size,4)
  }
  assert.ok(matrix.some(m=>m['Dây che']>0))
  await page.setViewportSize({width:1366,height:768})
  assert.deepEqual(await download(),moved)
  assert.deepEqual(errors,[])
  writeFileSync('docs/evidence/m01-underside.json',JSON.stringify({position:moved.parts[0].positionMm,wires:moved.wires,matrix,errors},null,2)+'\n')
  console.log(matrix.length,'views checked')
}finally{await browser.close()}
