import {execFileSync} from 'node:child_process'
import {createServer} from 'node:https'
import {readFileSync,existsSync} from 'node:fs'
import {once} from 'node:events'
import {chromium,expect} from '@playwright/test'

// Temporary loopback-only test server. The certificate and key stay in memory.
const gitSSL='C:/Program Files/Git/usr/bin/openssl.exe'
const pem=execFileSync(existsSync(gitSSL)?gitSSL:'openssl',[
  'req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost',
  '-keyout','-','-out','-'
],{encoding:'utf8',stdio:['ignore','pipe','pipe']})
const server=createServer({key:pem,cert:pem},(req,res)=>{
  const file=req.url.match(/^\/assets\/([\w.-]+)\.(js|css|mjs|wasm)$/)
  const path=file?req.url:'/index.html'
  const mime={js:'text/javascript',mjs:'text/javascript',css:'text/css',wasm:'application/wasm'}
  const url=new URL('../../apps/web/dist'+path,import.meta.url)
  if(!existsSync(url)){res.writeHead(404);res.end();return}
  res.writeHead(200,{
    'Content-Type':file?mime[file[2]]:'text/html',
    'Cross-Origin-Opener-Policy':'same-origin',
    'Cross-Origin-Embedder-Policy':'require-corp'
  })
  res.end(readFileSync(url))
})
const browser=await chromium.launch({channel:'chrome'})
try{
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  for(const base of ['http://127.0.0.1:5187','https://127.0.0.1:'+server.address().port]){
    const page=await browser.newPage({ignoreHTTPSErrors:base.startsWith('https')})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.goto(base)
    expect(await page.evaluate(()=>crossOriginIsolated)).toBe(true)
    await page.getByText('Đèn LED nhấp nháy',{exact:true}).click()
    await expect(page.locator('.cm-content')).toBeVisible()
    for(const lang of ['micropython','c','arduino']){
      await page.getByLabel('Ngôn ngữ').selectOption(lang)
      await page.locator('.run').click()
      await expect(page.locator('pre')).toContainText('1000 ms GPIO25 → 1 d1 ON',{timeout:15000})
      await page.getByTitle('Dừng',{exact:true}).click()
      console.log(base,lang,'ok')
    }
    await page.close()
    expect(errors).toEqual([])
  }
}finally{
  await browser.close()
  server.close()
}
