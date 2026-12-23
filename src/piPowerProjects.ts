import { black, build, first, green, orange, red, type PiSample } from './piBuild'
type Tools = Parameters<Parameters<typeof build>[0]>[0]
// Projects that switch a bigger current than a pin of the Raspberry Pi can give. In carSamples they stand after the car projects,
// because saved projects remember the position.
const imports = (names: string) => ['Do části Importy knihoven vlož dva bloky pod sebe.', 'V prvním vyber gpiozero a ' + names + '.', 'Ve druhém vyber time a sleep pro čekání v sekundách.']
const wait = 'Mezi změnami zapojení odpoj i zdroj motoru.'
// The module LR7843 with a separate source. The diode and the capacitor stand next to the motor.
const driven = (t: Tools, type: string) => {
  t.module('switchDC', 4, 'GP13', 'GND', '', '', '')
  t.part('supply', 0, 'E22', 'E23')
  t.part(type, 0, 'F13', 'F14'); t.part('cap', 470, 'F22', 'F23'); t.part('flyback', 0, 'F6', 'F7')
  t.wire('D6', 'C22', red); t.wire('B7', 'A23', black)
  t.wire('B22', 'J22', red); t.wire('B23', 'J23', black)
  t.wire('I22', 'J13', red); t.wire('H13', 'J7', red)
  t.wire('A8', 'J14', orange); t.wire('H14', 'I6', orange)
}

export const piPowerSamples: PiSample[] = [
  { name: 'Tranzistor jako spínač', goal: 'Rozblikej LED přes tranzistor', level: 1, wiring: 3, about: ['Vývody GPIO'], terms: 'tranzistor rezistor gpio smycka',
    real: first + ' Pořadí vývodů C, B a E si ověř v popisu svého tranzistoru, různé typy ho mají jiné.',
    code: `from gpiozero import DigitalOutputDevice
from time import sleep
spinac = DigitalOutputDevice(26)
while True:
    spinac.on()
    sleep(0.5)
    spinac.off()
    sleep(0.5)`, circuit: build(t => {
      t.part('npn', 0, 'E11', 'E12', 'E13')
      t.part('res', 1000, 'B12', 'B14'); t.part('res', 1000, 'B7', 'B9')
      t.part('led', 0, 'D9', 'D11')
      t.wire('GP26', 'A14'); t.wire('GND', 'A13'); t.wire('3V3', 'A7')
    }),
    notes: [
      { start: 'from gpiozero', title: 'Přidej digitální výstup', steps: imports('DigitalOutputDevice'), why: 'Digitální výstup umí jen zapnout a vypnout. Přesně to tranzistor potřebuje.' },
      { start: 'spinac =', title: 'Pojmenuj spínač', steps: ['Do Připojení komponent vlož „digitální výstup na“, pojmenuj ho spinac a vyber GPIO26.', 'V Zapojení zkontroluj, že oba rezistory mají 1 kΩ.'], why: 'Jeden rezistor omezuje proud do báze B, druhý proud LED. GPIO26 tedy LED nenapájí, jen otevírá tranzistor.' },
      { start: 'while True', title: 'Střídej oba stavy', steps: ['Do části Program · main vlož ze Smyček „opakuj stále“.', 'Dovnitř vlož z Vývodů GPIO „zapni“ pro spinac a čekání 0.5 sekundy.', 'Přidej „vypni“ a znovu čekej 0.5 sekundy.'], why: 'Malý proud do báze otevře cestu většímu proudu z kolektoru C do emitoru E. Tady jsou oba proudy malé. U motoru je spínaný proud mnohonásobně větší než řídicí, proto se tam bez spínače neobejdeš.', tryIt: 'Anoda LED je stále připojená na 3V3. Proč LED po vypnutí zhasne?', answer: 'Tranzistor se zavře a proud z LED nemá kudy téct do země.' },
    ] },
  { name: 'Relé řízené pohybem', goal: 'Sepni relé, když se někdo pohne', level: 1, wiring: 2, about: ['Vývody GPIO'], terms: 'gpio podminka vetev vstup',
    real: first + ' Na kontakty relé připojuj jen malé bezpečné napětí, nikdy zásuvku. Výstup čidla PIR smí mít nejvýš 3,3 V, ověř ho měřením. Čidlo se po zapnutí asi minutu ustaluje a pohyb hlásí ještě chvíli po odchodu.',
    code: `from gpiozero import DigitalOutputDevice, MotionSensor
from time import sleep
pohyb = MotionSensor(4)
rele = DigitalOutputDevice(26)
while True:
    if pohyb.motion_detected:
        rele.on()
    else:
        rele.off()
    sleep(0.1)`, circuit: build(t => { t.module('pir', 5, 'VBUS', 'GP4', 'GND'); t.module('relay', 20, 'GP26', '', '3V3', 'GND') }),
    notes: [
      { start: 'from gpiozero', title: 'Přidej čidlo a výstup', steps: imports('DigitalOutputDevice. Přes + přidej MotionSensor'), why: 'Čidlo pohybu je vstup, relé je výstup. Oba ovládá stejná knihovna.' },
      { start: 'pohyb =', title: 'Pojmenuj je', steps: ['Do Připojení komponent vlož „čidlo pohybu na“ se jménem pohyb a vyber GPIO4.', 'Pod něj vlož „digitální výstup na“ se jménem rele a vyber GPIO26.'], why: 'Relé je spínač ovládaný elektromagnetem. Jeho kontakty jsou od Raspberry Pi oddělené.' },
      { start: 'while True', title: 'Sepni při pohybu', steps: ['Do části Program · main vlož ze Smyček „opakuj stále“.', 'Dovnitř vlož „pokud“ a do podmínky dej z Vývodů GPIO „vidí pohyb“ pro pohyb.', 'Do větve vlož „zapni“ pro rele.'], why: 'Blok vrátí True, dokud čidlo pohyb hlásí. Skutečné relé při sepnutí cvakne.' },
      { start: 'else:', title: 'V klidu rozepni', steps: ['Přes „+ větev“ přidej „jinak“ a do ní „vypni“ pro rele.', 'Pod celou podmínku, stále ve smyčce, vlož čekání 0.1 sekundy.'], why: 'Bez druhé větve by relé po prvním pohybu zůstalo sepnuté.', tryIt: 'V simulaci klikni na čidlo. Kdy by relé sepnulo, kdybys obsah obou větví prohodil?', answer: 'V klidu. Při pohybu by se naopak rozepnulo.' },
    ] },
  { name: 'Čerpadlo na chvíli', goal: 'Spusť čerpadlo na jeden a půl sekundy', level: 2, wiring: 4, about: ['Vývody GPIO'], terms: 'mosfet impulz gpio kondenzator',
    real: first + ' Čerpadlo napájej z vlastního zdroje 5 V a nikdy ho nespouštěj nasucho. Vodu drž dál od elektroniky. ' + wait,
    code: `from gpiozero import DigitalOutputDevice
from time import sleep
cerpadlo = DigitalOutputDevice(13)
cerpadlo.off()
try:
    cerpadlo.on()
    sleep(1.5)
finally:
    cerpadlo.off()
    print("Hotovo")`, circuit: build(t => driven(t, 'pump')),
    notes: [
      { start: 'from gpiozero', title: 'Přidej digitální výstup', steps: imports('DigitalOutputDevice'), why: 'Čerpadlo má běžet jen jednou a po omezenou dobu. Stačí ho zapnout, počkat a vypnout.' },
      { start: 'cerpadlo =', title: 'Pojmenuj čerpadlo', steps: ['Do Připojení komponent vlož „digitální výstup na“, pojmenuj ho cerpadlo a vyber GPIO13.', 'Do části Program · main vlož z Vývodů GPIO „vypni“ pro cerpadlo.'], why: 'Vývod posílá modulu LR7843 jen signál, proud do čerpadla teče ze samostatného zdroje. Vypnutí na začátku je pojistka, aby bylo jasné, z jakého stavu program vychází.' },
      { start: 'try:', title: 'Spusť ho', steps: ['Pod „vypni“ připoj z nabídky Další Python „zkus (try)“.', 'Dovnitř vlož „zapni“ pro cerpadlo a čekání 1.5 sekundy.'], why: 'Během čekání zůstává čerpadlo zapnuté. Délku impulzu určuje jen tohle číslo.' },
      { start: 'finally:', title: 'Vždy ho vypni', steps: ['Na bloku „zkus (try)“ přidej přes „+ větev“ možnost „vždy nakonec (finally)“.', 'Do nové větve vlož „vypni“ pro cerpadlo a „vypiš“ s textem "Hotovo".'], why: 'Tato větev proběhne po čekání i po chybě. Na skutečném Raspberry Pi také tehdy, když program zastavíš. Simulace se při zastavení ukončí celá, proto Hotovo neuvidíš.', tryIt: 'Kolik vody přečerpáš, když změníš 1.5 na 3?', answer: 'Asi dvakrát tolik. Přesné množství zjistíš měřením, čerpadlo se totiž chvíli rozbíhá.' },
    ] },
  { name: 'Rozjezd motoru', goal: 'Roztoč motor postupně třemi rychlostmi', level: 2, wiring: 4, about: ['Vývody GPIO'], terms: 'pwm strida seznam mosfet',
    real: first + ' Motor napájej z vlastního zdroje 5 V. Ochranná dioda patří proužkem k plusu. ' + wait,
    code: `from gpiozero import PWMOutputDevice
from time import sleep
motor = PWMOutputDevice(13)
vykony = [0.25, 0.5, 1, 0]
try:
    for vykon in vykony:
        motor.value = vykon
        print(round(vykon * 100), "%")
        sleep(1.2)
finally:
    motor.off()`, circuit: build(t => driven(t, 'motor')),
    notes: [
      { start: 'from gpiozero', title: 'Přidej řízení výkonu', steps: imports('PWMOutputDevice'), why: 'PWM rychle střídá zapnutí a vypnutí. Čím déle je výstup v každém cyklu zapnutý, tím má motor větší výkon.' },
      { start: 'motor =', title: 'Pojmenuj motor', steps: ['Do Připojení komponent vlož „řízení výkonu na“, pojmenuj ho motor a vyber GPIO13.'], why: 'Signál z GPIO13 řídí modul LR7843. Ten spíná proud motoru ze samostatného zdroje.' },
      { start: 'vykony =', title: 'Připrav seznam výkonů', steps: ['Do Počátečních proměnných vlož z nabídky Proměnné a seznamy blok „seznam“ a vlevo napiš vykony.', 'Tlačítkem + přidej políčka, ať jsou čtyři.', 'Vyplň do nich 0.25, 0.5, 1 a 0.'], why: 'Hodnota 0.25 znamená čtvrtinu času zapnuto, 1 plný výkon a poslední nula motor zastaví.' },
      { start: 'try:', title: 'Projdi seznam', steps: ['Do části Program · main vlož z nabídky Další Python „zkus (try)“.', 'Dovnitř vlož ze Smyček „pro … v“. Vlevo napiš vykon, vpravo dej vykony z Moje názvy.', 'Do smyčky vlož z Vývodů GPIO „nastav na“ pro motor s hodnotou vykon.', 'Přidej „vypiš“ a přes + druhé pole. Do prvního napiš round(vykon * 100), do druhého "%".', 'Nakonec vlož čekání 1.2 sekundy.'], why: 'Smyčka vezme ze seznamu postupně každý výkon. Během čekání motor běží stále stejně.' },
      { start: 'finally:', title: 'Nakonec motor vypni', steps: ['Na bloku „zkus (try)“ přidej přes „+ větev“ možnost „vždy nakonec (finally)“.', 'Do nové větve vlož „vypni“ pro motor.'], why: 'Na skutečném Raspberry Pi se tak motor vypne, i když program zastavíš uprostřed. Skutečný motor se při malém výkonu nemusí vůbec rozjet.', tryIt: 'V simulaci zapiš seznam jako 1, 0.5, 0.25 a 0. Co motor udělá?', answer: 'Rozjede se rovnou naplno a potom ve dvou krocích zpomalí, než se zastaví.' },
    ] },
  { name: 'Motor tam a zpět', goal: 'Změň směr otáčení motoru', level: 2, wiring: 4, about: ['Vývody GPIO'], terms: 'mustek nsleep logika spolecna',
    real: first + ' Můstek DRV8833 napájej z vlastního zdroje 5 V a jeho zem spoj se zemí Raspberry Pi. Vstup nSLEEP, někdy označený SLP nebo EEP, musí být na jedničce. Pokud to modul nezařídí sám, spoj ho s 3V3. ' + wait,
    code: `from gpiozero import DigitalOutputDevice
from time import sleep
vpred = DigitalOutputDevice(5)
vzad = DigitalOutputDevice(6)
try:
    vpred.on()
    sleep(1.5)
    vpred.off()
    sleep(1)
    vzad.on()
    sleep(1.5)
finally:
    vpred.off()
    vzad.off()`, circuit: build(t => {
      t.part('supply', 0, 'E24', 'E25'); t.wire('GND', 'A25')
      t.module('bridgeDC', 10, 'GP5', 'GP6', 'D24', 'B25', '', '')
      t.part('motor', 0, 'F19', 'F20'); t.wire('A14', 'J19', orange); t.wire('A15', 'J20', green)
    }),
    notes: [
      { start: 'from gpiozero', title: 'Přidej digitální výstup', steps: imports('DigitalOutputDevice'), why: 'Směr otáčení určují dva řídicí signály, stačí jim zapnuto a vypnuto.' },
      { start: 'vpred =', title: 'Pojmenuj oba směry', steps: ['Do Připojení komponent vlož dvakrát „digitální výstup na“.', 'První pojmenuj vpred a vyber GPIO5, druhý pojmenuj vzad a vyber GPIO6.'], why: 'H-můstek umí obrátit směr proudu v motoru. Podle toho, který vstup zapneš, se motor točí na jednu, nebo na druhou stranu.' },
      { start: 'try:', title: 'Roztoč motor a zastav', steps: ['Do části Program · main vlož z nabídky Další Python „zkus (try)“.', 'Dovnitř vlož z Vývodů GPIO „zapni“ pro vpred a čekání 1.5 sekundy.', 'Přidej „vypni“ pro vpred a čekání 1 sekundu.'], why: 'Když jsou oba vstupy vypnuté, motor se volně dotočí. Pauza mu na to dá čas, prudká změna směru by zatížila zdroj.' },
      { start: 'vzad.on', title: 'Obrať směr', steps: ['Stále uvnitř „zkus (try)“ vlož „zapni“ pro vzad.', 'Přidej čekání 1.5 sekundy.'], why: 'Teď je zapnutý druhý vstup, proud motorem teče opačně.' },
      { start: 'finally:', title: 'Vypni oba signály', steps: ['Na bloku „zkus (try)“ přidej přes „+ větev“ možnost „vždy nakonec (finally)“.', 'Do nové větve vlož „vypni“ pro vpred a potom „vypni“ pro vzad.'], why: 'Na skutečném Raspberry Pi se tak motor vypne, ať program zastavíš v kterékoli části pohybu.', tryIt: 'Smaž uprostřed vypnutí směru vpred. Co motor udělá, když jsou zapnuté oba směry?', answer: 'Zastaví se. Můstek při dvou jedničkách spojí vývody motoru, a tím ho brzdí.' },
    ] },
]
