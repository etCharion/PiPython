import type {Chapter} from './lesson'

export const notes: Record<number, Chapter[]> = {
  0: [
    {start:"from machine", title:"Připrav si nástroje", steps:[
      "Z nabídky Importy knihoven přetáhni do stejnojmenné části dva bloky.",
      "V prvním vyber machine a Pin pro vývody desky.",
      "Ve druhém nejprve změň knihovnu na time a potom vyber sleep_ms pro čekání.",
    ], why:"Import zpřístupní jméno. LED zatím nedostala žádný povel."},
    {start:"majak =", title:"Dej výstupu jméno", steps:[
      "V Připojení komponent zvol blok „výstup GP“, vlevo napiš majak a vpravo 0.",
      "Jde o vývod GP0 na fyzickém pinu 1.",
      "Znak = uloží výstup pod jménem majak, abys ho mohl používat v dalších blocích.",
    ], why:"Nula v Pin(0) označuje GPIO. Pin.OUT znamená, že Pico bude na vývodu nastavovat napětí."},
    {start:"while True", title:"Rozsviť a zhasni", steps:[
      "Do části Program · main vlož ze Smyček „opakuj stále“.",
      "Dovnitř vlož z Ovládání komponent „zapni“ a vyber majak.",
      "Pod něj připoj z Času „čekej 500 ms“, tedy půl sekundy.",
      "Potom přidej „vypni majak“ a znovu „čekej 500 ms“.",
      "Spusť simulaci a ověř, že se světlo každou půlsekundu změní.",
    ], why:"True platí stále, takže se odsazené příkazy opakují. Bez druhé pauzy by se LED skoro okamžitě rozsvítila.", tryIt:"Zkrať jen první pauzu na 100 ms. Jak dlouho bude teď LED svítit?", answer:"Svítí 100 ms a nesvítí 500 ms. Celý cyklus zabere asi 600 ms."},
  ],
  1: [
    {start:"from machine", title:"Připrav blikání a stisk", steps:[
      "V Importech knihoven zvol z machine nástroj Pin pro vývody a ve druhém bloku z time vyber sleep_ms.",
    ], why:"Čekání v milisekundách odměří délku záblesku."},
    {start:"led =", title:"Odliš tlačítko od světla", steps:[
      "Z Připojení komponent přidej „výstup GP“ se jménem led a číslem 0. Pod něj vlož „vstup GP“ se jménem start a číslem 1.",
      "U vstupu vyber PULL_UP.",
    ], why:"PULL_UP drží vstup přes vnitřní rezistor na jedničce. Stisk ho spojí se zemí a přečteš nulu."},
    {start:"def pismeno", title:"Sestav jedno písmeno", steps:[
      "Do části Funkce přetáhni z nabídky Funkce „definuj“.",
      "Zadej jméno pismeno a do pole parametrů napiš delka.",
    ], why:"Definice uloží postup pro pozdější použití. Parametr delka dostane číslo při zavolání funkce."},
    {start:"for i", title:"Vytvoř tři záblesky", steps:[
      "Dovnitř definice vlož ze Smyček „pro … v rozsahu“. Do prvního pole napiš i, do druhého 3.",
      "Do smyčky vlož z Ovládání komponent „zapni“ pro led a z Času „čekej … ms“.",
      "Klikni na čekací blok. Z Moje názvy přetáhni delka do jeho pole pro počet milisekund.",
      "Připoj „vypni“ pro led a čekání 150 ms.",
      "Za smyčku, stále uvnitř funkce, vlož další čekání 300 ms.",
    ], why:"Čítač i postupně nabude hodnot 0, 1, 2. Po posledním záblesku tak bude mezera 450 ms."},
    {start:"while True", title:"Odvysílej SOS", steps:[
      "Do main vlož ze Smyček „opakuj stále“. Dovnitř dej z Podmínek „pokud“ s porovnáním ==.",
      "Vlevo vlož z nabídky Čtení komponent hodnotu s koncovkou .value(), vyber start a vpravo napiš 0.",
      "Dovnitř podmínky připoj z Moje názvy třikrát příkaz pismeno se vstupy 150, 450 a 150.",
      "Pod třetí volání připoj z Času čekání 600 ms.",
      "Pod celý blok „pokud“, uvnitř smyčky, přidej čekání 20 ms.",
    ], why:"Délka 150 ms dá tři tečky pro S, 450 ms tři čárky pro O a 150 ms opět S.", tryIt:"Podrž tlačítko. Kdy program přečte jeho stav znovu?", answer:"Až po celém signálu SOS a pauze. Dokud funkce bliká, na tlačítko se program nedívá."},
  ],
  2: [
    {start:"from machine", title:"Připrav losování", steps:[
      "V Importech knihoven vlož tři bloky „z … importuj …“.",
      "V prvním vyber machine a Pin pro světla a tlačítko. Ve druhém vyber time a sleep_ms.",
      "Ve třetím zvol random a randint pro losování.",
    ], why:"Funkce randint umí vylosovat celé číslo včetně obou mezí."},
    {start:"led_1 =", title:"Přiřaď šest světel", steps:[
      "Z Připojení komponent přetáhni šestkrát „výstup GP“.",
      "Zadej postupně led_1, led_2, led_3, led_4, led_5 a led_6. Do pravých polí napiš čísla 0, 1, 2, 3, 4 a 5.",
      "Z Připojení komponent přidej „vstup GP“. Pojmenuj ho start, napiš 6 a nastav PULL_UP.",
    ], why:"Číslo v názvu led_1 až led_6 udává pořadí světla, číslo v Pin začíná nulou na GP0 a končí GP5. PULL_UP nastaví v klidu jedničku, stiskem spojíš vstup s GND."},
    {start:"while True", title:"Hoď kostkou", steps:[
      "Do main vlož „opakuj stále“ a dovnitř „pokud“.",
      "Z Podmínek do něj vlož ==.",
      "Vlevo vlož z nabídky Čtení komponent hodnotu s koncovkou .value(), vyber start a vpravo napiš 0.",
      "Do podmínky připoj z Matematiky „náhodně od“ s názvem hod a mezemi 1 a 6.",
    ], why:"Při stisku se na vstupu objeví nula. Teprve tehdy se vylosuje jeden společný výsledek pro všech šest světel."},
    {start:"if hod >= 1", title:"Rozhodni o první LED", steps:[
      "Pod losování připoj z Podmínek další „pokud“. Na něm klikni na + u slova „větev“ a vyber Jinak.",
      "Do podmínky vlož porovnání == a přepni ho na >=. Vlevo přetáhni hod z Moje názvy, vpravo napiš 1.",
      "Do první větve vlož z Ovládání komponent „zapni“ pro led_1.",
      "Do Jinak vlož „vypni“ pro led_1.",
    ], why:"Každý hod je alespoň 1, proto první LED vždy svítí."},
    {start:"if hod >= 2", title:"Přidej druhou LED", steps:[
      "Pod celý blok rozhodující o led_1 připoj další „pokud“ s větví Jinak. Oba bloky patří dovnitř kontroly stisku.",
      "Znovu vyber >=, vlevo vlož hod a vpravo napiš 2.",
      "Do první větve vlož „zapni“ pro led_2 a do Jinak „vypni“ pro led_2.",
    ], why:"Při hodu 1 druhá LED zhasne, i když při předchozím hodu svítila."},
    {start:"if hod >= 3", title:"Rozhodni o dalších čtyřech LED", steps:[
      "Stejně připoj čtyři samostatné podmínky.",
      "Postupně nastav meze 3, 4, 5 a 6.",
      "V obou větvích vždy vyber LED se stejným číslem jako mez.",
    ], why:"Při hodu 4 se rozsvítí první čtyři LED.", tryIt:"Co udělá pátá a šestá?", answer:"Obě zhasnou. Čtyřka je menší než 5 i 6, proto obě podmínky vyberou větev Jinak."},
    {start:"print(hod)", title:"Porovnej světla s číslem", steps:[
      "Pod poslední podmínku připoj z nabídky Výpis a text „vypiš“ s hodnotou hod.",
    ], why:"Výpis patří ještě dovnitř kontroly stisku.", tryIt:"Kolik LED má svítit, když terminál vypíše 3?", answer:"První tři. Pokud svítí jiné, zkontroluj pořadí vývodů GP0 až GP5."},
    {start:"while start", title:"Počkej na uvolnění", steps:[
      "Ještě uvnitř „pokud“ pod výpis vlož ze Smyček „dokud platí“.",
      "Z Podmínek přetáhni ==. Vlevo vlož z nabídky Čtení komponent hodnotu s koncovkou .value() pro start a vpravo napiš 0.",
      "Dovnitř smyčky „dokud platí“ vlož z Času „čekej 20 ms“.",
      "Za tuto smyčku, stále uvnitř „pokud“, připoj čekání 30 ms na ustálení kontaktů po uvolnění.",
      "Posledních 20 ms patří do vnější smyčky mimo podmínku.",
    ], why:"Dokud držíš tlačítko, jen čeká po 20 ms.", tryIt:"Zkus dlouhý stisk. I když ho držíš, proběhne jediný hod."},
  ],
  3: [
    {start:"from machine", title:"Připrav dva vstupy a zvuk", steps:[
      "V Importech knihoven vyber z machine nástroj Pin a přes + přidej ADC i PWM.",
      "Z time vezmi sleep_ms pro čekání.",
    ], why:"Pin vybere vývod, ADC převede napětí na číslo a PWM vytváří pravidelné impulzy."},
    {start:"zvuk =", title:"Rozděl úlohy obou čidel", steps:[
      "V Připojení komponent vyber „PWM na GP“, napiš zvuk a číslo 15.",
      "Pod něj dvakrát vlož „analogový vstup GP“.",
      "První pojmenuj svetlo a zadej 27. Druhý pojmenuj uroven a zadej 26.",
    ], why:"Dva děliče s fotorezistory přiveď na GP27 pro výšku tónu a GP26 pro jeho sílu. Zastíněním měníš odpor, a tím i měřené napětí."},
    {start:"def prepocet", title:"Převeď měřítko", steps:[
      "Do Funkcí vlož z nabídky Funkce „definuj“ a napiš prepocet. Do parametrů zadej x, dolni, horni. Dovnitř vlož tři přiřazení z nabídky Proměnné a seznamy.",
      "Vpravo do každého vlož početní blok z Matematiky a přepni znaménko. Klikni na blok uvnitř funkce, aby se v Moje názvy ukázaly parametry.",
      "Od horni odečti dolni a ulož šířku rozsahu do rozsah.",
      "Vstup x vyděl maximem 65535 a výsledek od 0 do 1 ulož do podil.",
      "Vynásob ho šířkou a výsledek ulož do posun.",
    ], why:"Dolní mez přičteš v dalším kroku."},
    {start:"return int", title:"Vrať celé číslo", steps:[
      "Na konec funkce vlož z nabídky Funkce „vrať“.",
      "Do něj přetáhni z nabídky Výpis a text „int · na celé číslo“ a dovnitř z Matematiky součet dolni + posun.",
    ], why:"Převod int odstraní desetinnou část a return předá celé číslo zpět. Uprostřed rozsahu 200 až 2000 vychází přibližně 1100."},
    {start:"while True", title:"Změř obě napětí", steps:[
      "Do main přetáhni ze Smyček „opakuj stále“ a dovnitř dvakrát „… = měření …“ z Čtení komponent.",
      "Do jas ulož měření ze svetlo a do sila z uroven.",
      "Pod ně vlož dvě přiřazení z nabídky Proměnné a seznamy. Vpravo do obou přetáhni z Moje názvy volání prepocet ve tvaru hodnoty.",
      "První výsledek nazvi vyska. Do polí volání vlož postupně jas z Moje názvy, 200 a 2000.",
      "Druhý výsledek nazvi hlasitost. Do volání vlož sila z Moje názvy, 0 a 32768.",
    ], why:"Každé čidlo měří něco jiného. První hodnota určí výšku tónu, druhá ovlivní jeho hlasitost."},
    {start:"zvuk.freq", title:"Rozezvuč bzučák", steps:[
      "Dál ve smyčce vlož z Ovládání komponent „frekvence“ pro zvuk. Do pole před Hz přetáhni vyska z Moje názvy.",
      "Připoj „střída“ se stupnicí 0–65535 pro zvuk. Vlož hlasitost z Moje názvy.",
      "Z nabídky Výpis a text připoj „vypiš“ s hodnotou vyska.",
      "Z Času připoj čekání 100 ms.",
    ], why:"Příkaz freq nastaví počet cyklů za sekundu. Střída duty_u16 zde mění dobu zapnutí od nuly do zhruba poloviny cyklu.", tryIt:"Měň vždy jen jeden vstup. Změnou prvního fotorezistoru na GP27 se má změnit číslo v terminálu. Druhý na GP26 mění střídu."},
  ],
  4: [
    {start:"from machine", title:"Připrav bzučák", steps:[
      "V Importech knihoven ponech machine a Pin. Přes + přidej další položku a změň ADC na PWM.",
      "V druhém bloku z time vyber sleep_ms.",
      "V Připojení komponent zvol „PWM na GP“, napiš zvuk a číslo 15.",
    ], why:"Výstup PWM umí pravidelně střídat dva stavy. Počet opakování za sekundu určuje výšku tónu."},
    {start:"E4 =", title:"Založ zásobu tónů", steps:[
      "Do Počátečních proměnných vlož z nabídky Proměnné a seznamy čtyři přiřazení.",
      "Přiřaď tónům frekvence v hertzech.",
      "Pro E4 zadej 330, pro G4 392, pro C4 262 a pro D4 294.",
      "Pod ně vlož z nabídky Proměnné a seznamy „… = prázdný seznam“ a pojmenuj ho melodie.",
    ], why:"Vyšší číslo znamená vyšší tón. Zůstanou prázdné hranaté závorky []."},
    {start:"def ton", title:"Nauč bzučák zahrát jeden tón", steps:[
      "Z nabídky Funkce přidej do části Funkce „definuj“. Napiš ton a do parametrů zadej frekvence, delka.",
      "Dovnitř vlož z Ovládání komponent „frekvence“ pro zvuk. Klikni na blok a z Moje názvy přetáhni frekvence před Hz.",
      "Připoj „střída“ se stupnicí 0–65535 pro zvuk a nastav 32768.",
      "Z Času vlož „čekej … ms“. Klikni na něj a z Moje názvy vlož delka.",
      "Přidej další „střída“ pro zvuk s hodnotou 0. Na konec funkce vlož čekání 25 ms.",
    ], why:"Krátkých 25 ms ticha oddělí i dva stejné tóny. Definice sama ještě nic nepřehraje."},
    {start:"melodie.append((E4, 300))", title:"Zapiš melodii po dvojicích", steps:[
      "Do main přidej z nabídky Proměnné a seznamy „do seznamu … přidej“ a vyber melodie.",
      "Do prázdného pole přetáhni z nabídky Proměnné a seznamy hodnotu n-tice s kulatými závorkami bez jména vlevo.",
      "Do prvního pole vlož E4 z Moje názvy, do druhého napiš 300.",
      "U prvních tří bloků ponech E4, třetímu nastav délku 600.",
      "Pod ně připoj dalších osm přidání s n-ticemi. Tón a délku pro každou převezmi z řádků 4 až 11 v tabulce.",
    ], why:"Vnitřní závorky drží pohromadě tón a počet milisekund, vnější patří volání append. Tato n-tice drží dvě hodnoty pevně pohromadě."},
    {start:"for frekvence", title:"Přečti seznam od začátku", steps:[
      "Pod všech jedenáct přidání připoj ze Smyček „pro … v …“. Přes + přidej druhou proměnnou.",
      "Zadej frekvence a delka. Za „v“ vlož melodie z Moje názvy.",
      "Do těla přetáhni z Moje názvy příkaz ton. Vyber tvar, který se připojuje pod jiné příkazy.",
      "Z Moje názvy přetáhni do prvního pole frekvence a do druhého delka.",
    ], why:"Smyčka každou dvojici rozdělí do těchto dvou jmen. Po posledním tónu program skončí.", tryIt:"Zkus změnit délku posledního E4 z 1200 na 150 ms. Změní se i jeho výška?", answer:"Ne. Tón bude kratší, ale jeho frekvence zůstane 330 Hz."},
  ],
  5: [
    {start:"from machine", title:"Připrav displej", steps:[
      "Z Importů knihoven vlož tři bloky.",
      "V prvním vyber machine a Pin, ve druhém tm1637 a TM1637.",
      "Ve třetím nastav time a sleep_ms.",
    ], why:"Na skutečném Picu potřebuješ soubor tm1637.py."},
    {start:"displej =", title:"Nastav vodiče a jas", steps:[
      "Z Připojení komponent vlož blok „displej CLK … DIO …“ a dej mu jméno displej.",
      "Do CLK napiš 16 a do DIO napiš 17.",
      "Do main vlož z nabídky Displej „Jas 0–7“, vyber displej a nastav 5.",
    ], why:"CLK na GP16 udává rytmus přenosu a DIO na GP17 nese data. V závorkách určují jména clk a dio, který vývod plní kterou úlohu."},
    {start:"for i", title:"Ukaž číslice", steps:[
      "Pod nastavení jasu přidej ze Smyček „pro … v rozsahu“. Do prvního pole napiš i a do druhého 10.",
      "Dovnitř vlož z nabídky Displej „Číslo“ pro displej. Z Moje názvy přetáhni i mezi závorky.",
      "Pod výpis číslice, stále ve smyčce, připoj z Času čekání 400 ms.",
    ], why:"Horní mez se vynechá. Bez čekání by číslice proběhly příliš rychle."},
    {start:"displej.scroll", title:"Nech projet pozdrav", steps:[
      "Za smyčku vlož z Displeje „posuň“ s textem \"AHOJ PICO\" a časem 250.",
    ], why:"Díky menšímu odsazení přijde na řadu jen jednou po číslici 9. Uvozovky označují text a delay určuje prodlevu mezi posuny v ms.", tryIt:"Zkus 500 místo 250. Pojede text rychleji, nebo pomaleji?", answer:"Pomaleji. Číslo je pauza mezi posuny v milisekundách."},
  ],
  7: [
    {start:"from machine", title:"Přidej dvojí měření času", steps:[
      "V Importech knihoven vyber z machine nástroj Pin.",
      "V dalším bloku vyber time a ticks_ms.",
      "Klikni na + na tomto bloku a v přidané nabídce změň výběr na ticks_diff.",
    ], why:"První funkce čte značku z běžícího počítadla milisekund, druhá zjišťuje rozdíl dvou značek."},
    {start:"led =", title:"Připoj světlo", steps:[
      "Do Připojení komponent přetáhni „výstup GP“.",
      "Dej mu jméno led a vyber 0.",
    ], why:"Tím můžeš řídit světlo na GP0."},
    {start:"zacatek =", title:"Zapamatuj si začátek", steps:[
      "V Čase najdi blok „… = čas v ms“ a vlož ho na začátek Program · main.",
      "Pojmenuj výsledek zacatek.",
    ], why:"První značku ulož před smyčkou, jinak by se při každém průchodu začínalo měřit znovu."},
    {start:"while True", title:"Zjisti uplynulý čas", steps:[
      "Pod první měření vlož ze Smyček „opakuj stále“.",
      "Dovnitř přetáhni z Času „… = uplynulo od“.",
      "Vlevo napiš doba, do jediného vstupu vpravo vlož zacatek z Moje názvy.",
    ], why:"Aktuální čas ticks_ms() doplní blok sám. Rozdíl v milisekundách spočítá správně i při přechodu počítadla přes jeho maximum."},
    {start:"if doba", title:"Přepni až po půl sekundě", steps:[
      "Ještě ve smyčce vlož z Podmínek „pokud“ a do něj porovnání.",
      "Uprostřed přepni == na >=, vlevo vlož doba a vpravo napiš 500.",
      "Dovnitř dej z Ovládání komponent „přepni led“ a pod něj z Času znovu „zacatek = čas v ms“.",
    ], why:"Nová značka zahájí další interval. Smyčka mezitím může dělat i jinou práci.", tryIt:"V simulaci změň mez na 250. Kolikrát za sekundu se LED přepne a kolikrát se rozsvítí?", answer:"Přepne se čtyřikrát a rozsvítí dvakrát. Každé druhé přepnutí ji zhasne."},
  ],
  8: [
    {start:"from network", title:"Připrav síť bez hesla v programu", steps:[
      "V Importech knihoven vyber z network nástroj WLAN pro vestavěnou Wi-Fi.",
      "Druhým blokem načti z wifi_config SSID a pomocí + přidej PASSWORD.",
      "Do projektu skutečné heslo nepiš.",
      "Ve třetím bloku vyber z time nástroj sleep_ms a přes + přidej ticks_ms i ticks_diff.",
    ], why:"Na desce patří údaje do samostatného wifi_config.py, postup je v [[n:wifi|návodu k heslu]]. Simulace má cvičnou síť."},
    {start:"wifi =", title:"Založ stanici", steps:[
      "Do Připojení komponent vlož blok „stanice Wi-Fi“ a pojmenuj ji wifi.",
    ], why:"Stanice se umí připojit k existující síti. Teď se ti zpřístupní její ovládání."},
    {start:"wifi.active", title:"Zahaj připojování", steps:[
      "Do Program · main vlož z Wi-Fi „nastav Wi-Fi“ a nastav wifi na True.",
      "Pod něj vlož „připoj“ a vyber wifi.",
      "Do polí pro síť a heslo přetáhni SSID a PASSWORD z Moje názvy bez uvozovek.",
      "Z Času připoj „… = čas v ms“ a výsledek pojmenuj zacatek.",
    ], why:"Navázání spojení chvíli trvá."},
    {start:"while wifi", title:"Kontroluj spojení", steps:[
      "Pod časovou značku vlož ze Smyček „dokud platí“.",
      "Z Podmínek do ní přetáhni porovnání ==.",
      "Vlevo vlož z Wi-Fi „je připojena“ pro wifi a vpravo z Podmínek False.",
      "Dovnitř smyčky připoj z Času „… = uplynulo od …“. Výsledek nazvi doba a vpravo vlož zacatek z Moje názvy.",
    ], why:"Dokud spojení chybí, smyčka stále znovu zjišťuje dobu od zahájení připojování."},
    {start:"if doba", title:"Omez čekání na deset sekund", steps:[
      "Uvnitř smyčky pod měření přidej z Podmínek „pokud“ s porovnáním doba >= 10000.",
      "Dovnitř podmínky vlož z Wi-Fi „odpoj Wi-Fi“ pro wifi.",
      "Pod něj přidej z nabídky Výpis a text „vypiš“ s textem \"Čas pro připojení vypršel\".",
      "Pod výpis, stále uvnitř podmínky, připoj ze Smyček „ukonči smyčku (break)“.",
      "Z Času přidej „čekej 100 ms“ do smyčky až pod celou podmínku.",
    ], why:"Příkaz break ukončí smyčku, takže program přeskočí čekání a pokračuje rovnou za smyčkou."},
    {start:"if wifi.isconnected", title:"Ověř výsledek", steps:[
      "Za smyčku do main přidej druhé „pokud“ a do něj z Wi-Fi hodnotu „je připojena“.",
      "Jen při úspěchu uvnitř větve vlož z nabídky Proměnné a seznamy přiřazení.",
      "Vlevo napiš adresa a vpravo přetáhni z Wi-Fi „IP adresa“.",
      "Pod přiřazení vlož „vypiš“ s hodnotou adresa.",
    ], why:"Blok sám vybere první položku pomocí [0].", tryIt:"V simulaci čekej adresu 192.0.2.2. Cvičná síť se připojí okamžitě. Pro zkoušku chybové větve nahraď v bloku připojení SSID prázdným textem \"\" a zkrať limit na 500 ms."},
  ],
  9: [
    {start:"from machine", title:"Připrav dvě čidla", steps:[
      "V Importech knihoven ponech machine a Pin. Klikni na + a nově přidanou položku změň na I2C.",
      "Ve druhém bloku z pie_i2c vyber SHT31. Přes + přidej BH1750.",
      "Ve třetím bloku z time vyber sleep_ms.",
    ], why:"Každé čidlo používá vlastní ovladač, obě spolu ale sdílejí dva vodiče."},
    {start:"sbernice =", title:"Založ společnou sběrnici", steps:[
      "Do Připojení komponent přetáhni „I²C … SDA GP … SCL GP“.",
      "Vlevo zadej sbernice, číslo sběrnice 0, data SDA na GP4 a hodiny SCL na GP5.",
      "Frekvenci hodin 100 000 Hz doplňuje blok sám.",
    ], why:"Obě čidla používají stejné dva vodiče. Podle adresy poznají, se kterým z nich Pico právě mluví."},
    {start:"klima =", title:"Rozliš přístroje adresou", steps:[
      "Pod sběrnici přidej dvakrát blok „… na I²C … adresa …“ z Připojení komponent.",
      "V obou vyber sbernice.",
      "V prvním nastav jméno klima, model SHT31 a adresu 0x44.",
      "Ve druhém nastav svetlo, BH1750 a 0x23.",
    ], why:"Podle adresy čidlo pozná, komu Pico posílá dotaz."},
    {start:"adresy =", title:"Ověř obě adresy", steps:[
      "Do Počátečních proměnných vlož z Čtení komponent „Najdi adresy“ a vyber sbernice.",
      "Výsledek pojmenuj adresy.",
      "Do Program · main dej z nabídky Výpis a text „vypiš“ s hodnotou adresy z Moje názvy.",
    ], why:"Předpona 0x ve vzoru značí šestnáctkový zápis.", tryIt:"V terminálu čekej desítková čísla 35 pro světlo a 68 pro klima."},
    {start:"while True", title:"Přečti tři veličiny", steps:[
      "Pod výpis adres vlož ze Smyček „opakuj stále“.",
      "Dovnitř dej z Čtení komponent tři příkazy se jménem vlevo.",
      "Z klima přečti Teplotu do teplota a Vlhkost do vlhkost.",
      "Ze svetlo přečti Osvětlenost do luxy.",
    ], why:"Ve smyčce pokaždé načteš čerstvé hodnoty. Měření před smyčkou by se už neaktualizovalo."},
    {start:"print(teplota", title:"Zapiš jeden řádek počasí", steps:[
      "Ve smyčce pod měření vlož z nabídky Výpis a text „vypiš“. Přes + vytvoř celkem šest polí pro hodnoty.",
      "Z Moje názvy přetáhni do prvního pole teplota, do třetího vlhkost a do pátého luxy.",
      "Do druhého napiš \"°C\", do čtvrtého \"%\" a do šestého \"lx\". Oddělovač ponech.",
      "Z Času přidej čekání 500 ms.",
    ], why:"Na jednom řádku vidíš údaje ze stejného průchodu smyčkou. Pauza půl sekundy ti dá čas výpis přečíst.", tryIt:"V simulaci změň jen osvětlení a ověř, že se mění poslední číslo."},
  ],
  10: [
    {start:"from machine", title:"Připrav měření světla", steps:[
      "V Importech knihoven vyber z machine Pin a přes + přidej I2C pro přenos dat.",
      "Z pie_i2c vyber ovladač světelného čidla BH1750 a z time sleep_ms pro prodlevu.",
    ], why:"Ovladač přeloží odpověď čidla na osvětlenost v luxech. Nemusíš sám rozebírat jednotlivé bajty."},
    {start:"sbernice =", title:"Připoj čidlo", steps:[
      "V Připojení komponent vytvoř blok I²C se jménem sbernice, číslem 0, SDA na GP4 a SCL na GP5.",
      "Pod něj vlož „… na I²C … adresa …“.",
      "Vyber BH1750, sbernice a adresu 0x23.",
      "Do pole vlevo napiš svetlo.",
    ], why:"Frekvenci 100 000 Hz nastaví sám."},
    {start:"lampa =", title:"Dej výstupu jméno", steps:[
      "V Připojení komponent pod čidlo přidej „výstup GP“.",
      "Použij jméno lampa a číslo 0.",
    ], why:"Osvětlenost měří vstup svetlo, LED řídí výstup lampa."},
    {start:"while True", title:"Změř a vypiš světlo", steps:[
      "Do main vlož ze Smyček „opakuj stále“.",
      "Dovnitř přidej z Čtení komponent „… = Osvětlenost (lx) z …“.",
      "Vlevo napiš luxy a vpravo vyber svetlo.",
      "Z nabídky Výpis a text připoj „vypiš“, vlož luxy z Moje názvy a přes + přidej text \"lx\".",
    ], why:"Uložením měření zajistíš, že lampa reaguje na stejné číslo, které vidíš v terminálu."},
    {start:"lampa.value", title:"Zapni ve tmě", steps:[
      "Ve smyčce pod výpis přidej z Ovládání komponent „nastav lampa na“.",
      "Do vstupu vlož z Podmínek porovnání, uprostřed přepni == na <.",
      "Vlevo použij luxy, vpravo 200.",
      "Přidej z Času čekání 200 ms.",
    ], why:"Pod 200 lx vyjde True a lampa se rozsvítí.", tryIt:"V simulaci nastav postupně 195, 200 a 205 lx. Lampa má svítit jen při první hodnotě."},
  ],
  11: [
    {start:"from machine", title:"Připrav spolupracující úlohy", steps:[
      "V Importech knihoven vyber z machine Pin, přes + přidej I2C. V dalším bloku vyber pie_i2c a BH1750.",
      "Do třetího bloku vyber pie_events a every.",
      "Tlačítkem + postupně přidej on_press, on_release, schedule a run_events. Pokaždé ověř výběr v novém poli.",
      "Ve čtvrtém bloku z asyncio vyber celou položku sleep_ms as async_sleep_ms.",
    ], why:"Slovo as dává funkci jiné jméno. Při tomto čekání mohou pracovat i ostatní úlohy."},
    {start:"sbernice =", title:"Připoj měření světla", steps:[
      "V Připojení komponent zvol I²C se jménem sbernice, číslem 0, SDA na GP4 a SCL na GP5.",
      "Připoj pod něj „… na I²C … adresa …“.",
      "Pojmenuj čidlo svetlo, vyber BH1750, sbernice a adresu 0x23.",
    ], why:"Hodiny 100 kHz blok nastaví sám."},
    {start:"start =", title:"Odliš tlačítko a lampu", steps:[
      "Pod čidlo vlož „vstup GP“ se jménem start, číslem 1 a volbou PULL_UP.",
      "Pod něj vlož „výstup GP“, napiš lampa a zvol 0.",
    ], why:"V klidu tak čteš jedničku a při stisku nulu."},
    {start:"async def mereni", title:"Vytvoř úlohu měření", steps:[
      "Z nabídky Události a úlohy vlož do části Funkce blok „úloha“ se jménem mereni.",
      "Dovnitř vlož „… = počkej na lx z …“ pro svetlo a výsledek nazvi luxy.",
      "Pod něj připoj z nabídky Výpis a text „vypiš“ s hodnotou luxy z Moje názvy a přes + přidej text \"lx\".",
    ], why:"Slovo await dovolí během čekání zachytit stisk."},
    {start:"async def stisk", title:"Rozděl stisk a uvolnění", steps:[
      "Ve Funkcích přidej pod mereni dvě další samostatné úlohy.",
      "Do úlohy stisk vlož z Ovládání komponent „zapni lampa“ a výpis textu \"Stisk\".",
      "Do úlohy uvolneni vlož „vypni lampa“ a výpis \"Uvolnění\".",
      "Žádnou nevkládej dovnitř jiné.",
    ], why:"Každá úloha má vlastní tělo."},
    {start:"async def uvod", title:"Přidej úvodní zprávu", steps:[
      "Pod poslední úlohu připoj čtvrtou se jménem uvod.",
      "Vlož dovnitř z Událostí a úloh „v úloze počkej“ se 100 ms a pod něj výpis \"Měření běží\".",
    ], why:"Zatím jsi popsal, co má která úloha udělat. Teď určíš, kdy se má spustit."},
    {start:"schedule(uvod)", title:"Naplánuj začátek a opakování", steps:[
      "Do Program · main vlož z Událostí a úloh „naplánuj úlohu“ a vyber uvod.",
      "Pod něj přidej „po … ms opakuj“ s hodnotou 400 a úlohou mereni.",
      "Předávej jména úloh bez závorek, aby je plánovač mohl zavolat sám.",
    ], why:"Úloha uvod se spustí jen jednou, mereni se vrací po každých 400 ms. Plánovač je střídá, takže na sebe nečekají."},
    {start:"on_press", title:"Spusť sledování", steps:[
      "Ve stejné nabídce najdi „při stisku“ a „při uvolnění“.",
      "Do main pod plánování vlož oba bloky, vyber start a postupně úlohy stisk a uvolneni.",
      "V obou ponech stisk = 0 pro PULL_UP.",
      "Úplně nakonec přidej „spusť události a úlohy“.",
    ], why:"Plánovač začne obsluhovat přihlášené úlohy až po tomto příkazu. Proto musíš nejprve nastavit, co se stane při stisku a uvolnění.", tryIt:"V simulaci podrž tlačítko několik sekund. Výpis Stisk přijde jednou, zatímco měření pokračuje. Uvolni tlačítko a ověř, že lampa zhasne."},
  ],
  12: [
    {start:"from machine", title:"Připrav barometr", steps:[
      "V Importech knihoven vyber z machine nástroj Pin a přes + přidej I2C pro přenos mezi vývody a čidlem.",
      "Z pie_i2c vyber ovladač BME280 a z time funkci sleep_ms.",
    ], why:"Ovladač BME280 zpřístupní měření tlaku, teploty a vlhkosti z jednoho čidla."},
    {start:"sbernice =", title:"Připoj barometr a světlo", steps:[
      "V Připojení komponent zvol I²C se jménem sbernice, číslem 0, SDA na GP4 a SCL na GP5.",
      "Pod něj vlož „… na I²C … adresa …“.",
      "Napiš barometr, vyber BME280, sbernice a 0x76.",
      "Potom přidej „výstup GP“, napiš led a vyber 0.",
    ], why:"Frekvenci 100 kHz nastaví blok sám."},
    {start:"while True", title:"Změř tři veličiny", steps:[
      "Do main vlož ze Smyček „opakuj stále“.",
      "Dovnitř přetáhni z Čtení komponent tři příkazy se jménem vlevo. Vpravo vždy vyber barometr.",
      "Pro „Tlak (hPa)“ napiš vlevo tlak.",
      "Pro „Teplota BME280 (°C)“ napiš teplota.",
      "Pro „Vlhkost BME280 (%)“ napiš vlhkost.",
    ], why:"Jediný modul měří tři různé veličiny. Když každou pojmenuješ zvlášť, můžeš všechny tři hodnoty vypsat najednou."},
    {start:"print(tlak", title:"Vypiš čísla s jednotkami", steps:[
      "Pod měření ve smyčce vlož z nabídky Výpis a text „vypiš“. Přes + vytvoř celkem šest polí pro hodnoty.",
      "Z Moje názvy vlož do prvního pole tlak, do třetího teplota a do pátého vlhkost.",
      "Do druhého napiš \"hPa\", do čtvrtého \"°C\" a do šestého \"%\". Oddělovač ponech.",
    ], why:"Bez uvozovek by Python považoval hPa za název proměnné."},
    {start:"led.value", title:"Rozpoznej nízký tlak", steps:[
      "Do smyčky pod výpis vlož z Ovládání komponent „nastav led na“.",
      "Z Podmínek do něj vlož porovnání, uprostřed přepni == na <.",
      "Vlevo přetáhni tlak z Moje názvy, vpravo napiš 1000.",
      "Z Času připoj čekání 300 ms.",
    ], why:"LED svítí až při poslední hodnotě. K rozpoznání samotného poklesu bys musel uložit i předchozí tlak a porovnat obě měření.", tryIt:"Vyzkoušej postupně 1013, 1000 a 990 hPa. Kdy se LED rozsvítí?", answer:"Jen při 990 hPa. Hodnota 1000 není menší než 1000."},
  ],
  13: [
    {start:"from machine", title:"Připrav snímač zrychlení", steps:[
      "V Importech knihoven ponech machine a Pin. Po kliknutí na + změň přidanou položku na I2C.",
      "Z pie_i2c vyber ovladač LIS3DH a z time funkci sleep_ms.",
    ], why:"Ovladač LIS3DH přečte zrychlení ve třech osách. Z jejich hodnot můžeš v klidu odhadnout náklon."},
    {start:"sbernice =", title:"Připoj snímač a LED", steps:[
      "Do Připojení komponent vlož I²C se jménem sbernice, číslem 0, SDA na GP4 a SCL na GP5.",
      "Pod něj vlož „… na I²C … adresa …“.",
      "Napiš naklon, vyber LIS3DH, sbernice a adresu 0x18.",
      "Pod čidlo vlož „výstup GP“ se jménem led a číslem 0.",
    ], why:"Hodiny 100 kHz nastaví blok sám."},
    {start:"while True", title:"Přečti osy", steps:[
      "Do main vlož ze Smyček „opakuj stále“.",
      "Dovnitř dej tři příkazy z Čtení komponent pro Zrychlení X, Y a Z z čidla naklon.",
      "Vlevo napiš postupně x, y a z.",
      "Z nabídky Výpis a text připoj „vypiš“ a přes + vytvoř celkem čtyři pole pro x, y, z a text \"g\".",
    ], why:"Jednotka g odpovídá přibližně tíhovému zrychlení na Zemi. V klidu správnou stranou nahoru očekávej přibližně 0, 0 a 1."},
    {start:"rovne_x =", title:"Povol malou odchylku", steps:[
      "Ve smyčce pod výpis vlož z nabídky Proměnné a seznamy přiřazení rovne_x.",
      "Vpravo dej z Podmínek porovnání < a do jeho levého pole z Matematiky „abs · absolutní hodnota“ s x z Moje názvy.",
      "Vpravo napiš 0.1 s tečkou.",
      "Stejně vytvoř rovne_y s hodnotou y.",
    ], why:"Funkce abs odstraní znaménko. Náklon doleva i doprava tak posuzuješ stejně."},
    {start:"vodorovne =", title:"Zkontroluj obě osy současně", steps:[
      "Pod rovne_y připoj z nabídky Proměnné a seznamy další přiřazení a vlevo napiš vodorovne.",
      "Vpravo vlož z Podmínek blok „a zároveň (and)“.",
      "Z nabídky Moje názvy vlož vlevo rovne_x a vpravo rovne_y.",
    ], why:"Výsledek platí jen tehdy, když současně platí obě podmínky."},
    {start:"nahoru =", title:"Rozliš rub a líc", steps:[
      "Ve smyčce přidej další přiřazení s názvem nahoru. Do pravého pole vlož z Podmínek porovnání a zvol >.",
      "Vlevo vlož z Moje názvy hodnotu z a vpravo napiš 0.9.",
      "Z Ovládání komponent připoj „nastav led na“ a do něj z Podmínek „a zároveň (and)“.",
      "Z Moje názvy přetáhni vlevo vodorovne a vpravo nahoru.",
      "Na konec smyčky vlož z Času čekání 300 ms.",
    ], why:"LED se rozsvítí, jen když deska leží rovně a zároveň lícem nahoru. Stačí, aby jedna podmínka neplatila, a zhasne.", tryIt:"Vyzkoušej v simulaci x = 0, y = 0 a z = 1. Nastav z na −1. Proč by bez posledního testu LED svítila i obráceně?", answer:"Při otočení vzhůru nohama jsou x a y také kolem nuly. Teprve znaménko z prozradí, která strana je nahoře."},
  ],
  14: [
    {start:"from machine", title:"Připrav dálkoměr", steps:[
      "V Importech knihoven ponech machine a Pin. Po kliknutí na + změň přidanou položku na I2C.",
      "Z pie_i2c vyber ovladač VL53L0X a z time funkci sleep_ms.",
    ], why:"Na skutečné desce potřebuješ pie_i2c.py i pie_vl53.py."},
    {start:"sbernice =", title:"Připoj čidlo a LED", steps:[
      "Do Připojení komponent vlož I²C se jménem sbernice, číslem 0, SDA na GP4 a SCL na GP5.",
      "Pod něj vlož „… na I²C … adresa …“.",
      "Napiš dalkomer, vyber VL53L0X, sbernice a adresu 0x29.",
      "Pod čidlo přidej „výstup GP“, napiš led a vyber 0.",
    ], why:"Frekvence 100 kHz je připravená."},
    {start:"while True", title:"Ošetři chybějící údaj", steps:[
      "Do main vlož ze Smyček „opakuj stále“.",
      "Dovnitř dej z Čtení komponent „Vzdálenost (mm)“ z dalkomer a výsledek nazvi vzdalenost.",
      "Pod měření připoj z Podmínek „pokud“ s porovnáním vzdalenost == 0.",
      "Do této větve vlož z nabídky Výpis a text „vypiš“ s textem \"Mimo dosah\" a z Ovládání komponent „vypni led“.",
    ], why:"Nula tu označuje neplatné měření."},
    {start:"else:", title:"Rozhodni o překážce", steps:[
      "Na bloku „pokud“ klikni na + u slova „větev“ a zvol Jinak.",
      "Do nové větve dej výpis vzdalenost a přes + přidej \"mm\".",
      "Pod něj vlož z Ovládání komponent „nastav led na“.",
      "Do vstupu vlož porovnání vzdalenost < 200.",
    ], why:"Světlo se tak rozsvítí pod 200 mm, tedy 20 cm. Kdybys porovnával i neplatnou nulu, vzniklo by falešné varování."},
    {start:"sleep_ms(300)", title:"Ověř obě větve", steps:[
      "Z Času přidej čekání 300 ms pod celou podmínku, ale ještě dovnitř smyčky.",
    ], why:"Pauza tak platí pro obě větve.", tryIt:"Vyzkoušej v simulaci 450, 200, 100 a 0 mm. LED se má rozsvítit jen při 100 mm. Při nule čekej v terminálu zprávu Mimo dosah."},
  ],
  15: [
    {start:"from machine", title:"Připrav převod napětí na světlo", steps:[
      "V Importech knihoven ponech machine a Pin.",
      "Klikni dvakrát na + a ověř, že se přidaly ADC pro měření napětí a PWM pro řízení jasu.",
      "Ve druhém bloku z time vyber sleep_ms.",
    ], why:"Když zvolíš nejprve ADC, editor může Pin doplnit sám. Pořadí těchto tří jmen nevadí."},
    {start:"potenciometr =", title:"Pojmenuj vstup a výstup", steps:[
      "V Připojení komponent zvol „analogový vstup GP“, pojmenuj ho potenciometr a napiš 26.",
      "Pod vstup vlož „PWM na GP“ se jménem led a číslem 4.",
    ], why:"Otáčením měníš napětí na prostředním vývodu. PWM mění střídu, tedy podíl času, po který LED svítí."},
    {start:"while True", title:"Přečti polohu", steps:[
      "Do main vlož ze Smyček „opakuj stále“.",
      "Dovnitř dej z Čtení komponent příkaz „… = měření …“.",
      "Zvol potenciometr a vlevo napiš poten_hodnota.",
      "Z nabídky Výpis a text připoj „vypiš“ a vlož poten_hodnota z Moje názvy.",
    ], why:"Metoda read_u16 převede napětí na číslo od 0 do 65535. Uprostřed dráhy očekávej v terminálu přibližně 32768."},
    {start:"led.duty_u16", title:"Předej hodnotu LED", steps:[
      "Ve smyčce pod výpis vlož z Ovládání komponent „střída“ bez znaku %.",
      "Vyber led a vlož poten_hodnota.",
      "Z Času přidej čekání 50 ms pro zpomalení výpisu.",
    ], why:"Metoda duty_u16 používá stejný rozsah jako měření, proto jí můžeš číslo předat přímo. Při 32768 je LED zapnutá asi polovinu času.", tryIt:"V simulaci táhni po potenciometru doprava a sleduj rostoucí jas. Zkus do střídy vložit z Matematiky odčítání 65535 − poten_hodnota. Co se obrátí?", answer:"Směr stmívání. Otáčením doprava teď LED zeslábne."},
  ],
  16: [
    {start:"from machine", title:"Připrav ovládání jasu", steps:[
      "V Importech knihoven ponech machine a Pin. Klikni na + a v novém poli změň ADC na PWM.",
      "Do druhého bloku vyber time a sleep_ms.",
    ], why:"Každá ze tří barev má vlastní výstup PWM. Nastavením jejich jasu můžeš namíchat nový odstín."},
    {start:"cervena =", title:"Rozděl světlo na tři kanály", steps:[
      "Do Připojení komponent přetáhni třikrát „PWM na GP“.",
      "První výstup pojmenuj cervena a vyber 0, druhý zelena s číslem 1 a třetí modra s číslem 2.",
    ], why:"V jednom pouzdře RGB LED jsou tři světla. Každý ovládá jednu barvu přes vlastní rezistor."},
    {start:"while True", title:"Namíchej teplý odstín", steps:[
      "Do main vlož ze Smyček „opakuj stále“.",
      "Dovnitř dej z Ovládání komponent třikrát „střída“ bez znaku %.",
      "V prvním nastav cervena na 65535, ve druhém zelena na 32768 a ve třetím modra na 0.",
      "Z Času přidej „čekej 1000 ms“, aby směs vydržela sekundu.",
    ], why:"Červená s hodnotou 65535 svítí stále, zelená s 32768 přibližně polovinu času a modrá s nulou vůbec. Jejich světlo se sčítá."},
    {start:"cervena.duty_u16(0)", title:"Vyměň červenou za modrou", steps:[
      "Pod čekání stále uvnitř smyčky vlož další tři bloky „střída“.",
      "Nastav cervena na 0, zelena na 32768 a modra na 65535.",
      "Znovu počkej 1000 ms.",
    ], why:"Červená složka zhasne, zelená svítí přibližně polovinu času a modrá pořád. Jejich kombinace proto vypadá jinak.", tryIt:"V simulaci se mají po sekundě střídat teplý a studený odstín. Nastav zelenou v obou směsích na nulu. Které dvě barvy se teď budou střídat?", answer:"Červená a modrá. Zelená už k žádné z nich nepřidává odstín."},
  ],
  34: [
    {start:"print", title:"Pozdrav Pico", steps:[
      "Z nabídky Výpis a text přetáhni blok „vypiš“ pod nadpis Program · main. Pusť ho, až zapadne.",
      "Klikni do bílého pole za slovem „vypiš“. Napiš \"Ahoj, Pico!\" včetně uvozovek a potvrď klávesou Enter.",
    ], why:"Uvozovky označují text.", tryIt:"Spusť simulaci a najdi zprávu v terminálu."},
    {start:"print", title:"Přidej druhou zprávu", steps:[
      "Připoj pod první blok další „vypiš“ s textem \"Jak se máš?\".",
    ], why:"Každý print začne nový řádek.", tryIt:"Prohoď oba bloky. Která zpráva se vypíše jako první?", answer:"Jako první uvidíš Jak se máš? Program provádí bloky shora dolů."},
  ],
  35: [
    {start:"body =", title:"Ulož první skóre", steps:[
      "Z nabídky Proměnné a seznamy přetáhni „… = …“ do Počátečních proměnných.",
      "Vlevo napiš body, vpravo číslo 3 bez uvozovek.",
    ], why:"Jméno body teď označuje číslo."},
    {start:"body +=", title:"Přičti dva body", steps:[
      "Do Program · main přidej z nabídky Proměnné a seznamy „zvyš … o …“.",
      "Do prvního pole napiš body, do druhého 2.",
    ], why:"Znak += přičte dvojku k dosavadní hodnotě a výsledek uloží pod stejným jménem."},
    {start:"print", title:"Přečti výsledek", steps:[
      "Z nabídky Výpis a text připoj „vypiš“.",
      "Z Moje názvy vlož body.",
    ], why:"Bez uvozovek vypíšeš hodnotu 5.", tryIt:"Co se vypíše, když místo ní napíšeš \"body\"?", answer:"Vypíše se slovo body. V uvozovkách je text, jméno proměnné se píše bez nich."},
  ],
  36: [
    {start:"for i", title:"Vypiš deset čísel", steps:[
      "Do Program · main přetáhni ze Smyček „pro … v rozsahu“.",
      "Do prvního pole napiš i, do druhého 10.",
      "Dovnitř smyčky vlož z nabídky Výpis a text „vypiš“. Z Moje názvy přetáhni i do jeho pole.",
    ], why:"Čítač začíná nulou a skončí před desítkou."},
    {start:"print(\"Hotovo\")", title:"Označ konec", steps:[
      "Pod celou smyčku připoj „vypiš“ s textem \"Hotovo\".",
      "Zarovnej ho s blokem smyčky.",
    ], why:"Zpráva se objeví jen jednou.", tryIt:"Co se vypíše, když poslední výpis přesuneš dovnitř smyčky?", answer:"Slovo Hotovo se objeví desetkrát, pokaždé pod číslem."},
  ],
  37: [
    {start:"body =", title:"Nastav skóre", steps:[
      "Do Počátečních proměnných vlož z nabídky Proměnné a seznamy přiřazení „… = …“.",
      "Napiš body a 5.",
    ], why:"Toto číslo určí, kterou zprávu program vypíše."},
    {start:"if body", title:"Rozhodni o výhře", steps:[
      "Do Program · main přetáhni z Podmínek „pokud“.",
      "Ze stejné nabídky přetáhni porovnání == do pole za slovem „pokud“.",
      "V prostřední nabídce změň == na >=. Vlevo přetáhni body z Moje názvy a vpravo napiš 5.",
      "Dovnitř bloku „pokud“ vlož z nabídky Výpis a text „vypiš“ s textem \"Výhra\".",
    ], why:"Rovnost stačí k výhře."},
    {start:"else:", title:"Přidej druhou možnost", steps:[
      "Na stejném bloku „pokud“ klikni na + u slova „větev“ a vyber Jinak.",
      "Do nového prostoru pod nápisem „jinak“ vlož z nabídky Výpis a text „vypiš“ s textem \"Zkus to znovu\".",
    ], why:"Tato větev běží při nesplněné podmínce.", tryIt:"Změň body na 4. Která zpráva se vypíše?", answer:"Vypíše se Zkus to znovu, protože 4 není větší ani rovno 5."},
  ],
  38: [
    {start:"from machine", title:"Připrav světlo a čas", steps:[
      "Z nabídky Importy knihoven vlož do stejnojmenné části dva bloky „z … importuj …“.",
      "V prvním bloku vyber machine a Pin. Ve druhém nejprve změň machine na time a potom zvol sleep_ms.",
    ], why:"Pin ovládá výstup a sleep_ms odměří čas v milisekundách."},
    {start:"led =", title:"Vyber světlo na desce", steps:[
      "V Připojení komponent zvol „vestavěná LED na desce“.",
      "Vlevo napiš led.",
    ], why:"Řetězec \"LED\" vybere přímo světlo na Pico W, žádný vodič nepotřebuješ."},
    {start:"while True", title:"Střídej světlo a tmu", steps:[
      "Do Program · main vlož ze Smyček „opakuj stále“.",
      "Dovnitř vlož z Ovládání komponent „zapni“ pro led a z Času „čekej 500 ms“.",
      "Připoj „vypni“ pro led a druhé stejné čekání.",
    ], why:"Pauzy umožní změnu vidět.", tryIt:"Spusť simulaci a v Zapojení sleduj světlo na desce. Jak dlouho trvá jedno rozsvícení a zhasnutí?", answer:"Dohromady jednu sekundu, protože program dvakrát čeká 500 ms."},
  ],
}
