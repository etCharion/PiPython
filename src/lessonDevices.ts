// Začátek úseku ve vzorovém Pythonu, pokyn a vysvětlení pro studenta.
const kit = (driver:string) =>
  'Do části Importy knihoven přetáhni dva importní bloky. V prvním vyber nejdřív pie_kit a potom '+driver+'. Ve druhém nastav time a sleep_ms pro čekání v milisekundách. '
const machine = 'Do Importů knihoven vlož dva bloky. V prvním ponech machine a Pin pro práci s vývody. Ve druhém vyber time a potom sleep_ms pro čekání v milisekundách. '
const pwm = machine+'V prvním bloku přidej tlačítkem + další položku a změň ji na PWM. '
const bus = 'Do Importů knihoven přetáhni tři bloky. V prvním ponech machine a Pin, přes + přidej položku a změň ji na I2C. Ve druhém vyber pie_kit a ve třetím time a sleep_ms. '
const repeat = 'Do části Program · main vlož ze Smyček „opakuj stále“. '
const cleanup = 'Na bloku try klikni na + u slova „větev“ a vyber finally. '

export const devices: Record<number, [string, string, string][]> = {
  17: [
    ['from pie_kit', 'Připrav sloupec a čekání', kit('LedBar')+'Sloupec obsahuje deset LED. Ovladač z číselné hodnoty sám určí stav každé z nich.'],
    ['sloupec =', 'Seřaď výstupy', 'V Připojení komponent zvol „LED sloupec · GPIO“. Vlevo napiš sloupec. Ponech deset políček s čísly 0 až 9. První určuje výstup pro A1, druhé pro A2 a tak dále. Každé políčko musí mít vlastní rezistor 1000 Ω.'],
    ['while True', 'Počítej od nuly do deseti', repeat+'Dovnitř vlož ze stejné nabídky „pro … v rozsahu“. Vlevo napiš pocet a vpravo 11. Smyčka začíná nulou a skončí před 11. Potřebuješ totiž jedenáct stavů včetně zhasnutého sloupce.'],
    ['sloupec.level', 'Zobraz hladinu', 'Do vnitřní smyčky vlož z nabídky LED sloupec blok „rozsvítit políček“. Vyber sloupec a do bílého pole přetáhni pocet z Moje názvy. Hned pod blok, stále dovnitř, přidej z Času „čekej 300 ms“. V simulaci bude každých 300 ms svítit o jedno políčko víc. Po desátém všechna zhasnou a cyklus začne znovu.'],
  ],
  18: [
    ['from pie_kit', 'Přidej ovladač registru', kit('Shift595')+'Registr 74HC595 si zapamatuje osm nul nebo jedniček. K jejich přenosu stačí tři výstupy Pica.'],
    ['registr =', 'Přiřaď tři signály', 'V Připojení komponent vlož blok „74HC595“ a pojmenuj ho registr. Ověř pořadí čísel 2, 3, 4. GP2 nese jednotlivé bity. Impulz na GP3 posune další bit do registru. Po osmi bitech impulz na GP4 přenese celou hodnotu na výstupy současně.'],
    ['while True', 'Projdi všechny kombinace', repeat+'Dovnitř vlož „pro … v rozsahu“, napiš cislo a horní mez 256. Každý z osmi bitů má dvě možnosti, celkem tedy 256 kombinací. Po 255 začneš znovu nulou.'],
    ['registr.write_byte', 'Odešli a vypiš číslo', 'Do vnitřní smyčky vlož z nabídky Posuvný registr 74HC595 příkaz „zapiš osm bitů“. Vyber registr. Pod něj vlož z Další Python blok „vypiš“. Do obou přetáhni cislo z Moje názvy.'],
    ['sleep_ms(', 'Porovnej bity s číslem', 'Do stejné smyčky za výpis přidej z Času „čekej 400 ms“. Spusť simulaci. Vpravo na registru má A váhu 1, vedle něj B má 2, C má 4 a tak dál až po H s váhou 128. Při čísle 5 v terminálu svítí A a C. Při 6 svítí B a C. Pro pomalejší pozorování nastav 1000 ms.'],
  ],
  19: [
    ['from pie_kit', 'Přidej ovládání číslic', kit('SevenSegment')+'Ovladač umí přeložit číslici na kombinaci rozsvícených čárek.'],
    ['displej =', 'Přiřaď čárky a tečku', 'Z Připojení komponent přetáhni „sedmisegment · GPIO a–g, dp“. Napiš displej a ponech seznam osmi čísel od 0 do 7. GP0 až GP6 patří segmentům a až g v tomto pořadí. Poslední GP7 patří tečce.'],
    ['while True', 'Odpočítej od devíti', repeat+'Dovnitř vlož „pro … v rozsahu“, proměnnou pojmenuj krok a zadej mez 10. Proměnná bude růst od 0 do 9. Pro odpočet proto její hodnotu odečteš od devíti.'],
    ['displej.digit', 'Sestav výpočet číslice', 'Do vnitřní smyčky vlož z nabídky Sedmisegmentový displej blok „číslice“ a vyber displej. Do jeho pole vlož z Matematiky blok se dvěma vstupy, změň + na −, vlevo napiš 9 a vpravo vlož krok z Moje názvy. Pod číslici přidej z Času „čekej 500 ms“.'],
    ['displej.segments', 'Označ konec odpočtu', 'Pod celou smyčku „pro“, stále uvnitř „opakuj stále“, připoj ze Sedmisegmentového displeje „maska a–g a tečky“ s hodnotou 128. Přidej čekání 500 ms. Maska určuje jednotlivé svítící části. V simulaci po číslicích 9 až 0 svítí na půl sekundy samotná tečka, pak se vrátí 9. Pokud tečka bliká po každé číslici, posuň poslední dva bloky ven z „pro“.'],
  ],
  20: [
    ['from machine', 'Připrav měření napětí', 'Do Importů knihoven vlož dva bloky. V prvním u machine vyber ADC pro převod napětí na číslo. Zkontroluj, že je vedle něj i Pin pro výběr vývodu. Pokud chybí, přidej ho přes +. Ve druhém bloku vyber time a sleep_ms.'],
    ['svetlo =', 'Rozliš dva zdroje', 'Do Připojení komponent vlož dvakrát „analogový vstup GP“. První pojmenuj svetlo a nastav 26. Druhý pojmenuj zvuk a nastav 27. Na skutečné desce musí signál z pětivoltového čidla zvuku projít děličem, který je už zahrnutý v modelu.'],
    ['while True', 'Opakuj dvojici měření', repeat+'Dovnitř vlož z Čtení komponent dvakrát blok „… = měření …“. V prvním vlevo napiš jas a vpravo vyber svetlo. Ve druhém napiš signal a vyber zvuk. read_u16 vrací vzorek od 0 do 65535. Pro luxy nebo decibely bys potřeboval další přepočet a kalibraci.'],
    ['print(', 'Sleduj oba sloupce', 'Ve smyčce pokračuj blokem „vypiš“ z Další Python. Přes + přidej druhé pole a z Moje názvy vlož jas a signal. Oddělovač ponech. Na konec smyčky přidej z Času čekání 100 ms. V simulaci změň světlo, první sloupec v terminálu se změní. Potom změň zvuk a ověř druhý sloupec.'],
  ],
  21: [
    ['from machine', 'Přidej digitální piny', machine+'U čidla budeš číst 0 nebo 1. Stejnou hodnotu pošleš na řídicí vývod relé.'],
    ['pohyb =', 'Nastav vstup a výstup', 'V Připojení komponent vlož „vstup GP“, napiš pohyb, zvol 2 a změň nabídku na PULL_DOWN. Vnitřní odpor drží vstup u nuly, pokud ho nic jiného neřídí. Pod něj připoj „výstup GP“, pojmenuj ho rele a nastav 3.'],
    ['while True', 'Čti stav čidla', repeat+'Dovnitř přetáhni z Čtení komponent „… = přečti …“. Vlevo napiš stav a vpravo vyber pohyb. Prázdné závorky u value() říkají, že stav pouze zjišťuješ.'],
    ['rele.value', 'Předej stav relé', 'Ve smyčce pokračuj z Ovládání komponent blokem „nastav … na …“. Vyber rele a do bílého pole přetáhni stav z Moje názvy. Tím zapisuješ hodnotu. Na konec vlož z Času „čekej 100 ms“. V simulaci klikni na pohybové čidlo. Při detekci se relé sepne, dalším kliknutím se uvolní.'],
  ],
  22: [
    ['from pie_kit', 'Připrav ultrazvukový dálkoměr', kit('GroveRange')+'Čidlo vyšle zvuk a čeká na ozvěnu. Pauza mezi měřeními zabrání příliš rychlému opakování.'],
    ['sonar =', 'Vyber signálový pin', 'Z Připojení komponent vlož „Grove ultrazvuk GP“, napiš sonar a ponech 2. Ovladač na GP2 nejprve vyšle pokyn a pak čte délku odpovědi.'],
    ['while True', 'Získej vzdálenost', repeat+'Dovnitř přetáhni z Grove Ultrasonic Ranger blok „vzdálenost v cm z“. Vlevo napiš vzdalenost a vpravo vyber sonar. Čím dál je překážka, tím déle trvá cesta zvuku tam a zpět. Ovladač tento čas přepočítá na centimetry.'],
    ['if vzdalenost', 'Ošetři chybějící odezvu', 'Hned za měření vlož z Podmínek „pokud“. Do jeho pole vlož ze stejné nabídky porovnání ==. Vlevo přetáhni vzdalenost z Moje názvy a vpravo napiš 0. Dovnitř vlož z Další Python „vypiš“ a napiš "Bez odezvy" včetně uvozovek. Nula v tomto modelu znamená, že měření selhalo.'],
    ['else:', 'Vypiš platný údaj', 'Na bloku „pokud“ klikni na + u slova „větev“ a zvol Jinak. Do nové větve vlož „vypiš“, přes + přidej druhé pole. Do prvního vlož vzdalenost z Moje názvy, do druhého napiš "cm". Ponech mezeru jako oddělovač.'],
    ['sleep_ms(', 'Čekej po obou větvích', 'Z Času připoj „čekej 200 ms“ pod celou podmínku, ale ještě dovnitř smyčky. Počkáš tak i při chybějící odezvě. Spusť simulaci. V Součástkách nastav Vzdálenost na 0 a pak na 20. V terminálu postupně uvidíš „Bez odezvy“ a „20 cm“.'],
  ],
  23: [
    ['from machine', 'Přidej dvě zařízení', bus+'U pie_kit zvol GroveDHT a přes + přidej GroveLCD. Čidlo změří dvě veličiny a displej zobrazí každou na vlastním řádku.'],
    ['sbernice =', 'Přiřaď komunikační vodiče', 'Z Připojení komponent vlož blok I²C. Pojmenuj ho sbernice a ponech číslo 0, SDA 4 a SCL 5. Data jdou po GP4 a takt po GP5. Frekvenci 100 000 Hz doplní blok automaticky.'],
    ['panel =', 'Připoj displej a čidlo', 'Pod sběrnici vlož z Připojení komponent „Grove LCD RGB V4 na“. Vlevo napiš panel a vpravo vyber sbernice. Přidej „Grove teplota GP“, napiš klima a nastav GP 2 a DHT 11. Čidlo má svůj vlastní vodič a číslo 11 určuje model.'],
    ['panel.backlight', 'Namíchej podsvícení', 'Do Program · main vlož z nabídky Grove LCD RGB blok „podsvícení“. Vyber panel, zadej R 80, G 220 a B 180. Nejvíce přidáváš zelené. Tento blok ponech před smyčkou, protože barvu stačí nastavit jednou.'],
    ['while True', 'Změř obě veličiny najednou', 'Pod podsvícení přidej ze Smyček „opakuj stále“. Dovnitř vlož z Času „čekej 2000 ms“, aby mělo čidlo čas na měření. Z nabídky Grove DHT přidej „změř teplotu a vlhkost“ pro klima. Tento příkaz spustí jedno měření pro oba údaje.'],
    ['teplota =', 'Ulož obě hodnoty', 'Ve smyčce pokračuj dvěma bloky z Grove DHT. V „°C z“ nastav vlevo teplota a vyber klima. V „vlhkost v % z“ nastav vlevo vlhkost a znovu vyber klima. Obě hodnoty teď najdeš v Moje názvy.'],
    ['prvni_radek =', 'Sestav popisky', 'Do smyčky vlož z Kontejnerů přiřazení „… = …“. Vlevo napiš prvni_radek. Vpravo vlož z Matematiky blok +. Do jeho levého pole napiš "Teplota " včetně mezery a uvozovek, vpravo vlož z Další Python „str · na text“ a do něj teplota z Moje názvy. Znak + spojí oba texty. Zopakuj pro druhy_radek, "Vlhkost " a vlhkost.'],
    ['panel.line(1', 'Rozděl údaje na řádky', 'Na konec smyčky vlož dvakrát „řádek … text …“ z Grove LCD RGB. Vyber panel. Pro řádek 1 vlož z Moje názvy prvni_radek a pro 2 druhy_radek. Každý má 16 míst. V simulaci počkej dvě sekundy. Změň jen vlhkost a po dalším měření zkontroluj druhý řádek.'],
  ],
  24: [
    ['from machine', 'Připrav spínač a čekání', machine+'Čerpadlo má běžet jen jednou po omezenou dobu. V simulaci budeš sledovat stav spínače.'],
    ['motor =', 'Začni vypnutým čerpadlem', 'Z Připojení komponent přetáhni „výstup GP“, vlevo napiš motor a vpravo vyber 2. Vývod řídí spínací modul, napájení čerpadla zajišťuje samostatný zdroj. Do Program · main vlož z Ovládání komponent „vypni“ a vyber motor, aby byl výstup na začátku v nule.'],
    ['try:', 'Spusť jeden impulz', 'Za „vypni“ připoj z Další Python blok try. Dovnitř vlož z Ovládání komponent „zapni motor“ a pod něj z Času „čekej 1500 ms“. Během čekání zůstává řídicí výstup zapnutý jednu a půl sekundy. Před spuštěním ještě přidej vypnutí v dalším kroku.'],
    ['finally:', 'Vypni po skončení', cleanup+'Do nové části přetáhni „vypni motor“. Python ji provede při běžném odchodu z try i při výjimce. Při tvrdém resetu se na to spoléhat nelze. Spusť simulaci. Čerpadlo se na 1,5 sekundy zapne a pak se zastaví. Pro druhý pokus spusť program znovu.'],
  ],
  25: [
    ['from machine', 'Přidej řízení pomocí PWM', pwm+'PWM rychle střídá zapnutí a vypnutí. Podíl času v zapnutém stavu se nazývá střída.'],
    ['motor =', 'Nastav tempo pulzů', 'Do Připojení komponent vlož „PWM na GP“, vlevo napiš motor a nastav 2. Do Program · main přidej z Ovládání komponent „frekvence … Hz“, vyber motor a napiš 1000. Za sekundu proběhne tisíc period, každá tedy trvá jednu milisekundu.'],
    ['try:', 'Projdi čtyři stupně', 'Pod frekvenci připoj z Další Python blok try. Dovnitř vlož ze Smyček „pro … v …“ pro průchod seznamem. Napiš vykon. Za „v“ vlož z Kontejnerů samotné hranaté závorky bez jména. Uvnitř seznamu třikrát klikni na +, abys měl čtyři pole. Vyplň postupně 16384, 32768, 65535 a 0.'],
    ['motor.duty_u16(vykon)', 'Podrž každé nastavení', 'Do „pro“ přetáhni z Ovládání komponent blok „střída“ bez procent, vyber motor a vlož vykon z Moje názvy. Z Času připoj pod něj „čekej 1200 ms“. Při rozsahu 0 až 65535 dostaneš přibližně 25 %, 50 %, 100 % a 0 %. Před spuštěním ještě přidej poslední větev.'],
    ['finally:', 'Ukonči řízení nulou', cleanup+'Do nové větve vlož pro motor „střída“ bez procent a zadej 0. Při odchodu z try se tak pulzy vypnou i při výjimce. V simulaci sleduj značku na rotoru. Po dvou zvýšeních rychlosti se zastaví. Skutečné otáčky závisejí také na zatížení motoru.'],
  ],
  26: [
    ['from machine', 'Připrav řízení polohy', pwm+'Servo určuje polohu ramene podle délky opakovaného pulzu.'],
    ['rameno =', 'Nastav periodu', 'Do Připojení komponent vlož „PWM na GP“, napiš rameno a vyber 2. Do Program · main připoj z Ovládání komponent „frekvence … Hz“, vyber rameno a nastav 50. Jeden cyklus tedy trvá 1000 ÷ 50 = 20 ms. Tuto dobu potřebujeme pro přepočet úhlu.'],
    ['while True', 'Naplánuj pohyb', 'Za nastavení frekvence připoj ze Smyček „opakuj stále“. Dovnitř vlož „pro … v …“ pro průchod seznamem. Napiš uhel a za „v“ přetáhni z Kontejnerů samotné hranaté závorky bez jména. Na seznamu třikrát klikni na + a vyplň 0, 90, 180 a 90. Smyčka uloží postupně každý z úhlů do uhel.'],
    ['rameno.duty_u16', 'Převeď úhel na pulz', 'Do „pro“ vlož z Ovládání komponent „úhel serva“, vyber rameno a přetáhni uhel z Moje názvy. Celý výpočet v Pythonu vytvoří tento jediný blok. Pro 0° použije 1 ms z 20 ms, tedy přibližně 3277 z 65535. S každým stupněm přidá asi 18,2 a výsledek zaokrouhlí.'],
    ['sleep_ms(', 'Pozoruj čtyři polohy', 'Pod úhel, stále uvnitř „pro“, vlož z Času „čekej 1000 ms“. Spusť simulaci. Po sekundě se rameno přesouvá od kraje přes střed ke druhému kraji a zpět přes střed. Zkus změnit druhou hodnotu na 45. Meze skutečného serva ověř v jeho návodu.'],
  ],
  27: [
    ['from machine', 'Připrav dva řídicí signály', machine+'H-můstek umí obrátit směr proudu v motoru podle dvojice vstupů.'],
    ['vpred =', 'Začni v klidu', 'Z Připojení komponent vlož dvakrát „výstup GP“. První pojmenuj vpred a vyber 2, druhý zpet a vyber 3. Do Program · main přetáhni z Ovládání komponent dvakrát „vypni“. V prvním vyber vpred, ve druhém zpet. Při obou nulách se motor může volně dotočit.'],
    ['try:', 'Rozjeď a přeruš pohon', 'Pod obě vypnutí vlož z Další Python blok try. Dovnitř poskládej z Ovládání komponent a Času „zapni vpred“, „čekej 1500 ms“, „vypni vpred“ a „čekej 1000 ms“. Poslední pauza dá motoru čas zpomalit. Čekání samo o sobě žádný výstup nevypíná.'],
    ['zpet.on', 'Změň směr', 'Pod poslední pauzu uvnitř try přidej „zapni“, tentokrát vyber zpet. Přidej „čekej 1500 ms“. Protože vpred je vypnutý a zpet zapnutý, můstek obrátí směr proudu. Před spuštěním dokonči vypínání.'],
    ['finally:', 'Ukonči oba signály', cleanup+'Vlož do ní „vypni vpred“ a hned pod něj „vypni zpet“. Oba signály se zruší i při výjimce v try. V simulaci sleduj značku na rotoru. Po 1,5 sekundy běží jedním směrem, po sekundové přestávce stejně dlouho opačně. Nakonec se zastaví.'],
  ],
  28: [
    ['from pie_kit', 'Přidej krokování motoru', kit('Stepper')+'Ovladač přepíná cívky ve správném pořadí přes modul ULN2003.'],
    ['krok =', 'Seřaď čtyři vstupy modulu', 'Do Připojení komponent vlož „28BYJ-48 GPIO“, napiš krok a ponech seznam 2, 3, 4, 5 podle pořadí vstupů IN1 až IN4. Na pořadí záleží, protože ovladač aktivuje jednotlivé cívky postupně.'],
    ['while True', 'Otoč o čtvrt otáčky', repeat+'Dovnitř přetáhni z Ovládání komponent „půlkroky“, vyber krok a vyplň 1024 a 3. Model používá 4096 půlkroků na otáčku, čtvrtina je tedy 1024. Druhé číslo 3 udává čekání v ms na půlkrok. Z Času přidej „čekej 500 ms“ pro pauzu po celém pohybu.'],
    ['krok.move_steps(-', 'Vrať se zpět', 'Ve stejné smyčce přidej pod pauzu další „půlkroky“ pro krok. Napiš -1024 a 3. Záporné znaménko obrátí směr. Přidej ještě „čekej 500 ms“. V simulaci pozoruj čtvrt otáčky a návrat na začátek. Zkus v obou příkazech místo 1024 použít 2048 a zachovej znaménka.'],
  ],
  29: [
    ['from machine', 'Připrav blikání', machine+'LED budeme spínat přes tranzistor. Každá změna napětí na jeho bázi ovlivní proud LED.'],
    ['baze =', 'Pojmenuj ovládací výstup', 'Z Připojení komponent přetáhni „výstup GP“. Vlevo napiš baze a vyber 2. Zkontroluj oba rezistory 1000 Ω. Jeden omezuje proud do báze B, druhý proud LED. Když do báze teče dostatečný proud, tranzistor otevře cestu proudu přes LED z kolektoru C do emitoru E.'],
    ['while True', 'Střídej oba stavy', repeat+'Dovnitř přetáhni z Ovládání komponent „přepni“ a vyber baze. Blok změní 0 na 1 nebo 1 na 0. Pod něj vlož z Času „čekej 500 ms“. V simulaci má LED půl sekundy svítit a půl sekundy být zhasnutá. Změň čekání na 250 ms a porovnej rychlost blikání.'],
  ],
  30: [
    ['from machine', 'Rozliš polohu a stisk', machine+'V prvním bloku přes + přidej ADC pro měření napětí. Páčka má dvě plynulé osy a jedno tlačítko.'],
    ['osa_x =', 'Připoj obě osy', 'V Připojení komponent použij dvakrát „analogový vstup GP“. Pro vodorovnou polohu X napiš osa_x a zvol 26. Pro svislou polohu Y napiš osa_y a zvol 27.'],
    ['stisk =', 'Nastav tlačítko', 'Pod oba vstupy ve stejné části připoj „vstup GP“, napiš stisk a vyber 2 a PULL_UP. Vnitřní odpor drží uvolněné tlačítko v jedničce. Stisk spojí vstup se zemí a přečteš nulu.'],
    ['while True', 'Ulož tři hodnoty', repeat+'Z Čtení komponent vlož dovnitř dvakrát „… = měření …“. Vlevo napiš poloha_x a poloha_y, vpravo postupně vyber osa_x a osa_y. Obě čísla jsou od 0 do 65535. Pod ně připoj ze stejné nabídky „… = přečti …“, napiš stav_tlacitka a vyber stisk.'],
    ['print(', 'Čti výpis zleva doprava', 'Do smyčky přidej z Další Python „vypiš“. Dvakrát stiskni + a z Moje názvy vlož postupně poloha_x, poloha_y a stav_tlacitka. Oddělovač ponech. Na konci smyčky přidej z Času čekání 250 ms. V simulaci posuň jen osu X a potom zapni stisk. Zkontroluj, že se nejprve změnilo první číslo a potom třetí z 1 na 0.'],
  ],
  31: [
    ['from pie_kit', 'Přidej ovladač pásku', kit('Strip8')+'Ovladač umí zvolit jednotlivou LED a nastavit její barvu.'],
    ['pasek =', 'Urči datový vodič', 'V Připojení komponent vlož „WS2812B GP“, napiš pasek a ponech 2. Po jediném vodiči putují údaje pro všech osm LED. Číslo pinu tedy zůstává stejné i při změně svítící LED. Model už obsahuje převodník úrovní a rezistor pro datový vstup.'],
    ['while True', 'Projdi osm pozic', repeat+'Dovnitř vlož „pro … v rozsahu“, napiš i a nastav 8. Pozice se číslují od nuly, takže i nabývá hodnot 0 až 7. Po poslední LED se běh vrátí na první.'],
    ['pasek.paint(i, 20', 'Rozsviť jednu LED', 'Do „pro“ přetáhni z Ovládání komponent blok „LED … R … G … B …“. Vyber pasek. Za LED vlož i z Moje názvy. Červenou R nastav na 20, zelenou G na 0 a modrou B na 60. Každá složka může mít hodnotu 0 až 255. Pod blok přidej z Času „čekej 200 ms“.'],
    ['pasek.paint(i, 0', 'Zhasni před posunem', 'Za čekání do stejné smyčky vlož další blok pro barvu LED. Opět vyber pasek a i, všem třem barvám dej 0. Teprve pak smyčka změní i. V simulaci se po pásku posouvá jediný barevný bod. Když poslední příkaz vynecháš, předchozí LED zůstanou rozsvícené.'],
  ],
  32: [
    ['from pie_kit', 'Přidej čtení klávesnice', kit('Keypad4')+'Ovladač rozpozná stisknutou klávesu v mřížce 4 × 4.'],
    ['matice =', 'Seřaď řádky a sloupce', 'Do Připojení komponent přetáhni „klávesnice GPIO“, napiš matice a ponech seznam čísel od 2 do 9. První čtyři určují řádky GP2 až GP5, další čtyři sloupce GP6 až GP9. Stisk spojí jeden řádek s jedním sloupcem. Osm vývodů tak stačí na šestnáct kláves.'],
    ['while True', 'Zjisti stisknutý znak', repeat+'Dovnitř vlož z Ovládání komponent „… = klávesa z …“. Vlevo napiš znak a vpravo vyber matice. Ovladač postupně kontroluje řádky. Pokud žádnou klávesu nenajde, vrátí prázdný text.'],
    ['if znak', 'Vypiš jen neprázdný text', 'Pod čtení připoj z Podmínek „pokud“. Do podmínky vlož znak z Moje názvy. Dovnitř větve přetáhni z Další Python „vypiš“ a vlož do něj znovu znak. Prázdný text znamená Ne, každý neprázdný text znamená Ano. Proto se vypíše i klávesa „0“.'],
    ['sleep_ms(', 'Počkej před další kontrolou', 'Z Času připoj „čekej 150 ms“ pod celou podmínku, ale ještě do smyčky. V simulaci klikni na klávesu 0. V terminálu se opakují nuly, protože každá kontrola klávesu znovu najde. Dalším kliknutím ji uvolni. Výpis se zastaví, program dál čeká na stisk.'],
  ],
  33: [
    ['from machine', 'Připrav displej a kreslení', bus+'U pie_kit zvol Oled128 pro kreslení. Čekání zpomalí kresbu, abys ji viděl vznikat.'],
    ['sbernice =', 'Najdi displej', 'Do Připojení komponent vlož blok I²C. Napiš sbernice, zvol číslo 0, SDA 4 pro data a SCL 5 pro takt. Frekvenci 100 000 Hz doplní blok automaticky. Pod něj vlož ze stejné nabídky „OLED na“, napiš obraz a vyber sbernice. Ovladač očekává adresu 0x3C.'],
    ['obraz.erase', 'Začni s čistou plochou', 'Do Program · main vlož z OLED SSD1306 nejdřív „smaž OLED“ a pak „text … x … y …“. V obou vyber obraz. Do pole pro text napiš "Ahoj Pico!" včetně uvozovek, do x a y zadej 12. Levý horní roh má polohu (0, 0). Text začne 12 bodů doprava a 12 dolů.'],
    ['for i', 'Nakresli čáru po bodech', 'Pod text vlož ze Smyček „pro … v rozsahu“, napiš i a zadej 40. Dovnitř přidej z OLED SSD1306 „bod x … y …“ pro obraz. Do x vlož i z Moje názvy, do y napiš 32. Pod bod uvnitř smyčky dej z Času „čekej 50 ms“. V simulaci pod nápisem za dvě sekundy vyroste vodorovná čára od sloupce 0 do 39. Program pak skončí.'],
  ],
}
