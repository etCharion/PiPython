# Audit Výuky – návody u 33 ukázkových projektů a diagramy

Rozsah: src/lesson.ts, src/lessonNotes.ts, src/lessonDevices.ts, src/Tutorial.tsx, src/Logic.tsx, src/Diagram.tsx, src/LessonBlocks.tsx, src/ProjectChoices.tsx, src/model.ts, src/values.ts (categories), src/Blocks.tsx (filtr „oko“), src/lessonPalette.test.ts.
Metoda: Dočasný vitest (byl smazán) zavolal `lesson(i)` pro všech 33 voleb a uložil JSON. Statistiky pocházejí z těchto dat. Texty jsem četl všechny. Diagram programu a schéma jsem posuzoval jen z kódu, ne z obrazovky. Koordinátor v UI potvrdil, že se odstavce u hardwarových kroků opakují.

## Souhrn

- Výuka obsahuje **332 hardwarových kroků** (106 součástek a 226 vodičů) a **163 kódových kroků**. TODO.md uvádí zastaralý údaj „132 kroků s Blockly“. Na projekt připadá v mediánu 8 hardwarových a 5 kódových kroků. Extrémy jsou LED sloupec se 41 hardwarovými kroky (úroveň **Začátečnický**), Hrací kostka a Sedmisegment se 27 kroky a Čerpadlo a DC motor s 15 kroky.
- **Největší problém je opakování.** Každý krok se součástkou zopakuje dva stejné odstavce (106×). Každý hardwarový krok zopakuje větu o řadách A–E/F–J (332×). Rámeček „… na skutečné desce“ se ukáže 232× a v jediném projektu až 21× totéž. Deset stejných rezistorů dá 10 kroků a 20 vodičů, každý s plným výkladem.
- **Kódové kroky jsou věcně správné a navazují na sebe.** Test lessonPalette ověřuje, že je každý blok v daném okamžiku k dispozici. Jsou ale husté: medián 44 slov, maximum 83 a typicky 6–11 vět v jednom odstavci. Míchají pokyn, vysvětlení, experiment a otázku. Začátečník v takovém bloku textu těžko pozná, co má udělat teď.
- **Kód studenta se nekontroluje.** Zapojení má zpětnou vazbu (`stepStatus` vrací „✓ Shoda se vzorem“), kódové kroky ani závěrečné „Ověř své řešení“ žádnou nemají.
- **Pořadí obtížnosti mísí dvě osy.** Úroveň slučuje obtížnost elektroniky a programování. Jingle Bells (def se dvěma parametry, seznam n-tic, append, rozbalení v for) je „Mírně pokročilý“, kdežto Tranzistor se třemi řádky kódu je „Těžký“. Chybí nultý projekt bez hardwaru (print, proměnná, smyčka) a vestavěná LED `Pin("LED")` (model ji nezná).
- **Diagram programu (Logic.tsx)** kreslí každý řádek jako samostatný uzel s nadpisem kroku. Jingle Bells má 11 uzlů „Zapiš melodii po dvojicích“ za sebou. Neumí `elif`: kreslí ho jako další příkaz po větvi a tělo následujícího `else` zahodí. Neumí ani `except` a `else` u smyček. Popisky `break` a „Konec“ jsou napsané natvrdo pro konkrétní ukázky.
- **Schéma (Diagram.tsx)** je síťový pohled (uzly × vývody). Ve Výuce se otevírá bez zvýraznění aktuálního kroku, přestože podporuje `initial`. U velkých zapojení vychází přes 2000 px na šířku a „Přizpůsobit“ se nezapne samo.

## Tabulka projektů (v pořadí z ProjectChoices.tsx)

HW = součástky + vodiče = hardwarové kroky. Kód = počet kódových kroků. Max = nejdelší krok ve slovech.

| # | idx | Název | Úroveň | HW (díly+vodiče) | Kód | Max | Hlavní problém |
|---|---|---|---|---|---|---|---|
| 1 | 0 | Blikající LED | Začátečnický | 4 (2+2) | 3 | 79 | První kód začíná abstraktními importy. Krok 3 má 11 vět (stavba, spuštění, vysvětlení i experiment). Tři čísla vývodu (GP0, pin 1, Pin(0)) v jednom kroku |
| 2 | 5 | Displej TM1637 | Začátečnický | 5 (1+4) | 4 | 52 | Druhý projekt hned vyžaduje cizí knihovnu tm1637.py a `range`. Rámeček „na skutečné desce“ se zopakuje 5× |
| 3 | 15 | Stmívač · Potenciometr a LED | Začátečnický | 8 (3+5) | 4 | 70 | ADC, PWM, střída a 65535 najednou. Krok 4 má 70 slov a obsahuje i experiment s odčítáním |
| 4 | 17 | LED sloupec · Hladina | **Začátečnický** | **41 (11+30)** | 4 | 52 | 10× stejný rezistor a 30 vodičů po jednom. Stejný rámeček 21×, GND výklad 10×. Pro začátečníka nejdelší stavba v knihovně |
| 5 | 16 | RGB LED · Míchání barev | Začátečnický | 8 (4+4) | 4 | 54 | 3× rezistor 330 Ω po jednom. Vhodné sloučit |
| 6 | 18 | 74HC595 · Binární čítač | Mírně pokročilý | 8 (1+7) | 5 | 58 | Rámeček 8×. Váhy bitů jsou až v posledním kroku |
| 7 | 19 | Sedmisegment · Odpočet | Mírně pokročilý | **27 (9+18)** | 5 | 58 | 8× rezistor a 16 vodičů GP→A, J→J. Bitová maska 128 bez vysvětlení dvojkové soustavy |
| 8 | 20 | Grove · Světlo a zvuk | Mírně pokročilý | 8 (2+6) | 4 | 54 | Pojmy „dělič“ a „kalibrace“ nejsou vysvětlené |
| 9 | 21 | PIR · Pohyb a relé | Mírně pokročilý | 8 (2+6) | 4 | 48 | Text je v pořádku, jen rámeček 4× |
| 10 | 22 | Grove · Ultrazvuk | Mírně pokročilý | 4 (1+3) | 6 | 46 | První if/else. Dobré rozdělení do kroků 4–6 |
| 11 | 7 | Čas bez čekání | Mírně pokročilý | 4 (2+2) | 5 | 72 | `ticks_diff` a přetečení počítadla jsou pro začátečníka abstraktní. Krok 5 končí dvojitou otázkou |
| 12 | 1 | Maják SOS | Mírně pokročilý | 7 (3+4) | 5 | 83 | def + parametr + for + if + PULL_UP v jednom projektu. Krok 5 má 83 slov |
| 13 | 4 | Jingle Bells | Mírně pokročilý | 3 (1+2) | 5 | 83 | **Nadpis kroku 1 „Pojmenuj tóny“ nesedí s obsahem (importy a PWM).** Prázdný seznam se vytváří obratem „Odebrat položku 1“. Návod popisuje jen první 3 z 11 appendů. Diagram má 11 stejných uzlů. Obtížnost odpovídá spíš úrovni Těžký |
| 14 | 23 | Grove · Klima na LCD | Těžký | 10 (2+8) | 8 | 57 | Spojování textů `+ str()` dobře vysvětleno. Rámeček 6× |
| 15 | 24 | Čerpadlo · Časovaný impulz | Těžký | 15 (5+10) | 4 | 55 | Hinty 23× (jeden 6×). Pojem „výjimka“ u try/finally není vysvětlen |
| 16 | 25 | DC motor · Rozběh | Těžký | 15 (5+10) | 5 | 54 | Zapojení stejné jako u č. 24 a stejně dlouhé. Výjimka opět bez vysvětlení |
| 17 | 26 | Servo · Závora | Těžký | 6 (2+4) | 5 | 51 | Text je v pořádku |
| 18 | 27 | H-můstek · Změna směru | Těžký | 10 (3+7) | 5 | 53 | Rámeček 7× |
| 19 | 28 | Krokový motor · Čtvrt otáčky | Těžký | 9 (2+7) | 4 | 53 | Rámeček 7× |
| 20 | 29 | Tranzistor · Spínač LED | Těžký | 7 (4+3) | 3 | 57 | Kód je triviální (toggle). Úroveň „Těžký“ určuje jen elektronika, štítek to neříká |
| 21 | 30 | Joystick · Souřadnice | Těžký | 6 (1+5) | 5 | 55 | Kód je na úrovni začátečníka. Rámeček 6× |
| 22 | 31 | WS2812B · Běžící světlo | Těžký | 7 (2+5) | 5 | 54 | Text je v pořádku |
| 23 | 32 | Klávesnice · Znak | Těžký | 9 (1+8) | 5 | 43 | 8 vodičů GP→A po jednom a rámeček 9× |
| 24 | 33 | OLED · První kresba | Těžký | 5 (1+4) | 4 | 65 | Kód je na úrovni začátečníka (žádná podmínka) |
| 25 | 3 | Světelný theremin | Těžký | 13 (5+8) | 6 | 82 | Kroky 3 a 6 mají ~80 slov. return a int jsou v jednom kroku s výpočtem |
| 26 | 2 | Hrací kostka | Těžký | **27 (13+14)** | 5 | 83 | 6× stejná jednotka LED + R + 2 vodiče. Krok 4 má 83 slov a 6 bloků se liší jen číslem |
| 27 | 10 | I²C · Automatická lampička | Těžký | 9 (3+6) | 5 | 58 | Nastavení I²C se opakuje i u č. 28–31 |
| 28 | 9 | I²C · Počasí ve třídě | Těžký | 10 (2+8) | 6 | 49 | „Šestnáctkový zápis“ bez vysvětlení |
| 29 | 12 | Barometr · Pokles tlaku | Těžký | 9 (3+6) | 5 | 64 | Název slibuje „pokles“, ale program porovnává s pevnou mezí (text to přiznává až v posledním kroku) |
| 30 | 14 | Parkovací asistent · Vzdálenost | Těžký | 9 (3+6) | 5 | 58 | Dobrý vzor if/else |
| 31 | 13 | Vodováha · Náklon | Těžký | 9 (3+6) | 6 | 68 | `and` je skrytý v nabídce bloku porovnání („přepni == na and“), to je neintuitivní |
| 32 | 8 | Wi-Fi s limitem | Velmi těžký | 0 | 6 | 76 | Jediný projekt bez zapojení, ale nejtěžší. Popisek break v diagramu je napsaný natvrdo |
| 33 | 11 | Události · Měření a tlačítko | Velmi těžký | 12 (4+8) | 8 | 59 | Diagram označuje `async def` jako „spustí se při volání“, ale spouští ji plánovač. Konec diagramu je napsaný natvrdo podle indexu 11 |

## Zjištění

### Z1 · Stejné odstavce u každého hardwarového kroku
- **Priorita:** P1 (vysoká)
- **Důkaz:** src/Tutorial.tsx, větev `item?…`. U každé součástky (106×) se zobrazí „Klikni na **Sestavit na poli**. Přes ＋ Součástka vyber … Pokud díl chybí, vymaž hledání a vypni ‚Jen podle importů‘.“ a „Šipkou › nad polem přejdi k dalšímu kroku… Barva na funkci nemá vliv.“ U každého hardwarového kroku (332×) se zobrazí „Stejné číslo spojuje otvory A–E a zvlášť F–J…“. Funkce `connection()` vypíše stejný výklad GND nebo GP u každého vodiče (u LED sloupce 10× GND a 10× GP). Rámeček „<díl> na skutečné desce“ se vykreslí u každého vodiče, který se dotkne uzlu dílu: celkem 232×, u LED sloupce 21× stejný text, u klávesnice 9×, u 74HC595 8×.
- **Dopad:** Student přestane číst a přehlédne to podstatné, tedy cílový otvor a hodnotu. Rozdíly mezi kroky se ztratí.
- **Navržené řešení:**
  1. Obecný návod („Jak osazovat a propojovat“: Sestavit na poli, šipka ›, barva vodiče, řady A–E/F–J, filtr importů) přesunout do rozbalovacího boxu na **Úvodu** a do **prvního** hardwarového kroku. V dalších krocích ponechat odkaz „? Jak se osazuje“, který otevře wiki nebo box.
  2. Větu o A–E/F–J zobrazit jen v prvním kroku a u kroků, kde vodič nebo díl překračuje středovou mezeru (vývody v řadě A–E i F–J).
  3. Rámeček „na skutečné desce“ ukázat jen v kroku osazení dílu (`p===part`). U vodičů ho nahradit jedním řádkem „Patří k: LED sloupec (viz krok 1)“.
  4. Výklad `connection()` pro GND, 3V3 a GP ukázat jen u prvního vodiče daného typu v projektu. U dalších stačí krátký štítek („GND – společná zem“).
- **Hotovo když:** V žádném projektu se stejný odstavec delší než 10 slov neobjeví ve více než 2 hardwarových krocích. Test v src/core.test.ts nebo samostatném testu prochází `lesson(i)` a renderovací data kroku a hlídá to.

### Z2 · Opakované díly a vodiče nejdou po skupinách
- **Priorita:** P1
- **Důkaz:** `lesson.ts` vytváří 1 krok na díl a 1 krok na vodič. LED sloupec má 41 kroků (10× „Rezistor · 1000 Ω“, 10× „GPn → An“, 10× „Jn → Jm“, 10× „GND → An“). Hrací kostka má 27 kroků (6× rezistor + LED + 2 vodiče). Sedmisegment má 27 kroků. V rozbalovacím seznamu kroků se pak deset položek jmenuje stejně, „Rezistor · 1000 Ω“, a liší se jen pořadovým číslem.
- **Dopad:** Postavit začátečnický projekt LED sloupec trvá desítky kliknutí na „Další“. Ve třídě to vede k únavě a chybám v pořadí.
- **Navržené řešení:** Do `lesson.ts` přidat seskupení `HardwareStep → {title, body, parts?: Part[], wires?: Wire[]}`:
  - **Dávka stejných dílů:** sousední díly se stejným `type` a `value` spojit do jednoho kroku, například „Osaď 10× rezistor 1 kΩ · řady 14–23, otvory J↔…“. Zvýraznit všechny cílové otvory najednou. `stepStatus` pak hlásí „✓ 7 / 10, chybí řady 21–23“.
  - **Dávka vodičů se stejným vzorem:** sousední vodiče GPn→Ax s rostoucím n i x („Propoj GP0–GP9 s A1–A10, každý zvlášť“), vodiče GND→stejný sloupec a propojky Jn→Jm. Krok zobrazí tabulku dvojic, zvýrazní všechny konce a hlásí průběžný stav „✓ 4 / 10“.
  - **Opakovaná jednotka** (kostka, RGB): první jednotku vést podrobně („LED 1: rezistor, LED a 2 vodiče“) a další nabídnout jedním krokem „Zopakuj pro LED 2–6 (řady 5, 9, 13, 17, 21)“. Pedagogicky je lepší postavit a vyzkoušet jednu jednotku a pak ji zopakovat.
  - Nadpisy kroků doplnit o cíl: „Rezistor 1 kΩ · řada 14“ místo samotného „Rezistor · 1000 Ω“. Psát „1 kΩ“ místo „1000 Ω“.
  - `Pinned`, `guideWire` a `model` v main.tsx a Board.tsx rozšířit na pole.
- **Odhad po úpravě:** LED sloupec 41 → 5 kroků, Sedmisegment 27 → 5, Kostka 27 → 6, RGB 8 → 5, Klávesnice 9 → 2, Čerpadlo a DC motor 15 → ~9.
- **Hotovo když:** Žádný Začátečnický projekt nemá víc než 10 hardwarových kroků. Test lessons.mjs projde při sestavování myší i se skupinovými kroky. `stepStatus` u skupiny počítá hotové položky.

### Z3 · Import jako první kódový krok ve všech 33 projektech
- **Priorita:** P2
- **Důkaz:** Všech 33 projektů začíná krokem importů. Box „Jak začít“ v Tutorial.tsx říká: „Nejprve připoj importy, aby se další bloky objevily v nabídce.“ Je to nutné, protože filtr „oko“ (Blocks.tsx, `filters.auto`) je při každém otevření zapnutý a skryje bloky bez importu (`palette()` vrací z `push`, když chybí import). Aplikace přitom import doplní sama, pokud je oko vypnuté (README: „Po zapojení příkazu… se potřebný import doplní“, Blocks.tsx: hint „Doplněno automaticky“). Texty importních kroků jsou v lessonDevices.ts sdílené šablony `kit()` a `machine` a v 14 projektech skoro shodné.
- **Dopad:** Nováček začíná nejabstraktnějším krokem („from machine import Pin“). Nic se neděje a import je zároveň nejvíc „klikací“ úkon: přepni knihovnu, pak jméno, pak „+“. V pozdějších projektech jde o rutinu, kterou návod pokaždé popisuje celou.
- **Navržené řešení (doporučení):**
  1. V prvních 2–3 projektech (Blikající LED, RGB, Stmívač) import ponechat a vysvětlit ho metaforou „vytáhni nářadí z krabice“. Krok zkrátit na 2 položky a přidat odkaz do wiki „Importy“.
  2. Od čtvrtého projektu nahradit text kontrolním seznamem „Importy: machine → Pin, PWM · time → sleep_ms“ a tlačítkem **„Doplnit importy podle vzoru“**. Tlačítko vloží importní bloky z `chapter.code` jako běžnou úpravu s Ctrl+Z.
  3. Alternativa nebo doplněk: ve Výuce nechat ve filtru oka viditelné i bloky bez importu, šedě s popiskem „import se doplní sám“. Takové bloky by se pak řešily stejně jako mimo filtr.
- **Hotovo když:** Kódový krok importů má nejvýš 25 slov. Od čtvrtého projektu je dostupné tlačítko „Doplnit importy“. lessonPalette.test.ts prochází i varianta, kdy se importy doplní tlačítkem.

### Z4 · Kódové kroky jsou příliš husté a míchají typy obsahu
- **Priorita:** P1
- **Důkaz:** Medián je 44 slov, průměr 45,6 a maximum 83 (Maják SOS krok 5, Jingle Bells krok 3, Hrací kostka krok 4). Blikající LED krok 3 obsahuje v jednom odstavci 11 vět: vlož smyčku, vysvětlení True, vlož zapni, vlož čekej, vlož vypni a čekej, spusť, ověř, co by se stalo bez pauzy, experiment se 100 ms a otázku. Experiment je vždy až na konci textu, za vysvětlením.
- **Dopad:** Student neví, kde končí „udělej“ a začíná „proč“. Po spuštění simulace hledá otázku uprostřed textu. Na úzkém panelu (1024×720) je odstavec dlouhý přes celou výšku.
- **Navržené řešení:** Strukturovaná data kroku podle šablony níže. Datový model `notes` změnit z `[start, title, body]` na objekt `{start, title, goal, steps: string[], why, tryIt?, question?, answer?}`. Tutorial.tsx pak vykreslí číslovaný seznam akcí a oddělené boxy „Proč to funguje“ a „Vyzkoušej“ (s rozbalovací odpovědí). Lze převádět postupně: když položka zůstane řetězcem, vykreslí se postaru.
- **Hotovo když:** Každý kódový krok má nejvýš 5 akcí. Každá akce je jedna věta s jedním blokem. „Proč“ má nejvýš 2 věty. Experiment a otázka jsou vizuálně oddělené. Test hlídá, že žádná akce nemá víc než 25 slov.

### Z5 · Názvy nabídek a části programu: shoda s UI a srozumitelnost
- **Priorita:** P2
- **Důkaz:** Názvy v textech odpovídají `categories` v src/values.ts a `sections` v src/shapes.ts. Ověřuje to i lessonPalette.test.ts. Pro začátečníka jsou ale matoucí:
  - Funkce „definuj“ a „vrať“ leží v nabídce **Kontejnery** (mapování `Funkce: 'Kontejnery'`). Text proto zní „Do části Funkce přetáhni z Kontejnerů ‚definuj‘“ a „Funkce“ tu znamená část plochy, ne nabídku.
  - Logické `and` se volí v prostřední nabídce bloku porovnání (Vodováha: „přepni == na and“). Začátečník ho v **Podmínkách** jako samostatný blok nenajde.
  - Opakované upozornění „střída bez znaku %“ (u č. 15, 16, 4, 25, 3) prozrazuje dva podobné bloky s nejasným rozdílem.
  - Pády a slovesa se střídají: „Do Importů knihoven“, „V Importech knihoven“, „Z nabídky Importy knihoven“ a „přetáhni / vlož / dej / připoj / přidej“ pro stejný úkon. Hledání podle textu tím vázne.
  - Blok se často popisuje Pythonem (start.value(), read_u16), ne svým českým popiskem.
- **Dopad:** Student hledá nabídku, která neexistuje, nebo blok v nečekané nabídce.
- **Navržené řešení:** Názvy nabídek a bloků psát tučně v 1. pádě v pevném formátu: **Smyčky** → „opakuj stále“ → do **Program · main**. Případně je vykreslit jako klikací čip, který otevře nabídku a zvýrazní blok (Blockly flyout + highlight). Zvážit samostatnou kategorii **Funkce** (def, return, volání) místo Kontejnerů a samostatný blok „a zároveň / nebo“ v Podmínkách. Sloveso sjednotit na „přetáhni“ (z nabídky) a „připoj pod“ (pod blok).
- **Hotovo když:** Test projde všechny `notes` a `devices`, najde odkazy na nabídky (tučný čip) a ověří, že existují v `categories`. Blok „definuj“ je v nabídce, jejíž název obsahuje „Funkce“.

### Z6 · Nevysvětlené pojmy a přetížení prvních projektů
- **Priorita:** P2
- **Důkaz:** Bez vysvětlení nebo odkazu zůstávají GPIO a fyzický pin (Blikající LED krok 2 uvádí tři čísla téhož vývodu), PULL_UP a PULL_DOWN („vnitřní rezistor“), výjimka (try/finally v č. 24, 25, 27), metoda, parametr, n-tice, šestnáctkový zápis, sběrnice, takt, kalibrace, dělič a bitová maska. Stmívač, třetí projekt úrovně Začátečnický, zavádí najednou ADC, PWM, střídu, 65535 a print.
- **Dopad:** Text pojmy zmiňuje, ale nováček je nemá kde dohledat. Wiki existuje, jen z kroků nevedou odkazy.
- **Navržené řešení:** Do textů kroků přidat odkazy na wiki: syntaxe `[[GPIO]]` se v Tutorial.tsx vykreslí jako odkaz, který otevře Nápověda → Principy nebo Součástky. Ke každému projektu přidat seznam „Nové pojmy v tomto projektu“ (2–4 položky) na Úvod. V Blikající LED ponechat jen GP0, fyzický pin přesunout do „Proč“.
- **Hotovo když:** Každý projekt má na Úvodu „Nové pojmy“ s odkazy. Každý pojem z výše uvedeného seznamu je při prvním výskytu odkazem do wiki.

### Z7 · Jingle Bells: nadpis nesedí, 11 appendů a obrat přes „Odebrat položku 1“
- **Priorita:** P1 (konkrétní chyba v obsahu)
- **Důkaz:** Krok 1 se jmenuje „Pojmenuj tóny“, ale obsahuje importy a PWM. Tóny se pojmenovávají až v kroku 2. Krok 2 vytváří prázdný seznam blokem „= seznam“ a odebráním položky. Krok 4 popisuje jen první tři z jedenácti `melodie.append(...)` a zbytek musí student opsat z Pythonu.
- **Dopad:** Začátečník neví, jak pokračovat po třetím appendu. Opakované skládání 11 téměř stejných bloků je zdlouhavé.
- **Navržené řešení:** Krok 1 přejmenovat na „Připrav bzučák“. Melodii zapsat jedním seznamovým literálem `melodie = [(E4, 300), …]` po řádcích. Pokud append zůstane z didaktických důvodů, zobrazit tabulku 11 dvojic a výslovně napsat: „Blok zkopíruj (Ctrl+C/V) a změň jen hodnoty podle tabulky.“ Vytvoření prázdného seznamu nabídnout jako samostatný blok „prázdný seznam []“. Projekt přeřadit na úroveň Těžký nebo za SOS a Kostku.
- **Hotovo když:** Nadpis každého kroku odpovídá jeho obsahu. Kontrolu nadpisů provede člověk, test může hlídat aspoň, že krok importů nemá v nadpisu sloveso „Pojmenuj“. Návod uvádí všech 11 dvojic.

### Z8 · Pořadí a úrovně: dvě osy obtížnosti, chybí nultý projekt
- **Priorita:** P1
- **Důkaz:** ProjectChoices.tsx má jediné pole `level`. Začátečnický LED sloupec má 41 hardwarových kroků. Displej TM1637 je druhý projekt a potřebuje cizí knihovnu. Mírně pokročilé jsou Jingle Bells a SOS (funkce s parametry, n-tice), ale také PIR (4 řádky). Těžké jsou Tranzistor, Joystick a OLED s triviálním kódem. Jediný projekt bez zapojení (Wi-Fi) je „Velmi těžký“. `Pin("LED")` (vestavěná LED na Pico W) model ani simulace nepodporují: v src nejsou žádné výskyty.
- **Dopad:** Začátečník podle štítku dostane projekt s náročnou stavbou nebo náročným kódem bez varování. Kdo nemá hardware nebo neumí ani print, nemá kde začít.
- **Navržené řešení:**
  1. Rozdělit štítek na **Programování: 1–4** a **Zapojení: 1–4**, například Tranzistor P1 / Z3 a Jingle Bells P3 / Z1. Pořadí řadit primárně podle programování.
  2. Přidat **nultou řadu bez hardwaru** (Wi-Fi nepotřebná): „0a Ahoj, Pico“ (print, text v uvozovkách), „0b Proměnná a počítání“ (přiřazení, + −, print), „0c Opakuj 10×“ (for, range, print) a „0d Rozhodni se“ (if/else s čísly). Výstup jde do terminálu, takže je hned vidět.
  3. Přidat **vestavěnou LED** `Pin("LED", Pin.OUT)` do modelu, simulace (LED na desce Pico) a jako ukázku „Blikni LED na desce“ bez zapojení. Je to typický první krok s Pico W.
  4. Navrhované pořadí začátku: 0a–0d → Blikni vestavěnou LED → Blikající LED (vnější) → RGB → Stmívač → PIR → Ultrazvuk (první if/else) → Čas bez čekání → SOS → Kostka → Jingle Bells. LED sloupec a Sedmisegment zařadit až po zavedení skupinových kroků (Z2).
- **Hotovo když:** Knihovna má aspoň 3 projekty bez zapojení na nejnižší úrovni a jeden s vestavěnou LED. Štítky ukazují obě osy. Test hlídá, že žádný projekt s úrovní programování 1 nemá víc než 10 hardwarových kroků (po Z2).

### Z9 · Kód studenta se nekontroluje, „Ověř své řešení“ je jen text
- **Priorita:** P1
- **Důkaz:** `stepStatus()` v lesson.ts kontroluje jen díly, hodnotu rezistoru a vodiče. Kódový krok nemá stav. Krok „Ověř své řešení“ (Tutorial.tsx, `step===last`) obsahuje jen výzvu porovnat výsledek s cílem.
- **Dopad:** Začátečník nepozná, který blok má špatně (odsazení, číslo GPIO, pořadí). Učitel musí chodit od lavice k lavici.
- **Navržené řešení:**
  1. `codeStatus(chapter, studentCode)` v lesson.ts. Normalizovat obě strany: vynechat prázdné řádky, sjednotit mezery a přejmenovat identifikátory podle pořadí prvního výskytu (alfa-přejmenování), protože student smí pojmenovat součástky jinak. Pak v kódu studenta hledat řádky úseku `chapter.code` ve správném pořadí a odsazení. Výsledek: „✓ Úsek odpovídá vzoru“ / „Chybí: `sleep_ms(500)` uvnitř smyčky“ / „Liší se: čekal jsem `Pin(0, …)`, máš `Pin(1, …)`“. Studentský kód je k dispozici přes `compile(w, main)` (viz lessonPalette.test.ts).
  2. Stav ✓ ukazovat i v rozbalovacím seznamu kroků a na kartě „Program krok za krokem“ na Úvodu.
  3. „Ověř své řešení“ změnit na kontrolní seznam: Zapojení X/Y ✓ (agregace `stepStatus`), Kód: kroky ✓ nebo odkaz na první neshodu, Simulace: volitelné `expect` v datech ukázky (například „GP0 se mění každých 500 ms ±50“), vyhodnocené z trasování simulace. Nakonec 2–3 typické chyby projektu („LED nesvítí → otočená LED nebo chybí GND“).
  4. Kontrola nesmí blokovat: jiné funkční řešení je dovolené. Hláška to má říkat („Liší se od vzoru, to nemusí být chyba“).
- **Hotovo když:** Každý kódový krok ukazuje stav. Test pro všechny ukázky ověří, že `codeStatus` vzoru vrací ✓, vzor s přejmenovanou součástkou vrací ✓ a vzor se změněným číslem GPIO vrací konkrétní rozdíl.

### Z10 · Úvod: jak začít stavět, je skryté v restartu
- **Priorita:** P2
- **Důkaz:** Úvod říká: „Pak v nabídce restartu vyber, co si chceš sestavit sám.“ Restart je sbalený `<details>` „Restart výukového projektu“ s potvrzovacím dialogem „…nahradí včetně tvých úprav“.
- **Dopad:** Začátečník neví, jak začít od prázdna. Slovo „Restart“ a varovný dialog působí jako destruktivní akce.
- **Navržené řešení:** Na Úvod dát tři jasná tlačítka: **„Postavím vše sám“** (vymazat obojí a přejít na Obvod 1), **„Jen program“** (vymazat kód a přejít na Kód 1) a **„Prohlédnu si hotový vzor“**. Restart ponechat pro pozdější návrat.
- **Hotovo když:** Z Úvodu se jedním kliknutím (a jedním potvrzením) dostane student do prvního kroku stavby. journey.mjs to ověřuje.

### Z11 · Opakování stejných vět napříč projekty
- **Priorita:** P3
- **Důkaz:** Šablony `kit()`, `machine` a `pwm` v lessonDevices.ts se opakují ve 14 projektech. Věta o frekvenci I²C „100 000 Hz doplní blok sám“ je v 7 projektech, „Na bloku try klikni na + u slova ‚větev‘ a vyber finally“ ve 3, „pod celou podmínku, ale ještě dovnitř smyčky“ ve 3.
- **Dopad:** Každý projekt je samostatný, takže opakování je částečně v pořádku. Postupné ubírání podpory (fading) ale chybí a pokročilý student čte totéž znovu.
- **Navržené řešení:** Opakované postupy zapsat jednou do wiki („Jak přidat import“, „Jak nastavit I²C“, „Jak přidat větev Jinak / finally“). V krocích je při prvním výskytu v pořadí knihovny vysvětlit celé, později stačí jedna věta a odkaz.
- **Hotovo když:** Stejná věta delší než 12 slov se v textech kroků vyskytuje nejvýš 3×.

## Šablona kroku

```
Nadpis: sloveso + výsledek (≤ 5 slov)
Cíl: jedna věta, co bude po kroku jinak (co uvidím / co program umí).
Udělej:
  1. [Nabídka] → „blok“ → kam přesně (pod který blok / dovnitř čeho).
  2. Nastav: pole = hodnota.
  3. … (nejvýš 5 položek, 1 blok = 1 položka)
Proč to funguje: ≤ 2 věty, nový pojem jako odkaz do wiki.
Vyzkoušej: 1 změna + otázka. Odpověď je skrytá pod „Ukázat odpověď“.
Kontrola: ✓ / rozdíl (automaticky, viz Z9).
```

Datový tvar (návrh):
`{start:'while True', title:'Rozsviť a zhasni', goal:'…', steps:['…','…'], why:'…', tryIt:'…', question:'…', answer:'…'}`

### Vzor 1 · Blikající LED (idx 0), krok 3 „Rozsviť a zhasni“

Dnes: 79 slov v jednom odstavci.

> **Rozsviť a zhasni**
> **Cíl:** LED bude blikat stále dokola: půl sekundy svítí, půl sekundy je zhasnutá.
> **Udělej:**
> 1. **Smyčky** → „opakuj stále“ → přetáhni do části **Program · main**.
> 2. **Ovládání komponent** → „zapni“ → vlož **dovnitř** smyčky a vyber `majak`.
> 3. **Čas** → „čekej 500 ms“ → připoj pod „zapni“.
> 4. Pod něj připoj „vypni `majak`“ a znovu „čekej 500 ms“.
> 5. Spusť simulaci ▶.
>
> **Proč to funguje:** Co je uvnitř „opakuj stále“, se opakuje bez konce. V Pythonu to poznáš podle [[odsazení]]. Bez čekání by se LED přepínala tak rychle, že bys změnu neviděl.
> **Vyzkoušej:** Změň jen první čekání na 100 ms. *Jak dlouho teď LED svítí a jak dlouho je zhasnutá?* ▸ Ukázat odpověď: svítí 0,1 s, nesvítí 0,5 s.

### Vzor 2 · Jingle Bells (idx 4), krok 4 „Zapiš melodii“

Dnes: 74 slov, popisuje jen 3 z 11 bloků, struktura n-tice v appendu je vysvětlena zmateně.

> **Zapiš melodii**
> **Cíl:** Seznam `melodie` bude obsahovat 11 tónů. Každý tón je dvojice (výška, délka).
> **Udělej:**
> 1. **Kontejnery** → „do seznamu … přidej“ → přetáhni do **Program · main** a vyber `melodie`.
> 2. **Kontejnery** → „( , ) n-tice“ (hodnota bez jména) → vlož do bílého pole.
> 3. Do n-tice vlož vlevo `E4` z **Moje názvy**, vpravo napiš `300`.
> 4. Blok zkopíruj (Ctrl+C, Ctrl+V), připoj pod předchozí a změň hodnoty podle tabulky. Celkem jich bude 11.
>
> | # | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
> |---|---|---|---|---|---|---|---|---|---|---|---|
> | tón | E4 | E4 | E4 | E4 | E4 | E4 | E4 | G4 | C4 | D4 | E4 |
> | ms | 300 | 300 | 600 | 300 | 300 | 600 | 150 | 150 | 450 | 150 | 1200 |
>
> **Proč to funguje:** [[N-tice]] drží dvě hodnoty pohromadě, takže se tón a jeho délka nepomíchají. Každé „přidej“ prodlouží [[seznam]] o jednu dvojici.
> **Vyzkoušej:** Po dalším kroku melodii přehraj. Pak prohoď 9. a 10. dvojici. *Poznáš změnu?*

### Vzor 3 · Hrací kostka (idx 2), krok 4 „Rozsviť správný počet světel“

Dnes: 83 slov, 6 téměř stejných bloků, porovnání >= vysvětlené uprostřed textu.

> **Rozsviť tolik světel, kolik padlo**
> **Cíl:** Po hodu 4 se rozsvítí LED 1–4 a LED 5–6 zhasnou.
> **Udělej:**
> 1. **Ovládání komponent** → „nastav … na“ → připoj pod „hod = náhodně…“ (stále **uvnitř „pokud“**) a vyber `led_1`.
> 2. **Podmínky** → porovnání → vlož do bílého pole, uprostřed přepni `==` na `>=`.
> 3. Vlevo `hod` z **Moje názvy**, vpravo napiš `1`.
> 4. Blok 5× zkopíruj a změň: `led_2 … >= 2` až `led_6 … >= 6`.
> 5. **Další Python** → „vypiš“ s hodnotou `hod` připoj pod poslední „nastav“.
>
> **Proč to funguje:** Porovnání dá [[True / False]] a „nastav“ podle toho LED zapne nebo vypne. Při hodu 4 platí `4 >= 1` až `4 >= 4` a neplatí `4 >= 5` ani `4 >= 6`. Zhasnou tak i světla z minulého hodu.
> **Vyzkoušej:** Spusť simulaci a několikrát stiskni tlačítko. *Odpovídá číslo v terminálu počtu světel? Co by se stalo, kdybys místo `>=` použil `==`?* ▸ Odpověď: svítila by vždy jen jedna LED.

## Návrh úprav diagramů

### Diagram programu – src/Logic.tsx

Ověřené chování (z kódu):
- `tree()` vytvoří uzel z každého neprázdného řádku podle odsazení (předpokládá 4 mezery). Kreslí i importy a připojení komponent.
- Nadpis uzlu je `label` (if, smyčka, def, finally, break), jinak `lesson.program[step].title`. **Všechny řádky téhož kroku proto mají stejný nadpis.** Jingle Bells: 11× „Zapiš melodii po dvojicích“ a 5× „Nauč bzučák…“. Blikající LED: 4× „Rozsviť a zhasni“ a 2× „Připrav si nástroje“.
- `if` → rozvětvení Ano/Ne. Větev Ne hledá jen bezprostředně následující `else:`. **`elif` se neřeší:** nakreslí se jako běžný uzel *po* rozvětvení se šipkou ↓ (jako by šlo o další příkaz). Následující `else:` vrátí `null` a **jeho tělo se nevykreslí vůbec**. Ve vzorech zatím `elif` není, flow.ts ho ale podporuje (emit 'elif'), takže chyba se projeví při první nové ukázce.
- `try:` nemá popisek (nadpis kroku). `except` se kreslí jako další příkaz. `else:` u for/while se zahodí i s tělem. `continue` a `return` nemají popisek.
- `break` má natvrdo popisek „↗ Za smyčku · přeskoč čekání“ (platí jen pro Wi-Fi). Koncový uzel: `lines.includes('while True:')` nebo `choice.index===11` → „Čekej na události“, tedy podmínka napsaná natvrdo podle indexu.
- `def`/`async def`: kreslí se v toku programu na místě definice se šipkou ↓ k dalšímu příkazu, což svádí k dojmu, že se tělo provede. U úloh (`async def` v č. 11) popisek „spustí se při volání“ neodpovídá skutečnosti, spouští je plánovač.
- `while podmínka:` se kreslí jako „↻ Smyčka“ bez zjevné otázky „Platí podmínka?“ a bez výstupní šipky Ne.
- Rozvětvení je mřížka 2 × `minmax(0,1fr)` s písmem 12 px a `overflow-wrap:anywhere`. Při vnoření (smyčka → if → smyčka, Kostka) se sloupce na úzkém panelu při 1024×720 zužují a kód se láme uprostřed slova. Vizuálně jsem to neověřoval, je potřeba zkontrolovat v Chromu.
- Diagram neukazuje, kde student právě je (aktuální krok), a kliknutí jen přepne na krok.

Návrhy:
1. **Seskupit po sobě jdoucí jednoduché příkazy téhož kroku do jednoho uzlu:** nadpis kroku jednou a pod ním seznam řádků kódu (max. 4, pak „+7 dalších“). Importy a připojení komponent sloučit do jednoho uzlu „Příprava (importy, součástky)“. Jingle Bells by klesl z ~24 uzlů na ~7.
2. **Plná podpora větví:** `if / elif / else` jako jedno rozvětvení s N sloupci nebo jako kaskáda „Ne → další podmínka?“. `try / except / else / finally` jako box „Zkus“ s vedlejší cestou „Při chybě“ a společným „Vždy“. `for/while … else`. Do testu přidat ukázkový kód s elif a except, který ověří, že se vykreslí všechna těla (žádný řádek se neztratí).
3. **`while podmínka`** kreslit jako rozhodnutí: „◇ Platí `<podmínka>`? Ano → tělo ↰, Ne → pokračuj“. `while True` ponechat jako „↻ stále“.
4. **Funkce a úlohy** kreslit stranou (pravý sloupec nebo sekce „Funkce“ pod hlavním tokem). Volání v hlavním toku označit ↪ a po kliknutí přeskočit na definici. U `async def` psát „úloha · spustí ji plánovač“.
5. **Popisky odvodit z kódu:** `break` → „↗ Ukonči smyčku `<hlavička>`“. Konec: zjistit nejvyšší úroveň (`while True` → „Běží do zastavení“, poslední volání `run_events()` → „Čeká na události“), ne podle indexu.
6. **Zvýraznit aktuální krok** a po otevření na něj posunout pohled. Volitelně přepínat „Zjednodušený / Celý“.
7. Pro panel 1024×720: rozvětvení se při šířce pod ~320 px skládá pod sebe (Ano nad Ne s barevným pruhem). Kód nelámat uprostřed tokenu (`overflow-wrap:normal` + vodorovný posun).
- **Hotovo když:** Jingle Bells má v diagramu ≤ 8 uzlů. Test vykreslí syntetický program s `if/elif/else`, `try/except/finally`, `for…else`, `break` a `return` a každý řádek kódu najde právě jednou. V Logic.tsx nezbývá podmínka podle `choice.index`.

### Schéma zapojení – src/Diagram.tsx

Ověřené chování (z kódu):
- Jde o síťové schéma: uzly jsou svislé sloupce po 64 px nahoře a součástky boxy vpravo s řádkem pro každý vývod. Symboly existují jen pro res, led, diode, cap, button a buzz (+flyback), ostatní díly jsou textové boxy.
- Šířka je `36 + 64 × počet uzlů + 290`. U LED sloupce (~31 uzlů) vychází přes 2 300 px. Výchozí zoom je 100 % a „Přizpůsobit“ se musí kliknout ručně. Při 1024×720 je tedy potřeba vodorovné posouvání.
- Ve Výuce („Schéma vzoru“) se otevírá bez `initial`, takže se nezvýrazní uzel aktuálního vodiče ani díl. Tlačítko se jmenuje „Zpět na pole ×“, i když student přišel z Výuky. Kliknutí na vodič (`close(i)`) Tutorial ignoruje.
- Názvy uzlů (N1, N2…) se v dialogu nevysvětlují (README ano). Popisky dílů se zkracují na 25 znaků.

Návrhy:
1. Při otevření z Výuky předat `initial = net(aktuální vodič / první vývod dílu)` a zvýraznit cílové vývody. Kliknutí na vodič v seznamu přepne Výuku na odpovídající hardwarový krok.
2. Při otevření automaticky použít „Přizpůsobit“, pokud schéma přesahuje panel (nejméně 50 %).
3. Nad legendou krátké vysvětlení „Sloupec = jeden elektrický uzel (vše, co je propojené). N1, N2 = uzly bez přímého pinu Pica“ s odkazem do wiki „Elektrický uzel“.
4. U skupinových kroků (Z2) zvýraznit celou skupinu. Volitelně seskupit opakované jednotky (10× rezistor) do sbalitelného řádku „10× Rezistor 1 kΩ“.
5. Doplnit symboly aspoň pro tranzistor NPN, potenciometr a fotorezistor, které se v začátečnických projektech objevují. Ostatní moduly ponechat jako boxy.
6. Text tlačítka zavření nastavit podle kontextu: „Zavřít schéma“ ve Výuce, „Zpět na pole“ v zapojení.
- **Hotovo když:** Při otevření ze 3. kroku Blikající LED je zvýrazněný uzel GP0. LED sloupec se při 1024×720 otevře celý bez posouvání. Test journey.mjs otevře schéma z hardwarového kroku a ověří `aria-pressed` na správném uzlu.

## Drobnosti

- Úvod (Tutorial.tsx) píše „{N} propojovacích vodičů“ bez skloňování. U projektů se 2–4 vodiči (Blikající LED, Čas bez čekání, Jingle Bells, Ultrazvuk, RGB, TM1637) tak vzniká chybný tvar „2 propojovacích vodičů“. Správně je „2 propojovací vodiče“.
- `stepStatus` u vodiče vrací vždy „Klikni na oba označené konce. Barvu si vyber sám.“, i když je jeden konec už správně. Lepší je „Chybí konec J14“.
- Úroveň zapojení v rozbalovacím seznamu: nadpisy vodičů „GND (pin 3) → J10“ jsou v pořádku. Nadpisy dílů doplnit o cíl (Z2).
- Barometr „Pokles tlaku“: název neodpovídá programu (pevná mez). Buď projekt přejmenovat („Nízký tlak“), nebo doplnit porovnání s předchozím měřením.
