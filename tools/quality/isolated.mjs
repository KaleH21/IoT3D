import {createServer} from 'node:http'
import {readFileSync,readdirSync} from 'node:fs'

const dist=new URL('../../apps/web/dist/',import.meta.url)
const app='http://localhost:5190'
const vm='http://127.0.0.1:5191'
// Keep HTML and hashed assets from one build together for the server lifetime.
const files=new Map(readdirSync(new URL('assets/',dist),{withFileTypes:true})
  .filter(item=>item.isFile()).map(({name})=>[name,readFileSync(new URL('assets/'+name,dist))]))
const types={glb:'model/gltf-binary',jpg:'image/jpeg',png:'image/png',js:'text/javascript',mjs:'text/javascript',css:'text/css',wasm:'application/wasm'}
const pages=[
  readFileSync(new URL('index.html',dist),'utf8').replace('<head>','<head><meta name="iotlab-isolated" content="1">'),
  readFileSync(new URL('runner.html',dist),'utf8')
]

function serve(origin,runner){
  const {host,port}=new URL(origin)
  const csp=runner?
    `default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'; frame-ancestors ${app}; base-uri 'none'`:
    `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-src ${vm}; worker-src 'none'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'`
  return createServer((req,res)=>{
    if(req.headers.host!==host||req.method!=='GET'){res.writeHead(403);res.end();return}
    const page=runner?req.url==='/runner.html':/^\/(?:projects|lab\/[\w-]+)?$/.test(req.url)
    const name=req.url.match(/^\/assets\/([\w.-]+)$/)?.[1]
    const mime=types[name?.split('.').at(-1)]
    const allowed=name&&mime&&files.has(name)&&(!runner||/^(runner|localSession|simulation|c|micropython)-/.test(name))
    if(!page&&!allowed){res.writeHead(404);res.end();return}
    res.writeHead(200,{
      'Content-Type':page?'text/html; charset=utf-8':mime,
      'Cross-Origin-Opener-Policy':'same-origin',
      'Cross-Origin-Embedder-Policy':'require-corp',
      'Cross-Origin-Resource-Policy':runner&&page?'cross-origin':'same-origin',
      'Content-Security-Policy':csp,
      'Referrer-Policy':'no-referrer',
      'X-Content-Type-Options':'nosniff',
      'Cache-Control':'no-store'
    })
    res.end(page?pages[Number(runner)]:files.get(name))
  }).listen(Number(port),'127.0.0.1',()=>console.log(origin))
}

serve(vm,true)
serve(app,false)
