import { extensions } from './extensions'
import { kit } from './kit'
import { onCar } from './platform'
import { sensors } from './sensors'

// The menu of blocks. A category follows a purpose, a section inside it one kind of part.
// Every command appears with each part that understands it, so the table names parts, not single blocks.
const sep = ' › '
export const own = 'Moje názvy', calls = 'Moje funkce', partsGroup = 'Připojení komponent', textGroup = 'Vstup a výpis textu'
type Branch = [name: string, color: string, subs?: string[]]
const start: Branch[] = [['Importy knihoven', '#52647a'], [partsGroup, '#087359']]
const basics: Branch[] = [['Proměnné a seznamy', '#ad3f61', [own]], ['Smyčky', '#ab1742'], ['Podmínky', '#7051bf'], ['Funkce', '#8751ad', [calls]],
  [textGroup, '#565a92'], ['Matematika', '#287c52'], ['Čas', '#b35c0c']]
const reading = ['Tlačítka a klávesnice', 'Prostředí', 'Vzdálenost a pohyb', 'Analogové vstupy']
const picoTree: Branch[] = [...start, ['Čtení', '#1165ab', reading],
  ['Ovládání', '#087759', ['LED', 'Výstupy', 'Displeje', 'Serva a motory', 'Bzučák', 'Wi-Fi']],
  ...basics, ['Další Python', '#52647a', ['Události a úlohy']]]
const carTree: Branch[] = [...start, ['Čtení', '#1165ab', ['Čidla auta', ...reading, 'Hodnoty z ovladače']],
  ['Ovládání', '#087759', ['Jízda', 'Gesta', 'Kalibrace auta', 'LED a výstupy', 'Displeje', 'Serva a motory', 'Bzučák', 'Wi-Fi a ovladač']],
  ['Kamera', '#14738e', ['Snímání a video', 'Natočení kamery', 'Rozpoznávání', 'AI a fotka']],
  ['Zvuk a řeč', '#a34c3b', ['Zvuky a hudba', 'Bzučák', 'Mluvení', 'Poslech']], ['Umělá inteligence', '#8751ad'],
  ...basics, ['Další Python', '#52647a', ['Události a úlohy', 'Soubory']]]
export const activeTree = () => (onCar() ? carTree : picoTree).map(([name, color, subs = []]) => ({ name, color, subs: subs.map(sub => name + sep + sub) }))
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
const section = (path: string, title: string, types?: string, rest: Partial<Section> = {}): Section =>
  ({ path: path.replace('/', sep), title, types: types?.split(' '), ...rest })
const list = (ids: string) => ids.split(' ')
const light = ['led', 'rgb'], buzz = ['buzz'], motors = ['motor'], switched = ['relay', 'pump']
const pwm = list('percent duty freq deinit')
const sensorSections = (prefix: string) => [
  ...['sht31', 'bme280', 'bh1750'].map(id => section('Čtení/Prostředí', sensors[id].model + ' · ' + sensors[id].title.toLowerCase(), prefix + id)),
  ...['vl53l0x', 'lis3dh'].map(id => section('Čtení/Vzdálenost a pohyb', sensors[id].model + ' · ' + sensors[id].title.toLowerCase(), prefix + id)),
]
const picoSections: Section[] = [
  section('Čtení', 'Sběrnice I²C', 'i2c'),
  section('Čtení/Tlačítka a klávesnice', 'Tlačítko, stisk joysticku', 'button', { uses: ['button', 'stick'] }),
  section('Čtení/Tlačítka a klávesnice', extensions.keypad.title, 'keypad'),
  section('Čtení/Prostředí', 'Grove DHT · teplota a vlhkost', 'climate'),
  section('Čtení/Vzdálenost a pohyb', 'Čidlo pohybu PIR', 'button', { uses: ['pir'] }),
  section('Čtení/Vzdálenost a pohyb', 'Grove ultrazvuk · vzdálenost', 'ranger'),
  ...sensorSections(''),
  section('Čtení/Analogové vstupy', 'Analogový vstup · potenciometr, fotorezistor, joystick, čidla', 'adc'),
  section('Ovládání/LED', 'LED · zapnout a vypnout', 'led', { uses: light }),
  section('Ovládání/LED', 'LED · jas přes PWM', 'pwm', { uses: light, only: pwm }),
  section('Ovládání/LED', extensions.strip.title, 'strip'),
  section('Ovládání/LED', kit.bar, 'bar'),
  section('Ovládání/Výstupy', 'Relé, čerpadlo a další · zapnout a vypnout', 'led', { uses: switched }),
  section('Ovládání/Výstupy', 'Čerpadlo a další · výkon přes PWM', 'pwm', { uses: switched, only: pwm }),
  section('Ovládání/Výstupy', kit.shift, 'shift'),
  section('Ovládání/Displeje', 'TM1637 · čtyři číslice', 'tm'),
  section('Ovládání/Displeje', kit.seven + ' · jedna číslice', 'seven'),
  section('Ovládání/Displeje', kit.lcd + ' · dva řádky textu', 'lcd'),
  section('Ovládání/Displeje', extensions.oled.title + ' · text a kreslení', 'oled'),
  section('Ovládání/Serva a motory', 'Servo', 'pwm', { uses: ['servo'], only: ['servoAngle', 'freq', 'duty', 'percent', 'deinit'] }),
  section('Ovládání/Serva a motory', 'DC motor · výkon přes PWM', 'pwm', { uses: motors, only: pwm }),
  section('Ovládání/Serva a motory', 'DC motor · zapnout, vypnout, směr', 'led', { uses: motors }),
  section('Ovládání/Serva a motory', 'Krokový motor 28BYJ-48', 'stepper'),
  section('Ovládání/Bzučák', 'Pasivní bzučák · tón přes PWM', 'pwm', { uses: buzz, only: ['freq', 'duty', 'percent', 'deinit'] }),
  section('Ovládání/Bzučák', 'Aktivní bzučák · zapnout a vypnout', 'led', { uses: buzz }),
  section('Ovládání/Wi-Fi', '', 'wifi_station'),
  section('Další Python/Události a úlohy', 'Tlačítko nebo čidlo pohybu', 'button', { only: ['on_press', 'on_release'] }),
  section('Další Python/Události a úlohy', 'Čidla v úlohách', 'sht31 bh1750', { only: ['asyncClimate', 'asyncLight'] }),
]
const hat = ' · Robot HAT'
const calibration = list('car_calSteer car_calPan car_calTilt car_calMotor car_calSpeed car_lineRef car_cliffRef')
const carReads = list('car_distance car_distance_raw car_gray car_line car_cliff car_lineRef car_cliffRef')
const buzzers = (path: string) => [
  section(path, 'Bzučák na digitálním výstupu', 'gout', { uses: buzz, proof: true }), section(path, 'Bzučák řízený výkonem', 'gpwm', { uses: buzz, proof: true }),
  section(path, 'Pasivní bzučák · tóny', 'gtone'), section(path, 'Aktivní bzučák · zapnout a vypnout', 'gbuzzer'), section(path, 'Bzučák' + hat, 'buzzer'),
]
const carSections: Section[] = [
  section('Čtení', 'Sběrnice I²C', undefined, { only: ['car_gscan'] }),
  section('Čtení/Čidla auta', 'Auto PiCar-X', 'car', { only: carReads }),
  section('Čtení/Čidla auta', 'Baterie', undefined, { only: ['car_battery'] }),
  section('Čtení/Tlačítka a klávesnice', 'Tlačítko', 'gbtn'),
  section('Čtení/Tlačítka a klávesnice', 'Vstup' + hat, 'in'),
  section('Čtení/Tlačítka a klávesnice', 'Klávesnice 4 × 4', 'gkey'),
  section('Čtení/Tlačítka a klávesnice', 'Klávesnice počítače', undefined, { only: ['car_key', 'car_keyName'] }),
  section('Čtení/Prostředí', 'Teploměr DHT · teplota a vlhkost', 'gdht'),
  section('Čtení/Vzdálenost a pohyb', 'Čidlo pohybu PIR', 'gpir'),
  section('Čtení/Vzdálenost a pohyb', 'Ultrazvuk Grove', 'granger'),
  section('Čtení/Vzdálenost a pohyb', 'Ultrazvuk' + hat, 'sonar'),
  section('Čtení/Vzdálenost a pohyb', 'Akcelerometr ADXL345' + hat, 'accel'),
  ...sensorSections('g'),
  section('Čtení/Analogové vstupy', 'Převodník MCP3008 · potenciometr, fotorezistor, joystick, čidla', 'gadc'),
  section('Čtení/Analogové vstupy', 'Analogový vstup' + hat, 'adc'),
  section('Čtení/Hodnoty z ovladače', 'Dálkový ovladač', 'remote', { only: ['car_remoteGet'] }),
  section('Čtení/Hodnoty z ovladače', 'Přepočet', undefined, { only: ['car_mapping'] }),
  section('Ovládání/Jízda', 'Auto PiCar-X', 'car', { only: list('car_forward car_backward car_stop car_steer car_motorSpeed car_power car_reset car_close') }),
  section('Ovládání/Gesta', 'Auto PiCar-X', 'car', { only: ['car_gesture'] }),
  section('Ovládání/Gesta', 'Fronta pohybů', 'flow'),
  section('Ovládání/Kalibrace auta', 'Auto PiCar-X', 'car', { only: calibration }),
  section('Ovládání/Kalibrace auta', 'Deska Robot HAT', undefined, { only: ['car_resetMcu'] }),
  section('Ovládání/LED a výstupy', 'LED', 'gled'),
  section('Ovládání/LED a výstupy', 'Stmívaná LED a řízení výkonu', 'gpwm', { uses: [...light, ...switched] }),
  section('Ovládání/LED a výstupy', 'Barevná LED', 'grgb'),
  section('Ovládání/LED a výstupy', 'LED sloupec', 'gbar'),
  section('Ovládání/LED a výstupy', 'LED pásek WS2812B', 'gstrip'),
  section('Ovládání/LED a výstupy', 'Digitální výstup · relé, čerpadlo, LED přes tranzistor', 'gout', { uses: [...light, ...switched] }),
  section('Ovládání/LED a výstupy', 'Registr 74HC595', 'gshift'),
  section('Ovládání/LED a výstupy', 'LED na desce Robot HAT', 'led'),
  section('Ovládání/LED a výstupy', 'Výstup' + hat, 'out'),
  section('Ovládání/LED a výstupy', 'PWM' + hat, 'pwm'),
  section('Ovládání/LED a výstupy', 'RGB LED' + hat, 'rgb'),
  section('Ovládání/Displeje', 'TM1637 · čtyři číslice', 'gtm'),
  section('Ovládání/Displeje', 'Sedmisegment · jedna číslice', 'gseven'),
  section('Ovládání/Displeje', 'Grove LCD · dva řádky textu', 'glcd'),
  section('Ovládání/Displeje', 'OLED · text a kreslení', 'goled'),
  section('Ovládání/Serva a motory', 'Servo na GPIO', 'gservo'),
  section('Ovládání/Serva a motory', 'Servo řízené výkonem', 'gpwm', { uses: ['servo'], proof: true }),
  section('Ovládání/Serva a motory', 'DC motor · řízení výkonu', 'gpwm', { uses: motors }),
  section('Ovládání/Serva a motory', 'DC motor · zapnout, vypnout, směr', 'gout', { uses: motors }),
  section('Ovládání/Serva a motory', 'Krokový motor', 'gstep'),
  section('Ovládání/Serva a motory', 'Servo' + hat, 'servo'),
  section('Ovládání/Serva a motory', 'Motor' + hat, 'motor'),
  ...buzzers('Ovládání/Bzučák'),
  section('Ovládání/Wi-Fi a ovladač', 'Dálkový ovladač', 'remote', { not: ['car_remoteGet'] }),
  section('Ovládání/Wi-Fi a ovladač', 'Síť', undefined, { only: ['car_ip'] }),
  section('Kamera/Natočení kamery', 'Auto PiCar-X', 'car', { only: ['car_pan', 'car_tilt'] }),
  section('Zvuk a řeč/Zvuky a hudba', 'Přehrávač', 'music'),
  section('Zvuk a řeč/Zvuky a hudba', 'Reproduktor auta', undefined, { only: ['car_volume', 'car_speakerOn', 'car_speakerOff'] }),
  ...buzzers('Zvuk a řeč/Bzučák'),
  section('Zvuk a řeč/Mluvení', 'Hlas', 'tts'),
  section('Zvuk a řeč/Poslech', 'Poslech', 'stt'),
  section('Umělá inteligence', 'Jazykový model', 'llm'),
  section('Umělá inteligence', 'Hlasový asistent', 'assistant'),
  section('Kamera/AI a fotka', 'Jazykový model', 'llm', { only: ['car_askImage', 'car_askImageStream'] }),
  section(textGroup, '', undefined, { only: ['car_inputText', 'car_lower'] }),
  section('Další Python/Události a úlohy', 'Tlačítko a čidlo pohybu', 'gbtn gpir', { only: ['car_gonPress', 'car_gonRelease', 'car_gonMotion'] }),
  section('Další Python/Události a úlohy', 'Čekání a souběžné funkce', undefined, { only: ['car_gpause', 'car_thread'] }),
]
export const activeSections = () => onCar() ? carSections : picoSections
// Categories of single commands in the library that have another place in the menu.
const moved: Record<string, string> = {
  'Výpis a text': textGroup, 'Události a úlohy': 'Další Python' + sep + 'Události a úlohy', 'Wi-Fi': 'Ovládání' + sep + 'Wi-Fi',
  Soubory: 'Další Python' + sep + 'Soubory', Kamera: 'Kamera' + sep + 'Snímání a video', Rozpoznávání: 'Kamera' + sep + 'Rozpoznávání',
}
// Blocks that make sense in one more category.
const twins: Record<string, string> = { condition: 'Smyčky', choice: 'Proměnné a seznamy', car_thread: 'Funkce', car_remoteVideo: 'Kamera' + sep + 'Snímání a video' }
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
  if (!home) found.push({ path: moved[raw] || raw, title: '', order: -1 })
  if (twins[command]) found.push({ path: twins[command], title: twins[command] === 'Smyčky' ? 'Podmínka smyčky' : '', order: 1000 })
  return found
}
// The order that reads best inside a section, for example the tone before the volume.
export const rankIn = (order: number, command: string) => activeSections()[order]?.only?.indexOf(command) ?? -1
