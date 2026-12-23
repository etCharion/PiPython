import { keyLabel, keyText, readsKeys, usedKeys } from './carControls'
import { widgetOf, type CarSetup, type Widget } from './carSetup'
import { addItem, byName, isControl, isVector, padUse, viaOf, type Pad, type PadItem, type PadType } from './pad'

const put = (pad: Pad, type: PadType, more: Partial<PadItem> = {}) => addItem(pad, type, more)?.pad || pad
const at = (x: number, y: number, w: number, h: number) => ({ x, y, w, h })
const wasd = ['w', 'a', 's', 'd'], ijkl = ['i', 'j', 'k', 'l'], arrows = ['\x1b[A', '\x1b[D', '\x1b[B', '\x1b[C']

// The way the program treats a value tells which control it expects.
export function guess(name: string, code: string): Widget {
  const own = [...code.matchAll(new RegExp('^[ \\t]*([\\w, \\t]+?)\\s*=\\s*\\w+\\.get\\(\\s*["\']' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '["\']', 'gm'))].map(m => m[1])
  if (own.some(v => v.includes(',')) || own.some(v => new RegExp('\\b' + v + '\\s*\\[\\s*[01]\\s*\\]').test(code))) return 'joystick'
  if (own.some(v => new RegExp('\\b' + v + '\\s*==\\s*["\'](forward|backward|left|right|stop)["\']').test(code))) return 'dpad'
  const low = name.toLowerCase()
  if (/pak|páč|stick|jizd|jízd|pohled/.test(low)) return 'joystick'
  if (/kriz|kříž|smer|směr|dpad/.test(low)) return 'dpad'
  if (/plyn|gas|throttle/.test(low)) return 'throttle'
  if (/volant|rizeni|řízení|zatoc|zatáč/.test(low)) return 'wheel'
  if (/rychlost|jas|hlasitost|uhel|úhel|posuv|vykon|výkon/.test(low) || own.some(v => new RegExp('\\b' + v + '\\s*[-+*/<>]').test(code))) return 'slider'
  return 'button'
}
// Without a layout of the student the controller follows the program, so a finished program can be driven at once.
export function autoPad(code: string, setup: Pick<CarSetup, 'widgets'>): Pad {
  const { read, shown } = padUse(code), keys = usedKeys(code), typed = readsKeys(code)
  let pad: Pad = { items: [] }
  // The identity follows the name and holds only signs that readPad accepts, so the phone keeps its tiles.
  const idOf = (id: string) => { const plain = [...id].map(c => /[\w-]/.test(c) ? c : c.codePointAt(0)!.toString(36)).join('').slice(0, 22); return pad.items.some(i => i.id === plain) ? plain.slice(0, 20) + '-' + pad.items.length : plain }
  const add = (type: PadType, id: string, more: Partial<PadItem> = {}) => { pad = put(pad, type, { id: idOf(id), ...more }) }
  const camera = /\bVilib\b/.test(code)
  const types = read.map(name => [name, (/^[A-Q]$/.test(name) ? widgetOf(setup as CarSetup, name) : setup.widgets[name] || guess(name, code)) as PadType] as const)
  const sticks = types.filter(([, t]) => t === 'joystick' || t === 'dpad'), both = [at(0, 4, 4, 5), at(12, 4, 4, 5)]
  const crosses: [string, string[]][] = typed ? [
    ...(wasd.some(k => keys.has(k)) || !keys.size ? [['jizda', wasd] as [string, string[]]] : arrows.some(k => keys.has(k)) ? [['jizda', arrows] as [string, string[]]] : []),
    ...(ijkl.filter(k => keys.has(k)).length > 1 ? [['pohled', ijkl] as [string, string[]]] : [])] : []
  crosses.forEach(([name, list], n) => add('dpad', 'k-' + name, { name, via: 'keys', keys: list, ...both[n] }))
  sticks.forEach(([name, type], n) => add(type, 'n-' + name, { name, ...both[n + crosses.length] || {} }))
  let left = 0
  for (const [name, type] of types.filter(([, t]) => t === 'throttle')) { add(type, 'n-' + name, { name, ...at(left, sticks.length ? 0 : 2, 2, sticks.length ? 4 : 7) }); left += 2 }
  if (camera) add('camera', 'camera', at(4, 0, 8, 7))
  add('room', 'room', camera ? at(12, 0, 4, 4) : at(4, 0, 8, 7))
  for (const [name, type] of types.filter(([, t]) => !['throttle', 'joystick', 'dpad'].includes(t))) add(type, 'n-' + name, { name, ...at(5, 7, type === 'button' || type === 'switch' ? 3 : 5, 2) })
  const covered = new Set(crosses.flatMap(([, list]) => list))
  if (typed) for (const key of [...keys].filter(k => !covered.has(k)).slice(0, 8)) add('button', 'k-' + key.charCodeAt(key.length - 1), { name: keyLabel(key), via: 'keys', keys: [key], ...at(5, 7, 2, 2) })
  const asks: [PadType, RegExp, string][] = [['distance', /get_distance/, 'dalkomer'], ['line', /get_grayscale_data|get_line_status|get_cliff_status/, 'cara'], ['battery', /get_battery_voltage/, 'baterie']]
  const names = [...shown]
  for (const [type, used, usual] of asks) if (used.test(code) || names.includes(usual)) {
    // The value that the program sends right from the sensor belongs to the tile of that sensor.
    const sent = names.includes(usual) ? usual : names.find(n => new RegExp('\\.set\\(\\s*["\']' + n + '(?:_region)?["\']\\s*,[^\\n]*(?:' + used.source + ')').test(code))
    if (sent) names.splice(names.indexOf(sent), 1)
    add(type, type, { name: sent || usual })
  }
  for (const name of names) add('value', 's-' + name, { name })
  return pad
}
export const padOf = (setup: CarSetup, code: string): Pad => setup.pad || autoPad(code, setup)

const start = `from picarx import Picarx
from time import sleep
from sunfounder_controller import SunFounderController
auto = Picarx()
ovladac = SunFounderController()
`, begin = `ovladac.set_name("PiCar-X")
ovladac.start()
`
export type Layout = { id: string, name: string, text: string, items: (Rect4 & Partial<PadItem> & { type: PadType, name: string })[], code: string }
type Rect4 = { x: number, y: number, w: number, h: number }
export const layouts: Layout[] = [
  { id: 'jedna', name: 'Jedna páčka', text: 'Páčka řídí jízdu i zatáčení, tlačítko houká.',
    items: [
      { type: 'joystick', name: 'paka', ...at(0, 4, 4, 5) }, { type: 'room', name: 'mistnost', ...at(4, 0, 8, 7) },
      { type: 'distance', name: 'dalkomer', ...at(0, 0, 4, 2) }, { type: 'button', name: 'klakson', ...at(12, 6, 4, 3) },
    ],
    code: start.replace('import Picarx\n', 'import Picarx\nfrom picarx.music import Music\n') + `hudba = Music()
drzeno = False
` + begin + `while True:
    paka = ovladac.get("paka")
    if paka:
        auto.set_dir_servo_angle(paka[0] * 0.3)
        auto.forward(paka[1])
    klakson = ovladac.get("klakson")
    if klakson and not drzeno:
        hudba.sound_play_threading("../sounds/car-double-horn.wav", 100)
    drzeno = klakson
    ovladac.set("dalkomer", auto.get_distance())
    sleep(0.05)` },
  { id: 'dve', name: 'Dvě páčky', text: 'Levá řídí auto, pravá otáčí kameru.',
    items: [
      { type: 'joystick', name: 'jizda', ...at(0, 4, 4, 5) }, { type: 'joystick', name: 'pohled', ...at(12, 4, 4, 5) },
      { type: 'camera', name: 'kamera', ...at(4, 0, 8, 7) }, { type: 'room', name: 'mistnost', ...at(12, 0, 4, 4) }, { type: 'distance', name: 'dalkomer', ...at(0, 0, 4, 2) },
    ],
    code: start.replace('from sunfounder', 'from vilib import Vilib\nfrom sunfounder') + `Vilib.camera_start(vflip=False, hflip=False)
Vilib.display(local=False, web=True)
` + begin + `while True:
    jizda = ovladac.get("jizda")
    pohled = ovladac.get("pohled")
    if jizda and pohled:
        auto.set_dir_servo_angle(jizda[0] * 0.3)
        auto.forward(jizda[1])
        auto.set_cam_pan_angle(pohled[0] * 0.9)
        auto.set_cam_tilt_angle(pohled[1] * 0.35)
    ovladac.set("dalkomer", auto.get_distance())
    sleep(0.05)` },
  { id: 'plyn', name: 'Plyn a kříž pro kameru', text: 'Plyn určuje rychlost, volant zatáčí a kříž otáčí kameru po krocích.',
    items: [
      { type: 'throttle', name: 'plyn', ...at(0, 2, 3, 7) }, { type: 'wheel', name: 'volant', ...at(3, 7, 7, 2) }, { type: 'dpad', name: 'pohled', ...at(12, 4, 4, 5) },
      { type: 'camera', name: 'kamera', ...at(3, 0, 9, 7) }, { type: 'room', name: 'mistnost', ...at(12, 0, 4, 4) }, { type: 'distance', name: 'dalkomer', ...at(0, 0, 3, 2) },
    ],
    code: start.replace('from sunfounder', 'from vilib import Vilib\nfrom sunfounder') + `otoceni = 0
naklon = 0
Vilib.camera_start(vflip=False, hflip=False)
Vilib.display(local=False, web=True)
` + begin + `while True:
    pohled = ovladac.get("pohled")
    if pohled:
        auto.set_dir_servo_angle(ovladac.get("volant") * 0.3)
        auto.forward(ovladac.get("plyn"))
        if pohled == "left":
            otoceni -= 3
        elif pohled == "right":
            otoceni += 3
        elif pohled == "forward":
            naklon += 3
        elif pohled == "backward":
            naklon -= 3
        otoceni = min(max(-90, otoceni), 90)
        naklon = min(max(-35, naklon), 65)
        auto.set_cam_pan_angle(otoceni)
        auto.set_cam_tilt_angle(naklon)
    ovladac.set("dalkomer", auto.get_distance())
    sleep(0.05)` },
  { id: 'klavesy', name: 'Klávesy', text: 'Kříž a tlačítko píšou klávesy, které program čte příkazem readkey().',
    items: [
      { type: 'dpad', name: 'jizda', via: 'keys', keys: wasd, ...at(0, 4, 4, 5) }, { type: 'button', name: 'stop', via: 'keys', keys: [' '], ...at(12, 6, 4, 3) }, { type: 'room', name: 'mistnost', ...at(4, 0, 8, 7) },
    ],
    code: `from picarx import Picarx
from readchar import readkey, key
auto = Picarx()
while True:
    klavesa = readkey()
    if klavesa == "w":
        auto.set_dir_servo_angle(0)
        auto.forward(30)
    elif klavesa == "s":
        auto.set_dir_servo_angle(0)
        auto.backward(30)
    elif klavesa == "a":
        auto.set_dir_servo_angle(-30)
        auto.forward(30)
    elif klavesa == "d":
        auto.set_dir_servo_angle(30)
        auto.forward(30)
    elif klavesa == key.SPACE:
        auto.stop()` },
]
export function layoutPad(id: string): Pad {
  let pad: Pad = { items: [] }
  // Fixed marks keep a project from the menu the same after every start.
  layouts.find(l => l.id === id)?.items.forEach((item, n) => { pad = put(pad, item.type, { ...item, id: id + n }) })
  return pad
}
// A first program for a controller that the student has put together: it reads every control and drives with the usual ones.
const variable = (name: string) => { const v = name.normalize('NFD').replace(/\p{M}/gu, '').replace(/\W+/g, '_').toLowerCase(); return !v || /^\d/.test(v) || /^(auto|ovladac|sleep|otoceni|naklon|if|in|is|or|and|not|for|def|del|while|else|elif|from|import|print|pass|try|except|finally|raise|assert|with|as|class|return|yield|async|await|lambda|global|nonlocal|break|continue|min|max|vilib|picarx|klavesa|readkey|key)$/.test(v) ? 'prvek_' + v : v }
const indent = (rows: string[]) => rows.map(r => '    ' + r)
type Step = { test: string, rows: string[] }
const branches = (list: Step[]) => list.flatMap(({ test, rows }, n) => [(n && !test ? 'else' : (n ? 'elif ' : 'if ') + test) + ':', ...indent(rows)])
const turn = (angle: number) => `auto.set_dir_servo_angle(${angle})`
const cameraSteps: [string, string][] = [['otoceni', '-= 3'], ['otoceni', '+= 3'], ['naklon', '+= 3'], ['naklon', '-= 3']]
const cameraMove = ['otoceni = min(max(-90, otoceni), 90)', 'naklon = min(max(-35, naklon), 65)', 'auto.set_cam_pan_angle(otoceni)', 'auto.set_cam_tilt_angle(naklon)']
const cameraStart = 'otoceni = 0\nnaklon = 0\n'
// A controller that types keys: the first cross drives, the next one looks around, the space bar stops.
function keyStarter(pad: Pad) {
  const crosses = pad.items.filter(i => isVector(i.type) && viaOf(i) === 'keys'), [first, second] = crosses, taken = new Set<string>()
  const steps: Step[] = [], key = (k: string) => 'klavesa == ' + keyText(k)
  const add = (k: string | undefined, rows: string[]) => { if (k && !taken.has(k)) { taken.add(k); steps.push({ test: key(k), rows }) } }
  if (first?.keys) { const [up, left, down, right] = first.keys; add(up, [turn(0), 'auto.forward(30)']); add(down, [turn(0), 'auto.backward(30)']); add(left, [turn(-30), 'auto.forward(30)']); add(right, [turn(30), 'auto.forward(30)']) }
  if (second?.keys) { const [up, left, down, right] = second.keys; [left, right, up, down].forEach((k, n) => add(k, [cameraSteps[n].join(' ')])) }
  if (first) add(' ', ['auto.stop()'])
  const others = pad.items.some(i => i.type === 'button' && viaOf(i) === 'keys' && !taken.has(i.keys?.[0] || ''))
  if (others || !steps.length) steps.push({ test: steps.length ? '' : 'klavesa', rows: ['print(klavesa)'] })
  const named = steps.some(s => s.test.includes('key.'))
  return 'from picarx import Picarx\nfrom readchar import readkey' + (named ? ', key' : '') + '\nauto = Picarx()\n' + (second ? cameraStart : '') + 'while True:\n'
    + indent(['klavesa = readkey()', ...branches(steps), ...second ? cameraMove : []]).join('\n')
}
export function starter(pad: Pad) {
  const controls = pad.items.filter(byName), names = new Map<string, string>()
  if (!controls.length && pad.items.some(i => isControl(i.type) && viaOf(i) === 'keys')) return keyStarter(pad)
  for (const i of controls) { let v = variable(i.name); while ([...names.values()].includes(v)) v += '_2'; names.set(i.id, v) }
  const v = (i: PadItem) => names.get(i.id)!, one = (type: PadType) => controls.find(i => i.type === type)
  const gas = one('throttle'), wheel = one('wheel'), distance = pad.items.find(i => i.type === 'distance')
  const free = controls.filter(i => isVector(i.type)), used = new Set<PadItem>(), rows: string[] = []
  const drive = (i: PadItem, ...lines: string[]) => { used.add(i); rows.push(...lines) }
  if (wheel) drive(wheel, `auto.set_dir_servo_angle(${v(wheel)} * 0.3)`)
  // The first stick or cross takes the part of the drive that is still missing. A single cross beside a throttle looks around.
  const driver = gas && (wheel || free.length === 1 && free[0].type === 'dpad') ? undefined : free.shift()
  if (driver?.type === 'joystick') drive(driver, ...!wheel ? [`auto.set_dir_servo_angle(${v(driver)}[0] * 0.3)`] : [], ...!gas ? [`auto.forward(${v(driver)}[1])`] : [])
  if (driver?.type === 'dpad') {
    const is = (way: string, ...lines: string[]): Step => ({ test: `${v(driver)} == "${way}"`, rows: lines }), go = gas ? [] : ['auto.forward(30)']
    drive(driver, ...branches([
      ...gas ? [] : [is('forward', ...wheel ? [] : [turn(0)], 'auto.forward(30)'), is('backward', ...wheel ? [] : [turn(0)], 'auto.backward(30)')],
      ...wheel ? [] : [is('left', turn(-30), ...go), is('right', turn(30), ...go)],
      { test: '', rows: [gas ? turn(0) : 'auto.stop()'] }]))
  }
  if (gas) drive(gas, `auto.forward(${v(gas)})`)
  const look = free.shift(), steps = look?.type === 'dpad'
  if (look && !steps) drive(look, `auto.set_cam_pan_angle(${v(look)}[0] * 0.9)`, `auto.set_cam_tilt_angle(${v(look)}[1] * 0.35)`)
  if (look && steps) drive(look, ...branches(['left', 'right', 'forward', 'backward'].map((way, n) => ({ test: `${v(look)} == "${way}"`, rows: [cameraSteps[n].join(' ')] }))), ...cameraMove)
  const guard = controls.find(i => isVector(i.type)) || controls.find(i => used.has(i)), rest = controls.filter(i => !used.has(i))
  // Until the controller connects, every value is None. A stick or a cross always has a value after that.
  const body = [...controls.map(i => `${v(i)} = ovladac.get("${i.name}")`),
    ...rows.length ? [`if ${v(guard!) + (isVector(guard!.type) ? '' : ' is not None')}:`, ...indent(rows)] : [],
    ...rest.length ? [`print(${rest.map(v).join(', ')})`] : [],
    ...distance ? [`ovladac.set("${distance.name}", auto.get_distance())`] : [], `sleep(${rest.length ? rows.length ? 0.1 : 0.2 : 0.05})`]
  return start + (steps ? cameraStart : '') + (pad.items.some(i => i.type === 'camera') ? 'Vilib.camera_start(vflip=False, hflip=False)\nVilib.display(local=False, web=True)\n' : '') + begin + 'while True:\n' + indent(body).join('\n')
}
// Whether the program moves anything, or only prints what it reads.
export const drives = (code: string) => /auto\.(forward|backward|set_)/.test(code)
export const programFor = (pad: Pad, id = '') => {
  const code = layouts.find(l => l.id === id)?.code || starter(pad)
  return id || !code.includes('Vilib.') ? code : code.replace('from sunfounder', 'from vilib import Vilib\nfrom sunfounder')
}
