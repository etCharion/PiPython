import { registry } from './registry'
import { partBlocks, passiveMistakes } from './wikiParts'
import { purpose } from './partPurpose'
import { boardText, piOnly, piParts } from './piBoard'
import { sensors } from './sensors'
import { onCar } from './platform'
import { guides } from './kit'
// The same parts connected to a Raspberry Pi 4 and driven by gpiozero.
type Plan = { ends?: string[], imports?: string[], kit?: boolean, from?: string, extra?: string, guide?: string, purpose?: string, make?: string, use?: string[], code?: string, mistake?: string }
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
  motor: { imports: ['PWMOutputDevice', 'DigitalOutputDevice'], extra: drive, guide: 'Napájej ho ze samostatného jištěného zdroje. Pro jeden směr použij LR7843 na GP13 a ochrannou diodu přes motor, katodu na plus. Pro oba směry připoj motor jen na výstupy A01 a A02 můstku, bez diody přes motor. Silové spoje veď mimo pole.',
    make: 'gpower', use: ['gvalue', 'on', 'off'], code: 'vykon = PWMOutputDevice(13)\nvykon.value = 0.5\nsleep(2)\nvykon.off()' },
  npn: { ends: ['Katoda LED', '1 kΩ → GP26', 'GND'], imports: ['LED', 'DigitalOutputDevice'], make: 'gout', use: ['on', 'off'], code: 'spinac = DigitalOutputDevice(26)\nspinac.on()\nsleep(1)\nspinac.off()' },
  bridgeDC: { ends: ['GP5', 'GP6', '+5 V zdroje', 'GND a 0 V zdroje', '+ motoru', '− motoru'], imports: ['DigitalOutputDevice', 'PWMOutputDevice'], make: 'gout', use: ['on', 'off'],
    code: 'vpred = DigitalOutputDevice(5)\nvzad = DigitalOutputDevice(6)\nvpred.on()\nsleep(1)\nvpred.off()', mistake: 'Před změnou směru motor zastav. Zkontroluj povolení vstupem nSLEEP.' },
}
// The converter feeds the parts that give a voltage, the rest of the kit has its own library.
const chip = 'Převodník MCP3008, protože Raspberry Pi 4 nemá analogové vstupy.', spi = ' Zapni rozhraní SPI v nastavení Raspberry Pi.', i2c = ' Zapni rozhraní I²C v nastavení Raspberry Pi.'
const measure = { imports: ['MCP3008'], make: 'ganalog', use: ['gread', 'gvolt'] }
Object.assign(plans, {
  mcp3008: { ...measure, ends: ['signál 0 až 3,3 V', ...Array(7).fill('volný'), 'GND', 'GP8', 'GP10', 'GP9', 'GP11', 'GND', '3V3', '3V3'], extra: 'Mezi VDD a GND dej kondenzátor 100 nF.' + spi,
    code: 'mereni = MCP3008(channel=0)\nprint(mereni.value)', mistake: 'Zářez na pouzdru určuje první vývod. Na VDD i VREF patří 3V3, nikdy 5V.' },
  camera: { from: 'vilib', imports: ['Vilib'], make: 'camStart', use: ['display', 'photo', 'face', 'qr', 'detected', 'camStop'],
    extra: 'Kamera s plochým kabelem pro konektor CSI. Knihovnu vilib nainstaluje pomocník z okna Raspberry Pi 4. Jestli deska kameru vidí, ověříš v jejím terminálu příkazem rpicam-hello --list-cameras.',
    code: 'Vilib.camera_start(vflip=False, hflip=False)\nVilib.display(local=False, web=True)\nsleep(2)\nVilib.take_photo("snimek", "/home/pi/Pictures")\nVilib.camera_close()',
    mistake: 'Zkontroluj, že kabel vede do konektoru CAMERA, ne DISPLAY, a že je otočený kontakty k HDMI. Po spuštění kamery chvíli počkej, první snímky bývají tmavé.' },
  pot: { ...measure, ends: ['3V3', 'CH0 převodníku', 'GND'], extra: chip + spi, code: 'otoceni = MCP3008(channel=0)\nprint(otoceni.value)', mistake: 'Pro měření použij prostřední vývod. Vede na kanál převodníku, ne přímo na GPIO.' },
  ldr: { ...measure, ends: ['3V3', 'CH0 převodníku → 10 kΩ → GND'], extra: chip + ' K fotorezistoru patří pevný rezistor 10 kΩ.' + spi, code: 'jas = MCP3008(channel=0)\nprint(jas.value)', mistake: 'Pevný odpor a fotorezistor spoj do děliče a kanál převodníku připoj na jejich spoj.' },
  light: { ...measure, ends: ['CH0 převodníku', 'volný', '3V3', 'GND'], extra: chip + spi, guide: 'VCC na 3V3 · SIG na CH0 až CH7 převodníku MCP3008 · NC volný · GND na zem. Relativní světlo.', code: 'svetlo = MCP3008(channel=0)\nprint(svetlo.value)', mistake: 'Analogový výstup přiveď na kanál převodníku. Druhý signálový kontakt nech volný.' },
  sound: { ...measure, ends: ['10 kΩ → CH1 převodníku', 'volný', 'VBUS', 'GND'], extra: chip + ' 10 kΩ a 15 kΩ jako dělič, spodní odpor mezi CH1 a GND.' + spi, guide: 'Napájení 5V · SIG přes dělič 10 kΩ k převodníku a 15 kΩ od převodníku na zem. Model obsahuje oba odpory. Nejde o dB.', code: 'hluk = MCP3008(channel=1)\nprint(hluk.value)', mistake: 'Použij dělič z příkladu zapojení. Výstup modulu může přesáhnout 3,3 V.' },
  stick: { ...measure, imports: ['MCP3008', 'Button'], ends: ['3V3', 'GND', 'CH0 převodníku', 'CH1 převodníku', 'GP6'], extra: chip + spi, guide: 'Napájení 3,3 V. Osy VRx a VRy na dva kanály převodníku MCP3008, SW na GPIO. Knihovna zapne u Button vnitřní rezistor sama.',
    code: 'osa_x = MCP3008(channel=0)\nosa_y = MCP3008(channel=1)\npacka = Button(6)\nprint(osa_x.value, osa_y.value, packa.is_pressed)', mistake: 'Osy patří na převodník, tlačítko SW přímo na GPIO. Uprostřed vychází hodnota kolem 0.5.' },
  bar: { ends: [17, 27, 22, 5, 6, 13, 19, 26, 16, 20].map(n => '1 kΩ → GP' + n).concat(Array(10).fill('GND')), imports: ['LEDBarGraph'], make: 'gbar', use: ['glevel', 'gvalue', 'gsegOn', 'gsegOff', 'off'],
    code: 'sloupec = LEDBarGraph(17, 27, 22, 5, 6, 13, 19, 26, 16, 20)\nsloupec.lit_count = 5\nsleep(2)', mistake: 'Každý segment potřebuje vlastní rezistor. Vývody piš v pořadí A1 až A10.' },
  seven: { ends: ['12', '6', '', '5', '13', '27', '17', '', '19', '26'].map(n => n ? '1 kΩ → GP' + n : 'GND'), imports: ['LEDCharDisplay'], make: 'gseven', use: ['gdigit', 'gsegOn', 'gsegOff', 'off'],
    code: 'cislice = LEDCharDisplay(17, 27, 5, 6, 12, 19, 26, dp=13)\ncislice.value = str(7)\nsleep(2)', mistake: 'Dodrž pořadí a až g a tečku dp. Číslo segmentu není číslo vývodu.' },
  shift: { kit: true, ends: ['QB', 'QC', 'QD', 'QE', 'QF', 'QG', 'QH', 'GND', 'QH′', '3V3', 'GP27', 'GP22', 'GND', 'GP17', 'QA', '3V3'].map(v => v.startsWith('Q') ? 'výstup · volný' : v), imports: ['Shift595'], make: 'gshift', use: ['gbyte'],
    code: 'registr = Shift595(data=17, clock=27, latch=22)\nregistr.write_byte(170)', mistake: 'Rozliš hodiny CLK a zápis LAT. Při záměně se výstupy neaktualizují správně.' },
  tm: { kit: true, ends: ['3V3', 'GND', 'GP23', 'GP24'], imports: ['TM1637'], extra: 'Modul napájej z 3V3, aby na GPIO nešlo 5 V.', make: 'gtm', use: ['gnumber', 'gshow', 'gscroll', 'gscrollDelay', 'gsegments', 'gpair', 'gbright'],
    code: 'displej = TM1637(clk=23, dio=24)\ndisplej.number(42)', mistake: 'Nezaměň CLK a DIO.' },
  lcd: { kit: true, ends: ['VBUS', 'GND', 'GP2 přes převodník', 'GP3 přes převodník', '3V3'], imports: ['GroveLCD'], extra: 'Obousměrný převodník úrovní I²C.' + i2c, make: 'glcd', use: ['gline', 'gbacklight'],
    guide: 'V4.0 · napájení 5V · v modelu je obousměrný převodník I²C. Nízká strana 3V3, SDA na GP2 a SCL na GP3, vysoká 5 V k LCD. Společná zem.', code: 'lcd = GroveLCD()\nlcd.line(1, "Ahoj")', mistake: 'Čísla řádků jsou 1 a 2. Pro datové vodiče použij převodník úrovní.' },
  oled: { kit: true, ends: ['3V3', 'GND', 'GP2', 'GP3'], imports: ['Oled128'], extra: 'Modul 3,3 V s adresou 0x3C.' + i2c, guide: 'Modul 3,3 V, SDA na GP2 a SCL na GP3. Text do 16 znaků bez háčků na řádek, souřadnice v pixelech.', make: 'goled', use: ['gtext', 'gdot', 'gerase'],
    code: 'platno = Oled128()\nplatno.draw_text("Ahoj", 0, 0)', mistake: 'Zkontroluj adresu modulu a souřadnice. Levý horní roh má polohu 0, 0.' },
  ranger: { kit: true, ends: ['GP5', 'volný', '3V3', 'GND'], imports: ['GroveRange'], make: 'granger', use: ['gcm'],
    code: 'dalkomer = GroveRange(5)\nprint(dalkomer.cm(), "cm")', mistake: 'Před čidlem nech volný prostor. Šikmá plocha může odrážet zvuk stranou.' },
  climate: { kit: true, ends: ['GP4', 'volný', '3V3', 'GND'], imports: ['GroveDHT'], extra: 'Ověř, zda máš DHT11, nebo DHT22.', make: 'gdht', use: ['gsample', 'gcelsius', 'grelative'],
    code: 'teplomer = GroveDHT(4, 22)\nteplomer.sample()\nprint(teplomer.celsius(), "°C", teplomer.relative(), "%")', mistake: 'Před čtením teploty vždy proveď měření. Vyber správný typ DHT.' },
  stepper: { kit: true, ends: ['GP5', 'GP6', 'GP13', 'GP19', '+5 V zdroje', 'GND a 0 V zdroje'], imports: ['Stepper'], make: 'gstepper', use: ['gturn'],
    code: 'krokac = Stepper(5, 6, 13, 19)\nkrokac.move_steps(1024, 0.002)', mistake: 'Dodrž pořadí vstupů IN1 až IN4. Záměna může způsobit jen chvění.' },
  strip: { kit: true, ends: ['GP10 přes převodník', '+5 V zdroje', 'GND a 0 V zdroje', '3V3'], imports: ['Strip8'], extra: 'Převodník logiky 3,3 na 5 V a samostatný zdroj pro pásek.' + spi + ' Když barvy neodpovídají, přidej do /boot/firmware/config.txt řádky core_freq=500 a core_freq_min=500.', make: 'gstrip', use: ['gpaint'],
    guide: 'Model zahrnuje převodník logiky 3,3 → 5 V a sériový rezistor na DIN. Data posílá rozhraní SPI, proto patří na GP10. Ve stejném programu nejde použít MCP3008. Zdroj dimenzuj pro celý pásek. Indexy LED jsou 0 až 7.',
    code: 'pasek = Strip8()\npasek.paint(0, 255, 0, 0)', mistake: 'Signál veď na DIN prvního pixelu. Číslování začíná nulou.' },
  keypad: { kit: true, ends: [5, 6, 13, 19, 12, 16, 20, 21].map(n => 'GP' + n), imports: ['Keypad4'], make: 'gkeypad', use: ['gkey'],
    code: 'klavesnice = Keypad4(5, 6, 13, 19, 12, 16, 20, 21)\nprint(klavesnice.read_key())', mistake: 'Rozliš čtyři řádky a čtyři sloupce. Záměna změní čtený znak.' },
  ...Object.fromEntries(Object.entries(sensors).map(([id, s]) => [id, { kit: true, ends: ['3V3', 'GND', 'GP2', 'GP3'], imports: [s.model], extra: 'Modul pro 3,3 V. Rezistory na SDA a SCL má Raspberry Pi už na desce.' + i2c,
    make: 'g' + id, use: s.channels.map(c => 'g' + c.method), code: `cidlo = ${s.model}(address=0x${s.addresses[0].toString(16).toUpperCase()})\nprint(cidlo.${s.channels[0].method}())`,
    mistake: 'Zkontroluj adresu modulu. Pokud se liší od ukázky, vyber ji v bloku čidla.' }])),
} satisfies Record<string, Plan>)
const library = (plan: Plan) => plan.from || (plan.kit ? 'pie_pi' : 'gpiozero')
const withImports = (code: string, plan: Plan) => {
  const names = plan.from ? plan.imports! : [...new Set([...code.matchAll(/= ([A-Z]\w*)\(/g)].map(m => m[1]))]
  return 'from ' + library(plan) + ' import ' + names.join(', ') + '\n' + (code.includes('sleep(') ? 'from time import sleep\n' : '') + code
}
export const piRegistry = Object.fromEntries(['board', ...piParts].map(id => {
  const old = registry[id], plan = plans[id], names = plan.imports || []
  return [id, { ...old, driver: plan.kit ? 'pie_pi.py' : undefined, ends: (plan.ends || old.ends).map(boardText2), needs: names.map(n => library(plan) + '.' + n),
    imports: names.length ? 'from ' + library(plan) + ' import ' + (id === 'stick' ? names.join(', ') : names[0]) : old.imports, extra: boardText2(plan.extra || old.extra || ''), guide: boardText2(plan.guide || old.guide || ''),
    category: ['button', 'pir', 'mcp3008', 'camera'].includes(id) ? 'Vstupy a čidla' : old.category }]
})) as typeof registry
// The registry is built before a project chooses the board, so the names change here for good.
function boardText2(s: string) { return s.replace(/\bGP(\d+)\b/g, 'GPIO$1').replace(/\bVBUS\b/g, '5V').replace(/\bPic(?:o|a|u)(?![\wěščřžýáíéúůťďň])/g, 'Raspberry Pi') }
export const piPrograms = Object.fromEntries(piParts.filter(id => plans[id].make).map(id => {
  const plan = plans[id], own = (name: string) => 'car_' + name
  return [id, { make: own(plan.make!), use: plan.use!.map(own), example: withImports(plan.code!, plan), mistake: boardText2(plan.mistake || partBlocks[id]?.mistake || '') }]
})) as typeof partBlocks
// What the catalogue, the guide and the wiki say about a part on the open board.
const picoRegistry = Object.fromEntries(Object.entries(registry).filter(([id]) => !piOnly.includes(id))) as typeof registry
export const partList = () => onCar() ? piRegistry : picoRegistry
export const partInfo = (id: string) => partList()[id] || registry[id]
export const partPrograms = () => onCar() ? piPrograms : partBlocks
export const partPurpose = (id: string) => onCar() ? boardText(plans[id]?.purpose || purpose[id]) : purpose[id]
export const partGuide = (id: string): string | undefined => onCar() ? piRegistry[id]?.guide || boardText(guides[id] || '') || undefined : guides[id]
export { passiveMistakes }
