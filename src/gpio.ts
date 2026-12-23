import type { Command, Option } from './picar'
import { channelPin, hatPins, piGpio } from './piBoard'
import { sensors } from './sensors'
// Commands of the gpiozero library, which is a part of Raspberry Pi OS.
// https://gpiozero.readthedocs.io
export const gpioGroup = 'Vývody GPIO', kitGroup = 'Moduly a čidla'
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
define('digit', kitGroup, '@ ukaž číslici @', '@.value = str(@)', ['#gseven', 'Number'], ['cislice', '7'], 'Zobrazí jednu číslici 0 až 9.', { words: 'sedmisegment displej číslo', limits: { 1: [0, 9] } })
define('value', gpioGroup, '@ nastav na @', '@.value = @', ['#gpwm|gled|gout|gbar', 'Number'], ['lampa', '0.5'],
  'Číslo od 0 do 1. Nula je vypnuto, 0.5 poloviční výkon a 1 plný výkon. LED sloupec při 0.5 rozsvítí polovinu dílků.', { words: 'jas stmívání výkon rychlost PWM', limits: { 1: [0, 1] } })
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
define('read', gpioGroup, '@ hodnota', '@.value', ['#gpwm|gled|gout|gbtn|gadc|gbar'], ['lampa'], 'Přečte nastavenou hodnotu. U tlačítka je 1 při stisku a 0 v klidu, analogový vstup měří od 0 do 1.', { output: 'Number', words: 'stav přečti jas analog měření potenciometr fotorezistor joystick' })

// Parts that measure a voltage or show numbers, texts and pictures.
define('analog', parts, '@ = analogový vstup na kanálu @', '@ = MCP3008(channel=@)', ['=', Array.from({ length: 8 }, (_, i): Option => ['CH' + i, String(i)])], ['analog', '0'],
  'Měří napětí přes převodník MCP3008, například z potenciometru, fotorezistoru nebo joysticku. Převodník používá GPIO8 až GPIO11.', { makes: 'gadc', words: 'ADC potenciometr fotorezistor joystick světlo zvuk gpiozero' })
define('volt', gpioGroup, '@ napětí ve V', '@.voltage', ['#gadc'], ['analog'], 'Přepočítá analogové měření na 0 až 3,3 V.', { output: 'Number', words: 'analog volt měření' })
define('bar', parts, '@ = LED sloupec na' + ' @'.repeat(10), '@ = LEDBarGraph(' + Array(10).fill('@').join(', ') + ')', ['=', ...Array(10).fill(pins)], ['sloupec', '17', '27', '22', '5', '6', '13', '19', '26', '16', '20'],
  'Deset LED v jednom pouzdře. Vývody jsou v pořadí od prvního dílku.', { makes: 'gbar', words: 'ukazatel hladina bargraf gpiozero' })
define('level', kitGroup, '@ rozsviť dílků @', '@.lit_count = @', ['#gbar', 'Number'], ['sloupec', '5'], 'Rozsvítí zadaný počet dílků od začátku sloupce, ostatní zhasne.', { words: 'hladina ukazatel LED', limits: { 1: [0, 10] } })
define('segOn', kitGroup, '@ zapni položku @', '@[@].on()', ['#gbar|gseven', 'Number'], ['sloupec', '0'], 'Rozsvítí jeden dílek a ostatní nechá být, takže složíš vlastní vzor. První dílek sloupce má číslo 0. U sedmisegmentu jsou úseky a až g čísla 0 až 6 a tečka 7. Funguje i pro seznam LED.', { words: 'dílek úsek segment vzor bity LED sloupec sedmisegment seznam' })
define('segOff', kitGroup, '@ vypni položku @', '@[@].off()', ['#gbar|gseven', 'Number'], ['sloupec', '0'], 'Zhasne jeden dílek a ostatní nechá být. Dílky se číslují od 0. Funguje i pro seznam LED.', { words: 'dílek úsek segment vzor bity LED sloupec sedmisegment seznam' })
define('seven', parts, '@ = sedmisegment a @ b @ c @ d @ e @ f @ g @ tečka @', '@ = LEDCharDisplay(' + Array(7).fill('@').join(', ') + ', dp=@)', ['=', ...Array(8).fill(pins)], ['cislice', '17', '27', '5', '6', '12', '19', '26', '13'],
  'Jedna číslice se společnou katodou. Vývody patří úsekům a až g a tečce.', { makes: 'gseven', words: 'displej číslo gpiozero' })
define('shift', parts, '@ = registr 74HC595 data @ hodiny @ zápis @', '@ = Shift595(data=@, clock=@, latch=@)', ['=', pins, pins, pins], ['registr', '17', '27', '22'], 'Posuvný registr rozšíří tři vývody GPIO na osm výstupů.', { makes: 'gshift', words: 'výstupy bity' })
define('byte', kitGroup, '@ pošli číslo @', '@.write_byte(@)', ['#gshift', 'Number'], ['registr', '170'], 'Osm bitů čísla nastaví osm výstupů QA až QH. Nula vše vypne.', { words: 'registr bity výstupy', limits: { 1: [0, 255] } })
define('tm', parts, '@ = displej TM1637 CLK @ DIO @', '@ = TM1637(clk=@, dio=@)', ['=', pins, pins], ['displej', '23', '24'], 'Displej se čtyřmi číslicemi.', { makes: 'gtm', words: 'číslo hodiny sedmisegment' })
define('number', kitGroup, '@ ukaž číslo @', '@.number(@)', ['#gtm', 'Number'], ['displej', '42'], 'Celé číslo od −999 do 9999.', { words: 'displej TM1637 zobraz', limits: { 1: [-999, 9999] } })
define('show', kitGroup, '@ ukaž text @', '@.show(@)', ['#gtm', 'Any'], ['displej', '"AHOJ"'], 'Ukáže první čtyři znaky bez háčků a čárek.', { words: 'displej TM1637 zobraz nápis' })
define('scroll', kitGroup, '@ posouvej text @', '@.scroll(@)', ['#gtm', 'Any'], ['displej', '"AHOJ PI"'], 'Delší text projede po displeji. Program počká na konec.', { words: 'displej TM1637 nápis běžící' })
define('scrollDelay', kitGroup, '@ posouvej text @ po @ s', '@.scroll(@, delay=@)', ['#gtm', 'Any', 'Number'], ['displej', '"AHOJ PI"', '0.25'], 'Delší text projede po displeji zvolenou rychlostí. Číslo je čas mezi posuny v sekundách.', { words: 'displej TM1637 nápis běžící rychlost', limits: { 2: [0, 10] } })
define('segments', kitGroup, '@ úseky @ od pozice @', '@.write(@, @)', ['#gtm', 'Any', 'Number'], ['displej', '[63]', '0'], 'Vlastní znak ze sedmi úseků. Úsek a má hodnotu 1, b 2, c 4, d 8, e 16, f 32 a g 64, čísla sečti. Pozice jsou 0 až 3. Tvar, který není číslice ani písmeno, simulace ukáže jako pomlčku.', { words: 'displej TM1637 segmenty maska vzor znak', limits: { 2: [0, 3] } })
define('pair', kitGroup, '@ ukaž dvojici @ : @', '@.numbers(@, @)', ['#gtm', 'Number', 'Number'], ['displej', '12', '30'], 'Dvě čísla s dvojtečkou, například hodiny a minuty.', { words: 'displej TM1637 hodiny čas', limits: { 1: [-9, 99], 2: [-9, 99] } })
define('bright', kitGroup, '@ jas displeje @', '@.brightness(@)', ['#gtm', 'Number'], ['displej', '5'], 'Jas od 0 do 7. I nula slabě svítí.', { words: 'displej TM1637', limits: { 1: [0, 7] } })
define('lcd', parts, '@ = textový displej Grove LCD', '@ = GroveLCD()', ['='], ['lcd'], 'Displej se dvěma řádky po 16 znacích na sběrnici I²C, tedy na GPIO2 a GPIO3.', { makes: 'glcd', words: 'text nápis I2C' })
define('line', kitGroup, '@ na řádek @ napiš @', '@.line(@, @)', ['#glcd', [['1', '1'], ['2', '2']], 'Any'], ['lcd', '1', '"Ahoj"'], 'Přepíše jeden řádek. Místo písmen s háčky ukáže otazník.', { words: 'displej LCD text nápis' })
define('backlight', kitGroup, '@ podsvícení červená @ zelená @ modrá @', '@.backlight(@, @, @)', ['#glcd', 'Number', 'Number', 'Number'], ['lcd', '0', '120', '255'], 'Barva pozadí displeje, každá složka je od 0 do 255.', { words: 'displej LCD barva', limits: { 1: [0, 255], 2: [0, 255], 3: [0, 255] } })
define('oled', parts, '@ = displej OLED 128 × 64', '@ = Oled128()', ['='], ['platno'], 'Grafický displej SSD1306 na sběrnici I²C, tedy na GPIO2 a GPIO3.', { makes: 'goled', words: 'kreslení text I2C' })
define('text', kitGroup, '@ napiš @ na x @ y @', '@.draw_text(@, @, @)', ['#goled', 'Any', 'Number', 'Number'], ['platno', '"Ahoj"', '0', '0'], 'Napíše text bez háčků od zadaného bodu. Levý horní roh má polohu 0, 0.', { words: 'displej OLED nápis', limits: { 2: [0, 127], 3: [0, 63] } })
define('dot', kitGroup, '@ nakresli bod x @ y @', '@.dot(@, @)', ['#goled', 'Number', 'Number'], ['platno', '64', '32'], 'Rozsvítí jeden bod. Osa x je 0 až 127, osa y 0 až 63.', { words: 'displej OLED kresli', limits: { 1: [0, 127], 2: [0, 63] } })
define('erase', kitGroup, '@ smaž obraz', '@.erase()', ['#goled'], ['platno'], 'Smaže celý displej.', { words: 'displej OLED vyčisti' })
define('ranger', parts, '@ = ultrazvuk Grove na @', '@ = GroveRange(@)', ['=', pins], ['dalkomer', '5'], 'Dálkoměr s jedním signálním vodičem.', { makes: 'granger', words: 'vzdálenost sonar' })
define('cm', kitGroup, '@ vzdálenost v cm', '@.cm()', ['#granger'], ['dalkomer'], 'Vzdálenost překážky. Nula znamená, že se ozvěna nevrátila.', { output: 'Number', words: 'ultrazvuk měření' })
define('dht', parts, '@ = teploměr DHT na @ typ @', '@ = GroveDHT(@, @)', ['=', pins, [['DHT11', '11'], ['DHT22', '22']]], ['teplomer', '4', '22'], 'Čidlo teploty a vlhkosti. Typ najdeš na jeho pouzdru.', { makes: 'gdht', words: 'teplota vlhkost' })
define('sample', kitGroup, '@ změř teplotu a vlhkost', '@.sample()', ['#gdht'], ['teplomer'], 'Provede jedno měření. Mezi měřeními čekej aspoň 2 s.', { words: 'DHT klima' })
define('celsius', kitGroup, '@ teplota (°C)', '@.celsius()', ['#gdht'], ['teplomer'], 'Teplota z posledního měření.', { output: 'Number', words: 'DHT klima' })
define('relative', kitGroup, '@ vlhkost (%)', '@.relative()', ['#gdht'], ['teplomer'], 'Vlhkost z posledního měření.', { output: 'Number', words: 'DHT klima' })
define('stepper', parts, '@ = krokový motor IN1 @ IN2 @ IN3 @ IN4 @', '@ = Stepper(@, @, @, @)', ['=', pins, pins, pins, pins], ['krokac', '5', '6', '13', '19'], 'Motor 28BYJ-48 s budičem ULN2003.', { makes: 'gstep', words: 'otáčení ULN2003' })
define('turn', kitGroup, '@ otoč o @ půlkroků, čekání @ s', '@.move_steps(@, @)', ['#gstep', 'Number', 'Number'], ['krokac', '1024', '0.002'], 'Celá otáčka má 4096 půlkroků, záporný počet točí opačně. Mezi půlkroky nech aspoň 0.002 s.', { words: 'krokový motor', limits: { 2: [0.002, 1] } })
define('strip', parts, '@ = LED pásek WS2812B', '@ = Strip8()', ['='], ['pasek'], 'Osm barevných LED na jednom vodiči. Data jdou vždy z GPIO10.', { makes: 'gstrip', words: 'neopixel RGB' })
define('paint', kitGroup, '@ LED @ barva červená @ zelená @ modrá @', '@.paint(@, @, @, @)', ['#gstrip', 'Number', 'Number', 'Number', 'Number'], ['pasek', '0', '255', '0', '0'], 'Obarví jednu LED pásku. LED mají čísla 0 až 7, složky barvy 0 až 255.', { words: 'pásek WS2812B', limits: { 1: [0, 7], 2: [0, 255], 3: [0, 255], 4: [0, 255] } })
define('keypad', parts, '@ = klávesnice řádky @ @ @ @ sloupce @ @ @ @', '@ = Keypad4(' + Array(8).fill('@').join(', ') + ')', ['=', ...Array(8).fill(pins)], ['klavesnice', '5', '6', '13', '19', '12', '16', '20', '21'], 'Klávesnice 4 × 4. Nejprve vyber vývody řádků R1 až R4, potom sloupců C1 až C4.', { makes: 'gkey', words: 'tlačítka maticová' })
define('key', kitGroup, '@ stisknutý znak', '@.read_key()', ['#gkey'], ['klavesnice'], 'Znak držené klávesy. Bez stisku vrátí prázdný text.', { output: 'String', words: 'klávesnice číslice' })
define('scan', kitGroup, 'najdi adresy I²C', 'i2c_scan()', [], [], 'Seznam adres všech modulů na GPIO2 a GPIO3 v desítkové soustavě. Například 35 je 0x23 a 68 je 0x44. Prázdný seznam znamená, že nic neodpovídá.', { output: 'List', words: 'scan sběrnice čidlo displej adresa vyhledat' })
const sensorNames: Record<string, string> = { sht31: 'klima', bh1750: 'osvetleni', bme280: 'barometr', lis3dh: 'akcelerometr', vl53l0x: 'laser' }
for (const [id, s] of Object.entries(sensors)) {
  const addresses = s.addresses.map((n): Option => ['0x' + n.toString(16).toUpperCase(), '0x' + n.toString(16).toUpperCase()])
  define(id, parts, '@ = ' + s.model + ' · ' + s.title.toLowerCase() + ', adresa @', '@ = ' + s.model + '(address=@)', ['=', addresses], [sensorNames[id], addresses[0][1]],
    'Čidlo na sběrnici I²C, tedy na GPIO2 a GPIO3. Vyber adresu modulu.', { makes: 'g' + id, words: 'čidlo I2C měření' })
  for (const c of s.channels) define(c.method, kitGroup, '@ ' + c.label.replace(/ BME280$/, '').toLowerCase() + ' (' + c.unit + ')', '@.' + c.method + '()', [`#g${id}`], [sensorNames[id]],
    'Přečte ' + c.label.replace(/ BME280$/, '').toLowerCase() + ' z čidla ' + s.model + ' v ' + c.unit + '.' + (id === 'vl53l0x' ? ' Nula znamená, že je měření mimo dosah.' : ''), { output: 'Number', words: s.model + ' čidlo I2C měření' })
}

export const gpioLabels = {
  gled: 'LED', gpwm: 'stmívaná LED a výkon', grgb: 'barevná LED', gbtn: 'tlačítko', gpir: 'čidlo pohybu', gout: 'digitální výstup', gbuzzer: 'aktivní bzučák', gtone: 'pasivní bzučák', gservo: 'servo na GPIO',
  gadc: 'analogový vstup (MCP3008)', gbar: 'LED sloupec', gseven: 'sedmisegment', gshift: 'registr 74HC595', gtm: 'displej TM1637', glcd: 'textový displej', goled: 'displej OLED', granger: 'ultrazvuk Grove', gdht: 'teploměr DHT',
  gstep: 'krokový motor', gstrip: 'LED pásek', gkey: 'klávesnice 4 × 4', ...Object.fromEntries(Object.entries(sensors).map(([id, s]) => ['g' + id, 'čidlo ' + s.model])),
}
export const gpioNames = ['LED', 'PWMLED', 'RGBLED', 'Button', 'MotionSensor', 'DigitalOutputDevice', 'PWMOutputDevice', 'Buzzer', 'TonalBuzzer', 'AngularServo', 'MCP3008', 'LEDBarGraph', 'LEDCharDisplay']
// Our own library for the parts that gpiozero does not know. The app sends it to the board with the program.
export const piKitNames = ['TM1637', 'Shift595', 'GroveRange', 'GroveDHT', 'GroveLCD', 'Oled128', 'Stepper', 'Strip8', 'Keypad4', 'i2c_scan', ...Object.values(sensors).map(s => s.model)]

// Where a part belongs when the program looks for it in the other library, or in one written for Pico.
export const homeTip = (name: string, from: string) => {
  const home = piKitNames.includes(name) ? 'pie_pi' : gpioNames.includes(name) ? 'gpiozero' : ''
  return home && ['gpiozero', 'pie_pi'].includes(from) && home !== from ? name + ' patří do knihovny ' + home + '. Napiš from ' + home + ' import ' + name + '.' : ''
}
export const picoLibraryTip = (name: string) => 'Knihovna ' + name + ' patří Picu. Součástky pro Raspberry Pi vlož blokem ze skupiny Připojení komponent, správný import se doplní sám.'

// Every part that a program creates on the pins, with the numbers of the pins. Pins counted at run time stay undefined.
const counts: Record<string, number> = { RGBLED: 3, Motor: 2, PhaseEnableMotor: 2, DistanceSensor: 2, Servo: 1, DigitalInputDevice: 1, LineSensor: 1, ...Object.fromEntries([...gpioNames, ...piKitNames].filter(n => n !== 'RGBLED').map(n => [n, 1])),
  LEDBarGraph: 26, LEDCharDisplay: 8, TM1637: 2, Shift595: 3, Stepper: 4, Keypad4: 8 }
// Pins of the shared buses. The system keeps GPIO7 too when SPI is on. Parts with the same bus get along, a part of its own on them does not.
const i2cPins = [2, 3], spi = [7, 8, 9, 10, 11]
const buses: Record<string, number[]> = { MCP3008: spi, Strip8: spi, GroveLCD: i2cPins, Oled128: i2cPins, i2c_scan: i2cPins, ...Object.fromEntries(Object.values(sensors).map(s => [s.model, i2cPins])) }
const pinArgs = /^(pin|red|green|blue|forward|backward|phase|enable|echo|trigger|dp|clk|dio|data|clock|latch|gp)\s*=(?!=)\s*/
const call = new RegExp('(?<![\\w])(' + Object.keys(counts).join('|') + ')\\(((?:[^()]|\\([^()]*\\))*)\\)', 'g')
export type GpioUse = { type: string, pins: (number | undefined)[], args: string, row: number, bus?: number[], channel?: number }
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
  // A call may run over several rows, it belongs to the first of them.
  let row = 0, seen = 0
  for (const m of all.matchAll(call)) {
    const [, type, args] = m
    for (; seen < m.index; seen++) if (all[seen] === '\n') row++
    if (new RegExp('\\b(class|def)\\s+' + type + '\\b').test(all)) continue
    if (buses[type]) {
      const first = args.split(',')[0].trim(), channel = type === 'MCP3008' ? first ? number(args.match(/\bchannel\s*=\s*(\w+)/)?.[1] || first) : 0 : undefined
      found.push({ type, pins: [], args, row: row + 1, bus: buses[type], channel })
      continue
    }
    const list = args.split(/,(?![^(]*\))/).map(s => s.trim()).filter(Boolean)
    const named = list.filter(s => pinArgs.test(s)).map(s => s.replace(pinArgs, ''))
    const values = [...list.filter(s => !/^\w+\s*=(?!=)/.test(s)), ...named].slice(0, counts[type])
    // The Robot HAT has parts of the same names, it calls its pins D0 or P5.
    if (!values.length || values.some(v => /^["'](?!GPIO|BCM|BOARD|J8)/i.test(v) || /^(PWM|Pin)\(/.test(v))) continue
    found.push({ type, pins: values.map(v => number(v)), args, row: row + 1 })
  }
  if (known.size > 20) known.clear()
  known.set(code, found)
  return found
}
export function gpioPinsUsed(code: string) {
  const pins = new Set<number>()
  let unknown = false
  for (const use of gpioUses(code)) {
    for (const n of [...use.pins, ...(use.bus || [])]) if (n === undefined) unknown = true; else pins.add(n)
    if (use.type === 'MCP3008') if (use.channel === undefined) unknown = true; else pins.add(channelPin + use.channel)
  }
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
  for (const { type, bus, row, channel } of uses) {
    const n = bus?.find(n => owner.has(n))
    if (n === 7) at(owner.get(n)!, 'GPIO7 obsadí rozhraní SPI, které potřebuje ' + type + '. Přesuň součástku na jiný vývod.')
    else if (n !== undefined) at(row, type + ' potřebuje GPIO' + n + ', ten ale používá součástka z řádku ' + owner.get(n) + '. Přesuň ji na jiný vývod.')
    if (channel !== undefined && channel > 7) at(row, 'Převodník MCP3008 má jen kanály 0 až 7.')
  }
  const strips = uses.filter(u => u.type === 'Strip8')
  if (strips.length && uses.some(u => u.type === 'MCP3008')) at(strips[0].row, 'LED pásek a převodník MCP3008 potřebují oba GPIO10. V jednom programu použij jen jedno z nich.')
  else if (strips[1]) at(strips[1].row, 'Raspberry Pi řídí jen jeden pásek. Nech jedno připojení Strip8().')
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
