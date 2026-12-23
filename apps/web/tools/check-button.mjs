import {MeshoptDecoder} from 'meshoptimizer'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import dimensions from '../../../packages/catalog/omron-b3f-1000/mechanical.json' with {type:'json'}
import anchors from '../../../packages/catalog/omron-b3f-1000/anchors.json' with {type:'json'}

// Inspect the encoded file, independently of the geometry builder and its bounds.
export async function measureButton(lod){
  await MeshoptDecoder.ready
  const bytes=readFileSync(new URL('../src/models/omron-b3f-1000-'+lod+'.glb',import.meta.url))
  const end=20+bytes.readUInt32LE(12)
  const doc=JSON.parse(bytes.toString('utf8',20,end))
  const node=doc.nodes.find(n=>n.name==='headers')
  assert.deepEqual(node.scale,[.001,.001,.001])
  assert.deepEqual(node.translation,[0,0,0])
  const index=doc.meshes[node.mesh].primitives[0].attributes.POSITION
  const view=doc.bufferViews[doc.accessors[index].bufferView]
  const {byteOffset,byteLength,byteStride,count,mode}=view.extensions.EXT_meshopt_compression
  assert.equal(byteStride,12)
  const start=end+8+byteOffset
  const xyz=new Float32Array(count*3)
  MeshoptDecoder.decodeGltfBuffer(new Uint8Array(xyz.buffer),count,byteStride,bytes.subarray(start,start+byteLength),mode)
  const points=Array.from({length:count},(_,i)=>Array.from(xyz.subarray(3*i,3*i+3)))
  const measured=[]
  for(const [id,[x,y,z]] of Object.entries(anchors.pins)){
    const lead=points.filter(([a,,b])=>a*x>0&&b*z>0)
    assert.equal(Math.min(...lead.map(v=>v[1])),-dimensions.leadLength)
    for(const level of [y,-dimensions.leadLength]){
      const slice=lead.filter(v=>v[1]===level)
      const bounds=axis=>{
        const values=slice.map(v=>v[axis])
        const lo=Math.min(...values),hi=Math.max(...values)
        return [(lo+hi)/2,hi-lo]
      }
      const [cx,thickness]=bounds(0),[cz,width]=bounds(2)
      const error=Math.hypot(cx-x,cz-z)
      assert.ok(error<.001&&Math.abs(thickness-dimensions.leadThickness)<.001&&
        Math.abs(width-dimensions.leadWidth)<.001,'LOD '+lod+' pin '+id+' Y='+level)
      measured.push({id,y:level,x:cx,z:cz,errorMm:error})
    }
  }
  return {lod,measured}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(await Promise.all([0,1,2].map(measureButton)),null,2))
