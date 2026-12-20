// Začátek úseku po odstranění odsazení, nadpis a průvodce čtením vzoru.
export const notes: Record<number, [string,string,string][]> = {
  0: [
    ['from machine', 'Připrav si nástroje', 'V Importech knihoven vyber z machine nástroj Pin pro vývody desky a z time funkci sleep_ms pro čekání. Import zpřístupní jméno. LED zatím nedostala žádný povel.'],
    ['majak =', 'Dej výstupu jméno', 'V Připojení komponent zvol digitální výstup GP0. Nula v Pin(0) označuje GPIO. Pin.OUT znamená, že Pico bude na vývodu nastavovat napětí. Znak = uloží výstup pod jménem majak, abys ho mohl používat v dalších blocích.'],
    ['while True', 'Rozsviť a zhasni', 'Do hlavního programu vlož smyčku. True platí stále, takže se odsazené příkazy opakují. Vyber majak, příkazem on() ho zapni a počkej 500 ms, tedy půl sekundy. Potom ho vypni pomocí off() a čekej znovu. Bez druhé pauzy by se LED skoro okamžitě rozsvítila. Zkrať jen první pauzu na 100 ms. Jak dlouho bude teď LED svítit?'],
  ],
  1: [
    ['from machine', 'Připrav blikání a stisk', 'Pin ovládá vývody a sleep_ms odměří délku záblesku v milisekundách. Připoj led jako výstup GP0 a start jako vstup GP1. PULL_UP drží vstup přes vnitřní rezistor na jedničce. Stisk ho spojí se zemí a přečteš nulu.'],
    ['def pismeno', 'Sestav jedno písmeno', 'Definice def uloží postup pro pozdější použití. Parametr delka dostane číslo při zavolání funkce. Do smyčky range(3) vlož zapnutí, čekání po dobu delka, vypnutí a pauzu 150 ms. Čítač i postupně nabude hodnot 0, 1, 2. Za smyčku, stále uvnitř funkce, vlož dalších 300 ms. Po posledním záblesku tak bude mezera 450 ms.'],
    ['while True', 'Odvysílej SOS', 'V nekonečné smyčce porovnej stav tlačítka s nulou pomocí ==. Do větve pro stisk vlož tři volání. Délka 150 ms dá tři tečky pro S, 450 ms tři čárky pro O a 150 ms opět S. Přidej pauzu 600 ms mezi zprávami. Posledních 20 ms čekej i bez stisku. Podrž tlačítko a sleduj, kdy program přečte jeho stav znovu.'],
  ],
  2: [
    ['from machine', 'Připrav losování', 'Z machine vyber Pin pro světla a tlačítko, z time čekání v milisekundách a z random funkci randint. Ta umí vylosovat celé číslo včetně obou mezí.'],
    ['led_1 =', 'Přiřaď šest světel', 'Vytvoř šest výstupů. Číslo v názvu led_1 až led_6 udává pořadí světla, číslo v Pin začíná nulou na GP0 a končí GP5. Tlačítko start je vstup GP6. PULL_UP nastaví v klidu jedničku, stiskem spojíš vstup s GND.'],
    ['while True', 'Hoď kostkou', 'Opakovaně čti start.value(). Pouze při nule vstup do podmínky a ulož los od 1 do 6 pod názvem hod. Každý výstup zapni, pokud hod dosáhl jeho pořadí. Při hodu 4 jsou první čtyři porovnání pravdivá a poslední dvě nepravdivá. Tím zároveň zhasneš přebytečná světla z minulého hodu. Výsledek porovnej s výpisem print.'],
    ['while start', 'Počkej na uvolnění', 'Ještě v podmínce vlož druhou smyčku. Dokud držíš tlačítko, jen čeká po 20 ms. Po uvolnění dopřej kontaktům ještě 30 ms na ustálení. Posledních 20 ms patří do vnější smyčky mimo podmínku. Zkus dlouhý stisk. I když ho držíš, proběhne jediný hod.'],
  ],
  3: [
    ['from machine', 'Připrav dva vstupy a zvuk', 'Pin vybere vývod, ADC převede napětí na číslo a PWM vytváří pravidelné impulzy. Z time vezmi čekání. Na GP15 připoj zvukový výstup. Dva děliče s fotorezistory přiveď na GP27 pro výšku tónu a GP26 pro jeho sílu. Zastíněním měníš odpor, a tím i měřené napětí.'],
    ['def prepocet', 'Převeď měřítko', 'Ve funkci prepocet odečti dolní mez od horní. Získáš šířku cílového rozsahu. Vstup x vyděl maximem 65535, takže získáš podíl od 0 do 1. Vynásob ho šířkou a přičti dolní mez. int odstraní desetinnou část a return předá celé číslo zpět. Uprostřed rozsahu 200 až 2000 vychází přibližně 1100.'],
    ['while True', 'Změř obě napětí', 'Ve smyčce přečti obě hodnoty přes read_u16(). Stejnou funkci zavolej dvakrát s jinými mezemi. Jas převeď na 200 až 2000 Hz, druhé měření na 0 až 32768 pro řízení délky impulzu.'],
    ['zvuk.freq', 'Rozezvuč bzučák', 'freq nastaví počet cyklů za sekundu. duty_u16 určí, jakou část cyklu je výstup zapnutý. Zde se mění od ticha do přibližně poloviny cyklu. Vnímaná hlasitost záleží i na bzučáku. Vypiš frekvenci a po 100 ms měření opakuj. Měň vždy jen jeden vstup. Který změní číslo v terminálu?'],
  ],
  4: [
    ['from machine', 'Pojmenuj tóny', 'Připrav Pin, PWM a čekání v milisekundách. Na GP15 vytvoř výstup pro bzučák. Názvům E4, G4, C4 a D4 přiřaď frekvence v hertzech. Vyšší číslo znamená vyšší tón. Pro pořadí tónů založ prázdný seznam melodie pomocí [].'],
    ['def ton', 'Nauč bzučák zahrát jeden tón', 'Funkce ton dostane frekvenci a délku. Nejprve nastav frekvenci a zapni impulzy se střídou zhruba 50 %. Po uplynutí zadané délky nastav střídu na nulu. Krátkých 25 ms ticha oddělí i dva stejné tóny. Definice sama ještě nic nepřehraje.'],
    ['melodie.append((E4, 300))', 'Zapiš melodii po dvojicích', 'V Kontejnerech vyber přidání do seznamu a jako hodnotu vlož n-tici o dvou prvcích. Vnitřní závorky drží pohromadě tón a počet milisekund, vnější patří volání append. Každá dvojice přibude na konec. První tři mají stejnou výšku, třetí trvá dvakrát déle.'],
    ['for frekvence', 'Přečti seznam od začátku', 'Smyčka for vezme pokaždé jednu dvojici a rozdělí ji do dvou jmen. Do těla vlož volání ton s těmito hodnotami. Po posledním tónu program skončí. Zkus změnit délku posledního E4 z 1200 na 150 ms. Změní se i jeho výška?'],
  ],
  5: [
    ['from machine', 'Připrav displej', 'Importuj Pin pro vývody, ovladač TM1637 pro převod čísel na svítící segmenty a sleep_ms pro čekání. Na skutečném Picu potřebuješ soubor tm1637.py.'],
    ['displej =', 'Nastav vodiče a jas', 'Pojmenuj displej. CLK na GP16 udává rytmus přenosu a DIO na GP17 nese data. Názvy před znakem = říkají ovladači, který vývod plní kterou úlohu. Nastav jas na 5 ze stupnice 0 až 7.'],
    ['for i', 'Ukaž číslice', 'Do smyčky vlož zobrazení čísla i a čekání 400 ms. range(10) dodá deset hodnot od 0 do 9. Horní mez se vynechá. Bez čekání by číslice proběhly příliš rychle.'],
    ['displej.scroll', 'Nech projet pozdrav', 'Za smyčku vlož posun textu. Díky menšímu odsazení přijde na řadu jen jednou po číslici 9. Uvozovky označují text a delay určuje prodlevu mezi posuny v ms. Zkus 500 místo 250 a porovnej rychlost.'],
  ],
  7: [
    ['from machine', 'Zapamatuj si začátek', 'Připrav výstup Pin pro LED na GP0 a dvě časové funkce. ticks_ms vrátí značku z běžícího počítadla milisekund. Ulož ji do zacatek před smyčkou, aby zůstala stejná mezi kontrolami.'],
    ['while True', 'Zjisti uplynulý čas', 'V každém kole načti novou značku. Do ticks_diff vlož nejdřív aktuální a potom uloženou značku. Funkce spočítá krátký časový rozdíl správně i při přechodu počítadla přes jeho maximum. Do doba dostaneš počet milisekund.'],
    ['if doba', 'Přepni až po půl sekundě', 'Jakmile uplyne alespoň 500 ms, toggle obrátí stav LED a nová značka zahájí další interval. Před dosažením meze může smyčka dělat i jinou práci, třeba číst tlačítko. Změň mez na 250. Kolikrát za sekundu se LED přepne a kolikrát se rozsvítí?'],
  ],
  8: [
    ['from network', 'Připrav síť bez hesla v programu', 'WLAN ovládá Wi-Fi vestavěnou v Pico W. Jméno sítě SSID a heslo PASSWORD se načítají ze samostatného wifi_config.py na desce. Skutečné údaje do projektu nepiš. Simulace má cvičnou síť. Z time vyber čekání a dvě funkce pro měření času.'],
    ['wifi =', 'Zahaj připojování', 'Vytvoř rozhraní wifi, zapni ho pomocí active(True) a předej jméno sítě a heslo funkci connect. Navázání spojení chvíli trvá. Ulož si čas začátku, aby program dokázal čekání ukončit.'],
    ['while wifi', 'Omez čekání na deset sekund', 'Dokud isconnected vrací False, měř pomocí ticks_diff čas od začátku. Po dosažení 10 000 ms pokus zruš, vypiš důvod a příkazem break opusť smyčku. Jinak počkej 100 ms před další kontrolou. Pauza patří do smyčky mimo vnitřní podmínku.'],
    ['if wifi.isconnected', 'Ověř výsledek', 'Za smyčkou znovu ověř spojení. Smyčka mohla skončit i vypršením limitu. Jen při úspěchu vyber z údajů ifconfig první položku pomocí [0] a vypiš IP adresu desky. V simulaci zkrať limit a porovnej výpisy.'],
  ],
  9: [
    ['from machine', 'Spoj dvě čidla', 'Z machine vyber Pin a I2C, z pie_i2c ovladače pro klima a světlo, z time čekání. Založ sběrnici číslo 0 s daty SDA na GP4 a hodinami SCL na GP5. Hodnota 100000 určuje frekvenci hodin v Hz. Obě čidla sdílejí stejnou dvojici vodičů.'],
    ['klima =', 'Rozliš přístroje adresou', 'Na stejnou sběrnici připoj SHT31 pod adresou 0x44 a BH1750 pod 0x23. Předpona 0x značí šestnáctkový zápis. scan vyhledá odpovídající zařízení a print vypíše jejich adresy v desítkové soustavě. Hledej 35 pro světlo a 68 pro klima.'],
    ['while True', 'Zapiš jeden řádek počasí', 'V každém kole přečti ze SHT31 teplotu a relativní vlhkost, z BH1750 osvětlenost. Do výpisu prolož čísla jednotkami v uvozovkách. Počkej půl sekundy a měř znovu. Změň v simulaci pouze osvětlení a ověř, že se mění poslední číslo.'],
  ],
  10: [
    ['from machine', 'Připrav měření světla', 'Pin vybere vývody, I2C zajišťuje přenos, BH1750 čte osvětlenost a sleep_ms vytvoří pauzu. Na sběrnici 0 nastav data GP4 a hodiny GP5 s frekvencí 100 000 Hz. Čidlo pojmenuj svetlo a zvol jeho adresu 0x23.'],
    ['lampa =', 'Rozliš měření a výstup', 'Pro lampu vyber digitální výstup GP0. Ve smyčce přečti osvětlenost v luxech a vypiš ji do terminálu. Uchovej ji v luxy, aby se při rozhodování použilo přesně to číslo, které vidíš.'],
    ['lampa.value', 'Zapni ve tmě', 'Do zápisu na výstup vlož porovnání. Pod 200 lx vyjde True a lampa se rozsvítí. Při přesně 200 lx už je výsledek False. Po 200 ms program měření zopakuje. Vyzkoušej hodnoty těsně pod a těsně nad hranicí.'],
  ],
  11: [
    ['from machine', 'Připrav spolupracující úlohy', 'Pin a I2C řídí vývody a sběrnici, BH1750 čte světlo. Z pie_events vyber plánování, opakování, obě reakce na tlačítko a spuštění. Čekání z asyncio pojmenuj pomocí as jako async_sleep_ms. Při tomto čekání mohou pracovat i ostatní úlohy.'],
    ['sbernice =', 'Pojmenuj vstupy a výstup', 'Na I²C 0 nastav data GP4 a hodiny GP5 na 100 kHz. Čidlo svetlo najdeš na adrese 0x23. Tlačítko start na GP1 má díky PULL_UP v klidu jedničku a při stisku nulu. Pro lampu zvol výstup GP0.'],
    ['async def mereni', 'Napiš reakce', 'Pomocí async def popiš samostatné úlohy. V mereni vyčkej pomocí await na výsledek čidla a vypiš ho v luxech. Během čekání může program zachytit stisk. Při něm rozsviť lampu, při uvolnění ji zhasni. Obě události vypiš, ať poznáš jejich pořadí.'],
    ['async def uvod', 'Naplánuj začátek a opakování', 'V úloze uvod počkej 100 ms a vypiš zprávu. schedule ji naplánuje jednou. every před každým měřením vyčká 400 ms. Předávej jména úloh bez závorek, aby je plánovač mohl zavolat sám.'],
    ['on_press', 'Spusť sledování', 'Přiřaď tlačítku reakce na stisk a uvolnění. Nula v obou blocích označuje stav při stisku. Nakonec run_events spustí připravené úlohy společně. Drž tlačítko několik sekund. Výpis Stisk přijde jednou, zatímco měření pokračuje.'],
  ],
  12: [
    ['from machine', 'Najdi barometr', 'Připrav vývody Pin, sběrnici I2C, ovladač BME280 a čekání sleep_ms. Na sběrnici 0 použij GP4 pro data a GP5 pro hodiny 100 kHz. Čidlo na adrese 0x76 pojmenuj barometr. LED přiřaď výstup GP0.'],
    ['while True', 'Změř tři veličiny', 'Do opakování vlož tři čtení téhož čidla. pressure vrací tlak, air_temperature teplotu a air_humidity relativní vlhkost. Ulož každou hodnotu zvlášť. Ve výpisu doplň postupně hektopascaly, stupně Celsia a procenta.'],
    ['led.value', 'Rozpoznej nízký tlak', 'Porovnej tlak s 1000 hPa a výsledek pošli LED. Po 300 ms začíná další kolo. Vyzkoušej postupně 1013, 1000 a 990 hPa. LED svítí až při poslední hodnotě. K rozpoznání samotného poklesu bys musel uložit i předchozí tlak a porovnat obě měření.'],
  ],
  13: [
    ['from machine', 'Připoj snímač zrychlení', 'Připrav Pin, I2C, ovladač LIS3DH a čekání. Vytvoř sběrnici 0 s daty GP4 a hodinami GP5 na 100 kHz. Na adrese 0x18 pojmenuj čidlo naklon. LED na výstupu GP0 bude hlásit správnou polohu.'],
    ['while True', 'Přečti osy', 'Ve smyčce ulož a vypiš složky zrychlení ve třech směrech. Jednotka g odpovídá přibližně tíhovému zrychlení na Zemi. Když čidlo leží v klidu správnou stranou nahoru, očekávej přibližně 0, 0 a 1.'],
    ['rovne_x =', 'Povol malou odchylku', 'abs odstraní znaménko. Náklon doleva i doprava tak posuzuješ stejně. Každá vodorovná osa musí mít velikost menší než 0,1 g. Spoj obě podmínky pomocí and, které vyžaduje současnou platnost obou.'],
    ['nahoru =', 'Rozliš rub a líc', 'Ověř ještě z větší než 0,9 g. LED zapni pouze při splnění obou požadavků na vodorovnost a orientaci. Po 300 ms znovu měř. Zkus v simulaci 0, 0, −1. Proč by bez posledního testu LED svítila?'],
  ],
  14: [
    ['from machine', 'Připrav dálkoměr', 'Vyber Pin, I2C, ovladač VL53L0X a čekání. Nastav sběrnici 0 s daty na GP4 a hodinami na GP5 při 100 kHz. Adresa 0x29 vybere dálkoměr. LED na GP0 bude výstup pro upozornění. Na desce potřebuješ pie_i2c.py i pie_vl53.py.'],
    ['while True', 'Ošetři chybějící údaj', 'Opakovaně čti distance do proměnné vzdalenost. Nula tu označuje neplatné měření. V takovém případě vypiš zprávu a zhasni LED. Kdybys hned porovnával s mezí 200, nula by vyvolala falešné varování.'],
    ['else:', 'Rozhodni o překážce', 'Do větve Jinak vlož výpis platné vzdálenosti v milimetrech. Pod 200 mm, tedy 20 cm, rozsviť LED. Pauzu 300 ms vlož až za celou podmínku, aby platila pro obě větve. Zkus 450, 200, 100 a 0 mm a porovnej světlo i výpis.'],
  ],
  15: [
    ['from machine', 'Připrav převod napětí na světlo', 'Z machine vyber ADC pro měření napětí, Pin pro výběr vývodu a PWM pro rychlé zapínání a vypínání světla. Z time přidej čekání v milisekundách.'],
    ['potenciometr =', 'Pojmenuj vstup a výstup', 'ADC připoj na GP26. Otáčením potenciometru měníš napětí na jeho prostředním vývodu. LED na GP4 přiřaď PWM, abys mohl měnit podíl času, po který svítí. Tomuto podílu se říká střída.'],
    ['while True', 'Přečti polohu', 'Do nekonečné smyčky vlož přiřazení. read_u16 převede naměřené napětí na číslo od 0 do 65535. Příkaz print ho ukáže v terminálu. Uprostřed dráhy lineárního potenciometru očekávej přibližně 32768.'],
    ['led.duty_u16', 'Předej hodnotu LED', 'duty_u16 používá stejný rozsah, proto mu můžeš naměřené číslo předat přímo. Při 32768 je LED zapnutá asi polovinu času. Pauza 50 ms zpomalí výpis, PWM mezitím pokračuje. Zkus dosadit 65535 − poten_hodnota pomocí bloku odčítání a sleduj směr změny.'],
  ],
  16: [
    ['from machine', 'Rozděl světlo na tři kanály', 'Importuj Pin pro vývody, PWM pro řízení jasu a sleep_ms pro čekání. V jednom pouzdře RGB LED jsou tři světla. Připoj červené na GP0, zelené na GP1 a modré na GP2. Každému přiřaď samostatný výstup PWM.'],
    ['while True', 'Namíchej teplý odstín', 'Ve smyčce nastav každému kanálu střídu pomocí duty_u16. Červená s hodnotou 65535 svítí stále, zelená s 32768 přibližně polovinu času a modrá s nulou vůbec. Jejich světlo se sčítá. Nech směs svítit 1000 ms, tedy sekundu.'],
    ['cervena.duty_u16(0)', 'Vyměň červenou za modrou', 'Stále uvnitř smyčky vypni červenou, ponech polovinu zelené a zapni naplno modrou. Po další sekundě se smyčka vrátí k první směsi. Nastav zelenou v obou směsích na nulu. Které dvě barvy se teď budou střídat?'],
  ],
}
