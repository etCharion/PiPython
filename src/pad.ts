// The controller that a student builds: tiles on a grid of 16 × 9 cells. The same grid fills the panel, the whole screen and a phone.
export type Vector = [number, number]
export type PadType = 'joystick' | 'dpad' | 'throttle' | 'wheel' | 'slider' | 'button' | 'switch' | 'speech' | 'camera' | 'room' | 'distance' | 'line' | 'battery' | 'wheels' | 'value' | 'gauge'
// A control sends a value under its name, types keys, or stands for a part wired to a pin of the Robot HAT.
export type Via = 'name' | 'keys' | 'pin'
export type Rect = { x: number, y: number, w: number, h: number }
export type PadItem = Rect & { id: string, type: PadType, name: string, via?: Via, keys?: string[], pin?: string, pad?: string, hold?: boolean, min?: number, max?: number }
export type Pad = { items: PadItem[] }
export const grid = { w: 16, h: 9 }
type Kind = { group: 'Ovládání' | 'Obraz' | 'Údaje', label: string, name: string, size: [number, number], min: [number, number], gives?: string }
export const padKinds: Record<PadType, Kind> = {
  joystick: { group: 'Ovládání', label: 'Páčka', name: 'paka', size: [4, 4], min: [3, 3], gives: 'seznam [x, y] od −100 do 100' },
  dpad: { group: 'Ovládání', label: 'Směrový kříž', name: 'kriz', size: [4, 4], min: [3, 3], gives: 'text "forward", "backward", "left", "right" nebo "stop"' },
  throttle: { group: 'Ovládání', label: 'Plyn', name: 'plyn', size: [2, 5], min: [2, 3], gives: 'číslo od −100 (vzad) do 100 (vpřed)' },
  wheel: { group: 'Ovládání', label: 'Volant', name: 'volant', size: [6, 2], min: [4, 2], gives: 'číslo od −100 (vlevo) do 100 (vpravo)' },
  slider: { group: 'Ovládání', label: 'Posuvník', name: 'posuvnik', size: [5, 2], min: [3, 2], gives: 'číslo od 0 do 100' },
  button: { group: 'Ovládání', label: 'Tlačítko', name: 'tlacitko', size: [3, 2], min: [2, 2], gives: 'True, dokud ho držíš, jinak False' },
  switch: { group: 'Ovládání', label: 'Přepínač', name: 'prepinac', size: [3, 2], min: [2, 2], gives: 'True, když je zapnutý, jinak False' },
  speech: { group: 'Ovládání', label: 'Napsaná věta', name: 'veta', size: [6, 2], min: [4, 2], gives: 'poslední odeslaný text' },
  camera: { group: 'Obraz', label: 'Kamera', name: 'kamera', size: [8, 6], min: [4, 3] },
  room: { group: 'Obraz', label: 'Místnost', name: 'mistnost', size: [5, 4], min: [3, 3] },
  distance: { group: 'Údaje', label: 'Dálkoměr', name: 'dalkomer', size: [4, 2], min: [3, 2] },
  line: { group: 'Údaje', label: 'Čidla čáry', name: 'cara', size: [4, 2], min: [3, 2] },
  battery: { group: 'Údaje', label: 'Baterie', name: 'baterie', size: [3, 2], min: [2, 2] },
  wheels: { group: 'Údaje', label: 'Kola a řízení', name: 'kola', size: [4, 2], min: [3, 2] },
  value: { group: 'Údaje', label: 'Hodnota z programu', name: 'udaj', size: [3, 2], min: [2, 2] },
  gauge: { group: 'Údaje', label: 'Ukazatel', name: 'ukazatel', size: [4, 2], min: [3, 2] },
}
export const isControl = (type: PadType) => padKinds[type].group === 'Ovládání'
export const isData = (type: PadType) => padKinds[type].group === 'Údaje'
export const isVector = (type: PadType) => type === 'joystick' || type === 'dpad'
// Parts of the Robot HAT that a control on the screen can stand for. The car itself uses A0 to A2 and D2 to D5.
export const padPins = (type: PadType) => type === 'slider' ? ['A3', 'A4', 'A5', 'A6', 'A7'] : type === 'button' || type === 'switch' ? ['D0', 'D1', ...[...Array(11).keys()].map(n => 'D' + (n + 6)), 'USER'] : []
export const canType = (type: PadType) => isVector(type) || type === 'button'
export const viaOf = (i: PadItem): Via => i.via || 'name'
export const byName = (i: PadItem) => isControl(i.type) && viaOf(i) === 'name'
export const restValue = (type: PadType): unknown => type === 'joystick' ? [0, 0] : type === 'dpad' ? 'stop' : type === 'speech' ? '' : type === 'button' || type === 'switch' ? false : 0
// Sliders, switches and texts stay where the student left them. The rest returns to the middle.
// A throttle that holds its place stays only after the finger leaves, it stops whenever nobody can see the controller.
export const keeps = (i: PadItem) => ['slider', 'switch', 'speech'].includes(i.type)
// A name becomes a text in Python, so it cannot hold quotes. The library sends some words of its own to the application.
export const reserved = (name: string) => /^(video|name|type|check|heart)$|_region$/i.test(name)
export const goodName = (name: string) => /^[^"'\\\p{Cc}]{1,24}$/u.test(name) && name === name.trim() && !reserved(name)
export const keyOf = (name: string) => name.replace(/_region$/, '')

export const overlap = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
export function clamp(type: PadType, r: Rect): Rect {
  const [mw, mh] = padKinds[type].min, whole = (v: number, low: number, high: number) => Math.max(low, Math.min(high, Math.round(Number.isFinite(v) ? v : low)))
  const w = whole(r.w, mw, grid.w), h = whole(r.h, mh, grid.h)
  return { x: whole(r.x, 0, grid.w - w), y: whole(r.y, 0, grid.h - h), w, h }
}
// The nearest place without another tile, or the first one from the top left corner.
export function freeSpot(items: Rect[], w: number, h: number, near?: Rect): Rect | null {
  let best: Rect | null = null, far = Infinity
  for (let y = 0; y + h <= grid.h; y++) for (let x = 0; x + w <= grid.w; x++) {
    const spot = { x, y, w, h }, d = near ? Math.hypot(x - near.x, y - near.y) : 0
    if (d < far && !items.some(i => overlap(i, spot))) { best = spot; far = d }
    if (best && !near) return best
  }
  return best
}
export function freeName(items: PadItem[], name: string, except = '') {
  const used = new Set(items.filter(i => i.id !== except).map(i => i.name))
  if (!used.has(name)) return name
  for (let n = 2; ; n++) if (!used.has(name + n)) return name + n
}
let last = 0
const newId = (items: PadItem[]) => { let id = ''; do id = 'p' + (++last).toString(36) + Math.random().toString(36).slice(2, 6); while (items.some(i => i.id === id)); return id }
// A new tile takes the first free place, a smaller size when the usual one does not fit.
export function addItem(pad: Pad, type: PadType, more: Partial<PadItem> = {}): { pad: Pad, id: string } | null {
  const { size, min, name } = padKinds[type], want = more.w && more.h ? clamp(type, { x: more.x ?? 0, y: more.y ?? 0, w: more.w, h: more.h }) : null
  const middle: [number, number] = [Math.max(min[0], size[0] - 1), Math.max(min[1], size[1] - 1)]
  const spot = want && !pad.items.some(i => overlap(i, want)) ? want
    : [want ? [want.w, want.h] : size, size, middle, min].reduce<Rect | null>((found, [w, h]) => found || freeSpot(pad.items, w, h, want || undefined), null)
  if (!spot || pad.items.length >= 40) return null
  const id = more.id || newId(pad.items)
  return { id, pad: { items: [...pad.items, { ...more, id, type, name: freeName(pad.items, more.name || name), ...spot }] } }
}
// Moves or resizes one tile. The tiles below it step aside, a large picture gets smaller when it has to. Null means that there is no room for them.
export function placeItem(pad: Pad, id: string, rect: Rect): Pad | null {
  const item = pad.items.find(i => i.id === id)
  if (!item) return null
  const spot = clamp(item.type, rect), placed: PadItem[] = [{ ...item, ...spot }], pushed: PadItem[] = []
  for (const i of pad.items) if (i.id !== id) (overlap(i, spot) ? pushed : placed).push(i)
  for (const i of pushed.sort((a, b) => b.w * b.h - a.w * a.h)) {
    const [mw, mh] = padKinds[i.type].min
    let next = freeSpot(placed, i.w, i.h, i)
    for (let n = 1; !next && (i.w - n >= mw || i.h - n >= mh); n++) next = freeSpot(placed, Math.max(mw, i.w - n), Math.max(mh, i.h - n), i)
    if (!next) return null
    placed.push({ ...i, ...next })
  }
  return { items: pad.items.map(i => placed.find(p => p.id === i.id)!) }
}
export const editItem = (pad: Pad, id: string, data: Partial<PadItem>): Pad => ({ items: pad.items.map(i => i.id === id ? clean({ ...i, ...data }) : i) })
export const removeItem = (pad: Pad, id: string): Pad => ({ items: pad.items.filter(i => i.id !== id) })
const clean = (i: PadItem) => Object.fromEntries(Object.entries(i).filter(([, v]) => v !== undefined)) as PadItem

// Marks of the gamepad: v0 is the left stick, v2 the right one, aN one axis, bN one button.
// Gamepads without the usual order have triggers that rest at −1 (tN) or 1 (uN) and a cross on one axis (hN).
export const goodMark = (s: unknown): s is string => typeof s === 'string' && /^(none|cross|triggers|v0\+cross|[vathub]\d{1,2})$/.test(s)
// The file may come from anybody, so every value is checked and tiles never overlap.
export function readPad(data: any): Pad | undefined {
  if (!data || !Array.isArray(data.items)) return
  let pad: Pad = { items: [] }
  for (const d of data.items.slice(0, 40)) {
    if (!d || !Object.hasOwn(padKinds, d.type)) continue
    const type = d.type as PadType, number = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? v : undefined
    const via: Via | undefined = d.via === 'keys' && canType(type) ? 'keys' : d.via === 'pin' && padPins(type).includes(d.pin) ? 'pin' : undefined
    const keys = Array.isArray(d.keys) ? d.keys.slice(0, 4).map((k: unknown) => typeof k === 'string' ? k.slice(0, 4) : '') : []
    const low = number(d.min), high = number(d.max)
    const next = addItem(pad, type, clean({
      id: typeof d.id === 'string' && /^[\w-]{1,24}$/.test(d.id) && !pad.items.some(i => i.id === d.id) ? d.id : newId(pad.items), type,
      name: typeof d.name === 'string' && goodName(d.name) ? d.name : padKinds[type].name, ...clamp(type, d),
      via: via === 'keys' && keys.length < (type === 'button' ? 1 : 4) ? undefined : via, keys: via === 'keys' && keys.length ? keys : undefined, pin: via === 'pin' ? d.pin : undefined,
      pad: goodMark(d.pad) ? d.pad : undefined, hold: d.hold === true || undefined,
      min: type === 'gauge' && low !== undefined && high !== undefined && low < high ? low : undefined, max: type === 'gauge' && low !== undefined && high !== undefined && low < high ? high : undefined,
    }))
    if (next) pad = next.pad
  }
  return pad
}

// Which part of a gamepad moves which control. A choice of the student comes first, the rest is shared out in order.
// A gamepad with an unknown order gets only its first stick and buttons, the rest waits for the student.
export function marksOf(items: PadItem[], standard = true): Record<string, string> {
  const controls = items.filter(i => isControl(i.type) && i.type !== 'speech'), marks: Record<string, string> = {}, taken = new Set<string>()
  const take = (mark: string) => {
    for (const m of mark === 'v0+cross' ? ['v0', 'cross'] : [mark]) taken.add(m)
    const axis = mark.match(/^a(\d+)$/)
    if (axis) taken.add('v' + (+axis[1] & ~1))
    if (mark === 'triggers') { taken.add('b6'); taken.add('b7') }
    if (mark === 'b6' || mark === 'b7') taken.add('triggers')
  }
  for (const i of controls) if (i.pad) { marks[i.id] = i.pad; take(i.pad) }
  const rest = (test: (i: PadItem) => boolean) => controls.filter(i => !marks[i.id] && test(i))
  const known = (m: string) => standard || /^(v0|a[01]|b\d+)$/.test(m)
  const give = (list: PadItem[], order: string[]) => { const free = order.filter(known); for (const i of list) { const mark = free.find(m => !taken.has(m) && !(/^a\d$/.test(m) && taken.has('v' + (+m[1] & ~1)))); if (mark) { marks[i.id] = mark; take(mark) } } }
  const sticks = rest(i => isVector(i.type)), pedals = rest(i => i.type === 'throttle')
  if (pedals.length > 1) give(pedals, sticks.length ? ['triggers'] : ['a1', 'a3', 'triggers'])
  // With a steering wheel on the left stick, the cross looks around.
  const wheels = rest(i => i.type === 'wheel')
  if (wheels.length && !sticks.some(i => i.type === 'joystick')) { give(wheels, ['a0', 'a2']); give(sticks, ['cross', 'v2']) }
  give(sticks.filter(i => !marks[i.id]), ['v0', 'v2', 'cross'])
  if (standard && !taken.has('cross')) { const first = sticks.find(i => marks[i.id] === 'v0'); if (first) { marks[first.id] = 'v0+cross'; taken.add('cross') } }
  give(rest(i => i.type === 'throttle'), ['triggers', 'a1', 'a3'])
  give(rest(i => i.type === 'wheel'), ['a0', 'a2'])
  give(rest(i => i.type === 'button' || i.type === 'switch'), ['b0', 'b1', 'b2', 'b3', 'b4', 'b5', 'b8', 'b9', 'b10', 'b11'])
  give(rest(i => i.type === 'slider'), ['b7', 'b6'])
  return marks
}

// The program reads only names on the object of the controller. Single letters are the fields of the SunFounder application.
const plain = (code: string) => code.replace(/("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|#.*$/gm, (_, text) => text || '')
export const padObjects = (code: string) => [...plain(code).matchAll(/^[ \t]*(\w+)\s*=\s*SunFounderController\s*\(/gm)].map(m => m[1])
export function padUse(code: string) {
  const text = plain(code), own = new Set(padObjects(code))
  const find = (method: string) => [...new Set([...text.matchAll(new RegExp('(\\w+)\\s*\\.\\s*' + method + '\\(\\s*(["\'])([^"\'\\\\\\n]{1,31})\\2', 'g'))]
    .filter(m => own.has(m[1]) || /^[A-Q](_region)?$/.test(m[3])).map(m => keyOf(m[3])))].sort()
  return { read: find('get'), shown: find('set').filter(name => name !== 'video') }
}
// A new name of a tile has to reach every place where the program uses the old one.
export function renameInCode(code: string, from: string, to: string, method: 'get' | 'set') {
  const objects = padObjects(code)
  if (!objects.length) return code
  const safe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return code.replace(new RegExp('(\\b(?:' + objects.map(safe).join('|') + ')\\s*\\.\\s*' + method + '\\(\\s*)(["\'])' + safe(from) + '(?:_region)?\\2', 'g'), (_, start, quote) => start + quote + to + quote)
}
// Blocks that wait outside the program use the same tiles.
export function renameInLayout(layout: any, from: string, to: string, method: 'get' | 'set'): any {
  if (!layout?.blocks || layout.draftBase !== undefined) return layout
  const id = method === 'get' ? 'car_remoteGet' : 'car_remoteSet', old = JSON.stringify(from)
  const walk = (node: any): any => {
    if (Array.isArray(node)) return node.map(walk)
    if (!node || typeof node !== 'object') return node
    const next = Object.fromEntries(Object.entries(node).map(([k, v]) => [k, walk(v)]))
    if ((next.type === 'pi_' + id || next.extraState?.name === id) && next.fields) next.fields = Object.fromEntries(Object.entries(next.fields).map(([k, v]) => [k, v === old ? JSON.stringify(to) : v]))
    return next
  }
  return { ...layout, blocks: walk(layout.blocks) }
}
// Names on the open controller, blocks offer them in their menus.
export const padNames: { read: string[], shown: string[] } = { read: [], shown: [] }
export function setPadNames(pad?: Pad) {
  padNames.read = pad ? pad.items.filter(byName).map(i => i.name) : []
  padNames.shown = pad ? pad.items.filter(i => isData(i.type)).map(i => i.name) : []
}
