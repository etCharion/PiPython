import type { Command, Option } from './picar'
import { hatPins, piGpio } from './piBoard'
// Commands of the gpiozero library, which is a part of Raspberry Pi OS.
// https://gpiozero.readthedocs.io
export const gpioGroup = 'Vývody GPIO'
const parts = 'Komponenty'
const pins: Option[] = piGpio.map(n => ['GPIO' + n, String(n)])
export const gpioCommands: Command[] = []
const define = (id: string, group: string, title: string, pattern: string, args: Command['args'], defaults: string[], help: string, more: Partial<Command> = {}) =>
  gpioCommands.push({ id: 'car_g' + id, group, title, pattern, args, defaults, help, ...more })

define('led', parts, '@ = LED na @', '@ = LED(@)', ['=', pins], ['led', '17'],
  'LED zapojená přes rezistor na vývod GPIO. Číslo znamená GPIO, ne pořadí vývodu na desce.', { makes: 'gled', words: 'dioda světlo gpiozero' })
define('pwmled', parts, '@ = stmívaná LED na @', '@ = PWMLED(@)', ['=', pins], ['lampa', '18'],
  'LED, které můžeš nastavit jas od 0 do 1.', { makes: 'gpwm', words: 'dioda jas PWM stmívač gpiozero' })
define('rgb', parts, '@ = RGB LED červená @ zelená @ modrá @', '@ = RGBLED(red=@, green=@, blue=@)', ['=', pins, pins, pins], ['duha', '16', '20', '21'],
  'Barevná LED se společnou katodou. Každá barva má vlastní rezistor a vlastní vývod GPIO.', { makes: 'grgb', words: 'dioda barva gpiozero' })
define('button', parts, '@ = tlačítko na @', '@ = Button(@)', ['=', pins], ['tlacitko', '6'],
  'Tlačítko mezi vývodem GPIO a zemí. Vnitřní rezistor drží v klidu jedničku, stisk ji stáhne na nulu.', { makes: 'gbtn', words: 'spínač stisk vstup gpiozero' })
define('buttonHigh', parts, '@ = tlačítko na @ proti 3V3', '@ = Button(@, pull_up=False)', ['=', pins], ['spinac', '5'],
  'Tlačítko mezi vývodem GPIO a napájením 3V3. Vnitřní rezistor drží v klidu nulu.', { makes: 'gbtn', words: 'spínač stisk vstup pull_down gpiozero' })
define('pir', parts, '@ = čidlo pohybu na @', '@ = MotionSensor(@)', ['=', pins], ['pohyb', '4'],
  'Čidlo PIR, které pozná pohyb člověka. Po zapnutí se asi minutu ustaluje.', { makes: 'gpir', words: 'PIR alarm gpiozero' })
define('out', parts, '@ = digitální výstup na @', '@ = DigitalOutputDevice(@)', ['=', pins], ['rele', '26'],
  'Zapíná a vypíná modul, například relé nebo spínač motoru.', { makes: 'gout', words: 'relé tranzistor motor gpiozero' })
define('power', parts, '@ = řízení výkonu na @', '@ = PWMOutputDevice(@)', ['=', pins], ['vykon', '13'],
  'Rychlým spínáním řídí výkon od 0 do 1. Hodí se pro motor za spínacím modulem.', { makes: 'gpwm', words: 'PWM motor čerpadlo rychlost gpiozero' })
define('buzzer', parts, '@ = aktivní bzučák na @', '@ = Buzzer(@)', ['=', pins], ['pipak', '19'],
  'Aktivní bzučák pípá sám, jakmile dostane napětí. Pro melodii použij pasivní bzučák.', { makes: 'gbuzzer', words: 'pípání zvuk gpiozero' })
define('tone', parts, '@ = pasivní bzučák na @', '@ = TonalBuzzer(@, octaves=3)', ['=', pins], ['pistala', '12'],
  'Pasivní bzučák hraje tóny od 55 do 3520 Hz.', { makes: 'gtone', words: 'piezo tón melodie zvuk gpiozero' })
define('tone1', parts, '@ = pasivní bzučák na @ (jedna oktáva)', '@ = TonalBuzzer(@)', ['=', pins], ['pistala', '12'],
  'Pasivní bzučák s tóny od 220 do 880 Hz.', { makes: 'gtone', alt: true })
define('servo', parts, '@ = servo na vývodu @', '@ = AngularServo(@)', ['=', pins], ['paka', '25'],
  'Servo s úhlem −90 až 90 stupňů. Napájej ho z vlastního zdroje 5 V a spoj země.', { makes: 'gservo', words: 'motor úhel gpiozero' })

define('blink', gpioGroup, '@ blikej svítí @ s nesvítí @ s', '@.blink(on_time=@, off_time=@)', ['#gled|gout|gpwm|grgb|gbuzzer', 'Number', 'Number'], ['led', '0.5', '0.5'],
  'Bliká na pozadí a program hned pokračuje. Blikání ukončí blok zapni nebo vypni a také konec programu.', { words: 'blikání svítit LED pípej' })
define('blink0', gpioGroup, '@ blikej', '@.blink()', ['#gled|gout|gpwm|grgb|gbuzzer'], ['led'], 'Bliká na pozadí, sekundu svítí a sekundu nesvítí.', { alt: true })
define('pulse', gpioGroup, '@ plynule pulzuj', '@.pulse()', ['#gpwm|grgb'], ['lampa'], 'Plynule rozsvěcí a zhasíná na pozadí, dokud nenastavíš jiný stav.', { words: 'dýchání jas LED' })
define('value', gpioGroup, '@ nastav na @', '@.value = @', ['#gpwm|gled|gout', 'Number'], ['lampa', '0.5'],
  'Číslo od 0 do 1. Nula je vypnuto, 0.5 poloviční výkon a 1 plný výkon.', { words: 'jas stmívání výkon rychlost PWM', limits: { 1: [0, 1] } })
define('color', gpioGroup, '@ barva červená @ zelená @ modrá @', '@.color = (@, @, @)', ['#grgb', 'Number', 'Number', 'Number'], ['duha', '1', '0.5', '0'],
  'Namíchá barvu. Každá složka je číslo od 0 do 1.', { words: 'RGB LED svítit míchání', limits: { 1: [0, 1], 2: [0, 1], 3: [0, 1] } })
define('play', gpioGroup, '@ hraj tón @ Hz', '@.play(@)', ['#gtone', 'Any'], ['pistala', '440'],
  'Tón zní, dokud ho nezastavíš nebo nezahraješ jiný. Místo čísla můžeš napsat název noty, například "A4".', { words: 'melodie nota frekvence bzučák', limits: { 1: [55, 3520] } })
define('angle', gpioGroup, '@ natoč na @ °', '@.angle = @', ['#gservo', 'Number'], ['paka', '0'], 'Úhel serva od −90 do 90 stupňů.', { words: 'servo otoč', limits: { 1: [-90, 90] } })
define('waitPress', gpioGroup, '@ počkej na stisk', '@.wait_for_press()', ['#gbtn'], ['tlacitko'], 'Program pokračuje, až někdo tlačítko stiskne.', { words: 'tlačítko čekej' })
define('waitRelease', gpioGroup, '@ počkej na uvolnění', '@.wait_for_release()', ['#gbtn'], ['tlacitko'], 'Program pokračuje, až někdo tlačítko pustí.', { words: 'tlačítko čekej pustit' })
define('waitMotion', gpioGroup, '@ počkej na pohyb', '@.wait_for_motion()', ['#gpir'], ['pohyb'], 'Program pokračuje, až čidlo zachytí pohyb.', { words: 'PIR čekej alarm' })
define('onPress', gpioGroup, '@ při stisku zavolej @', '@.when_pressed = @', ['#gbtn', 'Function'], ['tlacitko', 'moje_funkce'],
  'Napiš jméno funkce bez závorek. Funkce se spustí při každém stisku. Na konec programu dej blok čekej na události.', { words: 'událost tlačítko reakce' })
define('onRelease', gpioGroup, '@ při uvolnění zavolej @', '@.when_released = @', ['#gbtn', 'Function'], ['tlacitko', 'moje_funkce'],
  'Napiš jméno funkce bez závorek. Funkce se spustí, když tlačítko pustíš.', { words: 'událost tlačítko reakce' })
define('onMotion', gpioGroup, '@ při pohybu zavolej @', '@.when_motion = @', ['#gpir', 'Function'], ['pohyb', 'moje_funkce'],
  'Napiš jméno funkce bez závorek. Funkce se spustí, když čidlo zachytí pohyb.', { words: 'událost PIR alarm reakce' })
define('pause', gpioGroup, 'čekej na události', 'pause()', [], [], 'Program poběží dál a čeká na tlačítka a čidla, dokud ho nezastavíš. Patří na konec.', { words: 'pause konec běž dál' })
define('pressed', gpioGroup, '@ je stisknuté', '@.is_pressed', ['#gbtn'], ['tlacitko'], 'True, když je tlačítko stisknuté.', { output: 'Boolean', words: 'stisk tlačítko stav' })
define('motion', gpioGroup, '@ vidí pohyb', '@.motion_detected', ['#gpir'], ['pohyb'], 'True, když čidlo zachytí pohyb.', { output: 'Boolean', words: 'PIR stav alarm' })
define('lit', gpioGroup, '@ svítí', '@.is_lit', ['#gled|gpwm|grgb'], ['led'], 'True, když LED svítí.', { output: 'Boolean', words: 'LED stav' })
define('read', gpioGroup, '@ hodnota', '@.value', ['#gpwm|gled|gout|gbtn'], ['lampa'], 'Přečte nastavenou hodnotu. U tlačítka je 1 při stisku a 0 v klidu.', { output: 'Number', words: 'stav přečti jas' })

export const gpioLabels = {
  gled: 'LED', gpwm: 'stmívaná LED a výkon', grgb: 'barevná LED', gbtn: 'tlačítko', gpir: 'čidlo pohybu', gout: 'digitální výstup', gbuzzer: 'aktivní bzučák', gtone: 'pasivní bzučák', gservo: 'servo na GPIO',
}
export const gpioNames = ['LED', 'PWMLED', 'RGBLED', 'Button', 'MotionSensor', 'DigitalOutputDevice', 'PWMOutputDevice', 'Buzzer', 'TonalBuzzer', 'AngularServo']

// Every part that a program creates on the pins, with the numbers of the pins. Pins counted at run time stay undefined.
const counts: Record<string, number> = { RGBLED: 3, Motor: 2, PhaseEnableMotor: 2, DistanceSensor: 2, Servo: 1, DigitalInputDevice: 1, LineSensor: 1, ...Object.fromEntries(gpioNames.filter(n => n !== 'RGBLED').map(n => [n, 1])) }
const pinArgs = /^(pin|red|green|blue|forward|backward|phase|enable|echo|trigger)\s*=(?!=)\s*/
const call = new RegExp('(?<![\\w])(' + Object.keys(counts).join('|') + ')\\(((?:[^()\\n]|\\([^()\\n]*\\))*)\\)', 'g')
export type GpioUse = { type: string, pins: (number | undefined)[], args: string, row: number }
const known = new Map<string, GpioUse[]>()
export function gpioUses(code: string): GpioUse[] {
  const cached = known.get(code)
  if (cached) return cached
  const rows = code.split('\n').map(s => s.replace(/("[^"]*"|'[^']*')|#.*/g, (_, text) => text || '')), all = rows.join('\n'), found: GpioUse[] = []
  const number = (v: string, deep = 0): number | undefined => {
    const direct = v.match(/^(?:["'](?:GPIO|BCM))?(\d+)["']?$/i)?.[1]
    if (direct) return Number(direct)
    if (!/^[A-Za-z_]\w*$/.test(v) || deep > 2) return
    const set = [...all.matchAll(new RegExp('^\\s*' + v + '\\s*=(?!=)\\s*(.+?)\\s*$', 'gm'))]
    return set.length === 1 ? number(set[0][1], deep + 1) : undefined
  }
  rows.forEach((text, row) => {
    for (const [, type, args] of text.matchAll(call)) {
      if (new RegExp('\\b(class|def)\\s+' + type + '\\b').test(all)) continue
      const list = args.split(/,(?![^(]*\))/).map(s => s.trim()).filter(Boolean)
      const named = list.filter(s => pinArgs.test(s)).map(s => s.replace(pinArgs, ''))
      const values = [...list.filter(s => !/^\w+\s*=(?!=)/.test(s)), ...named].slice(0, counts[type])
      // The Robot HAT has parts of the same names, it calls its pins D0 or P5.
      if (!values.length || values.some(v => /^["'](?!GPIO|BCM|BOARD|J8)/i.test(v) || /^(PWM|Pin)\(/.test(v))) continue
      found.push({ type, pins: values.map(v => number(v)), args, row: row + 1 })
    }
  })
  if (known.size > 20) known.clear()
  known.set(code, found)
  return found
}
export function gpioPinsUsed(code: string) {
  const pins = new Set<number>()
  let unknown = false
  for (const use of gpioUses(code)) for (const n of use.pins) if (n === undefined) unknown = true; else pins.add(n)
  for (const m of code.replace(/#.*$/gm, '').matchAll(/\b(?:Pin|LED)\(\s*(?:["'](D\d+|USER|LED)["']|(\d+))/g)) {
    const n = m[1] ? hatPins[m[1]] : Number(m[2])
    if (n !== undefined) pins.add(n)
  }
  if (/\b(RPi|lgpio|pigpio|gpiod|spidev|smbus2?)\b/.test(code)) unknown = true
  return { pins, unknown }
}
// Mistakes that gpiozero reports only on the board, or not at all.
export function gpioChecks(code: string) {
  const found: string[] = [], at = (row: number, text: string) => found.push('Řádek ' + row + ' · ' + text)
  const uses = gpioUses(code), owner = new Map<number, number>(), rows = code.split('\n')
  const car = /^\s*\w+\s*=\s*Picarx\(/m.test(code)
  const taken: Record<number, string> = { 2: 'řadič motorů a serv', 3: 'řadič motorů a serv', 22: 'ultrazvuk', 23: 'levý motor', 24: 'pravý motor', 27: 'ultrazvuk' }
  const hat = new Map([...code.replace(/#.*$/gm, '').matchAll(/\bPin\(\s*["'](D\d+)["']/g)].map(m => [hatPins[m[1]], m[1]]))
  for (const { type, pins, row } of uses) for (const n of pins) {
    if (n === undefined) continue
    if (n < 2 || n > 27) at(row, n === 0 || n === 1 ? 'GPIO' + n + ' patří paměti rozšiřujících desek. Vyber GPIO2 až GPIO27.' : 'GPIO' + n + ' na Raspberry Pi není. Vyber GPIO2 až GPIO27.')
    else if (owner.has(n)) at(row, 'GPIO' + n + ' už používá součástka z řádku ' + owner.get(n) + '. Vyber jiný vývod.')
    else if (car && taken[n]) at(row, 'GPIO' + n + ' už používá auto (' + taken[n] + '). Vyber jiný vývod.')
    else if (hat.has(n)) at(row, 'GPIO' + n + ' je na Robot HAT stejný vývod jako ' + hat.get(n) + '. Použij jen jeden zápis.')
    if (!owner.has(n)) owner.set(n, row)
  }
  for (const [name, other, sample] of [['LED', 'picarx.led', 'LED("LED")'], ['Buzzer', 'robot_hat', 'Buzzer(PWM("P5"))']]) {
    const plain = uses.find(u => u.type === name)
    const from = (module: string) => new RegExp('^\\s*from\\s+' + module.replace('.', '\\.') + '\\s+import\\b.*\\b' + name + '\\b', 'm').test(code)
    const hats = new RegExp('\\b' + name + '\\(\\s*(?:["\'](?!GPIO|BCM|BOARD)|PWM\\()', 'i').test(code) || name === 'LED' && /\bLED\(\s*\)/.test(code)
    if (plain && hats) at(plain.row, name + ' s číslem GPIO a ' + sample + ' jsou z různých knihoven. V jednom programu použij jen jednu z nich.')
    else if (plain && from(other)) at(plain.row, name + ' s číslem GPIO patří knihovně gpiozero. Smaž z importu ' + other + ' název ' + name + '.')
    else if (!plain && hats && from('gpiozero')) at(rows.findIndex(s => new RegExp('\\b' + name + '\\(').test(s)) + 1, sample + ' patří knihovně ' + other + '. Smaž název ' + name + ' z importu gpiozero.')
  }
  let events = 0
  rows.forEach((row, i) => {
    const m = row.match(/^\s*\w+\.when_\w+\s*=\s*(\w+)\s*(\(\s*\))?/)
    if (!m) return
    events ||= i + 1
    if (m[2]) at(i + 1, 'Funkci tu napiš bez závorek, tedy ' + m[1] + '. Se závorkami by se spustila hned.')
  })
  if (events && !/\bpause\s*\(|^\s*while\b|\.run\(|input\(|wait_for_|\.join\(/m.test(code)) at(events, 'Program hned skončí a na událost nestihne reagovat. Na konec přidej blok čekej na události, tedy pause().')
  return found
}
