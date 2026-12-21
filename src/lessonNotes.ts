import type {Chapter} from './lesson'

export const notes: Record<number, Chapter[]> = {
  0: [
    {start:"from machine", title:"Připrav si nástroje", steps:[
      "Z nabídky Importy knihoven přetáhni do stejnojmenné části dva bloky.",
      "V prvním vyber machine a Pin pro vývody desky.",
      "Ve druhém nejprve změň knihovnu na time a potom vyber sleep_ms pro čekání.",
    ], why:"Import zpřístupní jméno. LED zatím nedostala žádný povel."},
    {start:"majak =", title:"Dej výstupu jméno", steps:[
      "V Připojení komponent zvol blok „výstup GP“, vlevo napiš majak a vpravo vyber 0.",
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
      "V Připojení komponent přidej led jako výstup GP0 a start jako vstup GP1.",
      "U vstupu vyber PULL_UP.",
    ], why:"PULL_UP drží vstup přes vnitřní rezistor na jedničce. Stisk ho spojí se zemí a přečteš nulu."},
    {start:"def pismeno", title:"Sestav jedno písmeno", steps:[
      "Do části Funkce přetáhni z nabídky Funkce „definuj“.",
      "Zadej jméno pismeno a do pole parametrů napiš delka.",
    ], why:"Definice uloží postup pro pozdější použití. Parametr delka dostane číslo při zavolání funkce."},
    {start:"for i", title:"Vytvoř tři záblesky", steps:[
      "Dovnitř definice vlož ze Smyček „pro i v rozsahu 3“.",
      "Do smyčky vlož zapnutí led a čekání v ms. Klikni na čekání a vlož delka z Moje názvy.",
      "Připoj vypnutí led a pauzu 150 ms.",
      "Za smyčku, stále uvnitř funkce, vlož dalších 300 ms.",
    ], why:"Čítač i postupně nabude hodnot 0, 1, 2. Po posledním záblesku tak bude mezera 450 ms."},
    {start:"while True", title:"Odvysílej SOS", steps:[
      "Do main vlož „opakuj stále“ a dovnitř „pokud“. Z Podmínek vezmi porovnání ==.",
      "Vlevo do něj vlož z Čtení komponent hodnotu start.value() a vpravo napiš 0.",
      "Dovnitř podmínky připoj z Moje názvy třikrát příkaz pismeno se vstupy 150, 450 a 150.",
      "Přidej pauzu 600 ms mezi zprávami.",
      "Posledních 20 ms čekej i bez stisku.",
    ], why:"Délka 150 ms dá tři tečky pro S, 450 ms tři čárky pro O a 150 ms opět S.", tryIt:"Podrž tlačítko a sleduj, kdy program přečte jeho stav znovu."},
  ],
  2: [
    {start:"from machine", title:"Připrav losování", steps:[
      "Z machine vyber Pin pro světla a tlačítko, z time sleep_ms pro čekání v milisekundách a z random funkci randint.",
    ], why:"Funkce randint umí vylosovat celé číslo včetně obou mezí."},
    {start:"led_1 =", title:"Přiřaď šest světel", steps:[
      "Z Připojení komponent přetáhni šestkrát „výstup GP“.",
      "První lampa patří přes odpor na GP0 a poslední na GP5.",
      "Z Připojení komponent přidej vstup GP. Pojmenuj ho start, vyber 6 a nastav PULL_UP.",
    ], why:"Číslo v názvu led_1 až led_6 udává pořadí světla, číslo v Pin začíná nulou na GP0 a končí GP5. PULL_UP nastaví v klidu jedničku, stiskem spojíš vstup s GND."},
    {start:"while True", title:"Hoď kostkou", steps:[
      "Do main vlož „opakuj stále“ a dovnitř „pokud“.",
      "Z Podmínek do něj vlož ==.",
      "Vlevo vlož z Čtení komponent hodnotu start.value(), vpravo 0.",
      "Do podmínky připoj z Matematiky „náhodně od“ s názvem hod a mezemi 1 a 6.",
    ], why:"Při stisku se na vstupu objeví nula. Teprve tehdy se vylosuje jeden společný výsledek pro všech šest světel."},
    {start:"if hod >= 1", title:"Rozhodni o první LED", steps:[
      "Pod losování vlož z Podmínek „pokud“ a přidej větev Jinak.",
      "Porovnej hod z Moje názvy s číslem 1 pomocí >=.",
      "Do Ano vlož z Ovládání komponent „zapni“ pro led_1.",
      "Do Jinak vlož „vypni“ pro led_1.",
    ], why:"Každý hod je alespoň 1, proto první LED vždy svítí."},
    {start:"if hod >= 2", title:"Přidej druhou LED", steps:[
      "Pod celou první podmínku připoj druhou na stejné úrovni.",
      "Porovnej hod s číslem 2 a v obou větvích vyber led_2.",
    ], why:"Při hodu 1 druhá LED zhasne, i když při předchozím hodu svítila."},
    {start:"if hod >= 3", title:"Rozhodni o dalších čtyřech LED", steps:[
      "Stejně připoj čtyři samostatné podmínky.",
      "Postupně nastav meze 3, 4, 5 a 6.",
      "V obou větvích vždy vyber LED se stejným číslem jako mez.",
    ], why:"Při hodu 4 se rozsvítí první čtyři LED.", tryIt:"Co udělá pátá a šestá?", answer:"Obě zhasnou. Čtyřka je menší než 5 i 6, proto obě podmínky vyberou větev Jinak."},
    {start:"print(hod)", title:"Porovnej světla s číslem", steps:[
      "Pod poslední podmínku připoj z Další Python „vypiš“ s hodnotou hod.",
    ], why:"Výpis patří ještě dovnitř kontroly stisku.", tryIt:"Porovnej číslo v terminálu s počtem svítících LED."},
    {start:"while start", title:"Počkej na uvolnění", steps:[
      "Ještě uvnitř „pokud“ pod výpis vlož ze Smyček „dokud platí“.",
      "Zopakuj v ní stejné porovnání start.value() == 0.",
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
      "V Připojení komponent vyber PWM na GP15 pro zvuk a dvakrát „analogový vstup GP“.",
      "Použij názvy svetlo a uroven.",
    ], why:"Dva děliče s fotorezistory přiveď na GP27 pro výšku tónu a GP26 pro jeho sílu. Zastíněním měníš odpor, a tím i měřené napětí."},
    {start:"def prepocet", title:"Převeď měřítko", steps:[
      "Do Funkcí vlož z nabídky Funkce „definuj“ a napiš prepocet. Do parametrů zadej x, dolni, horni. Dovnitř vlož tři přiřazení z Kontejnerů.",
      "Vpravo do každého vlož početní blok z Matematiky a přepni znaménko. Klikni na blok uvnitř funkce, aby se v Moje názvy ukázaly parametry.",
      "Od horni odečti dolni a ulož šířku rozsahu do rozsah.",
      "Vstup x vyděl maximem 65535 a výsledek od 0 do 1 ulož do podil.",
      "Vynásob ho šířkou a výsledek ulož do posun.",
    ], why:"Dolní mez přičteš v dalším kroku."},
    {start:"return int", title:"Vrať celé číslo", steps:[
      "Na konec funkce vlož z nabídky Funkce „vrať“.",
      "Do něj přetáhni z Další Python „int · na celé číslo“ a dovnitř z Matematiky součet dolni + posun.",
    ], why:"Převod int odstraní desetinnou část a return předá celé číslo zpět. Uprostřed rozsahu 200 až 2000 vychází přibližně 1100."},
    {start:"while True", title:"Změř obě napětí", steps:[
      "Do main přetáhni „opakuj stále“ a dovnitř dvakrát „měření“ z Čtení komponent.",
      "Do jas ulož měření ze svetlo a do sila z uroven.",
      "Pod ně vlož dvě přiřazení z Kontejnerů.",
      "Vpravo přetáhni z Moje názvy volání prepocet ve tvaru hodnoty.",
      "Jas převeď na 200 až 2000 Hz, druhé měření na 0 až 32768 pro řízení délky impulzu.",
    ], why:"Každé čidlo měří něco jiného. První hodnota určí výšku tónu, druhá ovlivní jeho hlasitost."},
    {start:"zvuk.freq", title:"Rozezvuč bzučák", steps:[
      "Dál ve smyčce v Ovládání komponent vyber pro zvuk „frekvence“ s hodnotou vyska a „střída“ bez procent s hodnotou hlasitost.",
      "Vnímaná hlasitost záleží i na bzučáku.",
      "Vypiš frekvenci a po 100 ms měření opakuj.",
    ], why:"Příkaz freq nastaví počet cyklů za sekundu. Střída duty_u16 zde mění dobu zapnutí od nuly do zhruba poloviny cyklu.", tryIt:"Měň vždy jen jeden vstup. Změnou prvního fotorezistoru na GP27 se má změnit číslo v terminálu. Druhý na GP26 mění střídu."},
  ],
  4: [
    {start:"from machine", title:"Připrav bzučák", steps:[
      "Z machine vyber Pin, tlačítkem + přidej PWM.",
      "Z time přidej sleep_ms.",
      "V Připojení komponent vytvoř PWM s názvem zvuk na GP15.",
    ], why:"Výstup PWM umí pravidelně střídat dva stavy. Počet opakování za sekundu určuje výšku tónu."},
    {start:"E4 =", title:"Založ zásobu tónů", steps:[
      "Do Počátečních proměnných vlož z Kontejnerů čtyři přiřazení.",
      "Přiřaď tónům frekvence v hertzech.",
      "Pro E4 zadej 330, pro G4 392, pro C4 262 a pro D4 294.",
      "Pod ně vlož z Kontejnerů „… = prázdný seznam“ a pojmenuj ho melodie.",
    ], why:"Vyšší číslo znamená vyšší tón. Zůstanou prázdné hranaté závorky []."},
    {start:"def ton", title:"Nauč bzučák zahrát jeden tón", steps:[
      "Do Funkcí vlož z nabídky Funkce „definuj“. Funkci dej jméno ton, do parametrů napiš frekvence, delka. V těle střídej bloky z Ovládání komponent a Času.",
      "Klikni na blok uvnitř funkce, aby se v Moje názvy objevily její parametry.",
      "Použij bloky „střída“ bez znaku %.",
      "Nastav frekvenci na hodnotu parametru frekvence a střídu na 32768, tedy zhruba 50 %.",
      "Do čekání v ms vlož delka a poté nastav střídu na nulu.",
    ], why:"Krátkých 25 ms ticha oddělí i dva stejné tóny. Definice sama ještě nic nepřehraje."},
    {start:"melodie.append((E4, 300))", title:"Zapiš melodii po dvojicích", steps:[
      "Do main přidej z Kontejnerů „do seznamu … přidej“ a vyber melodie.",
      "Do prázdného pole přetáhni z Kontejnerů hodnotu n-tice s kulatými závorkami bez jména vlevo.",
      "Do prvního pole vlož E4 z Moje názvy, do druhého napiš 300.",
      "U prvních tří bloků ponech E4, třetímu nastav délku 600.",
      "Seznam se každým přidáním další n-tice prodlouží.",
    ], why:"Vnitřní závorky drží pohromadě tón a počet milisekund, vnější patří volání append. Tato n-tice drží dvě hodnoty pevně pohromadě."},
    {start:"for frekvence", title:"Přečti seznam od začátku", steps:[
      "Po všech jedenácti přidáních vyber ze Smyček „pro … v …“.",
      "Přes + přidej druhou proměnnou.",
      "Zadej frekvence a delka, za „v“ vlož melodie.",
      "Do těla vlož z Moje názvy příkaz ton a předej mu obě jména ve stejném pořadí.",
    ], why:"Smyčka každou dvojici rozdělí do těchto dvou jmen. Po posledním tónu program skončí.", tryIt:"Zkus změnit délku posledního E4 z 1200 na 150 ms. Změní se i jeho výška?", answer:"Ne. Tón bude kratší, ale jeho frekvence zůstane 330 Hz."},
  ],
  5: [
    {start:"from machine", title:"Připrav displej", steps:[
      "Importuj Pin pro vývody, ovladač TM1637 pro převod čísel na svítící segmenty a sleep_ms pro čekání.",
    ], why:"Na skutečném Picu potřebuješ soubor tm1637.py."},
    {start:"displej =", title:"Nastav vodiče a jas", steps:[
      "Z Připojení komponent vlož blok displeje a dej mu jméno displej.",
      "Do main vlož z nabídky Displej „Jas 0–7“ a nastav jas na 5 ze stupnice 0 až 7.",
    ], why:"CLK na GP16 udává rytmus přenosu a DIO na GP17 nese data. V závorkách určují jména clk a dio, který vývod plní kterou úlohu."},
    {start:"for i", title:"Ukaž číslice", steps:[
      "Pod nastavení jasu přidej ze Smyček „pro i v rozsahu 10“.",
      "Dovnitř vlož z Displeje „Číslo“ s hodnotou i z Moje názvy a z Času čekání 400 ms. Sleduj čísla od 0 do 9.",
    ], why:"Horní mez se vynechá. Bez čekání by číslice proběhly příliš rychle."},
    {start:"displej.scroll", title:"Nech projet pozdrav", steps:[
      "Za smyčku vlož z Displeje „posuň“ s textem \"AHOJ PICO\" a časem 250.",
    ], why:"Díky menšímu odsazení přijde na řadu jen jednou po číslici 9. Uvozovky označují text a delay určuje prodlevu mezi posuny v ms.", tryIt:"Zkus 500 místo 250 a porovnej rychlost."},
  ],
  7: [
    {start:"from machine", title:"Přidej dvojí měření času", steps:[
      "V Importech knihoven vyber z machine nástroj Pin.",
      "V dalším bloku vyber time a ticks_ms.",
      "Pomocí + přidej ticks_diff.",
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
    ], why:"Nová značka zahájí další interval. Smyčka mezitím může dělat i jinou práci.", tryIt:"V simulaci změň mez na 250 a zkus spočítat, kolikrát za sekundu se LED přepne a kolikrát se rozsvítí."},
  ],
  8: [
    {start:"from network", title:"Připrav síť bez hesla v programu", steps:[
      "V Importech knihoven vyber z network nástroj WLAN pro vestavěnou Wi-Fi.",
      "Druhým blokem načti z wifi_config SSID a pomocí + přidej PASSWORD.",
      "Do projektu skutečné heslo nepiš.",
      "Ve třetím bloku vyber z time nástroj sleep_ms a přes + přidej ticks_ms i ticks_diff.",
    ], why:"Na desce patří údaje do samostatného wifi_config.py. Simulace má cvičnou síť."},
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
      "Výsledek nazvi doba a vpravo vlož zacatek z Moje názvy.",
    ], why:"Dokud spojení chybí, měř uvnitř smyčky čas blokem „… = uplynulo od“ z Času."},
    {start:"if doba", title:"Omez čekání na deset sekund", steps:[
      "Uvnitř smyčky pod měření přidej z Podmínek „pokud“ s porovnáním doba >= 10000.",
      "Při dosažení limitu z Wi-Fi použij „odpoj“, z Další Python „vypiš“ se zprávou v uvozovkách a ze Smyček break.",
      "Z Času přidej „čekej 100 ms“ do smyčky až pod celou podmínku.",
    ], why:"Ten ukončí smyčku. Při ukončení přes break se toto čekání přeskočí."},
    {start:"if wifi.isconnected", title:"Ověř výsledek", steps:[
      "Za smyčku do main přidej druhé „pokud“ a do něj z Wi-Fi hodnotu „je připojena“.",
      "Jen při úspěchu uvnitř větve vlož z Kontejnerů přiřazení.",
      "Vlevo napiš adresa a vpravo přetáhni z Wi-Fi „IP adresa“.",
      "Pod přiřazení vlož „vypiš“ s hodnotou adresa.",
    ], why:"Blok sám vybere první položku pomocí [0].", tryIt:"V simulaci čekej adresu 192.0.2.2. Cvičná síť se připojí okamžitě. Pro zkoušku chybové větve nahraď v bloku připojení SSID prázdným textem \"\" a zkrať limit na 500 ms."},
  ],
  9: [
    {start:"from machine", title:"Připrav dvě čidla", steps:[
      "V Importech knihoven vyber z machine nástroj Pin a přes + přidej I2C.",
      "V dalším bloku z pie_i2c vyber SHT31 a přes + přidej BH1750.",
      "Nakonec z time vyber sleep_ms.",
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
      "Do Program · main dej z Další Python „vypiš“ s hodnotou adresy z Moje názvy.",
    ], why:"Předpona 0x ve vzoru značí šestnáctkový zápis.", tryIt:"V terminálu čekej desítková čísla 35 pro světlo a 68 pro klima."},
    {start:"while True", title:"Přečti tři veličiny", steps:[
      "Pod výpis adres vlož ze Smyček „opakuj stále“.",
      "Dovnitř dej z Čtení komponent tři příkazy se jménem vlevo.",
      "Z klima přečti Teplotu do teplota a Vlhkost do vlhkost.",
      "Ze svetlo přečti Osvětlenost do luxy.",
    ], why:"Ve smyčce pokaždé načteš čerstvé hodnoty. Měření před smyčkou by se už neaktualizovalo."},
    {start:"print(teplota", title:"Zapiš jeden řádek počasí", steps:[
      "Ve smyčce pod měření vlož „vypiš“.",
      "Přes + vytvoř celkem šest polí.",
      "Střídej teplota, vlhkost a luxy z Moje názvy s jednotkami v uvozovkách podle vzoru.",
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
      "Z Další Python připoj „vypiš“, vlož luxy z Moje názvy a přes + přidej text \"lx\".",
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
      "V Importech knihoven vyber z machine Pin a I2C a z pie_i2c ovladač BH1750.",
      "V bloku pie_events přidej pomocí + všech pět jmen podle vzoru.",
      "Z asyncio vyber celou položku sleep_ms as async_sleep_ms.",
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
      "Pod něj připoj z Další Python „vypiš“ s hodnotou luxy z Moje názvy a přes + přidej text \"lx\".",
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
    ], why:"Spustí se jednou. Před každým měřením program vyčká 400 ms."},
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
      "Dovnitř přetáhni z Čtení komponent tři příkazy se jménem vlevo.",
      "Vyber vždy barometr.",
    ], why:"Tlak v hPa ulož do tlak, Teplotu BME280 do teplota a Vlhkost BME280 do vlhkost. Jedno čidlo tedy dodává tři různé údaje."},
    {start:"print(tlak", title:"Vypiš čísla s jednotkami", steps:[
      "Pod měření ve smyčce vlož z Další Python „vypiš“.",
      "Přes + vytvoř celkem šest polí.",
      "Střídej jména veličin z Moje názvy a texty \"hPa\", \"°C\", \"%\".",
    ], why:"Bez uvozovek by Python považoval hPa za název proměnné."},
    {start:"led.value", title:"Rozpoznej nízký tlak", steps:[
      "Do smyčky pod výpis vlož z Ovládání komponent „nastav led na“.",
      "Z Podmínek do něj vlož porovnání, uprostřed přepni == na <.",
      "Vlevo přetáhni tlak z Moje názvy, vpravo napiš 1000.",
      "Z Času připoj čekání 300 ms.",
    ], why:"LED svítí až při poslední hodnotě. K rozpoznání samotného poklesu bys musel uložit i předchozí tlak a porovnat obě měření.", tryIt:"Vyzkoušej postupně 1013, 1000 a 990 hPa."},
  ],
  13: [
    {start:"from machine", title:"Připrav snímač zrychlení", steps:[
      "V Importech knihoven vyber z machine nástroj Pin a přes + přidej I2C pro přenos dat.",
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
      "Z Další Python připoj „vypiš“ a přes + vytvoř celkem čtyři pole pro x, y, z a text \"g\".",
    ], why:"Jednotka g odpovídá přibližně tíhovému zrychlení na Zemi. V klidu správnou stranou nahoru očekávej přibližně 0, 0 a 1."},
    {start:"rovne_x =", title:"Povol malou odchylku", steps:[
      "Ve smyčce pod výpis vlož z Kontejnerů přiřazení rovne_x.",
      "Vpravo dej z Podmínek porovnání < a do jeho levého pole z Matematiky „abs · absolutní hodnota“ s x z Moje názvy.",
      "Vpravo napiš 0.1 s tečkou.",
      "Stejně vytvoř rovne_y s hodnotou y.",
    ], why:"Funkce abs odstraní znaménko. Náklon doleva i doprava tak posuzuješ stejně."},
    {start:"vodorovne =", title:"Zkontroluj obě osy současně", steps:[
      "Do dalšího přiřazení napiš vodorovne.",
      "Vpravo vlož z Podmínek stejný blok porovnání, ale v prostřední nabídce přepni == na and.",
      "Z nabídky Moje názvy vlož vlevo rovne_x a vpravo rovne_y.",
    ], why:"Výsledek platí jen tehdy, když současně platí obě podmínky."},
    {start:"nahoru =", title:"Rozliš rub a líc", steps:[
      "Do přiřazení nahoru vlož porovnání z > 0.9.",
      "Potom z Ovládání komponent přidej „nastav led na“ a do něj další and s hodnotami vodorovne a nahoru.",
      "Na konec smyčky vlož z Času čekání 300 ms.",
    ], why:"LED má svítit.", tryIt:"Vyzkoušej v simulaci x = 0, y = 0 a z = 1. Nastav z na −1. Proč by bez posledního testu LED svítila i obráceně?"},
  ],
  14: [
    {start:"from machine", title:"Připrav dálkoměr", steps:[
      "V Importech knihoven vyber z machine nástroj Pin a přes + přidej I2C pro přenos dat.",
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
      "Do této větve vlož z Další Python „vypiš“ s textem \"Mimo dosah\" a z Ovládání komponent „vypni led“.",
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
      "V Importech knihoven vyber z machine nástroje Pin pro vývody, ADC pro měření napětí a PWM pro rychlé zapínání a vypínání světla.",
      "Další nástroje přidávej přes +.",
      "Ve druhém bloku z time vyber sleep_ms.",
    ], why:"Když zvolíš nejprve ADC, editor může Pin doplnit sám. Pořadí těchto tří jmen nevadí."},
    {start:"potenciometr =", title:"Pojmenuj vstup a výstup", steps:[
      "V Připojení komponent zvol „analogový vstup GP“, pojmenuj ho potenciometr a vyber 26.",
      "Pod vstup vlož „PWM na GP“ se jménem led a číslem 4.",
      "Tomuto podílu se říká střída.",
    ], why:"Otáčením měníš napětí na prostředním vývodu. PWM umožní měnit podíl času, po který LED svítí."},
    {start:"while True", title:"Přečti polohu", steps:[
      "Do main vlož ze Smyček „opakuj stále“.",
      "Dovnitř dej z Čtení komponent příkaz „… = měření …“.",
      "Zvol potenciometr a vlevo napiš poten_hodnota.",
      "Z Další Python připoj „vypiš“ a vlož poten_hodnota z Moje názvy.",
    ], why:"Metoda read_u16 převede napětí na číslo od 0 do 65535. Uprostřed dráhy očekávej v terminálu přibližně 32768."},
    {start:"led.duty_u16", title:"Předej hodnotu LED", steps:[
      "Ve smyčce pod výpis vlož z Ovládání komponent „střída“ bez znaku %.",
      "Vyber led a vlož poten_hodnota.",
      "Z Času přidej čekání 50 ms pro zpomalení výpisu.",
    ], why:"Metoda duty_u16 používá stejný rozsah jako měření, proto jí můžeš číslo předat přímo. Při 32768 je LED zapnutá asi polovinu času.", tryIt:"V simulaci táhni po potenciometru doprava a sleduj rostoucí jas. Zkus do střídy vložit z Matematiky odčítání 65535 − poten_hodnota. Co se obrátí?"},
  ],
  16: [
    {start:"from machine", title:"Připrav ovládání jasu", steps:[
      "V Importech knihoven vyber z machine nástroj Pin pro vývody a pomocí + přidej PWM pro řízení jasu.",
      "V dalším bloku vyber z time funkci sleep_ms, aby každá barva vydržela chvíli svítit.",
    ], why:"Každá ze tří barev má vlastní výstup PWM. Nastavením jejich jasu můžeš namíchat nový odstín."},
    {start:"cervena =", title:"Rozděl světlo na tři kanály", steps:[
      "Do Připojení komponent přetáhni třikrát „PWM na GP“.",
      "První výstup pojmenuj cervena a vyber 0, druhý zelena s číslem 1 a třetí modra s číslem 2.",
    ], why:"V jednom pouzdře RGB LED jsou tři světla. Každý ovládá jednu barvu přes vlastní rezistor."},
    {start:"while True", title:"Namíchej teplý odstín", steps:[
      "Do main vlož ze Smyček „opakuj stále“.",
      "Dovnitř dej z Ovládání komponent třikrát „střída“ bez znaku %.",
      "V každém bloku vyber jiný výstup.",
      "Z Času přidej „čekej 1000 ms“, aby směs vydržela sekundu.",
    ], why:"Červená s hodnotou 65535 svítí stále, zelená s 32768 přibližně polovinu času a modrá s nulou vůbec. Jejich světlo se sčítá."},
    {start:"cervena.duty_u16(0)", title:"Vyměň červenou za modrou", steps:[
      "Pod čekání stále uvnitř smyčky vlož další tři bloky „střída“.",
      "Nastav cervena na 0, zelena na 32768 a modra na 65535.",
      "Znovu počkej 1000 ms.",
    ], why:"Červená složka zhasne, zelená svítí přibližně polovinu času a modrá pořád. Jejich kombinace proto vypadá jinak.", tryIt:"V simulaci se mají po sekundě střídat teplý a studený odstín. Nastav zelenou v obou směsích na nulu. Které dvě barvy se teď budou střídat?"},
  ],
  34: [
    {start:"print", title:"Pozdrav Pico", steps:[
      "V nabídce Další Python přetáhni „vypiš“ pod Program · main.",
      "Napiš \"Ahoj, Pico!\" včetně uvozovek.",
    ], why:"Uvozovky označují text.", tryIt:"Spusť simulaci a najdi zprávu v terminálu."},
    {start:"print", title:"Přidej druhou zprávu", steps:[
      "Připoj pod první blok další „vypiš“ s textem \"Jak se máš?\".",
    ], why:"Každý print začne nový řádek.", tryIt:"Prohoď bloky a zkus předpovědět pořadí zpráv."},
  ],
  35: [
    {start:"body =", title:"Ulož první skóre", steps:[
      "Z Kontejnerů přetáhni „… = …“ do Počátečních proměnných.",
      "Vlevo napiš body, vpravo číslo 3 bez uvozovek.",
    ], why:"Jméno body teď označuje číslo."},
    {start:"body +=", title:"Přičti dva body", steps:[
      "Do Program · main přidej z Kontejnerů „zvyš … o …“.",
      "Vyber body a napiš 2.",
    ], why:"Znak += přičte dvojku k dosavadní hodnotě a výsledek uloží pod stejným jménem."},
    {start:"print", title:"Přečti výsledek", steps:[
      "Z Další Python připoj „vypiš“.",
      "Z Moje názvy vlož body.",
    ], why:"Bez uvozovek vypíšeš hodnotu 5.", tryIt:"Co se vypíše, když místo ní napíšeš \"body\"?"},
  ],
  36: [
    {start:"for i", title:"Vypiš deset čísel", steps:[
      "Do Program · main přetáhni ze Smyček „pro i v rozsahu“ a nastav 10.",
      "Dovnitř vlož z Další Python „vypiš“ s hodnotou i.",
    ], why:"Čítač začíná nulou a skončí před desítkou."},
    {start:"print", title:"Označ konec", steps:[
      "Pod celou smyčku připoj „vypiš“ s textem \"Hotovo\".",
      "Zarovnej ho s blokem smyčky.",
    ], why:"Zpráva se objeví jen jednou.", tryIt:"Co by se změnilo uvnitř smyčky?"},
  ],
  37: [
    {start:"body =", title:"Nastav skóre", steps:[
      "Do Počátečních proměnných vlož z Kontejnerů přiřazení „… = …“.",
      "Napiš body a 5.",
    ], why:"Toto číslo určí, kterou zprávu program vypíše."},
    {start:"if body", title:"Rozhodni o výhře", steps:[
      "Do Program · main přetáhni z Podmínek „pokud“.",
      "Vlož porovnání body >= 5.",
      "Do větve Ano dej z Další Python „vypiš“ s textem \"Výhra\".",
    ], why:"Rovnost stačí k výhře."},
    {start:"else:", title:"Přidej druhou možnost", steps:[
      "V témže bloku přidej větev Jinak a vlož „vypiš“ s textem \"Zkus to znovu\".",
    ], why:"Tato větev běží při nesplněné podmínce.", tryIt:"Zkus změnit body na 4."},
  ],
  38: [
    {start:"from machine", title:"Připrav světlo a čas", steps:[
      "V Importech knihoven přidej z machine nástroj Pin a v druhém bloku z time vyber sleep_ms.",
    ], why:"Pin ovládá výstup a sleep_ms odměří čas v milisekundách."},
    {start:"led =", title:"Vyber světlo na desce", steps:[
      "V Připojení komponent zvol „vestavěná LED na desce“.",
      "Vlevo napiš led.",
    ], why:"Řetězec \"LED\" vybere přímo světlo na Pico W, žádný vodič nepotřebuješ."},
    {start:"while True", title:"Střídej světlo a tmu", steps:[
      "Do Program · main vlož ze Smyček „opakuj stále“.",
      "Dovnitř vlož z Ovládání komponent „zapni“ pro led a z Času „čekej 500 ms“.",
      "Připoj „vypni“ pro led a druhé stejné čekání.",
    ], why:"Pauzy umožní změnu vidět.", tryIt:"Spusť simulaci a v Zapojení sleduj světlo na desce."},
  ],
}
