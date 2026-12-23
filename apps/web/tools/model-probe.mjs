import * as T from 'three'
import {acquire} from '../src/modelLibrary.ts'

// Use the application loader and decoder. Never substitute fallback meshes.
export async function probe(keys){
  const canvas=document.createElement('canvas')
  const gl=canvas.getContext('webgl2',{alpha:true})
  if(!gl)throw Error('Không tạo được WebGL 2 để kiểm tra GLB.')
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true})
  const size=128,pixels=new Uint8Array(size*size*4)
  renderer.setSize(size,size)
  const camera=new T.OrthographicCamera(-1,1,1,-1,.01,100)
  const scene=new T.Scene()
  scene.add(new T.HemisphereLight(0xffffff,0xbbccdd,2))
  const poses=[[1,2,1],[0,1,.001],[0,-1,.001]]
  const leases=[]
  const grid=new T.Group()
  const side=Math.ceil(Math.sqrt(keys.length/3))
  let count=0,views=0
  function draw(name,x,y,z){
    camera.position.set(x,y,z).normalize().multiplyScalar(5)
    camera.lookAt(0,0,0)
    renderer.render(scene,camera)
    gl.readPixels(0,0,size,size,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR||!renderer.info.render.triangles||
      !pixels.some((v,i)=>i%4===3&&v>0))throw Error(name+' không hiển thị tại góc '+[x,y,z])
  }
  try{
    // Three.js keeps its own DFG lookup texture after the first PBR draw.
    const warmup=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial())
    scene.add(warmup)
    draw('Cảnh chuẩn',1,1,1)
    scene.remove(warmup)
    warmup.geometry.dispose()
    warmup.material.dispose()
    const baseline={...renderer.info.memory}
    for(const key of keys){
      const lease=acquire(key)
      leases.push(lease)
      try{
        const model=(await lease.asset).clone()
        const bounds=new T.Box3().setFromObject(model,true)
        const radius=bounds.getSize(new T.Vector3()).length()/2
        if(!Number.isFinite(radius)||radius<=0)throw Error('Kích thước không hợp lệ')
        model.position.sub(bounds.getCenter(new T.Vector3()))
        const holder=new T.Group()
        holder.add(model)
        holder.scale.setScalar(.95/radius)
        scene.add(holder)
        for(const pose of poses){draw(key,...pose);views++}
        scene.remove(holder)
        if(key.endsWith('-0')){
          holder.position.set(2*(count%side)+1-side,0,2*Math.floor(count/side)+1-side)
          grid.add(holder)
          count++
        }
      }catch(e){throw Error(key+'.glb: '+e.message)}
    }
    grid.scale.setScalar(1/side)
    scene.add(grid)
    draw('Cảnh tổng hợp',0,1,.001)
    const calls=renderer.info.render.calls
    scene.remove(grid)
    grid.clear()
    const memory={...renderer.info.memory}
    for(const lease of leases.splice(0))lease.release()
    // modelLibrary keeps unused resources for 500 ms before disposal.
    await new Promise(resolve=>setTimeout(resolve,750))
    renderer.render(scene,camera)
    const remaining={...renderer.info.memory}
    if(remaining.geometries!==baseline.geometries||remaining.textures!==baseline.textures)
      throw Error('Còn tài nguyên Three.js sau khi nhả GLB: '+JSON.stringify(remaining))
    const info=gl.getExtension('WEBGL_debug_renderer_info')
    return {webgl:gl.getParameter(gl.VERSION),gpu:info&&gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
      models:count,glb:keys.length,views,calls,baseline,memory,remaining}
  }finally{
    for(const lease of leases)lease.release()
    renderer.dispose()
  }
}
