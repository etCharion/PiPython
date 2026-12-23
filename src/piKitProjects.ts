import { dipPins } from './kit'
import { black, blue, build, first, green, orange, red, violet, type PiSample } from './piBuild'
type Tools = Parameters<Parameters<typeof build>[0]>[0]
// Projects for the converter, the displays and the sensors. Most of them are the lessons for Pico rewritten for a Raspberry Pi 4.
const spi = ' Rozhraní SPI jednou zapni příkazem sudo raspi-config nonint do_spi 0.', i2c = ' Sběrnici I²C jednou zapni příkazem sudo raspi-config nonint do_i2c 0.'
const tag = 'Moduly a čidla'
// The converter stands in columns 3 to 10, its channels CH0 to CH7 lead to J3 to J10.
const converter = (t: Tools) => {
  t.part('mcp3008', 0, ...dipPins(3, 16))
  t.wire('3V3', 'A3'); t.wire('B3', 'B4', red); t.wire('GND', 'A5'); t.wire('GND', 'A10')
  t.wire('GP11', 'A6'); t.wire('GP9', 'A7'); t.wire('GP10', 'A8'); t.wire('GP8', 'A9')
}
const divider = (t: Tools, channel: string, column: number) => {
  t.part('ldr', 50, 'C' + column, 'C' + (column + 2))
  t.part('res', 10000, 'E' + (column + 2), 'H' + (column + 2))
  t.wire(channel, 'A' + (column + 2), green); t.wire('GND', 'J' + (column + 2))
}
const source = (t: Tools) => { t.part('supply', 0, 'E24', 'E25'); t.wire('GND', 'A25') }
// Lights in one package. Each GPIO has its own resistor, the other contacts lead to the ground rail.
const lights = (t: Tools, type: string, count: number, gpio: number[]) => {
  const holes = dipPins(14, count)
  t.part(type, 0, ...holes)
  t.wire('GND', '−:1')
  let column = 0
  holes.forEach((hole, i) => {
    // Each wire slants from one row to another and has its own colour, in one row they would merge into a line.
    const from = 'JGIH'[column % 4], to = 'GJGJ'[column % 4]
    const end = (hole[0] === 'F' ? gpio[i] ? to : 'J' : 'A') + hole.slice(1)
    if (!gpio[i]) return t.wire('−:' + (Number(hole.slice(1)) + (hole[0] === 'F' ? 1 : 0)), end, black)
    column++
    t.wire('GP' + gpio[i], 'A' + column); t.part('res', 1000, 'E' + column, 'F' + column); t.wire(from + column, end, [green, blue, orange, violet][(column - 1) % 4])
  })
}
const loop = 'Do části Program · main vlož ze Smyček „opakuj stále“.'
const imports = (library: string, names: string) => ['Do části Importy knihoven vlož dva bloky pod sebe.', 'V prvním vyber ' + library + ' a ' + names + '.', 'Ve druhém vyber time a sleep pro čekání v sekundách.']

export const piKitSamples: PiSample[] = [
  { name: 'Stmívač s potenciometrem', goal: 'Otáčením knoflíku měň jas LED', level: 0, wiring: 3, about: [tag], terms: 'analog adc pwm promenna smycka',
    real: first + ' Zářez na převodníku určuje první vývod.' + spi,
    code: `from gpiozero import MCP3008, PWMLED
from time import sleep
otoceni = MCP3008(channel=0)
lampa = PWMLED(18)
while True:
    jas = otoceni.value
    lampa.value = jas
    print(round(jas * 100), "%")
    sleep(0.1)`, circuit: build(t => { converter(t); t.module('pot', 20, '3V3', 'J3', 'GND'); t.led(18, 13) }),
    notes: [
      { start: 'from gpiozero', title: 'Přidej převodník a LED', steps: imports('gpiozero', 'MCP3008. Přes + přidej PWMLED'), why: 'Raspberry Pi samo napětí nezměří. Udělá to převodník MCP3008 a výsledek pošle programu.' },
      { start: 'otoceni =', title: 'Pojmenuj vstup a výstup', steps: ['Do Připojení komponent vlož „analogový vstup na kanálu“, pojmenuj ho otoceni a vyber CH0.', 'Pod něj vlož „stmívaná LED na“ se jménem lampa a vyber GPIO18.'], why: 'Prostřední vývod potenciometru vede na kanál CH0. LED je připojená přímo k Raspberry Pi.' },
      { start: 'while True', title: 'Změř otočení', steps: [loop, 'Dovnitř dej z nabídky Proměnné a seznamy přiřazení a vlevo napiš jas.', 'Vpravo vlož z Vývodů GPIO „hodnota“ a vyber otoceni.'], why: 'Hodnota je od 0 do 1. Nula znamená 0 V, jednička 3,3 V.' },
      { start: 'lampa.value', title: 'Nastav jas a vypiš ho', steps: ['Z Vývodů GPIO přidej „nastav na“, vyber lampa a vlož jas z Moje názvy.', 'Pod něj připoj „vypiš“ a přes + přidej druhé pole.', 'Do prvního vlož z Matematiky zaokrouhlení a do něj jas × 100, do druhého "%".', 'Nakonec přidej čekání 0.1 sekundy.'], why: 'Měření i jas mají stejný rozsah od 0 do 1, proto je nemusíš přepočítávat. Na procenta převádíš jen výpis.', tryIt: 'Nastav lampě místo jas výraz 1 - jas. Co se změní?', answer: 'Knoflík bude fungovat opačně. Při nejmenším napětí bude LED svítit nejvíc.' },
    ] },
  { name: 'Displej s číslicemi', goal: 'Počítej na displeji od 0 do 9 a ukaž text', level: 1, wiring: 1, about: [tag], terms: 'knihovna ovladac range pruchod text',
    real: first + ' Modul TM1637 napájej z 3V3, aby na GPIO nešlo 5 V.',
    code: `from pie_pi import TM1637
from time import sleep
displej = TM1637(clk=23, dio=24)
displej.brightness(5)
for i in range(10):
    displej.number(i)
    sleep(0.4)
displej.scroll("AHOJ PI", delay=0.25)`, circuit: build(t => t.module('tm', 10, '3V3', 'GND', 'GP23', 'GP24')),
    notes: [
      { start: 'from pie_pi', title: 'Přidej ovladač displeje', steps: imports('pie_pi', 'TM1637'), why: 'Knihovna pie_pi patří k této aplikaci. Do Raspberry Pi se pošle sama spolu s programem.' },
      { start: 'displej =', title: 'Pojmenuj displej', steps: ['Do Připojení komponent vlož „displej TM1637 CLK … DIO“ se jménem displej.', 'Pro CLK vyber GPIO23 a pro DIO GPIO24.'], why: 'Po vodiči CLK jdou hodiny, po DIO data. Při záměně zůstane displej tmavý.' },
      { start: 'displej.brightness', title: 'Nastav jas', steps: ['Do části Program · main vlož z nabídky Moduly a čidla „jas displeje“ s číslem 5.'], why: 'Jas má osm stupňů od 0 do 7. I při nule displej slabě svítí.' },
      { start: 'for i', title: 'Počítej do devíti', steps: ['Ze Smyček připoj „pro … v rozsahu“, vlevo napiš i a vpravo 10.', 'Dovnitř vlož „ukaž číslo“ a do něj i z Moje názvy.', 'Přidej čekání 0.4 sekundy.'], why: 'Rozsah 10 dává čísla 0 až 9. Bez čekání by se vystřídala tak rychle, že bys viděl jen poslední.' },
      { start: 'displej.scroll', title: 'Posouvej nápis', steps: ['Pod celou smyčku připoj „posouvej text … po … s“.', 'Napiš "AHOJ PI" i s uvozovkami a čas 0.25.'], why: 'Displej má jen čtyři místa, delší nápis proto projede zprava doleva.', tryIt: 'Změň 0.25 na 0.5. Co se stane s nápisem?', answer: 'Pojede poloviční rychlostí, protože mezi posuny bude dvojnásobná pauza.' },
    ] },
  { name: 'Ukazatel hladiny', goal: 'Rozsvěcej LED sloupec dílek po dílku', level: 1, wiring: 3, about: [tag], terms: 'gpio range pruchod smycka rezistor',
    real: first + ' Každý dílek má vlastní rezistor 1 kΩ. Když sloupec nesvítí, otoč ho.',
    code: `from gpiozero import LEDBarGraph
from time import sleep
sloupec = LEDBarGraph(17, 27, 22, 5, 6, 13, 19, 26, 16, 20)
while True:
    for pocet in range(11):
        sloupec.lit_count = pocet
        sleep(0.3)`, circuit: build(t => lights(t, 'bar', 20, [17, 27, 22, 5, 6, 13, 19, 26, 16, 20])),
    notes: [
      { start: 'from gpiozero', title: 'Přidej LED sloupec', steps: imports('gpiozero', 'LEDBarGraph'), why: 'Sloupec obsahuje deset samostatných LED. Knihovna je ovládá jedním příkazem.' },
      { start: 'sloupec =', title: 'Seřaď vývody', steps: ['Do Připojení komponent vlož „LED sloupec na“ se jménem sloupec.', 'Vývody ponech v pořadí 17, 27, 22, 5, 6, 13, 19, 26, 16 a 20.'], why: 'První číslo patří prvnímu dílku. Pořadí v programu musí odpovídat vodičům na poli.' },
      { start: 'while True', title: 'Počítej od nuly do deseti', steps: [loop, 'Dovnitř vlož „pro … v rozsahu“, vlevo napiš pocet a vpravo 11.'], why: 'Potřebuješ jedenáct stavů, protože i zhasnutý sloupec je jeden z nich. Rozsah 11 skončí číslem 10.' },
      { start: 'sloupec.lit_count', title: 'Zobraz hladinu', steps: ['Do vnitřní smyčky vlož z nabídky Moduly a čidla „rozsviť dílků“ a do něj pocet z Moje názvy.', 'Pod něj přidej čekání 0.3 sekundy.'], why: 'Knihovna rozsvítí zadaný počet dílků od začátku a ostatní zhasne.', tryIt: 'Dej místo pocet výraz 10 - pocet. Kterým směrem se bude hladina měnit?', answer: 'Bude klesat. Začne plným sloupcem a skončí zhasnutým.' },
    ] },
  { name: 'Binární čítač', goal: 'Ukaž čísla dvojkově na osmi výstupech', level: 1, wiring: 2, about: [tag], terms: 'bit bajt vaha binarni range',
    real: first + ' Registr napájej z 3V3. Ke každému výstupu QA až QH patří LED s vlastním rezistorem.',
    code: `from pie_pi import Shift595
from time import sleep
registr = Shift595(data=17, clock=27, latch=22)
while True:
    for cislo in range(256):
        registr.write_byte(cislo)
        print(cislo)
        sleep(0.4)`, circuit: build(t => {
      t.part('shift', 0, ...dipPins(11, 16))
      t.wire('3V3', 'A11'); t.wire('3V3', 'A17'); t.wire('GND', 'A14'); t.wire('GND', 'J18')
      t.wire('GP17', 'A13', blue); t.wire('GP27', 'A16', green); t.wire('GP22', 'A15', green)
    }),
    notes: [
      { start: 'from pie_pi', title: 'Přidej posuvný registr', steps: imports('pie_pi', 'Shift595'), why: 'Registr 74HC595 přijme osm bitů po jednom vodiči a ukáže je na osmi výstupech.' },
      { start: 'registr =', title: 'Přiřaď tři vodiče', steps: ['Do Připojení komponent vlož „registr 74HC595 data … hodiny … zápis“ se jménem registr.', 'Vyber GPIO17 pro data, GPIO27 pro hodiny a GPIO22 pro zápis.'], why: 'Data nesou bity, hodiny je posouvají a zápis hotové číslo naráz ukáže. Osm výstupů tak zabere jen tři vývody.' },
      { start: 'while True', title: 'Projdi všechna čísla', steps: [loop, 'Dovnitř vlož „pro … v rozsahu“, vlevo napiš cislo a vpravo 256.'], why: 'Osm bitů má 256 kombinací, tedy čísla 0 až 255.' },
      { start: 'registr.write_byte', title: 'Pošli číslo', steps: ['Do vnitřní smyčky vlož z nabídky Moduly a čidla „pošli číslo“ a do něj cislo.', 'Přidej „vypiš“ také s cislo a čekání 0.4 sekundy.'], why: 'Výstup QA má hodnotu 1, QB 2, QC 4 a každý další dvojnásobek. Svítící výstupy dohromady dají vypsané číslo.', tryIt: 'Které výstupy svítí u čísla 5?', answer: 'QA a QC, protože 1 + 4 = 5.' },
    ] },
  { name: 'Odpočet na sedmisegmentu', goal: 'Odpočítej od 9 do 0 a rozsviť tečku', level: 1, wiring: 3, about: [tag], terms: 'gpio range pruchod text index',
    real: first + ' Použij číslici se společnou katodou. Každý úsek má vlastní rezistor 1 kΩ.',
    code: `from gpiozero import LEDCharDisplay
from time import sleep
cislice = LEDCharDisplay(17, 27, 5, 6, 12, 19, 26, dp=13)
while True:
    for krok in range(10):
        cislice.value = str(9 - krok)
        sleep(0.5)
    cislice.off()
    cislice[7].on()
    sleep(0.5)`, circuit: build(t => lights(t, 'seven', 10, [12, 6, 0, 5, 13, 27, 17, 0, 19, 26])),
    notes: [
      { start: 'from gpiozero', title: 'Přidej číslici', steps: imports('gpiozero', 'LEDCharDisplay'), why: 'Číslice se skládá ze sedmi úseků a tečky. Každý z nich je samostatná LED.' },
      { start: 'cislice =', title: 'Přiřaď úseky', steps: ['Do Připojení komponent vlož „sedmisegment a … tečka“ se jménem cislice.', 'Vývody ponech v pořadí 17, 27, 5, 6, 12, 19 a 26, tečka má 13.'], why: 'Pořadí odpovídá úsekům a až g. Knihovna podle něj ví, co rozsvítit pro kterou číslici.' },
      { start: 'while True', title: 'Odpočítávej', steps: [loop, 'Dovnitř vlož „pro … v rozsahu“, vlevo napiš krok a vpravo 10.', 'Do něj vlož z nabídky Moduly a čidla „ukaž číslici“ s výrazem 9 - krok.', 'Přidej čekání 0.5 sekundy.'], why: 'Krok roste od 0 do 9, rozdíl 9 - krok proto klesá od 9 do 0. Blok sám převede číslo na text, který displej potřebuje.' },
      { start: 'cislice.off', title: 'Ukonči odpočet tečkou', steps: ['Pod vnitřní smyčku, stále v opakuj stále, vlož z Vývodů GPIO „vypni“ pro cislice.', 'Z nabídky Moduly a čidla přidej „zapni položku“ s číslem 7.', 'Nakonec vlož čekání 0.5 sekundy.'], why: 'Úseky a až g mají čísla 0 až 6, tečka je sedmička.', tryIt: 'Jaká položka rozsvítí jen prostřední čárku?', answer: 'Číslo 6, tedy úsek g.' },
    ] },
  { name: 'Světlo a zvuk v místnosti', goal: 'Sleduj, jak se mění světlo a hluk kolem čidel', level: 1, wiring: 3, about: [tag], terms: 'analog adc delic promenna vypis',
    real: first + ' Výstup čidla zvuku má až 5 V. Na skutečném poli ho veď přes dělič 10 kΩ a 15 kΩ, v simulaci je součástí modulu.' + spi,
    code: `from gpiozero import MCP3008
from time import sleep
svetlo = MCP3008(channel=0)
zvuk = MCP3008(channel=1)
while True:
    jas = round(svetlo.value * 100)
    hluk = round(zvuk.value * 100)
    print("Světlo", jas, "Zvuk", hluk)
    sleep(0.2)`, circuit: build(t => { converter(t); t.module('light', 14, 'J3', '', '3V3', 'GND'); t.module('sound', 22, 'J4', '', 'VBUS', 'GND') }),
    notes: [
      { start: 'from gpiozero', title: 'Přidej převodník', steps: imports('gpiozero', 'MCP3008'), why: 'Obě čidla předávají výsledek jako napětí. Převodník ho změní na číslo.' },
      { start: 'svetlo =', title: 'Rozliš dva kanály', steps: ['Do Připojení komponent vlož dvakrát „analogový vstup na kanálu“.', 'První pojmenuj svetlo a vyber CH0, druhý pojmenuj zvuk a vyber CH1.'], why: 'Převodník má osm kanálů, takže jeden čip stačí pro obě čidla.' },
      { start: 'while True', title: 'Změř světlo i zvuk', steps: [loop, 'Dovnitř vlož dvě přiřazení. Vlevo napiš jas a hluk.', 'Vpravo vlož z Matematiky zaokrouhlení a do něj hodnotu čidla × 100.', 'Hodnotu najdeš ve Vývodech GPIO. Vyber v ní svetlo a zvuk.'], why: 'Měření je od 0 do 1. Vynásobením stem získáš procenta, která se čtou lépe. Nejsou to luxy ani decibely.' },
      { start: 'print(', title: 'Sleduj obě čísla', steps: ['Připoj „vypiš“ a přes + přidej tři další pole.', 'Vlož do nich "Světlo", jas, "Zvuk" a hluk.', 'Na konec smyčky přidej čekání 0.2 sekundy.'], why: 'Popisky v uvozovkách pomohou poznat, které číslo patří kterému čidlu.', tryIt: 'V simulaci změň jen světlo. Které číslo zůstane stejné?', answer: 'Číslo za slovem Zvuk, protože jeho čidlo je na jiném kanálu.' },
    ] },
  { name: 'Souřadnice joysticku', goal: 'Přečti polohu páčky a stisk', level: 1, wiring: 3, about: [tag], terms: 'analog adc pull vetev podminka',
    real: first + ' Joystick napájej z 3V3. Tlačítko SW vede přímo na GPIO6, osy na převodník.' + spi,
    code: `from gpiozero import Button, MCP3008
from time import sleep
osa_x = MCP3008(channel=0)
osa_y = MCP3008(channel=1)
packa = Button(6)
while True:
    x = round(osa_x.value * 100)
    y = round(osa_y.value * 100)
    if packa.is_pressed:
        print("Stisk")
    else:
        print(x, y)
    sleep(0.25)`, circuit: build(t => { converter(t); t.module('stick', 20, '3V3', 'GND', 'J3', 'J4', 'GP6') }),
    notes: [
      { start: 'from gpiozero', title: 'Rozliš polohu a stisk', steps: imports('gpiozero', 'Button. Přes + přidej MCP3008'), why: 'Páčka má dvě plynulé osy a jedno tlačítko. Osy měří převodník, tlačítko čte Raspberry Pi přímo.' },
      { start: 'osa_x =', title: 'Pojmenuj tři vstupy', steps: ['Do Připojení komponent vlož dvakrát „analogový vstup na kanálu“ se jmény osa_x a osa_y.', 'Vyber pro ně CH0 a CH1.', 'Pod ně přidej „tlačítko na“ se jménem packa a vyber GPIO6.'], why: 'Každá osa mění napětí na jiném vodiči, proto potřebuje vlastní kanál.' },
      { start: 'while True', title: 'Změř obě osy', steps: [loop, 'Dovnitř vlož dvě přiřazení se jmény x a y.', 'Vpravo zaokrouhli hodnotu osa_x × 100 a osa_y × 100.'], why: 'V klidu vychází obě čísla kolem 50, na krajích 0 nebo 100.' },
      { start: 'if packa', title: 'Rozhodni podle stisku', steps: ['Připoj „pokud“ a do podmínky vlož z Vývodů GPIO „je stisknuté“ pro packa.', 'Do větve vlož „vypiš“ s textem "Stisk".'], why: 'Knihovna drží tlačítko v klidu na jedničce a stisk na zem hlásí jako True.' },
      { start: 'else:', title: 'Jinak vypiš polohu', steps: ['Přes „+ větev“ přidej „jinak“ a do ní „vypiš“ s poli x a y.', 'Pod celou podmínku, stále ve smyčce, vlož čekání 0.25 sekundy.'], why: 'Čekání platí pro obě větve. Bez něj by se Terminál zaplnil příliš rychle.', tryIt: 'V simulaci posuň jen osu X. Které číslo se změní?', answer: 'První. Druhé zůstane kolem 50.' },
    ] },
  { name: 'Ultrazvukový metr', goal: 'Změř vzdálenost a poznej, že se zvuk nevrátil', level: 1, wiring: 1, about: [tag], terms: 'delka impulz vetev porovnani',
    real: first + ' Modul Grove napájej z 3V3. Měkké látky a šikmé stěny zvuk nevrátí.',
    code: `from pie_pi import GroveRange
from time import sleep
dalkomer = GroveRange(5)
while True:
    vzdalenost = dalkomer.cm()
    if vzdalenost == 0:
        print("Bez odezvy")
    else:
        print(vzdalenost, "cm")
    sleep(0.2)`, circuit: build(t => t.module('ranger', 12, 'GP5', '', '3V3', 'GND')),
    notes: [
      { start: 'from pie_pi', title: 'Přidej dálkoměr', steps: imports('pie_pi', 'GroveRange'), why: 'Čidlo vyšle zvuk, který neslyšíš, a čeká na jeho ozvěnu.' },
      { start: 'dalkomer =', title: 'Vyber signální vývod', steps: ['Do Připojení komponent vlož „ultrazvuk Grove na“ se jménem dalkomer a vyber GPIO5.'], why: 'Po jednom vodiči jde nejdřív pokyn k měření a potom odpověď.' },
      { start: 'while True', title: 'Změř vzdálenost', steps: [loop, 'Dovnitř vlož přiřazení a vlevo napiš vzdalenost.', 'Vpravo vlož z nabídky Moduly a čidla „vzdálenost v cm“.'], why: 'Čím dál je překážka, tím déle trvá cesta zvuku tam a zpět. Knihovna tento čas přepočítá na centimetry.' },
      { start: 'if vzdalenost', title: 'Ošetři chybějící ozvěnu', steps: ['Připoj „pokud“ s porovnáním vzdalenost == 0.', 'Do větve vlož „vypiš“ s textem "Bez odezvy".'], why: 'Nula neznamená, že je překážka přímo u čidla. Říká, že se zvuk nevrátil.' },
      { start: 'else:', title: 'Vypiš platné měření', steps: ['Přes „+ větev“ přidej „jinak“ a do ní „vypiš“ s poli vzdalenost a "cm".', 'Pod celou podmínku vlož čekání 0.2 sekundy.'], why: 'Pauza nechá doznít předchozí ozvěnu, aby nerušila další měření.', tryIt: 'V simulaci nastav vzdálenost na 0. Co se vypíše?', answer: 'Bez odezvy. Podmínka platí, větev jinak se přeskočí.' },
    ] },
  { name: 'Klima na LCD', goal: 'Ukaž teplotu a vlhkost na displeji', level: 2, wiring: 3, about: [tag], terms: 'i2c teplota vlhkost text promenna',
    real: first + ' Displej Grove potřebuje 5 V a převodník úrovní mezi ním a GPIO, v simulaci je součástí modulu. Ověř, zda máš DHT11, nebo DHT22.' + i2c,
    code: `from pie_pi import GroveDHT, GroveLCD
from time import sleep
panel = GroveLCD()
klima = GroveDHT(4, 11)
panel.backlight(80, 220, 180)
while True:
    klima.sample()
    teplota = klima.celsius()
    vlhkost = klima.relative()
    panel.line(1, "Teplota " + str(teplota))
    panel.line(2, "Vlhkost " + str(vlhkost))
    sleep(2)`, circuit: build(t => { t.module('climate', 5, 'GP4', '', '3V3', 'GND'); t.module('lcd', 19, 'VBUS', 'GND', 'GP2', 'GP3', '3V3') }),
    notes: [
      { start: 'from pie_pi', title: 'Přidej čidlo a displej', steps: imports('pie_pi', 'GroveDHT. Přes + přidej GroveLCD'), why: 'Obě součástky ovládá stejná knihovna, proto stačí jeden import.' },
      { start: 'panel =', title: 'Pojmenuj displej a čidlo', steps: ['Do Připojení komponent vlož „textový displej Grove LCD“ se jménem panel.', 'Pod něj vlož „teploměr DHT na … typ“ se jménem klima, vyber GPIO4 a DHT11.'], why: 'U displeje vývod nevybíráš. Sběrnice I²C je na Raspberry Pi vždy na GPIO2 a GPIO3.' },
      { start: 'panel.backlight', title: 'Zvol barvu pozadí', steps: ['Do části Program · main vlož z nabídky Moduly a čidla „podsvícení červená … zelená … modrá“.', 'Zadej 80, 220 a 180.'], why: 'Každá složka je od 0 do 255. Hodně zelené a modré dá světlý tyrkysový odstín.' },
      { start: 'while True', title: 'Změř teplotu a vlhkost', steps: [loop, 'Dovnitř vlož „změř teplotu a vlhkost“ pro klima.', 'Přidej dvě přiřazení se jmény teplota a vlhkost.', 'Vpravo vlož „teplota (°C)“ a „vlhkost (%)“.'], why: 'První blok provede měření a oba další z něj jen přečtou výsledek. Bez měření by nebylo co číst.' },
      { start: 'panel.line(1', title: 'Napiš výsledky', steps: ['Vlož „na řádek … napiš“ pro řádek 1. Text slož z "Teplota " + str(teplota).', 'Druhý blok nastav na řádek 2 a text "Vlhkost " + str(vlhkost).', 'Nakonec přidej čekání 2 sekundy.'], why: 'Číslo převádí na text funkce str, jinak ho k nápisu nepřipojíš. Čidlo DHT potřebuje mezi měřeními aspoň dvě sekundy.', tryIt: 'Co se stane, když z textu smažeš mezeru za slovem Teplota?', answer: 'Číslo se nalepí přímo na slovo, například Teplota22.' },
    ] },
  { name: 'Počasí ve třídě', goal: 'Změř teplotu, vlhkost a světlo dvěma čidly', level: 2, wiring: 3, about: [tag], terms: 'i2c sda scl adresa sbernice',
    real: first + ' Moduly napájej z 3V3. Rezistory na SDA a SCL má Raspberry Pi už na desce.' + i2c,
    code: `from pie_pi import BH1750, SHT31, i2c_scan
from time import sleep
klima = SHT31(address=0x44)
svetlo = BH1750(address=0x23)
adresy = i2c_scan()
print(adresy)
while True:
    teplota = klima.temperature()
    vlhkost = klima.humidity()
    luxy = svetlo.lux()
    print(teplota, "°C", vlhkost, "%", luxy, "lx")
    sleep(0.5)`, circuit: build(t => { t.module('sht31', 6, '3V3', 'GND', 'GP2', 'GP3'); t.module('bh1750', 18, '3V3', 'GND', 'B8', 'D9') }),
    notes: [
      { start: 'from pie_pi', title: 'Přidej dvě čidla', steps: imports('pie_pi', 'BH1750. Přes + přidej SHT31 a i2c_scan'), why: 'SHT31 měří teplotu a vlhkost, BH1750 světlo. Funkce i2c_scan hledá připojené moduly.' },
      { start: 'klima =', title: 'Vyber adresy', steps: ['Do Připojení komponent vlož blok čidla SHT31 se jménem klima a adresou 0x44.', 'Pod něj vlož blok čidla BH1750 se jménem svetlo a adresou 0x23.'], why: 'Obě čidla jsou na stejných dvou vodičích. Raspberry Pi je rozliší podle adresy.' },
      { start: 'adresy =', title: 'Ověř připojení', steps: ['Do části Počáteční proměnné vlož přiřazení a vlevo napiš adresy.', 'Vpravo vlož z nabídky Moduly a čidla „najdi adresy I²C“.', 'Do části Program · main vlož „vypiš“ s adresy.'], why: 'Výpis [35, 68] jsou stejné adresy zapsané desítkově. Když některá chybí, zkontroluj vodiče daného čidla.' },
      { start: 'while True', title: 'Přečti tři hodnoty', steps: [loop, 'Dovnitř vlož tři přiřazení se jmény teplota, vlhkost a luxy.', 'Vpravo vyber z nabídky Moduly a čidla „teplota (°C)“ a „vlhkost (%)“ pro klima a „osvětlenost (lx)“ pro svetlo.'], why: 'Uložené hodnoty pak vypíšeš najednou na jeden řádek.' },
      { start: 'print(teplota', title: 'Vypiš je s jednotkami', steps: ['Připoj „vypiš“ a střídej hodnoty s jednotkami "°C", "%" a "lx".', 'Na konec smyčky vlož čekání 0.5 sekundy.'], why: 'Jednotky v uvozovkách pomohou rozlišit tři čísla vedle sebe.', tryIt: 'V simulaci zvyš světlo. Které číslo se změní?', answer: 'Poslední, před jednotkou lx. Teplota a vlhkost zůstanou stejné.' },
    ] },
  { name: 'Lampička, která se zapne sama', goal: 'Rozsviť LED, když se setmí', level: 2, wiring: 2, about: [tag], terms: 'osvetleni i2c podminka vetev',
    real: first + ' Čidlo dej tak, aby na něj nesvítila lampička, jinak se bude sama zhasínat.' + i2c,
    code: `from gpiozero import LED
from pie_pi import BH1750
from time import sleep
svetlo = BH1750(address=0x23)
lampa = LED(17)
while True:
    luxy = svetlo.lux()
    print(luxy, "lx")
    if luxy < 200:
        lampa.on()
    else:
        lampa.off()
    sleep(0.2)`, circuit: build(t => { t.module('bh1750', 20, '3V3', 'GND', 'GP2', 'GP3'); t.led(17, 8) }),
    notes: [
      { start: 'from gpiozero', title: 'Připrav dvě knihovny', steps: ['Do části Importy knihoven vlož tři bloky pod sebe.', 'Vyber gpiozero a LED, pie_pi a BH1750, time a sleep.'], why: 'LED ovládá knihovna gpiozero, čidlo světla knihovna pie_pi.' },
      { start: 'svetlo =', title: 'Pojmenuj čidlo a lampu', steps: ['Do Připojení komponent vlož blok čidla BH1750 se jménem svetlo a adresou 0x23.', 'Pod něj vlož „LED na“ se jménem lampa a vyber GPIO17.'], why: 'Čidlo je vstup, který podle světla rozhoduje. LED je výstup.' },
      { start: 'while True', title: 'Změř světlo', steps: [loop, 'Dovnitř vlož přiřazení, vlevo napiš luxy a vpravo vlož „osvětlenost (lx)“ pro svetlo.', 'Přidej „vypiš“ s poli luxy a "lx".'], why: 'Lux je jednotka osvětlenosti. V dobře osvětlené třídě jich bývá několik set.' },
      { start: 'if luxy', title: 'Rozsviť za šera', steps: ['Připoj „pokud“ s porovnáním luxy < 200.', 'Do větve vlož z Vývodů GPIO „zapni“ pro lampa.'], why: 'Číslo 200 je mez, pod kterou už potřebuješ světlo. Pro svou místnost si ji uprav podle výpisu.' },
      { start: 'else:', title: 'Ve světle zhasni', steps: ['Přes „+ větev“ přidej „jinak“ a do ní „vypni“ pro lampa.', 'Pod celou podmínku vlož čekání 0.2 sekundy.'], why: 'Bez druhé větve by lampa po prvním setmění svítila stále.', tryIt: 'V simulaci sniž světlo pod 200. Co když nastavíš přesně 200?', answer: 'Pod 200 se LED rozsvítí. Při přesně 200 zhasne, protože 200 není menší než 200.' },
    ] },
  { name: 'Hlídač tlaku', goal: 'Změř tlak a upozorni, když je nízký', level: 2, wiring: 2, about: [tag], terms: 'tlak teplota vlhkost podminka',
    real: first + ' Některé moduly BME280 mají adresu 0x77. Skutečnou adresu zjistí blok najdi adresy I²C.' + i2c,
    code: `from gpiozero import LED
from pie_pi import BME280
from time import sleep
barometr = BME280(address=0x76)
led = LED(17)
while True:
    tlak = barometr.pressure()
    teplota = barometr.air_temperature()
    vlhkost = barometr.air_humidity()
    print(tlak, "hPa", teplota, "°C", vlhkost, "%")
    if tlak < 1000:
        led.on()
    else:
        led.off()
    sleep(0.3)`, circuit: build(t => { t.module('bme280', 20, '3V3', 'GND', 'GP2', 'GP3'); t.led(17, 8) }),
    notes: [
      { start: 'from gpiozero', title: 'Připrav dvě knihovny', steps: ['Do části Importy knihoven vlož tři bloky pod sebe.', 'Vyber gpiozero a LED, pie_pi a BME280, time a sleep.'], why: 'BME280 měří tři veličiny najednou, tlak, teplotu a vlhkost.' },
      { start: 'barometr =', title: 'Pojmenuj čidlo a LED', steps: ['Do Připojení komponent vlož blok čidla BME280 se jménem barometr a adresou 0x76.', 'Pod něj vlož „LED na“ se jménem led a vyber GPIO17.'], why: 'LED upozorní na nízký tlak, i když se zrovna nedíváš do Terminálu.' },
      { start: 'while True', title: 'Přečti tři veličiny', steps: [loop, 'Dovnitř vlož tři přiřazení se jmény tlak, teplota a vlhkost.', 'Vpravo vyber z nabídky Moduly a čidla tlak, teplotu a vlhkost pro barometr.'], why: 'Čidlo vrací tlak v hektopascalech. U hladiny moře je běžně kolem 1013 hPa, ve vyšší poloze méně.' },
      { start: 'print(tlak', title: 'Vypiš je s jednotkami', steps: ['Připoj „vypiš“ a střídej hodnoty s jednotkami "hPa", "°C" a "%".'], why: 'Díky jednotkám poznáš každé číslo na první pohled.' },
      { start: 'if tlak', title: 'Upozorni na nízký tlak', steps: ['Připoj „pokud“ s porovnáním tlak < 1000 a do větve „zapni“ pro led.', 'Přes „+ větev“ přidej „jinak“ a do ní „vypni“.', 'Pod celou podmínku vlož čekání 0.3 sekundy.'], why: 'Nízký tlak často provází déšť. Mez nastav podle nadmořské výšky školy. Kdybys chtěl poznat pokles, musel by sis pamatovat i předchozí měření.', tryIt: 'Tvoje čidlo ukazuje za hezkého počasí 975 hPa. Bude mez 1000 užitečná?', answer: 'Ne, LED by svítila pořád. Zvol nižší mez, například 960.' },
    ] },
  { name: 'Elektronická vodováha', goal: 'Rozsviť LED, když čidlo leží rovně', level: 2, wiring: 2, about: [tag], terms: 'zrychleni logika porovnani bool',
    real: first + ' Čidlo polož na rovný stůl a podle výpisu uprav mez 0.1.' + i2c,
    code: `from gpiozero import LED
from pie_pi import LIS3DH
from time import sleep
naklon = LIS3DH(address=0x18)
led = LED(17)
while True:
    x = naklon.accel_x()
    y = naklon.accel_y()
    print(x, y)
    rovne = abs(x) < 0.1 and abs(y) < 0.1
    if rovne:
        led.on()
    else:
        led.off()
    sleep(0.3)`, circuit: build(t => { t.module('lis3dh', 20, '3V3', 'GND', 'GP2', 'GP3'); t.led(17, 8) }),
    notes: [
      { start: 'from gpiozero', title: 'Připrav dvě knihovny', steps: ['Do části Importy knihoven vlož tři bloky pod sebe.', 'Vyber gpiozero a LED, pie_pi a LIS3DH, time a sleep.'], why: 'Čidlo LIS3DH měří zrychlení. Protože cítí i zemskou přitažlivost, pozná náklon.' },
      { start: 'naklon =', title: 'Pojmenuj čidlo a LED', steps: ['Do Připojení komponent vlož blok čidla LIS3DH se jménem naklon a adresou 0x18.', 'Pod něj vlož „LED na“ se jménem led a vyber GPIO17.'], why: 'Stejný druh čidla otáčí obraz v telefonu.' },
      { start: 'while True', title: 'Změř náklon', steps: [loop, 'Dovnitř vlož dvě přiřazení se jmény x a y.', 'Vpravo vyber z nabídky Moduly a čidla zrychlení X a Y pro naklon.', 'Přidej „vypiš“ s poli x a y.'], why: 'Ve vodorovné poloze míří přitažlivost kolmo dolů, proto jsou x i y blízko nuly. Stejně to vyjde i vzhůru nohama, to by poznala až osa Z.' },
      { start: 'rovne =', title: 'Porovnej obě osy', steps: ['Vlož přiřazení a vlevo napiš rovne.', 'Vpravo vlož z Podmínek „a zároveň“ se dvěma porovnáními.', 'V prvním porovnej abs(x) < 0.1, ve druhém abs(y) < 0.1. Blok abs je v Matematice.'], why: 'Funkce abs odstraní znaménko. Stačí tak jedno porovnání pro náklon na obě strany.' },
      { start: 'if rovne', title: 'Ukaž výsledek', steps: ['Připoj „pokud“ a do podmínky vlož rovne z Moje názvy.', 'Do větve vlož „zapni“ pro led a do větve „jinak“ „vypni“.', 'Pod celou podmínku vlož čekání 0.3 sekundy.'], why: 'V proměnné rovne je True nebo False, takže už nic neporovnáváš.', tryIt: 'Co se změní, když místo „a zároveň“ zvolíš „nebo“?', answer: 'LED bude svítit, i když je čidlo rovně jen v jednom směru.' },
    ] },
  { name: 'Parkovací asistent', goal: 'Rozsviť LED, když je překážka blízko', level: 2, wiring: 2, about: [tag], terms: 'delka podminka vetev porovnani',
    real: first + ' Z čidla VL53L0X sundej ochrannou fólii. Tmavé látky odrážejí světlo méně a dosah se zkrátí.' + i2c,
    code: `from gpiozero import LED
from pie_pi import VL53L0X
from time import sleep
laser = VL53L0X(address=0x29)
led = LED(17)
while True:
    vzdalenost = laser.distance()
    if vzdalenost == 0:
        print("Mimo dosah")
        led.off()
    elif vzdalenost < 200:
        print("Stop!", vzdalenost, "mm")
        led.on()
    else:
        print(vzdalenost, "mm")
        led.off()
    sleep(0.3)`, circuit: build(t => { t.module('vl53l0x', 20, '3V3', 'GND', 'GP2', 'GP3'); t.led(17, 8) }),
    notes: [
      { start: 'from gpiozero', title: 'Připrav dvě knihovny', steps: ['Do části Importy knihoven vlož tři bloky pod sebe.', 'Vyber gpiozero a LED, pie_pi a VL53L0X, time a sleep.'], why: 'VL53L0X měří, jak dlouho letí světlo k překážce a zpět.' },
      { start: 'laser =', title: 'Pojmenuj čidlo a LED', steps: ['Do Připojení komponent vlož blok čidla VL53L0X se jménem laser a adresou 0x29.', 'Pod něj vlož „LED na“ se jménem led a vyber GPIO17.'], why: 'Čidlo vrací milimetry, rozliší tedy menší změny než ultrazvuk, který měří na centimetry.' },
      { start: 'while True', title: 'Změř vzdálenost', steps: [loop, 'Dovnitř vlož přiřazení a vlevo napiš vzdalenost.', 'Vpravo vyber z nabídky Moduly a čidla vzdálenost pro laser.'], why: 'Uložené číslo použiješ v podmínkách i ve výpisu, takže se měří jen jednou.' },
      { start: 'if vzdalenost', title: 'Rozliš tři případy', steps: ['Vlož „pokud“ s porovnáním vzdalenost == 0. Do větve patří výpis "Mimo dosah" a „vypni“ pro led.', 'Přes „+ větev“ přidej „jinak pokud“ s porovnáním vzdalenost < 200.', 'Do ní vlož výpis "Stop!", vzdalenost a "mm" a potom „zapni“ pro led.'], why: 'Nula znamená, že čidlo nic nevidí. Musí být první, protože je také menší než 200.' },
      { start: 'else:', title: 'Dál je volno', steps: ['Přidej větev „jinak“ s výpisem vzdalenost a "mm" a „vypni“ pro led.', 'Pod celou podmínku vlož čekání 0.3 sekundy.'], why: 'Do poslední větve se program dostane jen při vzdálenosti 200 mm a víc.', tryIt: 'Co by se stalo, kdybys první dvě podmínky prohodil?', answer: 'Při nule by LED svítila a program hlásil Stop!, i když před čidlem nic není.' },
    ] },
  { name: 'Otoč motorem o čtvrt otáčky', goal: 'Otoč krokovým motorem tam a zpět', level: 2, wiring: 4, about: [tag], terms: 'budic poradi krok smycka',
    real: first + ' Motor 28BYJ-48 připoj přes budič ULN2003 a napájej ho z vlastního zdroje 5 V. Zem zdroje spoj se zemí Raspberry Pi.',
    code: `from pie_pi import Stepper
from time import sleep
krokac = Stepper(5, 6, 13, 19)
while True:
    krokac.move_steps(1024, 0.003)
    sleep(0.5)
    krokac.move_steps(-1024, 0.003)
    sleep(0.5)`, circuit: build(t => { source(t); t.module('stepper', 10, 'GP5', 'GP6', 'GP13', 'GP19', 'D24', 'B25') }),
    notes: [
      { start: 'from pie_pi', title: 'Přidej krokový motor', steps: imports('pie_pi', 'Stepper'), why: 'Krokový motor se neotáčí volně, ale po malých přesných krocích.' },
      { start: 'krokac =', title: 'Seřaď čtyři vstupy', steps: ['Do Připojení komponent vlož „krokový motor IN1 … IN4“ se jménem krokac.', 'Vývody ponech v pořadí 5, 6, 13 a 19.'], why: 'Budič zapíná cívky motoru postupně. Při špatném pořadí by se motor jen chvěl.' },
      { start: 'while True', title: 'Otoč o čtvrt otáčky', steps: [loop, 'Dovnitř vlož z nabídky Moduly a čidla „otoč o … půlkroků, čekání … s“ a zadej 1024 a 0.003.', 'Přidej čekání 0.5 sekundy.'], why: 'Celá otáčka má 4096 půlkroků, čtvrtina je tedy 1024. Druhé číslo určuje rychlost.' },
      { start: 'krokac.move_steps(-', title: 'Vrať se zpět', steps: ['Přidej stejný blok s hodnotami −1024 a 0.003.', 'Nakonec znovu čekej 0.5 sekundy.'], why: 'Záporný počet otočí směr. Program pošle zpět stejný počet kroků, proto se motor vrátí na začátek. Když ho něco zabrzdí, může krok vynechat.', tryIt: 'Změň obě čísla 1024 na 2048 a znaménka ponech. Jak daleko se hřídel otočí?', answer: 'O půl otáčky. Dvojnásobný počet kroků znamená dvojnásobný úhel.' },
    ] },
  { name: 'Běžící světlo na pásku', goal: 'Rozsviť postupně osm barevných LED', level: 2, wiring: 3, about: [tag], terms: 'index poradi prevodnik range',
    real: first + ' Pásek napájej z vlastního zdroje 5 V a data veď přes převodník úrovní.' + spi + ' Se zapojeným páskem nejde ve stejném programu použít MCP3008.',
    code: `from pie_pi import Strip8
from time import sleep
pasek = Strip8()
while True:
    for i in range(8):
        pasek.paint(i, 80, 0, 160)
        sleep(0.2)
        pasek.paint(i, 0, 0, 0)`, circuit: build(t => { source(t); t.module('strip', 10, 'GP10', 'D24', 'B25', '3V3') }),
    notes: [
      { start: 'from pie_pi', title: 'Přidej ovladač pásku', steps: imports('pie_pi', 'Strip8'), why: 'Knihovna umí vybrat jednu LED a nastavit její barvu.' },
      { start: 'pasek =', title: 'Pojmenuj pásek', steps: ['Do Připojení komponent vlož „LED pásek WS2812B“ se jménem pasek.'], why: 'Vývod nevybíráš, data jdou vždy z GPIO10. Po jediném vodiči putují barvy všech osmi LED.' },
      { start: 'while True', title: 'Projdi osm pozic', steps: [loop, 'Dovnitř vlož „pro … v rozsahu“, vlevo napiš i a vpravo 8.'], why: 'LED se číslují od nuly, proměnná i proto nabývá hodnot 0 až 7.' },
      { start: 'pasek.paint(i, 80', title: 'Rozsviť jednu LED', steps: ['Do vnitřní smyčky vlož „LED … barva červená … zelená … modrá“ a za LED dej i z Moje názvy.', 'Barvy nastav na 80, 0 a 160.', 'Přidej čekání 0.2 sekundy.'], why: 'Složky barvy jsou od 0 do 255. Skutečný pásek svítí hodně jasně, proto na něm začni menšími čísly.' },
      { start: 'pasek.paint(i, 0', title: 'Zhasni ji před posunem', steps: ['Za čekání vlož další stejný blok se třemi nulami.'], why: 'Teprve potom smyčka přejde na další LED, takže se světlo posouvá.', tryIt: 'Co uvidíš, když poslední blok vynecháš?', answer: 'Předchozí LED zůstanou svítit a po osmi krocích svítí celý pásek.' },
    ] },
  { name: 'Znak z klávesnice', goal: 'Přečti znak ze čtyř řádků a sloupců', level: 2, wiring: 2, about: [tag], terms: 'text podminka vstup metoda',
    real: first + ' Pořadí vývodů si ověř v popisu své klávesnice, někteří výrobci začínají sloupci.',
    code: `from pie_pi import Keypad4
from time import sleep
klavesnice = Keypad4(5, 6, 13, 19, 12, 16, 20, 21)
while True:
    znak = klavesnice.read_key()
    if znak:
        print(znak)
    sleep(0.15)`, circuit: build(t => t.module('keypad', 10, 'GP5', 'GP6', 'GP13', 'GP19', 'GP12', 'GP16', 'GP20', 'GP21')),
    notes: [
      { start: 'from pie_pi', title: 'Přidej klávesnici', steps: imports('pie_pi', 'Keypad4'), why: 'Klávesnice má šestnáct kláves v mřížce 4 × 4.' },
      { start: 'klavesnice =', title: 'Seřaď řádky a sloupce', steps: ['Do Připojení komponent vlož „klávesnice řádky … sloupce“ se jménem klavesnice.', 'Pro řádky ponech 5, 6, 13 a 19, pro sloupce 12, 16, 20 a 21.'], why: 'Stisk spojí jeden řádek s jedním sloupcem. Na šestnáct kláves tak stačí osm vývodů.' },
      { start: 'while True', title: 'Zjisti stisknutý znak', steps: [loop, 'Dovnitř vlož přiřazení a vlevo napiš znak.', 'Vpravo vlož z nabídky Moduly a čidla „stisknutý znak“.'], why: 'Knihovna postupně kontroluje řádky. Když nic nedržíš, vrátí prázdný text.' },
      { start: 'if znak', title: 'Vypiš jen stisk', steps: ['Připoj „pokud“ a do podmínky vlož znak z Moje názvy.', 'Do větve vlož „vypiš“ se stejným jménem.', 'Pod celou podmínku přidej čekání 0.15 sekundy.'], why: 'Prázdný text znamená Ne, každý jiný Ano. Vypíše se proto i klávesa 0, protože je to text, ne číslo.', tryIt: 'V simulaci klikni na klávesu 7. Proč se vypisuje stále dokola?', answer: 'Smyčka klávesnici kontroluje několikrát za sekundu a pokaždé najde stejný stisk. Dalším kliknutím klávesu uvolníš.' },
    ] },
  { name: 'Kresba na OLED', goal: 'Nakresli text a body na displej', level: 2, wiring: 1, about: [tag], terms: 'i2c souradnice index range',
    real: first + ' Displej s řadičem SSD1306 napájej z 3V3. Kreslení potřebuje knihovnu Pillow, nainstaluje ji sudo apt install python3-pil.' + i2c,
    code: `from pie_pi import Oled128
from time import sleep
platno = Oled128()
platno.erase()
platno.draw_text("Ahoj Pi!", 12, 12)
for i in range(40):
    platno.dot(i, 32)
    sleep(0.05)`, circuit: build(t => t.module('oled', 10, '3V3', 'GND', 'GP2', 'GP3')),
    notes: [
      { start: 'from pie_pi', title: 'Přidej displej', steps: imports('pie_pi', 'Oled128'), why: 'Displej má 128 bodů na šířku a 64 na výšku. Každý můžeš rozsvítit zvlášť.' },
      { start: 'platno =', title: 'Pojmenuj plátno', steps: ['Do Připojení komponent vlož „displej OLED 128 × 64“ se jménem platno.'], why: 'Displej je na sběrnici I²C, proto má na Raspberry Pi pevné místo na GPIO2 a GPIO3.' },
      { start: 'platno.erase', title: 'Napiš text', steps: ['Do části Program · main vlož z nabídky Moduly a čidla „smaž obraz“.', 'Pod něj připoj „napiš … na x … y“, zadej "Ahoj Pi!" a dvakrát 12.'], why: 'Levý horní roh má polohu 0, 0. Text začne 12 bodů vpravo a 12 dolů.' },
      { start: 'for i', title: 'Nakresli čáru po bodech', steps: ['Ze Smyček připoj „pro … v rozsahu“, vlevo napiš i a vpravo 40.', 'Dovnitř vlož „nakresli bod x … y“. Do x dej i z Moje názvy, do y číslo 32.', 'Přidej čekání 0.05 sekundy.'], why: 'Proměnná i roste, takže je každý další bod o kousek vpravo. Díky pauze vidíš, jak čára vzniká.', tryIt: 'Dej do y místo 32 také i. Jaká čára vznikne?', answer: 'Šikmá, protože se s každým krokem posune vpravo i dolů.' },
    ] },
  { name: 'Světelný theremin', goal: 'Hraj na bzučák rukou nad čidly světla', level: 2, wiring: 4, about: [tag, 'Zvuk a hudba'], terms: 'delic adc frekvence funkce parametr',
    real: first + ' Ke každému fotorezistoru patří pevný rezistor 10 kΩ. Použij pasivní bzučák.' + spi,
    code: `from gpiozero import MCP3008, TonalBuzzer
from time import sleep
vyska = MCP3008(channel=0)
ticho = MCP3008(channel=1)
zvuk = TonalBuzzer(12, octaves=3)
def prepocet(x, dolni, horni):
    rozsah = horni - dolni
    return round(dolni + x * rozsah)
while True:
    if ticho.value < 0.3:
        zvuk.stop()
        print("Ticho")
    else:
        ton = prepocet(vyska.value, 200, 2000)
        zvuk.play(ton)
        print(ton, "Hz")
    sleep(0.1)`, circuit: build(t => {
      converter(t)
      t.wire('3V3', 'A13'); divider(t, 'J3', 13)
      t.wire('B13', 'A19', red); divider(t, 'J4', 19)
      t.wire('GP12', 'A26'); t.part('buzz', 0, 'E26', 'F26'); t.wire('GND', 'J26')
    }),
    notes: [
      { start: 'from gpiozero', title: 'Přidej měření a zvuk', steps: imports('gpiozero', 'MCP3008. Přes + přidej TonalBuzzer'), why: 'Theremin je nástroj, na který hraješ bez dotyku. Tady ruka stíní dvě čidla světla.' },
      { start: 'vyska =', title: 'Pojmenuj čidla a bzučák', steps: ['Do Připojení komponent vlož dvakrát „analogový vstup na kanálu“. Pojmenuj je vyska a ticho a vyber CH0 a CH1.', 'Pod ně vlož „pasivní bzučák na“ se jménem zvuk a vyber GPIO12.'], why: 'Fotorezistor a pevný rezistor tvoří dělič napětí. Víc světla znamená vyšší napětí na kanálu.' },
      { start: 'def prepocet', title: 'Přepočítej světlo na tón', steps: ['Do části Funkce vlož definici funkce prepocet se vstupy x, dolni a horni.', 'Dovnitř vlož přiřazení rozsah = horni - dolni.', 'Pod něj vlož „vrať“ a do něj zaokrouhlení výrazu dolni + x * rozsah.'], why: 'Měření je od 0 do 1. Funkce z něj udělá číslo mezi dolní a horní mezí.' },
      { start: 'while True', title: 'Umlč nástroj rukou', steps: [loop, 'Dovnitř vlož „pokud“ a porovnej hodnotu čidla ticho s číslem 0.3 pomocí <.', 'Do větve vlož z Vývodů GPIO „zastav“ pro zvuk a výpis "Ticho".'], why: 'Když druhé čidlo zakryješ, hodnota klesne a tón skončí. Mez uprav podle světla v místnosti.' },
      { start: 'else:', title: 'Jinak hraj', steps: ['Přidej větev „jinak“ a v ní přiřazení ton. Vpravo zavolej prepocet s hodnotou čidla vyska a čísly 200 a 2000.', 'Vlož „hraj tón … Hz“ pro zvuk a výpis s poli ton a "Hz".', 'Pod celou podmínku přidej čekání 0.1 sekundy.'], why: 'Tón se desetkrát za sekundu změní podle světla nad prvním čidlem.', tryIt: 'Změň 2000 na 800. Jak se změní hraní?', answer: 'Nejvyšší tón bude hlubší. Stejný pohyb ruky změní výšku méně, takže se tóny lépe trefují.' },
    ] },
]
