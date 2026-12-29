# b(M)acke the Pi

České prostředí pro Raspberry Pi Pico W / WH. [Otevřít aplikaci](https://etcharion.github.io/PiPython/)

Pro spuštění online verze použij [návod k Firebase krok za krokem](FIREBASE.md). Web hostuje GitHub Pages. Přihlášení a knihovna se zapnou po nastavení proměnné `VITE_FIREBASE_CONFIG` v GitHub Actions.

## Začínáme

1. Aplikace se otevře s prázdným projektem. Další založíš přes **+**. Pod logem nebo názvem projektu najdeš ukázky a otevření souboru z PC.
2. Přetáhni příkaz do příslušné části. Program se vykonává shora dolů přes importy, připojení komponent, počáteční proměnné a definice funkcí až do **Program · main**. Znaménko u nadpisu část sbalí nebo rozbalí. Sbalení nemění běh programu. Kliknutí na blok ukáže jeho Python. Odpojené bloky zůstanou v projektu, ale nevykonají se.
3. Do bílého pole napiš hodnotu nebo přetáhni výraz. V **Proměnné a seznamy › Moje názvy** jsou pojmenované objekty. Proměnnou můžeš přetáhnout i na jméno vlevo v přiřazení nebo do prvního pole bloku **zvyš o**. Tlačítko je vstup, pro zjištění jeho stavu použij value(). Výstupní pin lze přepínat pomocí toggle().
4. V nabídce **Funkce** vytvoř definici funkce, pojmenuj ji a přidej parametry oddělené čárkou. Do jejího těla přetáhni **vrať**. V **Moje funkce** pod Funkcemi najdeš volání jako příkaz i jako hodnotu do jiného bloku. Zapoj definici do programu před použitím.
5. Pro pokračování šipkou klikni na malinové **+** u konce skupiny a vyber první příkaz volné skupiny. Přerušovaná šipka ukazuje návrat z těla smyčky nebo větve. U podmínky lze stejným způsobem zapojit **Ano** a **Ne**. Po větvi následuje společné pokračování. Pro opakování použij smyčku.
6. V zapojení otevři **＋ Součástka** a vyber dlaždici. Hledej podle označení nebo běžného názvu. Filtr **Jen podle importů** vždy ponechá pasivní součástky. Přetáhni štítek na pole nebo klikni na první otvor. Zelený náhled ukazuje rozteč a popisky všech vývodů. Červený vysvětlí kolizi, přesah nebo spojené vývody. Tlačítko patří mezi E a F. Pravým tlačítkem na poli nebo šipkou ↻ otoč náhled. Tlačítka a pouzdra přes střed pole se obracejí o 180°, ostatní díly po 90°. Esc ruší umístění. Osazenou součástku přesuň tažením za tělo nebo přes ↗ v seznamu. Vodiče zůstávají na původních otvorech. Pravým tlačítkem na těle součástky otevřeš její nastavení. Tlačítko můžeš držet přímo v zapojení. Ikony s postranním pruhem otevírají i zavírají levý a pravý panel.

Ikonou čtyř rohů vpravo vedle přepínačů editoru zvětšíš pracovní plochu. Stejným tlačítkem vrátíš původní panely. Dvěma prsty posouvej blokovou plochu do stran i nahoru a dolů. Roztažením prstů přibližuj, stažením oddaluj. Myší použij Ctrl a kolečko.

Disketa po přihlášení ukládá online. Bez účtu stáhne celý projekt. ▶ π spustí program na připojeném Pico bez přepsání main.py. Tečka u π ukazuje stav připojení a otevře správu desky. ▶ s obrazovkou spustí simulaci. Běžící program zastavíš čtvercem na stejném místě.

## Výuka a projektová wiki

Začni projektem **Ahoj, Pico**. Pokračuj přes **Proměnná a počítání**, **Opakuj 10×** a **Rozhodni se** k projektu **Blikni LED na desce**. Všech pět vyzkoušíš bez přídavných součástek. Karty hodnotí zvlášť náročnost programu a zapojení. Jedna tečka znamená nejjednodušší, čtyři nejnáročnější. Štítek Zapojení chybí u projektů bez vodičů.

Z úvodu Výuky otevřeš vysvětlení nových pojmů. Tlačítko **‹ Zpět** ve wiki tě vrátí do návodu. V **Principech** najdeš postup od prvního programu až po elektroniku a souběžné úlohy. Každé téma začíná odstavcem **K čemu to je** a ukázku uvidíš v blocích i v Pythonu. V části **Pojmy** můžeš vyhledat třeba střídu nebo PULL_UP.

Otevři ukázku a vpravo vedle **Nápovědy** vyber **Výuka**. **Začít** tě provede po jednotlivých součástkách, vodičích a úsecích programu. **Sestavit na poli** připne aktuální krok nad zapojení. Ve skupině stejných dílů nebo několika vodičů se zvýraznění posune po každé shodě samo. Šipkou přejdeš k další skupině. Klikni na první uvedený otvor, aby se u dílů s různou roztečí použila rozteč vzoru. Odpor nastav v seznamu součástek. Na skutečné desce ověř také díly, které už model zahrnuje, například dělič nebo převodník úrovní.

V části **Kód** uvidíš bloky i odpovídající Python. Rozbal **Kde najdu bloky a kam je připojím?**. U každého příkazu najdeš skupinu v paletě a místo připojení. Odsazené položky ukazují, co vložit do políček. U prázdného programu můžeš doplnit importy jedním tlačítkem. Každý krok porovnává tvůj zápis se vzorem. Kontrola toleruje přejmenování proměnných, ale neumí posoudit všechna správná řešení. Výsledek proto vyzkoušej v simulaci. Tlačítko **Diagram** ukazuje smyčky a větve vzorového programu. Kliknutím na příkaz otevřeš vysvětlení. Návod vychází z původní ukázky i po tvých úpravách.

Přes **Restart výukového projektu** můžeš vymazat kód, zapojení nebo obojí, případně obnovit hotový vzor. Volbu potvrď. Vlastní řešení si předem ulož jako nový projekt. Soubor .pipython si pamatuje, ke které ukázce patří. Samotný soubor .py ukládá jen program.

Po vymazání obou částí zvol **Sestavit na poli**. Malinový kroužek označí otvor pro díl nebo oba konce vodiče. Nad polem najdeš jméno dílu z katalogu, upozornění na jinou hodnotu rezistoru a potvrzení shody s konkrétním krokem. Jiné funkční rozmístění se může od vzoru lišit.

**Nápověda** otevírá projektovou wiki i v prázdném projektu. V **Bloky a příkazy** zvol **Proměnné a seznamy** a vyhledej n-tici. Uvidíš zvlášť příkaz s přiřazením a hodnotu do políčka. Přes **Vyzkoušet blok** můžeš měnit hodnoty, rozbalovat nabídky a sledovat odpovídající Python. U n-tice zkus přidat prvek pomocí + a pravým tlačítkem ho odebrat. Změny v ukázce zůstanou oddělené od práce v editoru, dokud nepoužiješ **Vložit do programu**. V **Principech** najdeš porovnání n-tice, seznamu a slovníku. V **Součástkách** otevři třeba potenciometr a prohlédni si zapojení a importy.

Další čtení nabízí [MicroPython pro RP2](https://docs.micropython.org/en/latest/rp2/quickref.html), [vývody Pico W](https://datasheets.raspberrypi.com/picow/pico-w-datasheet.pdf) a [doporučení k LED páskům](https://learn.adafruit.com/adafruit-neopixel-uberguide/best-practices).

## Větší zapojení a simulace

Pravým tlačítkem na dílu v katalogu otevři schéma vývodů, potřebné další díly a importy. Po osazení zvol pravým tlačítkem **Jak zapojit součástku**. V seznamu najdeš díly pod polem, na kterém leží.

Tlačítko **Schéma** vpravo v řádku s nadpisem **Součástky** zobrazí elektrické uzly aktuálního projektu i za běhu simulace. Klikni na spoj a sleduj zvýrazněné vývody. Tečka znamená spoj, křížení bez tečky se nepropojuje. Vpravo najdeš čísla polí, řady a vodiče ve skutečných barvách. Tlačítko s vodičem tě vrátí na pole a zvýrazní ho. Uzly N1, N2 a další nejsou přímo připojené na pin Pica. Rezistor tvoří hranici dvou uzlů.

V katalogu vyber **Breadboard**. Další pole přibude pod předchozí. Jeho řady i napájecí lišty jsou samostatné. Spoj je vodiči. Vodič začínající na GND je černý, na 3V3 červený. Při opačném směru platí zvolená barva. Klikni na hotový vodič a vyber novou barvu v liště. V úzkém panelu otevře paletu tlačítko s aktuální barvou.

Během simulace táhni po potenciometru doprava či nahoru pro zvýšení hodnoty. Tlačítko podrž, pohybový senzor přepni kliknutím. Kliknutím na složitější čidlo otevři jeho posuvníky.

Simulace vyžaduje stejné importy jako Pico. Příkaz `input` nemá kam přijmout odpověď, hodnotu proto zapiš do proměnné nebo použij tlačítko. Schéma velkého zapojení sbalí stejné větve do jedné, tlačítko **Rozbalit stejné větve** ukáže všechny.

V seznamu **Součástky** vyber pro každý vstup stálou hodnotu, postupné změny nebo zcela náhodné změny. **Nastavit všem** sjednotí režimy. **Spustit změny** je spustí společně. Při pozastavení změn program dál čte poslední hodnoty. Do projektu se uloží režimy a ruční nastavení, náhodné vzorky se neukládají.

Okrové dlaždice v knihovně označují ukázky se štítkem obtížnosti. Název a barvu otevřeného projektu měníš v horním pruhu okna, u ostatních projektů tužkou na dlaždici. Štítky popisují téma a obtížnost. Filtr součástek vychází z osazení uložených projektů i ukázek.

## Pohyb, ovládání a displeje

V knihovně ukázek otevři projekt a spusť simulaci. V katalogu otevři pravým tlačítkem na dílu návod. Na osazeném dílu vyber **Jak zapojit součástku**. V návodu rozbal **Mapa vývodů Pico W / WH** a klikni na fyzické číslo. Pro jednu LED na 3,3 V rozbal **Rezistor pro LED a barevné proužky**. Zadej úbytek napětí na LED a proud v mA. Kalkulačka ukazuje výpočet a hodnotu z řady E12 s rezervou pro toleranci ±5 %.

| Ukázka | Co vyzkoušet |
| --- | --- |
| DC motor · Rozběh | Sleduj značku na rotoru při změnách střídy PWM. Změň posloupnost hodnot. |
| Servo · Závora | Ponech 50 Hz a změň seznam úhlů. Sleduj polohu ramene. |
| H-můstek · Změna směru | Porovnej směr před zastavením a po něm. Záporné procento značí opačný směr. |
| Krokový motor · Čtvrt otáčky | Změň znaménko počtu půlkroků nebo prodlevu mezi nimi. |
| Tranzistor · Spínač LED | Sleduj, jak výstup na bázi řídí LED v kolektorovém obvodu. |
| Joystick · Souřadnice | Posuň páčku v obou osách a zaškrtni stisk. V terminálu čti zleva polohu X, polohu Y a stav tlačítka. Při stisku se poslední číslo změní z 1 na 0. |
| WS2812B · Běžící světlo | Uprav barvu a dobu čekání. Pásek má osm LED číslovaných od nuly. |
| Klávesnice · Znak | Kliknutím vyber jednu klávesu. Dalším kliknutím ji uvolni. |
| OLED · První kresba | Změň text a polohu bodů. Počátek souřadnic je vlevo nahoře. |

Pro krokový motor, pásek, maticovou klávesnici a OLED používají ukázky aktuální [pie_kit.py](public/pie_kit.py). Starší soubor na desce před výměnou zálohuj. Pásek využívá modul neopixel a OLED modul framebuf ve firmwaru. Modely předpokládají 5V 28BYJ-48 s ULN2003, kanál A modulu DRV8833, SSD1306 128 × 64 na 0x3C a pásek s převodníkem úrovní. U serva ukázka mapuje 0 až 180° na 1 až 2 ms. Skutečné meze závisejí na servu.

Animace ukazuje povely programu. Simulace nepočítá zatížení, moment, prokluz, skutečné otáčky ani mezní proud. Před fyzickou zkouškou ověř konkrétní modul, zdroj, ochrany a zapojení podle dokumentace. Výkonové spoje motorů veď mimo nepájivé pole a Pico. Viz [DRV8833](https://www.pololu.com/file/0J534/drv8833.pdf#page=9), [NeoPixel](https://learn.adafruit.com/adafruit-neopixel-uberguide/best-practices) a [MicroPython pro RP2](https://docs.micropython.org/en/latest/rp2/quickref.html).

## Stmívač a zapojení

V nabídce projektů otevři **Stmívač · Potenciometr a LED**. Spusť simulaci a posuň potenciometr od nuly do poloviny. Vedle LED uvidíš přibližně 50 %. Zkus předpovědět, co se stane, když místo měření pošleš na výstup jeho rozdíl od 65535.

- Prostřední vývod potenciometru vede na GP26 (ADC0). Krajní jsou na 3V3 a GND. LED s předřadným rezistorem je mezi GP4 a GND. `read_u16()` i `duty_u16()` používají rozsah 0 až 65535, takže hodnotu můžeš předat přímo. Čekání 50 ms jen zpomaluje výpis. Procenta ukazují podíl času, kdy LED svítí. Skutečný vjem jasu se může lišit. [MicroPython pro RP2](https://docs.micropython.org/en/latest/rp2/quickref.html)
- Najeď na součástku pro označení jednotlivých vývodů. Na pinu Pico se zobrazí jeho funkce. Pro externí analogové měření jsou na Pico W vyvedené GP26, GP27 a GP28. [Schéma Pico W](https://datasheets.raspberrypi.com/picow/pico-w-datasheet.pdf) a [funkce GPIO](https://www.raspberrypi.com/documentation/pico-sdk/hardware.html)
- Klikni na vodič v nákresu nebo na jeho barevný řádek v seznamu **Vodiče**. Zkontroluj zvýrazněnou trasu. Součástku nebo vodič vyber kliknutím a smaž klávesou Del. Koš v liště zapne mazání kliknutím. Ctrl+Z (na Macu ⌘Z) vrací úpravy zapojení, bloků i Pythonu v pořadí změn. Ctrl+Shift+Z změnu zopakuje.

## První program krok za krokem

1. V novém projektu v části **Program · main** klikni na **＋ Počítej do 5**. Zkus předpovědět první číslo, které se vypíše. Tlačítka se zobrazí jen v prázdném hlavním programu.
2. Vyber **Vedle sebe** a **stopy** (Krok). První kliknutí zastaví simulaci před prvním příkazem. Žlutý obrys označuje blok na řadě, žlutý pruh jeho řádek v Pythonu. V části **Importy knihoven** najdeš i automaticky doplněné bloky.
3. Každým dalším krokem proveď příkaz. V **Proměnné** sleduj hodnotu `i` a v **Terminálu** ji porovnej s výsledkem `i + 1`. Při změně se vedle nové hodnoty ukáže i předchozí. **Pomalu** postupuje automaticky. V běžné rychlosti se zobrazuje jen výběr kroků. Číslo řádku tě přenese k příkazu.
4. Spusť ukázku **Barometr · Mez tlaku**. Otevři **Graf**, vyber `tlak` a pohybuj posuvníkem. Graf ukazuje až 90 posledních vzorků vybrané číselné proměnné v pořadí pozorování. Rozestupy neznamenají sekundy. Rychlé změny mezi vzorky se mohou ztratit. Po přirozeném skončení výsledky zůstanou dostupné. Zastavení nebo nové spuštění je vymaže.
5. Upozornění **Mimo main** tě zavede k odložené skupině. **Zkontroluj bloky** ukáže radu a při chybějících hodnotách vyhledá nedoplněný blok. Dalším kliknutím projdeš další místa.

Bloky jde vkládat i klávesnicí. Napiš hledané slovo do pole **Hledat blok**, šipkami vyber blok a potvrď klávesou Enter. Blok přijde za vybraný příkaz, po Esc na konec programu. V Pythonu klávesa Tab doplní nabízené slovo nebo odsadí řádek, Enter řádek vždy ukončí.

Chceš zjistit, proč se provedla konkrétní větev? Klikni pravým tlačítkem na první příkaz uvnitř větve a vyber **Přidat bod zastavení**. V Pythonu stačí kliknout na číslo řádku nebo vlevo od něj. Po spuštění se simulace zastaví **před** označeným příkazem pokaždé, když na něj dojde. Tlačítkem **Krok** ho provedeš, pomocí **Pokračovat** spustíš další běh.

U podmínek uvidíš poslední výsledek **Ano** nebo **Ne**. U přiřazení je aktuální hodnota proměnné. V panelu **Proměnné** rozklikni název seznamu nebo slovníku. Uvidíš indexy nebo klíče a jejich hodnoty. Náhled ukazuje prvních 40 položek až u 12 kolekcí. Body zastavení se ukládají v projektu `.pipython`. Při ruční změně Pythonu se posunou se svým řádkem.

Krokování je pomůcka simulátoru. Při jednotlivých krocích přeskočí čekání a při pomalém běhu mění časování. U souběžných úloh se může jako další zvýraznit příkaz jiné úlohy. Změna programu zastaví původní běh. Do souboru .py ani na Pico se sledování nepřidává.

## Ruční úpravy Pythonu

V režimu **Vedle sebe** zkus změnit číslo v příkazu připojeném šipkou. Editor ověří, že upravené bloky vytvoří přesně stejný Python. Při shodě zachová polohy skupin, odkazy i odloženou práci. Do souvislé řady můžeš také přidat nebo z ní odebrat jednoduchý příkaz.

Když je příkaz rozepsaný nebo změna vyžaduje jiné uspořádání, bloky zůstanou dočasně jen pro čtení. Pokračuj v psaní nebo zvol **Vrátit původní Python** pro návrat k poslednímu stavu shodnému s bloky. Soubor .pipython uloží i rozepsaný text a původní rozložení. Volbu **Nové rozložení** potvrď jen tehdy, když můžeš zahodit staré šipky, polohy a odložené bloky.

## Jak skládat bloky

V ukázce **Jingle Bells** začni prázdným seznamem melodie. V nabídce **Proměnné a seznamy** vyber **… = prázdný seznam** a potom připoj blok **do seznamu … přidej**. Vlož do něj dvojici hodnot. První určuje frekvenci tónu v Hz, druhá jeho délku v ms. Smyčka potom dvojice postupně přehrává.

Seznamy, slovníky a n-tice mají samostatné vstupy pro jednotlivé prvky. Převod zachová mezery a koncové čárky podporovaných kolekcí. Jednoduchá přiřazení jako `barvy = [1,2, 3]` nebo `vysledek = prevod(20, minimum=5)` mohou mít hodnoty rozložené na více řádcích. Při výběru bloku uvnitř funkce se v nabídce jmen zohlední parametry, místní názvy a deklarace global. U složitějšího ručního kódu si před převodem ulož originál.

- Dole v nabídce bloků otevři **trychtýřem** výběr viditelných komponent. Při každém otevření projektu je **oko** zapnuté. Automaticky skryje bloky, kterým v programu chybí importy nebo potřebné pojmenované objekty. Schová i kategorie, ve kterých pak nic nezbude, jen **Připojení komponent** zůstává a v prázdném projektu nabídne první knihovnu. Počítají se i automatické importy. Dalším kliknutím omezení vypneš. Oba filtry platí i při hledání a nemění program ani zapojení. V části **Kategorie a příkazy** vybereš, které kategorie, jednotlivé bloky a položky Mojí knihovny projekt ukazuje. Výběr komponent, kategorií i příkazů se uloží s projektem.
- Kategorie jsou seřazené podle účelu. **Čtení** zjišťuje stav čidel a tlačítek, **Ovládání** působí na okolí. Uvnitř jsou příkazy pod nadpisem součástky, které patří. Společné příkazy, například zapni nebo střída PWM, proto najdeš u LED, motoru i bzučáku. Jakmile součástku zapojíš, nabídka podle vývodu pozná, co na něm je, a ostatní nadpisy skryje. S vypnutým okem se podkategorie rozbalují kliknutím. Na nákresu Pico poznáš zemní piny GND a AGND podle čtvercového rámečku.
- V **Další Python** vlož `try` a přes **+ větev** přidej `except` pro zachycení chyby nebo `finally` pro úklid po skončení. Můžeš použít obě větve. Pravým tlačítkem na bloku větev odebereš. Její obsah zůstane vedle programu.

- Do hledání zkus zadat „zvuk“, „světlo“, „teplota“ nebo „náklon“. Funguje i zápis bez diakritiky, anglicky (`delay`, `turn left`) a jinými slovy pro totéž. Čísla a slova jako „na“ nebo „the“ hledání vynechá. Přes pravé tlačítko a **Nápověda k bloku** otevřeš vysvětlení s ukázkou v blocích i v Pythonu.
- Importy, připojení komponent a definice funkcí mají vlastní části. Ve **Funkcích** můžeš vedle sebe položit více definic. Fialová šipka označuje začátek volně rozmístěných funkcí. Malinovým **+** u konce první definice propoj další. V ostatních částech polož další skupinu napravo od první a připoj ji šipkou. Samotná poloha neurčuje pořadí příkazů.
- Skupiny zůstávají tam, kam je položíš. Když blok naroste přes sousední skupinu, ta uhne a po uvolnění místa se vrátí. Celou plochu přerovná jen tlačítko **Uspořádat**. Skupiny složí vedle sebe podle pořadí v programu, **Zpět** vrátí původní rozložení.
- U **pro prvek v** přidává **+** další jména. Dvě jména použij, když každá položka obsahuje dvojici, například tón a délku. U číselného rozsahu přidá **+** začátek a potom krok.
- V **Podmínkách** najdeš `True`, `False` i porovnání. Vstup můžeš číst přímo z **Čtení**. Nula v podmínce znamená nepravdu, jednička pravdu. U tlačítka s PULL_UP znamená stisk nulu.
- V bloku **pokud** přidá horní bílé **+** další podmínku. Ve výběru změň „a zároveň“ na „nebo“. Spodní **+ větev** nabízí „jinak pokud“ a „jinak“. Stejné horní **+** najdeš u „dokud platí“.
- **Proměnné a seznamy** obsahují proměnné, funkce, seznamy a slovníky. Vlož hodnoty do bílých políček, další položku nebo dvojici přidá **+**. V **Matematice** můžeš také náhodně vybrat položku z neprázdného seznamu nebo vlastních možností.
- Šedá barva v nabídce upozorňuje na chybějící import. Po zapojení příkazu nebo definice součástky se potřebný import doplní v blocích i Pythonu. Po smazání příkazu zůstane. Výběr ADC nebo PWM doplní také Pin. Položky ze stejné knihovny leží v bloku vedle sebe. Přidej je tlačítkem + a jednotlivě odeber pravým tlačítkem. Čtení ADC se při zapnutém oku objeví až po pojmenování analogového vstupu.
- V zapojení mění **−** a **+** velikost celého nákresu. Kliknutí na procenta obnoví 100 %. Funguje i Ctrl s kolečkem.
- Ve **Wi-Fi** vytvoř stanici, zapni ji a připoj k síti. Před čtením adresy ověř `isconnected()`. Simulace používá virtuální stanici bez skutečné sítě. **Heslo zadané přímo do programu je čitelné i v exportu. Projekt s heslem nesdílej.**

### Moje knihovna

Poslední kategorie v nabídce bloků patří tvým vlastním funkcím a programům. Použiješ je v dalších projektech.

1. Otevři **Moje knihovna** a zvol **+ Uložit program nebo funkci**. Funkci uložíš také pravým tlačítkem na bloku **definuj**. Stejné okno najdeš i pod názvem projektu.
2. Vyber, co uložit, napiš název a případně zvol kategorii. Mezery a háčky se v názvu upraví, aby mu Python rozuměl.
3. V jiném projektu přetáhni blok z knihovny do programu.

**Funkce** se do programu zkopíruje i s importy, součástkami, proměnnými a dalšími funkcemi, které používá. Co už program pod stejným názvem má, to se nepřidá znovu. Zkontroluj čísla vývodů. Úprava vložené funkce knihovnu nezmění.

**Program** se připojí importem, například `from moje_show import moje_show`, a spustí se příkazem `moje_show()`. Jeho součástky se připraví už při importu, příkazy čekají na zavolání. Program s nekonečnou smyčkou se po zavolání nevrátí. V režimu Python stačí import napsat. Projekt si nese vlastní kopii programu, proto funguje i tomu, komu ho pošleš. Na Pico se program nahraje jako samostatný soubor .py, do Raspberry Pi putuje uvnitř hlavního programu. Krokování ho bere jako jeden příkaz.

Na Raspberry Pi může program z knihovny běžet zároveň se zbytkem, vlastní funkci kolem něj psát nemusíš. V bloku **spusť souběžně funkci** ho vyber podle jména nebo přetáhni hotový blok z Mojí knihovny. Import se doplní sám a kód zůstane ve svém souboru. Když blok s programem pustíš do části **Funkce**, vloží se celý jako funkce, kterou můžeš upravit. Součástky a proměnné stejného názvu pak má společné s tvým programem.

Tlačítko **Uspořádat knihovnu** otevře přejmenování, mazání a vlastní kategorie. Uložení pod stejným názvem nahradí starší podobu. Knihovna zůstává jen v prohlížeči, ve kterém vznikla, i pro ostatní, kdo ho používají pod stejným profilem. Na jiný počítač ji přeneseš přes **Stáhnout knihovnu** a **Načíst ze souboru**. Neukládej do ní programy s hesly.

### Úpravy a další ukázky

- Pravým tlačítkem na bloku vyber číslo položky, dvojice, přidané podmínky nebo větve, kterou chceš odebrat. Vnořené bloky se odloží vedle programu. Zpět vrátí i ručně napsané hodnoty.
- Změníš-li parametry funkce, klikni pravým tlačítkem na její volání a zvol **Aktualizovat parametry**. Shodné názvy mají přednost před pořadím. Doplň nová bílá políčka.
- **Proměnné a seznamy** nabízejí čtení slovníku s náhradní hodnotou pro chybějící klíč. Ve **Vstup a výpis textu** najdeš také výpis s tlačítkem + a vlastním oddělovačem. Oddělovač se zobrazí od dvou hodnot. V nabídce bílého políčka zvol `" "` a mezi uvozovky napiš text. Najdeš tam i převod na celé číslo `int`, desetinné číslo `float` a text `str`.
- U čekání přepneš ms a s. Číslo v poli zůstává stejné. V ukázce **Čas bez čekání** bliká LED pomocí časových značek. Pro sestupnou řadu použij záporný krok. Konec rozsahu se nezapočítává.
- Ukázka **Wi-Fi s limitem** čeká na spojení nejvýš 10 sekund. V simulaci používá cvičnou síť. Na Pico vyžaduje samostatný soubor `wifi_config.py` s proměnnými `SSID` a `PASSWORD`. Tento soubor si připrav pouze na desce. IDE ho nepřenáší ani nepřidává do exportu. U vkládání vlastních bloků vyber ve Wi-Fi import obou názvů a připojení s těmito proměnnými.

## Od hladiny k binárnímu čítači

V nabídce pod logem otevři ukázku, spusť simulaci a pravým tlačítkem na součástce si prohlédni zapojení. Pouzdra patří přes mezeru E/F. Před zapojením ověř orientaci a pořadí pinů v katalogovém listu konkrétního výrobku. Pro Pico se po potvrzení nabízí [pie_kit.py](public/pie_kit.py). Při samostatném exportu Pythonu zkopíruj knihovnu na desku také.

| Ukázka | Zapojení v modelu | Úkol |
| --- | --- | --- |
| LED sloupec · Hladina | A1 až A10 na GP0 až GP9, každý přes vlastní 1 kΩ. Všechny katody na GND. | Porovnej `level(5)` a `bars(5)`. Proč při druhém příkazu svítí jen první a třetí políčko? |
| 74HC595 · Binární čítač | DS na GP2, SHCP na GP3, STCP na GP4. VCC a /MR na 3V3, /OE a GND na zem. Na desce přidej 100 nF mezi napájecí piny čipu. | Zastav se u 7 a předpověz, které výstupy se změní u 8. Zkus `write_byte(85)` a `write_byte(170)`. |
| Sedmisegment · Odpočet | Jedna číslice se společnou katodou. Oba společné piny na GND, a–g a dp postupně přes osm rezistorů 1 kΩ na GP0 až GP7. | Porovnej `digit(0)` s `segments(63)`. Přičti 128 k masce. Co se změní? |

U [74HC595](https://www.ti.com/product/SN74HC595B) posune vzestupná hrana CLK bit z DS dovnitř. Hrana LAT zveřejní celý bajt. Barevná políčka H až A jsou virtuální sondy. Samotný čip nemá kontrolky. Pro sledování na stole přidej z každého použitého Q vlastní rezistor 1 kΩ a LED k zemi. Simulátor ukazuje stav výstupů, další obvody z Q nenapájí.

## Školní sada a Pico W / WH

GPIO pracují na 3,3 V. [VBUS na Picu](https://datasheets.raspberrypi.com/picow/pico-w-datasheet.pdf) má 5 V při napájení z USB. U modulů Grove se řiď popisky na desce, NC ponech volný. Propoj zem signálu s GND. V simulaci nastavuješ vstupy pod schématem.

- **Světlo a zvuk** porovnává vzorky ADC. [Light v1.2](https://wiki.seeedstudio.com/Grove-Light_Sensor/) má 3V3 a SIG na GP26. [Sound v1.6](https://wiki.seeedstudio.com/Grove-Sound_Sensor/) má 5 V. Ve schématu je v modelu modulu zahrnutý dělič. Fyzicky dej 10 kΩ mezi SIG a GP27 a 15 kΩ mezi GP27 a zem. Při 5 V tak dostaneš 3 V. Procenta nastavují relativní signál, bez kalibrace neurčuješ luxy ani decibely.
- **Pohyb a relé** používá digitální vstup GP2 s PULL_DOWN a výstup GP3. U PIR HW-416A před připojením ověř pořadí pinů a změř maximum OUT do 3,3 V při napájení 5 V. [Relay v1.2](https://wiki.seeedstudio.com/Grove-Relay/) napájej z 3V3 s rezervou na odběr 100 mA. Na kontaktech ve škole používej jen bezpečné malé napětí. Síťové napětí nepřipojuj.
- **Ultrazvuk** používá [Ranger V2.0](https://wiki.seeedstudio.com/Grove-Ultrasonic_Ranger/) na 3V3. GP2 vyšle impulz a přepne se na vstup pro měření délky odezvy. Nastav v simulaci nulu a vyzkoušej větev bez odezvy.
- **Klima na LCD** čte každé dvě sekundy teplotu a vlhkost na GP2. Z rubu desky nelze určit osazený senzor. Ukázka předpokládá [DHT11](https://wiki.seeedstudio.com/Grove-TemperatureAndHumidity_Sensor/), pro DHT22 změň číslo 11 na 22. Firmware musí obsahovat modul `dht`. [LCD RGB Backlight V4.0](https://wiki.seeedstudio.com/Grove-LCD_RGB_Backlight/) používá 0x3E pro text a 0x62 pro barvu. Model zahrnuje obousměrný převodník I²C. Fyzicky připoj jeho stranu LV na 3V3 a GP4/GP5, stranu HV na 5 V a SDA/SCL displeje. Zkus při překročení teplotního prahu změnit barvu podsvícení.
- **Časovaný impulz** sepne [LR7843](https://www.laskakit.cz/en/pwm-mosfet-modul-lr7843--30vdc-161a/) na 1,5 s. GP2 patří na PWM, GND na řídicí zem. [Čerpadlo](https://www.laskakit.cz/en/ponorne-mini-cerpadlo-ultra-tiche-dc-3-6v-120-l-h/) odebírá při 5 V přibližně 1 A. Použij samostatný jištěný zdroj s rezervou pro rozběh. Silové spoje veď mimo nepájivé pole, Pico i USB počítače. Čerpadlo před startem ponoř, elektroniku ponech v suchu. Předem ověř spínání konkrétního modulu při 5 V. Paralelně k motoru dej ochrannou diodu s proudovou rezervou, proužkem k plusu. [1N5819](https://www.vishay.com/en/diodes/schottky/do41-204al/) má jmenovitě 1 A, proto ji ukázka automaticky nepovažuje za postačující. Kondenzátor 470 µF patří paralelně ke zdroji, záporným proužkem na mínus. Ověř napěťový údaj. Blok finally vypne výstup při běžné výjimce, při resetu je nutné zajistit vypnutí i hardwarově.

Model ověřuje zapojení a polaritu. Nepočítá přechodové děje, zatížení ani mechaniku motoru. XFW-USB4 je v nabídce jako pasivní adaptér pro výuku značení vývodů, pouze s externím napájením. Data D− a D+ nech volná. Kamerové moduly Raspberry Pi Camera V2 a V2.1 vyžadují [rozhraní CSI, které Pico nemá](https://forums.raspberrypi.com/viewtopic.php?t=336283).

## RGB LED a míchání barev

Spusť ukázku **RGB LED · Míchání barev**. Než změníš hodnotu zeleného kanálu z 32768 na 0 v obou částech smyčky, zkus předpovědět výsledné barvy. Porovnej výsledek se simulací. Pak zkus rozsvítit všechny tři kanály stejnou intenzitou.

Model má společnou katodu na GND. Červená, zelená a modrá používají GP0, GP1 a GP2, každá přes svůj rezistor 330 Ω. Pro zapnutí a vypnutí stačí bloky digitálního výstupu, pro plynulé míchání použij tři výstupy PWM. U skutečné diody ověř typ a pořadí vývodů podle její dokumentace. Simulace zobrazuje poměr hodnot PWM a nepočítá skutečný proud ani světelný výkon.

## I²C a senzory

**Pro první měření** najdi v Připojení komponent přímo BH1750, pojmenuj ho třeba `svetlo` a vyber SDA GP4 a SCL GP5. V zapojení použij stejné piny a výchozí adresu 0x23. Do výpisu přetáhni osvětlenost z Čtení a vyber `svetlo`. Přidáš-li na stejné piny SHT31, editor v Pythonu vytvoří jedinou společnou sběrnici. Pro zachování jednoduchých bloků ulož projekt jako `.pipython`. Při načtení samotného Pythonu uvidíš sběrnici samostatně.

**Pro jinou adresu nebo hledání zařízení** nejprve vytvoř pojmenovanou sběrnici. Vyhledej „externí“ a v bloku s adresou zvol jeden z pěti podporovaných modelů. Na stejné piny pak můžeš přidávat také jednoduché bloky. Pokud chceš dvě čidla BH1750, jedno musí být fyzicky nastaveno na druhou adresu.

V ukázce **I²C · Počasí ve třídě** spusť simulaci. V zapojení změň teplotu, vlhkost a osvětlenost. Výpis začíná seznamem adres `[35, 68]`. Jde o desetinný zápis adres 0x23 a 0x44. Uprav adresu SHT31 jen v zapojení a sleduj chybu. Potom ji sjednoť s adresou v bloku a spusť program znovu.

1. V **Připojení komponent** vytvoř sběrnici a pojmenuj ji. Pro I²C 0 použij SDA na GP4 a SCL na GP5. Pro I²C 1 můžeš použít GP2 a GP3. Blok **Najdi adresy** můžeš vložit přímo do výpisu.
2. V zapojení vyber modul. Usaď ho do čtyř sousedních otvorů, například E8 až E11. K A8 až A11 pak přiveď postupně napájení, zem, SDA a SCL. V ukázkách mají oba moduly společné 3V3, GND a oba signálové vodiče. Na skutečném modulu zkontroluj pořadí podle popisků a použij moduly pro 3,3 V s pull-up rezistory na obou linkách k 3,3 V. Simulace neověřuje elektrické parametry.
3. Připoj pojmenované čidlo ke sběrnici. Pro SHT31 zvol 0x44 nebo 0x45, pro BH1750 0x23 nebo 0x5C podle skutečného nastavení modulu. Adresa musí být na dané sběrnici jedinečná. Změna v simulátoru nepřenastaví fyzické čidlo.
4. V **Čtení** přetáhni měření do proměnné, porovnání nebo výpisu. V ukázce **I²C · Automatická lampička** se LED rozsvítí pod 200 lx. Vyzkoušej změnit mez a porovnej výsledek s hodnotou z fotorezistoru.
5. Na Pico vyžaduje měření [pie_i2c.py](public/pie_i2c.py). IDE při přenosu nabídne instalaci chybějící knihovny. Při samostatném exportu Pythonu přenes na desku i tento soubor. Simulace podporuje scan a měřicí příkazy všech pěti čidel.

Podklady pro ovladač a zapojení jsou [MicroPython I²C](https://docs.micropython.org/en/latest/library/machine.I2C.html), [RP2](https://docs.micropython.org/en/latest/rp2/quickref.html), [SHT3x-DIS](https://sensirion.com/media/documents/213E6A3B/63A5A569/Datasheet_SHT3x_DIS.pdf) a [BH1750FVI](https://www.mouser.com/datasheet/2/348/bh1750fvi-e-186247.pdf).

### Tři pokusy se senzory

V každé ukázce sleduj terminál a červenou LED. Změň posuvníky za běhu. Ve **Čtení** lze přetáhnout měření přímo do porovnání. V **Ovládání** vyber zápis na výstup. Před hodinou zkontroluj typ čidla a adresu pomocí bloku **Najdi adresy**.

| Ukázka | Co vyzkoušet |
| --- | --- |
| Barometr · Mez tlaku | BME280 (0x76 nebo 0x77). Nastav 1013, 1000 a 990 hPa. LED svítí pod 1000 hPa. Změř i vlhkost a teplotu. Zkus porovnat s předchozí hodnotou, protože samotná mez neříká, jestli tlak klesá. |
| Vodováha · Náklon | LIS3DH (0x18 nebo 0x19). Začni s osami 0, 0, 1 g. Změň X nebo Y na 0,2 g, pak změň znaménko. LED vyžaduje obě vodorovné osy v toleranci a Z nad 0,9 g. Simulátor dovoluje nastavovat osy nezávisle, v klidu má být velikost výsledného zrychlení přibližně 1 g. |
| Parkovací asistent · Vzdálenost | VL53L0X (0x29). Přibliž překážku z 450 na 100 mm. Změň hranici 200 mm a vyzkoušej nulu pro stav mimo dosah. V programu vždy nejdřív zkontroluj platnost měření. |

Na Pico použij [pie_i2c.py verze 3](public/pie_i2c.py). Dálkoměr vyžaduje navíc [pie_vl53.py](public/pie_vl53.py). IDE nabídne doplnění chybějících souborů. Starší verzi nejdříve zálohuj, potom použij **Přidat .py / .mpy** a restartuj desku. Simulace nových čidel předává veličiny přímo, nemodeluje šum ani optické vlastnosti překážky. Převody registrů testujeme zvlášť. Měření jsou synchronní.

Podklady pro ovladače jsou [Bosch BME280](https://www.bosch-sensortec.com/media/boschsensortec/downloads/datasheets/bst-bme280-ds002.pdf), [ST LIS3DH](https://www.st.com/resource/en/datasheet/lis3dh.pdf) a [ovladač VL53L0X s licencí MIT](https://github.com/kapetan/MicroPython_VL53L0X/blob/master/vl53l0x.py).

### Hrací kostka

Spusť simulaci, stiskni tlačítko v poli nebo **Podržet** v seznamu. Číslo v terminálu odpovídá počtu svítících LED. Pro další hod tlačítko nejprve pusť. Každá LED má vlastní podmínku `if` a větev `else`. Například čtvrtá se při hodu 4, 5 nebo 6 rozsvítí, při nižším hodu zhasne.

## Události a souběžné úlohy

Otevři **Události · Měření a tlačítko** a spusť simulaci. Podrž tlačítko v zapojení. LED svítí a terminál dál vypisuje osvětlenost. Pusť tlačítko a sleduj, kolikrát se objevily zprávy o stisku a uvolnění. Zkus ještě změnit osvětlenost a prodloužit interval měření.

1. V kategorii **Další Python › Události a úlohy** vlož do části Funkce blok **úloha** a pojmenuj ho. Vlož do něj například zapnutí LED. Každá úloha je v Pythonu funkce `async def` bez parametrů.
2. Do hlavního programu vlož **při stisku** nebo **při uvolnění**. Vyber vstup a úlohu. Stisk u PULL_UP odpovídá 0, u PULL_DOWN 1. Knihovna pravidelně čte vstup a změnu ověří ještě jednou po 20 ms. Kratší impulzy může přehlédnout.
3. Pro jednorázovou práci použij **naplánuj úlohu**. Pro měření používej **po … ms opakuj**. Interval běží od dokončení předchozího měření. Dlouhá obsluha události může zmeškat další stisk.
4. Na konec programu dej jednou **spusť události a úlohy**. Uvnitř úloh používej čekání s `await`, také pro měření SHT31 a BH1750. Při něm mohou pokračovat ostatní úlohy. Jedno čidlo nech měřit vždy jen jednou úlohou. Výpočet bez čekání v nekonečné smyčce zablokuje ostatní.
5. Na desce použij MicroPython s [asyncio](https://docs.micropython.org/en/latest/library/asyncio.html). IDE nabízí instalaci [pie_events.py](public/pie_events.py) a pro měření [pie_i2c.py](public/pie_i2c.py) verze 3. Při ručním kopírování přenes s programem i potřebné knihovny. Před výměnou staršího souboru ho zálohuj, aktualizuj přes **Přidat .py / .mpy** a restartuj desku.

## Soubory a provoz

Bez účtu si před zavřením stáhni celý soubor `.pipython`. Obsahuje i zapojení. Soubor `.py` obsahuje samotný kód. Spouštěj jen důvěryhodné projekty. Simulátor běží ve webovém workeru s MicroPythonem a jeho JavaScriptovým rozhraním.

Tlačítko **Přihlásit se** otevře Google. Po přihlášení nabídne zvýrazněné tlačítko pokračování v posledním projektu. Můžeš také ponechat rozdělanou práci, pokud na ploše nějaká je, založit nový projekt nebo otevřít některý ze starších. Ty jsou seřazené od naposledy upraveného a patří k nim projekty pro obě desky. U ponechané práce potvrď název při prvním uložení nebo spuštění. Přes své jméno v horní liště se odhlásíš nebo zvolíš **Přepnout účet**. Dokud se nepřihlásíš jiným účtem, zůstává ten původní. Neuložená práce zůstane v editoru, uložený projekt předchozího účtu se zavře.

Pod názvem projektu najdeš okno **Projekty**. Horní pruh patří otevřenému projektu, uložíš ho, nasdílíš, stáhneš nebo přejmenuješ. Pod ním je knihovna. Její první dlaždice založí nový projekt nebo otevře soubor z počítače. Na větším monitoru se okno roztáhne a ukáže víc projektů. Pico a PiCar-X mají každý vlastní ukázky, uložené projekty i přijaté odkazy. Druhou knihovnu uvidíš po přepnutí v **Nastavení**. Přepínej mezi vlastními projekty, ukázkami a přijatými odkazy. Hledej podle názvu, popisu i štítků. V nabídce **Štítky** můžeš zaškrtnout víc štítků, zobrazí se projekty s kterýmkoli z nich. Výběr si prohlížeč pamatuje zvlášť pro Pico a PiCar-X. Tužkou na dlaždici upravíš údaje. Duplikování vytvoří kopii uložené verze. V části **Sdílené** si můžeš projekt zkopírovat do vlastních nebo odebrat odkaz ze svého seznamu.

Bublinou v horní liště pošleš problém nebo nápad. Aplikace přidá verzi, desku, prohlížeč, velikost okna a případnou chybu, před odesláním si je můžeš prohlédnout. Projekt se přiloží jen po zaškrtnutí. Jméno ani e-mail se neukládají. S přihlášením pošleš hlášení kdykoli, bez něj jedno za půl hodiny. Správce tam najde i **Přehled hlášení**.

Výukový projekt se nikdy nepřepíše. Když ho upravíš a uložíš, aplikace si řekne o název nového projektu a dál ukládá do něj. S účtem to nabídne i při prvním spuštění upravené ukázky. Když nabídku zrušíš, program se spustí bez uložení.

Přihlášeným se projekt ukládá při spuštění simulace, spuštění na Pico a přenosu main.py či celého projektu. Před zavřením počkej na **Uloženo**. Změny mezi spuštěními ulož přes **Uložit online**. Při výpadku zvol v nabídce projektu **Stáhnout projekt**. Soubor neobsahuje soukromé poznámky z knihovny.

Přes **Sdílet odkazem** získáš odkaz na kopii pro kohokoli přihlášeného s odkazem. Zkontroluj i odložené bloky, zda neobsahují hesla. **Nahradit odkaz** vytvoří novou kopii a zruší předchozí adresu. **Zrušit odkaz** zabrání dalšímu načtení. Už získané kopie tím nezmizí.

Použij aktuální desktopový Chrome nebo Edge s WebAssembly JSPI a Web Serial. Přístup k USB může omezit správce zařízení. Nabídka Připojit Pico obsahuje postup instalace firmwaru. Ověř skutečné zapojení před napájením. Simulace používá zjednodušený model pro podporované obvody, nepočítá proudy obecné sítě. Převod kódu rozpozná podporované příkazy po řádcích. Před složitější úpravou ulož originál.

## Režim Raspberry Pi 4 a PiCar-X

Ikona ozubeného kola za přihlášením otevře **Nastavení**. Vybereš v něm Raspberry Pi Pico W, nebo Raspberry Pi 4, ke kterému může patřit auto SunFounder PiCar-X. Změna otevře nový prázdný projekt a prohlížeč si volbu pamatuje. Projekt si režim nese s sebou, soubor pro druhou desku proto aplikaci přepne sám.

Bloky, Python, krokování, nápověda i ukládání fungují stejně jako u Pica. Vpravo přepínáš mezi záložkami Zapojení, Auto a Ovladač, běžící simulace přitom pokračuje.

**Zapojení** ukazuje všech 40 vývodů Raspberry Pi 4 a nepájivé pole. Součástky ovládají bloky z kategorií Čtení a Ovládání. Čísla v programu jsou čísla GPIO, tedy `LED(17)` je na vývodu 11. Katalog nabízí stejné součástky jako u Pica a navíc převodník MCP3008 a kameru. Vývody D0 až D16 desky Robot HAT vedou na stejná GPIO.

**Auto** ukazuje robota. Otevře se samo u programu, který používá knihovny auta a nemá nic na poli:

- **Místnost** Přetáhni auto, překážky, barevné karty, tváře, značky, QR kódy, ruku, postavu a předměty. Vyber čáru a okraj stolu. Šipky posouvají vybranou věc, Delete ji odebere.
- **Kamera** Ukazuje, co auto vidí a co program rozpoznal. Snímky z programu otevřeš tlačítkem pod obrazem.
- **Senzory** Bez zásahu čidla měří místnost. Ultrazvuku můžeš podstrčit překážku, ruku nebo ztracenou ozvěnu, čidlům čáry vlastní odstíny a kameře kartu, značku, tvář nebo QR kód. Promluvíš do mikrofonu, stiskneš tlačítko USER na Robot HAT a vybiješ baterii. Štítek **program čte** ukazuje, která čidla program používá. Nastavení ultrazvuku, čáry, kamery a baterie se ukládá do projektu.
- **Klávesnice** Objeví se u programu s `readkey()`. Během simulace piš na klávesnici, nebo klikej na tlačítka. Držené klávesy svítí a klávesy, které program porovnává, mají tučný okraj. V podmínce porovnej stisknutou klávesu s blokem **klávesa**. Vybereš v něm písmeno, číslici, šipku nebo mezerník a blok sám doplní text, který `readkey()` vrací.
- **Zatáčení** Blok s volbou vlevo a vpravo chce kladný úhel a znaménko doplní sám. Blok s úhlem od −30 do 30 se hodí, když směr počítá program nebo přichází z ovladače.
- **Umělá inteligence** Simulace nevolá žádnou službu a nepotřebuje klíč. Odpovídá podle jednoduchých pravidel, podle tvých připravených odpovědí nebo píšeš odpovědi sám.
- **Robot HAT** Výstupy, vstupy, serva a další součástky, které program připojil.

Otázky programu, řeč pro auto a odpovědi za umělou inteligenci se píšou do pole pod terminálem. Tlačítko Mluvit použije rozpoznávání řeči prohlížeče, který může nahrávku poslat svému výrobci. Hudba a zvuky jsou náhradní, soubory zůstávají v autě.

**Ovladač** je plocha, kterou si student složí sám:

- **Rozložení** Hotová plocha s jednou páčkou, dvěma páčkami, plynem a křížem pro kameru nebo s klávesami. K hotovému i vlastnímu ovladači aplikace vloží program. Volba Podle programu ukáže prvky, které program čte.
- **Upravit** Přidej páčky, kříže, plyn, volant, posuvník, tlačítko, přepínač, větu, kameru, místnost a údaje z čidel. Prvek přetáhni, velikost změň za roh, ostatní mu uhnou. Na klávesnici posouvají šipky, Shift a šipky mění velikost, Delete odebere.
- **Jména** Prvek pojmenovaný `plyn` čte program příkazem `ovladac.get("plyn")`. Přejmenování změní i program. Místo jména může prvek psát klávesy pro `readkey()`, nebo v simulaci zastoupit tlačítko či potenciometr na vývodu Robot HAT.
- **Gamepad** Připoj ho k počítači nebo telefonu a stiskni na něm tlačítko. Aplikace připojení i odpojení oznámí, štítek s gamepadem otevře zkoušku všech částí. Tlačítko **Naučit** přiřadí prvku páčku nebo tlačítko, kterým pohneš.
- **Celá obrazovka** Plocha vyplní monitor i telefon a jde ji tam i upravovat. Prvky se vrátí do klidu po puštění, při ztrátě okna, odpojení gamepadu a při úpravách. Plyn a volant s volbou **Po puštění zůstane, kde je** se po puštění nevrací, v ostatních případech ano.
- **Telefon** Po připojení auta ukáže obrázek telefonu QR kód. Telefon s Androidem ve stejné síti otevře jen ovladač, program změnit nemůže. Na iPhonu spojení nejspíš zablokuje prohlížeč. Aplikace SunFounder Controller funguje dál, zná ale jen jména A až Q.

**Výuka** má 64 projektů. Na nepájivém poli jich staví obvod 33, od blikající LED přes displeje, čidla a relé po motor s můstkem. Dalších 31 má štítek **PiCar-X** a učí jízdu, čidla, sledování čáry, kameru, zvuk, řeč, umělou inteligenci a dálkové ovládání. Lekce vede po krocích, kontroluje program a na konci radí, na co dát pozor na skutečném zařízení. **Restart výukového projektu** vrátí i místnost. Principy a pojmy pro auto a Raspberry Pi najdeš v Nápovědě.

Program z editoru používá knihovny gpiozero a SunFounder a na Raspberry Pi běží beze změny. Simulace má vlastní zjednodušenou náhradu těchto knihoven, pohyb auta je jen přibližný.

### Součástky pro Raspberry Pi 4

- **Analogové díly** Raspberry Pi samo napětí nezměří. Přidej **Převodník MCP3008** a potenciometr, fotorezistor, joystick, Grove Light nebo Grove Sound připoj na jeho kanál CH0 až CH7. V programu použij blok **analogový vstup na kanálu**, měření vychází od 0 do 1. Převodník má pevné místo na GPIO8 až GPIO11 a zapnuté SPI obsadí i GPIO7.
- **Kamera** Vyber ji přes **＋ Součástka**, připojí se rovnou do konektoru CAMERA na desce. Z **Importy knihoven** vlož knihovnu vilib, potom se v nabídce ukáže kategorie **Kamera** s bloky. V seznamu součástek pod polem je vidět simulovaný obraz, věci před kamerou měníš v záložce Auto. Skutečná kamera potřebuje knihovnu vilib, kterou nainstaluje pomocník.
- **I²C** Čidla SHT31, BH1750, BME280, LIS3DH a VL53L0X, OLED a Grove LCD patří na GPIO2 (SDA) a GPIO3 (SCL). Může jich tam být víc najednou. Adresy připojených modulů vypíše blok **najdi adresy I²C**.
- **LED pásek** Data jdou z GPIO10. Stejný vývod potřebuje MCP3008, proto se v jednom programu nedají použít oba.
- **Knihovny** LED sloupec, sedmisegment a převodník ovládá gpiozero. Pro ostatní díly má aplikace vlastní knihovnu [pie_pi.py](public/pie_pi.py), kterou pošle do Raspberry Pi spolu s programem. Program uložený jako `.py` ji potřebuje ve stejné složce, spolu s [pie_i2c.py](public/pie_i2c.py) a u VL53L0X i s [pie_vl53.py](public/pie_vl53.py).
- **Nastavení desky** Sběrnice jednou zapni příkazy `sudo raspi-config nonint do_i2c 0` a `sudo raspi-config nonint do_spi 0`. Pro pásek WS2812B může být potřeba do `/boot/firmware/config.txt` přidat `core_freq=500` a `core_freq_min=500`, aby se neměnila rychlost SPI.

Tyto díly jsou vyzkoušené jen v simulaci a s náhradními vývody, na skutečném Raspberry Pi zatím ne.

### Připojení Raspberry Pi

Doporučený systém je Raspberry Pi OS (Debian 12, 64 bitů) s knihovnami SunFounder. Zvládne všechny projekty na jedné kartě a dá se do něj převést i karta připravená přes EzBlock. Spojení přes Wi-Fi i projekty s autem jsou vyzkoušené na skutečném PiCar-X s oběma knihovnami. Bluetooth se připojit nepodařilo, nech ho jako zálohu.

1. Na počítači s Windows stáhni [pomocníka](https://etcharion.github.io/PiPython/priprav-auto.cmd) a spusť ho dvojklikem. Zeptá se na adresu a jméno, heslo zadáš přímo programu ssh. Službu nainstaluje nebo aktualizuje a spustí. Odjinud spusť v terminálu Raspberry Pi `curl -fsSL https://etcharion.github.io/PiPython/priprav-auto.sh | bash`.
2. Knihovna gpiozero už je v Raspberry Pi OS. Knihovny auta nainstaluje pomocník, když na jeho otázku odpovíš a. V terminálu slouží `curl -fsSL https://etcharion.github.io/PiPython/priprav-auto.sh | PIE_KNIHOVNY=1 bash`. Postup vychází z [návodu SunFounder](https://docs.sunfounder.com/projects/picar-x-v20/en/latest/python/install_all_modules.html), navíc sladí verze NumPy, OpenCV a MediaPipe, založí složku pro kalibraci, zesílí mikrofon, stáhne záložní český hlas a vypne službu EzBlocku. Zpátky ji zapne `sudo systemctl enable --now ezblock ezblock-reset`.
3. Auto podlož, aby se kola nedotýkala stolu. Okno se službou nech otevřené.
4. V aplikaci klikni vpravo nahoře na ikonu desky s tečkou, opiš adresu a kód z terminálu a povol přístup k místní síti.
5. Zelené tlačítko spustí program na Raspberry Pi. Výpis, vstup i chyby jsou v Terminálu.

Druhý kód z terminálu patří ovladači v telefonu. Kdo ho zná, může auto řídit a zastavit, jiný program ale nespustí. Když se ovladač odmlčí déle než 1,2 sekundy, služba pošle programu klidové hodnoty. Knihovna SunFounder v běžícím programu poslouchá na portu 8765 bez kódu, ve stejné síti se k ní může připojit i někdo jiný.

**Příkaz auto** Instalace přidá do Raspberry Pi příkaz `auto`, který spustí službu, a `auto aktualizuj`, který stáhne novou verzi. Po spuštění služba vypíše odkaz, který v aplikaci vyplní adresu a kód, a kód pošle do schránky počítače, pokud to terminál umí (OSC 52, například Windows Terminal). Po přihlášení přes ssh nebo Pi Connect ho připomene uvítací hláška, její text je v `~/.bashrc` mezi značkami b(M)acke the Pi.

**Zastavení auta** Před programem pro auto služba ověří, že jdou vypnout motory, jinak ho nespustí. Po konci programu, chybě, tlačítku Stop, odpojení nebo 3 sekundách ticha zapíše motorům nulu přímo do desky Robot HAT, bez vytvoření auta a bez pohybu serv. Když program po Stop neskončí do 0,8 sekundy, ukončí ho násilím. Do té doby motory opakovaně nuluje, program je ale může na zlomek sekundy znovu zapnout. Pád nebo zamrznutí služby hlídá samostatný proces. Zápis nuly nepotvrzuje, že kola opravdu stojí, a dokud program i spojení běží, dobu jízdy nic neomezuje.

**Kontrola knihoven** Po připojení okno ukáže, co v Raspberry Pi chybí, kterých projektů se to týká a jak to doplnit. Upozorní i na knihovnu, kterou potřebuje právě otevřený projekt. Popis je v [carParts.ts](src/carParts.ts).

**Knihovny SunFounder** Doplněk `~/pipython/.sunfounder` počká po startu auta, až čidla začnou měřit, jednorázovou poruchu dálkoměru změří znovu a přidá hlasu EdgeTTS náhradu bez internetu. Blok **mluv hlasem** píše `hlas.set_voice("cs-CZ-VlastaNeural", spare="cs_CZ-kasandra-medium")`. Volbu `spare` zná jen program spuštěný z aplikace. Cesty `/home/pi` služba převede do složky přihlášeného uživatele.

**EzBlock** Služba pozná, která knihovna v autě je. Programy z aplikace používají jména standardní knihovny a na EzBlocku je převádí vrstva `~/pipython/.ezblock`, kterou služba sama zapisuje. Kalibrace zůstává v souboru EzBlocku. Vrstva doplňuje i klávesnici (`readchar`) a příjem ovladače (`sunfounder_controller`), které EzBlock nemá. Aplikace SunFounder Controller v telefonu se k ní nepřipojí, ovladač z této aplikace ano. Hlasy Piper a EdgeTTS tam nahrazuje espeak. Poslech řeči, umělá inteligence, hotové pohyby a natáčení videa potřebují knihovny SunFounder. Když jsou v autě obě, použije se SunFounder, přepínač `--ezblock` volbu obrátí.

**Obnova spojení** Když Wi-Fi vypadne nebo se počítač uspí, aplikace se sama připojí znovu se stejným kódem. Zastavený program sama nespustí. Obnovování skončí tlačítkem Zrušit, obnovením stránky, po restartu služby, která má nový kód, nebo když auto mezitím převezme někdo jiný. Bluetooth se samo neobnovuje. Bez běžícího programu služba snese až 10 minut ticha, například při otevřeném dialogu v prohlížeči. Za běhu programu zůstává limit 3 sekundy.

Program se po odpojení sám zastaví. Kdo zná kód, může v Raspberry Pi spustit libovolný program a spojení není šifrované. Službu používej jen v důvěryhodné síti a po práci ji ukonči pomocí Ctrl+C. Klíče k umělé inteligenci patří do souboru `pipython/secret.py` v autě, do projektu ani repozitáře je nedávej. Se `sudo` používá služba stále složku přihlášeného uživatele.

### AI Vibe od Mistralu

Projekty s umělou inteligencí používají službu [Mistral Vibe](https://mistral.ai/), dříve Le Chat. Blok **AI Vibe od Mistralu** v části Připojení komponent vytvoří obecnou třídu `LLM` z knihovny SunFounder s adresou `https://api.mistral.ai/v1`, další knihovna není potřeba. Mistral Small, Mistral Large i Ministral 8B rozumějí obrázkům z kamery. Ostatní služby v nabídce zůstaly.

1. V [Mistral Studiu](https://console.mistral.ai/api-keys) vytvoř klíč API. Účet potřebuje tarif nebo kredit pro API a vyplatí se nastavit [limit útraty](https://docs.mistral.ai/admin/billing-usage/limits).
2. V aplikaci otevři **Nastavení › Klíče pro AI**, připoj Raspberry Pi, vlož klíč a zvol **Uložit do Raspberry Pi**. Stačí to jednou.

Klíč se uloží jen do `~/pipython/secret.py`, ostatní řádky souboru zůstanou. Do projektu, účtu ani `main.py` se nedostane. Formulář umí zjistit názvy uložených klíčů a klíč smazat, hodnotu nikdy nevrací. Funguje i se starší verzí služby. Přenos zatím není šifrovaný, šifrovaná volba je v nabídce připravená, ale vypnutá. Když se AI při běhu programu nepřipojí, aplikace upozorní, že klíč může chybět.

Postup pro studenty včetně kontroly a řešení chyb je v aplikaci v **Nápověda › Návody**. Najdeš tam i přípravu Raspberry Pi, zvuku, fotek, karet pro kameru, telefonu, kalibraci, připojení Pica a soubor `wifi_config.py`. Lekce i okno připojení odkazují na návody, které program potřebuje.

### Zkouška samotného spojení

Pokud nejde připojit, ověří síť jednodušší [zkušební stránka](https://etcharion.github.io/PiPython/picar-test.html) se službou [picar_server.py](public/picar_server.py). Umí jen jízdu, zastavení a čtení čidel, programy nespouští. Přepínač `--simulate` vyzkouší spojení bez auta. Rychlost je omezená na 30, ovladač SunFounder ale i nejmenší rychlost převádí nejméně na polovinu výkonu motoru.

## Vývoj

Node 24, `npm ci`, `npm run dev`. Testy spustí `npm test`, produkční sestavení `npm run build`. Po sestavení lze s nainstalovaným Chrome použít `node smoke.mjs` nebo předat URL nasazeného webu. GitHub Actions publikuje větev main na Pages.

Před změnami přečti [průvodce pro agenty](AGENTS.md) a [živý seznam úkolů](TODO.md). Interakce myší ověří `node journey.mjs`.

Po sestavení spusť také `node lessons.mjs`. Chrome vymaže obě části každé ukázky, z pokynů ve Výuce sestaví zapojení a podle seznamu a obrázků vybere nové bloky z palety. Pro jejich připojení a nastavení polí používá rozhraní Blockly. Zapojení a vygenerovaný program porovná s původním vzorem. Nabídky ověřují také `src/lessonPalette.test.ts` a `src/lessonMenus.test.ts`. Lekce pro Raspberry Pi a auto sestaví `node lessons.mjs --picar`. Přepínač `--part=1/4` spustí jen čtvrtinu, části mohou běžet současně.

Držení rozložení a vedení šipek ověří `node rozlozeni.mjs`. Program z knihovny souběžně a mezi funkcemi ověří `node knihovnavlakno.mjs`. Oddělené knihovny projektů ověří `node library.mjs` s náhradní službou účtu, sestavení ani Javu nepotřebuje. Režim PiCar-X ověří `node carmode.mjs`. Ovládání a senzory auta ověří `node carinputs.mjs`, vlastní ovladač `node pad.mjs`. Součástky pro Raspberry Pi 4 ověří `node pikit.mjs` v simulaci a `python pikit_driver.py` s náhradními vývody. Po sestavení zkontroluje `node carlessons.mjs`, že každý z 58 projektů splní v simulaci svůj cíl a že Výukou jde projít. Moji knihovnu po sestavení ověří `node mylibrary.mjs`. Texty lekcí auta jsou v src/carNotes.ts, principy a pojmy v src/carBasics.ts. Služby pro auto vyzkouší bez hardwaru `node carservice.mjs` a `node picar.mjs`, potřebují Python s balíčkem websockets, cestu k němu předej v proměnné `PYTHON`. Příkazy auta popisuje tabulka v src/picar.ts, simulaci tvoří src/carPython.js, src/carRuntime.js a src/carWorld.ts.

Katalog bloků je v src/python.ts, model obvodů a projekty v src/model.ts. Přidání nového hardwaru vyžaduje doplnění jeho vývodů, chování v simulátoru, generování kódu a případných knihoven. Správa tříd a samostatné sdílení bloků nejsou součástí aktuální verze.

Použité knihovny zahrnují [Blockly](https://github.com/google/blockly), [CodeMirror](https://codemirror.net/), [React](https://react.dev/), [MicroPython](https://github.com/micropython/micropython) a [ovladač TM1637](https://github.com/mcauser/micropython-tm1637) s licencí v public/tm1637.py.
