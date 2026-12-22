# Třetí audit b(M)acke the Pi · 22. 12. 2026

Nezávislá kontrola rozpracovaných změn nad commitem `88ac1d5` (sestavení v `dist` z 14:09). Kód aplikace se při auditu neměnil.

> **Stav po opravách, 22. 12. 2026:** Nálezy N1 až N19 jsou opravené v pracovní kopii, text níže popisuje stav před nimi. Testy jsou v `src/audit3.test.ts`. Opravy už další nezávislý audit neprověřoval.

## Odpovědi na pět otázek

| Otázka | Stav | Shrnutí |
| --- | --- | --- |
| 1. Fungují bloky? | Ano, se dvěma vážnými chybami | Převod tam a zpět je spolehlivý až na podmínky s `not` a `and`/`or`, kde se tiše změní význam programu (N1), a na nesouhlasné odsazení, kde se řádky přehází (N19). Odložené bloky se neztrácejí, bloky se bez nich už nezamykají. |
| 2. Pomáhá diagnostika? | Většinou ano | Časté chyby mají jednu správnou českou radu. Selhává číslo řádku u `while` a neuzavřené závorky (N2, N3), terminál neví, co ví záložka Chyby (N4), a české uvozovky dostanou nesmysl (N5). |
| 3. Dá se napsat, co začátečník potřebuje? | Téměř | Proměnné, větve, smyčky, funkce, seznamy, text i součástky bloky mají. Chybí `input()` (N10) a hledání nevede k importu ani k běžným slovům (N11). |
| 4. Je wiki správná a propojená? | Ano | Ukázky fungují a věcnou chybu jsem nenašel. Nové automatické odkazy ale někdy míří na jiný význam slova (N13). |
| 5. Jsou návody dobré? | Ano | Postupy, tabulky, diagram i schéma odpovídají programu. Našel jsem jednu špatnou nabídku (N12) a drobnosti v textech (N17). |

**Pořadí oprav:** N1 a N19 hned. Potom N2 až N5 a N8 (společně řeší většinu matoucích hlášení), N12 a N13 jsou rychlé. Zbytek podle času.


## Nálezy

P1 = chybný výsledek nebo ztráta práce, P2 = mate začátečníka, P3 = drobnost. Všechny nálezy jsem zopakoval, domněnky jsou zvlášť na konci.

### N1 · `not` s `and` / `or` změní význam programu · P1

**a) Python → bloky → Python.** Vstup:

```python
x = 5
hotovo = False
if x == 0:
    print("nula")
elif not hotovo and x < 3:
    print("malo")
else:
    print("jinak")
```

- **Skutečnost (v prohlížeči):** program vypíše `jinak`. Po změně čísla 5 na 6 v bloku se řádek 5 přepíše na `elif not (hotovo and x < 3):` a program vypíše `malo`. Bez varování.
- **Očekávání:** řádek zůstane, výstup je dál `jinak`.
- Stejně dopadlo všech 13 zkoušených podmínek v `elif` s `not` před `and`/`or`, například `not x or y`, `not (x in s) or y`, `not btn.value() or y`, `x or not (y) and z`.

**b) Bloky → Python.** Podmínka složená z bloků „a zároveň“, „nebo“ a „neplatí“:

První řádek tabulky jsem složil z bloků skutečné palety, další dva ze stejných typů bloků.

| Složené bloky | Vygenerovaný Python | Správně |
| --- | --- | --- |
| a **a zároveň** ((neplatí x) **nebo** y) | `a and not x or y` | `a and (not x or y)` |
| ((neplatí x) **nebo** y) **a zároveň** a | `not x or y and a` | `(not x or y) and a` |
| **neplatí** ((neplatí x) **nebo** y) | `not not x or y` | `not (not x or y)` |

**c) Šedý blok.** `if not hotovo and pocet < 3:` a stejné `while` se nezmění, ale celé i s tělem skončí jako šedý blok „Python“. Jde o běžnou podmínku začátečníka.

- **Příčina:** Lezer čte `not x or y` jako `not (x or y)` (strom `UnaryExpression(not, BinaryExpression)`). Kód mu věří na dvou místech: `src/values.ts:872–877` (čtení výrazu) a `src/precedence.ts:19` (závorkování). U `if` a `while` škodu zastaví pojistka `src/flow.ts:606`, větev `elif` se vrací dřív (`src/flow.ts:554–566`) a pojistku obejde.
- **Oprava:** U `not` rozdělit výraz podle skutečné priority: je-li uvnitř nezávorkované `and`/`or`, patří `not` jen k levé části. Použít v obou souborech. Pojistku doplnit i pro `elif`.
- **Hotovo když:** všech 13 podmínek projde v `if`, `elif` i `while` beze změny a bez šedého bloku a tři složeniny z tabulky vytvoří správný Python. Test porovná i pravdivostní tabulku.

### N19 · Nesouhlasné odsazení v těle přehází příkazy · P1

- **Vstup:** `x = 5` / `if x > 1:` / 8 mezer a `print("a")` / 8 mezer a `print("b")` / 4 mezery a `print("c")`. Vznikne například po smazání řádku `for …:`.
- **Skutečnost (v prohlížeči):** Chyby píšou „Bez zjištěných chyb“, i když takový program Python nespustí. Po změně 5 na 6 v bloku se Python přepíše na pořadí `print("c")`, `print("a")`, `print("b")` a simulace vypíše c, a, b.
- **Očekávání:** rada „Zarovnej řádek s příkazy ve stejném těle“ a žádný přesun řádků.
- **Příčina:** `inspect` tuto chybu nehlásí. `src/flow.ts:547` vyskočí z těla až k `if` a řádek se 4 mezerami připojí znovu na začátek těla.
- **Oprava:** Nesouhlasný návrat odsazení hlásit jako chybu syntaxe a do opravy z něj nesestavovat bloky.
- **Hotovo když:** vstup má uvedenou radu a úprava bloku nikdy nezmění pořadí řádků. Stejně u těla `def` a smyček.

### N2 · Chyba v podmínce `while` ukáže jiný řádek a poradí nesmysl · P2

- **Vstup:** `x = 0` / `while x < limit:` / `    x += 1` / `    print(x)`
- **Skutečnost (v prohlížeči):** „Chyba na řádku 4 (Smyčka) · Text napiš do uvozovek, třeba "Ahoj"…“. Červeně svítí správný blok „vypiš“. Podobně `while true:` s tělem o dvou řádcích hlásí řádek 3 a `while x < "5":` poslední řádek těla.
- **Očekávání:** řádek 2 a rada k názvu `limit`.
- **Příčina:** MicroPython přiřadí podmínce `while` číslo posledního řádku těla. `src/trace.ts:58` ho jen přeloží.
- **Oprava:** V simulaci použít řádek posledního volání `_step`. Pro Pico: není-li jméno z NameError na hlášeném řádku, ale je v hlavičce nadřazeného `while`, ukázat hlavičku.
- **Hotovo když:** všechny tři vstupy ukážou řádek s `while` a rada mluví o podmínce.

### N3 · Neuzavřená závorka hlásí řádek, který neexistuje · P2

- **Vstup:** jediný řádek `print("ahoj"`
- **Skutečnost (v prohlížeči):** „Chyba na řádku 3 · Zkontroluj odsazení, závorky a dvojtečky…“. Čtyřřádkový program končící `sleep(0.5` hlásí řádek 9. Záložka Chyby má přitom přesnou radu „Uzavři závorku znakem ).“
- **Příčina:** `src/trace.ts:58`, pro řádek za koncem mapy se vrátí číslo z upraveného programu.
- **Oprava:** Číslo omezit počtem řádků. U SyntaxError a IndentationError převzít řádek i radu ze `syntaxHints(code)`.
- **Hotovo když:** terminál a Chyby ukazují stejný řádek a stejnou radu.

### N4 · Terminál radí obecně, i když záložka Chyby zná přesnou příčinu · P2

- **Vstup:** `x = 5` / `if x == 5:` / `print("a")`
- **Skutečnost (v prohlížeči):** terminál „Chyba na řádku 3 · Zkontroluj odsazení, závorky a dvojtečky…“, záložka Chyby „Řádek 2 · Pod hlavičku odsaď příkaz o čtyři mezery“. Stejně `for`, `def`, `while` bez odsazení, `s = [1, 2, 3` / `print(s)` a `led = Pin(15, Pin.OUT` / `led.on()`.
- **Příčina:** `src/trace.ts:63` a `:160` posuzují jen jeden řádek.
- **Oprava a hotovo když:** stejné jako u N3.

### N5 · České uvozovky dostanou nesmyslnou radu · P2

- **Vstup:** `print(„ahoj“)` (vznikne třeba kopírováním z Wordu), také `print(“ahoj”)`
- **Skutečnost:** Chyby „Pro bloky zvol název bez diakritiky, například „ahoj“.“, terminál (v prohlížeči) „Zkontroluj název a vytvoř proměnnou nebo součástku…“
- **Očekávání:** „Použij rovné uvozovky, například "ahoj".“
- **Kde:** `src/diagnostics.ts:79–82`, `syntaxAdvice` od řádku 20.
- **Oprava:** Znaky „ “ ” ‚ ‘ ’ mimo text rozpoznat jako první a jiné rady k řádku nepřidávat.
- **Hotovo když:** oba vstupy mají tuto jedinou radu v Chybách i v terminálu.

### N6 · Falešné rady navíc u větví a odsazení · P2

| Vstup | Skutečnost navíc nebo místo správné rady | Očekávání |
| --- | --- | --- |
| `if` správně, `elif x == 6` bez dvojtečky, `else:` správně | také „Řádek 6 · Větev zarovnej s odpovídajícím if…“ u správného `else` | jen dvojtečka na řádku 4 |
| `if` … / `else x == 6:` | „odsazený navíc“ a „Větev zarovnej“ | „Pro podmínku použij elif.“ |
| `elif x:` / `    print(1)` bez `if` | také „Řádek 2 odsazený navíc“ | jen chybějící `if` |
| `if True:` / `    x = 1` / `else:` / prázdno | také „Větev zarovnej“ | jen „Pod hlavičku odsaď příkaz“ |
| `if x == 5:` / `    print("a")` / 5 mezer a `print("b")` | „Vrať ho na začátek řádku.“ | „Zarovnej ho s řádkem nad ním.“ |
| `    sleep(1)` / 2 mezery a `led.off()` / `    sleep(1)` uvnitř `while` | u správného řádku 8 „Vrať ho na začátek řádku“ | jen rada na řádku 7 |

- **Kde:** `src/diagnostics.ts:51` a `:84–105`.
- **Hotovo když:** každý řádek tabulky dá právě jednu očekávanou radu.

### N7 · Našeptané názvy jsou mimo · P2

| Vstup | Skutečnost | Očekávání |
| --- | --- | --- |
| `led = Pin(15, Pin.out)` | „Myslíš on?“ (v prohlížeči) | Pin.OUT |
| `Pin.PULLUP`, `Pin.INPUT` | bez návrhu | Pin.PULL_UP, Pin.IN |
| `x = 1` … `elif x > z:` | „Název z není definovaný. Myslíš x?“ | rada bez návrhu |
| `def f():` … `print(x)` mimo funkci | „Myslíš f?“ | rada bez návrhu, případně vysvětlit místní proměnnou |
| `LED.on()` při existujícím `led` | bez návrhu | „Myslíš led?“ |

- **Kde:** `src/trace.ts:37–50` (u jednopísmenných jmen vyhoví každé jiné písmeno) a `:98`.
- **Oprava:** Jména o jednom znaku nenabízet, porovnávat i bez ohledu na velikost písmen, k `Pin` doplnit OUT, IN, PULL_UP, PULL_DOWN.
- **Hotovo když:** každý vstup dá očekávanou radu.

### N8 · Simulace projde i bez importu, na Picu program spadne · P2

- **Vstup:** `led = Pin(15, Pin.OUT)` / `led.on()` / `print("ok")` bez importu.
- **Skutečnost (v prohlížeči):** „ok“, „✓ Program skončil.“, záložka Chyby prázdná. Stejně `ADC(26)`, `random.randint(1, 6)` bez `import random` a `time.sleep(0.1)` jen s `from time import sleep`. Naopak `sleep(0.1)` bez importu správně spadne s dobrou radou.
- **Očekávání:** rada „Chybí import“, která už existuje (`src/trace.ts:152`).
- **Příčina:** `src/sim.worker.js:91` a dál definuje `time`, `random`, `asyncio`, `Pin`, `ADC` a `PWM` ve stejném prostoru jmen jako program studenta.
- **Oprava:** Pomocné moduly importovat pod skrytými jmény (`_time`) a program spouštět v prostoru bez nich.
- **Hotovo když:** všechny čtyři vstupy skončí v simulaci radou o chybějícím importu a ukázky dál fungují.

### N9 · Platné příkazy desky hlásí simulace jako chybu studenta · P2

- **Vstupy a skutečnost:** `p.high()`, `p.low()`, `p.irq(…)`, `p.init(Pin.IN)` → „Objekt Pin nezná název za tečkou. Ověř jeho zápis“. `network.WLAN(network.STA_IF)`, `s.duty_ns(1500000)` a `machine.reset()` → podobně. `PWM(15)` → „Před tečkou je číslo a nezná .id. Ověř, zda jsi součástku nepřepsal jinou hodnotou.“ `import neopixel`, `import dht`, `import rp2`, `from machine import WDT` → „Knihovna nebo její část chybí. Ověř jméno v importu i soubor na desce.“
- **Očekávání:** jde o součást MicroPythonu pro Pico a běžný obsah návodů z internetu. Rada má znít „Simulace tento příkaz nepodporuje, na Picu fungovat může.“ `high`, `low` a `init` lze přímo doplnit.
- **Kde:** `src/sim.worker.js` (třídy Pin, PWM), `src/trace.ts:98–105` a `:120–124`. `irq` a `init` jsou dokonce v nabídce názvů na řádku 98.
- **Hotovo když:** žádný z těchto vstupů netvrdí, že student udělal překlep.

### N10 · `input()` program tiše zastaví · P2

- **Vstup:** `jmeno = input("Jmeno: ")` / `print(jmeno)`
- **Skutečnost (v prohlížeči):** stav „Běží“, terminál je prázdný, neukáže ani otázku a psát do něj nejde (žádné vstupní pole). Chyby jsou prázdné. V paletě hledání `input` hlásí „Žádná shoda“.
- **Očekávání:** pole pro odpověď, nebo aspoň okamžitá rada, že `input()` simulace nepodporuje.
- **Kde:** `src/sim.worker.js`, `codeWarnings` v `src/diagnostics.ts:107`.
- **Hotovo když:** student po spuštění hned ví, co dělat.

### N11 · Hledání bloku skončí slepou uličkou · P2

- **Vstup:** nový program bez importů, do „Hledat blok“ napsat `čekej`, `sleep`, `zapni`, `výstup` nebo `náhoda`.
- **Skutečnost (v prohlížeči):** jen text „Zkontroluj importy, názvy a filtry.“ Skupina Čas přitom ve stejné situaci nabízí tlačítko „+ Přidat import“.
- **Očekávání:** stejné tlačítko i ve výsledku hledání.
- **Další slova bez užitečného výsledku i při zobrazení všech bloků:** `servo` (blok se jmenuje „úhel serva“), `plus`, `krát`, `porovnej`, `délka` (nenajde len), `volej`, `blikni`, `pípni`.
- **Kde:** `src/values.ts:1338–1352`, podmínka `!terms.length`, a klíčová slova `searchKeywords`.
- **Hotovo když:** hledání `čekej` v prázdném projektu nabídne import a každé uvedené slovo najde příslušný blok.

### N12 · Lekce posílá pro „vypiš“ do špatné nabídky · P2

- **Vstup:** Grove · Světlo a zvuk → Výuka → Kód → „Sleduj oba sloupce“.
- **Skutečnost (v prohlížeči):** postup říká „blokem „vypiš“ s tlačítkem + z Další Python“. Blok je v nabídce Výpis a text, což správně uvádí i tabulka o kus níž.
- **Kde:** `src/lessonDevices.ts:94`.
- **Hotovo když:** text jmenuje Výpis a text a test hlídá dvojici blok a nabídka v textech postupů.

### N13 · Automatické odkazy wiki vedou na jiný význam slova · P2

| Text | Slovo | Odkaz vede na |
| --- | --- | --- |
| pojem Perioda „Doba jednoho celého cyklu“, blok PWM „polovinu každého cyklu zapnutý“ | cyklu | Smyčka |
| pojem Úbytek napětí „při průchodu proudu“, ukázka s NPN „průchod většího proudu“ | průchodu | Průchod smyčkou |
| princip I²C „stejnou dvojicí vodičů“, H-můstek „dvojicí vstupů“ | dvojicí | N-tice |
| pojem MOSFET „Modul LR7843“, blok ultrazvuku „Ultrazvukový modul“ | modul | Knihovna a modul |
| Klávesnice „jeden řádek s jedním sloupcem“, blok LCD „první řádek“ | řádek | Řádek zdrojového kódu |

- **Kde:** `src/wikiForms.ts:20, 21, 24`, aliasy v `src/wikiBasics.ts:94, 116, 117, 126, 297`.
- **Oprava:** Víceznačná slova z automatických odkazů vyřadit a tam, kde pomohou, použít výslovný odkaz `[[g:…|…]]`.
- **Hotovo když:** žádný text z tabulky neodkazuje na uvedený pojem.

### N14 · Časté překlepy mají jen obecnou radu · P3

- **Vstupy:** `print("x je " x)`, `[1, 2 3]`, `Pin(15 Pin.OUT)` (chybí čárka), `print(Ahoj svete)` (chybí uvozovky), `for i in range 5:`, `sleep 1`, `2x = 5`, `x = 5 +`, `form machine import Pin`, `import Pin from machine`, `from machine import Pin PWM`, `if x == 5 && x > 1:`, `if x > 3 and < 10:`, `x <> 5`, `led.on():`, `a + = 1`, `// komentar`.
- **Skutečnost po spuštění:** „Zkontroluj odsazení, závorky a dvojtečky na tomto i předchozím řádku.“ Závorky ani odsazení v nich přitom chybné nejsou.
- **Kde:** `syntaxAdvice`, `src/diagnostics.ts:20–53`.
- **Oprava:** Přidat aspoň chybějící čárku, `&&`/`||`, `range` a `sleep` bez závorek a pořadí `from … import …`.
- **Hotovo když:** tyto čtyři skupiny mají vlastní radu.

### N15 · Rady s nesprávným obsahem · P3

| Vstup | Skutečnost | Očekávání |
| --- | --- | --- |
| `if x ! = 5:` | „Porovnávej pomocí ==“ | `!=` piš bez mezery |
| `for = 3` | „doplň slovo in“ | `for` je vyhrazené slovo |
| `if x větší 5:` | „název bez diakritiky, například vetsi“ | použij `>` |
| `elif:` bez podmínky | „Větev zarovnej“ | doplň podmínku |
| `5 = x`, `return` mimo funkci, `break` mimo smyčku, `x = 08` | v Chybách nic, po spuštění rada o odsazení a závorkách | rada podle příčiny |
| `len(5)`, `[1, 2] + 3`, `x = f` / `x + 1` | „Číslo v uvozovkách je text.“ | jmenovat skutečný druh hodnoty |
| `x = 5` / `x.append(3)`, `x = 7` / `x.upper()` | „Ověř, zda jsi součástku nepřepsal jinou hodnotou“ | append patří k seznamu, upper k textu |
| `"ahoj"[10]` | „Položka v seznamu chybí“ | text je kratší |

- **Kde:** `src/diagnostics.ts:28–51`, `src/trace.ts:103`, `:166`, `:168`.
- **Hotovo když:** každý vstup dá očekávanou radu.

### N16 · Falešné varování o vnější proměnné · P3

- **Vstup:** `pocet = 0` / `def f():` / `    for pocet in range(3):` / `        pocet = pocet + 1` / `        print(pocet)` / `f()`
- **Skutečnost:** „Řádek 4 · Pokud chceš měnit vnější proměnnou pocet, přidej na začátek funkce blok „globální pocet““. Program je správný.
- **Kde:** `src/diagnostics.ts:113–131`, proměnná z `for` se nepřidá mezi místní.
- **Hotovo když:** vstup nemá varování.

### N17 · Texty Výuky · P3

- Diagram programu u Jingle Bells píše „+1 dalších řádků“ a u Hrací kostky „+3 dalších řádků“ (`src/Logic.tsx:118`). Správně „+1 další řádek“, „+3 další řádky“.
- Odstavce „Proč to funguje“ nic nevysvětlují: „LED má svítit.“ (`src/lessonNotes.ts:413`), „Spustí se jednou.“ (`:341`), „Každý má 16 míst.“ (`src/lessonDevices.ts:192`), „Program pak skončí.“ (`:431`).
- 74HC595: „Na světlech uvidíš její dvojkový zápis“ (`src/lessonDevices.ts:45`). Zapojení LED neobsahuje, svítí jen virtuální políčka v simulaci. README to vysvětluje, lekce ne.
- **Hotovo když:** tvary čísla souhlasí, každé „Proč“ uvádí důvod a lekce 74HC595 řekne, že na stole je nutné přidat LED s rezistory.

### N18 · `Pin("GP0")` nerozsvítí LED v zapojení · P3

- **Vstup:** ukázka Blikající LED, `Pin(0, Pin.OUT)` změnit na `Pin("GP0", Pin.OUT)`.
- **Skutečnost (v prohlížeči):** simulace běží, LED nebliká a Chyby hlásí, že pin v programu nenašly. Podle dokumentace MicroPythonu je na Picu tento zápis platný, na desce jsem ho nezkoušel.
- **Kde:** konstruktor `Pin`, `src/sim.worker.js:131`, a hledání pinů v `analyze`.
- **Hotovo když:** oba zápisy blikají stejně, nebo program dostane radu použít samotné číslo.

## Stav úkolů z AUDIT-2.md

| Úkol | Stav | Ověření |
| --- | --- | --- |
| A1 `s[0] += 1` | Částečně | Všech pět vstupů i tři další beze změny. Obecná pojistka nekryje `elif`, viz N1. |
| A2 staré chyby bloků | Hotovo | V prohlížeči: chybějící `except` v blocích, nový Python se hned spustil. |
| A3 falešné chyby větví | Hotovo | Všech sedm programů, `issues` prázdné, text beze změny. |
| A4 zamykání bloků | Hotovo | Osm druhů úprav z úkolu bez zamčení. S odloženým blokem se stále může objevit dotaz, jak úkol připouští. |
| A5 zápis bez mezer | Hotovo | Všech sedm zápisů i šest dalších. |
| A6 závorky ADC, parametr `sleep` | Hotovo | |
| B1 ValueError v `print` | Hotovo | Oba příklady spuštěné v simulátoru. |
| B2 rady vedle | Hotovo, s výhradou | Všechny řádky tabulky radí správně. U `while true:` nesedí řádek, viz N2. |
| B3 desetinná čárka | Hotovo | `x = 1,5` i `sleep(0,5)`, u `range(0,2)` bez varování. |
| B4 syntaktické rady | Hotovo pro uvedené vstupy | Podobné vstupy dál selhávají, viz N6 a N15. |
| B5 zprávy čidel I²C | Hotovo | V prohlížeči u SHT31. |
| C1 `except ValueError:` | Hotovo | |
| C2 „vypiš“ | Hotovo | Skupina Výpis a text, na prvním místě. Jeden text lekce zůstal starý, viz N12. |
| C3 Proměnné a seznamy | Hotovo | |
| C4 `pass`, `print()`, `*=` | Hotovo | |
| D1 ukázky čidel | Hotovo | Všech 33 ukázek součástek bez `issues`, varování a šedých bloků. |
| D2 vzhled odkazů | Hotovo | Okraj 0 px, zkontrolováno i na snímku. |
| D3 skloňovaná slova | Částečně | Odkazy vznikají, některé míří na jiný význam, viz N13. |
| D4 drobnosti wiki | Hotovo | Principy mají odpověď, v kódu už není „Breadboard“, pasivní díl má „Více o dílu“. |
| E1 Opakuj 10× | Hotovo | |
| E2 Hrací kostka | Hotovo | Čtyři kroky zapojení. |
| E3 odpovědi | Hotovo | Každá otázka má odpověď. Ostatní „Vyzkoušej“ uvádějí očekávaný výsledek přímo. |
| E4 diagram programu | Hotovo, s drobností | Kostka asi 1 270 px místo 2 800 px, názvy se neopakují. Tvar čísla viz N17. |
| E5 velká schémata | Hotovo | LED sloupec i kostka se sbalenými větvemi na 100 %. |

## Zkontrolováno a v pořádku

- 77 správných krátkých programů a 500 náhodně sestavených. Převod se lišil jen u `elif` s `not` (25 z 500, viz N1).
- 1 728 náhodných úprav Pythonu nad uloženým rozložením. Žádný odložený blok se neztratil, špatně dopadly jen dvě úpravy s nesouhlasným odsazením (N19). V 567 případech, vždy s odloženým blokem, zůstala změna jako rozpracovaná.
- Přes 300 převážně chybných programů: nejprve kontrola bez spuštění, potom běh ve skutečném MicroPythonu (WASM). Zkontroloval jsem i jejich rady.
- Ukázky všech principů a 33 součástek ve wiki. Čidla bez zapojení hlásí srozumitelnou českou chybu.
- Texty všech 38 lekcí a jejich diagramy v okně 1024 × 720 bez vodorovného přetečení.
- Snímky 1024 × 720 s otevřeným terminálem: Bloky, Python, Vedle sebe s krokováním, Výuka, technické schéma a wiki.

## Neověřeno

- Fyzické Pico W a WH, sériový přenos a chování skutečných součástek. U N2 a N9 vychází tvrzení o desce z vlastností MicroPythonu.
- Chromebook, touchpad, macOS a práce se skutečnými studenty.
- Celé sady `npm test`, `smoke.mjs`, `journey.mjs` a `lessons.mjs` jsem podle zadání nespouštěl znovu.

**Domněnky:** Na Picu bude řádek chyby v podmínce `while` posunutý stejně jako v simulaci, protože číslo určuje překladač MicroPythonu.
