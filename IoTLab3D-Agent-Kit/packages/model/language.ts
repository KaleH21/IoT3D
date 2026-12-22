import type { Lab } from './lab.ts'
export type Language='micropython'|'c'
export function switchLanguage(project: Lab, language:Language, initial:string) {
  const p=project.program
  if(p.language===language)return
  const source=p.alternateSource??initial
  p.alternateSource=p.source
  p.source=source
  p.language=language
  p.entry=language==='c'?'main.c':'main.py'
}
