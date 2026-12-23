import {test,expect} from '@playwright/test'

for(const [id,title,pins] of [['dht22','DHT22',3],['hc-sr04','HC-SR04',4],['sg90','Servo SG90',3],
  ['pot','Biến trở',3],['ldr','Quang trở LDR',3],['rgb','LED RGB',5],['relay','Relay',3],
  ['oled','OLED SSD1306',4],['buzzer','Còi thụ động',3]] as const){
  test('Ảnh, thân và chân đế '+title,async({page})=>{
    const errors:string[]=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    const assets=new Set<string>()
    page.on('response',response=>{
      if(response.ok()&&response.url().endsWith('.glb'))assets.add(response.url())
    })
    await page.goto('/')
    await page.locator('[data-lesson="gate"]').getByText('Tự lắp').click()
    await page.getByLabel('Tìm linh kiện').fill(title+' ảo')
    const card=page.locator('.cards .partCard').filter({hasText:title})
    await expect(card).toHaveCount(1)
    if(id!=='oled')await expect.poll(()=>card.locator('img').evaluate((im:HTMLImageElement)=>im.naturalWidth)).toBeGreaterThan(0)
    expect(assets.size).toBe(0)
    await page.getByTitle('Thêm '+title+' ảo').click()
    await page.getByTitle('Tập trung vào linh kiện').click()
    const canvas=page.locator('canvas')
    await expect(canvas).toHaveAttribute('data-lod','0')
    await expect.poll(()=>Array.from(assets).some(url=>/-0[-.]/.test(url))).toBe(true)
    for(const view of [0,1]){
      await page.locator('.tools button').nth(view).click()
      await page.getByTitle('Hiệu chỉnh điểm chọn').click()
      await expect(page.locator('[data-point][data-status="Đúng"]')).toHaveCount(pins)
      await page.getByTitle('Đóng hiệu chỉnh').click()
      await page.locator('canvas').screenshot({path:'docs/evidence/M04-lod-'+id+'-'+view+'.png'})
    }
    await page.getByLabel('Chất lượng 3D').selectOption('eco')
    await page.getByTitle('Đặt lại góc nhìn').click()
    await expect(canvas).toHaveAttribute('data-lod','2')
    await expect.poll(()=>Array.from(assets).some(url=>/-2[-.]/.test(url))).toBe(true)
    await page.getByTitle('Hiệu chỉnh điểm chọn').click()
    await expect(page.locator('[data-point][data-status="Đúng"]')).toHaveCount(pins)
    expect(errors).toEqual([])
  })
}

test('Chất lượng độc lập với mạch và giữ sau tải lại',async({page})=>{
  await page.goto('/')
  await page.getByText('Đèn LED nhấp nháy',{exact:true}).click()
  const quality=page.getByLabel('Chất lượng 3D')
  await expect(quality).toHaveValue('auto')
  for(const value of ['high','ultra','balanced','eco']){
    await quality.selectOption(value)
    await page.getByTitle('Hiệu chỉnh điểm chọn').click()
    await expect(page.locator('[data-point]')).toHaveCount(212)
    await expect(page.locator('[data-status="Lệch"],[data-status="Trượt"]')).toHaveCount(0)
    await page.getByTitle('Đóng hiệu chỉnh').click()
  }
  await page.reload()
  await expect(quality).toHaveValue('eco')
  await page.locator('.run').click()
  await expect(page.locator('.readout')).toContainText('d1 sáng')
  await quality.selectOption('auto')
  await expect(page.locator('.readout')).toContainText('d1 tắt')
})
