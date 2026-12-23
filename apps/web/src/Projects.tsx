import {Courses,progress} from './Academy'
import type {LessonId} from '../../../packages/model/lab'
import {useEffect,useState} from 'react'
import {Box,CircuitBoard,FolderOpen,Plus,Upload} from 'lucide-react'
import {projectKinds,type Lab,type ProjectKind} from '../../../packages/model/lab'
import './projects.css'

type Row={id:string,design:Lab,updated?:number,thumbnail?:string}
type Props={
  startLesson:(id:LessonId,empty:boolean)=>Promise<void>
  list:()=>Promise<Row[]>
  create:(kind:ProjectKind,title:string)=>Promise<void>
  open:(id:string)=>void
  importFile:(file:File)=>Promise<void>
  samples:{id:string,title:string,kind:ProjectKind,description:string}[]
  copy:(id:string)=>Promise<void>
}

export function Projects({startLesson,list,create,open,importFile,samples,copy}:Props) {
  const [rows,setRows]=useState<Row[]>()
  const [creating,showForm]=useState(false)
  const [title,setTitle]=useState('')
  const [kind,setKind]=useState<ProjectKind>('circuit')
  const [pending,setPending]=useState(false)
  const [error,setError]=useState('')
  useEffect(()=>{
    let active=true
    list().then(value=>{if(active)setRows(value)},()=>{
      if(active){setRows([]);setError('Không đọc được danh sách dự án trên trình duyệt.')}
    })
    return ()=>{active=false}
  },[list])
  async function act(action:()=>Promise<void>) {
    setPending(true);setError('')
    try {await action()}
    catch(e){setError(String(e))}
    finally {setPending(false)}
  }
  return <div className="projectsPage">
    <header><div className="brand"><i><CircuitBoard/></i>IoTLab 3D</div></header>
    <main className="projectsHome">
      <div className="projectsHeading">
        <div><h1>Dự án</h1><p>Tạo bàn thực hành trống hoặc mở một dự án đã lưu trên trình duyệt.</p></div>
        <button className="run" onClick={()=>showForm(true)} disabled={pending}><Plus/>Tạo dự án</button>
      </div>
      {creating&&<form className="projectForm" onSubmit={e=>{
        e.preventDefault()
        void act(()=>create(kind,title.trim()||projectKinds[kind]+' mới'))
      }}>
        <label>Tên dự án<input autoFocus maxLength={80} value={title} onChange={e=>setTitle(e.target.value)}/></label>
        <label>Loại dự án<select value={kind} onChange={e=>setKind(e.target.value as ProjectKind)}>
          {Object.entries(projectKinds).map(([key,name])=><option key={key} value={key}>{name}</option>)}
        </select></label>
        <button type="submit" className="run" disabled={pending}>Mở bàn trống</button>
        <button type="button" onClick={()=>showForm(false)} disabled={pending}>Hủy</button>
      </form>}
      {error&&<p className="projectError" role="alert">{error}</p>}
      <section aria-labelledby="saved-projects">
        <div className="projectsSection"><h2 id="saved-projects">Đã lưu</h2>
          <label className="importProject"><Upload/>Nhập dự án
            <input type="file" aria-label="Nhập dự án" accept=".json,application/json" disabled={pending} onChange={e=>{
              const file=e.target.files?.[0]
              e.target.value=''
              if(file)void act(()=>importFile(file))
            }}/>
          </label>
        </div>
        {!rows?<p>Đang đọc dự án…</p>:rows.length===0?<p className="noProjects">Chưa có dự án đã lưu.</p>:
          <div className="projectGrid">{rows.map(row=><button className="projectCard" key={row.id} onClick={()=>open(row.id)}>
            {row.thumbnail?.startsWith('data:image/webp;base64,')?<img width="160" height="90" alt="" src={row.thumbnail}/>:<FolderOpen/>}<strong>{row.design.title||'Chưa đặt tên'}</strong>{row.design.lesson&&progress(row.id,row.design.lesson).completed&&<small>Đã đạt bài học</small>}<span>{projectKinds[row.design.kind??'circuit']}</span>
          </button>)}</div>}
      </section>
      <Courses disabled={pending} open={(id,empty)=>void act(()=>startLesson(id,empty))}/>
      <section aria-labelledby="sample-projects">
        <h2 id="sample-projects">Dự án mẫu</h2>
        <div className="projectGrid">{samples.map(sample=><button className="projectCard" key={sample.id} disabled={pending} onClick={()=>void act(()=>copy(sample.id))}>
          <Box/><strong>{sample.title}</strong><span>{sample.description}</span>
        </button>)}</div>
      </section>
    </main>
  </div>
}
