import type { Lab } from './lab.ts'

export const programEntries = {micropython:'main.py', arduino:'main.ino', c:'main.c'} as const
export type Language = keyof typeof programEntries

export function switchLanguage(project: Lab, language:Language, initial:string) {
  const program = project.program
  if (program.language === language) return

  const sources = {...program.savedSources}
  if (program.alternateSource !== undefined) {
    const alternate = program.language === 'micropython' ? 'c' : 'micropython'
    sources[alternate] = program.alternateSource
  }
  sources[program.language] = program.source
  program.source = sources[language] ?? initial
  delete sources[language]
  delete program.alternateSource
  program.savedSources = sources
  program.language = language
  program.entry = programEntries[language]
}
