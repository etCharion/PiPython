import { registry } from './registry'
import { partBlocks, passiveMistakes } from './wikiParts'
import { purpose } from './partPurpose'
import { boardText, piParts } from './piBoard'
import { onCar } from './platform'
import { guides } from './kit'
// The same parts connected to a Raspberry Pi 4 and driven by gpiozero.
type Plan = { ends?: string[], imports?: string[], extra?: string, guide?: string, purpose?: string, make?: string, use?: string[], code?: string, mistake?: string }
const drive = 'Samostatný jištěný zdroj 5 V, LR7843, motor a ochranná dioda dimenzovaná na jeho proud. Silové spoje veď mimo pole a Raspberry Pi.'
const plans: Record<string, Plan> = {
  board: {}, res: { ends: ['GP17', 'anoda LED'] }, cap: {}, diode: {}, flyback: { extra: drive }, usb: {}, supply: {},
  led: { ends: ['330 Ω → GP17', 'GND'], imports: ['LED', 'PWMLED'], extra: 'Rezistor 330 Ω. Pro stmívání použij PWMLED.', make: 'gled', use: ['on', 'off', 'toggle', 'gblink'],
    code: 'led = LED(17)\nled.on()\nsleep(1)\nled.off()', mistake: 'Zkontroluj polaritu LED i sériový rezistor. Číslo 17 znamená GPIO17, tedy vývod 11 na desce.' },
  rgb: { ends: ['330 Ω → GP16', 'GND', '330 Ω → GP20', '330 Ω → GP21'], imports: ['RGBLED'], make: 'grgb', use: ['gcolor', 'off', 'gpulse'],
    code: 'duha = RGBLED(red=16, green=20, blue=21)\nduha.color = (1, 0.5, 0)\nsleep(1)', mistake: 'Každá barva potřebuje vlastní odpor i vývod. Hodnoty barev jsou od 0 do 1.' },
  button: { ends: ['GP6', 'GND'], imports: ['Button'], extra: 'Vnitřní rezistor zapne knihovna sama. Tlačítko vlož přes mezeru E/F.', make: 'gbutton', use: ['gpressed', 'gwaitPress', 'gonPress', 'gpause'],
    purpose: 'Stisk spojí kontakty. Při zapojení proti zemi drží vnitřní rezistor uvolněný vstup na jedničce. Stisk jej stáhne na nulu a knihovna gpiozero to ohlásí jako stisknuté tlačítko.',
    code: 'tlacitko = Button(6)\ntlacitko.wait_for_press()\nprint("Stisk")', mistake: 'Použij kontakty z různých stran spínače. Tlačítko proti 3V3 potřebuje pull_up=False.' },
  buzz: { ends: ['GP12', 'GND'], imports: ['TonalBuzzer', 'Buzzer'], extra: 'Pasivní piezo pro 3,3 V s malým odběrem patří k TonalBuzzer, aktivní bzučák k Buzzer.', make: 'gtone', use: ['gplay', 'stop', 'gbuzzer'],
    code: 'pistala = TonalBuzzer(12, octaves=3)\npistala.play(440)\nsleep(0.5)\npistala.stop()', mistake: 'Pasivní bzučák s blokem pro aktivní bzučák jen cvakne. Nakonec zvuk zastav.' },
  pir: { ends: ['VBUS', 'GP4', 'GND'], imports: ['MotionSensor'], extra: 'Výstup modulu smí mít nejvýš 3,3 V. Čidlo se po zapnutí asi minutu ustaluje.', make: 'gpir', use: ['gmotion', 'gwaitMotion', 'gonMotion'],
    guide: 'Napájení 5V · OUT na vstup až po ověření úrovně do 3,3 V · společná zem.',
    code: 'pohyb = MotionSensor(4)\npohyb.wait_for_motion()\nprint("Pohyb")', mistake: 'Pohyb zvedá signál na 1. Ověř napětí výstupu modulu.' },
  relay: { ends: ['GP26', 'volný', '3V3', 'GND'], imports: ['DigitalOutputDevice', 'LED'], make: 'gout', use: ['on', 'off', 'toggle'],
    code: 'rele = DigitalOutputDevice(26)\nrele.on()\nsleep(1)\nrele.off()' },
  servo: { ends: ['GP25', '+5 V zdroje', 'GND a 0 V zdroje'], imports: ['AngularServo'], make: 'gservo', use: ['gangle'],
    guide: 'Samostatný zdroj se společnou zemí. Knihovna používá 50 Hz a pulzy 1 až 2 ms pro −90 až 90°. Skutečný rozsah vyzkoušej bez zatížení.',
    code: 'paka = AngularServo(25)\npaka.angle = 45\nsleep(1)\npaka.angle = 0', mistake: 'Servo napájej z vlastního zdroje a spoj jeho zem se zemí Raspberry Pi. Úhel je od −90 do 90.' },
  switchDC: { ends: ['GP13', 'GND', '+5 V zdroje', '0 V zdroje', '− motoru'], imports: ['PWMOutputDevice', 'DigitalOutputDevice'], extra: drive, make: 'gpower', use: ['gvalue', 'on', 'off'],
    code: 'vykon = PWMOutputDevice(13)\nvykon.value = 0.5\nsleep(2)\nvykon.off()', mistake: 'Výstup GPIO13 připoj na řídicí vstup PWM modulu. Silové svorky patří k externímu zdroji a motoru.' },
  pump: { imports: ['PWMOutputDevice', 'DigitalOutputDevice'], extra: drive, make: 'gout', use: ['on', 'off'], code: 'rele = DigitalOutputDevice(13)\nrele.on()\nsleep(1.5)\nrele.off()' },
  motor: { imports: ['PWMOutputDevice', 'DigitalOutputDevice'], extra: drive, guide: 'LR7843 na GP13, samostatný jištěný zdroj a ochranná dioda přes motor, katoda na plus. Pro oba směry použij výstupy A01 a A02 můstku. Silové spoje veď mimo pole.',
    make: 'gpower', use: ['gvalue', 'on', 'off'], code: 'vykon = PWMOutputDevice(13)\nvykon.value = 0.5\nsleep(2)\nvykon.off()' },
  npn: { ends: ['Katoda LED', '1 kΩ → GP26', 'GND'], imports: ['LED', 'DigitalOutputDevice'], make: 'gout', use: ['on', 'off'], code: 'spinac = DigitalOutputDevice(26)\nspinac.on()\nsleep(1)\nspinac.off()' },
  bridgeDC: { ends: ['GP5', 'GP6', '+5 V zdroje', 'GND a 0 V zdroje', '+ motoru', '− motoru'], imports: ['DigitalOutputDevice', 'PWMOutputDevice'], make: 'gout', use: ['on', 'off'],
    code: 'vpred = DigitalOutputDevice(5)\nvzad = DigitalOutputDevice(6)\nvpred.on()\nsleep(1)\nvpred.off()', mistake: 'Před změnou směru motor zastav. Zkontroluj povolení vstupem nSLEEP.' },
}
const withImports = (code: string) => {
  const names = [...new Set([...code.matchAll(/= ([A-Z]\w*)\(/g)].map(m => m[1]))]
  return 'from gpiozero import ' + names.join(', ') + '\n' + (code.includes('sleep(') ? 'from time import sleep\n' : '') + code
}
export const piRegistry = Object.fromEntries(['board', ...piParts].map(id => {
  const old = registry[id], plan = plans[id], names = plan.imports || []
  return [id, { ...old, driver: undefined, ends: (plan.ends || old.ends).map(boardText2), needs: names.map(n => 'gpiozero.' + n),
    imports: names.length ? 'from gpiozero import ' + names[0] : old.imports, extra: boardText2(plan.extra || old.extra || ''), guide: boardText2(plan.guide || old.guide || ''),
    category: id === 'button' || id === 'pir' ? 'Vstupy a čidla' : old.category }]
})) as typeof registry
// The registry is built before a project chooses the board, so the names change here for good.
function boardText2(s: string) { return s.replace(/\bGP(\d+)\b/g, 'GPIO$1').replace(/\bVBUS\b/g, '5V').replace(/\bPic(?:o|a|u)(?![\wěščřžýáíéúůťďň])/g, 'Raspberry Pi') }
export const piPrograms = Object.fromEntries(piParts.filter(id => plans[id].make).map(id => {
  const plan = plans[id], own = (name: string) => 'car_' + name
  return [id, { make: own(plan.make!), use: plan.use!.map(own), example: withImports(plan.code!), mistake: boardText2(plan.mistake || partBlocks[id]?.mistake || '') }]
})) as typeof partBlocks
// What the catalogue, the guide and the wiki say about a part on the open board.
export const partList = () => onCar() ? piRegistry : registry
export const partInfo = (id: string) => partList()[id] || registry[id]
export const partPrograms = () => onCar() ? piPrograms : partBlocks
export const partPurpose = (id: string) => onCar() ? boardText(plans[id]?.purpose || purpose[id]) : purpose[id]
export const partGuide = (id: string): string | undefined => onCar() ? piRegistry[id]?.guide || boardText(guides[id] || '') || undefined : guides[id]
export { passiveMistakes }
