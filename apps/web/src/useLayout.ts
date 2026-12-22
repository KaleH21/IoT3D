import {useState,useEffect} from 'react'

const key='iotlab.layout.v1'
const defaults={left:true,right:true,bottom:true,height:0}
function initial() {
  try {
    const value=JSON.parse(localStorage.getItem(key)||'null')
    if(value&&['left','right','bottom'].every(k=>typeof value[k]==='boolean')&&Number.isFinite(value.height))
      return value as typeof defaults
  } catch { /* Storage may be unavailable in private windows. */ }
  return defaults
}

export function useLayout(){
  const [layout,set]=useState(initial)
  useEffect(()=>{
    try {localStorage.setItem(key,JSON.stringify(layout))} catch { /* Keep the session layout. */ }
  },[layout])
  const toggle=(side:'left'|'right'|'bottom')=>set(old=>({...old,[side]:!old[side]}))
  const resize=(height:number)=>set(old=>({...old,height:Math.max(145,Math.min(height,window.innerHeight*.62))}))
  return {layout,toggle,resize}
}
