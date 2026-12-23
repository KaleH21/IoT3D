import credits from './photos/credits.json'

const images=import.meta.glob<string>('./photos/*.{jpg,png}',{eager:true,query:'?url',import:'default'})
export function referencePhoto(type:string,ohms=330){
  if(!Object.hasOwn(credits,type)||(type==='resistor'&&ohms!==330))return
  const info=credits[type as keyof typeof credits]
  return {...info,src:images['./photos/'+info.file]}
}
