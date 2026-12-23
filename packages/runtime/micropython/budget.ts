export const wasmPath='assets/micropython-1.27.0-lab.wasm'
export const pythonPages=48

// PyScript 1.27.0 grows beyond the initial GC heap. Set the module's own
// memory limits before instantiation. Keep the dependency on disk unchanged.
export function boundedPython(original:Uint8Array){
  const bytes=new Uint8Array(original)
  let cursor=8
  function u32(){
    let value=0
    for(let shift=0;shift<=28&&cursor<bytes.length;shift+=7){
      const byte=bytes[cursor++]
      value+=(byte&127)*2**shift
      if(byte<128)return value
    }
    throw Error('Invalid WASM length')
  }
  while(cursor<bytes.length){
    const section=bytes[cursor++]
    const length=u32()
    const end=cursor+length
    if(section===5){
      // One locally defined memory with a min and max. Fail on ABI changes.
      const expected=[1,1,0x83,2,0x80,0x80,2]
      if(length!==expected.length||expected.some((b,i)=>bytes[cursor+i]!==b))break
      // Width-preserving unsigned LEB128 for the 2- and 3-byte page counts.
      bytes.set([pythonPages|128,0,pythonPages|128,128,0],cursor+2)
      if(!WebAssembly.validate(bytes))throw Error('Invalid bounded MicroPython module')
      return bytes
    }
    cursor=end
  }
  throw Error('Unexpected MicroPython memory section. Review the pinned WASM port.')
}
