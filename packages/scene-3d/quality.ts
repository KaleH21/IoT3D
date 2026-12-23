export const profiles={
  auto:{label:'Tự động',dpr:1.5,pixels:1024},
  eco:{label:'Tiết kiệm',dpr:1,pixels:256},
  balanced:{label:'Cân bằng',dpr:1.25,pixels:512},
  high:{label:'Cao',dpr:1.5,pixels:1024},
  ultra:{label:'Siêu cao',dpr:2,pixels:2048}
}
export type Quality=keyof typeof profiles
export type DetailLevel=0|1|2
// Orthographic camera zoom is measured in CSS pixels per scene millimetre.
// Hysteresis prevents repeated swaps at the boundary while orbiting/zooming.
export function levelFor(zoom:number,quality:Quality,current:DetailLevel):DetailLevel{
  const bias={auto:1,eco:.43,balanced:.8,high:1.35,ultra:2}[quality]
  const px=zoom*bias
  if(px<(current===2?4.3:3.6))return 2
  if(px>(current===0?8:9.5)&&quality!=='eco')return 0
  return 1
}
