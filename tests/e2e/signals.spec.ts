import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'

test('Bàn thử nhiệt độ và quạt, tải BOM và mã nguồn',async({page})=>{
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const click=(name:string)=>page.getByRole('button',{name,exact:true}).click()
  await page.goto('/')
  await page.getByText('Đèn LED nhấp nháy',{exact:true}).click()
  await click('Bàn thử tín hiệu')
  await click('+ DHT22')
  for(const k of ['OLED SSD1306','Quạt qua driver']){
    await click('+ '+k)
    await page.getByLabel('Nguồn cho '+k).selectOption('weather')
  }
  await page.getByRole('slider',{name:'DHT22'}).press('End')
  await expect(page.getByText('Đang quay')).toBeVisible()
  await click('Ngắt mạng')
  await expect(page.getByText('Mất kết nối')).toBeVisible()
  await click('Nối lại mạng')
  await expect(page.getByText('Đang quay')).toBeVisible()
  await page.screenshot({path:'docs/evidence/signals.png'})
  await click('Tắt nguồn')
  await expect(page.locator('output')).toHaveText(['Mất nguồn','Mất nguồn'])
  await click('Bật nguồn')
  const threshold=page.getByRole('slider',{name:/Ngưỡng bật/})
  for(let i=0;i<4;i++)await threshold.press('ArrowLeft')
  await expect(page.getByText('Đang quay')).toBeVisible()
  // At 25 °C and a 26 °C threshold a stale latch would keep the fan spinning.
  await click('Đặt lại môi trường')
  await expect(page.locator('output').last()).toHaveText('Dừng')
  await click('← Bàn điện')
  for(const [button,filename] of [['Xuất linh kiện BOM','bom.csv'],['Xuất mã nguồn MicroPython','main.py']]){
    await page.locator('.project>button').click()
    const downloading=page.waitForEvent('download')
    await click(button)
    const file=await downloading
    expect(file.suggestedFilename()).toBe(filename)
    const data=readFileSync(await file.path(),'utf8')
    if(filename==='bom.csv')expect(data).toContain('Liên kết ảo,2')
    else expect(data).toEqual(readFileSync('examples/blink/main.py','utf8').replaceAll('\r\n','\n'))
  }
  expect(errors).toEqual([])
})
