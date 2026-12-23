import {chromium,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const browser=await chromium.launch({channel:process.env.IOTLAB_BROWSER||'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1366,height:768}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const click=name=>page.getByRole('button',{name,exact:true}).click()
  async function download(name,filename){
    const file=page.waitForEvent('download',{timeout:10000})
    await click(name)
    const result=await file
    assert.equal(result.suggestedFilename(),filename)
    return readFileSync(await result.path(),'utf8')
  }
  await page.goto(process.argv[2]||'http://127.0.0.1:5197')
  await page.getByText('Đèn LED nhấp nháy',{exact:true}).click()
  await click('Nhà kính IoT')
  const sources={}
  for(const id of ['A','B']){
    const editor=page.getByLabel('Mã bo '+id)
    sources[id]='# Thử xuất riêng '+id+'\n'+await editor.inputValue()
    await editor.fill(sources[id])
  }
  await expect(page.locator('.roomRow').first()).toContainText('Đã lưu')
  await page.reload()
  await click('Nhà kính IoT')
  for(const id of ['A','B']){
    await expect(page.getByLabel('Mã bo '+id)).toHaveValue(sources[id])
    assert.equal(await download('Xuất mã bo '+id,'greenhouse-'+id+'.py'),sources[id])
  }
  await page.screenshot({path:'docs/evidence/m08-room-export.png',fullPage:true})
  await click('← Về bàn 3D')
  await page.locator('.project>button').click()
  const bom=await download('Xuất linh kiện BOM','bom.csv')
  for(const row of ['Nhà kính A,lab-dht22,1','Nhà kính B,lab-relay-module,1','Nhà kính B,Quạt ảo,1',
    'Nhà kính A,jumper-wire,5','Nhà kính B,jumper-wire,5','Bàn điện,jumper-wire,2'])assert.ok(bom.includes(row),row)
  assert.ok(!bom.includes('Thử xuất riêng'))
  assert.deepEqual(errors,[])
  console.log('Reload, both MicroPython sources and three BOM sections passed')
}finally{await browser.close()}
