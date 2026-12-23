import { guides, kitModules } from './kit'
import { sensors, sensorGroup, hex, methods } from './sensors'
import { parser } from '@lezer/python'
import { operand } from './precedence'
import { onCar } from './platform'
import { gpioChecks, gpioUses, homeTip, picoLibraryTip } from './gpio'
import { threadTargets, threadTwins } from './threads'
import { carGroups, carNeeds, carStatements, carById, carValues, classOf, secretKeys, vibeUrl, type Command } from './picar'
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
  errors.push(...indentation(code,tree).filter(e=>e.wrong).map(e=>e.line+1))
  return { starts, errors }
}
export function traced(code: string) {
  if (onCar()) code = threadTargets(code)
  const { starts } = inspect(code),
    map: number[] = []
  const output: string[] = []
  const branches = new Set<number>()
  const tree = parser.parse(code)
  const {within} = scopes(code,tree)
  // locals() returns the global names in MicroPython, so each function lists its own.
  // MicroPython cannot jump over too much code, so a very long function follows fewer names.
  const rows = new Map<unknown,number>()
  for (let row = 0; row < code.split('\n').length; row++) rows.set(within(row),(rows.get(within(row))||0)+1)
  const names = (row:number) => {
    const all = [...within(row)?.names.keys() ?? []].filter(name=>!name.startsWith('_'))
    const own = !onCar() ? all : all.slice(0,Math.max(2,Math.floor(1000/rows.get(within(row))!)))
    return own.length ? '('+own.map(name=>'("'+name+'",lambda:'+name+'),').join('')+')' : 'locals()'
  }
  tree.iterate({enter(n) {
    if (n.name === 'elif') branches.add(code.slice(0,n.from).split('\n').length)
  }})
  code.split('\n').forEach((s, i) => {
    // A while guard runs again after each iteration, including continue.
    const loop = starts.has(i+1) && !s.includes('#') && s.match(/^(\s*)while\s+(.+):\s*$/)
    const branch = (starts.has(i+1) || branches.has(i+1)) && !s.includes('#') && s.match(/^(\s*)(if|elif)\s+(.+):\s*$/)
    if (branch) {
      const n = i+1
      output.push(branch[1]+branch[2]+' _step('+n+','+names(i)+') or _pie_test('+n+', ('+branch[3]+')):')
      map.push(n)
      return
    }
    if (loop) {
      output.push(loop[1] + 'while _step(' + (i+1) + ','+names(i)+') or _pie_test(' + (i+1) + ', (' + loop[2] + ')):')
      map.push(i+1)
      return
    }
    if (
      starts.has(i + 1) &&
      !/^\s*(elif|else|except|finally|case|@|from __future__)\b/.test(s) &&
      !output.at(-1)?.trim().startsWith('@')
    ) {
      output.push(s.match(/^\s*/)![0] + '_step(' + (i + 1) + ','+names(i)+')')
      map.push(i + 1)
    }
    output.push(s)
    map.push(i + 1)
  })
  if (onCar()) for (const twin of threadTwins(code, row => '_pie_step(' + row + ',' + names(row - 1) + ')')) {
    const at = twin.before ? map.indexOf(twin.row) : map.lastIndexOf(twin.row) + 1
    output.splice(at, 0, ...twin.lines)
    map.splice(at, 0, ...twin.map)
  }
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
  'Výpis a text': '#565a92',
  Python: '#52647a',
  ...carGroups,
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
add('sendByte','Displej','@ zapiš osm bitů @','@.write_byte(@)',['registr','85'],'Zadej číslo 0 až 255. Blok sám odešle všech osm bitů a nastaví výstupy registru najednou.')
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
add('ledOnboard','Komponenty','@ = vestavěná LED na desce','@ = Pin("LED", Pin.OUT)',['led'],'Zelená LED přímo na Pico W nepotřebuje dráty ani rezistor. Pojmenuj ji a připoj blok zapni, vypni nebo přepni.')
add('chipADC','Komponenty','@ = teplotní čidlo čipu','@ = ADC(4)',['cip'],'Čti přes read_u16(). Naměřené napětí odpovídá teplotě čipu, ne místnosti. Simulace vrací stálou ukázkovou hodnotu.')
add(
  'led',
  'Komponenty',
  '@ = výstup GP @',
  '@ = Pin(@, Pin.OUT)',
  ['led', '0'],
  'Pojmenuj digitální výstup a vyber GPIO. Třeba LED na GP4 pak ovládáš příkazy zapni a vypni.',
)
add(
  'button',
  'Komponenty',
  '@ = vstup GP @ s @',
  '@ = Pin(@, Pin.IN, @)',
  ['tlacitko', '1', 'Pin.PULL_UP'],
  'U tlačítka s PULL_UP přečteš v klidu 1. Stisk spojí vstup s GND a přečteš 0.',
)
add(
  'adc',
  'Komponenty',
  '@ = analogový vstup GP @',
  '@ = ADC(Pin(@))',
  ['svetlo', '26'],
  'Pojmenuj analogový vstup pro měření napětí od 0 do 3,3 V. Vyber GP26, GP27 nebo GP28.',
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
  '@ střída @ (0–65535)',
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
  add('tm_' + id, 'Displej', '@ ' + help + ' ( @ )', '@.' + id + '(@)', ['displej', args], help)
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
  add(key, 'Smyčky', key === 'break' ? 'ukonči smyčku (break)' : 'další opakování (continue)', key, [], key === 'break' ? 'Ukončí smyčku.' : 'Přejde na další opakování.')
add(
  'def',
  'Funkce',
  'definuj @ ( @ )',
  'def @(@):',
  ['moje_funkce', ' '],
  'Vlastní funkce. Parametry odděl čárkou. Její volání najdeš v nabídce Moje funkce.',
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
  '@ = přepočítej měření ADC @ z 0–65535 na 0 až @',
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
add('decrease','Proměnné','sniž @ o @','@ -= @',['zbyva','1'],'Odčítá od současné hodnoty. Před odpočtem nastav počáteční číslo.')
add('multiply','Proměnné','vynásob @ číslem @','@ *= @',['x','2'],'Vynásobí současnou hodnotu proměnné a výsledek do ní uloží. Nejdřív nastav počáteční číslo.')
add('setItem','Seznamy','v @ nastav položku [ @ ] na @','@[@] = @',['body','0','1'],'V seznamu nahraď existující položku od indexu 0. Ve slovníku zadej klíč, který může být i nový.')
add('delItem','Seznamy','v @ smaž položku [ @ ]','del @[@]',['body','0'],'Smaže klíč slovníku nebo položku seznamu. Následující indexy seznamu se posunou o jedno zpět.')
add('removeItem','Seznamy','z @ odeber hodnotu @','@.remove(@)',['body','5'],'Odebere první výskyt hodnoty. Pokud chybí, nastane ValueError. Předem ověř členství pomocí in.')
add('insertItem','Seznamy','do @ na index @ vlož @','@.insert(@, @)',['body','0','5'],'Na index 0 vložíš položku na začátek. Původní položky se posunou, žádná se nepřepíše.')
add('sortList','Seznamy','seřaď @ vzestupně','@.sort()',['body'],'Změní pořadí přímo v seznamu. Pokud chceš původní pořadí zachovat, použij sorted.')
add('popLast','Seznamy','z @ odeber poslední položku','@.pop()',['body'],'Zkrátí neprázdný seznam o poslední položku. Pro uložení odebrané hodnoty vyber výraz pop.')
add('popItem','Seznamy','z @ vyjmi položku na indexu @','@.pop(@)',['body','0'],'Odebere prvek podle indexu. Pro získání odebrané hodnoty použij výraz pop.')
add('unpack','Proměnné','rozbal do @ a @ hodnoty @','@, @ = @',['x','y','bod'],'Rozděl dvě hodnoty podle pořadí do dvou proměnných. Počet hodnot musí přesně odpovídat.')
add('retEmpty','Funkce','ukonči funkci (return)','return',[],'Ihned ukončí funkci bez výsledku. Volající dostane None.')
add('catchAs','Python','zachyť chybu (except) @ jako @','except @ as @:',['ValueError','chyba'],'Připoj za try. Pokud nastane uvedená chyba, můžeš ve větvi vypsat její podrobnosti.')
add('catchType','Python','zachyť chybu (except) @','except @:',['ValueError'],'Připoj za try. Větev zachytí jen vybraný druh chyby, ostatní zůstanou viditelné.')
add('endOnly','Výpis a text','vypiš jen zakončení @','print(end=@)',['"."'],'Vypíše samotné zakončení bez dalších hodnot. Místo výchozího odřádkování tak můžeš připojit například tečku.')
add('printEnd','Výpis a text','vypiš @ a zakonči @','print(@, end=@)',['"Ahoj"','" "'],'Místo odřádkování použij mezeru nebo prázdný text. Další výpis pokračuje na stejném řádku.')
add('deinit','Ovládání','vypni PWM @','@.deinit()',['vystup'],'Ukončí generování pulzů. Na desce může zastavit i druhý kanál stejného časovače.')
add('us','Čas','čekej @ µs','sleep_us(@)',['100'],'Tisíc mikrosekund je jedna milisekunda. Simulace tak krátké intervaly pouze přibližuje.')
defs.unpack.regex = /^(\w+), (\w+) = (.+)$/
defs.catchAs.regex = /^except (\w+) as (\w+):$/
defs.catchType.regex = /^except (\w+(?:\.\w+)*|\([\w., ]+\)):$/
defs.setItem.regex = /^(\w+)\[(.+?)\] = (.+)$/
defs.delItem.regex = /^del (\w+)\[(.+)\]$/
add('increase', 'Proměnné', 'zvyš @ o @', '@ += @', ['x', '1'], 'Přičte číslo k proměnné. U textu připojí další text na konec.')
add(
  'set',
  'Proměnné',
  '@ = @',
  '@ = @',
  ['x', '0'],
  'Uloží číslo, text nebo výsledek výrazu. Použij +, -, *, /, //, %, int(x), str(x).',
)
defs.set.regex = /^([A-Za-z_]\w*) = (.+)$/
add('printEmpty','Výpis a text','vypiš prázdný řádek','print()',[],'V Terminálu vynechá řádek. Oddělí tak od sebe části výpisu.')
add('print', 'Výpis a text', 'vypiš @', 'print(@)', ['"Ahoj!"'], 'Vypíše hodnoty do Terminálu. Další hodnotu přidáš tlačítkem +. Od dvou hodnot můžeš zvolit oddělovač.')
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
for (const key of ['try', 'except', 'finally'] as const)
  add(key, 'Python', ({try:'zkus (try)',except:'při chybě (except)',finally:'vždy nakonec (finally)'})[key], key + ':', [], 'Ošetření výjimek. K try přidej except nebo finally.')
add('pass','Python','nic nedělej (pass)','pass',[],'Drží místo v prázdné větvi nebo funkci, dokud do ní nedáš skutečný příkaz.')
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
add('raw', 'Python', 'Python @', '@', ['pass'], 'Vlastní řádek Pythonu.')
for (const c of carStatements) add(c.id, c.group, c.title, c.pattern, c.defaults, c.help)
// Commands that make sense on both devices. The rest belongs to one of them.
const shared = new Set(['Podmínky','Smyčky','Proměnné','Funkce','Matematika','Seznamy','Výpis a text','Python','Moje názvy'])
export function usable(id: string) {
  if (id.startsWith('car_')) return onCar()
  return !onCar() || id === 'sec' || id !== 'map' && shared.has(defs[id]?.group)
}
// The guide writes some texts in single quotes, a fixed choice knows only one spelling.
const quoted = (v: string) => /^'[^'"\\]*'$/.test(v) ? '"' + v.slice(1, -1) + '"' : v
function valid(arg: Command['args'][number], v: string) {
  if (Array.isArray(arg)) return arg.some(([, option]) => option === quoted(v))
  if (arg === 'Pad') return /^"(?!video")[^"'\\\n]{1,31}"$/.test(quoted(v))
  if (arg === '=' || arg === 'Function' || arg.startsWith('#')) return /^[A-Za-z_]\w*$/.test(v)
  if (!v.trim() || v !== v.trim()) return false
  // A comma outside brackets or a named argument belongs to the call, not to its value.
  const call = parser.parse('f(' + v + ')').topNode.firstChild?.firstChild
  const list = call?.getChild('ArgList')
  return call?.name === 'CallExpression' && call.to === v.length + 3 && !list?.getChild('AssignOp') &&
    (arg === 'List' || !list?.getChild(',')) && !inspect('v = [' + v + ']').errors.length
}
// Tries every place where the text between two values may start, texts can contain the same signs.
export function carFields(c: Command, text: string) {
  const pieces = c.pattern.split('@')
  if (!text.startsWith(pieces[0])) return
  const fields: string[] = []
  function next(k: number, from: number): boolean {
    if (k === c.args.length) return from === text.length
    const piece = pieces[k + 1]
    for (let to = piece ? text.indexOf(piece, from + 1) : text.length; to > from; to = piece ? text.indexOf(piece, to + 1) : -1) {
      const v = text.slice(from, to)
      if (!valid(c.args[k], v)) continue
      fields[k] = Array.isArray(c.args[k]) || c.args[k] === 'Pad' ? quoted(v) : v
      if (next(k + 1, to + piece.length)) return true
    }
    return false
  }
  return next(0, pieces[0].length) ? fields.slice(0, c.args.length) : undefined
}
// A command without values is exact, it wins over one that would take the same text as a value.
const exactFirst = (list: Command[]) => [...list.filter(c => !c.args.length), ...list.filter(c => c.args.length)]
const carOrder = { statements: exactFirst(carStatements), values: exactFirst(carValues) }
function carMatch(commands: Command[], text: string) {
  for (const c of commands) {
    const fields = carFields(c, text)
    if (fields) return { id: c.id, fields }
  }
}
export const matchCarValue = (text: string) => onCar() ? carMatch(carOrder.values, text) : undefined
export const render = (d: Def, fields = d.defaults) => {
  let i = 0
  return d.pattern.replace(/@/g, () => fields[i++] ?? '')
}
const tokens = /[rbfuRBFU]{0,2}(?:"""[^]*?"""|'''[^]*?'''|"(?:\\[^]|[^"\\])*"|'(?:\\[^]|[^'\\])*')|\d[\w.]*(?:(?<=[eE])[+-]\d+)?|\.\d+|[\p{L}_][\p{L}\p{N}_]*|\*\*=|\/\/=|<<=|>>=|<<|>>|->|[-+*/%&|^=!<>:]=|\*\*|\/\/|\S/gu
const words = new Set(['if','elif','else','while','for','in','is','and','or','not','return','except','as','import','from','del','global','lambda','await','async','def','class','with','assert','raise','yield','try','finally'])
const isOperator = (s: string) => /^(?:->|[-+*/%&|^=!<>@~]+|:=)$/.test(s)
// Students leave out spaces or add extra ones. The blocks know a single spelling,
// so only the gaps between tokens may change here, never the tokens themselves.
export function spaced(text: string) {
  const list = text.match(tokens) || []
  if (list.join('') !== text.split(/\s+/).join('') && list.join('').replace(/\s/g,'') !== text.replace(/\s/g,'')) return text
  const stack: string[] = []
  let result = '', prev = '', unary = false
  for (const token of list) {
    const named = token === '=' && stack.at(-1) === '('
    const afterNamed = prev === '=' && stack.at(-1) === '('
    const operator = isOperator(token)
    const start = !prev || /^[([{,:]$/.test(prev) || isOperator(prev) || words.has(prev)
    let gap = true
    if (!prev || /^[([{.]$/.test(prev) || /^[)\]},.:]$/.test(token) || named || afterNamed || unary) gap = false
    else if (/^[([]$/.test(token)) gap = start
    else if (prev === ':') gap = stack.at(-1) !== '['
    result += (gap ? ' ' : '') + token
    unary = operator && start && !named || token === '@' && !prev
    if (/^[([{]$/.test(token)) stack.push(token)
    if (/^[)\]}]$/.test(token)) stack.pop()
    prev = token
  }
  return result
}
export function matchLine(text: string) {
  if (text.includes('=') || text.includes(';')) {
    const statement = parser.parse(text).topNode.firstChild
    if (statement?.name === 'StatementGroup' || statement?.name === 'AssignStatement' &&
        statement.getChildren('AssignOp').length > 1) return {id:'raw',fields:[text]}
  }
  const own = onCar() && carMatch(carOrder.statements, text)
  if (own) return own
  const connect = !onCar() && text.match(/^(\w+)\.connect\(/)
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
    if (id === 'device' || id.startsWith('direct_') || id === 'raw' || id === 'call' || id === 'dict' || id === 'wifi_connect' || id.startsWith('car_') || !usable(id)) continue
    // Rozdělení podle samotné čárky by poškodilo vnořená volání a text.
    if (['insertItem','printEnd','drawText','drawPoint','turnSteps','pixelRGB','lcdLine','backlight','shift','climate','tm_pair', 'tm_scrollDelay', 'tm_segments', 'rangeStep'].includes(id)) {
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
    if (/^@ (=|\+=|-=|\*=) /.test(d.pattern) && !/^[a-zA-Z_]\w*$/.test(m[1])) continue
    // Without this a sum such as a + b * 100 would lose its original order.
    if (Object.hasOwn(sensors,id) && !/^\w+$/.test(m[2])) continue
    if (id === 'map' && (operand(m[2],'*') !== m[2] || operand(m[3],'*',true) !== m[3])) continue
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
  const needs: Record<string, string[]> = onCar() ? carNeeds : {
    machine: ['Pin', 'ADC', 'PWM', 'I2C'],
    pie_kit: kitModules,
    pie_i2c: Object.values(sensors).map(s => s.model),
    pie_events: ['schedule', 'every', 'on_press', 'on_release', 'run_events'],
    math: ['sqrt'],
    time: ['sleep', 'sleep_ms', 'sleep_us', 'ticks_us', 'ticks_ms', 'ticks_diff'],
    random: ['randint', 'choice', 'uniform'],
    tm1637: ['TM1637'],
    network: ['WLAN'],
  }
  const explicit = new Set<string>()
  const bound = new Set<string>()
  const calls = new Set<string>()
  const modules = new Set<string>()
  const read = new Set<string>()
  parser.parse(code).iterate({enter(ref) {
    const n = ref.node
    const name = n.getChild('VariableName')
    if(n.name==='VariableName')read.add(code.slice(n.from,n.to))
    if(onCar()&&n.name==='AssignStatement')for(let item=n.firstChild;item&&item.name!=='AssignOp';item=item.nextSibling)
      if(item.name==='VariableName')bound.add(code.slice(item.from,item.to))
    if(n.name==='FunctionDefinition' && name) bound.add(code.slice(name.from,name.to))
    if(n.name==='ParamList')for(let item=n.firstChild;item;item=item.nextSibling)
      if(item.name==='VariableName'&&item.prevSibling?.name!=='AssignOp')bound.add(code.slice(item.from,item.to))
    if(n.name==='CallExpression' && n.firstChild?.name==='VariableName')
      calls.add(code.slice(n.firstChild.from,n.firstChild.to))
    if(n.name==='MemberExpression' && n.firstChild?.name==='VariableName')
      modules.add(code.slice(n.firstChild.from,n.firstChild.to))
    if(n.name!=='ImportStatement')return
    const start=n.getChild('import')
    if(!start)return
    const from=n.getChild('from')
    const module=from?code.slice(from.to,start.from).trim():''
    for(let item=start.nextSibling;item;item=item.nextSibling) {
      if(item.name==='*')explicit.add(module+'.*')
      if(item.name!=='VariableName' || item.nextSibling?.name==='as' || item.prevSibling?.name==='.')continue
      const symbol=code.slice(item.from,item.to)
      bound.add(symbol)
      if(module)explicit.add(module+'.'+symbol)
    }
  }})
  // Vilib, key and the names of keys for AI are used without a call.
  const needed = (name:string) => (calls.has(name) || onCar() && (['Vilib','key','ActionStatus'].includes(name) ? modules.has(name) : secretKeys.includes(name) && read.has(name))) && !bound.has(name)
  const missing: string[] = []
  const taken = new Set<string>()
  // gpiozero and the libraries of the car both have LED and Buzzer, the pin tells them apart.
  const twins: Record<string, string> = onCar() ? { LED: 'picarx.led', Buzzer: 'robot_hat' } : {}
  const plain = new Set(onCar() ? gpioUses(code).map(use => use.type) : [])
  for (const [name, other] of Object.entries(twins)) {
    const own = plain.has(name) ? 'gpiozero' : other, wrong = own === other ? 'gpiozero' : other
    if (calls.has(name) && explicit.has(wrong + '.' + name) && !explicit.has(own + '.' + name) && !explicit.has(own + '.*')) bound.delete(name)
  }
  for (const [module, names] of Object.entries(needs)) {
    const required = names.filter(
      (name) =>
        needed(name) && !taken.has(name) && !(twins[name] && (module === 'gpiozero') !== plain.has(name)) &&
        !explicit.has(module+'.*') && !explicit.has(module+'.'+name),
    )
    required.forEach(name => taken.add(name))
    if (required.length) missing.push('from ' + module + ' import ' + required.join(', '))
  }
  if (onCar()) return missing
  if (needed('async_sleep_ms'))
    missing.push('from asyncio import sleep_ms as async_sleep_ms')
  if (modules.has('network') && !bound.has('network'))
    missing.push('import network')
  if (modules.has('asyncio') && !bound.has('asyncio')) missing.push('import asyncio')
  return missing
}
import {syntaxHints,withoutText,codeWarnings,indentation,scopes} from './diagnostics'
// The same advice as after a run, but before it.
function absentImports(code:string){
  const rows=code.split('\n').map(withoutText)
  const own=(name:string)=>new RegExp('^\\s*(?:class\\s+'+name+'\\b|(?:\\w+\\s*,\\s*)*'+name+'\\s*(?:,\\s*\\w+\\s*)*=(?!=))|\\bfor\\s+'+name+'\\b|\\bdef\\s+\\w+\\([^)]*\\b'+name+'\\b|\\bimport\\b.*\\b'+name+'\\b|\\bas\\s+'+name+'\\b','m').test(rows.join('\n'))
  const found:string[]=[]
  const tell=(name:string,line:string,use:string)=>{
    const at=rows.findIndex(row=>new RegExp('(?<![\\w.])'+name+use).test(row))
    if(at>=0&&!own(name))found.push('Řádek '+(at+1)+' · Chybí import. Na začátek programu přidej '+line+'.')
  }
  for(const line of imports(code)){
    const names=line.match(/^from [\w.]+ import (?:\w+ as )?(.+)$/)?.[1].split(', ')
    if(names)tell(names.find(name=>!own(name))||names[0],line,onCar()?'\\b':'\\s*\\(')
    else tell(line.slice(7),line,'\\.\\w')
  }
  for(const name of onCar()?['time','random','math','readchar','threading','json','re','os','robot_hat']:['machine','time','random','math'])tell(name,'import '+name,'\\.[a-zA-Z]')
  return found
}
// Limits of the car, wrong part names and pins that the car already uses.
export function carChecks(code: string) {
  const errors: string[] = gpioChecks(code)
  const rows = code.split('\n')
  const at = (i: number, text: string) => errors.push('Řádek ' + (i + 1) + ' · ' + text)
  const car = rows.some(s => /^\s*\w+\s*=\s*Picarx\(/.test(s))
  const cars = rows.flatMap((s, i) => /^\s*\w+\s*=\s*Picarx\(/.test(s) ? [i] : [])
  if (cars.length > 1) at(cars[1], 'Program má dvě auta. Nech jen jedno připojení Picarx().')
  const taken: Record<string, string> = { D2: 'ultrazvuk', D3: 'ultrazvuk', D4: 'levý motor', D5: 'pravý motor', P0: 'otáčení kamery', P1: 'náklon kamery', P2: 'řízení', P12: 'pravý motor', P13: 'levý motor', A0: 'čidlo čáry', A1: 'čidlo čáry', A2: 'čidlo čáry' }
  rows.forEach((row, i) => {
    const s = row.trim()
    if (!s || s.startsWith('#')) return
    for (const c of Object.values(carById)) {
      if (c.only) {
        const own = carFields(c, s) || carFields(c, s.replace(/^\w+\s*=\s*/, '')), engine = own && classOf(code, own[0])
        if (engine && /^(Piper|EdgeTTS|Espeak|Pico2Wave|OpenAI_TTS)$/.test(engine) && !c.only.includes(engine)) at(i, 'Hlas ' + engine + ' tento příkaz nezná. Patří k: ' + c.only.join(', ') + '.')
      }
      if (!c.limits) continue
      const fields = carFields(c, s)
      if (!fields) continue
      for (const [k, [low, high]] of Object.entries(c.limits)) {
        const n = Number(fields[Number(k)])
        if (Number.isFinite(n) && (n < low || n > high)) at(i, 'Hodnota ' + n + ' je mimo rozsah. Zadej číslo od ' + low + ' do ' + high + '.')
      }
      break
    }
    if (car) for (const m of s.matchAll(/\b(?:Pin|PWM|ADC|Servo)\(["']([DPA]\d+)["']/g))
      if (taken[m[1]]) at(i, 'Vývod ' + m[1] + ' už používá auto (' + taken[m[1]] + '). Vyber jiný.')
    if (/api_key\s*=\s*(""|'')/.test(s)) at(i, 'Klíč k AI je prázdný. Použij from secret import MISTRAL_API_KEY, simulace skutečný klíč nepotřebuje.')
    const plainKey = s.match(/^(\w+)\s*=\s*["'](?!ollama)[^"'\s]{12,}["']/)?.[1]
    if (/(?:api_key|\b\w*API_KEY)\s*=\s*["'](?!ollama)[^"']{12,}["']|\bsk-[\w-]{16,}/.test(s) || plainKey && new RegExp('\\bapi_key\\s*=\\s*' + plainKey + '\\b').test(code)) at(i, 'Klíč k AI do projektu nepatří. Ulož ho na Raspberry Pi do souboru secret.py a použij from secret import MISTRAL_API_KEY.')
    // These classes have their own address, a second one stops the program on the car.
    const service = s.match(/\b(OpenAI|Gemini|Qwen|Grok|Deepseek|Doubao)\(/)?.[1]
    if (service && /\bMISTRAL_API_KEY\b|["'](?:open-)?mi[ns]\w*tral-|api\.mistral\.ai/.test(s)) at(i, service + ' je jiná služba než Mistral. Pro Vibe použij blok AI Vibe od Mistralu, tedy LLM s base_url="' + vibeUrl + '".')
    else if (service && /\bbase_url\s*=/.test(s)) at(i, service + ' má adresu nastavenou sám. Vlastní base_url patří ke třídě LLM.')
    const picoLibrary = s.match(/^(?:from|import)\s+(pie_kit|pie_i2c|pie_vl53|pie_events)\b/)?.[1]
    if (picoLibrary) at(i, picoLibraryTip(picoLibrary))
    for (const name of s.match(/^from\s+(?:gpiozero|pie_pi)\s+import\s+(.+)/)?.[1].split(',') || []) {
      const tip = homeTip(name.trim().split(/\s/)[0], s.split(/\s+/)[1])
      if (tip) at(i, tip)
    }
    if (/^(from|import)\s+(machine|tm1637|network)\b|\b(sleep|ticks)_(ms|us|diff|add)\b/.test(s)) at(i, 'Tento příkaz patří k Raspberry Pi Pico. Tady použij knihovnu gpiozero a čekání sleep v sekundách.')
  })
  return errors
}
export function checks(code: string) {
  const pwm=new Map<number,number>()
  const used = new Set<string>(),
    errors: string[] = []
  if (onCar()) errors.push(...carChecks(code))
  else for (const m of code.matchAll(/^[ \t]*\w+\s*=\s*\w+\s*\([^#\n]*/gm)) {
    for (const pin of m[0].matchAll(/\bPin\(\s*(-?\d+)\s*(?=[,)])/g)) {
      const n=Number(pin[1])
      if(n<0||n>28||[23,24,25].includes(n))errors.push('GP'+n+' není na vývodech Pico W. '+(n===25?'Pro vestavěnou LED použij Pin("LED").':'Vyber GP0 až GP22 nebo GP26 až GP28.'))
      if(m[0].includes('PWM(')){
        const previous=pwm.get(n%16)
        if(previous!==undefined && previous!==n)errors.push('GP'+previous+' a GP'+n+' sdílejí kanál PWM. Pro nezávislou střídu zvol jiný kanál.')
        pwm.set(n%16,n)
      }
      if (used.has(pin[1])) errors.push('GP' + pin[1] + ' má více přiřazení. Zvol jiný vývod nebo sdílej jednu definici.')
      used.add(pin[1])
      if (m[0].includes('ADC(') && !/^2[678]$/.test(pin[1])) errors.push('ADC vyžaduje GP26–GP28.')
    }
  }
  for (const h of syntaxHints(code)) errors.push('Řádek '+h.line+' · '+h.message)
  for (const w of codeWarnings(code)) errors.push(w.text)
  if(!errors.length||!inspect(code).errors.length)errors.push(...absentImports(code))
  return [...new Set(errors)]
}
