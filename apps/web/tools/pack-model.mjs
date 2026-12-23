// Offline writer for the catalog's indexed, colored, rigid meshes.
// EXT_meshopt_compression uses a placeholder buffer for the decoded views.
import {MeshoptEncoder} from 'meshoptimizer'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {BufferAttribute,Color} from 'three'

await MeshoptEncoder.ready
const ext='EXT_meshopt_compression'
const padding=n=>(4-n%4)%4
export function batch(){
  const groups=new Map()
  function add(geometry,paint,group='plastic'){
    const color=new Color(paint)
    const g=geometry.index?geometry.toNonIndexed():geometry
    if(group!=='ink')g.deleteAttribute('uv')
    const colors=[]
    for(let i=0;i<g.attributes.position.count;i++){
      // Bake shallow contact shading on undersides and inset walls.
      const light=.84+.16*g.attributes.normal.getY(i)
      colors.push(...color.toArray().map(v=>Math.round(v*light*255)),255)
    }
    g.setAttribute('color',new BufferAttribute(new Uint8Array(colors),4,true))
    if(!groups.has(group))groups.set(group,[])
    groups.get(group).push(g)
  }

  function finish(pivot,atlas){
    const doc={asset:{version:'2.0',generator:'IoTLab component baker'},scene:0,scenes:[{nodes:[]}],
      nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[],extensionsUsed:[ext],extensionsRequired:[ext]}
    let length=0,decoded=0
    const chunks=[]
    function push(bytes){
      const offset=length
      chunks.push(bytes,Buffer.alloc(padding(bytes.length)))
      length+=bytes.length+padding(bytes.length)
      return offset
    }
    function attribute(array,dimension,type,mode='ATTRIBUTES',extra={}){
      const count=array.length/dimension,stride=array.BYTES_PER_ELEMENT*dimension
      const source=new Uint8Array(array.buffer,array.byteOffset,array.byteLength)
      const compressed=MeshoptEncoder.encodeGltfBuffer(source,count,stride,mode)
      const view=doc.bufferViews.push({buffer:1,byteOffset:decoded,byteLength:source.byteLength,
        ...(mode==='ATTRIBUTES'?{byteStride:stride,target:34962}:{target:34963}),
        extensions:{[ext]:{buffer:0,byteOffset:push(compressed),byteLength:compressed.length,
          byteStride:stride,count,mode}}})-1
      decoded+=source.length+padding(source.length)
      return doc.accessors.push({bufferView:view,componentType:type,count,type:['','SCALAR','VEC2','VEC3','VEC4'][dimension],...extra})-1
    }
    for(const [name,primitives] of groups){
      const geometry=mergeVertices(mergeGeometries(primitives))
      const {position,normal,color,uv}=geometry.attributes
      // Round before encoding to remove float jitter in generated curves.
      for(const a of [position,normal])for(let i=0;i<a.array.length;i++)a.array[i]=Math.round(a.array[i]*10000)/10000
      geometry.computeBoundingBox()
      const attr={POSITION:attribute(position.array,3,5126,'ATTRIBUTES',{
        min:geometry.boundingBox.min.toArray(),max:geometry.boundingBox.max.toArray()}),
        NORMAL:attribute(normal.array,3,5126),COLOR_0:attribute(color.array,4,5121,'ATTRIBUTES',{normalized:true})}
      const indices=attribute(new Uint16Array(geometry.index.array),1,5123,'TRIANGLES')
      const pbr={metallicFactor:name==='metal'||name==='headers'?.62:0,roughnessFactor:name==='metal'?.28:name==='lens'?.14:.46}
      const material={name,pbrMetallicRoughness:pbr}
      if(name==='lens'){
        material.alphaMode='BLEND'
        pbr.baseColorFactor=[1,1,1,.58]
      }
      if(name==='ink'){
        material.alphaMode='MASK'
        attr.TEXCOORD_0=attribute(uv.array,2,5126)
        doc.images=atlas.map(png=>({mimeType:'image/png',bufferView:doc.bufferViews.push({
          buffer:0,byteOffset:push(png),byteLength:png.length})-1}))
        doc.textures=atlas.map((_,source)=>({source}))
        pbr.baseColorTexture={index:0}
        if(atlas.length>1)material.normalTexture={index:1,scale:.48}
      }
      const index=doc.materials.push(material)-1
      const mesh=doc.meshes.push({primitives:[{attributes:attr,indices,material:index}]})-1
      const translation=name==='horn'?pivot.map(v=>v*.001):[0,0,0]
      doc.scenes[0].nodes.push(doc.nodes.push({name,mesh,translation,scale:[.001,.001,.001]})-1)
    }
    doc.buffers=[{byteLength:length},{byteLength:decoded,extensions:{[ext]:{fallback:true}}}]
    const json=Buffer.from(JSON.stringify(doc))
    const header=Buffer.alloc(20),bin=Buffer.alloc(8)
    const size=json.length+padding(json.length)
    header.write('glTF')
    header.writeUInt32LE(2,4)
    header.writeUInt32LE(28+size+length,8)
    header.writeUInt32LE(size,12)
    header.write('JSON',16)
    bin.writeUInt32LE(length)
    bin.write('BIN',4)
    return Buffer.concat([header,json,Buffer.alloc(size-json.length,32),bin,...chunks])
  }
  return {add,finish}
}
