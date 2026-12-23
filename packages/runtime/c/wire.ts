// One controller per Worker run, using the same byte protocol as machine.I2C.
export function wireHost(io:(action:string,pins:number,value:number)=>number){
  let pins:number|undefined, target:number|undefined
  const tx:number[]=[],rx:number[]=[]
  function address(n:number){
    if(!Number.isInteger(n)||n<8||n>0x77)throw Error('I²C cần địa chỉ 0x08–0x77.')
    return n
  }
  function transfer(addr:number,read:boolean,body:()=>void){
    if(pins===undefined)throw Error('Cần gọi lab_i2c_begin hoặc Wire.begin trước.')
    try{
      if(!io('i2c',pins,addr*2+Number(read)))return 2
      body()
      return 0
    }finally{io('i2c',pins,3<<8)}
  }
  return {
    lab_i2c_begin(sda:number,scl:number){
      if(![sda,scl].every(n=>Number.isInteger(n)&&n>=0&&n<=39)||sda===scl)
        throw Error('Cần hai GPIO khác nhau cho SDA và SCL.')
      pins=(sda<<8)|scl
      target=undefined
      tx.length=rx.length=0
      return 1
    },
    lab_i2c_begin_tx(addr:number){target=address(addr);tx.length=0},
    lab_i2c_write(value:number){
      if(target===undefined)throw Error('Cần mở giao dịch ghi I²C.')
      if(value<0||value>255||tx.length>=32)throw Error('I²C nhận tối đa 32 byte, mỗi byte từ 0 đến 255.')
      tx.push(value)
      return 1
    },
    lab_i2c_end_tx(){
      if(target===undefined)throw Error('Chưa mở giao dịch ghi I²C.')
      const addr=target
      target=undefined
      return transfer(addr,false,()=>{for(const byte of tx)io('i2c',pins!,256+byte)})
    },
    lab_i2c_request(addr:number,count:number){
      if(target!==undefined||count<1||count>32)throw Error('Kết thúc ghi rồi yêu cầu 1–32 byte I²C.')
      rx.length=0
      transfer(address(addr),true,()=>{
        for(let i=0;i<count;i++)rx.push(io('i2c',pins!,2<<8))
      })
      return rx.length
    },
    lab_i2c_available:()=>rx.length,
    lab_i2c_read:()=>rx.shift()??-1
  }
}
