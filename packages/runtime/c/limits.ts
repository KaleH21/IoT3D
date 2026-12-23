// c2wasm 0.1.0 emits memory lazily from ModuleBuilder.byteList().
// Refuse to run if its builder contract changes.
export const maxPages=128
export function limitMemory(unit:object){
  if(!('setupMemory' in unit)||typeof unit.setupMemory!=='function')
    throw Error('Compiler không hỗ trợ giới hạn bộ nhớ WASM.')
  const setup=unit.setupMemory.bind(unit)
  unit.setupMemory=(min:number,max?:number)=>{
    if(min>maxPages)throw Error('Chương trình C vượt 8 MiB bộ nhớ WASM.')
    setup(min,Math.min(max??maxPages,maxPages))
  }
}

// Encode only ordinary string literals. Three-digit octal escapes cannot
// consume a following digit, unlike variable-length hexadecimal escapes.
const tokens=/\/\/[^\r\n]*|\/\*[\s\S]*?\*\/|'(?:\\[\s\S]|[^'\\])*'|(?:u8|[LuU])?"(?:\\[\s\S]|[^"\\])*"/g
const encoder=new TextEncoder()
export function utf8Strings(source:string){
  return source.replace(tokens,token=>token.startsWith('"')?
    token.replace(/[^\x00-\x7f]+/gu,chars=>Array.from(encoder.encode(chars),
      byte=>'\\'+byte.toString(8).padStart(3,'0')).join('')):token)
}
