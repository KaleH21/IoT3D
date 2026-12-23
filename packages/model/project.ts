export type PartSpec = {
  type: string
  version: number
  pins: { id: string, label?: string, gpio?: number | null, role?: string }[]
  internalGroups: string[][]
}
export type Project = {
  schemaVersion: 1
  title: string
  program: { language: string, entry: string }
  parts: {
    id: string, type: string, version: number, positionMm?: [number, number, number],
    power?: string, ohms?: number, setting?: number
  }[]
  insertions: [string, string][]
  wires: { from: string, to: string, color: string }[]
}
