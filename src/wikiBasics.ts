import {withNames} from './names'
// IDs are used in links from lessons, diagnostics and the wiki.
type Principle={id:string,group:string,title:string,text:string,code:string,question:string,answer:string}
type Term={id:string,title:string,text:string,aliases:string[]}
export const glossary:Term[]=[]
export const principles:Principle[]=[]
const answers:Record<string,string>={
  program:'Nejdřív se vypíše Cíl a pod ním Start. Program jde shora dolů.',
  bloky:'Zadej 2000. Jedna sekunda má 1000 milisekund.',
  typy:'Vypíše `222`. Text se třikrát zopakuje, nenásobí se jako číslo.',
  promenna:'Vypíše slovo body. V uvozovkách je text, jméno proměnné se píše bez nich.',
  vypis:'Vlož do výpisu dvě proměnné oddělené čárkou, například `print(body_1, body_2)`.',
  komentare:'Nevypíše se nic. Python celý řádek přeskočí.',
  odsazeni:'Nic. Oba výpisy teď patří do podmínky, která neplatí.',
  podminka:'Při pěti bodech se vypíše Zkus znovu. Pět není větší než pět.',
  smycky:'Třikrát, jednou v každém průchodu.',
  kolekce:'Napiš `melodie[1][0]`. Druhý tón má index 1 a frekvence je v něm první. Dostaneš 660.',
  funkce:'Vrátí −4, protože −2 krát 2 je −4.',
  chyby:'V uvozovkách je obyčejný text. Python ho nehledá mezi proměnnými.',
  ladeni:'Uvidíš 10. K původní dvojce se přičte 8.',
  ohm:'Klesne na polovinu, tedy asi na 1,65 mA.',
  pole:'F2, G2, I2 a J2. Řady A až E jsou za středovou mezerou.',
  polarita:'Pouzdro má u katody na okraji plošku. Pokud ji nevidíš, ověř směr diodovým testem multimetru.',
  bezpecnost:'Vstupy Pica snesou nejvýše 3,3 V. Napětí 5 V by je mohlo poškodit.',
  gpio:'Číslo 0, tedy `Pin(0, Pin.OUT)`.',
  vstup:'V klidu přečteš 0, protože PULL_DOWN drží vstup u země. Stisk dá 1.',
  adc:'Směr se obrátí. Otáčením, které dřív hodnotu zvyšovalo, ji teď snižuješ.',
  pwm:'Asi čtvrtinu, protože 16384 je čtvrtina z 65535.',
  bity:'Vyjde 0. Bit s vahou 2 není ve vzoru 0101 zapnutý.',
  hex:'Dostaneš 35, protože 2 krát 16 plus 3 je 35.',
  i2c:'Hledej číslo 35. Funkce scan vypisuje adresy desítkově a 0x23 je 35.',
  cas:'Otestuj podmínku `ticks_diff(ticks_ms(), start) >= 500`.',
  ulohy:'Asi po dvou sekundách od spuštění.',
  wifi:'Každý, kdo projekt otevře, by heslo viděl. Nech ho v souboru wifi_config.py jen na své desce.',
  knihovny:'Jméno za slovem import, například `from math import sin`. Stejné jméno pak použij i ve volání.',
  jednotky:'Odpovídá 120 mm. Jeden centimetr má 10 milimetrů.',
}
function section(group:string,id:string,title:string,code:string,result:string,why:string,question:string,terms:string[][]){
  const links=terms.map(([key,name])=>'[[g:'+key+'|'+name+']]')
  principles.push({group,id,title,code,question,answer:answers[id],text:'**Co se stane** · '+result+'\n\n**Proč to funguje** · '+withNames(why)+'\n\n**Související** · '+links.join(' · ')})
  terms.forEach(([key,name,definition,...aliases])=>glossary.push({id:key,title:name,aliases,text:definition+'  [[p:'+id+'|'+title+']]'}))
}
const programming='Programování', hardware='Elektronika', advanced='Pokročilé'

section(programming,'program','Co je program','print("Start")\nprint("Cíl")',
'V Terminálu se objeví nejprve Start a pod ním Cíl.',
'Program je návod pro počítač. Spusť ho tlačítkem Simulovat. Na skutečném Picu provádí stejný kód deska připojená přes USB.',
'Vyměň řádky. Které slovo se vypíše jako první?',[
['program','Program','Pokyny pro počítač. I samotný výpis `print(1)` je program.'],
['prikaz','Příkaz','Jeden pokyn, třeba `led.on()` pro zapnutí LED.'],
['poradi','Pořadí provádění','Příkazy běžně běží shora dolů. Smyčka může část programu opakovat.'],
['simulace','Simulace','Model běhu programu v prohlížeči. Rozsvítí třeba obrázek LED, skutečné zapojení ale neověří.']])

section(programming,'bloky','Jak číst bloky a Python','from time import sleep_ms\nprint("Start")\nsleep_ms(500)\nprint("Cíl")',
'Mezi výpisy je půlsekundová pauza. Ve Vedle sebe porovnej každý blok s řádkem Pythonu.',
'Čti části plochy v pořadí {{area:imports}}, {{area:parts}}, {{area:variables}}, {{area:functions}} a {{area:main}}. Příprava proběhne před hlavní částí. Odložené bloky mimo cestu se nespustí. Je skupina prázdná? **Jen dostupné bloky** skrývá příkazy bez potřebné knihovny nebo pojmenované součástky. {{in:parts}} zvol **+ Přidat import machine.Pin** a pojmenuj výstup. Příkazy pro něj pak najdeš {{in:control}}. Čekání vyhledej slovem **čekej** a klikni na **+ Přidat import time.sleep_ms**. Kategorie Čas se objeví sama.',
'Kolik milisekund musíš zadat pro dvě sekundy?',[
['main','main','Začátek hlavní části programu v blocích. Připoj pod něj třeba výpis.'],
['blok','Blok','Díl programu, který přesouváš myší. Blok výpisu přijme do políčka třeba číslo.'],
['import','Import','Zpřístupní nástroj z knihovny. Po `from time import sleep_ms` můžeš použít čekání.']])

section(programming,'typy','Hodnoty a datové typy','print(2 + 3)\nprint("2" + "3")\nprint(2 < 3)',
'Uvidíš 5, potom 23 a nakonec True.',
'Čísla se sčítají, texty se spojují. Uvozovky označují text, i když obsahuje číslice. Porovnání vrací pravdu, nebo nepravdu.',
'Co vypíše `print("2" * 3)`?',[
['hodnota','Hodnota','Údaj, se kterým pracuje program. Třeba 3, "Pico" nebo True.'],
['vyraz','Výraz','Zápis, ze kterého program získá hodnotu. Výraz `1 + 2` dá 3.'],
['typ','Datový typ','Určuje, jak lze s hodnotou pracovat. Například text lze spojit s jiným textem.'],
['int','Celé číslo','Číslo bez zlomkové části, třeba −2 nebo 7. V Pythonu má typ int.','int'],
['float','Desetinné číslo','Piš desetinnou tečku, třeba `3.5`. Číslo typu float může být uložené přibližně.','float'],
['text','Text','Řada znaků, například "Pico". Python mu říká str.','řetězec','str'],
['uvozovky','Uvozovky','Označují začátek a konec textu. V Pythonu piš rovné uvozovky jako v `"Ahoj"`.'],
['bool','Logická hodnota','Výsledek rozhodnutí. Výraz `5 > 3` dá True (ano), opačný test False (ne).','True','False','bool']])

section(programming,'promenna','Vstupy bloků a proměnné','body = 2\nbody = body + 1\nprint(body)',
'Terminál vypíše 3. V bloku pro nastavení patří vlevo jméno a do vstupu vpravo nová hodnota.',
'Nejdřív se vyhodnotí pravá strana se starou hodnotou 2. Výsledek se uloží pod stejným jménem. Uvnitř funkce použij pro změnu vnějšího počítadla na začátku těla `global body`.',
'Co vypíše program, když poslední řádek změníš na `print("body")`?',[
['promenna','Proměnná','Jméno, pod kterým najdeš hodnotu. Po `body = 2` znamená body číslo 2.'],
['prirazeni','Přiřazení','Jedno = uloží hodnotu, dvě == ji porovnají. Po `x = 4` je `x == 4` pravda.'],
['jmeno','Jméno','V blocích používej písmena bez diakritiky, číslice a podtržítko. Začni písmenem nebo podtržítkem, třeba `pocet_1`.','název','diakritika']])

section(programming,'vypis','Výpis do terminálu','body = 7\nprint("Body", body)',
'Uvidíš Body 7 na jednom řádku.',
'Čárka odděluje vstupy příkazu print. Mezi hodnoty vloží mezeru, takže můžeš vedle textu vypsat i číslo.',
'Jak vypíšeš vedle sebe body dvou hráčů?',[
['terminal','Terminál','Panel dole, kde uvidíš zprávy z programu včetně chyb. Spusť třeba `print("Test")`.'],
['vypis','Výpis','Zobrazení hodnoty pro člověka. Příkaz `print(2 + 3)` zobrazí 5.','print']])

section(programming,'komentare','Komentáře','# Každý hráč dostane tři pokusy\npokusy = 3\nprint(pokusy)',
'Uvidíš jen číslo 3.',
'Za znakem # mimo text můžeš vysvětlit, proč jsi hodnotu zvolil. Python zbytek řádku přeskočí.',
'Co se stane, když před print napíšeš #?',[
['komentar','Komentář','Poznámka pro čtenáře. V řádku `x = 2  # dva hráči` se provede jen přiřazení.'],
['radek','Řádek','Jeden řádek zdrojového kódu. I komentář se počítá při hledání řádku podle čísla.']])

section(programming,'odsazeni','Odsazení a dvojtečka','if False:\n    print("Uvnitř")\nprint("Venku")',
'Uvidíš pouze Venku.',
'Dvojtečka uvádí tělo podmínky. Čtyři mezery ukážou, které příkazy do něj patří. Zpět na začátku řádku pokračuje program za podmínkou.',
'Co se vypíše, když odsadíš i poslední řádek?',[
['odsazeni','Odsazení','Mezery na začátku řádku určují vnoření. Příkazy ve stejné větvi zarovnej pod sebe.'],
['dvojtecka','Dvojtečka','Na konci hlavičky, třeba `if x > 0:`, ohlašuje následující tělo.']])

section(programming,'podminka','Podmínka a větve Ano a Ne','body = 5\nif body >= 5:\n    print("Výhra")\nelse:\n    print("Zkus znovu")',
'Při pěti bodech se provede větev Ano.',
'Znak >= zahrnuje i rovnost. Když test nevyjde, pokračuje se ve větvi Ne. Další možnost otestuješ pomocí elif před else.',
'Jak se výsledek změní po nahrazení >= znakem >?',[
['podminka','Podmínka','Test, podle kterého se program rozhodne. Například `if body > 0:` zvolí větev Ano při kladném skóre.','if'],
['vetev','Větev','Část programu vybraná rozhodnutím. Do else patří kroky pro případ, že nevyjde žádný předchozí test.','else','elif'],
['porovnani','Porovnání','Porovná dvě hodnoty. Třeba `3 != 4` znamená „3 se nerovná 4“ a platí.'],
['logika','and, or, not','and vyžaduje obě podmínky, or aspoň jednu a not obrátí výsledek. Třeba `not False` dá True.','and','or','not']])

section(programming,'smycky','Smyčky a krokování','for i in range(3):\n    print(i)\nprint("Hotovo")',
'Vypíšou se 0, 1, 2 a jednou Hotovo.',
'Cyklus for vezme postupně každou hodnotu z rozsahu. Cyklus while před každým průchodem znovu zkouší podmínku.',
'Kolikrát se vypíše Hotovo, když ho odsadíš pod první print?',[
['smycka','Smyčka','Opakuje příkazy. Například `while True:` opakuje tělo, dokud ho nepřerušíš.','cyklus','for','while'],
['pruchod','Průchod','Jedno provedení těla smyčky. Při třech průchodech můžeš třikrát bliknout.','iterace'],
['range','range','Řada celých čísel bez koncové meze. `range(2, 5)` nabídne 2, 3 a 4.']])

section(programming,'kolekce','N-tice, seznam a slovník','ton = (440, 500)\nmelodie = [ton]\nmelodie.append((660, 250))\nprint(melodie[0][1])\nbarvy = {"červená": (255, 0, 0)}\nprint(barvy["červená"])',
'Uvidíš 500 a pak (255, 0, 0).',
'Pro jeden tón tvoří frekvence a doba pevný záznam, tedy n-tici. Melodii jako seznam můžeš prodloužit nebo přeuspořádat. Ve slovníku hledáš podle názvu barvy. V zápisu melodie[0][1] vybereš první tón a v něm druhou hodnotu.',
'Jak přečteš frekvenci druhého tónu?',[
['index','Index','Číslo pozice od nuly. Zápis `melodie[1]` vybere druhou položku.'],
['seznam','Seznam','Uspořádaná kolekce, kterou můžeš měnit. Do `[1, 2]` přidáš další číslo metodou append.','list'],
['ntice','N-tice','Uspořádaná kolekce s pevným počtem položek, které nemůžeš přepsat. Například `(255, 0, 0)` drží tři složky barvy.','tuple','dvojice'],
['slovnik','Slovník','Přiřazuje klíčům hodnoty. V `{"Petr": 5}` najdeš pod jménem Petr pět bodů.','dict'],
['klic','Klíč','Označení hodnoty ve slovníku. Výraz `body["Eva"]` hledá podle klíče "Eva".']])

section(programming,'funkce','Funkce a návratová hodnota','def dvojnasobek(x):\n    return x * 2\nprint(dvojnasobek(4))',
'Výsledkem je 8.',
'Definice připraví postup. Až při volání dostane x hodnotu 4. Příkaz return předá výsledek příkazu print. Bez return by funkce vrátila None.',
'Co vrátí funkce pro vstup −2?',[
['funkce','Funkce','Pojmenovaný postup, který lze použít opakovaně. Funkce len zjistí například délku textu.'],
['definice','Definice a volání','Pomocí `def f():` postup popíšeš. Voláním `f()` ho provedeš.','def','volání'],
['parametr','Parametr a argument','Parametr x je jméno vstupu v definici funkce. Argument 4 je konkrétní vstup ve volání `f(4)`.','argument'],
['navrat','Návratová hodnota','Výsledek předaný volajícímu. Příkaz `return 5` ukončí funkci a předá číslo 5.','return','None'],
['metoda','Metoda','Funkce dostupná přes objekt. V `led.on()` je on metoda, která zapne výstup.'],
['objekt','Objekt','Hodnota s vlastnostmi a metodami. Pojmenovaná součástka led je objekt, který můžeš ovládat třeba pomocí `led.off()`.']])

section(programming,'chyby','Jak číst chybu','pocet = 3\nprint(pocett)',
'Program se záměrně zastaví na druhém řádku. Oprav překlep na pocet.',
'Přečti českou radu a klikni na číslo řádku. V původním hlášení hledej poslední řádek. NameError značí neznámé jméno, TypeError nevhodný typ, SyntaxError chybný zápis. Při chybě zápisu zkontroluj i předchozí řádek.',
'Proč by `print("pocett")` prošel i s překlepem?',[
['chyba','Výjimka','Problém při běhu, třeba dělení nulou. Nezachycená výjimka program zastaví.','chyba','NameError','TypeError','ValueError','AttributeError','SyntaxError'],
['traceback','Traceback','Přehled volání, která vedla k výjimce. Začni posledním řádkem, třeba IndexError při čtení mimo seznam.'],
['try','try a except','Do try patří operace, která může selhat. V `except ValueError:` můžeš ošetřit třeba převod textu "abc" na číslo.','except']])

section(programming,'ladeni','Ladění a body zastavení','x = 2\nx = x + 3\nprint(x)',
'Před druhým řádkem je v x ještě 2. Po jeho provedení je tam 5.',
'Klikni na číslo druhého řádku a spusť simulaci. Bod zastaví program před příkazem. Sleduj panel Proměnné a pokračuj po jednotlivých krocích.',
'Jakou hodnotu uvidíš před print, když místo 3 přičteš 8?',[
['krok','Krokování','Sleduješ provádění programu po jednotlivých krocích. Tlačítkem Krok necháš proběhnout další příkaz.'],
['bod','Bod zastavení','Značka na řádku, kde má simulace počkat. Umísti ji před výpočet a prohlédni si vstupy.','bod přerušení','breakpoint']])

section(hardware,'ohm','Napětí, proud a odpor','napeti = 3.3\nodpor = 1000\nprint(napeti / odpor * 1000, "mA")',
'Pro samotný rezistor 1 kΩ při napětí 3,3 V vychází přibližně 3,3 mA.',
'Podle Ohmova zákona dostaneš proud v ampérech dělením napětí na rezistoru jeho odporem. Pro LED v sérii nejdřív odečti napětí na LED. Při úbytku 2 V zbývá na rezistoru 1,3 V.',
'Jak se změní proud při dvojnásobném odporu?',[
['napeti','Napětí','Rozdíl elektrických potenciálů mezi dvěma body ve voltech (V). Mezi 3V3 a GND je asi 3,3 V.'],
['proud','Proud','Množství náboje, které projde za jednotku času. Proud 1 A odpovídá 1 000 mA.','mA'],
['odpor','Odpor','Určuje, jak silně součástka omezuje proud. 1 kΩ je 1 000 ohmů (Ω).','Ω'],
['ohm','Ohmův zákon','Pro rezistor platí I = U / R. Při 1 V na odporu 1 kΩ teče proud 1 mA.'],
['rezistor','Rezistor','Součástka se zvoleným odporem. U LED omezuje proud, v ukázkách často používáš 1 kΩ.'],
['barvy','Barevný kód','Proužky označují odpor. U čtyřproužkového rezistoru znamená hnědá, černá, červená 10 × 100 Ω a zlatá toleranci ±5 %.'],
['ubytek','Úbytek napětí','Napětí mezi vývody součástky při průchodu proudu. U červené LED může být kolem 2 V.']])

section(hardware,'pole','Nepájivé pole a zapojení','',
'V Zapojení prohlédni jednu očíslovanou řadu. Na každé straně středové mezery tvoří pět otvorů jeden spoj.',
'Pod plastem jsou kovové pásky. A1 a E1 jsou propojené, E1 a F1 odděluje mezera. Pokud obě nožky rezistoru zasuneš do stejného spoje, proud může rezistor obejít.',
'Které otvory jsou v modelu spojené s H2?',[
['pole','Nepájivé pole','Deska s propojenými otvory pro stavbu bez pájení. Zasuň nožky LED do různých uzlů.','breadboard'],
['lista','Napájecí lišta','Dlouhá skupina propojených otvorů pro rozvod napětí nebo země. Značka + sama napětí nepřivede a skutečná lišta může být přerušená.'],
['uzel','Elektrický uzel','Všechna místa přímo spojená vodiči. Ve schématu je například společná zem jediný uzel.','N1','N2'],
['obvod','Elektrický obvod','Součástky a jejich propojení. Aby LED svítila, proud potřebuje uzavřenou cestu od zdroje a zpět.']])

section(hardware,'polarita','Polarita','',
'Zapoj LED z výstupu přes sériový rezistor 1 kΩ na GND. Anodu orientuj k výstupu, katodu k zemi.',
'LED vede proud hlavně jedním směrem. Po obrácení obvykle nesvítí a příliš velké závěrné napětí ji může poškodit. Před změnou odpoj napájení.',
'Jak poznáš katodu, když už jsou obě nožky zastřižené?',[
['polarita','Polarita','Rozlišení kladného a záporného směru. U LED záleží na orientaci, u obyčejného rezistoru obvykle ne.'],
['anoda','Anoda a katoda','Anoda LED bývá delší nožka, katodu často označuje zploštělá strana pouzdra. Ověř značení v dokumentaci dílu.','katoda'],
['dioda','Dioda','Součástka, která běžně propouští proud hlavně jedním směrem. Svítivá dioda LED při tom vydává světlo.'],
['kondenzator','Kondenzátor','Ukládá elektrický náboj. U zdroje pomáhá vyrovnat krátké výkyvy napětí. U elektrolytického typu dodrž polaritu.']])

section(hardware,'bezpecnost','Bezpečné zapojení','',
'Před změnou zapojení odpoj USB i další zdroje. Před zapnutím zkontroluj, zda nejsou napájecí vodiče propojené přímo.',
'GPIO Pico W pracují s logikou 3,3 V. Nepřipojuj k nim 5 V ani motor přímo. Pro pohon použij odpovídající budič a samostatné napájení podle návodu. Síťové napětí do školních pokusů nepatří.',
'Proč potřebuješ mezi výstupem čidla s 5 V a vstupem Pica převod?',[
['tranzistor','Tranzistor','Malým řídicím signálem ovládá větší proud. V ukázce s NPN spíná LED.'],
['mosfet','MOSFET','Druh tranzistoru řízený napětím. Modul LR7843 jej používá ke spínání zátěže.'],
['mustek','H-můstek','Čtyři spínače dovolí obrátit směr proudu. V projektu mění směr otáčení stejnosměrného motoru.'],
['budic','Budič','Obvod mezi řídicím signálem a zátěží. Například ULN2003 ovládá vinutí krokového motoru.'],
['rele','Relé','Elektricky řízený spínač. Řídicí signál v ukázce s pohybovým čidlem ovládá kontakty modulu.'],
['prevodnik','Převodník úrovní','Přizpůsobí napětí digitálního signálu. U LED pásku převádí signál z 3,3 V na úroveň pro pásek.'],
['nsleep','nSLEEP','Vstup pro uspání budiče. Nízká úroveň ho uspí, vysoká dovolí provoz.'],
['oe','/OE','Povoluje výstupy registru 74HC595 při nízké úrovni. Připojení k GND je nechá aktivní.']])

section(hardware,'gpio','GPIO, zem a napětí','from machine import Pin\nled = Pin(4, Pin.OUT)\nled.on()',
'Výstup GP4 přejde na vysokou úroveň. V simulaci připoj LED přes rezistor 1 kΩ mezi GP4 a GND.',
'Číslo 4 v kódu označuje GP4. Na Pico W je to fyzický vývod 6. Vývody se počítají i s napájením a zemí.',
'Jaké číslo zadáš do Pin pro GP0?',[
['gpio','GPIO','Programovatelný vstup nebo výstup. V kódu vybíráš GP4 jako `Pin(4)`.'],
['vyvod','GP a fyzický vývod','GP4 je jméno signálu, fyzický vývod 6 je jeho místo na desce Pico W.','pin','GP4'],
['zem','Zem','Referenční bod obvodu, vůči kterému určujeme napětí. Na desce je označen GND.','GND'],
['spolecna','Společná zem','Propojené země zařízení, aby stejný signál měřila vůči stejnému bodu. U modelu serva spoj zem zdroje s GND desky.'],
['3v3','3V3','Vývod regulovaného napětí 3,3 V. V ukázce napájí například potenciometr.'],
['vbus','VBUS a VSYS','VBUS je napájení z USB, obvykle 5 V. VSYS napájí regulátor desky a ani jeden z těchto vývodů nepatří přímo na GPIO.','VSYS']])

section(hardware,'vstup','Digitální vstup, výstup a tlačítko','from machine import Pin\ntlacitko = Pin(1, Pin.IN, Pin.PULL_UP)\nprint(tlacitko.value())',
'V klidu přečteš 1. Když před čtením stiskneš tlačítko mezi GP1 a GND, přečteš 0.',
'Vnitřní odpor PULL_UP drží uvolněný vstup na vysoké úrovni. Stisk spojí vstup se zemí. Skutečné kontakty mohou při stisku několikrát krátce rozepnout. Změnu potvrď dalším čtením po krátké prodlevě.',
'Co v klidu přečteš při PULL_DOWN a tlačítku k 3V3?',[
['vstup','Vstup a výstup','Vstup čte okolí, například stav tlačítka. Výstup řídí okolí, třeba LED.','výstup','Pin.IN','Pin.OUT'],
['uroven','Logická úroveň','Digitální vstup rozliší nízkou úroveň (0) a vysokou (1). Příkladem je GND a 3V3.','vysoká úroveň','nízká úroveň'],
['plovouci','Plovoucí vstup','Vstup bez pevně určeného napětí. Jeho hodnota může kolísat i bez stisku tlačítka.'],
['pull','PULL_UP a PULL_DOWN','Vnitřní odpor určí klidový stav vstupu. PULL_UP ho přitáhne k 1, PULL_DOWN k 0.','PULL_UP','PULL_DOWN','pull-up','pull-down'],
['zakmity','Zákmity','Krátké opakované změny kontaktu při stisku. Bez ošetření může počítadlo přičíst víckrát.']])

section(hardware,'adc','Analogové měření ADC','from machine import ADC, Pin\nknoflik = ADC(Pin(26))\nprint(knoflik.read_u16())',
'Připoj prostřední vývod potenciometru na GP26 a krajní na 3V3 a GND. Uprostřed očekávej číslo poblíž 32768.',
'ADC převádí napětí na číslo. MicroPython hodnotu škáluje na rozsah 0 až 65535. Skutečný převodník RP2040 má 12 bitů, takže nerozliší všech 65536 úrovní.',
'Co se stane se směrem změny při prohození krajních vývodů?',[
['analog','Digitální a analogový signál','Digitální vstup čte 0 nebo 1. Analogový vstup rozliší i mezihodnoty, například napětí uprostřed dráhy potenciometru.','analogový','digitální'],
['adc','ADC','Převodník napětí na číslo. Na Pico W můžeš měřit vnější signály přes GP26, GP27 a GP28.'],
['rozliseni','Rozlišení a stupnice','Rozlišení určuje, kolik různých hodnot měření rozpozná. Stupnice 0–65535 je způsob zápisu výsledku `read_u16()`.','0–65535','65535'],
['delic','Dělič napětí','Dva odpory za sebou rozdělí napětí. Třeba fotorezistor s pevným rezistorem převede změnu osvětlení na změnu napětí mezi nimi.','dělič']])

section(hardware,'pwm','PWM, frekvence a střída','from machine import Pin, PWM\nled = PWM(Pin(4))\nled.freq(1000)\nled.duty_u16(32768)',
'LED připojená přes rezistor k GP4 a GND je zapnutá asi polovinu času.',
'Při 1000 Hz trvá jedna perioda 1 ms. Střída přibližně 50 % dá impulz dlouhý 0,5 ms. LED rychle bliká a oko vnímá nižší jas.',
'Jakou část periody bude LED svítit pro hodnotu 16384?',[
['pwm','PWM','Rychlé zapínání a vypínání výstupu s nastavitelnou délkou impulzu. Umožňuje třeba stmívat LED.'],
['frekvence','Frekvence','Počet opakování za sekundu v hertzích (Hz). Tón 440 Hz má 440 cyklů za sekundu.','Hz'],
['perioda','Perioda','Doba jednoho celého cyklu. Při 50 Hz trvá 20 ms.'],
['strida','Střída','Podíl periody, po který je výstup zapnutý. Při střídě 25 % svítí LED čtvrtinu času.','duty_u16'],
['impulz','Impulz','Krátká změna signálu. U serva určuje polohu délka řídicího impulzu.','pulz']])

section(advanced,'bity','Bity a binární čísla','vzor = 0b0101\nprint(vzor)\nprint(vzor & 4)',
'Uvidíš čísla 5 a 4.',
'Jedničky zprava mají váhy 1 a 4. Jejich součet dá 5. Operace & ponechá jen bity nastavené v obou číslech. Proto je výsledek testu s maskou 4 nenulový.',
'Co vyjde pro masku 2?',[
['bit','Bit','Jedna dvojková číslice, tedy 0 nebo 1. U LED sloupce může jeden bit určit stav jednoho světla.'],
['bajt','Bajt','Osm bitů pohromadě. Jako nezáporné číslo může bajt mít hodnotu 0 až 255.','byte'],
['binarni','Binární zápis','Zápis čísla pomocí nul a jedniček. V Pythonu `0b101` znamená 5.','dvojková soustava'],
['vaha','Váha bitu','Hodnota místa ve dvojkovém čísle. Od pravého okraje rostou váhy jako 1, 2, 4, 8.'],
['maska','Maska','Vzor pro výběr bitů. Výraz `x & 1` ponechá pravý bit a ukáže, zda je číslo liché.']])

section(advanced,'hex','Šestnáctková soustava','print(0x3C)\nprint(hex(60))',
'Nejdřív se zobrazí 60, potom 0x3c.',
'Za číslicí 9 následují A až F pro hodnoty 10 až 15. V zápisu 3C je 3 na místě šestnáctek a C na místě jednotek. Proto 3 × 16 + 12 = 60.',
'Jaké číslo dostaneš z 0x23?',[
['hex','Šestnáctkový zápis','Předpona 0x uvádí šestnáctkové číslo. Třeba adresa displeje 0x3C je desítkově 60.','0x','0x3C','hex'],
['soustava','Číselná soustava','Pravidla pro zápis čísla. Jeden bajt zapíšeš dvěma šestnáctkovými číslicemi, třeba FF pro hodnotu 255.']])

section(advanced,'i2c','Sběrnice I²C a adresy','from machine import Pin, I2C\nsbernice = I2C(0, sda=Pin(4), scl=Pin(5), freq=100000)\nprint(sbernice.scan())',
'Získáš seznam adres připojených zařízení. Bez odpovědi je seznam prázdný.',
'SDA přenáší data a SCL udává takt. Čidla se stejnou dvojicí vodičů rozlišuje adresa. U prázdného seznamu ověř napájení modulu a pořadí vodičů.',
'Jak v seznamu poznáš čidlo s adresou 0x23?',[
['sbernice','Sběrnice','Společná cesta pro přenos informací. Dvě čidla s různými adresami mohou sdílet stejnou I²C.'],
['i2c','I²C','Sběrnice se dvěma signálovými vodiči. Pro I²C 0 můžeš na Pico W použít GP4 a GP5.','I2C'],
['sda','SDA','Datový vodič I²C. Ve vzorové sběrnici připoj SDA z čidla na GP4.'],
['scl','SCL','Hodinový vodič I²C. Ve vzorové sběrnici připoj SCL na GP5.'],
['adresa','Adresa I²C','Číslo, kterým na sběrnici vybereš konkrétní zařízení. Adresy zjistíš pomocí `scan()`.','scan']])

section(advanced,'cas','Čas bez čekání','from time import ticks_ms, ticks_diff\nstart = ticks_ms()\nsoucet = 0\nfor i in range(100):\n    soucet += i\nprint(ticks_diff(ticks_ms(), start), "ms")',
'Změříš čas výpočtu. U krátkého výpočtu může vyjít i 0 ms.',
'Časovou značku si ulož před prací a porovnej ji s novou pomocí ticks_diff. Ve smyčce můžeš stejným testem poznat, kdy uběhla sekunda, a mezitím obsluhovat tlačítka.',
'Jak bys poznal, že od začátku uběhlo alespoň 500 ms?',[
['znacka','Časová značka','Číslo z běžícího čítače. `ticks_ms()` ti dá značku v milisekundách bez čekání.','ticks_ms'],
['pretoceni','Přetočení čítače','Po dosažení meze začne čítač znovu od nuly. Pro krátké intervaly použij `ticks_diff(nyni, start)` místo odčítání.','ticks_diff'],
['ms','Milisekundy a sekundy','Tisíc milisekund (ms) tvoří sekundu (s). Čekání 250 ms zabere čtvrt sekundy.','ms']])

section(advanced,'ulohy','Události a úlohy','from pie_events import schedule, run_events\nfrom asyncio import sleep_ms as async_sleep_ms\nasync def pozdrav():\n    await async_sleep_ms(200)\n    print("Ahoj")\nschedule(pozdrav)\nrun_events()',
'Po spuštění plánovače úloha počká 200 ms a vypíše pozdrav. Plánovač běží dál, ukonči ho tlačítkem Stop.',
'Příkaz await umožní během čekání obsloužit jinou úlohu, například stisk tlačítka. Do schedule předáváš název bez závorek, spuštění obstará plánovač.',
'Kdy uvidíš pozdrav po změně čekání na 2000 ms?',[
['uloha','Úloha','Postup, který může předat řízení dalším úlohám. Například při čekání na další měření mohou blikat LED.'],
['await','async a await','Pomocí async def popíšeš asynchronní funkci. Příkaz `await async_sleep_ms(100)` nechá ostatní úlohy pracovat během čekání.','async','await'],
['planovac','Plánovač','Řídí, kdy která úloha dostane čas. V ukázkách jej spouští `run_events()`.'],
['udalost','Událost','Podnět ke spuštění postupu. Příkladem je stisk tlačítka nebo uplynutí intervalu.']])

section(advanced,'wifi','Wi-Fi a bezpečné heslo','from network import WLAN\nwifi = WLAN()\nwifi.active(True)\nprint(wifi.isconnected())',
'Zapneš síťové rozhraní a zjistíš stav připojení. Bez přihlášení k síti obvykle dostaneš False.',
'Zapnutí rozhraní ještě nepřipojí Pico k routeru. V projektu Wi-Fi se jméno sítě a heslo načítají ze samostatného souboru na desce. Simulace používá cvičnou síť.',
'Proč bys neměl dát skutečné heslo do projektu, který odevzdáváš?',[
['wifi','Wi-Fi','Bezdrátové připojení k síti. Pico W se může připojit například k přístupovému bodu.','wifi'],
['ssid','SSID','Název bezdrátové sítě, třeba Skola. Při zadání záleží i na velikosti písmen.'],
['heslo','Heslo a wifi_config.py','Skutečné přístupové údaje ponech na desce v souboru wifi_config.py. Soubor s PASSWORD nesdílej ani nevypisuj do Terminálu.','wifi_config.py','PASSWORD'],
['stanice','Stanice WLAN','Režim, ve kterém se Pico připojuje k existující síti. Připojení ověř třeba pomocí `wifi.isconnected()`.','WLAN'],
['ip','IP adresa','Adresa zařízení v síti. Po připojení může mít Pico například 192.168.1.25.']])

section(advanced,'knihovny','Knihovny a soubory na Picu','from math import sqrt\nprint(sqrt(9))',
'Z knihovny math načteš funkci pro druhou odmocninu. Výsledkem je 3.0. Tečka a nula znamenají desetinné číslo.',
'MicroPython má některé nástroje vestavěné. Ovladače dalších součástek mohou vyžadovat soubor na desce. Při hlášení ImportError ověř název i dostupnost souboru.',
'Kterou část příkazu změníš, když chceš z math načíst jinou funkci?',[
['knihovna','Knihovna a modul','Knihovna je sada nástrojů. Třeba modul time obsahuje nástroje pro práci s časem.','modul'],
['ovladac','Ovladač','Kód, který umí obsloužit zařízení. Například pro displej TM1637 se na Pico nahrává soubor tm1637.py.']])

section(advanced,'jednotky','Jednotky měření','vzdalenost_mm = 250\nprint(vzdalenost_mm / 10, "cm")',
'Naměřených 250 mm se vypíše jako 25.0 cm. Dělení / dává vždy desetinné číslo.',
'Jednotka říká, co číslo znamená. Než porovnáš výsledek s mezí, převeď obě hodnoty do stejné jednotky.',
'Kolik milimetrů odpovídá 12 cm?',[
['teplota','Teplota (°C)','Stupeň Celsia používáš pro teplotu, třeba 22 °C v učebně. Teplota čipu se může lišit.','°C'],
['vlhkost','Relativní vlhkost (%)','Vyjadřuje míru nasycení vzduchu vodní párou při dané teplotě. Čidlo může ukázat třeba 45 %.'],
['tlak','Tlak (hPa)','Hektopascal je jednotka tlaku. Barometr může ukázat například 1013 hPa.','hPa'],
['osvetleni','Osvětlenost (lx)','Lux vyjadřuje, kolik světla dopadá na plochu. Po zakrytí čidla počet luxů klesne.','lx','lux'],
['zrychleni','Zrychlení (g)','Jedno g odpovídá zhruba 9,81 m/s². Čidlo v klidu naměří ve svislé ose přibližně 1 g nebo −1 g podle orientace.'],
['delka','Vzdálenost (mm a cm)','Deset milimetrů je jeden centimetr. Ultrazvukový dálkoměr v ukázce vypisuje cm.','mm','cm']])
