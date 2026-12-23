import type { PartSpec, Project } from '../model/project.ts'

// Chỉ gộp tiếp điểm dẫn trực tiếp. LED và điện trở giữ hai đầu riêng biệt.
export function buildConnectivity(project: Pick<Project, 'parts' | 'insertions' | 'wires'>, specs: PartSpec[], contacts: [string,string][] = []) {
  const parent = new Map<string, string>()
  function root(id: string): string {
    if (!parent.has(id)) throw new Error('Không tìm thấy chân ' + id)
    while (parent.get(id) !== id) {
      const next = parent.get(parent.get(id)!)!
      parent.set(id, next)
      id = next
    }
    return id
  }
  const join = (a: string, b: string) => parent.set(root(a), root(b))
  const seen = new Set<string>()
  const rails: { id: string, label: string }[] = []
  for (const part of project.parts) {
    if (!part.id || part.id.includes('.') || seen.has(part.id)) throw new Error('ID sai hoặc trùng ' + part.id)
    seen.add(part.id)
    const def = specs.find(s => s.type === part.type && s.version === part.version)
    if (!def) throw new Error('Thiếu định nghĩa ' + part.type)
    const key = (pin: string) => part.id + '.' + pin
    for (const pin of def.pins) {
      if (parent.has(key(pin.id))) throw new Error('Trùng chân ' + key(pin.id))
      parent.set(key(pin.id), key(pin.id))
      if (pin.role === 'power' || pin.role === 'ground') rails.push({id:key(pin.id), label:pin.label!})
    }
    for (const group of def.internalGroups) {
      for (const pin of group) join(key(group[0]), key(pin))
    }
  }
  for(const [a,b] of contacts)join(a,b)
  const used = new Set<string>()
  function plug(a: string, b: string) {
    for (const id of [a,b]) {
      if (used.has(id)) throw new Error('Tiếp điểm đã được dùng ' + id)
      used.add(id)
    }
    join(a, b)
  }
  for (const [a,b] of project.insertions) plug(a,b)
  for (const {from,to} of project.wires) plug(from,to)
  const connected = (a: string, b: string) => root(a) === root(b)
  const conflicts = rails.flatMap((a,i) => rails.slice(i+1)
    .filter(b => a.label !== b.label && connected(a.id,b.id))
    .map(b => [a.id,b.id]))
  return {connected, conflicts, nodeOf:root}
}
