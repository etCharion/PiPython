import type {Chapter} from './lesson'

export const devices: Record<number, Chapter[]> = {
  17: [
    {start:"from pie_kit", title:"Připrav sloupec a čekání", steps:[
      "Z nabídky Importy knihoven připoj pod stejnojmenný nadpis dva bloky „z … importuj …“ pod sebe.",
      "V prvním vyber nejdřív pie_kit a potom LedBar.",
      "Ve druhém nastav time a sleep_ms pro čekání v milisekundách.",
    ], why:"Sloupec obsahuje deset LED. Ovladač z číselné hodnoty sám určí stav každé z nich."},
    {start:"sloupec =", title:"Seřaď výstupy", steps:[
      "Z nabídky Připojení komponent přetáhni „LED sloupec · GPIO“ pod stejnojmenný nadpis.",
      "Vlevo napiš sloupec.",
      "Ponech vložený seznam v hranatých závorkách s čísly 0 až 9.",
    ], why:"První číslo určuje výstup pro A1, druhé pro A2 a tak dále. Každé políčko musí mít vlastní rezistor 1 kΩ."},
    {start:"while True", title:"Počítej od nuly do deseti", steps:[
      "Do části Program · main vlož ze Smyček „opakuj stále“.",
      "Dovnitř vlož ze stejné nabídky „pro … v rozsahu“.",
      "Vlevo napiš pocet a vpravo 11.",
    ], why:"Smyčka začíná nulou a skončí před 11. Potřebuješ totiž jedenáct stavů včetně zhasnutého sloupce."},
    {start:"sloupec.level", title:"Zobraz hladinu", steps:[
      "Do vnitřní smyčky vlož z nabídky LED sloupec blok „rozsvítit políček“.",
      "Vyber sloupec a do bílého pole přetáhni pocet z Moje názvy.",
      "Hned pod blok, stále dovnitř, přidej z Času „čekej 300 ms“.",
    ], why:"Ovladač rozsvítí tolik políček, kolik udává číslo ve smyčce. Nula celý sloupec zhasne.", tryIt:"V simulaci bude každých 300 ms svítit o jedno políčko víc. Po desátém všechna zhasnou a cyklus začne znovu."},
  ],
  18: [
    {start:"from pie_kit", title:"Přidej ovladač registru", steps:[
      "Z nabídky Importy knihoven připoj pod stejnojmenný nadpis dva bloky „z … importuj …“ pod sebe.",
      "V prvním vyber nejdřív pie_kit a potom Shift595.",
      "Ve druhém nastav time a sleep_ms pro čekání v milisekundách.",
    ], why:"Registr 74HC595 si zapamatuje osm nul nebo jedniček. K jejich přenosu stačí tři výstupy Pica."},
    {start:"registr =", title:"Přiřaď tři signály", steps:[
      "Z Připojení komponent přetáhni pod stejnojmenný nadpis blok „74HC595 data GP … hodiny GP … zápis GP …“ a pojmenuj ho registr.",
      "Nastav data na 2, hodiny na 3 a zápis na 4.",
    ], why:"Při každém impulzu na GP3 registr načte jeden bit z GP2. Po osmi bitech impulz na GP4 přenese celou hodnotu na výstupy současně."},
    {start:"while True", title:"Projdi všechny kombinace", steps:[
      "Do části Program · main vlož ze Smyček „opakuj stále“.",
      "Dovnitř vlož „pro … v rozsahu“, napiš cislo a horní mez 256.",
    ], why:"Každý z osmi bitů má dvě možnosti, celkem tedy 256 kombinací. Po 255 začneš znovu nulou."},
    {start:"registr.write_byte", title:"Odešli a vypiš číslo", steps:[
      "Do vnitřní smyčky vlož z nabídky Posuvný registr 74HC595 příkaz „zapiš osm bitů“.",
      "Vyber registr.",
      "Pod něj vlož z nabídky Výpis a text blok „vypiš“ s tlačítkem +.",
      "Do obou přetáhni cislo z Moje názvy.",
    ], why:"Registr i terminál dostanou stejnou hodnotu. Na políčkách registru v simulaci uvidíš její dvojkový zápis, v terminálu desítkový. Na skutečném poli připoj k výstupům LED s rezistory."},
    {start:"sleep_ms(", title:"Porovnej bity s číslem", steps:[
      "Do stejné smyčky za výpis přidej z Času „čekej 400 ms“.",
      "Spusť simulaci.",
    ], why:"Vpravo na registru má A váhu 1, vedle něj B má 2, C má 4 a tak dál až po H s váhou 128.", tryIt:"Při čísle 5 v terminálu svítí A a C. Při 6 svítí B a C. Pro pomalejší pozorování nastav 1000 ms."},
  ],
  19: [
    {start:"from pie_kit", title:"Přidej ovládání číslic", steps:[
      "Z nabídky Importy knihoven připoj pod stejnojmenný nadpis dva bloky „z … importuj …“ pod sebe.",
      "V prvním vyber nejdřív pie_kit a potom SevenSegment.",
      "Ve druhém nastav time a sleep_ms pro čekání v milisekundách.",
    ], why:"Ovladač umí přeložit číslici na kombinaci rozsvícených čárek."},
    {start:"displej =", title:"Přiřaď čárky a tečku", steps:[
      "Z Připojení komponent přetáhni pod stejnojmenný nadpis „sedmisegment · GPIO a–g, dp“.",
      "Napiš displej a ponech seznam osmi čísel od 0 do 7.",
    ], why:"GP0 až GP6 patří segmentům a až g v tomto pořadí. Poslední GP7 patří tečce."},
    {start:"while True", title:"Odpočítej od devíti", steps:[
      "Do části Program · main vlož ze Smyček „opakuj stále“.",
      "Dovnitř vlož „pro … v rozsahu“, proměnnou pojmenuj krok a zadej mez 10.",
    ], why:"Proměnná bude růst od 0 do 9. Pro odpočet proto její hodnotu odečteš od devíti."},
    {start:"displej.digit", title:"Sestav výpočet číslice", steps:[
      "Do vnitřní smyčky vlož z nabídky Sedmisegmentový displej blok „číslice“ a vyber displej.",
      "Do jeho pole vlož z Matematiky blok se dvěma vstupy, změň + na −, vlevo napiš 9 a vpravo vlož krok z Moje názvy.",
      "Pod číslici přidej z Času „čekej 500 ms“.",
    ], why:"Čítač roste od 0 do 9. Když ho odečteš od devíti, displej ukáže postupně číslice od 9 do 0."},
    {start:"displej.segments", title:"Označ konec odpočtu", steps:[
      "Pod celou smyčku „pro“, stále uvnitř „opakuj stále“, připoj ze Sedmisegmentového displeje „maska a–g a tečky“ s hodnotou 128.",
      "Pod masku připoj z Času „čekej 500 ms“. Oba bloky patří do vnější smyčky.",
    ], why:"Maska určuje jednotlivé svítící části.", tryIt:"V simulaci po číslicích 9 až 0 svítí na půl sekundy samotná tečka, pak se vrátí 9. Pokud tečka bliká po každé číslici, posuň poslední dva bloky ven z „pro“."},
  ],
  20: [
    {start:"from machine", title:"Připrav měření napětí", steps:[
      "Z nabídky Importy knihoven připoj pod stejnojmenný nadpis dva bloky „z … importuj …“ pod sebe.",
      "V prvním ponech machine a Pin pro výběr vývodu.",
      "Klikni na + a vedle Pin vyber ADC pro převod napětí na číslo.",
      "Ve druhém bloku vyber time a sleep_ms.",
    ], why:"Obě čidla předávají výsledek jako napětí. Převodník ADC ho převede na číslo, se kterým můžeš počítat."},
    {start:"svetlo =", title:"Rozliš dva zdroje", steps:[
      "Do Připojení komponent vlož dvakrát „analogový vstup GP“.",
      "První pojmenuj svetlo a nastav 26.",
      "Druhý pojmenuj zvuk a nastav 27.",
    ], why:"Na skutečné desce musí signál z pětivoltového čidla zvuku projít děličem, který je už zahrnutý v modelu."},
    {start:"while True", title:"Opakuj dvojici měření", steps:[
      "Do části Program · main vlož ze Smyček „opakuj stále“.",
      "Dovnitř vlož z Čtení komponent dvakrát blok „… = měření …“.",
      "V prvním vlevo napiš jas a vpravo vyber svetlo.",
      "Ve druhém napiš signal a vyber zvuk. read_u16 vrací vzorek od 0 do 65535.",
    ], why:"Pro luxy nebo decibely bys potřeboval další přepočet a kalibraci."},
    {start:"print(", title:"Sleduj oba sloupce", steps:[
      "Ve smyčce pokračuj blokem „vypiš“ s tlačítkem + z nabídky Výpis a text.",
      "Přes + přidej druhé pole a z Moje názvy vlož jas a signal.",
      "Oddělovač ponech.",
      "Na konec smyčky přidej z Času čekání 100 ms.",
    ], why:"Stálé pořadí čísel umožní poznat, které čidlo reaguje na změnu. Pauza mezi řádky usnadní sledování.", tryIt:"V simulaci změň světlo, první sloupec v terminálu se změní. Potom změň zvuk a ověř druhý sloupec."},
  ],
  21: [
    {start:"from machine", title:"Přidej digitální piny", steps:[
      "Z nabídky Importy knihoven připoj pod stejnojmenný nadpis dva bloky „z … importuj …“ pod sebe.",
      "V prvním ponech machine a Pin pro práci s vývody.",
      "Ve druhém vyber time a potom sleep_ms pro čekání v milisekundách.",
    ], why:"U čidla budeš číst 0 nebo 1. Stejnou hodnotu pošleš na řídicí vývod relé."},
    {start:"pohyb =", title:"Nastav vstup a výstup", steps:[
      "V Připojení komponent vlož „vstup GP“, napiš pohyb, zvol 2 a změň nabídku na PULL_DOWN.",
      "Pod něj připoj „výstup GP“, pojmenuj ho rele a nastav 3.",
    ], why:"Vnitřní odpor drží vstup u nuly, pokud ho nic jiného neřídí."},
    {start:"while True", title:"Čti stav čidla", steps:[
      "Do části Program · main vlož ze Smyček „opakuj stále“.",
      "Dovnitř přetáhni z Čtení komponent „… = přečti …“.",
      "Vlevo napiš stav a vpravo vyber pohyb.",
    ], why:"Prázdné závorky u value() říkají, že stav pouze zjišťuješ."},
    {start:"rele.value", title:"Předej stav relé", steps:[
      "Ve smyčce pokračuj z Ovládání komponent blokem „nastav … na …“.",
      "Vyber rele a do bílého pole přetáhni stav z Moje názvy.",
      "Na konec vlož z Času „čekej 100 ms“.",
    ], why:"Čidlo při pohybu vrací jedničku. Předáš ji relé, které sepne, při nule se zase rozepne.", tryIt:"V simulaci klikni na pohybové čidlo. Při detekci se relé sepne, dalším kliknutím se uvolní."},
  ],
  22: [
    {start:"from pie_kit", title:"Připrav ultrazvukový dálkoměr", steps:[
      "Z nabídky Importy knihoven připoj pod stejnojmenný nadpis dva bloky „z … importuj …“ pod sebe.",
      "V prvním vyber nejdřív pie_kit a potom GroveRange.",
      "Ve druhém nastav time a sleep_ms pro čekání v milisekundách.",
    ], why:"Čidlo vyšle zvuk a čeká na ozvěnu. Pauza mezi měřeními zabrání příliš rychlému opakování."},
    {start:"sonar =", title:"Vyber signálový pin", steps:[
      "Z Připojení komponent vlož „Grove ultrazvuk GP“, napiš sonar a ponech 2.",
    ], why:"Ovladač na GP2 nejprve vyšle pokyn a pak čte délku odpovědi."},
    {start:"while True", title:"Získej vzdálenost", steps:[
      "Do části Program · main vlož ze Smyček „opakuj stále“.",
      "Dovnitř přetáhni z Grove Ultrasonic Ranger blok „vzdálenost v cm z“.",
      "Vlevo napiš vzdalenost a vpravo vyber sonar.",
    ], why:"Čím dál je překážka, tím déle trvá cesta zvuku tam a zpět. Ovladač tento čas přepočítá na centimetry."},
    {start:"if vzdalenost", title:"Ošetři chybějící odezvu", steps:[
      "Hned za měření vlož z Podmínek „pokud“.",
      "Do jeho pole vlož ze stejné nabídky porovnání ==.",
      "Vlevo přetáhni vzdalenost z Moje názvy a vpravo napiš 0.",
      "Dovnitř vlož z nabídky Výpis a text „vypiš“ s tlačítkem + a napiš \"Bez odezvy\" včetně uvozovek.",
    ], why:"Nula v tomto modelu znamená, že měření selhalo."},
    {start:"else:", title:"Vypiš platný údaj", steps:[
      "Na bloku „pokud“ klikni na + u slova „větev“ a zvol Jinak.",
      "Do nové větve vlož z nabídky Výpis a text „vypiš“ s tlačítkem +. Kliknutím na + přidej druhé pole.",
      "Do prvního vlož vzdalenost z Moje názvy, do druhého napiš \"cm\".",
      "Ponech mezeru jako oddělovač.",
    ], why:"Do této větve se dostane jen platné měření. Jednotka cm pomůže odlišit vzdálenost od doby čekání."},
    {start:"sleep_ms(", title:"Čekej po obou větvích", steps:[
      "Z Času připoj „čekej 200 ms“ pod celou podmínku, ale ještě dovnitř smyčky.",
    ], why:"Počkáš tak i při chybějící odezvě.", tryIt:"Spusť simulaci. V Součástkách nastav Vzdálenost na 0 a pak na 20. V terminálu postupně uvidíš „Bez odezvy“ a „20 cm“."},
  ],
  23: [
    {start:"from machine", title:"Přidej dvě zařízení", steps:[
      "Z nabídky Importy knihoven připoj pod stejnojmenný nadpis tři bloky „z … importuj …“ pod sebe.",
      "V prvním ponech machine a Pin, přes + přidej položku a změň ji na I2C.",
      "Ve druhém vyber pie_kit a ve třetím time a sleep_ms.",
      "U pie_kit zvol GroveDHT a přes + přidej GroveLCD.",
    ], why:"Čidlo změří dvě veličiny a displej zobrazí každou na vlastním řádku."},
    {start:"sbernice =", title:"Přiřaď komunikační vodiče", steps:[
      "Z Připojení komponent vlož blok I²C.",
      "Pojmenuj ho sbernice a ponech číslo 0, SDA 4 a SCL 5.",
    ], why:"Data jdou po GP4 a takt po GP5. Frekvenci 100 000 Hz doplní blok automaticky."},
    {start:"panel =", title:"Připoj displej a čidlo", steps:[
      "Pod sběrnici vlož z Připojení komponent „Grove LCD RGB V4 na“.",
      "Vlevo napiš panel a vpravo vyber sbernice.",
      "Přidej „Grove teplota GP“, napiš klima a nastav GP 2 a DHT 11.",
    ], why:"Čidlo má svůj vlastní vodič a číslo 11 určuje model."},
    {start:"panel.backlight", title:"Namíchej podsvícení", steps:[
      "Do Program · main vlož z nabídky Grove LCD RGB blok „podsvícení“.",
      "Vyber panel, zadej R 80, G 220 a B 180.",
    ], why:"Nejvíce přidáváš zelené. Tento blok ponech před smyčkou, protože barvu stačí nastavit jednou."},
    {start:"while True", title:"Změř obě veličiny najednou", steps:[
      "Pod podsvícení přidej ze Smyček „opakuj stále“.",
      "Dovnitř vlož z Času „čekej 2000 ms“, aby mělo čidlo čas na měření.",
      "Pod čekání uvnitř smyčky připoj z Grove DHT „změř teplotu a vlhkost“ a vyber klima.",
    ], why:"Tento příkaz spustí jedno měření pro oba údaje."},
    {start:"teplota =", title:"Ulož obě hodnoty", steps:[
      "Ve smyčce pokračuj dvěma bloky z Grove DHT.",
      "V „°C z“ nastav vlevo teplota a vyber klima.",
      "V „vlhkost v % z“ nastav vlevo vlhkost a znovu vyber klima.",
    ], why:"Obě hodnoty teď najdeš v Moje názvy."},
    {start:"prvni_radek =", title:"Sestav popisky", steps:[
      "Do smyčky vlož z nabídky Proměnné a seznamy přiřazení „… = …“.",
      "Vlevo napiš prvni_radek.",
      "Vpravo vlož z Matematiky blok +.",
      "Vlevo napiš \"Teplota \" včetně mezery a uvozovek. Vpravo vlož z nabídky Výpis a text „str · na text“ s hodnotou teplota z Moje názvy.",
      "Pod první přiřazení připoj druhé se stejnými vnořenými bloky. Použij jméno druhy_radek, text \"Vlhkost \" a hodnotu vlhkost.",
    ], why:"Znak + spojí oba texty."},
    {start:"panel.line(1", title:"Rozděl údaje na řádky", steps:[
      "Na konec smyčky vlož dvakrát „řádek … text …“ z Grove LCD RGB.",
      "V obou blocích vyber panel.",
      "V prvním bloku nastav řádek 1, ve druhém 2. Do polí text přetáhni z Moje názvy postupně prvni_radek a druhy_radek.",
    ], why:"Displej má dva řádky po 16 znacích. Když má každý údaj svůj řádek, nová hodnota přepíše jen tu starou.", tryIt:"V simulaci počkej dvě sekundy. Změň jen vlhkost a po dalším měření zkontroluj druhý řádek."},
  ],
  24: [
    {start:"from machine", title:"Připrav spínač a čekání", steps:[
      "Z nabídky Importy knihoven připoj pod stejnojmenný nadpis dva bloky „z … importuj …“ pod sebe.",
      "V prvním ponech machine a Pin pro práci s vývody.",
      "Ve druhém vyber time a potom sleep_ms pro čekání v milisekundách.",
    ], why:"Čerpadlo má běžet jen jednou po omezenou dobu. V simulaci budeš sledovat stav spínače."},
    {start:"motor =", title:"Začni vypnutým čerpadlem", steps:[
      "Z Připojení komponent přetáhni „výstup GP“, vlevo napiš motor a vpravo vyber 2.",
      "Do Program · main vlož z Ovládání komponent „vypni“ a vyber motor, aby byl výstup na začátku v nule.",
    ], why:"Vývod řídí spínací modul, napájení čerpadla zajišťuje samostatný zdroj."},
    {start:"try:", title:"Spusť jeden impulz", steps:[
      "Za „vypni“ připoj z Další Python blok „zkus (try)“.",
      "Dovnitř vlož z Ovládání komponent „zapni motor“ a pod něj z Času „čekej 1500 ms“.",
      "Před spuštěním ještě přidej vypnutí v dalším kroku.",
    ], why:"Během čekání zůstává řídicí výstup zapnutý jednu a půl sekundy."},
    {start:"finally:", title:"Vypni po skončení", steps:[
      "Na bloku „zkus (try)“ klikni na + u slova „větev“ a vyber „vždy nakonec (finally)“.",
      "Do nové větve přetáhni z Ovládání komponent „vypni“ a vyber motor.",
    ], why:"Python ji provede při běžném odchodu z try i při výjimce. Při tvrdém resetu se na to spoléhat nelze.", tryIt:"Spusť simulaci. Čerpadlo se na 1,5 sekundy zapne a pak se zastaví. Pro druhý pokus spusť program znovu."},
  ],
  25: [
    {start:"from machine", title:"Přidej řízení pomocí PWM", steps:[
      "Z nabídky Importy knihoven připoj pod stejnojmenný nadpis dva bloky „z … importuj …“ pod sebe.",
      "V prvním ponech machine a Pin pro práci s vývody.",
      "Ve druhém vyber time a potom sleep_ms pro čekání v milisekundách.",
      "V prvním bloku přidej tlačítkem + další položku a změň ji na PWM.",
    ], why:"PWM rychle střídá zapnutí a vypnutí. Podíl času v zapnutém stavu se nazývá střída."},
    {start:"motor =", title:"Nastav tempo pulzů", steps:[
      "Do Připojení komponent vlož „PWM na GP“, vlevo napiš motor a nastav 2.",
      "Do Program · main přidej z Ovládání komponent „frekvence … Hz“, vyber motor a napiš 1000.",
    ], why:"Za sekundu proběhne tisíc period, každá tedy trvá jednu milisekundu."},
    {start:"try:", title:"Projdi čtyři stupně", steps:[
      "Pod frekvenci připoj z Další Python blok „zkus (try)“. Dovnitř vlož ze Smyček „pro … v …“ pro průchod seznamem.",
      "Vlevo od „v“ napiš vykon.",
      "Za „v“ vlož z nabídky Proměnné a seznamy samotné hranaté závorky bez jména.",
      "Uvnitř seznamu třikrát klikni na +, abys měl čtyři pole.",
      "Vyplň postupně 16384, 32768, 65535 a 0.",
    ], why:"Smyčka přečte hodnoty ve zvoleném pořadí. Poslední nula vypne výstup."},
    {start:"motor.duty_u16(vykon)", title:"Podrž každé nastavení", steps:[
      "Do „pro“ přetáhni z Ovládání komponent blok „střída … (0–65535)“, vyber motor a vlož vykon z Moje názvy.",
      "Z Času připoj pod něj „čekej 1200 ms“.",
      "Před spuštěním ještě přidej poslední větev.",
    ], why:"Při rozsahu 0 až 65535 dostaneš přibližně 25 %, 50 %, 100 % a 0 %."},
    {start:"finally:", title:"Ukonči řízení nulou", steps:[
      "Na bloku „zkus (try)“ klikni na + u slova „větev“ a vyber „vždy nakonec (finally)“.",
      "Do nové větve mimo smyčku vlož z Ovládání komponent „střída … (0–65535)“. Vyber motor a zadej 0.",
    ], why:"Při odchodu z try se tak pulzy vypnou i při výjimce. Skutečné otáčky závisejí také na zatížení motoru.", tryIt:"V simulaci sleduj značku na rotoru. Po dvou zvýšeních rychlosti se zastaví."},
  ],
  26: [
    {start:"from machine", title:"Připrav řízení polohy", steps:[
      "Z nabídky Importy knihoven připoj pod stejnojmenný nadpis dva bloky „z … importuj …“ pod sebe.",
      "V prvním ponech machine a Pin pro práci s vývody.",
      "Ve druhém vyber time a potom sleep_ms pro čekání v milisekundách.",
      "V prvním bloku přidej tlačítkem + další položku a změň ji na PWM.",
    ], why:"Servo určuje polohu ramene podle délky opakovaného pulzu."},
    {start:"rameno =", title:"Nastav periodu", steps:[
      "Do Připojení komponent vlož „PWM na GP“, napiš rameno a vyber 2.",
      "Do Program · main připoj z Ovládání komponent „frekvence … Hz“, vyber rameno a nastav 50.",
    ], why:"Jeden cyklus tedy trvá 1000 ÷ 50 = 20 ms. Tuto dobu potřebujeme pro přepočet úhlu."},
    {start:"while True", title:"Naplánuj pohyb", steps:[
      "Za nastavení frekvence připoj ze Smyček „opakuj stále“.",
      "Dovnitř vlož „pro … v …“ pro průchod seznamem.",
      "Napiš uhel a za „v“ přetáhni z nabídky Proměnné a seznamy samotné hranaté závorky bez jména.",
      "Na seznamu třikrát klikni na + a vyplň 0, 90, 180 a 90.",
    ], why:"Smyčka uloží postupně každý z úhlů do uhel."},
    {start:"rameno.duty_u16", title:"Převeď úhel na pulz", steps:[
      "Do „pro“ vlož z Ovládání komponent „úhel serva“, vyber rameno a přetáhni uhel z Moje názvy.",
      "Celý výpočet v Pythonu vytvoří tento jediný blok.",
    ], why:"Pro 0° použije 1 ms z 20 ms, tedy přibližně 3277 z 65535. S každým stupněm přidá asi 18,2 a výsledek zaokrouhlí."},
    {start:"sleep_ms(", title:"Pozoruj čtyři polohy", steps:[
      "Pod úhel, stále uvnitř „pro“, vlož z Času „čekej 1000 ms“.",
    ], why:"Meze skutečného serva ověř v jeho návodu.", tryIt:"Spusť simulaci. Po sekundě se rameno přesouvá od kraje přes střed ke druhému kraji a zpět přes střed. Změň druhou hodnotu v seznamu na 45. Kde se rameno zastaví?", answer:"Cestou tam se zastaví na 45°, tedy blíž k prvnímu kraji. Cestou zpět zůstane zastávka na 90°."},
  ],
  27: [
    {start:"from machine", title:"Připrav dva řídicí signály", steps:[
      "Z nabídky Importy knihoven připoj pod stejnojmenný nadpis dva bloky „z … importuj …“ pod sebe.",
      "V prvním ponech machine a Pin pro práci s vývody.",
      "Ve druhém vyber time a potom sleep_ms pro čekání v milisekundách.",
    ], why:"H-můstek umí obrátit směr proudu v motoru podle dvojice vstupů."},
    {start:"vpred =", title:"Začni v klidu", steps:[
      "Z Připojení komponent vlož dvakrát „výstup GP“.",
      "První pojmenuj vpred a vyber 2, druhý zpet a vyber 3.",
      "Do Program · main přetáhni z Ovládání komponent dvakrát „vypni“.",
      "V prvním vyber vpred, ve druhém zpet.",
    ], why:"Při obou nulách se motor může volně dotočit."},
    {start:"try:", title:"Rozjeď a přeruš pohon", steps:[
      "Pod obě vypnutí vlož z Další Python blok „zkus (try)“.",
      "Dovnitř poskládej z Ovládání komponent a Času „zapni vpred“, „čekej 1500 ms“, „vypni vpred“ a „čekej 1000 ms“.",
    ], why:"Poslední pauza dá motoru čas zpomalit. Čekání samo o sobě žádný výstup nevypíná."},
    {start:"zpet.on", title:"Změň směr", steps:[
      "Pod poslední pauzu uvnitř try přidej „zapni“, tentokrát vyber zpet.",
      "Přidej „čekej 1500 ms“.",
      "Před spuštěním dokonči vypínání.",
    ], why:"Protože vpred je vypnutý a zpet zapnutý, můstek obrátí směr proudu."},
    {start:"finally:", title:"Ukonči oba signály", steps:[
      "Na bloku „zkus (try)“ klikni na + u slova „větev“ a vyber „vždy nakonec (finally)“.",
      "Vlož do ní „vypni vpred“ a hned pod něj „vypni zpet“.",
    ], why:"Oba signály se zruší i při výjimce v try.", tryIt:"V simulaci sleduj značku na rotoru. Po 1,5 sekundy běží jedním směrem, po sekundové přestávce stejně dlouho opačně. Nakonec se zastaví."},
  ],
  28: [
    {start:"from pie_kit", title:"Přidej krokování motoru", steps:[
      "Z nabídky Importy knihoven připoj pod stejnojmenný nadpis dva bloky „z … importuj …“ pod sebe.",
      "V prvním vyber nejdřív pie_kit a potom Stepper.",
      "Ve druhém nastav time a sleep_ms pro čekání v milisekundách.",
    ], why:"Ovladač přepíná cívky ve správném pořadí přes modul ULN2003."},
    {start:"krok =", title:"Seřaď čtyři vstupy modulu", steps:[
      "Do Připojení komponent vlož „28BYJ-48 GPIO“, napiš krok a ponech seznam 2, 3, 4, 5 podle pořadí vstupů IN1 až IN4.",
    ], why:"Na pořadí záleží, protože ovladač aktivuje jednotlivé cívky postupně."},
    {start:"while True", title:"Otoč o čtvrt otáčky", steps:[
      "Do části Program · main vlož ze Smyček „opakuj stále“.",
      "Dovnitř přetáhni z Ovládání komponent „půlkroky“, vyber krok a vyplň 1024 a 3.",
      "Z Času přidej „čekej 500 ms“ pro pauzu po celém pohybu.",
    ], why:"Model používá 4096 půlkroků na otáčku, čtvrtina je tedy 1024. Druhé číslo 3 udává čekání v ms na půlkrok."},
    {start:"krok.move_steps(-", title:"Vrať se zpět", steps:[
      "Ve stejné smyčce přidej pod pauzu další „půlkroky“ pro krok.",
      "Napiš -1024 a 3.",
      "Přidej ještě „čekej 500 ms“.",
    ], why:"Záporné znaménko obrátí směr.", tryIt:"V simulaci pozoruj čtvrt otáčky a návrat na začátek. Zkus v obou příkazech místo 1024 použít 2048 a zachovej znaménka. Jak daleko se hřídel otočí?", answer:"O půl otáčky. Dvojnásobný počet kroků znamená dvojnásobný úhel."},
  ],
  29: [
    {start:"from machine", title:"Připrav blikání", steps:[
      "Z nabídky Importy knihoven připoj pod stejnojmenný nadpis dva bloky „z … importuj …“ pod sebe.",
      "V prvním ponech machine a Pin pro práci s vývody.",
      "Ve druhém vyber time a potom sleep_ms pro čekání v milisekundách.",
    ], why:"LED budeme spínat přes tranzistor. Každá změna napětí na jeho bázi ovlivní proud LED."},
    {start:"baze =", title:"Pojmenuj ovládací výstup", steps:[
      "Z Připojení komponent přetáhni „výstup GP“.",
      "Vlevo napiš baze a vyber 2.",
      "Zkontroluj, že v Zapojení mají oba rezistory hodnotu 1 kΩ.",
    ], why:"Jeden omezuje proud do báze B, druhý proud LED. Když do báze teče dostatečný proud, tranzistor otevře cestu proudu přes LED z kolektoru C do emitoru E."},
    {start:"while True", title:"Střídej oba stavy", steps:[
      "Do části Program · main vlož ze Smyček „opakuj stále“.",
      "Dovnitř přetáhni z Ovládání komponent „přepni“ a vyber baze.",
      "Pod něj vlož z Času „čekej 500 ms“.",
    ], why:"Blok změní 0 na 1 nebo 1 na 0.", tryIt:"V simulaci má LED půl sekundy svítit a půl sekundy být zhasnutá. Změň čekání na 250 ms. Kolikrát za sekundu se LED rozsvítí?", answer:"Dvakrát. Jedno rozsvícení a zhasnutí teď trvá půl sekundy."},
  ],
  30: [
    {start:"from machine", title:"Rozliš polohu a stisk", steps:[
      "Z nabídky Importy knihoven připoj pod stejnojmenný nadpis dva bloky „z … importuj …“ pod sebe.",
      "V prvním ponech machine a Pin pro práci s vývody.",
      "Ve druhém vyber time a potom sleep_ms pro čekání v milisekundách.",
      "V prvním bloku přes + přidej ADC pro měření napětí.",
    ], why:"Páčka má dvě plynulé osy a jedno tlačítko."},
    {start:"osa_x =", title:"Připoj obě osy", steps:[
      "V Připojení komponent použij dvakrát „analogový vstup GP“.",
      "Pro vodorovnou polohu X napiš osa_x a zvol 26.",
      "Pro svislou polohu Y napiš osa_y a zvol 27.",
    ], why:"Každá osa páčky mění napětí na jiném vývodu. Proto potřebuješ dva samostatné analogové vstupy."},
    {start:"stisk =", title:"Nastav tlačítko", steps:[
      "Pod oba vstupy ve stejné části připoj „vstup GP“, napiš stisk a vyber 2 a PULL_UP.",
    ], why:"Vnitřní odpor drží uvolněné tlačítko v jedničce. Stisk spojí vstup se zemí a přečteš nulu."},
    {start:"while True", title:"Ulož tři hodnoty", steps:[
      "Do části Program · main vlož ze Smyček „opakuj stále“.",
      "Z Čtení komponent vlož dovnitř dvakrát „… = měření …“.",
      "Vlevo napiš poloha_x a poloha_y, vpravo postupně vyber osa_x a osa_y.",
      "Pod ně připoj ze stejné nabídky „… = přečti …“, napiš stav_tlacitka a vyber stisk.",
    ], why:"Obě čísla jsou od 0 do 65535."},
    {start:"print(", title:"Čti výpis zleva doprava", steps:[
      "Pod čtení tlačítka ve smyčce přidej z nabídky Výpis a text „vypiš“ s tlačítkem +.",
      "Dvakrát stiskni + a z Moje názvy vlož postupně poloha_x, poloha_y a stav_tlacitka.",
      "Oddělovač ponech.",
      "Na konci smyčky přidej z Času čekání 250 ms.",
    ], why:"První dvě čísla udávají polohu páčky. Třetí hodnota je při stisku nulová, protože tlačítko spojí vstup se zemí.", tryIt:"V simulaci posuň jen osu X a potom zapni stisk. Zkontroluj, že se nejprve změnilo první číslo a potom třetí z 1 na 0."},
  ],
  31: [
    {start:"from pie_kit", title:"Přidej ovladač pásku", steps:[
      "Z nabídky Importy knihoven připoj pod stejnojmenný nadpis dva bloky „z … importuj …“ pod sebe.",
      "V prvním vyber nejdřív pie_kit a potom Strip8.",
      "Ve druhém nastav time a sleep_ms pro čekání v milisekundách.",
    ], why:"Ovladač umí zvolit jednotlivou LED a nastavit její barvu."},
    {start:"pasek =", title:"Urči datový vodič", steps:[
      "V Připojení komponent vlož „WS2812B GP“, napiš pasek a ponech 2.",
      "Model už obsahuje převodník úrovní a rezistor pro datový vstup.",
    ], why:"Po jediném vodiči putují údaje pro všech osm LED. Číslo pinu tedy zůstává stejné i při změně svítící LED."},
    {start:"while True", title:"Projdi osm pozic", steps:[
      "Do části Program · main vlož ze Smyček „opakuj stále“.",
      "Dovnitř vlož „pro … v rozsahu“, napiš i a nastav 8.",
    ], why:"Pozice se číslují od nuly, takže i nabývá hodnot 0 až 7. Po poslední LED se běh vrátí na první."},
    {start:"pasek.paint(i, 20", title:"Rozsviť jednu LED", steps:[
      "Do „pro“ přetáhni z Ovládání komponent blok „LED … R … G … B …“.",
      "Vyber pasek.",
      "Za LED vlož i z Moje názvy.",
      "Červenou R nastav na 20, zelenou G na 0 a modrou B na 60.",
      "Pod blok přidej z Času „čekej 200 ms“.",
    ], why:"Každá složka může mít hodnotu 0 až 255."},
    {start:"pasek.paint(i, 0", title:"Zhasni před posunem", steps:[
      "Za čekání do stejné smyčky vlož další blok pro barvu LED.",
      "Vyber pasek a za LED přetáhni i z Moje názvy. Do polí R, G a B napiš vždy 0.",
    ], why:"Teprve pak smyčka změní i.", tryIt:"V simulaci se po pásku posouvá jediný barevný bod. Co se stane, když poslední příkaz vynecháš?", answer:"Předchozí LED zůstanou rozsvícené a po osmi krocích svítí celý pásek."},
  ],
  32: [
    {start:"from pie_kit", title:"Přidej čtení klávesnice", steps:[
      "Z nabídky Importy knihoven připoj pod stejnojmenný nadpis dva bloky „z … importuj …“ pod sebe.",
      "V prvním vyber nejdřív pie_kit a potom Keypad4.",
      "Ve druhém nastav time a sleep_ms pro čekání v milisekundách.",
    ], why:"Ovladač rozpozná stisknutou klávesu v mřížce 4 × 4."},
    {start:"matice =", title:"Seřaď řádky a sloupce", steps:[
      "Do Připojení komponent přetáhni „klávesnice GPIO“, napiš matice a ponech seznam čísel od 2 do 9.",
      "První čtyři určují řádky GP2 až GP5, další čtyři sloupce GP6 až GP9.",
    ], why:"Stisk spojí jeden řádek s jedním sloupcem. Osm vývodů tak stačí na šestnáct kláves."},
    {start:"while True", title:"Zjisti stisknutý znak", steps:[
      "Do části Program · main vlož ze Smyček „opakuj stále“.",
      "Dovnitř vlož z Ovládání komponent „… = klávesa z …“.",
      "Vlevo napiš znak a vpravo vyber matice.",
    ], why:"Ovladač postupně kontroluje řádky. Pokud žádnou klávesu nenajde, vrátí prázdný text."},
    {start:"if znak", title:"Vypiš jen neprázdný text", steps:[
      "Pod čtení připoj z Podmínek „pokud“.",
      "Do podmínky vlož znak z Moje názvy.",
      "Dovnitř větve přetáhni z nabídky Výpis a text „vypiš“ s tlačítkem + a vlož do něj znovu znak.",
    ], why:"Prázdný text znamená Ne, každý neprázdný text znamená Ano. Proto se vypíše i klávesa „0“."},
    {start:"sleep_ms(", title:"Počkej před další kontrolou", steps:[
      "Z Času připoj „čekej 150 ms“ pod celou podmínku, ale ještě do smyčky.",
    ], why:"Pauza platí i tehdy, když nikdo klávesu nestiskne. Při delším držení se stejný znak může objevit vícekrát.", tryIt:"V simulaci klikni na klávesu 0. V terminálu se opakují nuly, protože každá kontrola klávesu znovu najde. Dalším kliknutím ji uvolni. Výpis se zastaví, program dál čeká na stisk."},
  ],
  33: [
    {start:"from machine", title:"Připrav displej a kreslení", steps:[
      "Z nabídky Importy knihoven připoj pod stejnojmenný nadpis tři bloky „z … importuj …“ pod sebe.",
      "V prvním ponech machine a Pin, přes + přidej položku a změň ji na I2C.",
      "Ve druhém vyber pie_kit a ve třetím time a sleep_ms.",
      "U pie_kit zvol Oled128 pro kreslení.",
    ], why:"Čekání zpomalí kresbu, abys ji viděl vznikat."},
    {start:"sbernice =", title:"Najdi displej", steps:[
      "Do Připojení komponent vlož blok I²C.",
      "Napiš sbernice, zvol číslo 0, SDA 4 pro data a SCL 5 pro takt.",
      "Frekvenci 100 000 Hz doplní blok automaticky.",
      "Pod něj vlož ze stejné nabídky „OLED na“, napiš obraz a vyber sbernice.",
    ], why:"Ovladač očekává adresu 0x3C."},
    {start:"obraz.erase", title:"Začni s čistou plochou", steps:[
      "Do Program · main vlož z OLED SSD1306 nejdřív „smaž OLED“ a pak „text … x … y …“.",
      "V obou vyber obraz.",
      "Do pole pro text napiš \"Ahoj Pico!\" včetně uvozovek, do x a y zadej 12.",
    ], why:"Levý horní roh má polohu (0, 0). Text začne 12 bodů doprava a 12 dolů."},
    {start:"for i", title:"Nakresli čáru po bodech", steps:[
      "Pod text ve stejné části Program · main vlož ze Smyček „pro … v rozsahu“, napiš i a zadej 40.",
      "Dovnitř přidej z OLED SSD1306 „bod x … y …“ pro obraz.",
      "Do x vlož i z Moje názvy, do y napiš 32.",
      "Pod bod uvnitř smyčky dej z Času „čekej 50 ms“.",
    ], why:"Proměnná i roste od 0 do 39, proto se každý další bod nakreslí o sloupec vpravo. Pauza ti dovolí kreslení sledovat.", tryIt:"V simulaci pod nápisem za dvě sekundy vyroste vodorovná čára od sloupce 0 do 39."},
  ],
}
