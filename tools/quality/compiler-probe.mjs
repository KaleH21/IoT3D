import {createRequire} from 'node:module'
import {statSync} from 'node:fs'
import {performance} from 'node:perf_hooks'
import assert from 'node:assert/strict'
import {limitMemory,maxPages,utf8Strings} from '../../packages/runtime/c/limits.ts'

const require=createRequire(new URL('../../apps/web/package.json',import.meta.url))
const name='@ictrobot/c2wasm'
const start=performance.now()
const {compile,setFlags}=require(name)
console.log({node:process.version,loadMs:performance.now()-start,bytes:statSync(require.resolve(name)).size})
setFlags('none')
const cases=[
  ['array','int a[3]={2,3,4}; printf("%d",a[1]);','3'],
  ['pointer','int a=42; int *p=&a; printf("%d",*p);','42'],
  ['numeric','double x=1.5; printf("%d %u %.2f",-2,42u,x);','-2 42 1.50'],
  ['utf8','printf("Đèn sáng7");','Đèn sáng7'],
  ['bounds','int *p=(int*)0x7ffffff0; *p=42;',/out of bounds/i],
  ['symbol','missing();',/missing/],
  ['syntax','int a = ;',/Parse error/]
]
for(const [test,body,expected] of cases){
  const before=performance.now(),heap=process.memoryUsage().heapUsed
  let result='',compileMs,memoryBytes
  try{
    const unit=compile('#include <stdio.h>\nint main(void){\n'+utf8Strings(body)+'\nreturn 0;\n}')
    limitMemory(unit)
    compileMs=performance.now()-before
    const bytes=[]
    const vm=await unit.execute({c2wasm:{__put_char:c=>bytes.push(c)}})
    memoryBytes=vm.__mem.buffer.byteLength
    if(test==='array'){
      vm.__mem.grow(maxPages-memoryBytes/65536)
      assert.throws(()=>vm.__mem.grow(1),RangeError)
    }
    vm.main()
    result=new TextDecoder().decode(Uint8Array.from(bytes))
  }catch(error){result=String(error).split('\n')[0].slice(0,100)}
  console.log({test,result,compileMs,memoryBytes,heapDelta:process.memoryUsage().heapUsed-heap})
  if(expected instanceof RegExp)assert.match(result,expected)
  else assert.equal(result,expected)
}
