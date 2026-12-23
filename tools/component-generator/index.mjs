import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {validatePart} from '../asset-validator/index.mjs'

// Input is data only. A draft never imports code or adds a part to the catalog.
export function makeDraft(input){
  const {type,version,nameVi,product,revision,datasheet,page,license,photos,pins,internalGroups,view,unit}=input
  if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(type)||typeof type!=='string')throw Error('type không hợp lệ')
  if(!Array.isArray(pins)||!pins.length)throw Error('Thiếu bảng pins')
  const part={type,version,pins:pins.map(({id,label})=>({id,label})),internalGroups}
  const anchors={view,unit,source:datasheet,pins:Object.fromEntries(pins.map(p=>[p.id,p.at]))}
  validatePart(type,part,anchors)
  const missing=[]
  const nonempty=s=>typeof s==='string'&&s.trim().length>0
  const https=s=>nonempty(s)&&URL.canParse(s)&&new URL(s).protocol==='https:'
  for(const [key,value] of Object.entries({nameVi,product,revision,license,view}))
    if(!nonempty(value))missing.push(key)
  if(!https(datasheet))missing.push('datasheet')
  if(!Number.isSafeInteger(page)||page<1)missing.push('page')
  if(!Array.isArray(photos)||!photos.every(https)||new Set(photos).size<2)missing.push('photos')
  for(const [i,pin] of pins.entries()){
    for(const key of ['label','function','logic','constraints'])
      if(!nonempty(pin[key]))missing.push('pins['+i+'].'+key)
  }
  const tests=['initial','active','invalid','reset','power-off'].map(scenario=>({scenario,expected:null}))
  return {status:'draft',missing,part,anchors,reference:{nameVi,product,revision,datasheet,page,license,photos,pins},tests}
}

export function saveDraft(input,folder){
  const draft=makeDraft(input)
  const name=draft.part.type+'-v'+draft.part.version+'.draft.json'
  mkdirSync(folder,{recursive:true})
  const file=new URL(name,folder)
  writeFileSync(file,JSON.stringify(draft,null,2)+'\n',{flag:'wx'})
  return {file:file.href,missing:draft.missing}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(!process.argv[2])throw Error('Cần đường dẫn phiếu JSON')
  const input=JSON.parse(readFileSync(process.argv[2],'utf8'))
  console.log(saveDraft(input,new URL('../../output/component-drafts/',import.meta.url)))
}
