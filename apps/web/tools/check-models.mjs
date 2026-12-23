import {chromium} from '@playwright/test'
import {createServer} from 'vite'
import {existsSync,readFileSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {catalog} from '../../../packages/model/lab.ts'
import {moduleFor} from '../../../packages/catalog/training.ts'
import {libraryStock} from '../src/catalog.ts'

const root=fileURLToPath(new URL('../',import.meta.url))
const folder=new URL('../src/models/',import.meta.url)
const definitions=new URL('../../../packages/catalog/',import.meta.url)
const ids=catalog.map(p=>p.type)
const files=readdirSync(definitions).filter(id=>existsSync(new URL(id+'/part.json',definitions)))
assert.deepEqual(files.sort(),[...ids].sort(),'Có part.json chưa đăng ký hoặc catalog thiếu định nghĩa')
const stock=libraryStock.map(item=>item.id)
assert.equal(new Set(stock).size,stock.length,'Trùng ID trong kho web')
for(const id of ids)assert.ok(stock.includes(id),'Thiếu trong kho web: '+id)

// Legacy controls only. Every other stock item needs a unique renderable model.
const legacy=new Set(['usb-power','jumper','button-virtual'])
const models=stock.filter(id=>!legacy.has(id)).map(id=>moduleFor(id)?.family??id)
assert.ok(models.length&&new Set(models).size===models.length,'Thiếu hoặc trùng tên mô hình')
const keys=models.flatMap(name=>[0,1,2].map(lod=>name+'-'+lod))
let previous=Infinity
for(const key of keys){
  assert.match(key,/^[a-zA-Z0-9_-]+$/)
  const file=new URL(key+'.glb',folder)
  assert.ok(existsSync(file),'Thiếu '+key+'.glb')
  const bytes=readFileSync(file)
  assert.ok(bytes.length>=20&&bytes.toString('ascii',0,4)==='glTF'&&
    bytes.readUInt32LE(4)===2&&bytes.readUInt32LE(8)===bytes.length,'GLB 2.0 không hợp lệ: '+key)
  const doc=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
  if(key.endsWith('-0'))previous=Infinity
  let triangles=0
  for(const mesh of doc.meshes)for(const primitive of mesh.primitives){
    assert.ok(doc.materials[primitive.material]?.pbrMetallicRoughness,'Thiếu PBR: '+key)
    assert.equal(primitive.mode??4,4,key)
    triangles+=doc.accessors[primitive.indices].count/3
  }
  assert.ok(Number.isInteger(triangles)&&triangles>0&&triangles<previous,'LOD không giảm số tam giác: '+key)
  previous=triangles
  for(const asset of [...doc.images??[],...doc.buffers??[]])
    assert.ok(!asset.uri||asset.uri.startsWith('data:'),'Tài nguyên GLB không nhúng: '+key)
}
const browser=await chromium.launch({
  channel:process.env.IOTLAB_BROWSER||(existsSync(chromium.executablePath())?'chromium':'chrome'),
  args:['--enable-unsafe-swiftshader']
})
let server
try{
  server=await createServer({root,configFile:false,publicDir:false,cacheDir:'node_modules/.vite-model-check',
    server:{host:'127.0.0.1',port:0,hmr:false,open:false},
    optimizeDeps:{include:['three','three/addons/loaders/GLTFLoader.js','meshoptimizer/meshopt_decoder_reference.js']}})
  await server.listen()
  const origin=server.resolvedUrls.local[0]
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/*',route=>{
    const url=route.request().url()
    if(url===origin)return route.fulfill({contentType:'text/html',body:'<!doctype html><title>GLB check</title>'})
    return url.startsWith(origin)?route.continue():route.abort()
  })
  await page.goto(origin)
  const result=await page.evaluate(async keys=>{
    const {probe}=await import('/tools/model-probe.mjs')
    return probe(keys)
  },keys)
  assert.deepEqual(errors,[],'Lỗi console khi tải và vẽ GLB')
  console.log(browser.version(),result)
}finally{
  await Promise.all([browser.close(),server?.close()])
}
