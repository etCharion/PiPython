import { guides, kitModules } from './kit'
import { sensors, sensorGroup, hex, methods } from './sensors'
import { parser } from '@lezer/python'
export function inspect(code: string) {
  const starts = new Set<number>(),
    errors: number[] = []
  const tree = parser.parse(code)
  const line = (n: number) => code.slice(0, n).split('\n').length
  tree.iterate({
    enter(n) {
      if (n.type.isError) errors.push(line(n.from))
      if (n.name.endsWith('Statement') || n.name === 'FunctionDefinition' || n.name === 'ClassDefinition')
        starts.add(line(n.from))
    },
  })
  return { starts, errors }
}
export function traced(code: string) {
  const { starts } = inspect(code),
    map: number[] = []
  const output: string[] = []
  const branches = new Set<number>()
  parser.parse(code).iterate({enter(n) {
    if (n.name === 'elif') branches.add(code.slice(0,n.from).split('\n').length)
  }})
  code.split('\n').forEach((s, i) => {
    // A while guard runs again after each iteration, including continue.
    const loop = starts.has(i+1) && !s.includes('#') && s.match(/^(\s*)while\s+(.+):\s*$/)
    const branch = (starts.has(i+1) || branches.has(i+1)) && !s.includes('#') && s.match(/^(\s*)(if|elif)\s+(.+):\s*$/)
    if (branch) {
      const n = i+1
      output.push(branch[1]+branch[2]+' _step('+n+',locals()) or _pie_test('+n+', ('+branch[3]+')):')
      map.push(n)
      return
    }
    if (loop) {
      output.push(loop[1] + 'while _step(' + (i+1) + ',locals()) or _pie_test(' + (i+1) + ', (' + loop[2] + ')):')
      map.push(i+1)
      return
    }
    if (
      starts.has(i + 1) &&
      !/^\s*(elif|else|except|finally|case|@|from __future__)\b/.test(s) &&
      !output.at(-1)?.trim().startsWith('@')
    ) {
      output.push(s.match(/^\s*/)![0] + '_step(' + (i + 1) + ',locals())')
      map.push(i + 1)
    }
    output.push(s)
    map.push(i + 1)
  })
  return { code: output.join('\n'), map }
}
export const eventsGroup = 'Události a úlohy'
export const groups: Record<string, string> = {
  'Moje názvy': '#9e3365',
  Komponenty: '#087359',
  [sensorGroup]: '#086b74',
  [eventsGroup]: '#674097',
  Ovládání: '#216189',
  Čas: '#b35c0c',
  Podmínky: '#7051bf',
  Smyčky: '#ab1742',
  Proměnné: '#ad3f61',
  Funkce: '#8751ad',
  Matematika: '#287c52',
  Seznamy: '#a34c3b',
  Displej: '#14738e',
  'Wi-Fi': '#155c9b',
  Python: '#52647a',
}
type Def = {
  group: string
  title: string
  pattern: string
  defaults: string[]
  help: string
  regex: RegExp
  body: boolean
}
export const defs: Record<string, Def> = {}
export function add(
  id: string,
  group: string,
  title: string,
  pattern: string,
  defaults: string[],
  help: string,
) {
  const regex = new RegExp(
    '^' +
      pattern
        .split('@')
        .map((x) => x.replace(/[.*+?^$()|[\]\\]/g, '\\$&'))
        .join('(.+?)') +
      '$',
  )
  defs[id] = { group, title, pattern, defaults, help, regex, body: pattern.endsWith(':') }
}
add('task', eventsGroup, 'úloha @', 'async def @():', ['blikni'],
  'Pojmenuj úlohu a vlož do ní příkazy. Přidej její spuštění, časovač nebo reakci na tlačítko. Nakonec spusť události.')
add('awaitMs', eventsGroup, 'v úloze počkej @ ms', 'await async_sleep_ms(@)', ['250'],
  'Pouze uvnitř úlohy. Během čekání se mohou spustit ostatní úlohy. V opakování takto pravidelně předávej řízení.')
add('asyncLight', eventsGroup, '@ = počkej na lx z @', '@ = await @.lux_async()', ['luxy', 'svetlo'],
  'Měří s BH1750 a mezitím nechá pokračovat jiné úlohy. Jedno čidlo obsluhuj z jedné úlohy.')
add('asyncClimate', eventsGroup, '@ a @ = počkej na °C a % z @', '@, @ = await @.measure_async()', ['teplota','vlhkost','klima'],
  'V úloze získá jednu dvojici hodnot SHT31. První je teplota ve °C, druhá relativní vlhkost v procentech.')
add('schedule', eventsGroup, 'naplánuj úlohu @', 'schedule(@)', ['blikni'],
  'Spustí úlohu jednou společně s ostatními. Pro průběžnou činnost vlož do úlohy smyčku s čekáním.')
add('every', eventsGroup, 'po @ ms opakuj @', 'every(@, @)', ['500', 'blikni'],
  'Počkej zadaný počet milisekund, proveď úlohu a po jejím skončení čekej znovu.')
for (const [id,label] of [['on_press','stisku'],['on_release','uvolnění']])
  add(id, eventsGroup, 'při ' + label + ' @ spusť @ stisk = @', id + '(@, @, @)', ['start', 'blikni', '0'],
    'Reaguje jednou při změně stavu tlačítka. Pro PULL_UP je stisk 0, pro PULL_DOWN 1. Při držení se akce neopakuje.')
add('runEvents',eventsGroup,'spusť události a úlohy','run_events()',[],
  'Umísti na konec programu za všechny naplánované úlohy a události. Průběžné úlohy ukončíš tlačítkem Stop.')
add('bar','Komponenty','@ = LED sloupec · GPIO @','@ = LedBar(@)',['sloupec','[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]'],guides.bar)
add('seven','Komponenty','@ = sedmisegment · GPIO a–g, dp @','@ = SevenSegment(@)',['cislice','[0, 1, 2, 3, 4, 5, 6, 7]'],guides.seven)
add('shift','Komponenty','@ = 74HC595 data GP @ hodiny GP @ zápis GP @','@ = Shift595(@, @, @)',['registr','2','3','4'],guides.shift)
add('ranger','Komponenty','@ = Grove ultrazvuk GP @','@ = GroveRange(@)',['sonar','2'],guides.ranger)
add('climate','Komponenty','@ = Grove teplota GP @ DHT @','@ = GroveDHT(@, @)',['klima','2','11'],guides.climate)
add('lcd','Komponenty','@ = Grove LCD RGB V4 na @','@ = GroveLCD(@)',['panel','sbernice'],guides.lcd)
add('level','Displej','@ rozsvítit políček @','@.level(@)',['sloupec','5'],'0 až 10 políček od A1. Vyzkoušej převod naměřené hodnoty na délku.')
add('bars','Displej','@ vzor deseti bitů @','@.bars(@)',['sloupec','341'],'Bit 0 ovládá A1, bit 9 ovládá A10. Zkus 341 a 682.')
add('digit','Displej','@ číslice @','@.digit(@)',['cislice','7'],'Zobraz číslici od 0 do 9.')
add('segments','Displej','@ maska a–g a tečky @','@.segments(@)',['cislice','63'],'Bity 0 až 6 zapínají segmenty a až g, bit 7 tečku. Číslo 63 vytvoří nulu.')
add('sendByte','Displej','@ zapiš osm bitů @','@.write_byte(@)',['registr','85'],'0 až 255. Nejprve odešli nejvyšší bit, potom přenes všech osm bitů na výstupy. QA má váhu 1.')
add('stepper','Komponenty','@ = 28BYJ-48 GPIO @','@ = Stepper(@)',['krok','[2, 3, 4, 5]'],guides.stepper)
add('turnSteps','Ovládání','@ půlkroky @ prodleva ms @','@.move_steps(@, @)',['krok','512','3'],guides.stepper)
add('strip','Komponenty','@ = WS2812B GP @','@ = Strip8(@)',['pasek','2'],guides.strip)
add('pixelRGB','Ovládání','@ LED @ R @ G @ B @','@.paint(@, @, @, @)',['pasek','0','30','0','10'],guides.strip)
add('keypad','Komponenty','@ = klávesnice GPIO @','@ = Keypad4(@)',['matice','[2, 3, 4, 5, 6, 7, 8, 9]'],guides.keypad)
add('keyRead','Ovládání','@ = klávesa z @','@ = @.read_key()',['znak','matice'],guides.keypad)
add('oled','Komponenty','@ = OLED na @','@ = Oled128(@)',['obraz','sbernice'],guides.oled)
add('drawText','Displej','@ text @ x @ y @','@.draw_text(@, @, @)',['obraz','"Pico"','0','0'],guides.oled)
add('drawPoint','Displej','@ bod x @ y @','@.dot(@, @)',['obraz','12','12'],guides.oled)
add('eraseOLED','Displej','@ smaž OLED','@.erase()',['obraz'],guides.oled)
add('servoAngle','Ovládání','@ úhel serva @ °','@.duty_u16(round(3277 + 18.2 * (@)))',['rameno','90'],guides.servo)
add('lcdLine','Displej','@ řádek @ text @','@.line(@, @)',['panel','1','"Ahoj"'],'Řádek 1 nebo 2, nejvýše 16 znaků bez diakritiky.')
add('backlight','Displej','@ podsvícení R @ G @ B @','@.backlight(@, @, @)',['panel','30','200','150'],'Každá složka od 0 do 255.')
add('sampleDHT','Ovládání','@ změř teplotu a vlhkost','@.sample()',['klima'],guides.climate)
add('celsius','Ovládání','@ = °C z @','@ = @.celsius()',['teplota','klima'],'Nejdřív změř teplotu a vlhkost.')
add('relative','Ovládání','@ = vlhkost v % z @','@ = @.relative()',['vlhkost','klima'],'Použije poslední měření DHT.')
add('readCm','Ovládání','@ = vzdálenost v cm z @','@ = @.cm()',['vzdalenost','sonar'],guides.ranger)
add('i2c', 'Komponenty', '@ = I²C @ SDA GP @ SCL GP @', '@ = I2C(@, sda=Pin(@), scl=Pin(@), freq=100000)',
  ['sbernice', '0', '4', '5'], 'Pojmenuj sběrnici. Pro I²C 0 zkus SDA na GP4 a SCL na GP5. Oba vodiče může sdílet více čidel s různými adresami.')
add('device', 'Komponenty', '@ = @ na I²C @ adresa @', '@ = @(@, @)',
  ['cidlo', 'BH1750', 'sbernice', '0x23'], 'I²C zařízení na pojmenované sběrnici. Vyber model a nastav adresu podle zapojení modulu. Dvě zařízení na stejné sběrnici potřebují různé adresy.')
for (const [id, spec] of Object.entries(sensors)) {
  add('direct_' + id, 'Komponenty', '@ = ' + spec.model + ' SDA GP @ SCL GP @',
    '@ = ' + spec.model + '(I2C(0, sda=Pin(@), scl=Pin(@), freq=100000), ' + hex(spec.addresses[0]) + ')',
    ['cidlo', '4', '5'], spec.title + '. I²C s výchozí adresou ' + hex(spec.addresses[0]) + '. Připoj VCC na 3V3, GND na zem. Stejné piny sdílejí sběrnici. Pro jinou adresu vyber I²C zařízení na pojmenované sběrnici.')
  add(id, 'Komponenty', '@ = ' + spec.model + ' na @ adresa @', '@ = ' + spec.model + '(@, @)',
    [({sht31:'klima', bh1750:'svetlo', bme280:'barometr', lis3dh:'naklon', vl53l0x:'dalkomer'} as Record<string,string>)[id], 'sbernice', hex(spec.addresses[0])],
    spec.title + '. Připoj VCC na 3V3, GND na zem a SDA a SCL na sběrnici. Adresy ' + spec.addresses.map(hex).join(' nebo ') + '. Vyžaduje pie_i2c.py.')
}
for (const [method, info] of Object.entries(methods)) {
  add('sense_' + method, sensorGroup, '@ = ' + info.label + ' z @', '@ = @.' + method + '()',
    [method === 'scan' ? 'adresy' : method === 'lux' ? 'luxy' : method === 'temperature' ? 'teplota' : method === 'humidity' ? 'vlhkost' : 'mereni',
     defs[info.type].defaults[0]], info.help)
}
add(
  'led',
  'Komponenty',
  '@ = výstup GP @',
  '@ = Pin(@, Pin.OUT)',
  ['led', '0'],
  'Digitální výstup pro LED, SIG relé Grove nebo PWM modulu LR7843. Motor vyžaduje samostatný zdroj a ochrannou diodu.',
)
add(
  'button',
  'Komponenty',
  '@ = vstup GP @ s @',
  '@ = Pin(@, Pin.IN, @)',
  ['tlacitko', '1', 'Pin.PULL_UP'],
  'Tlačítko s PULL_UP čte při stisku proti GND nulu. PULL_DOWN používá opačnou logiku. Pro PIR zvol PULL_DOWN a ověř, že OUT nepřekročí 3,3 V.',
)
add(
  'adc',
  'Komponenty',
  '@ = analogový vstup GP @',
  '@ = ADC(Pin(@))',
  ['svetlo', '26'],
  'Fotorezistor, potenciometr nebo Grove Light připoj k GP26, GP27 či GP28. Grove Sound na 5 V potřebuje dělič před ADC.',
)
add(
  'pwm',
  'Komponenty',
  '@ = PWM na GP @',
  '@ = PWM(Pin(@))',
  ['zvuk', '15'],
  'PWM rychle zapíná a vypíná výstup. Střídou měníš jas LED, frekvencí výšku tónu pasivního bzučáku.',
)
add(
  'tm',
  'Komponenty',
  '@ = displej CLK @ DIO @',
  '@ = TM1637(clk=Pin(@), dio=Pin(@))',
  ['displej', '16', '17'],
  'Čtyřmístný displej potřebuje knihovnu tm1637.py.',
)
for (const [id, title, help] of [
  ['on', 'zapni', 'Nastaví vysokou úroveň.'],
  ['off', 'vypni', 'Nastaví nízkou úroveň.'],
  ['toggle', 'přepni', 'Obrátí stav výstupu.'],
])
  add(id, 'Ovládání', title + ' @', '@.' + id + '()', ['led'], help)
add(
  'read',
  'Ovládání',
  '@ = přečti @',
  '@ = @.value()',
  ['stav', 'tlacitko'],
  'Přečte logickou hodnotu 0 nebo 1.',
)
add('write', 'Ovládání', 'nastav @ na @', '@.value(@)', ['led', '1'], 'Zapíše logickou hodnotu.')
add(
  'analog',
  'Ovládání',
  '@ = měření @',
  '@ = @.read_u16()',
  ['hodnota', 'svetlo'],
  'Přečte analogový vstup v rozsahu 0 až 65535.',
)
add('percent', 'Ovládání', '@ střída @ %', '@.duty_u16(round((@) * 65535 / 100))',
  ['zvuk', '50'], 'Podíl času v zapnutém stavu. Zadej číslo od 0 do 100.')
add('freq', 'Ovládání', '@ frekvence @ Hz', '@.freq(@)', ['zvuk', '440'], 'Frekvence určuje výšku tónu.')
add(
  'duty',
  'Ovládání',
  '@ střída @',
  '@.duty_u16(@)',
  ['zvuk', '32768'],
  '0 vypne výstup, 32768 je přibližně poloviční střída a 65535 trvalé zapnutí. Pro stmívání LED sem můžeš vložit měření z ADC.',
)
add('tm_pair', 'Displej', '@ dvojice @ a @', '@.numbers(@, @)', ['displej', '12', '30'],
  'Vypíše dvojici čísel oddělených dvojtečkou. Každé zabere dvě místa.')
add('tm_scrollDelay', 'Displej', '@ posuň @ po @ ms', '@.scroll(@, delay=@)', ['displej', '"AHOJ"', '250'],
  'Posouvá zprávu po znacích. Čas určuje délku kroku.')
add('tm_segments', 'Displej', '@ segmenty @ od pozice @', '@.write(@, @)', ['displej', '[63]', '0'],
  'Zadej seznam masek segmentů a první pozici od 0 do 3.')
for (const [id, args, help] of [
  ['number', '42', 'Číslo'],
  ['numbers', '12, 30', 'Dvojice s dvojtečkou'],
  ['temperature', '25', 'Teplota'],
  ['show', '"AHOJ"', 'Krátký text'],
  ['brightness', '5', 'Jas 0–7'],
  ['scroll', '"PICO", delay=250', 'Posouvání textu'],
  ['write', '[63], 0', 'Bitové masky segmentů a pozice'],
])
  add('tm_' + id, 'Displej', '@ ' + id + ' ( @ )', '@.' + id + '(@)', ['displej', args], help)
add('wifi_station', 'Wi-Fi', '@ = stanice Wi-Fi', '@ = WLAN()', ['wifi'],
  'Vytvoří stanici Wi-Fi pro Pico W nebo WH. Potom zapni rozhraní. Simulátor používá virtuální stanici.')
add('legacyWifi', 'Wi-Fi', '@ = stanice Wi-Fi', '@ = network.WLAN()', ['wifi'], defs.wifi_station.help)
add('wifi_active', 'Wi-Fi', 'nastav Wi-Fi @ na @', '@.active(@)', ['wifi', 'True'],
  'True zapne rozhraní, False ho vypne. Například wifi.active(True).')
add('wifi_connect', 'Wi-Fi', 'připoj @ k síti @ s heslem @', '@.connect(@, @)', ['wifi', '"NÁZEV_SÍTĚ"', '"HESLO"'],
  'Zapni stanici a použij SSID a PASSWORD ze samostatného wifi_config.py na desce. Skutečné heslo do projektu nepiš.')
add('wifi_disconnect', 'Wi-Fi', 'odpoj Wi-Fi @', '@.disconnect()', ['wifi'],
  'Ukončí připojování nebo spojení se sítí. Rozhraní zůstane zapnuté.')
add('ms', 'Čas', 'čekej @ ms', 'sleep_ms(@)', ['500'], 'Pauza v milisekundách. 1000 ms je jedna sekunda.')
add('sec', 'Čas', 'čekej @ s', 'sleep(@)', ['1'], 'Čekání v sekundách.')
add('ticks', 'Čas', '@ = čas v ms', '@ = ticks_ms()', ['zacatek'], 'Časovač používej s ticks_diff().')
add(
  'diff',
  'Čas',
  '@ = uplynulo od @',
  '@ = ticks_diff(ticks_ms(), @)',
  ['doba', 'zacatek'],
  'Rozdíl časových značek v milisekundách.',
)
add(
  'if',
  'Podmínky',
  'pokud @',
  'if @:',
  ['tlacitko.value() == 0'],
  'Porovnávej pomocí ==, !=, <, >. Kombinuj pomocí and, or, not.',
)
add('elif', 'Podmínky', 'jinak pokud @', 'elif @:', ['x > 5'], 'Další podmínka po if.')
add('else', 'Podmínky', 'jinak', 'else:', [], 'Větev pro nesplněné podmínky.')
add('forever', 'Smyčky', 'opakuj stále', 'while True:', [], 'Nekonečná smyčka. Dovnitř můžeš vložit čekání.')
add('while', 'Smyčky', 'dokud platí @', 'while @:', ['x < 10'], 'Opakování, dokud podmínka platí.')
add('rangeStep', 'Smyčky', 'pro @ od @ před @ krok @', 'for @ in range(@, @, @):',
  ['i', '0', '10', '2'], 'Konec se nezapočítá. Například od 5 před 0 s krokem −1 projde 5, 4, 3, 2, 1.')
add('pairs', 'Smyčky', 'pro dvojici @ a @ v @', 'for @, @ in @:',
  ['ton', 'delka', 'melodie'], 'Pro každou dvojici v seznamu pojmenuj obě její hodnoty.')
add(
  'range',
  'Smyčky',
  'pro @ v rozsahu @',
  'for @ in range(@):',
  ['i', '5'],
  'range(5) vrátí postupně čísla 0 až 4. Tlačítkem + přidej začátek a krok.',
)
add(
  'for',
  'Smyčky',
  'pro @ v @',
  'for @ in @:',
  ['prvek', 'seznam'],
  'Projde seznam. Pokud každá položka obsahuje více hodnot, přidej pomocí + pro každou hodnotu jméno.',
)
for (const key of ['break', 'continue'])
  add(key, 'Smyčky', key, key, [], key === 'break' ? 'Ukončí smyčku.' : 'Přejde na další opakování.')
add(
  'def',
  'Funkce',
  'definuj @ ( @ )',
  'def @(@):',
  ['moje_funkce', ' '],
  'Vlastní funkce. Parametry odděl čárkou. Její volání najdeš v nabídce Moje názvy.',
)
defs.def.regex = /^def (\w+)\((.*)\):$/
add('ret', 'Funkce', 'vrať @', 'return @', ['vysledek'], 'Vrátí hodnotu volajícímu.')
add('global', 'Funkce', 'globální @', 'global @', ['stav'], 'Umožní ve funkci změnit globální proměnnou.')
add(
  'rand',
  'Matematika',
  '@ = náhodně od @ do @',
  '@ = randint(@, @)',
  ['hod', '1', '6'],
  'Náhodné celé číslo včetně mezí.',
)
add(
  'map',
  'Matematika',
  '@ = převeď @ z 0–65535 na 0– @',
  '@ = int(@ * @ / 65535)',
  ['vysledek', 'x', '100'],
  'Přepočet rozsahu ADC.',
)
add(
  'list',
  'Seznamy',
  '@ = seznam [ @ ]',
  '@ = [@]',
  ['seznam', '1, 2, 3'],
  'Seznam hodnot nebo dvojic jako (440, 500). První prvek má index 0.',
)
add('appendItem','Seznamy','do seznamu @ přidej @','@.append(@)',['seznam','1'],'Přidá jednu hodnotu nebo n-tici na konec existujícího seznamu.')
add('tuple', 'Seznamy', '@ = n-tice ( @ , @ )', '@ = (@, @)', ['ton', '440', '500'], 'N-tice drží hodnoty v pevném pořadí. Dvojice je n-tice se dvěma prvky. První prvek přečteš jako ton[0].')
add('increase', 'Proměnné', 'zvyš @ o @', '@ += @', ['x', '1'], 'Přičte číslo k proměnné.')
add(
  'set',
  'Proměnné',
  '@ = @',
  '@ = @',
  ['x', '0'],
  'Uloží číslo, text nebo výsledek výrazu. Použij +, -, *, /, //, %, int(x), str(x).',
)
defs.set.regex = /^([A-Za-z_]\w*) = (.+)$/
add('print', 'Python', 'vypiš @', 'print(@)', ['"Ahoj!"'], 'Vypíše hodnoty do terminálu. Další hodnotu přidáš tlačítkem +. Od dvou hodnot můžeš zvolit oddělovač.')
add(
  'import',
  'Python',
  'z @ importuj @',
  'from @ import @',
  ['machine', 'Pin'],
  'Importuje konkrétní názvy. Tlačítkem + přidej další položku. Ve vlastní položce můžeš použít as.',
)
add(
  'dict',
  'Seznamy',
  '@ = slovník { @ }',
  '@ = {@}',
  ['barvy', '"r": 1'],
  'Slovník spojuje klíče a hodnoty. Hodnotu přečteš jako barvy["r"].',
)
defs.dict.regex = /^(\w+) = \{(.*)\}$/
defs.list.regex = /^(\w+) = \[(.*)\]$/
add('module', 'Python', 'importuj @', 'import @', ['time'], 'Načte modul, metody voláš pomocí tečky.')
for (const key of ['try', 'except', 'finally'])
  add(key, 'Python', key, key + ':', [], 'Ošetření výjimek. K try přidej except nebo finally.')
add('comment', 'Python', '# @', '# @', ['Poznámka'], 'Komentář se nevykonává.')
add(
  'call',
  'Moje názvy',
  'zavolej @ ( @ )',
  '@(@)',
  ['funkce', ''],
  'Volej vlastní pojmenovanou funkci s argumenty.',
)
defs.call.regex = /^([A-Za-z_]\w*)\((.*)\)$/
add('raw', 'Python', 'Python @', '@', ['pass'], 'Vlastní řádek MicroPythonu.')
export const render = (d: Def, fields = d.defaults) => {
  let i = 0
  return d.pattern.replace(/@/g, () => fields[i++] ?? '')
}
export function matchLine(text: string) {
  const connect = text.match(/^(\w+)\.connect\(/)
  if (connect) {
    const call = parser.parse(text).topNode.firstChild?.firstChild
    const argList = call?.getChild('ArgList')
    const fields = [connect[1]]
    for (let arg = argList?.firstChild?.nextSibling; arg?.nextSibling; arg = arg.nextSibling)
      if (arg.name !== ',') fields.push(text.slice(arg.from, arg.to))
    if (fields.length === 3 && !fields.includes('=') && render(defs.wifi_connect, fields) === text)
      return { id: 'wifi_connect', fields }
  }
  const dict = text.match(defs.dict.regex)
  if (dict) return { id: 'dict', fields: dict.slice(1) }
  for (const [id, d] of Object.entries(defs)) {
    if (id === 'device' || id.startsWith('direct_') || id === 'raw' || id === 'call' || id === 'dict' || id === 'wifi_connect') continue
    // Rozdělení podle samotné čárky by poškodilo vnořená volání a text.
    if (['drawText','drawPoint','turnSteps','pixelRGB','lcdLine','backlight','shift','climate','tm_pair', 'tm_scrollDelay', 'tm_segments', 'rangeStep'].includes(id)) {
      const match = text.match(d.regex)
      if (!match || match.slice(2).some(x => inspect('v = ' + x).errors.length)) continue
    }
    const m = text.match(d.regex)
    if (!m || render(d, m.slice(1)) !== text) continue
    // A named pin or device must own the outer call. A nested call in print
    // must never turn the prefix of that print into a component name.
    if (d.pattern.startsWith('@.')) {
      if (!/^[a-zA-Z_]\w*$/.test(m[1])) continue
      const outer=parser.parse(text).topNode.firstChild?.firstChild
      if(outer?.name!=='CallExpression'||outer.to!==text.length)continue
    }
    if (d.pattern.startsWith('@ = ') && !/^[a-zA-Z_]\w*$/.test(m[1])) continue
    if (d.pattern.startsWith('@ = @.') && !/^[a-zA-Z_]\w*$/.test(m[2])) continue
    return { id, fields: m.slice(1) }
  }
  return { id: 'raw', fields: [text] }
}
// A hand-written module import exposes its operations in the palette.
// Generated calls still request their own explicit, unqualified imports.
export function forPalette(code:string) {
  return code.replace(/^import[ \t]+([^#\n]+)/gm,(_,list:string)=>
    list.split(',').map(part=>'from '+part.trim().split(/\s/)[0]+' import *').join('\n'))
}

export function imports(code: string) {
  const needs = {
    machine: ['Pin', 'ADC', 'PWM', 'I2C'],
    pie_kit: kitModules,
    pie_i2c: Object.values(sensors).map(s => s.model),
    pie_events: ['schedule', 'every', 'on_press', 'on_release', 'run_events'],
    time: ['sleep', 'sleep_ms', 'ticks_ms', 'ticks_diff'],
    random: ['randint', 'choice', 'uniform'],
    tm1637: ['TM1637'],
    network: ['WLAN'],
  }
  const explicit = new Set<string>()
  for(const [,mod,list] of code.matchAll(/^from[ \t]+(\w+)[ \t]+import[ \t]+([^#\n]+)/gm)) {
    for(const item of list.split(','))explicit.add(mod+'.'+item.trim())
  }
  const missing: string[] = []
  for (const [module, names] of Object.entries(needs)) {
    const required = names.filter(
      (name) =>
        new RegExp('(?<![.\\w])' + name + '\\(').test(code) &&
        !explicit.has(module+'.*') && !explicit.has(module+'.'+name),
    )
    if (required.length) missing.push('from ' + module + ' import ' + required.join(', '))
  }
  if (/\basync_sleep_ms\(/.test(code) && !/^from asyncio import .*\bsleep_ms as async_sleep_ms\b/m.test(code))
    missing.push('from asyncio import sleep_ms as async_sleep_ms')
  if (/\bnetwork\.WLAN\s*\(/.test(code) && !/^\s*import\s+(?:[^#\n]+,\s*)?network(?=\s*(?:,|#|$))/m.test(code))
    missing.push('import network')
  if (/\basyncio\./.test(code) && !/^import asyncio\b/m.test(code)) missing.push('import asyncio')
  return missing
}
export function checks(code: string) {
  const used = new Set<string>(),
    errors: string[] = []
  for (const m of code.matchAll(/^(\w+)\s*=\s*(?:Pin|ADC|PWM|TM1637)\(.*$/gm)) {
    for (const pin of m[0].matchAll(/\bPin\((\d+)/g)) {
      if (used.has(pin[1])) errors.push('GP' + pin[1] + ' má více přiřazení.')
      used.add(pin[1])
      if (m[0].includes('ADC(') && !/^2[678]$/.test(pin[1])) errors.push('ADC vyžaduje GP26–GP28.')
    }
  }
  for (const s of inspect(code).errors) errors.push('Chyba syntaxe na řádku ' + s)
  return [...new Set(errors)]
}
