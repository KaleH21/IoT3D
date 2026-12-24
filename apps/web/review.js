import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {MeshoptDecoder} from 'meshoptimizer/meshopt_decoder_reference.js'
import catalog from './innerscene.json'

const el = id => document.getElementById(id)
const names = {
  boards:'Bo mạch và vi điều khiển', sensors:'Cảm biến', displays:'Màn hình',
  connectors:'Đầu nối và bộ chuyển đổi', inputs:'Nút và công tắc', power:'Nguồn',
  actuators:'Cơ cấu chấp hành', prototyping:'Bảng thử', semiconductors:'Bán dẫn',
  resistors:'Điện trở và biến trở', capacitors:'Tụ điện', pcb:'PCB',
  'ic-packages':'Vi mạch và vỏ IC', crystals:'Thạch anh', radio:'Ăng-ten',
  passive:'Linh kiện thụ động', tools:'Dụng cụ lập trình', other:'Khác'
}
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(36,1,0.01,100)
const stage = el('stage')
const canvas = stage.querySelector('canvas')
const loader = new GLTFLoader()
loader.setMeshoptDecoder(MeshoptDecoder)
loader.register(parser=>{
  parser.textureLoader=new T.TextureLoader()
  return {name:'EmbeddedPNG'}
})
const light = new T.DirectionalLight(0xffffff,2)
light.position.set(4,8,5)
scene.add(light,new T.HemisphereLight(0xffffff,0xddeeff,2))
let renderer, controls, current, model
const draw = () => renderer.render(scene,camera)
function pose(i=0){
  if(!controls) return
  controls.target.set(0,0,0)
  camera.position.set(...[[1,1.6,1.2],[0,1,.001],[0,-1,.001],[1,0,0]][i])
    .normalize().multiplyScalar(3.6/Math.min(1,camera.aspect))
  controls.update()
  draw()
}
document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>pose(i))
function release(obj){
  if(!obj)return
  scene.remove(obj)
  obj.traverse(node=>{
    node.geometry?.dispose()
    for(const m of [].concat(node.material||[])){
      for(const value of Object.values(m)) if(value?.isTexture)value.dispose()
      m.dispose()
    }
  })
}
let revision=0
async function select(item){
  const version=++revision
  current=item
  release(model)
  model=null
  if(renderer)draw()
  for(const b of el('list').children)b.setAttribute('aria-pressed',b.id===item?.id)
  el('title').textContent=item?.title||'Không tìm thấy mô hình'
  el('info').textContent=''
  el('missing').hidden=true
  el('origin').textContent=item?.external?'INNERSCENE · CC0':'IOTLAB · GLB CỤC BỘ'
  for(const id of ['save','source']){
    el(id).removeAttribute('href')
    el(id).hidden=true
  }
  if(!item)return
  if(item.external){
    el('source').hidden=false
    el('source').href='https://www.innerscene.com/tools/library/3d-parts/'+item.id
  }
  if(!item.path&&!item.data){
    el('missing').hidden=false
    el('info').textContent=names[item.category]+' · Chưa có GLB cục bộ'
    return
  }
  if(item.path){
    el('save').hidden=false
    el('save').href=item.path
    el('save').download=item.id+'.glb'
  }
  if(!renderer){
    el('info').textContent='Cần WebGL 2 để xem. Bạn vẫn có thể tải file.'
    return
  }
  el('info').textContent='Đang tải…'
  try{
    const obj=(item.data?await loader.parseAsync(item.data,''):await loader.loadAsync(item.path)).scene
    if(version!==revision)return release(obj)
    const bounds=new T.Box3().setFromObject(obj)
    const radius=bounds.getSize(new T.Vector3()).length()/2
    obj.position.sub(bounds.getCenter(new T.Vector3()))
    model=new T.Group()
    model.add(obj)
    model.scale.setScalar(1/radius)
    scene.add(model)
    pose()
    el('info').textContent=names[item.category]+' · GLB 2.0'+(item.size?' · '+Math.round(item.size/1024)+' KiB':'')
  }catch{
    if(version===revision)el('info').textContent='Không thể mở GLB. Kiểm tra file hoặc xem nguồn.'
  }
}
function start(){
  const paths=import.meta.glob('./src/models/*-0.glb',{query:'?url',import:'default',eager:true})
  const parts=import.meta.glob('../../packages/catalog/*/part.json',{query:'?raw',import:'default',eager:true})
  const groups={
    boards:/esp32/,sensors:/dht|sr04|ldr|ky-018|ntcle|dfrobot/,
    displays:/ssd1306/,actuators:/fan|sg90|relay|buzzer/,prototyping:/breadboard|bb830/,
    power:/duracell|panasonic|ld1117|lm2596|adafruit-(1833|258|4654)|0217001/,inputs:/omron|switch|mdsm/,
    connectors:/sparkfun|adafruit-1085/,passive:/rlb0914/,
    resistors:/resistor|potentiometer|3362p/,capacitors:/nichicon|k104/,
    'ic-packages':/^ti-|microchip/,semiconductors:/led-|onsemi|infineon|sharp|vishay/
  }
  const local=Object.entries(paths).map(([file,path])=>{
    const id=file.split('/').pop().slice(0,-6)
    const part=parts['../../packages/catalog/'+id+'/part.json']||parts['../../packages/catalog/lab-'+id+'/part.json']
    const title=part&&JSON.parse(part).title
    return {id,title:title?title+' · '+id.toUpperCase():id.toUpperCase(),path,category:Object.keys(groups).find(k=>groups[k].test(id))||'other'}
  })
  const imported=import.meta.glob('./src/innerscene/*/*.glb',{query:'?url',import:'default',eager:true})
  const external=catalog.map(m=>({...m,external:true,path:imported['./src/innerscene/'+m.category+'/'+m.id+'.glb']}))
  let models
  el('library').onchange=()=>{
    models=el('library').value==='local'?local:external
    models.sort((a,b)=>Number(b.category==='boards')-Number(a.category==='boards'))
    el('query').value=''
    el('group').replaceChildren(new Option('Tất cả nhóm',''))
    for(const [key,name] of Object.entries(names)){
      const count=models.filter(m=>m.category===key).length
      if(count)el('group').add(new Option(name+' ('+count+')',key))
    }
    filter()
  }
  el('file').onchange=async event=>{
    const file=event.target.files[0],item=current
    event.target.value=''
    if(!file)return
    const data=file.size===item.size?await file.arrayBuffer():null
    const hash=data&&Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),n=>n.toString(16).padStart(2,'0')).join('')
    if(item!==current)return
    if(hash!==item.fileHash){
      el('info').textContent='File không khớp bản gốc của mẫu đã chọn.'
      return
    }
    item.data=data
    select(item)
  }
  function filter(){
    const query=el('query').value.trim().toLowerCase()
    const matches=models.filter(m=>(!el('group').value||m.category===el('group').value)&&
      (m.title+' '+names[m.category]).toLowerCase().includes(query))
    el('count').textContent=matches.length+' / '+models.length+(models===external?' mục nguồn':' mô hình')
    el('list').replaceChildren(...matches.map(m=>{
      const button=document.createElement('button')
      button.id=m.id
      button.textContent=m.title
      const category=document.createElement('small')
      category.textContent=names[m.category]
      button.append(category)
      button.onclick=()=>select(m)
      return button
    }))
    select(matches[0])
  }
  el('query').oninput=el('group').onchange=filter
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:true})
  if(gl){
    renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true})
    renderer.setPixelRatio(Math.min(devicePixelRatio,2))
    controls=new OrbitControls(camera,canvas)
    controls.minDistance=1.1
    controls.maxDistance=24
    controls.addEventListener('change',draw)
    new ResizeObserver(()=>{
      const w=stage.clientWidth,h=stage.clientHeight
      if(!w||!h)return
      renderer.setSize(w,h,false)
      camera.aspect=w/h
      camera.updateProjectionMatrix()
      pose()
    }).observe(stage)
    canvas.addEventListener('webglcontextlost',()=>el('info').textContent='Mất WebGL. Hãy tải lại trang.')
    canvas.addEventListener('webglcontextrestored',()=>select(current))
  }
  if(location.hash==='#innerscene')el('library').value='external'
  el('library').onchange()
}
start()
