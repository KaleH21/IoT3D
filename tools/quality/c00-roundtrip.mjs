import {chromium,expect} from '@playwright/test'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {validate,virtualButton,tactileButton} from '../../packages/model/lab.ts'
import {anchors} from '../../packages/scene-3d/layout.ts'

const browser=await chromium.launch({channel:process.env.IOTLAB_BROWSER||'chrome',args:['--enable-unsafe-swiftshader']})
const origin=process.argv[2]||'http://127.0.0.1:4173'
const errors=[],report=[]
async function blank(){
  const page=await browser.newPage({viewport:{width:1366,height:768}})
  page.setDefaultTimeout(12000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(origin)
  return page
}
async function download(page,name){
  await page.locator('.project>button').click()
  const event=page.waitForEvent('download')
  await page.getByText(name,{exact:true}).click()
  return readFileSync(await (await event).path(),'utf8')
}
try{
  const reference=JSON.parse(readFileSync('examples/blink/project.json','utf8'))
  assert.equal(reference.schemaVersion,1)
  for(const [title,type] of [['Đèn LED nhấp nháy',null],['Nút nhấn điều khiển LED',virtualButton],['Nút bốn chân B3F-1000',tactileButton]]){
    const page=await blank()
    await page.getByText(title,{exact:true}).click()
    await expect(page.locator('.saved')).toHaveText('Đã lưu')
    const file=await download(page,'Xuất dự án')
    const original=validate(JSON.parse(file))
    const bom=await download(page,'Xuất linh kiện BOM')
    if(type){
      assert.equal(original.parts.find(p=>p.id==='s1').type,type)
      assert.ok(bom.includes(','+type+',1'))
      assert.ok(!bom.includes(','+(type===tactileButton?virtualButton:tactileButton)+','))
    }else{
      assert.deepEqual(original.insertions,reference.insertions)
      assert.deepEqual(original.wires.map(({from,to,color})=>({from,to,color})),reference.wires)
      assert.equal(original.program.source.trim(),readFileSync('examples/blink/main.py','utf8').replaceAll('\r\n','\n').trim())
    }
    await page.close()
    const other=await blank()
    await other.locator('input[type=file]').setInputFiles({name:'test.json',mimeType:'application/json',buffer:Buffer.from(file)})
    await expect(other.locator('.project>button')).toHaveText(title)
    const restored=validate(JSON.parse(await download(other,'Xuất dự án')))
    assert.deepEqual(restored,original)
    assert.deepEqual(anchors(restored),anchors(original))
    assert.equal(await download(other,'Xuất linh kiện BOM'),bom)
    report.push({title,type,points:anchors(original).size,wires:original.wires.length,sourceLength:original.program.source.length,bom:bom.trim().split(/\r?\n/)})
    await other.close()
  }
  assert.deepEqual(errors,[])
  writeFileSync('docs/evidence/c00-roundtrip.json',JSON.stringify({report,errors},null,2)+'\n')
  console.log('3 designs preserved across fresh browser contexts')
}finally{await browser.close()}
