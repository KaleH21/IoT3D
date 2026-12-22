import { useEffect, useRef } from 'react'
import { basicSetup } from 'codemirror'
import { EditorView } from '@codemirror/view'
import { python } from '@codemirror/lang-python'
import { cpp } from '@codemirror/lang-cpp'

export function Editor({source,change,isC}:{source:string,change:(source:string)=>void,isC:boolean}) {
  const host=useRef<HTMLDivElement>(null)
  const editor=useRef<EditorView|null>(null)
  const callback=useRef(change)
  callback.current=change
  const initial=useRef(source)
  const loading=useRef(false)
  useEffect(()=>{
    const view=new EditorView({
      doc:initial.current,parent:host.current!,
      extensions:[basicSetup,isC?cpp():python(),EditorView.contentAttributes.of({'aria-label':isC?'main.c':'main.py'}),
        EditorView.updateListener.of(update=>{
          if(update.docChanged&&!loading.current) callback.current(update.state.doc.toString())
        })]
    })
    editor.current=view
    return ()=>view.destroy()
  },[isC])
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
