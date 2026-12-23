import {training} from '../catalog/training.ts'
import {hardware,hardwareFor,settings,fullPlate,spdtSwitch,reedSwitch,glassFuse} from '../catalog/hardware.ts'
import tactile from '../catalog/omron-b3f-1000/part.json' with {type:'json'}
import esp from '../catalog/esp32-devkitc-v4-wroom32e/part.json' with { type: 'json' }
import bread from '../catalog/breadboard-mini/part.json' with { type: 'json' }
import resistor from '../catalog/resistor/part.json' with { type: 'json' }
import led from '../catalog/led-red/part.json' with { type: 'json' }
import button from '../catalog/button-virtual/part.json' with { type: 'json' }
import type { PartSpec, Project } from './project.ts'
import { buildConnectivity } from '../circuit/connectivity.ts'
import {validAssembly,type Assembly} from '../robotics/workshop.ts'
import {validBench,type Bench} from './bench.ts'
import {programEntries,type Language} from './language.ts'
import {validMeter,type Meter} from './analog.ts'
import {validTools,type Tools} from './tools.ts'

export const catalog: PartSpec[] = [esp, bread, resistor, led, button, tactile,...training,...hardware]
export const board = esp.type
export const plate = bread.type
export const virtualButton = button.type
export const tactileButton = tactile.type
// Parts whose two legs plug straight into a breadboard.
export const isLeaded = (type?:string)=>type==='resistor'||type==='led-red'||!!type&&!!hardwareFor(type)?.leads
// Parts with fixed terminals that fit the 2.54 mm grid, all or none at once.
export const isRigid = (type?:string)=>!!type&&hardwareFor(type)?.plug!==undefined
export const isPlate = (type?:string)=>type===plate||type===fullPlate
export const isButton = (part:Part)=>[virtualButton,tactileButton,spdtSwitch,reedSwitch].includes(part.type)
// Terminals joined by a contact. "on" means pressed, slid to 3, magnet near or blown.
export function contactPairs({id,type}:Part,on:boolean):[string,string][] {
  const pair=type===tactileButton?on&&'1 3':type===spdtSwitch?(on?'2 3':'1 2'):
    type===reedSwitch?on&&'1 2':type===glassFuse&&!on&&'1 2'
  if(!pair)return []
  const [a,b]=pair.split(' ')
  return [[id+'.'+a,id+'.'+b]]
}
export const projectKinds = {circuit:'Mạch điện',car:'Xe hai bánh',drone:'Drone'} as const
export type ProjectKind = keyof typeof projectKinds
export type Part = Project['parts'][number] & { turn: number, positionMm: [number,number,number] }
export const lessonIds=['blink','button','street','climate','gate'] as const
export type LessonId=typeof lessonIds[number]
export type Lab = {
  meter?:Meter
  tools?:Tools
  lesson?:LessonId
  kind?: ProjectKind
  assembly?: Assembly
  greenhouse?: {A:string,B:string,temperature:number,humidity?:number,seed:number}
  bench?: Bench
  schemaVersion: 2
  title: string
  inputGpio?: number
  parts: Part[]
  wires: (Project['wires'][number] & { id: string, bendsMm?: [number,number,number][] })[]
  insertions: Project['insertions']
  program: {
    language: Language
    entry: typeof programEntries[Language]
    source: string
    boardId: string
    alternateSource?: string
    savedSources?: Partial<Record<Language,string>>
  }
}

export function blankProject(kind:ProjectKind,title:string):Lab {
  return {
    kind,title,schemaVersion:2,parts:[],wires:[],insertions:[],
    program:{language:'micropython',entry:'main.py',source:'',boardId:''}
  }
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
  keys(p,'schemaVersion title parts program insertions wires inputGpio assembly bench greenhouse kind lesson meter tools')
  check(p.lesson===undefined||lessonIds.includes(p.lesson),'Bài học không hợp lệ.')
  check(p.kind===undefined||typeof p.kind==='string'&&Object.hasOwn(projectKinds,p.kind),'Loại dự án không hợp lệ.')
  if(p.bench!==undefined)check(validBench(p.bench),'Bàn tín hiệu không hợp lệ.')
  if(p.assembly!==undefined)check(validAssembly(p.assembly),'Bản lắp xe hoặc drone không hợp lệ.')
  check(p.schemaVersion === 2, 'Chỉ mở tệp IoTLab v2 có sẵn mã nguồn.')
  check(typeof p.title === 'string' && p.title.length <= 80)
  keys(p.program,'language entry source boardId alternateSource savedSources')
  const {language,entry,source,alternateSource,savedSources}=p.program
  const validSource=(s:string)=>typeof s==='string'&&s.length<=32768&&!s.includes('\0')
  check(typeof language==='string'&&Object.hasOwn(programEntries,language)&&entry===programEntries[language],
    'Chỉ hỗ trợ main.py (MicroPython), main.ino (Arduino) và main.c (C).')
  check(validSource(source))
  if(p.greenhouse!==undefined){
    keys(p.greenhouse,'A B temperature humidity seed')
    const {A,B,temperature,humidity,seed}=p.greenhouse
    check(humidity===undefined||(Number.isInteger(humidity)&&humidity>=0&&humidity<=100),'Độ ẩm phải là số nguyên từ 0 đến 100%.')
    check(validSource(A)&&validSource(B)&&Number.isInteger(temperature)&&temperature>=0&&temperature<=50&&
      Number.isInteger(seed)&&seed>=0&&seed<=65535,'Cấu hình nhà kính không hợp lệ.')
  }
  if (alternateSource !== undefined) {
    check(language !== 'arduino' && savedSources === undefined && validSource(alternateSource))
  }
  if (savedSources !== undefined) {
    keys(savedSources,Object.keys(programEntries).join(' '))
    check(!Object.hasOwn(savedSources,language)&&Object.values(savedSources).every(validSource))
  }
  check(Array.isArray(p.parts) && p.parts.length <= 24 &&
    Array.isArray(p.wires) && p.wires.length <= 80 && Array.isArray(p.insertions) && p.insertions.length <= 48)
  for (const a of p.parts) {
    keys(a,'id type version positionMm turn ohms power setting')
    check(validId(a.id) && [0,1,2,3].includes(a.turn))
    check(Array.isArray(a.positionMm) && a.positionMm.length === 3 && a.positionMm[1] === 0 &&
      a.positionMm.every(v => Number.isFinite(v) && Math.abs(v) <= 300))
    spec(a)
    if (a.type === 'resistor') check(Number.isInteger(a.ohms) && a.ohms! >= 1 && a.ohms! <= 1e7, 'Điện trở phải từ 1 đến 10.000.000 Ω.')
    if (a.type === board) check(a.power === 'virtual-usb' || a.power === 'off')
    if (a.type !== 'resistor') check(a.ohms === undefined)
    if (a.type !== board) check(a.power === undefined)
    if (a.setting !== undefined) {
      const range=Object.hasOwn(settings,a.type)&&settings[a.type]
      check(range&&Number.isFinite(a.setting)&&a.setting>=range.min&&a.setting<=range.max,'Điều kiện của '+a.id+' ngoài miền cho phép.')
    }
  }
  const boards = p.parts.filter(a => a.type === board)
  check((boards.length===1 && boards[0].id===p.program.boardId) ||
    (!boards.length&&p.program.boardId===''&&p.inputGpio===undefined),'Cần tối đa một ESP32 và đúng bo đích.')
  if(p.inputGpio!==undefined) check(esp.pins.some(pin=>pin.gpio===p.inputGpio && ['io','input-only'].includes(pin.role)),
    'Chân phát tín hiệu ảo không hợp lệ.')
  for (const pair of p.insertions) {
    check(Array.isArray(pair) && pair.length === 2 && pair.every(x => typeof x === 'string'))
    const [a,b] = pair.map(x => p.parts.find(part => part.id === x.split('.')[0])?.type)
    check((isLeaded(a) || isRigid(a)) && isPlate(b),'Linh kiện này không cắm được vào bảng.')
  }
  for (const part of p.parts) if (isRigid(part.type)) {
    const count = p.insertions.filter(([lead]) => lead.startsWith(part.id+'.')).length
    check(!count || count === spec(part).pins.length, part.id+' phải cắm đủ mọi chân.')
  }
  const ids = new Set<string>()
  for (const w of p.wires) {
    keys(w,'from to id color bendsMm')
    if(w.bendsMm!==undefined)check(Array.isArray(w.bendsMm)&&w.bendsMm.length<=8&&
      w.bendsMm.every(point=>Array.isArray(point)&&point.length===3&&point[1]>=6&&point[1]<=80&&
        point.every(n=>Number.isFinite(n)&&Math.abs(n)<=300)))
    check(validId(w.id) && !ids.has(w.id) && typeof w.color === 'string' && /^#[0-9a-f]{6}$/i.test(w.color))
    check(typeof w.from === 'string' && typeof w.to === 'string')
    ids.add(w.id)
  }
  const {nodeOf}=buildConnectivity(p,catalog)
  if(p.meter!==undefined)check(validMeter(p.meter,nodeOf),'Cấu hình đo mạch không hợp lệ.')
  if(p.tools!==undefined)check(validTools(p.tools,nodeOf),'Cấu hình dụng cụ đo không hợp lệ.')
  return p
}
