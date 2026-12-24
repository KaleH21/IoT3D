import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,readdirSync,writeFileSync,statSync} from 'node:fs'
import {join} from 'node:path'
import catalog from '../innerscene.json' with {type:'json'}

// Only import user-supplied original files that match the source catalog.
const folder=process.argv[2]
if(!folder)throw Error('node apps/web/tools/import-innerscene.mjs <folder>')
const dest=new URL('../src/innerscene/',import.meta.url)
for(const category of new Set(catalog.map(m=>m.category))){
  mkdirSync(new URL(category+'/',dest),{recursive:true})
}
for(const entry of readdirSync(folder,{withFileTypes:true})){
  if(!entry.isFile()||!entry.name.toLowerCase().endsWith('.glb'))continue
  const path=join(folder,entry.name)
  const size=statSync(path).size
  const data=catalog.some(m=>m.size===size)&&readFileSync(path)
  const hash=data&&createHash('sha256').update(data).digest('hex')
  const match=catalog.find(m=>m.fileHash===hash)
  if(!match||data.toString('ascii',0,4)!=='glTF'||data.readUInt32LE(4)!==2||data.readUInt32LE(8)!==size){
    console.warn('Không khớp danh mục:',entry.name)
    continue
  }
  const file=new URL(match.category+'/'+match.id+'.glb',dest)
  try{
    writeFileSync(file,data,{flag:'wx'})
    console.log(match.category,match.title)
  }catch(error){
    if(error.code!=='EEXIST')throw error
    console.warn('Đã tồn tại:',match.id)
  }
}
