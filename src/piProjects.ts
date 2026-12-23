import type { Circuit } from './model'
import type { Chapter } from './lesson'
import { piHeader } from './piBoard'
// Projects for the pins of a Raspberry Pi 4. The wiring uses the numbers of the header, P11 is GPIO17.
export type PiSample = { name: string, goal: string, level: number, about: string[], terms: string, real: string, code: string, wiring: number, circuit: Circuit, notes: Chapter[] }
const black = '#344459', red = '#e34d50', blue = '#2683d5', green = '#14a66f'
function build(draw: (tools: { wire: (a: string, b: string, color?: string) => void, part: (type: string, value: number, ...pins: string[]) => void, led: (gpio: number, column: number) => void }) => void): Circuit {
  const c: Circuit = { parts: [], wires: [] }, used = new Set<number>()
  // Every ground wire takes a free pin, as on a real board.
  const pin = (name: string) => {
    const all = piHeader.flatMap((n, i) => n === name ? [i + 1] : []), free = all.find(n => !used.has(n)) ?? all[0]
    if (free === undefined) return name
    used.add(free)
    return 'P' + free
  }
  const wire = (a: string, b: string, color = a === 'GND' ? black : a === '3V3' || a === 'VBUS' ? red : blue) => { c.wires.push({ a: pin(a), b, color }) }
  const part = (type: string, value: number, ...pins: string[]) => { c.parts.push({ id: String(c.parts.length + 1), type, pins, value }) }
  draw({ wire, part, led(gpio, column) {
    wire('GP' + gpio, 'A' + column)
    part('res', 330, 'C' + column, 'C' + (column + 2))
    part('led', 0, 'E' + (column + 2), 'F' + (column + 2))
    wire('GND', 'J' + (column + 2))
  } })
  return c
}
const button = (gpio: number, column: number) => (t: Parameters<Parameters<typeof build>[0]>[0]) => {
  t.wire('GP' + gpio, 'A' + column, green)
  t.part('button', 0, 'E' + column, 'F' + column)
  t.wire('GND', 'J' + column)
}
const first = 'Před zapojováním Raspberry Pi vypni a odpoj napájení. Vývody desky snesou nejvýš 3,3 V.'
export const piSamples: PiSample[] = [
  { name: 'Blikající LED na GPIO17', goal: 'Nech LED blikat každou půlsekundu', level: 0, wiring: 1, about: ['Vývody GPIO'], terms: 'import gpio dioda rezistor smycka',
    real: first + ' GPIO17 je na vývodu 11. Delší nožička LED patří k rezistoru.',
    code: `from gpiozero import LED
from time import sleep
led = LED(17)
while True:
    led.on()
    sleep(0.5)
    led.off()
    sleep(0.5)`, circuit: build(t => t.led(17, 8)),
    notes: [
      { start: 'from gpiozero', title: 'Připrav si nástroje', steps: ['Z nabídky Importy knihoven přetáhni do stejnojmenné části dva bloky.', 'V prvním vyber gpiozero a LED.', 'Ve druhém vyber time a sleep pro čekání v sekundách.'], why: 'Knihovna gpiozero ovládá součástky na vývodech Raspberry Pi. Import ji zpřístupní, LED zatím nedostala žádný povel.' },
      { start: 'led =', title: 'Pojmenuj LED', steps: ['V Připojení komponent zvol blok LED na GPIO a nech jméno led.', 'Vyber GPIO17. Na desce je to vývod číslo 11.'], why: 'Číslo 17 je název vývodu GPIO, ne jeho pořadí na desce. Přes jméno led s ním budou pracovat další bloky.' },
      { start: 'while True', title: 'Rozsviť a zhasni', steps: ['Do části Program · main vlož ze Smyček opakuj stále.', 'Dovnitř vlož z Vývodů GPIO zapni led a z Času čekej 0.5 s.', 'Přidej vypni led a znovu čekej 0.5 s.', 'Spusť simulaci a sleduj LED na poli.'], why: 'Podmínka True platí stále, takže se odsazené příkazy opakují. Bez druhé pauzy by se LED hned zase rozsvítila.', tryIt: 'Zkrať jen první pauzu na 0.1. Jak dlouho bude LED svítit?', answer: 'Svítí desetinu sekundy a nesvítí půl sekundy. Jeden cyklus trvá asi 0,6 sekundy.' },
    ] },
  { name: 'Tlačítko a LED', goal: 'Rozsviť LED, dokud držíš tlačítko', level: 0, wiring: 2, about: ['Vývody GPIO'], terms: 'gpio podminka vetev smycka pull',
    real: first + ' Tlačítko vlož přes mezeru uprostřed pole, jinak budou jeho kontakty spojené stále.',
    code: `from gpiozero import Button, LED
from time import sleep
led = LED(17)
tlacitko = Button(6)
while True:
    if tlacitko.is_pressed:
        led.on()
    else:
        led.off()
    sleep(0.02)`, circuit: build(t => { t.led(17, 6); button(6, 22)(t) }),
    notes: [
      { start: 'from gpiozero', title: 'Přidej LED i tlačítko', steps: ['V Importech knihoven vyber z gpiozero názvy Button a LED. Další název přidáš tlačítkem +.', 'Druhý blok nastav na time a sleep.'], why: 'Oba nástroje jsou ve stejné knihovně, proto stačí jeden import.' },
      { start: 'led =', title: 'Pojmenuj obě součástky', steps: ['Z Připojení komponent vlož LED na GPIO17.', 'Pod ni vlož tlačítko na GPIO6 a pojmenuj ho tlacitko.'], why: 'Knihovna zapne u tlačítka vnitřní rezistor. V klidu proto vývod drží jedničku a stisk ho spojí se zemí.' },
      { start: 'while True', title: 'Rozhodni podle stisku', steps: ['Do main vlož opakuj stále a dovnitř podmínku pokud, jinak.', 'Do podmínky přetáhni z Vývodů GPIO blok tlacitko je stisknuté.', 'Do větve ano vlož zapni led, do větve jinak vypni led.', 'Na konec smyčky přidej čekání 0.02 s. Při simulaci drž tlačítko na poli.'], why: 'Blok je stisknuté vrátí True nebo False. Podmínka podle něj vybere jednu ze dvou větví.', tryIt: 'Prohoď obsah obou větví. Kdy bude LED svítit?', answer: 'Bude svítit v klidu a při stisku zhasne.' },
    ] },
  { name: 'Semafor', goal: 'Střídej červenou, oranžovou a zelenou', level: 0, wiring: 3, about: ['Vývody GPIO'], terms: 'gpio poradi smycka rezistor',
    real: first + ' Každá LED má vlastní rezistor. Barvy LED si zvol podle skutečného semaforu.',
    code: `from gpiozero import LED
from time import sleep
cervena = LED(17)
oranzova = LED(27)
zelena = LED(22)
while True:
    cervena.on()
    sleep(2)
    oranzova.on()
    sleep(1)
    cervena.off()
    oranzova.off()
    zelena.on()
    sleep(2)
    zelena.off()
    oranzova.on()
    sleep(1)
    oranzova.off()`, circuit: build(t => { t.led(17, 3); t.led(27, 12); t.led(22, 21) }),
    notes: [
      { start: 'from gpiozero', title: 'Připrav si nástroje', steps: ['Z gpiozero importuj LED a z time čekání sleep.'], why: 'Jeden import stačí pro libovolný počet LED.' },
      { start: 'cervena =', title: 'Pojmenuj tři světla', steps: ['Vlož třikrát blok LED na GPIO.', 'Pojmenuj je cervena, oranzova a zelena a vyber GPIO17, GPIO27 a GPIO22.'], why: 'Každé světlo má vlastní vývod, proto ho program ovládá samostatně. Jména bez háčků se píšou rychleji.' },
      { start: 'while True', title: 'Sestav pořadí světel', steps: ['Do opakuj stále vlož zapni cervena a čekej 2 s.', 'Přidej oranžovou a počkej 1 s, potom obě zhasni.', 'Zapni zelenou na 2 s a zhasni ji.', 'Nakonec rozsviť oranžovou na 1 s.'], why: 'Příkazy jdou shora dolů. Na pořadí zhasnutí záleží, jinak by svítila dvě světla najednou.', tryIt: 'Která řádka určuje, jak dlouho mají auta zelenou?', answer: 'Čekání hned za zapnutím zelené.' },
    ] },
  { name: 'Plynulé stmívání', goal: 'Rozsvěcej a zhasínej LED po malých krocích', level: 1, wiring: 1, about: ['Vývody GPIO'], terms: 'pwm strida range smycka',
    real: first + ' Vývody GPIO12, 13, 18 a 19 umí PWM přímo v čipu. Na ostatních může světlo jemně blikat.',
    code: `from gpiozero import PWMLED
from time import sleep
lampa = PWMLED(18)
while True:
    for i in range(0, 11, 1):
        lampa.value = i / 10
        sleep(0.1)
    for i in range(10, -1, -1):
        lampa.value = i / 10
        sleep(0.1)`, circuit: build(t => t.led(18, 8)),
    notes: [
      { start: 'from gpiozero', title: 'Vyber stmívanou LED', steps: ['Z gpiozero importuj PWMLED a z time sleep.'], why: 'PWMLED umí jas od 0 do 1. Obyčejná LED jen svítí nebo nesvítí.' },
      { start: 'lampa =', title: 'Pojmenuj lampu', steps: ['Z Připojení komponent vlož stmívaná LED na GPIO18 a pojmenuj ji lampa.'], why: 'Jas vzniká rychlým blikáním, které oko nevnímá. Čím déle v každém cyklu LED svítí, tím je jasnější.' },
      { start: 'while True', title: 'Rozsvěcej', steps: ['Do opakuj stále vlož opakování v rozsahu od 0 do 11. Krok 1 přidáš tlačítkem + a volbou Přidat krok.', 'Dovnitř vlož z Vývodů GPIO blok lampa nastav na a hodnotu i / 10.', 'Přidej čekání 0.1 s.'], why: 'Rozsah končí před číslem 11, i tedy nabývá hodnot 0 až 10. Po dělení deseti vznikne jas 0 až 1.' },
      { start: 'for i in range(10', title: 'Zhasínej', steps: ['Přidej druhé opakování od 10 do −1 po −1 se stejnými příkazy.'], why: 'Záporný krok počítá dolů. Konec −1 zajistí, že proběhne i nula.', tryIt: 'Jak zařídíš jemnější přechod?', answer: 'Použij víc kroků, například rozsah do 101, a hodnotu i / 100.' },
    ] },
  { name: 'Míchání barev', goal: 'Namíchej na RGB LED tři různé barvy', level: 1, wiring: 3, about: ['Vývody GPIO'], terms: 'pwm ntice dioda smycka',
    real: first + ' Použij RGB LED se společnou katodou. Nejdelší nožička patří na zem.',
    code: `from gpiozero import RGBLED
from time import sleep
duha = RGBLED(red=16, green=20, blue=21)
while True:
    duha.color = (1, 0, 0)
    sleep(1)
    duha.color = (1, 0.5, 0)
    sleep(1)
    duha.color = (0, 0, 1)
    sleep(1)`, circuit: build(t => {
      t.part('rgb', 0, 'D12', 'D13', 'D14', 'D15')
      t.wire('GND', 'A13')
      for (const [gpio, column, color] of [[16, 12, red], [20, 14, green], [21, 15, blue]] as const) { t.part('res', 330, 'E' + column, 'G' + column); t.wire('GP' + gpio, 'J' + column, color) }
    }),
    notes: [
      { start: 'from gpiozero', title: 'Přidej barevnou LED', steps: ['Z gpiozero importuj RGBLED a z time sleep.'], why: 'RGBLED ovládá tři světla v jednom pouzdře najednou.' },
      { start: 'duha =', title: 'Přiřaď barvám vývody', steps: ['Vlož RGB LED a vyber GPIO16 pro červenou, GPIO20 pro zelenou a GPIO21 pro modrou.'], why: 'Prohozené vývody by daly prohozené barvy.' },
      { start: 'while True', title: 'Střídej barvy', steps: ['Do opakuj stále vlož třikrát duha barva a čekej 1 s.', 'Složky první barvy nastav na 1, 0, 0, druhé na 1, 0.5, 0 a třetí na 0, 0, 1.'], why: 'Každé číslo je jas jedné složky od 0 do 1. Červená s poloviční zelenou vypadá jako oranžová.', tryIt: 'Jak namícháš bílou?', answer: 'Nastav všechny tři složky na 1.' },
    ] },
  { name: 'Melodie z bzučáku', goal: 'Zahraj krátkou melodii ze seznamu tónů', level: 1, wiring: 1, about: ['Vývody GPIO', 'Zvuk a hudba'], terms: 'frekvence seznam index smycka',
    real: first + ' Použij pasivní bzučák. Aktivní pípá stále stejně a melodii nezahraje.',
    code: `from gpiozero import TonalBuzzer
from time import sleep
pistala = TonalBuzzer(12, octaves=3)
melodie = [262, 294, 330, 349, 392]
for ton in melodie:
    pistala.play(ton)
    sleep(0.4)
pistala.stop()`, circuit: build(t => { t.wire('GP12', 'A15'); t.part('buzz', 0, 'E15', 'F15'); t.wire('GND', 'J15') }),
    notes: [
      { start: 'from gpiozero', title: 'Vyber bzučák', steps: ['Z gpiozero importuj TonalBuzzer a z time sleep.'], why: 'TonalBuzzer hraje tóny různé výšky.' },
      { start: 'pistala =', title: 'Pojmenuj píšťalu', steps: ['Vlož pasivní bzučák na GPIO12 a pojmenuj ho pistala.'], why: 'Tři oktávy na každou stranu od tónu A4 stačí na běžné melodie.' },
      { start: 'melodie =', title: 'Zapiš tóny', steps: ['Do Počátečních proměnných vlož seznam melodie s čísly 262, 294, 330, 349 a 392.'], why: 'Čísla jsou frekvence v hertzích. Odpovídají tónům C4 až G4.' },
      { start: 'for ton', title: 'Zahraj je', steps: ['Do main vlož opakování pro každý prvek seznamu melodie.', 'Dovnitř vlož pistala hraj tón ton a čekej 0.4 s.'], why: 'Smyčka vezme ze seznamu postupně každý tón.' },
      { start: 'pistala.stop', title: 'Umlč ho', steps: ['Za smyčku připoj pistala zastav.'], why: 'Tón zní i během dalších příkazů, dokud ho nezastavíš.', tryIt: 'Jak zahraješ melodii pozpátku?', answer: 'Zapiš čísla v seznamu opačně nebo před smyčku vlož melodie.reverse().' },
    ] },
  { name: 'Přepínač s událostí', goal: 'Každým stiskem tlačítka přepni LED', level: 1, wiring: 2, about: ['Vývody GPIO'], terms: 'funkce definice gpio pull',
    real: first + ' Kontakty tlačítka se při stisku krátce chvějí. Pokud LED přepne dvakrát, napiš Button(6, bounce_time=0.05).',
    code: `from gpiozero import Button, LED
from signal import pause
led = LED(17)
tlacitko = Button(6)
def prepni():
    led.toggle()
    print("Stisk")
tlacitko.when_pressed = prepni
pause()`, circuit: build(t => { t.led(17, 6); button(6, 22)(t) }),
    notes: [
      { start: 'from gpiozero', title: 'Připrav nástroje', steps: ['Z gpiozero importuj Button a LED.', 'Ze signal importuj pause.'], why: 'Pause udrží program v běhu, aby mohl čekat na stisk.' },
      { start: 'led =', title: 'Pojmenuj součástky', steps: ['Vlož LED na GPIO17 a tlačítko na GPIO6.'], why: 'Stejné zapojení jako v projektu Tlačítko a LED, jiný bude jen program.' },
      { start: 'def prepni', title: 'Napiš reakci', steps: ['Do části Funkce vlož definici funkce prepni.', 'Dovnitř vlož přepni led a výpis Stisk.'], why: 'Funkce jen čeká na zavolání. Přepnutí rozsvícenou LED zhasne a zhasnutou rozsvítí.' },
      { start: 'tlacitko.when_pressed', title: 'Spoj ji s tlačítkem', steps: ['Do main vlož tlacitko při stisku zavolej prepni.', 'Pod něj vlož čekej na události.', 'Spusť simulaci a klikej na tlačítko na poli.'], why: 'Jméno funkce je bez závorek. Knihovna ji zavolá sama při každém stisku a program mezitím nemusí nic kontrolovat.', tryIt: 'Co se stane, když smažeš poslední blok?', answer: 'Program hned skončí a na tlačítko už nikdo nečeká.' },
    ] },
  { name: 'Alarm s čidlem pohybu', goal: 'Zapípej a zablikej, když se někdo pohne', level: 2, wiring: 3, about: ['Vývody GPIO'], terms: 'gpio smycka metoda uroven',
    real: first + ' Čidlo PIR napájej z 5V. Jeho výstup ale musí mít nejvýš 3,3 V, ověř ho měřením. Po zapnutí se asi minutu ustaluje.',
    code: `from gpiozero import Buzzer, LED, MotionSensor
from time import sleep
pohyb = MotionSensor(4)
led = LED(17)
sirena = Buzzer(19)
while True:
    pohyb.wait_for_motion()
    print("Pohyb!")
    led.blink(on_time=0.2, off_time=0.2)
    sirena.on()
    sleep(2)
    sirena.off()
    led.off()`, circuit: build(t => {
      t.wire('VBUS', 'A3'); t.wire('GP4', 'A4', green); t.wire('GND', 'A5'); t.part('pir', 0, 'E3', 'E4', 'E5')
      t.led(17, 13)
      t.wire('GP19', 'A25'); t.part('buzz', 0, 'E25', 'F25'); t.wire('GND', 'J25')
    }),
    notes: [
      { start: 'from gpiozero', title: 'Přidej tři součástky', steps: ['Z gpiozero importuj Buzzer, LED a MotionSensor, z time sleep.'], why: 'Všechny tři součástky ovládá jedna knihovna.' },
      { start: 'pohyb =', title: 'Pojmenuj je', steps: ['Vlož čidlo pohybu na GPIO4, LED na GPIO17 a aktivní bzučák na GPIO19 se jménem sirena.'], why: 'Čidlo je vstup, LED a bzučák výstupy.' },
      { start: 'while True', title: 'Počkej na pohyb', steps: ['Do opakuj stále vlož pohyb počkej na pohyb a výpis Pohyb!.', 'Při simulaci klikni na čidlo na poli.'], why: 'Program na tomto bloku stojí, dokud čidlo pohyb nezachytí.' },
      { start: 'led.blink', title: 'Spusť poplach', steps: ['Vlož led blikej, zapni sirena a čekej 2 s.', 'Nakonec vypni sirénu i LED.'], why: 'Blikání běží na pozadí, proto může zároveň znít siréna.', tryIt: 'Proč alarm spustí znovu, když pohyb trvá?', answer: 'Čidlo dál hlásí pohyb, takže čekání na začátku smyčky hned skončí.' },
    ] },
  { name: 'Servo jako závora', goal: 'Zvedni závoru tlačítkem a po chvíli ji spusť', level: 2, wiring: 4, about: ['Vývody GPIO'], terms: 'perioda impulz servo podminka',
    real: first + ' Servo napájej z vlastního zdroje 5 V a spoj jeho zem se zemí Raspberry Pi. Rozsah pohybu nejdřív vyzkoušej bez závory.',
    code: `from gpiozero import AngularServo, Button
from time import sleep
zavora = AngularServo(25)
tlacitko = Button(6)
zavora.angle = 0
while True:
    tlacitko.wait_for_press()
    zavora.angle = 90
    sleep(2)
    zavora.angle = 0
    sleep(0.5)`, circuit: build(t => {
      t.part('supply', 0, 'E27', 'E28'); t.wire('GND', 'A28')
      t.wire('GP25', 'A8'); t.part('servo', 0, 'E8', 'E9', 'E10')
      button(6, 18)(t)
    }),
    notes: [
      { start: 'from gpiozero', title: 'Přidej servo a tlačítko', steps: ['Z gpiozero importuj AngularServo a Button, z time sleep.'], why: 'AngularServo přijímá polohu přímo ve stupních.' },
      { start: 'zavora =', title: 'Pojmenuj je', steps: ['Vlož servo na GPIO25 se jménem zavora a tlačítko na GPIO6.'], why: 'Raspberry Pi posílá servu jen řídicí signál. Proud dodává samostatný zdroj.' },
      { start: 'zavora.angle', title: 'Nastav výchozí polohu', steps: ['Do main vlož zavora natoč na 0 °.'], why: 'Program tak vždy začíná se spuštěnou závorou.' },
      { start: 'while True', title: 'Zvedni ji na stisk', steps: ['Do opakuj stále vlož tlacitko počkej na stisk.', 'Přidej natoč na 90 ° a čekej 2 s.', 'Nakonec natoč na 0 ° a čekej 0.5 s.'], why: 'Servo potřebuje na pohyb chvíli času, proto po každém příkazu čekej.', tryIt: 'Jak necháš závoru nahoře déle?', answer: 'Zvyš první čekání, například na 5 sekund.' },
    ] },
]
// The wires between the holes stand here, build() connects only the pins of the board.
const gate = piSamples.at(-1)!.circuit
gate.wires.push({ a: 'A27', b: 'B9', color: red }, { a: 'B28', b: 'B10', color: black })
export const piNotes = (name: string) => piSamples.find(s => s.name === name)?.notes
