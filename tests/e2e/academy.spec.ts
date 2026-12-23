import {expect,test,type Page} from '@playwright/test'
import {lessonIds,type LessonId} from '../../packages/model/lab'
import {lessonProject} from '../../packages/learning-engine/projects'
import {circuitStock} from '../../apps/web/src/catalog'

async function openLesson(page:Page,id:LessonId,empty=false){
  await page.goto('/')
  if(id==='street')await page.getByLabel('Tìm bài học').fill('den duong')
  await page.locator('[data-lesson="'+id+'"]').getByText(empty?'Tự lắp':'Mở mẫu').click()
  await expect(page.locator('canvas')).toBeVisible()
  await expect(page.locator('.lesson')).toBeVisible()
}
async function check(page:Page,pass:boolean){
  await page.getByText('Chấm bài',{exact:true}).click()
  await expect(page.locator('.grade')).toHaveAttribute('data-pass',String(pass),{timeout:15000})
}

for(const id of lessonIds){
  test('Học viện · mẫu '+id,async({page},info)=>{
    const errors:string[]=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
    await openLesson(page,id)
    await check(page,true)
    await page.reload()
    await expect(page.locator('.grade')).toContainText('Đạt · Lượt 1')
    await page.getByLabel('Ngôn ngữ').selectOption('c')
    await check(page,true)
    await expect(page.locator('.grade')).toContainText('Đạt · Lượt 2',{timeout:15000})
    await page.getByLabel('Ngôn ngữ').selectOption('micropython')
    if(id==='street'){
      await page.locator('.project>button').click()
      await page.getByText('Nhân bản dự án',{exact:true}).click()
      await expect(page.locator('.project>button')).toContainText('bản sao')
      await expect(page.locator('.grade')).toHaveCount(0)
    }
    if(id==='climate'||id==='gate'||id==='street'){
      await page.locator('.run').click()
      const out=page.locator('.lessonEnv output')
      if(id==='climate'){
        await expect(out).toContainText('25 °C')
        await page.getByLabel('Độ ẩm',{exact:true}).press('End')
        await expect(out).toContainText('100%')
      }else if(id==='gate'){
        await expect(out).toContainText('Servo 0°')
        await page.getByLabel('Khoảng cách',{exact:true}).press('Home')
        await page.getByLabel('Khoảng cách',{exact:true}).press('ArrowRight')
        await expect(out).toContainText('Servo 180°')
      }else{
        await page.getByLabel('Ánh sáng / núm').press('Home')
        await expect(page.locator('.readout')).toContainText('d1 sáng')
      }
      await page.screenshot({path:info.outputPath(id+'.png')})
      await page.getByTitle('Dừng',{exact:true}).click()
    }
    await page.locator('.tabs').getByText('Kết nối').click()
    const project=lessonProject(id,'test','')
    const w=project.wires.at(-1)!
    await page.getByTitle('Rút '+w.from+' → '+w.to).click()
    await page.locator('.tabs').getByText('Hướng dẫn').click()
    await check(page,false)
    expect(errors).toEqual([])
  })

  test('Học viện · tự lắp '+id,async({page})=>{
    await openLesson(page,id,true)
    const project=lessonProject(id,'test','')
    await expect(page.locator('.row')).toHaveCount(0)
    for(const part of project.parts){
      const name=circuitStock.find(entry=>entry.id===part.type)!.title
      await page.getByLabel('Tìm linh kiện').fill(name)
      await page.getByTitle('Thêm '+name,{exact:true}).click()
      if(part.type==='resistor'){
        await page.getByLabel('Điện trở (Ω)').fill(String(part.ohms))
        await page.getByRole('button',{name:'Áp dụng'}).click()
      }
    }
    await page.locator('.tabs').getByText('Kết nối').click()
    const pick=page.getByLabel('Chọn chân')
    const groups=pick.locator('optgroup')
    await expect(groups).toHaveCount(project.parts.length)
    const ids=await groups.evaluateAll(list=>list.map(g=>g.getAttribute('label')!.split(' · ')[1]))
    const resolve=(v:string)=>{
      const [part,pin]=v.split('.')
      return ids[project.parts.findIndex(a=>a.id===part)]+'.'+pin
    }
    for(const [a,b] of [...project.insertions,...project.wires.map(w=>[w.from,w.to])]){
      await pick.selectOption(resolve(a))
      const end=b==='b1.A3'?'b1.E3':b
      await pick.selectOption(resolve(end))
    }
    await page.locator('.tabs').getByText('Hướng dẫn').click()
    await check(page,true)
  })
}

test('Sai địa chỉ OLED, xem lại lỗi trên điện thoại và sửa code',async({page},info)=>{
  await openLesson(page,'climate')
  const editor=page.locator('.cm-content')
  const source=await editor.innerText()
  await editor.click()
  await page.keyboard.press('Control+a')
  await page.keyboard.insertText(source.replace('0x3C','0x3D'))
  await check(page,false)
  await expect(page.locator('.grade')).toContainText('0x3C')
  await expect(page.locator('.grade')).not.toContainText('Traceback')
  await expect(page.locator('.saved')).toHaveText('Đã lưu')
  await page.setViewportSize({width:390,height:844})
  await page.reload()
  await page.locator('nav').getByText('Kết nối').click()
  await expect(page.locator('.grade')).toContainText('0x3C')
  await page.locator('.grade summary').click()
  await page.screenshot({path:info.outputPath('mobile-review.png')})
  await page.locator('nav').getByText('Code').click()
  await editor.click()
  await page.keyboard.press('Control+a')
  await page.keyboard.insertText(source.replaceAll('sensor','outdoor'))
  await page.locator('nav').getByText('Kết nối').click()
  await check(page,true)
  await expect(page.locator('.grade')).toContainText('Đạt · Lượt 2')
})

test('Trang Học viện tìm không dấu, không cuộn ngang',async({page},info)=>{
  await page.goto('/')
  await page.locator('.courses').scrollIntoViewIfNeeded()
  await page.screenshot({path:info.outputPath('courses.png'),fullPage:true})
  await page.setViewportSize({width:390,height:844})
  await page.getByLabel('Tìm bài học').fill('tram thoi tiet')
  await expect(page.locator('.courseGrid article')).toHaveCount(1)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})
