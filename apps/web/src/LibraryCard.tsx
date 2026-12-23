import {Plus} from 'lucide-react'
import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {PartIcon} from './PartIcon'

type Props={type:string,title:string,existingBoard:boolean,info:()=>void,add:()=>void,
  drag:()=>void,drop:(x:number,y:number)=>void,preview:(point?:{x:number,y:number})=>void,level:string}

export function LibraryCard({type,title,existingBoard,info,add,drag,drop,preview,level}:Props) {
  const point=useRef<{x:number,y:number,id:number,moved:boolean}|null>(null)
  const [ghost,show]=useState<{x:number,y:number}>()
  const ignoreClick=useRef(false)
  const onPreview=useRef(preview)
  onPreview.current=preview
  useEffect(()=>{
    function cancel(){point.current=null;show(undefined);onPreview.current()}
    function escape(e:KeyboardEvent){if(e.key==='Escape')cancel()}
    window.addEventListener('blur',cancel)
    window.addEventListener('keydown',escape)
    return ()=>{window.removeEventListener('blur',cancel);window.removeEventListener('keydown',escape)}
  },[])
  return <div className="partCard">
    <button title={'Lý thuyết '+title} onPointerDown={e=>{
      if(e.button!==0||!e.isPrimary)return
      ignoreClick.current=false
      point.current={x:e.clientX,y:e.clientY,id:e.pointerId,moved:false}
      e.currentTarget.setPointerCapture(e.pointerId)
    }} onPointerMove={e=>{
      const pt=point.current
      if(!pt||e.pointerId!==pt.id)return
      if(!pt.moved&&Math.hypot(e.clientX-pt.x,e.clientY-pt.y)>5){
        pt.moved=true
        ignoreClick.current=true
        drag()
      }
      if(pt.moved){
        const at={x:e.clientX,y:e.clientY}
        show(at)
        preview(at)
      }
    }} onPointerUp={e=>{
      const pt=point.current
      if(!pt||pt.id!==e.pointerId)return
      point.current=null
      show(undefined)
      preview()
      if(pt.moved)drop(e.clientX,e.clientY)
    }} onLostPointerCapture={()=>{point.current=null;show(undefined);preview()}}
    onClick={e=>{if(!ignoreClick.current||!e.detail)info();ignoreClick.current=false}}>
      <PartIcon type={type}/><span>{title}<small className="supportLevel">{level}</small></span>
    </button>
    {!existingBoard&&<button className="add" title={'Thêm '+title} onClick={add}><Plus/></button>}
    {ghost&&createPortal(<div className="dragGhost" style={{left:ghost.x,top:ghost.y}}><PartIcon type={type}/></div>,document.body)}
  </div>
}
