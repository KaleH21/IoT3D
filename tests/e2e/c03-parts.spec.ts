import {test,expect,type Page} from '@playwright/test'

function watch(page:Page){
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  return errors
}
// Terminals under a body are chosen from the list, never drawn through it.
for(const [id,title,pins,direct] of [['usb','Nguồn USB Micro-B',5,5],['shifter','Chuyển mức BOB-12009',12,12],
  ['divider','Chia áp DFR0051',5,5],['bb830','Bảng cắm BB830',830,820],['spdt','Công tắc gạt EG1218',3,0],
  ['reed','Công tắc từ MDSM-10',2,2],['fuse','Cầu chì 1 A 5×20',2,2],
  ['ceramic','Tụ gốm 100 nF',2,0],['electrolytic','Tụ hóa 330 µF 16 V',2,0],['inductor','Cuộn cảm 1 mH',2,0],
  ['ntc','Nhiệt trở NTC 10 kΩ',2,0],['light','Cảm biến sáng KY-018',3,3],['trimmer','Chiết áp 3362P 10 kΩ',3,0],
  ['1n4148','Diode 1N4148',2,2],['1n4007','Diode 1N4007',2,2],['zener','Zener 1N4733A 5,1 V',2,2],
  ['bridge','Cầu diode DF04M',4,4]] as const){
  test('C03 · '+title,async({page})=>{
    const errors=watch(page)
    await page.goto('/')
    await page.locator('[data-lesson="gate"]').getByText('Tự lắp').click()
    await page.getByTitle('Thêm '+title,{exact:true}).click()
    await page.getByTitle('Tập trung vào linh kiện').click()
    const canvas=page.locator('canvas')
    await expect(page.locator('.theory strong')).toBeVisible()
    for(const [i,view] of ['3D','Từ trên','Mặt dưới'].entries()){
      await page.locator('.tools').getByText(view,{exact:true}).click()
      await page.waitForTimeout(700)
      await canvas.screenshot({path:'docs/evidence/c03-'+id+'-'+i+'.png'})
      if(i!==1)continue
      await page.getByTitle('Hiệu chỉnh điểm chọn').click()
      await expect(page.locator('[data-point]')).toHaveCount(pins)
      await expect(page.locator('[data-status="Lệch"],[data-status="Trượt"]')).toHaveCount(0)
      await expect.poll(()=>page.locator('[data-point][data-status="Đúng"]').count()).toBeGreaterThanOrEqual(direct)
      await page.getByTitle('Đóng hiệu chỉnh').click()
    }
    expect(errors).toEqual([])
  })
}

const measure=(page:Page)=>page.getByRole('button',{name:'Áp dụng và đo',exact:true}).click()
test('C03 · Chuyển mức, chia áp trên bảng đo',async({page})=>{
  const errors=watch(page),values=page.locator('.dc-values')
  await page.goto('/')
  await page.getByText('Chuyển mức 3,3 V và 5 V',{exact:true}).click()
  await page.getByTitle('Vừa toàn mạch').click()
  await page.waitForTimeout(700)
  await page.locator('canvas').screenshot({path:'docs/evidence/c03-shifter-board.png'})
  await page.getByRole('button',{name:'Đo mạch DC'}).first().click()
  await expect(values).toContainText('5 V')
  await page.getByLabel('Giữ · s1').check()
  await measure(page)
  await expect(values).toContainText('0.0029982 V')
  await page.screenshot({path:'docs/evidence/c03-shifter-low.png'})
  await page.getByLabel('Rút cáp USB · usb1').check()
  await measure(page)
  await expect(page.locator('.dc [role=alert]')).toContainText('SUPPLY')
  await page.goto('/')
  await page.getByText('Chia áp 1/5 với DFR0051',{exact:true}).click()
  await page.getByRole('button',{name:'Đo mạch DC'}).first().click()
  await expect(values).toContainText('2.4 V')
  expect(errors).toEqual([])
})
test('C03 · Gạt công tắc, làm đứt rồi thay cầu chì',async({page})=>{
  const errors=watch(page),values=page.locator('.dc-values'),alerts=page.locator('.dc [role=alert]')
  await page.goto('/')
  await page.getByText('Công tắc và cầu chì',{exact:true}).click()
  await page.getByTitle('Vừa toàn mạch').click()
  await page.waitForTimeout(700)
  await page.locator('canvas').screenshot({path:'docs/evidence/c03-fuse-board.png'})
  await page.getByRole('button',{name:'Đo mạch DC'}).first().click()
  await expect(alerts).toContainText('OPEN')
  await page.getByLabel('Gạt sang chân 3 · s1').check()
  await measure(page)
  await expect(values).toContainText('4.99419 V')
  await page.getByLabel('r1 (Ω)').fill('2')
  await measure(page)
  await expect(alerts.first()).toContainText('f1 đứt ở 2.3625 A')
  await expect(page.getByLabel('Cầu chì đã đứt · f1')).toBeChecked()
  await expect(values).toHaveCount(0)
  await page.screenshot({path:'docs/evidence/c03-fuse-blown.png'})
  await page.getByLabel('r1 (Ω)').fill('100')
  await page.getByLabel('Cầu chì đã đứt · f1').uncheck()
  await measure(page)
  await expect(values).toContainText('4.99419 V')
  await expect(alerts).toHaveCount(0)
  expect(errors).toEqual([])
})

const openMeter=(page:Page)=>page.getByRole('button',{name:'Đo mạch DC'}).first().click()
async function sample(page:Page,title:string,file:string){
  await page.goto('/')
  await page.getByText(title,{exact:true}).click()
  await page.getByTitle('Vừa toàn mạch').click()
  await page.waitForTimeout(700)
  await page.locator('canvas').screenshot({path:'docs/evidence/c03-'+file+'-board.png'})
  await openMeter(page)
}
test('C03 · Nạp tụ hóa và giữ nút để xả',async({page})=>{
  const errors=watch(page),values=page.locator('.dc-values')
  await sample(page,'Nạp và xả tụ hóa','charge')
  await page.getByRole('button',{name:'Chạy',exact:true}).click()
  await expect(page.getByText(/\d+\/1000 bước/)).toContainText(/[1-9]\d\d\/1000/,{timeout:20000})
  await page.getByRole('button',{name:'Dừng',exact:true}).click()
  await expect(values).toContainText(/(3|4)\.\d+ V/)
  await page.screenshot({path:'docs/evidence/c03-charge-run.png'})
  await page.getByLabel('Giữ · s1').check()
  await measure(page)
  await expect(page.getByText(/^Khởi đầu tụ ở 0 V/)).toContainText('1/1000')
  expect(errors).toEqual([])
})
test('C03 · Đổi nhiệt độ, độ rọi, vị trí xoay và lưu lại',async({page})=>{
  const errors=watch(page),values=page.locator('.dc-values')
  await sample(page,'Nhiệt độ, ánh sáng và biến trở','sensors')
  await expect(values).toContainText('1.65')
  await page.getByLabel('Nhiệt độ (°C) · t1').fill('50')
  await measure(page)
  await expect(values).toContainText('0.8744')
  await page.getByLabel('Vị trí xoay thuận (%) · v1').fill('25')
  await page.getByLabel('Đầu đo').selectOption('v1.2')
  await measure(page)
  await expect(values).toContainText('0.825 V')
  await page.screenshot({path:'docs/evidence/c03-sensors-meter.png'})
  await expect(page.locator('.dc header small')).toContainText('Đã lưu')
  await page.reload()
  await openMeter(page)
  await expect(page.getByLabel('Nhiệt độ (°C) · t1')).toHaveValue('50')
  expect(errors).toEqual([])
})
test('C03 · Đảo cực nguồn trước cầu diode, tải giữ chiều',async({page})=>{
  const errors=watch(page),row=page.locator('.dc tr').filter({hasText:/^r2/})
  await sample(page,'Cầu diode và ổn áp Zener','bridge')
  const before=await row.innerText()
  expect(before).toContain('5.09')
  await page.getByLabel('Cực dương').selectOption('d1.AC2')
  await page.getByLabel('Mốc 0 V').selectOption('d1.AC1')
  await measure(page)
  await expect(row).toBeVisible()
  expect((await row.innerText()).split(/\s+/).slice(-3)).toEqual(before.split(/\s+/).slice(-3))
  await page.screenshot({path:'docs/evidence/c03-bridge-meter.png'})
  expect(errors).toEqual([])
})
