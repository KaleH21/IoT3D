import {test,expect,type Page} from '@playwright/test'
import {readFileSync,writeFileSync} from 'node:fs'

test.use({hasTouch:true})
async function openBlink(page:Page){
  await page.goto('/')
  await page.getByText('Đèn LED nhấp nháy',{exact:true}).click()
  await expect(page.locator('canvas')).toBeVisible()
  await expect(page.locator('.saved')).toHaveText('Đã lưu')
}
async function download(page:Page){
  await page.locator('.project>button').click()
  const file=page.waitForEvent('download')
  await page.getByText('Xuất dự án').click()
  return JSON.parse(readFileSync(await (await file).path(),'utf8'))
}

test('212 điểm ở 2 góc, 4 hướng và 4 kích thước. Chọn lại điểm bị che',async({page},info)=>{
  const errors:string[]=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  await openBlink(page)
  await page.locator('.row').first().click()
  const report=[]
  for(const [width,height] of [[1366,768],[1920,1080],[1024,768],[390,844]]){
    await page.setViewportSize({width,height})
    if(width===390)await page.locator('nav').getByText('Bàn 3D').tap()
    for(const turn of [0,1,2,3]){
      if(turn)await page.keyboard.press('r')
      for(const [index,view] of ['3D','Từ trên'].entries()){
        await page.locator('.tools button').nth(index).tap()
        await page.getByTitle('Hiệu chỉnh điểm chọn').tap()
        const readings=page.locator('[data-point]')
        await expect(readings).toHaveCount(212)
        expect(await readings.evaluateAll(nodes=>new Set(nodes.map(n=>n.getAttribute('data-point'))).size)).toBe(212)
        await expect(readings.first()).toContainText(['-57.73','-67.88','-32.27','-22.12'][turn])
        await expect(page.locator('[data-status="Trượt"],[data-status="Lệch"],[data-status="Ngoài khung"]')).toHaveCount(0)
        const obscured=await page.locator('[data-status="Bị che"]').evaluateAll(nodes=>nodes.map(n=>[n.getAttribute('data-point'),n.getAttribute('data-hit')]))
        expect(obscured.length).toBeLessThan(45)
        report.push({width,height,turn,view,correct:212-obscured.length,obscured})
        if(width===1366&&!turn&&!index)await page.screenshot({path:info.outputPath('calibration.png')})
        await page.getByTitle('Đóng hiệu chỉnh').tap()
        if(!turn)await page.screenshot({path:info.outputPath(width+'-'+index+'.png')})
      }
    }
    await page.keyboard.press('r')
  }
  writeFileSync(info.outputPath('matrix.json'),JSON.stringify(report))
  await info.attach('matrix',{body:JSON.stringify(report),contentType:'application/json'})
  await page.getByTitle('Tra cứu chân và chip').tap()
  await page.getByTitle('Hiệu chỉnh điểm chọn').tap()
  await page.getByLabel('Tìm ID chân').fill('u1.J2-9')
  await page.locator('[data-point="u1.J2-9"]').tap()
  await expect(page.locator('.detail')).toContainText('GPIO25')
  expect(errors).toEqual([])
})

test('Điểm uốn, khung hình và ảnh thu nhỏ. Xuất nhập vào bộ nhớ mới',async({page,browser},info)=>{
  await openBlink(page)
  await page.getByText('Từ trên',{exact:true}).click()
  await page.getByTitle('Hiệu chỉnh điểm chọn').click()
  await expect(page.locator('[data-point]')).toHaveCount(212)
  await page.getByTitle('Đóng hiệu chỉnh').click()
  await page.mouse.click(523,258)
  await page.getByText('+ Điểm uốn').click()
  const field=page.getByLabel('Điểm 1 Z')
  await field.fill('-25')
  await field.press('Enter')
  await page.screenshot({path:info.outputPath('bend.png')})
  const data=await download(page)
  expect(data.wires[0].bendsMm[0][2]).toBe(-25)
  await page.getByTitle('Xóa điểm 1').click()
  await page.getByTitle('Hoàn tác').click()
  expect(await download(page)).toEqual(data)
  await page.locator('.row').last().click()
  await page.getByTitle('Tập trung vào linh kiện').click()
  await page.getByTitle('Hiệu chỉnh điểm chọn').click()
  await expect(page.locator('[data-status="Ngoài khung"]').first()).toBeVisible()
  await page.getByTitle('Đóng hiệu chỉnh').click()
  await page.screenshot({path:info.outputPath('focus.png')})
  await page.getByTitle('Vừa toàn mạch').click()
  await page.getByTitle('Hiệu chỉnh điểm chọn').click()
  await expect(page.locator('[data-point]')).toHaveCount(212)
  await expect(page.locator('[data-status="Ngoài khung"]')).toHaveCount(0)
  await page.getByTitle('Đóng hiệu chỉnh').click()
  await page.getByTitle('Lưu ảnh thu nhỏ của dự án').click()
  await expect(page.locator('.notice')).toContainText('Đã lưu ảnh')
  await page.goto('/projects')
  const thumbnail=page.locator('.projectCard img')
  await expect(thumbnail).toBeVisible()
  expect(await thumbnail.evaluate(async (image:HTMLImageElement)=>{
    await image.decode()
    const buffer=document.createElement('canvas')
    buffer.width=image.naturalWidth
    buffer.height=image.naturalHeight
    const ctx=buffer.getContext('2d')!
    ctx.drawImage(image,0,0)
    const pixels=ctx.getImageData(0,0,buffer.width,buffer.height).data
    return [buffer.width,buffer.height,new Set(new Uint32Array(pixels.buffer)).size>100]
  })).toEqual([320,180,true])
  const fresh=await browser.newPage({viewport:{width:1366,height:768}})
  try{
    await fresh.goto(page.url())
    await fresh.locator('input[type=file]').setInputFiles({name:'blink.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})
    await expect(fresh.locator('canvas')).toBeVisible()
    expect(await download(fresh)).toEqual(data)
  }finally{await fresh.close()}
})

test('Đồng hồ chạy khi LED giữ nguyên, bàn chỉ vẽ lại khi đầu ra thay đổi',async({page})=>{
  await openBlink(page)
  await page.locator('.cm-content').click()
  await page.keyboard.press('Control+a')
  await page.keyboard.insertText('from machine import Pin\nfrom time import sleep_ms\nled = Pin(25, Pin.OUT)\nled.on()\nwhile True:\n    sleep_ms(50)')
  const canvas=page.locator('canvas')
  await canvas.evaluate(el=>{
    const gl=el.getContext('webgl2')!
    const draw=gl.drawElementsInstanced.bind(gl)
    let count=0
    gl.drawElementsInstanced=(...args)=>{
      el.dataset.draws=String(++count)
      draw(...args)
    }
  })
  await page.locator('.run').click()
  await expect(page.locator('.readout')).toContainText('d1 sáng')
  await expect(canvas).toHaveAttribute('data-draws',/\d+/)
  const clock=()=>page.locator('.readout span').evaluate(el=>parseFloat(el.textContent!))
  await expect.poll(clock).toBeGreaterThan(250)
  const before=await canvas.getAttribute('data-draws')
  const start=await clock()
  await expect.poll(clock).toBeGreaterThan(start+500)
  expect(await canvas.getAttribute('data-draws')).toBe(before)
  await page.getByTitle('Dừng',{exact:true}).click()
  await expect(page.locator('.readout')).toContainText('d1 tắt')
  await expect(canvas).not.toHaveAttribute('data-draws',before!)
})

test('Thiếu WebGL vẫn chạy được Blink và xuất thiết kế',async({page},info)=>{
  await page.addInitScript(()=>{
    const proto=HTMLCanvasElement.prototype
    proto.getContext=new Proxy(proto.getContext,{
      apply:(fn,canvas,args)=>args[0]==='webgl2'?null:Reflect.apply(fn,canvas,args)
    })
  })
  await page.goto('/')
  await page.getByText('Đèn LED nhấp nháy',{exact:true}).click()
  await expect(page.locator('.scene')).toContainText('Không có WebGL 2')
  await expect(page.getByTitle('Lưu ảnh thu nhỏ của dự án')).toBeDisabled()
  await page.locator('.run').click()
  await expect(page.locator('pre')).toContainText('500 ms GPIO25 → 0 d1 OFF')
  await page.screenshot({path:info.outputPath('no-webgl.png')})
  expect((await download(page)).parts).toHaveLength(4)
})

test('Khôi phục WebGL, chạm liên tục và bảo vệ bản lưu khi hết hạn mức',async({page})=>{
  await openBlink(page)
  const initial=await download(page)
  await page.locator('canvas').evaluate(canvas=>{
    const ext=canvas.getContext('webgl2')!.getExtension('WEBGL_lose_context')!
    ext.loseContext()
    setTimeout(()=>ext.restoreContext(),1000)
  })
  await expect(page.locator('.contextLost')).toBeVisible()
  await expect(page.locator('.contextLost')).toHaveCount(0)
  await page.getByText('Từ trên',{exact:true}).tap()
  for(let i=0;i<10;i++){
    await page.touchscreen.tap(311,317)
    await expect(page.getByText('u1.J2-10 · Hủy')).toHaveCount(i%2?0:1)
  }
  expect(await download(page)).toEqual(initial)
  await page.evaluate(()=>{
    IDBObjectStore.prototype.put=()=>{throw new DOMException('Quota','QuotaExceededError')}
  })
  await page.locator('.row').first().click()
  await page.keyboard.press('r')
  await expect(page.locator('.saved')).toContainText('Lỗi lưu')
  expect((await download(page)).parts[0].turn).toBe(1)
  await page.reload()
  await expect(page.locator('canvas')).toBeVisible()
  expect(await download(page)).toEqual(initial)
})

test('Cắm lại LED bằng tên chân, chặn va chạm và giữ nguyên mạch khi bị từ chối',async({page},info)=>{
  await openBlink(page)
  const original=await download(page)
  await page.locator('.tabs').getByText('Kết nối').click()
  await page.getByTitle('Rút d1.K').click()
  const pick=page.getByLabel('Chọn chân')
  await pick.selectOption('d1.K')
  await pick.selectOption('b1.A6')
  await expect(page.locator('.notice')).toContainText('PIN_BODY')
  await expect(page.getByTitle('Rút d1.K')).toHaveCount(0)
  await page.screenshot({path:info.outputPath('pin-body.png')})
  await pick.selectOption('b1.D8')
  await expect(page.getByTitle('Rút d1.K')).toBeVisible()
  expect(await download(page)).toEqual(original)
})

test('Kiểm tra dây uốn xuyên LED rồi nâng dây lên',async({page},info)=>{
  await openBlink(page)
  await page.getByText('Từ trên',{exact:true}).click()
  await page.mouse.click(523,258)
  await page.getByText('+ Điểm uốn').click()
  async function set(axis:string,value:string){
    const field=page.getByLabel('Điểm 1 '+axis)
    await field.fill(value)
    await field.press('Enter')
  }
  await set('X','14')
  await set('Z','-4')
  await set('Y','11')
  const check=page.getByRole('button',{name:'Kiểm tra',exact:true})
  await check.click()
  await expect(page.locator('.notice')).toContainText('WIRE_BODY')
  await page.screenshot({path:info.outputPath('wire-body.png')})
  await set('Y','32')
  await check.click()
  await expect(page.locator('.notice')).not.toContainText('WIRE_BODY')
})

test('Chọn đủ 212 ID bằng danh sách kể cả khi bị che, giữ nguyên chân bận',async({page},info)=>{
  test.setTimeout(180000)
  await openBlink(page)
  const original=await download(page)
  const used=new Set([...original.insertions.flat(),...original.wires.flatMap((w:{from:string,to:string})=>[w.from,w.to])])
  const ids=[
    ...['J2','J3'].flatMap(h=>Array.from({length:19},(_,i)=>'u1.'+h+'-'+(i+1))),
    ...[...'ABCDEFGHIJ'].flatMap(h=>Array.from({length:17},(_,i)=>'b1.'+h+(i+1))),
    'r1.1','r1.2','d1.A','d1.K'
  ]
  const pick=page.getByLabel('Chọn chân')
  await expect(pick.locator('optgroup option')).toHaveCount(ids.length)
  for(const id of ids){
    await pick.selectOption(id)
    if(used.has(id)){
      await expect(page.locator('.notice')).toContainText(id+' đã dùng')
    }else{
      await expect(page.getByText(id+' · Hủy',{exact:true})).toHaveCount(1)
      await pick.selectOption(id)
      await expect(page.getByText(id+' · Hủy',{exact:true})).toHaveCount(0)
    }
  }
  expect(await download(page)).toEqual(original)
  writeFileSync(info.outputPath('selection.json'),JSON.stringify({free:ids.filter(id=>!used.has(id)),occupied:[...used]}))
})
