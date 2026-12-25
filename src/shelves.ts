import { extensions } from './extensions'
import { kit } from './kit'
import { categoryNames, type CategoryId } from './names'
import { onCar } from './platform'
import { sensors } from './sensors'

// The menu of blocks. A category follows a purpose, a section inside it one kind of part.
// Every command appears with each part that understands it, so the table names parts, not single blocks.
const sep = ' › '
type Branch = [id: CategoryId, color: string, subs?: CategoryId[]]
const start: Branch[] = [['imports', '#52647a'], ['parts', '#087359']]
const basics: Branch[] = [['variables', '#ad3f61', ['ownNames']], ['loops', '#ab1742'], ['conditions', '#7051bf'], ['functions', '#8751ad', ['ownCalls']],
  ['text', '#565a92'], ['math', '#287c52'], ['time', '#b35c0c']]
const reading: CategoryId[] = ['buttons', 'environment', 'distance', 'analog']
const picoTree: Branch[] = [...start, ['read', '#1165ab', reading],
  ['control', '#087759', ['led', 'outputs', 'displays', 'motors', 'buzzers', 'wifi']],
  ...basics, ['python', '#52647a', ['events']], ['library', '#8a5a00']]
const carTree: Branch[] = [...start, ['read', '#1165ab', ['carSensors', ...reading, 'padValues']],
  ['control', '#087759', ['drive', 'gestures', 'calibration', 'lights', 'displays', 'motors', 'buzzers', 'wifiPad']],
  ['camera', '#14738e', ['shooting', 'cameraTurn', 'recognition', 'cameraAi']],
  ['sound', '#a34c3b', ['music', 'soundBuzzers', 'speech', 'listening']], ['ai', '#8751ad'],
  ...basics, ['python', '#52647a', ['events', 'files']], ['library', '#8a5a00']]
const above = new Map([...picoTree, ...carTree].flatMap(([id, , subs = []]) => subs.map(sub => [sub, id] as const)))
/** The path of a category, it is also what the student reads. */
export function pathOf(id: CategoryId): string {
  const parent = above.get(id), { name } = categoryNames[id]
  return parent ? categoryNames[parent].name + sep + name : name
}
export const partsGroup = pathOf('parts'), textGroup = pathOf('text'), libraryGroup = pathOf('library')
/** A category that the student made in the library. */
export const libraryPath = (category: string) => category ? libraryGroup + sep + category : libraryGroup
export const activeTree = () => (onCar() ? carTree : picoTree).map(([id, color, subs = []]) => ({ name: pathOf(id), color, subs: subs.map(pathOf) }))
// What the student hid in this project: c: a category, b: a block, l: a category of the library, i: its item.
// Names without a prefix are parts, for example led.
export const hiddenParts = (hidden: Set<string>) => new Set([...hidden].filter(key => !/^[cbli]:/.test(key)))
export function hiddenPaths(hidden: Set<string>) {
  return (onCar() ? carTree : picoTree).flatMap(([id, , subs = []]) => [id, ...subs]).filter(id => hidden.has('c:' + id)).map(pathOf)
    .concat([...hidden].filter(key => key.startsWith('l:')).map(key => libraryPath(key.slice(2))))
}
export const activeIds = () => (onCar() ? carTree : picoTree).flatMap(([id, , subs = []]) => [[id, undefined] as const, ...subs.map(sub => [sub, id] as const)])
export const shortName = (path: string) => path.split(sep).at(-1)!
export const within = (path: string, group: string) => path === group || path.startsWith(group + sep)

type Section = {
  path: string, title: string
  // Kinds of named objects. Without them the commands work alone.
  types?: string[]
  // Parts in the circuit that belong here, when one kind of pin drives many of them.
  uses?: string[]
  only?: string[], not?: string[]
  // An unusual way to drive the part, offered only when the wiring confirms it.
  proof?: boolean
}
const section = (id: CategoryId, title: string, types?: string, rest: Partial<Section> = {}): Section =>
  ({ path: pathOf(id), title, types: types?.split(' '), ...rest })
const list = (ids: string) => ids.split(' ')
const light = ['led', 'rgb'], buzz = ['buzz'], motors = ['motor'], switched = ['relay', 'pump']
const pwm = list('percent duty freq deinit')
const sensorSections = (prefix: string) => [
  ...['sht31', 'bme280', 'bh1750'].map(id => section('environment', sensors[id].model + ' · ' + sensors[id].title.toLowerCase(), prefix + id)),
  ...['vl53l0x', 'lis3dh'].map(id => section('distance', sensors[id].model + ' · ' + sensors[id].title.toLowerCase(), prefix + id)),
]
const picoSections: Section[] = [
  section('read', 'Sběrnice I²C', 'i2c'),
  section('buttons', 'Tlačítko, stisk joysticku', 'button', { uses: ['button', 'stick'] }),
  section('buttons', extensions.keypad.title, 'keypad'),
  section('environment', 'Grove DHT · teplota a vlhkost', 'climate'),
  section('distance', 'Čidlo pohybu PIR', 'button', { uses: ['pir'] }),
  section('distance', 'Grove ultrazvuk · vzdálenost', 'ranger'),
  ...sensorSections(''),
  section('analog', 'Analogový vstup · potenciometr, fotorezistor, joystick, čidla', 'adc'),
  section('led', 'LED · zapnout a vypnout', 'led', { uses: light }),
  section('led', 'LED · jas přes PWM', 'pwm', { uses: light, only: pwm }),
  section('led', extensions.strip.title, 'strip'),
  section('led', kit.bar, 'bar'),
  section('outputs', 'Relé, čerpadlo a další · zapnout a vypnout', 'led', { uses: switched }),
  section('outputs', 'Čerpadlo a další · výkon přes PWM', 'pwm', { uses: switched, only: pwm }),
  section('outputs', kit.shift, 'shift'),
  section('displays', 'TM1637 · čtyři číslice', 'tm'),
  section('displays', kit.seven + ' · jedna číslice', 'seven'),
  section('displays', kit.lcd + ' · dva řádky textu', 'lcd'),
  section('displays', extensions.oled.title + ' · text a kreslení', 'oled'),
  section('motors', 'Servo', 'pwm', { uses: ['servo'], only: ['servoAngle', 'freq', 'duty', 'percent', 'deinit'] }),
  section('motors', 'DC motor · výkon přes PWM', 'pwm', { uses: motors, only: pwm }),
  section('motors', 'DC motor · zapnout, vypnout, směr', 'led', { uses: motors }),
  section('motors', 'Krokový motor 28BYJ-48', 'stepper'),
  section('buzzers', 'Pasivní bzučák · tón přes PWM', 'pwm', { uses: buzz, only: ['freq', 'duty', 'percent', 'deinit'] }),
  section('buzzers', 'Aktivní bzučák · zapnout a vypnout', 'led', { uses: buzz }),
  section('wifi', '', 'wifi_station'),
  section('events', 'Tlačítko nebo čidlo pohybu', 'button', { only: ['on_press', 'on_release'] }),
  section('events', 'Čidla v úlohách', 'sht31 bh1750', { only: ['asyncClimate', 'asyncLight'] }),
]
const hat = ' · Robot HAT'
const calibration = list('car_calSteer car_calPan car_calTilt car_calMotor car_calSpeed car_lineRef car_cliffRef')
const carReads = list('car_distance car_distance_raw car_gray car_line car_cliff car_lineRef car_cliffRef')
const buzzersIn = (path: CategoryId) => [
  section(path, 'Bzučák na digitálním výstupu', 'gout', { uses: buzz, proof: true }), section(path, 'Bzučák řízený výkonem', 'gpwm', { uses: buzz, proof: true }),
  section(path, 'Pasivní bzučák · tóny', 'gtone'), section(path, 'Aktivní bzučák · zapnout a vypnout', 'gbuzzer'), section(path, 'Bzučák' + hat, 'buzzer'),
]
const carSections: Section[] = [
  section('read', 'Sběrnice I²C', undefined, { only: ['car_gscan'] }),
  section('carSensors', 'Auto PiCar-X', 'car', { only: carReads }),
  section('carSensors', 'Baterie', undefined, { only: ['car_battery'] }),
  section('buttons', 'Tlačítko', 'gbtn'),
  section('buttons', 'Vstup' + hat, 'in'),
  section('buttons', 'Klávesnice 4 × 4', 'gkey'),
  section('buttons', 'Klávesnice počítače', undefined, { only: ['car_key', 'car_keyName'] }),
  section('environment', 'Teploměr DHT · teplota a vlhkost', 'gdht'),
  section('distance', 'Čidlo pohybu PIR', 'gpir'),
  section('distance', 'Ultrazvuk Grove', 'granger'),
  section('distance', 'Ultrazvuk' + hat, 'sonar'),
  section('distance', 'Akcelerometr ADXL345' + hat, 'accel'),
  ...sensorSections('g'),
  section('analog', 'Převodník MCP3008 · potenciometr, fotorezistor, joystick, čidla', 'gadc'),
  section('analog', 'Analogový vstup' + hat, 'adc'),
  section('padValues', 'Dálkový ovladač', 'remote', { only: ['car_remoteGet'] }),
  section('padValues', 'Přepočet', undefined, { only: ['car_mapping'] }),
  section('drive', 'Auto PiCar-X', 'car', { only: list('car_forward car_backward car_stop car_steerSide car_steer car_motorSpeed car_power car_reset car_close') }),
  section('gestures', 'Auto PiCar-X', 'car', { only: ['car_gesture'] }),
  section('gestures', 'Fronta pohybů', 'flow'),
  section('calibration', 'Auto PiCar-X', 'car', { only: calibration }),
  section('calibration', 'Deska Robot HAT', undefined, { only: ['car_resetMcu'] }),
  section('lights', 'LED', 'gled'),
  section('lights', 'Stmívaná LED a řízení výkonu', 'gpwm', { uses: [...light, ...switched] }),
  section('lights', 'Barevná LED', 'grgb'),
  section('lights', 'LED sloupec', 'gbar'),
  section('lights', 'LED pásek WS2812B', 'gstrip'),
  section('lights', 'Digitální výstup · relé, čerpadlo, LED přes tranzistor', 'gout', { uses: [...light, ...switched] }),
  section('lights', 'Registr 74HC595', 'gshift'),
  section('lights', 'LED na desce Robot HAT', 'led'),
  section('lights', 'Výstup' + hat, 'out'),
  section('lights', 'PWM' + hat, 'pwm'),
  section('lights', 'RGB LED' + hat, 'rgb'),
  section('displays', 'TM1637 · čtyři číslice', 'gtm'),
  section('displays', 'Sedmisegment · jedna číslice', 'gseven'),
  section('displays', 'Grove LCD · dva řádky textu', 'glcd'),
  section('displays', 'OLED · text a kreslení', 'goled'),
  section('motors', 'Servo na GPIO', 'gservo'),
  section('motors', 'Servo řízené výkonem', 'gpwm', { uses: ['servo'], proof: true }),
  section('motors', 'DC motor · řízení výkonu', 'gpwm', { uses: motors }),
  section('motors', 'DC motor · zapnout, vypnout, směr', 'gout', { uses: motors }),
  section('motors', 'Krokový motor', 'gstep'),
  section('motors', 'Servo' + hat, 'servo'),
  section('motors', 'Motor' + hat, 'motor'),
  ...buzzersIn('buzzers'),
  section('wifiPad', 'Dálkový ovladač', 'remote', { not: ['car_remoteGet'] }),
  section('wifiPad', 'Síť', undefined, { only: ['car_ip'] }),
  section('cameraTurn', 'Auto PiCar-X', 'car', { only: ['car_pan', 'car_tilt'] }),
  section('music', 'Přehrávač', 'music'),
  section('music', 'Reproduktor auta', undefined, { only: ['car_volume', 'car_speakerOn', 'car_speakerOff'] }),
  ...buzzersIn('soundBuzzers'),
  section('speech', 'Hlas', 'tts'),
  section('listening', 'Poslech', 'stt'),
  section('ai', 'Jazykový model', 'llm'),
  section('ai', 'Hlasový asistent', 'assistant'),
  section('cameraAi', 'Jazykový model', 'llm', { only: ['car_askImage', 'car_askImageStream'] }),
  section('text', '', undefined, { only: ['car_inputText', 'car_lower'] }),
  section('events', 'Tlačítko a čidlo pohybu', 'gbtn gpir', { only: ['car_gonPress', 'car_gonRelease', 'car_gonMotion'] }),
  section('events', 'Čekání a souběžné funkce', undefined, { only: ['car_gpause', 'car_thread'] }),
]
export const activeSections = () => onCar() ? carSections : picoSections
// The library sorts commands into groups of its own, this is where the menu shows them.
const homes: Record<string, CategoryId> = {
  'Importy knihoven': 'imports', 'Připojení komponent': 'parts', 'Proměnné a seznamy': 'variables', 'Moje názvy': 'ownNames', 'Moje funkce': 'ownCalls',
  Smyčky: 'loops', Podmínky: 'conditions', Funkce: 'functions', 'Výpis a text': 'text', Matematika: 'math', Čas: 'time', 'Další Python': 'python',
  'Události a úlohy': 'events', 'Wi-Fi': 'wifi', Soubory: 'files', Kamera: 'shooting', Rozpoznávání: 'recognition', 'Umělá inteligence': 'ai',
}
// Blocks that make sense in one more category.
const twins: Record<string, CategoryId> = { condition: 'loops', choice: 'variables', global: 'variables', car_thread: 'functions', car_remoteVideo: 'shooting' }
// Headings among the blocks that create a part.
const makers: [string, string][] = [
  ['Vývody desky', 'led button adc pwm i2c'],
  ['Světla a výstupy', 'bar strip shift gled gpwm grgb gout gbar gstrip gshift'], ['Displeje', 'tm seven lcd oled gtm gseven glcd goled'],
  ['Motory', 'stepper gservo gstep'], ['Bzučáky', 'gtone gbuzzer'], ['Tlačítka', 'keypad gbtn gkey'],
  ['Čidla', 'climate ranger device ' + Object.keys(sensors).flatMap(id => [id, 'g' + id]).join(' ') + ' gpir gadc gdht granger'],
  ['Wi-Fi', 'wifi_station'],
]
const carMakers: [string, string][] = [['Auto', 'car flow remote'], ...makers.slice(1, -1), ['Zvuk, řeč a umělá inteligence', 'music tts stt llm assistant'],
  ['Deska Robot HAT', 'out in led adc pwm servo motor sonar rgb buzzer accel']]
export function makerTitle(type: string) {
  const all = onCar() ? carMakers : makers
  const order = all.findIndex(([, types]) => types.split(' ').includes(type))
  return { title: all[order]?.[0] || '', order }
}
export type Place = { path: string, title: string, order: number }
export type Named = { id?: string, type: string, parts?: string[] }
// Parts that the wiring found, but only when they decide between sections.
const fits = (s: Section, item: Named) => {
  const known = item.parts?.filter(part => activeSections().some(x => x.types?.includes(item.type) && x.uses?.includes(part)))
  if (s.proof && !known?.length) return false
  return !s.uses || !known?.length || known.some(part => s.uses!.includes(part))
}
/** Places of a command. The names limit them to parts that the program really has. */
export function places(command: string, types: string[], raw: string, names?: Named[], hides = (_type: string) => false): Place[] {
  let home = false
  const found = activeSections().flatMap((s, order) => {
    if (s.types ? !s.types.some(t => types.includes(t)) : !s.only?.includes(command)) return []
    if (s.only && !s.only.includes(command) || s.not?.includes(command)) return []
    home = true
    if (s.types?.every(hides) || !names && s.proof) return []
    if (names && s.types && !names.some(item => types.includes(item.type) && s.types!.includes(item.type) && fits(s, item))) return []
    return [{ path: s.path, title: s.title, order }]
  })
  if (!home) found.push({ path: homes[raw] ? pathOf(homes[raw]) : raw, title: '', order: -1 })
  if (twins[command]) found.push({ path: pathOf(twins[command]), title: twins[command] === 'loops' ? 'Podmínka smyčky' : '', order: 1000 })
  return found
}
// The order that reads best inside a section, for example the tone before the volume.
export const rankIn = (order: number, command: string) => activeSections()[order]?.only?.indexOf(command) ?? -1
