import {test,expect} from '@playwright/test'
import {kits} from '../../packages/robotics/workshop'

test('Tự lắp xe và drone, thử chạy và khôi phục',async({page})=>{
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const click=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  await page.goto('/')
  await page.getByText('Mã xe tự phanh · Tự lắp',{exact:true}).click()
  const launch=page.getByRole('button',{name:'Chạy thử'})
  for(const v of ['car','drone'] as const){
    if(v==='drone')await click('Drone 4 cánh')
    await expect(launch).toBeDisabled()
    await expect(page.locator('.stock [aria-pressed=true]')).toHaveCount(0)
    for(const s of kits[v]){
      await page.locator('#slot-'+s.id).click()
      if(s.kind==='cable'){
        for(const id of s.needs)await page.locator('.robotWire').getByRole('button',{name:kits[v].find(slot=>slot.id===id)!.name,exact:true}).click()
      }
    }
    await expect(launch).toBeEnabled()
    if(v==='car'){
      await page.locator('#slot-motor0').click()
      await expect(launch).toBeDisabled()
      await expect(page.locator('#slot-wheel0')).toBeDisabled()
      await click('Hoàn tác')
    }
    await page.mouse.move(600,350)
    await page.mouse.down()
    await page.mouse.move(670,410,{steps:6})
    await page.mouse.up()
    await page.waitForTimeout(500)
    await page.screenshot({path:'docs/evidence/'+v+'.png'})
    await launch.click()
    if(v==='car'){
      await page.keyboard.down('w')
      await expect(page.getByTestId('meter1')).toHaveText(/^-/)
      await page.keyboard.up('w')
    }else{
      await expect(page.getByTestId('meter2')).toHaveText(/^0\.6/)
      await click('Ngắt nguồn')
      await expect(page.getByTestId('meter2')).toHaveText('0.00')
    }
    await click('Đặt lại')
    await expect(page.getByTestId('meter1')).toHaveText('0.00')
    if(v==='car'){
      await page.getByLabel('Lái bằng mã ESP32').check()
      await launch.click()
      await expect(page.getByText('Trái 1 · Phải 1 · Gần 0')).toBeVisible()
      await expect(page.getByText('Trái 0 · Phải 0 · Gần 1')).toBeVisible({timeout:15000})
      await page.screenshot({path:'docs/evidence/car-code.png'})
      await page.getByLabel('Đảo hướng đầu đo').check()
      await expect(page.getByText('Trái 1 · Phải 1 · Gần 0')).toBeVisible()
      await click('Đặt lại')
    }
  }
  await expect(page.getByText('Đã lưu',{exact:true})).toBeVisible()
  await page.reload()
  await expect(launch).toBeEnabled()
  await click('Drone 4 cánh')
  await expect(launch).toBeEnabled()
  expect(errors).toEqual([])
})
