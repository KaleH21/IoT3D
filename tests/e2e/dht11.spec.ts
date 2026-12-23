import {test,expect} from '@playwright/test'

test('C05 · DHT11 đúng bốn chân ở ba góc và hai mức chất lượng',async({page})=>{
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto('/')
  await page.locator('[data-lesson="gate"]').getByText('Tự lắp').click()
  await page.getByLabel('Tìm linh kiện').fill('DHT11')
  await page.getByTitle('Thêm DHT11 · Aosong 4 chân').click()
  await page.getByTitle('Tập trung vào linh kiện').click()
  const canvas=page.locator('canvas')
  await expect(canvas).toHaveAttribute('data-lod','0')
  for(const angle of ['3D','Từ trên','Mặt dưới']){
    await page.getByText(angle,{exact:true}).click()
    await page.getByTitle('Hiệu chỉnh điểm chọn').click()
    await expect(page.locator('[data-point][data-status="Đúng"]')).toHaveCount(4)
    await page.getByTitle('Đóng hiệu chỉnh').click()
    await canvas.screenshot({path:'docs/evidence/c05-dht11-'+(angle==='3D'?'side':angle==='Từ trên'?'front':'rear')+'.png'})
  }
  await page.getByLabel('Chất lượng 3D').selectOption('eco')
  await page.getByTitle('Đặt lại góc nhìn').click()
  await expect(canvas).toHaveAttribute('data-lod','2')
  await page.getByTitle('Hiệu chỉnh điểm chọn').click()
  await expect(page.locator('[data-point][data-status="Đúng"]')).toHaveCount(4)
  expect(errors).toEqual([])
})

test('C05 · ESP32 đọc DHT11, cập nhật màn hình và phát hiện dây DATA hở',async({page})=>{
  await page.goto('/')
  await page.getByText('DHT11 và màn hình OLED',{exact:true}).click()
  await page.locator('.run').click()
  await expect(page.locator('pre')).toContainText('DHT11 25 60',{timeout:15000})
  await page.getByLabel('Độ ẩm',{exact:true}).press('ArrowRight')
  await expect(page.locator('pre')).toContainText('DHT11 25 61',{timeout:10000})
  await expect(page.locator('.lessonEnv output')).toContainText('OLED 25 °C · 61%')
  await page.screenshot({path:'docs/evidence/c05-dht11-run.png'})
  await page.getByTitle('Dừng',{exact:true}).click()
  await page.getByTitle('Rút s1.DATA → b1.B7').click()
  await page.locator('.run').click()
  await expect(page.locator('pre')).toContainText('DATA',{timeout:10000})
})
