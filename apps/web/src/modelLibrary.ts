import {TextureLoader} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import type {Group,Mesh,MeshStandardMaterial} from 'three'
import {MeshoptDecoder} from 'meshoptimizer/meshopt_decoder_reference.js'

// Small, locally baked files. The JS decoder works with the isolated app's
// restrictive CSP without enabling WASM execution in the main page.
const loader=new GLTFLoader().register(parser=>{
  // Embedded PNGs use img-src blob: without enabling blob fetch or workers.
  parser.textureLoader=new TextureLoader()
  return {name:'IoTLabEmbeddedPNG'}
})
loader.meshoptDecoder=MeshoptDecoder as typeof loader.meshoptDecoder
const paths=import.meta.glob<string>('./models/*.glb',{query:'?url',import:'default',eager:true})
type Entry={users:number,asset:Promise<Group>,timer?:number}
const cache=new Map<string,Entry>()

function dispose(root:Group){
  root.traverse(obj=>{
    if(!('isMesh' in obj))return
    const {geometry,material}=obj as Mesh
    geometry.dispose()
    for(const mat of [material].flat() as MeshStandardMaterial[]){
      for(const texture of [mat.map,mat.normalMap]){
        if(typeof ImageBitmap!=='undefined'&&texture?.image instanceof ImageBitmap)texture.image.close()
        texture?.dispose()
      }
      mat.dispose()
    }
  })
}
export function acquire(key:string){
  let entry=cache.get(key)
  if(!entry){
    const path=paths['./models/'+key+'.glb']
    const asset=loader.loadAsync(path).then(file=>file.scene)
    entry={users:0,asset}
    cache.set(key,entry)
  }
  const item=entry
  clearTimeout(item.timer)
  item.users++
  return {asset:item.asset,release(){
    if(--item.users)return
    item.timer=window.setTimeout(()=>{
      cache.delete(key)
      item.asset.then(dispose,()=>{})
    },500)
  }}
}
