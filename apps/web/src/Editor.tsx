import { useEffect, useRef } from 'react'
import { basicSetup } from 'codemirror'
import { EditorView } from '@codemirror/view'
import { python } from '@codemirror/lang-python'
import { cpp } from '@codemirror/lang-cpp'

export function Editor({source,change,entry,jump}:{source:string,change:(source:string)=>void,entry:string,jump?:React.RefObject<((line:number)=>void)|null>}) {
  const host=useRef<HTMLDivElement>(null)
  const editor=useRef<EditorView|null>(null)
  const callback=useRef(change)
  callback.current=change
  const initial=useRef(source)
  const loading=useRef(false)
  useEffect(()=>{
    const view=new EditorView({
      doc:initial.current,parent:host.current!,
      extensions:[basicSetup,entry==='main.py'?python():cpp(),EditorView.contentAttributes.of({'aria-label':entry}),
        EditorView.updateListener.of(update=>{
          if(update.docChanged&&!loading.current) callback.current(update.state.doc.toString())
        })]
    })
    editor.current=view
    if(jump)jump.current=line=>{
      if(line<1||line>view.state.doc.lines)return
      const {from,to}=view.state.doc.line(line)
      view.dispatch({selection:{anchor:from,head:to},scrollIntoView:true})
      view.focus()
    }
    return ()=>{if(jump)jump.current=null;view.destroy()}
  },[entry,jump])
  useEffect(()=>{
    const view=editor.current!
    if(view.state.doc.toString()!==source){
      loading.current=true
      view.dispatch({changes:{from:0,to:view.state.doc.length,insert:source}})
      loading.current=false
    }
  },[source])
  return <div ref={host} className="editor"/>
}
