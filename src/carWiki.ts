import {onCar} from './platform'
// The PiCar-X mode shares the basics of programming. Topics about wiring a Pico stay out,
// texts that mention its commands or USB have their own version here.
const hidden=new Set(['i2c','ulohy','wifi','ohm','barvy','polarita','anoda','pole','lista','spolecna','3v3','vbus','sda','scl','await','planovac','uloha','stanice','rozliseni','delic','znacka','pretoceni','ssid','heslo','ip','oe','nsleep','udalost'])
type Entry={id:string,title:string,text:string,group?:string,code?:string,question?:string,answer?:string}
const own:Record<string,Partial<Entry>>={
  program:{text:'**Co se stane** · V Terminálu se objeví nejprve Start a pod ním Cíl.\n\n**Proč** · Program je návod pro počítač. Spusť ho tlačítkem Simulovat. Ve skutečném autě provádí stejný kód Raspberry Pi, ke kterému se připojíš přes Wi-Fi nebo Bluetooth.\n\n**Související** · [[g:program|Program]] · [[g:prikaz|Příkaz]] · [[g:poradi|Pořadí provádění]] · [[g:simulace|Simulace]]'},
  bloky:{code:'from time import sleep\nprint("Start")\nsleep(0.5)\nprint("Cíl")',question:'Jaké číslo musíš zadat pro čtvrt sekundy?',answer:'Zadej 0.25. Příkaz sleep počítá v sekundách a v Pythonu se píše desetinná tečka.',
    text:'**Co se stane** · Mezi výpisy je půlsekundová pauza. Ve Vedle sebe porovnej každý blok s řádkem Pythonu.\n\n**Proč** · Čti části plochy v pořadí Importy knihoven, Připojení komponent, Počáteční proměnné, Funkce a Program · main. Příprava proběhne před hlavní částí. Odložené bloky mimo cestu se nespustí. Je skupina prázdná? **Jen dostupné bloky** skrývá příkazy bez potřebné knihovny nebo pojmenované součástky. V Připojení komponent zvol **+ Přidat import picarx.Picarx** a pojmenuj auto. Pak najdeš příkazy v nabídkách Jízda a Čidla auta.\n\n**Související** · [[g:main|main]] · [[g:blok|Blok]] · [[g:import|Import]]'},
  cas:{code:'from time import sleep, time\nzacatek = time()\nwhile time() - zacatek < 2:\n    print("Měřím")\n    sleep(0.5)\nprint("Hotovo")',question:'Kolikrát se vypíše Měřím, když pauzu zkrátíš na 0.25?',answer:'Osmkrát. Dvě sekundy obsahují osm čtvrtin.',
    text:'**Co se stane** · Dvě sekundy se opakuje měření, potom program skončí.\n\n**Proč** · Funkce time vrátí aktuální čas v sekundách. Rozdíl od uloženého začátku říká, kolik času uběhlo. Během sleep program nic jiného nedělá, proto ve smyčce s čidly čekej jen krátce.\n\n**Související** · [[g:smycka|Smyčka]] · [[g:podminka|Podmínka]]'},
  knihovny:{title:'Knihovny a soubory v autě',text:'**Co se stane** · Z knihovny math načteš funkci pro druhou odmocninu. Výsledkem je 3.0. Tečka a nula znamenají desetinné číslo.\n\n**Proč** · Python má některé nástroje vestavěné. Auto ovládají knihovny picarx, robot_hat a vilib, které se do Raspberry Pi instalují podle návodu SunFounder. Klíče k AI patří do souboru secret.py v autě.\n\n**Související** · [[g:knihovna|Knihovna a modul]]'},
  import:{text:'Zpřístupní nástroj z knihovny. Blok `from time import sleep` přidá příkaz čekej, `from picarx import Picarx` přidá auto.'},
  hodnota:{text:'Údaj, se kterým program pracuje, například číslo 30 nebo text "Ahoj".'},
  text:{text:'Znaky v uvozovkách, například `"Ahoj"`. Anglicky string, v Pythonu typ `str`.'},
  knihovna:{text:'Soubor s hotovými nástroji. Pomocí importu z něj vybereš ty, které program potřebuje. Knihovna picarx řídí auto, vilib kameru.'},
  ovladac:{text:'Knihovna nebo aplikace, která ovládá zařízení. Telefon s ovladačem SunFounder posílá programu hodnoty tlačítek a joysticku.'},
  vyvod:{text:'Kontakt na desce Robot HAT, ke kterému připojíš součástku. Digitální vývody mají názvy D0 až D3, analogové A0 až A3 a výstupy PWM P0 až P11. Některé už používá auto.'},
  gpio:{text:'Číslicový vývod, který program nastaví jako vstup nebo výstup. Na Robot HAT ho najdeš pod názvem `D0` až `D3`.'},
  zem:{text:'Společné místo obvodu s napětím 0 V, na desce Robot HAT označené GND.'},
  adc:{text:'Převodník napětí na číslo. Robot HAT má čtyři analogové vývody A0 až A3 a vrací hodnoty 0 až 4095. Čidla čáry používají A0 až A2.'},
  uroven:{text:'Digitální vývod má dva stavy. 1 znamená zapnuto, 0 vypnuto.'},
  napeti:{text:'Rozdíl elektrického potenciálu mezi dvěma místy obvodu. Měří se ve voltech. Vývody Robot HAT pracují s 3,3 V.'},
}
export const basics=<T extends {id:string}>(list:T[]):T[]=>onCar()?list.filter(e=>!hidden.has(e.id)&&(e as any).group!=='Elektronika').map(e=>own[e.id]?{...e,...own[e.id]}:e):list
export const carExamples:Record<string,string>={
  import:'Do **Importů knihoven** vlož `from picarx import Picarx`. Další názvy přidáš tlačítkem +. Příkaz zpřístupní nástroje, auto pojmenuješ až v Připojení komponent.',
  words:'Pro **rozdělení věty** použij `"jeď rovně".split()`. Vrátí seznam dvou slov. Opakované mezery přeskočí. Pro data s čárkami vyber blok s oddělovačem.',
  sec:'Zadej počet **sekund**. Čtvrt sekundy zapiš jako `sleep(0.25)`. Během pauzy se kola točí dál a program nečte čidla.',
}
