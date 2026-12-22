const shades=[
  ['Đen','#16191d'],['Nâu','#703318'],['Đỏ','#db211e'],['Cam','#ff7a00'],
  ['Vàng','#ffd52b'],['Lục','#16854c'],['Lam','#235fd1'],['Tím','#843fa7'],
  ['Xám','#87898c'],['Trắng','#f8fafc'],['Vàng kim','#c89a39']
]
export function bands(ohms:number) {
  if(!Number.isInteger(ohms)||ohms<1||ohms>1e7)return []
  const value=String(ohms)
  const digits=value.replace(/0+$/,'')
  if(digits.length>3)return []
  const count=Math.max(2,digits.length)
  const multiplier=value.length-count
  const indices=[...digits.padEnd(count,'0')].map(Number)
  indices.push(multiplier===-1?10:multiplier,10)
  return indices.map(i=>({name:shades[i][0],color:shades[i][1]}))
}
