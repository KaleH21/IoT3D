export type Protocol='UART'|'SPI'|'I²C'
export function busTrace(mode:Protocol,value:number,address=0x3c):{status:string,lines:Record<string,number[]>}{
  if(!Number.isInteger(value)||value<0||value>255||!Number.isInteger(address)||address<0||address>127)
    throw Error('Cần dữ liệu 8 bit và địa chỉ 7 bit.')
  const bits=(n:number)=>Array.from({length:8},(_,i)=>(n>>(7-i))&1)
  const data=bits(value)
  if(mode==='UART')return {status:'8N1 · LSB trước',lines:{TX:[1,0,...data.reverse(),1]}}
  if(mode==='SPI')return {status:'Mode 0 · MSB trước',lines:{
    CS:[1,0,...data.flatMap(()=>[0,0]),0,1],
    SCK:[0,0,...data.flatMap(()=>[1,0]),0,0],
    MOSI:[0,data[0],...data.flatMap((bit,i)=>[bit,data[i+1]??bit]),0,0]
  }}
  const ack=address===0x3c
  const stream=[...bits(address<<1),...(ack?[0,...data,0]:[1])]
  return {status:ack?'ACK · OLED 0x3C':'NACK · Không có thiết bị ở địa chỉ này',lines:{
    SCL:[1,1,...stream.flatMap(()=>[0,1]),0,1,1],
    SDA:[1,0,...stream.flatMap(b=>[b,b]),0,0,1]
  }}
}
