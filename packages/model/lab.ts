import esp from '../catalog/esp32-devkitc-v4-wroom32e/part.json' with { type: 'json' }
import bread from '../catalog/breadboard-mini/part.json' with { type: 'json' }
import resistor from '../catalog/resistor/part.json' with { type: 'json' }
import led from '../catalog/led-red/part.json' with { type: 'json' }
import type { PartSpec, Project } from './project.ts'
import { buildConnectivity } from '../circuit/connectivity.ts'
import {validAssembly,type Assembly} from '../robotics/workshop.ts'
import {validBench,type Bench} from './bench.ts'

export const catalog: PartSpec[] = [esp, bread, resistor, led]
export const board = esp.type
export const plate = bread.type
export type Part = Project['parts'][number] & { turn: number, positionMm: [number,number,number] }
export type Lab = {
  assembly?: Assembly
  bench?: Bench
  schemaVersion: 2
  title: string
  inputGpio?: number
  parts: Part[]
  wires: (Project['wires'][number] & { id: string })[]
  insertions: Project['insertions']
  program: Project['program'] & { source: string, boardId: string, alternateSource?: string }
}

export function spec(part: Part) {
  const def = catalog.find(s => s.type === part.type && s.version === part.version)
  if (!def) throw Error('Thiếu định nghĩa ' + part.type)
  return def
}

export function upgrade(p: Project, source: string): Lab {
  if (p.schemaVersion !== 1 || typeof source !== 'string') throw Error('Cần dự án v1 và main.py')
  return validate({
    schemaVersion: 2, title: p.title,
    parts: p.parts.map(part => ({positionMm: [0,0,0], ...part, turn: 0})),
    program: {...p.program, source, boardId: p.parts.find(x => x.type === board)?.id},
    wires: p.wires.map((w,i) => ({...w,id: 'w'+i})), insertions: structuredClone(p.insertions)
  })
}

function check(ok: unknown, message = 'Tệp dự án không hợp lệ') {
  if (!ok) throw Error(message)
}
function keys(obj: object, allowed: string) {
  check(obj && typeof obj === 'object' && !Array.isArray(obj) &&
    Object.keys(obj).every(k => allowed.split(' ').includes(k)))
}
const validId = (x: string) => typeof x === 'string' && /^[a-zA-Z][a-zA-Z0-9_-]{0,39}$/.test(x)
export function validate(raw: unknown): Lab {
  const p = raw as Lab
  keys(p,'schemaVersion title parts program insertions wires inputGpio assembly bench')
  if(p.bench!==undefined)check(validBench(p.bench),'Bàn tín hiệu không hợp lệ.')
  if(p.assembly!==undefined)check(validAssembly(p.assembly),'Bản lắp xe hoặc drone không hợp lệ.')
  check(p.schemaVersion === 2, 'Chỉ mở tệp IoTLab v2 có sẵn mã nguồn.')
  check(typeof p.title === 'string' && p.title.length <= 80)
  keys(p.program,'language entry source boardId alternateSource')
  const {language,entry,source,alternateSource}=p.program
  const validSource=(s:string)=>typeof s==='string'&&s.length<=32768&&!s.includes('\0')
  check((entry==='main.py'&&language==='micropython')||(entry==='main.c'&&language==='c'),
    'Chỉ hỗ trợ main.py (MicroPython) và main.c (C).')
  check(validSource(source)&&(alternateSource===undefined||validSource(alternateSource)))
  check(Array.isArray(p.parts) && p.parts.length <= 24 &&
    Array.isArray(p.wires) && p.wires.length <= 80 && Array.isArray(p.insertions) && p.insertions.length <= 48)
  for (const a of p.parts) {
    keys(a,'id type version positionMm turn ohms power')
    check(validId(a.id) && [0,1,2,3].includes(a.turn))
    check(Array.isArray(a.positionMm) && a.positionMm.length === 3 && a.positionMm[1] === 0 &&
      a.positionMm.every(v => Number.isFinite(v) && Math.abs(v) <= 300))
    spec(a)
    if (a.type === 'resistor') check(Number.isInteger(a.ohms) && a.ohms! >= 1 && a.ohms! <= 1e7, 'Điện trở phải từ 1 đến 10.000.000 Ω.')
    if (a.type === board) check(a.power === 'virtual-usb' || a.power === 'off')
    if (a.type !== 'resistor') check(a.ohms === undefined)
    if (a.type !== board) check(a.power === undefined)
  }
  const boards = p.parts.filter(a => a.type === board)
  check((boards.length===1 && boards[0].id===p.program.boardId) ||
    (!boards.length&&p.program.boardId===''&&p.inputGpio===undefined),'Cần tối đa một ESP32 và đúng bo đích.')
  if(p.inputGpio!==undefined) check(esp.pins.some(pin=>pin.gpio===p.inputGpio && ['io','input-only'].includes(pin.role)),
    'Chân phát tín hiệu ảo không hợp lệ.')
  for (const pair of p.insertions) {
    check(Array.isArray(pair) && pair.length === 2 && pair.every(x => typeof x === 'string'))
    const [a,b] = pair.map(x => p.parts.find(part => part.id === x.split('.')[0])?.type)
    check((a === 'resistor' || a === 'led-red') && b === plate,'Chỉ cắm chân LED hoặc điện trở vào bảng.')
  }
  const ids = new Set<string>()
  for (const w of p.wires) {
    keys(w,'from to id color')
    check(validId(w.id) && !ids.has(w.id) && typeof w.color === 'string' && /^#[0-9a-f]{6}$/i.test(w.color))
    check(typeof w.from === 'string' && typeof w.to === 'string')
    ids.add(w.id)
  }
  buildConnectivity(p,catalog)
  return p
}
