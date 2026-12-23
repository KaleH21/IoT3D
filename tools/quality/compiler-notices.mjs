import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {dirname,join} from 'node:path'
import assert from 'node:assert/strict'

const require=createRequire(new URL('../../apps/web/package.json',import.meta.url))
const pkg=require('@ictrobot/c2wasm/package.json')
assert.equal(pkg.version,'0.1.0','Review compiler ABI and bundled libraries before upgrading')
const root=dirname(require.resolve('@ictrobot/c2wasm/package.json'))
const libraries=join(root,'src/c_library/impl/libraries')
const text=file=>readFileSync(file,'utf8').replaceAll('\r\n','\n').trim()
const entries=[pkg.name+' '+pkg.version,text(join(root,'LICENSE'))]
for(const file of ['musl/COPYRIGHT','printf/LICENSE','avrlibc/LICENSE']){
  entries.push(file,text(join(libraries,file)))
}
const avr=join(libraries,'avrlibc/src')
const sources=readdirSync(avr).filter(name=>name.endsWith('.c')).sort()
assert.equal(sources.length,6,'Review changed avr-libc source set')
for(const file of sources){
  const header=text(join(avr,file)).match(/^\/\*[\s\S]*?\*\//)?.[0]
  assert.ok(header?.includes('Copyright')&&header.includes('Redistribution'),file)
  entries.push('avrlibc/src/'+file,header)
}
const notices=entries.join('\n\n').replace(/[ \t]+$/gm,'')+'\n'
const target=new URL('../../docs/c2wasm-notices.txt',import.meta.url)
if(process.argv.includes('--write'))writeFileSync(target,notices)
else assert.equal(text(target),notices.trim(),'Review compiler notices and regenerate with --write')
console.log(pkg.name,pkg.version,'compiler + musl, printf, avr-libc and',sources.length,'source notices')
