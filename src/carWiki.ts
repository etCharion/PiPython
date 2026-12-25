import {withNamesAll} from './names'
import {onCar} from './platform'
import {glossary,principles} from './wikiBasics'
import {carGlossary,carPrincipleBlocks,carPrincipleUse,carPrinciples} from './carBasics'
import {principleBlocks,principleUse} from './wikiUse'
// This mode shares the basics of programming and wiring. Topics that a Raspberry Pi does not need stay out,
// texts that mention a Pico, its commands or USB have their own version here.
const hidden=new Set(['ulohy','wifi','await','planovac','uloha','stanice','rozliseni','znacka','pretoceni','ssid','heslo','ip','udalost'])
type Entry={id:string,title:string,text:string,group?:string,code?:string,question?:string,answer?:string}
const ownTopics:Record<string,Partial<Entry>>=withNamesAll({
  program:{text:'**Co se stane** · V Terminálu se objeví nejprve Start a pod ním Cíl.\n\n**Proč to funguje** · Program je návod pro počítač. Spusť ho tlačítkem Simulovat. Ve skutečném autě provádí stejný kód Raspberry Pi, ke kterému se připojíš přes Wi-Fi nebo Bluetooth.\n\n**Související** · [[g:program|Program]] · [[g:prikaz|Příkaz]] · [[g:poradi|Pořadí provádění]] · [[g:simulace|Simulace]]'},
  bloky:{code:'from time import sleep\nprint("Start")\nsleep(0.5)\nprint("Cíl")',question:'Jaké číslo musíš zadat pro čtvrt sekundy?',answer:'Zadej 0.25. Příkaz sleep počítá v sekundách a v Pythonu se píše desetinná tečka.',
    text:'**Co se stane** · Mezi výpisy je půlsekundová pauza. Ve Vedle sebe porovnej každý blok s řádkem Pythonu.\n\n**Proč to funguje** · Čti části plochy v pořadí {{area:imports}}, {{area:parts}}, {{area:variables}}, {{area:functions}} a {{area:main}}. Příprava proběhne před hlavní částí. Odložené bloky mimo cestu se nespustí. Je skupina prázdná? **Jen dostupné bloky** skrývá příkazy bez potřebné knihovny nebo pojmenované součástky. {{in:parts}} zvol **+ Přidat import picarx.Picarx** a pojmenuj auto. Pak najdeš příkazy v nabídkách Ovládání › Jízda a Čtení › Čidla auta.\n\n**Související** · [[g:main|main]] · [[g:blok|Blok]] · [[g:import|Import]]'},
  cas:{code:'from time import sleep, time\nzacatek = time()\nwhile time() - zacatek < 2:\n    print("Měřím")\n    sleep(0.5)\nprint("Hotovo")',question:'Kolikrát se vypíše Měřím, když pauzu zkrátíš na 0.25?',answer:'Osmkrát. Dvě sekundy obsahují osm čtvrtin.',
    text:'**Co se stane** · Dvě sekundy se opakuje měření, potom program skončí.\n\n**Proč to funguje** · Funkce time vrátí aktuální čas v sekundách. Rozdíl od uloženého začátku říká, kolik času uběhlo. Během sleep program nic jiného nedělá, proto ve smyčce s čidly čekej jen krátce.\n\n**Související** · [[g:smycka|Smyčka]] · [[g:podminka|Podmínka]]'},
  knihovny:{title:'Knihovny a soubory v autě',text:'**Co se stane** · Z knihovny math načteš funkci pro druhou odmocninu. Výsledkem je 3.0. Tečka a nula znamenají desetinné číslo.\n\n**Proč to funguje** · Python má některé nástroje vestavěné. Auto ovládají knihovny picarx, robot_hat a vilib, které se do Raspberry Pi instalují podle návodu SunFounder. Klíče k AI patří do souboru secret.py v autě, postup je v [[n:klic|návodu ke klíči]].\n\n**Související** · [[g:knihovna|Knihovna a modul]]'},
  bezpecnost:{text:'**Co se stane** · Před změnou zapojení Raspberry Pi vypni a odpoj jeho napájení i další zdroje. Před zapnutím zkontroluj, zda nejsou napájecí vodiče propojené přímo.\n\n**Proč to funguje** · Vývody GPIO pracují s napětím 3,3 V. Nepřipojuj k nim 5 V ani motor přímo. Pro pohon použij budič a samostatné napájení podle návodu. Síťové napětí do školních pokusů nepatří.\n\n**Související** · [[g:tranzistor|Tranzistor]] · [[g:mosfet|MOSFET]] · [[g:mustek|H-můstek]] · [[g:budic|Budič]] · [[g:rele|Relé]] · [[g:prevodnik|Převodník úrovní]]',
    question:'Proč nesmíš výstup čidla s 5 V připojit přímo na GPIO?',answer:'Vývody GPIO snesou nejvýše 3,3 V. Napětí 5 V by mohlo Raspberry Pi zničit.'},
  gpio:{code:'from gpiozero import LED\nfrom time import sleep\nled = LED(17)\nled.on()\nsleep(2)\nled.off()',question:'Jaké číslo zadáš do bloku LED pro GPIO22?',answer:'Číslo 22, tedy `LED(22)`. Na desce je to vývod 15.',
    text:'**Co se stane** · LED na GPIO17 se na dvě sekundy rozsvítí. V simulaci ji připoj přes rezistor 330 Ω mezi GPIO17 a GND.\n\n**Proč to funguje** · Číslo 17 označuje GPIO17. Na desce Raspberry Pi 4 je to vývod 11. Vývody se počítají i s napájením a zemí, proto se obě čísla liší.\n\n**Související** · [[g:gpio|GPIO]] · [[g:vyvod|GPIO a číslo vývodu]] · [[g:zem|Zem]] · [[g:spolecna|Společná zem]] · [[g:3v3|3V3]] · [[g:vbus|5V]]'},
  vstup:{code:'from gpiozero import Button\ntlacitko = Button(6)\nprint(tlacitko.is_pressed)',question:'Co se vypíše, když tlačítko při spuštění držíš?',answer:'Vypíše se True. Stisk spojí vývod se zemí a knihovna ho ohlásí jako stisknuté tlačítko.',
    text:'**Co se stane** · V klidu se vypíše False. Tlačítko patří mezi GPIO6 a GND.\n\n**Proč to funguje** · Knihovna gpiozero zapne na vývodu vnitřní odpor, který drží uvolněný vstup na jedničce. Stisk spojí vývod se zemí. Skutečné kontakty se mohou při stisku krátce chvět. Pomůže `Button(6, bounce_time=0.05)`.\n\n**Související** · [[g:vstup|Vstup a výstup]] · [[g:uroven|Logická úroveň]] · [[g:plovouci|Plovoucí vstup]] · [[g:pull|Vnitřní odpor]] · [[g:zakmity|Zákmity]]'},
  pwm:{code:'from gpiozero import PWMLED\nfrom time import sleep\nlampa = PWMLED(18)\nlampa.value = 0.5\nsleep(3)\nlampa.off()',question:'Jakou část periody bude LED svítit pro hodnotu 0.25?',answer:'Čtvrtinu. Z periody 10 ms svítí 2,5 ms.',
    text:'**Co se stane** · LED připojená přes rezistor k GPIO18 a GND svítí tři sekundy slaběji. Zapnutá je polovinu času.\n\n**Proč to funguje** · Knihovna gpiozero používá pro PWMLED frekvenci 100 Hz, jedna perioda tedy trvá 10 ms. Hodnota 0.5 dá impulz dlouhý 5 ms. LED rychle bliká a oko vnímá nižší jas.\n\n**Související** · [[g:pwm|PWM]] · [[g:frekvence|Frekvence]] · [[g:perioda|Perioda]] · [[g:strida|Střída]] · [[g:impulz|Impulz]]'},
})
// Sensors and displays on the shared bus, the board has it on fixed pins.
ownTopics.i2c={code:'from pie_pi import SHT31\nklima = SHT31(address=0x44)\nprint(klima.temperature(), "°C")',question:'Proč mohou být na stejných dvou vodičích dvě čidla?',answer:'Každé má jinou adresu, například 0x44 a 0x23. Raspberry Pi před čtením adresu pošle a odpoví jen jedno z nich.',
  text:'**Co se stane** · Čidlo SHT31 změří teplotu a program ji vypíše. V simulaci ho připoj na 3V3, GND, GPIO2 (SDA) a GPIO3 (SCL).\n\n**Proč to funguje** · SDA přenáší data a SCL udává takt. Čidla se stejnou dvojicí vodičů rozlišuje adresa. Rozhraní I²C je na Raspberry Pi potřeba jednou zapnout v nastavení.\n\n**Související** · [[g:i2c|I²C]] · [[g:sda|SDA]] · [[g:scl|SCL]] · [[g:adresa|Adresa I²C]]'}
const own:Record<string,Partial<Entry>>={
  i2c:{text:'Sběrnice se dvěma signálovými vodiči. Na Raspberry Pi 4 je SDA na GPIO2 a SCL na GPIO3. Zapne ji příkaz `sudo raspi-config nonint do_i2c 0`.'},
  sda:{text:'Datový vodič I²C. Na Raspberry Pi 4 ho připoj na GPIO2, tedy na vývod 3.'},
  scl:{text:'Hodinový vodič I²C. Na Raspberry Pi 4 ho připoj na GPIO3, tedy na vývod 5.'},
  adresa:{text:'Číslo, kterým na sběrnici vybereš konkrétní zařízení. Najdeš ho v popisu modulu a vybereš přímo v bloku čidla. Adresy všech připojených modulů vypíše blok `i2c_scan()`.'},
  import:{text:'Zpřístupní nástroj z knihovny. Blok `from time import sleep` přidá příkaz čekej, `from picarx import Picarx` přidá auto.'},
  hodnota:{text:'Údaj, se kterým program pracuje, například číslo 30 nebo text "Ahoj".'},
  text:{text:'Znaky v uvozovkách, například `"Ahoj"`. Anglicky string, v Pythonu typ `str`.'},
  knihovna:{text:'Soubor s hotovými nástroji. Pomocí importu z něj vybereš ty, které program potřebuje. Knihovna picarx řídí auto, vilib kameru.'},
  ovladac:{text:'Knihovna nebo aplikace, která ovládá zařízení. Vlastní ovladač auta si složíš v záložce Ovladač, programu posílá hodnoty páček a tlačítek.'},
  vyvod:{title:'GPIO a číslo vývodu',text:'Vývod je kontakt, ke kterému připojíš součástku. Na Raspberry Pi 4 jich je 40. GPIO17 je jméno signálu, vývod 11 jeho místo na desce. Deska Robot HAT má vlastní názvy, digitální D0 až D3, analogové A0 až A3 a výstupy PWM P0 až P11.'},
  gpio:{text:'Vývod, který program nastaví jako vstup nebo výstup. Raspberry Pi 4 má GPIO2 až GPIO27 a v programu píšeš jen číslo, třeba `LED(17)`. Na Robot HAT mají digitální vývody názvy `D0` až `D3`.'},
  zem:{text:'Společné místo obvodu s napětím 0 V. Na Raspberry Pi i na Robot HAT je označené GND.'},
  adc:{text:'Převodník napětí na číslo. Raspberry Pi ho nemá. Na nepájivé pole proto přidej MCP3008 a blok analogový vstup, měření vyjde od 0 do 1. Deska Robot HAT má čtyři analogové vývody A0 až A3 a vrací hodnoty 0 až 4095. Čidla čáry používají A0 až A2.'},
  uroven:{text:'Digitální vývod má dva stavy. Vysoká úroveň (1) odpovídá 3,3 V, nízká (0) zemi.'},
  napeti:{text:'Rozdíl elektrického potenciálu mezi dvěma místy obvodu. Měří se ve voltech. Vývody Raspberry Pi i Robot HAT pracují s 3,3 V.'},
  '3v3':{text:'Vývod s napětím 3,3 V. Na Raspberry Pi 4 jsou to vývody 1 a 17.'},
  vbus:{title:'5V',text:'Vývody 2 a 4 s napětím ze zdroje Raspberry Pi. Napájí například čidlo pohybu. Na GPIO toto napětí nikdy nepřipojuj.'},
  vstup:{text:'Vstup čte okolí, například stav tlačítka přes `Button`. Výstup řídí okolí, třeba LED.'},
  pull:{title:'Vnitřní odpor (pull-up)',text:'Určí klidový stav vstupu. Pull-up ho drží na jedničce, pull-down na nule. Knihovna gpiozero zapne u `Button` pull-up sama, opačné zapojení nastavíš přes `pull_up=False`.'},
  rezistor:{text:'Součástka se zvoleným odporem. U LED omezuje proud, v ukázkách používáš 330 Ω.'},
  strida:{text:'Podíl periody, po který je výstup zapnutý. Při hodnotě 0.25 svítí LED čtvrtinu času.'},
  budic:{text:'Obvod mezi řídicím signálem a zátěží. Například H-můstek ovládá stejnosměrný motor, který by vývod GPIO sám neutáhl.'},
  oe:{text:'Povoluje výstupy registru 74HC595 při nízké úrovni. Připojení k GND je nechá aktivní.'},
  prevodnik:{text:'Přizpůsobí napětí digitálního signálu. Čidlo s výstupem 5 V k Raspberry Pi bez převodu nepřipojuj.'},
}
export function basics<T extends {id:string}>(list:T[]):T[]{
  if(!onCar())return list
  const topics=list as unknown===principles
  const shown=list.filter(e=>!hidden.has(e.id)&&!(topics&&e.id==='adc')).map(e=>({...e,...(topics?ownTopics:own)[e.id]}))
  const extra=(topics?carPrinciples:list as unknown===glossary?carGlossary:[]) as unknown as T[]
  // Topics of the car come after the basics of programming.
  const at=shown.findIndex(e=>(e as any).group==='Pokročilé')
  shown.splice(at<0?shown.length:at,0,...extra)
  return shown
}
export const generalUse=(id:string)=>principleUse[id]||carPrincipleUse[id]
export const inBlocks=(id:string)=>principleBlocks[id]||carPrincipleBlocks[id]
export const carExamples:Record<string,string>=withNamesAll({
  import:'Do **Importů knihoven** vlož `from picarx import Picarx`. Další názvy přidáš tlačítkem +. Příkaz zpřístupní nástroje, auto pojmenuješ až {{in:parts}}.',
  words:'Pro **rozdělení věty** použij `"jeď rovně".split()`. Vrátí seznam dvou slov. Opakované mezery přeskočí. Pro data s čárkami vyber blok s oddělovačem.',
  sec:'Zadej počet **sekund**. Čtvrt sekundy zapiš jako `sleep(0.25)`. Během pauzy se kola točí dál a program nečte čidla.',
})
