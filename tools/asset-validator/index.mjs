import assert from 'node:assert/strict'
import {existsSync,readFileSync,readdirSync,realpathSync,statSync} from 'node:fs'
import {isAbsolute,join,relative,sep} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'

export function validatePart(id,part,anchors){
  const file=id+'/part.json'
  assert.equal(part?.type,id,file+' type')
  assert.ok(Number.isSafeInteger(part.version)&&part.version>0,file+' version')
  assert.ok(Array.isArray(part.pins)&&part.pins.length,file+' pins')
  const pins=new Set()
  for(const [i,p] of part.pins.entries()){
    assert.ok(typeof p?.id==='string'&&/^[A-Za-z0-9_-]+$/.test(p.id)&&!pins.has(p.id),file+' pins['+i+'].id')
    pins.add(p.id)
  }
  assert.ok(Array.isArray(part.internalGroups),file+' internalGroups')
  for(const [i,group] of part.internalGroups.entries()){
    assert.ok(Array.isArray(group)&&group.length>=2&&new Set(group).size===group.length&&group.every(p=>pins.has(p)),
      file+' internalGroups['+i+']')
  }
  const path=id+'/anchors.json'
  if(id==='omron-b3f-1000'&&part.version===1){
    // Approved v1 layout, top view. Keep this independent of the render data.
    assert.equal(anchors?.view,'top',path+' view')
    assert.deepEqual(part.internalGroups,[['1','2'],['3','4']],file+' internalGroups')
    assert.deepEqual(anchors.pins,{'1':[3.25,0,2.25],'2':[-3.25,0,2.25],'3':[3.25,0,-2.25],'4':[-3.25,0,-2.25]},path+' pins')
  }
  if(anchors===undefined)return
  assert.equal(anchors?.unit,'mm',path+' unit')
  assert.deepEqual(new Set(Object.keys(anchors.pins??{})),pins,path+' pins')
  for(const [pin,point] of Object.entries(anchors.pins)){
    assert.ok(Array.isArray(point)&&point.length===3&&point.every(Number.isFinite),path+' pins.'+pin)
  }
}

export function localAsset(folder,name){
  assert.ok(typeof name==='string'&&name&&!isAbsolute(name)&&!name.includes(':')&&!name.split(/[\\/]/).includes('..'),'Tài nguyên ngoài gói '+name)
  const path=realpathSync(join(folder,name))
  const rel=relative(realpathSync(folder),path)
  assert.ok(!isAbsolute(rel)&&!rel.startsWith('..'+sep)&&rel!=='..'&&statSync(path).isFile(),'Tài nguyên ngoài gói '+name)
  return path
}

export function validateMechanical(part,anchors,profile){
  const file=part.type+'/mechanical.json'
  assert.equal(profile.type,part.type,file+' type')
  assert.equal(profile.version,part.version,file+' version')
  assert.equal(profile.unit,'mm',file+' unit')
  assert.equal(profile.datasheet+'#page='+profile.page,anchors?.source,file+' source')
  assert.ok(new Set(profile.photos).size>=2&&profile.photos.every(url=>new URL(url).protocol==='https:'),file+' photos')
  for(const key of ['body','coverHeight','height','plungerDiameter','leadLength','leadWidth','leadThickness','leadSpan'])
    assert.ok(Number.isFinite(profile[key])&&profile[key]>0,file+' '+key)
  assert.ok(profile.coverHeight<profile.height&&profile.plungerDiameter<profile.body,file+' body')
  assert.equal(profile.pitch.length,2,file+' pitch')
  for(const [id,[x,y,z]] of Object.entries(anchors.pins)){
    assert.deepEqual([2*Math.abs(x),2*Math.abs(z)],profile.pitch,file+' pitch '+id)
    assert.equal(y,0,file+' plane '+id)
  }
}

// Named variants: a source, limits, two references, and terminals inside the body.
export function validateVariant(part,anchors,profile){
  const file=part.type+'/mechanical.json'
  assert.equal(profile.type,part.type,file+' type')
  assert.equal(profile.version,part.version,file+' version')
  assert.equal(profile.unit,'mm',file+' unit')
  assert.ok(profile.product&&profile.license&&profile.limits?.length,file+' profile')
  assert.equal(new URL(profile.datasheet).protocol,'https:',file+' datasheet')
  assert.ok(new Set(profile.photos).size>=2&&profile.photos.every(url=>new URL(url).protocol==='https:'),file+' photos')
  assert.ok(profile.body?.length===3&&profile.body.every(v=>Number.isFinite(v)&&v>0),file+' body')
  const [w,d,h]=profile.body
  for(const [id,[x,y,z]] of Object.entries(anchors?.pins??{}))
    assert.ok(Math.abs(x)<=w/2&&Math.abs(z)<=d/2&&y>=0&&y<=h,part.type+'/anchors.json pins.'+id)
}

export function validateCatalog(root=fileURLToPath(new URL('../../packages/catalog/',import.meta.url))){
  const checked=[]
  for(const dir of readdirSync(root,{withFileTypes:true})){
    if(!dir.isDirectory())continue
    const folder=join(root,dir.name)
    const read=name=>JSON.parse(readFileSync(localAsset(folder,name),'utf8'))
    const part=read('part.json')
    const anchors=existsSync(join(folder,'anchors.json'))?read('anchors.json'):undefined
    validatePart(dir.name,part,anchors)
    if(dir.name==='omron-b3f-1000')validateMechanical(part,anchors,read('mechanical.json'))
    else if(existsSync(join(folder,'mechanical.json')))validateVariant(part,anchors,read('mechanical.json'))
    checked.push({type:dir.name,version:part.version,pins:part.pins.length,anchors:!!anchors})
  }
  assert.ok(checked.length,'Kho trống')
  return checked
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(validateCatalog(),null,2))
