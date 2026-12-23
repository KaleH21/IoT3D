import {test,expect,type Page} from '@playwright/test'
import {readFileSync,writeFileSync} from 'node:fs'

async function program(page:Page,text:string){
  await page.locator('.cm-content').click()
  await page.keyboard.press('Control+a')
  await page.keyboard.insertText(text)
  await page.locator('.run').click()
}

test('Hai nhánh GPIO25 và GPIO26 thực thi cùng VM ở cả ba ngôn ngữ',async({page},info)=>{
  const errors:string[]=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  await page.goto('/')
  await page.getByText('Hai LED độc lập',{exact:true}).click()
  await expect(page.locator('canvas')).toBeVisible()
  const traces:Record<string,string>={}
  for(const language of ['micropython','c','arduino']){
    await page.getByLabel('Ngôn ngữ').selectOption(language)
    await page.locator('.run').click()
    const log=page.locator('pre')
    await expect(log).toContainText('1500 ms GPIO26 → 0 d1 OFF d2 OFF')
    await page.locator('.run').click()
    await expect(log).toContainText('0 ms GPIO26 → 0 d1 ON d2 OFF')
    await expect(log).toContainText('500 ms GPIO26 → 1 d1 OFF d2 ON')
    await expect(log).toContainText('1000 ms GPIO26 → 1 d1 ON d2 ON')
    traces[language]=await log.innerText()
    await page.getByTitle('Dừng',{exact:true}).click()
  }
  writeFileSync(info.outputPath('two-led.json'),JSON.stringify(traces,null,2))
  await page.getByLabel('Ngôn ngữ').selectOption('micropython')
  await page.locator('.run').click()
  await expect(page.locator('.readout')).toContainText('d2 sáng')
  await page.locator('.run').click()
  await page.screenshot({path:info.outputPath('two-led.png')})
  await page.getByTitle('Rút u1.J2-10 → b1.F10').click()
  await expect(page.getByRole('status')).toContainText('Đã dừng do thay đổi')
  await page.locator('.run').click()
  await expect(page.locator('pre')).toContainText('1000 ms GPIO26 → 1 d1 ON d2 OFF')
  expect(errors).toEqual([])
})

test('Giới hạn WASM, chuỗi tiếng Việt, watchdog và chạy lại sau lỗi',async({page})=>{
  await page.goto('/')
  await page.getByText('Đèn LED nhấp nháy',{exact:true}).click()
  const language=page.getByLabel('Ngôn ngữ')
  await language.selectOption('c')
  await program(page,'char data[9000000];\nint main(void){data[0]=42;return data[0];}')
  await expect(page.getByRole('status')).toContainText('8 MiB')
  const original='#include <stdio.h>\nint main(void){printf("Đèn sáng7");return 0;}'
  await program(page,original)
  await expect(page.locator('pre')).toHaveText('Đèn sáng7')
  await page.locator('.project>button').click()
  const downloading=page.waitForEvent('download')
  await page.getByRole('button',{name:'Xuất mã nguồn C',exact:true}).click()
  const file=await downloading
  expect(file.suggestedFilename()).toBe('main.c')
  expect(readFileSync(await file.path(),'utf8')).toBe(original)
  await language.selectOption('arduino')
  await program(page,'void setup(){Serial.println("Nút nhấn");}\nvoid loop(){delay(500);}')
  await expect(page.locator('pre')).toHaveText('Nút nhấn')
  await language.selectOption('micropython')
  await program(page,'a = bytearray(2 * 1024 * 1024)')
  await expect(page.getByRole('status')).toContainText('MemoryError')
  await program(page,'while True:\n    pass')
  await expect(page.getByRole('status')).toContainText('không nhường quyền',{timeout:10000})
  await program(page,'print(42)')
  await expect(page.locator('pre')).toHaveText('42')
})

test('Watchdog dừng đúng giai đoạn khi Worker thử nghiệm không hoàn tất biên dịch',async({page})=>{
  await page.addInitScript(()=>{
    class StalledCompiler {
      onmessage?: (message:MessageEvent)=>void
      postMessage(){this.onmessage?.(new MessageEvent('message',{data:{kind:'phase',phase:'compile'}}))}
      terminate(){}
    }
    Object.defineProperty(window,'Worker',{value:StalledCompiler})
  })
  await page.goto('/')
  await page.getByText('Đèn LED nhấp nháy',{exact:true}).click()
  await page.getByLabel('Ngôn ngữ').selectOption('c')
  await page.locator('.run').click()
  await expect(page.getByRole('status')).toContainText('Biên dịch C vượt 5 giây',{timeout:10000})
  await expect(page.locator('.run')).toContainText('Chạy mô phỏng')
})

if(process.env.IOTLAB_ISOLATED==='1'){
  test('VM chỉ nhận chương trình hiện hành qua kênh riêng và không dùng kho dự án',async({page})=>{
    await page.addInitScript(()=>{
      if(window!==parent)window.addEventListener('message',event=>{
        document.body.dataset.program=Object.keys(event.data.design.program).sort().join(',')
      })
    })
    await page.goto('/')
    await page.getByText('Hai LED độc lập',{exact:true}).click()
    await page.evaluate(()=>localStorage.setItem('app-only','yes'))
    await page.locator('.run').click()
    await expect(page.locator('pre')).toContainText('d1 ON')
    const vm=page.frame({url:'http://127.0.0.1:5191/runner.html'})!
    expect(await vm.evaluate(()=>[crossOriginIsolated,localStorage.getItem('app-only'),
      document.body.dataset.program])).toEqual([true,null,'boardId,entry,language,source'])
    const stores=await page.evaluate(async()=> (await indexedDB.databases()).map(db=>db.name))
    expect(stores.length).toBeGreaterThan(0)
    const isolatedStores=await vm.evaluate(async()=> (await indexedDB.databases()).map(db=>db.name))
    expect(isolatedStores.filter(name=>stores.includes(name))).toEqual([])
    const blocked=await vm.evaluate(async()=>{
      const directive=new Promise<string>(resolve=>{
        document.addEventListener('securitypolicyviolation',e=>resolve(e.effectiveDirective),{once:true})
        setTimeout(()=>resolve(''),2000)
      })
      await fetch('http://localhost:5190/').catch(()=>null)
      return directive
    })
    expect(blocked).toBe('connect-src')
    await page.getByTitle('Dừng',{exact:true}).click()
    await expect(page.locator('iframe')).toHaveCount(0)
    await page.route('http://127.0.0.1:5191/runner.html',route=>route.abort())
    await page.locator('.run').click()
    await expect(page.getByRole('status')).toContainText('Không mở được môi trường tách biệt',{timeout:15000})
    await expect(page.locator('pre')).not.toContainText('d1 ON')
  })
}
