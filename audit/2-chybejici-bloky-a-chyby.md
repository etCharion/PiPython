# Audit: chybějící bloky (A) a hlášení chyb (B)

Projekt: b(M)acke the Pi (PiPython). Audit jen čte kód, repozitář jsem neměnil.

## Jak jsem to ověřoval

- **Převod Python → bloky → Python:** spustil jsem pomocný vitest ze scratchpadu přímo nad `src/flow.ts` a `src/values.ts` (`restore` a potom `compile`) na zhruba 85 ukázkách. Výstup je v `C:\Users\gunka\AppData\Local\Temp\claude\s\422356791618\scratchpad\conv\out.txt`, který obsahuje poslední běh.
  - Údaj „raw“ znamená, že řádek zůstane jako blok `Python @`.
  - Údaj „slot"…"“ znamená, že výraz zůstane jako text v bílém políčku a nevznikne z něj blok.
- **Skutečné chybové hlášky MicroPythonu:** použil jsem runtime `@micropython/micropython-webassembly-browser` z `node_modules` (Node 24, `--experimental-wasm-jspi`). Je to stejné jádro jako v simulaci, ale bez simulačních tříd ze `sim.worker.js`.
- **Místa syntaktických chyb:** zjistil jsem je přímo z parseru `@lezer/python`.
- **Zjištění koordinátora z prohlížeče:** zapracoval jsem je do bodů B1, B2, B4 a A0.
- **Fyzické Pico jsem netestoval.** Tvrzení o chování desky vycházejí z `src/device.ts` a z toho, jak funguje raw REPL.

Priority: **P1** = nutné pro začátečníka, **P2** = užitečné, **P3** = pokročilé.

---

## A. Chybějící a matoucí bloky

### A0 · Prázdný projekt: kategorie jsou prázdné a nic neradí · P1
- **Důkaz:**
  - V `values.ts` funkce `palette()` zahodí každý blok, jehož import v programu chybí (`push()`, podmínka `imports(available + sample).length`).
  - Pokud nezbude nic, zobrazí se jen `'Filtry skryly bloky nebo není shoda.'` (`values.ts:1237`).
  - Koordinátor to ověřil v prohlížeči: v novém projektu jsou kategorie „Připojení komponent“ i „Čas“ prázdné.
- **Dopad:** začátečník neví, že musí nejdřív přidat `from machine import Pin`. Vypadá to, že aplikace nemá žádné bloky.
- **Řešení:**
  1. Když automatický filtr (`filters.auto`, `Blocks.tsx:618`) skryje bloky kvůli chybějícímu importu, ukaž místo štítku vysvětlení a tlačítko. Text: „Bloky této skupiny potřebují knihovnu. Klikni na **+ Přidat import machine.Pin** (nebo time.sleep_ms) a bloky se objeví.“
  2. Tlačítko vloží `pi_import` pod main s modulem a členem, které odemknou nejvíc bloků dané kategorie. Pro Komponenty je to `machine/Pin`, pro Čas `time/sleep_ms`. K výběru stačí stávající `imports()`.
  3. Druhá možnost je štítek s odkazem „Proč nic nevidím?“, který otevře heslo wiki o importech.
  4. Rozlišuj dvě situace: nic neodpovídá hledání, nebo bloky skryl automatický filtr.
- **Hotovo když:** v novém projektu kategorie Připojení komponent ukáže radu a tlačítko a po kliknutí bloky výstup a vstup. Doplň test v `palette.test.ts` a krok v `journey.mjs`.

### A1 · Vestavěná LED Pico W `Pin("LED", Pin.OUT)` · P1
- **Důkaz:**
  - `gpioPins` obsahuje jen čísla (`sensors.ts:57`).
  - Blok `led` (`python.ts:162`) má výchozí `0` a v nabídce není „LED“.
  - Převod `led = Pin("LED", Pin.OUT)` vytvoří blok `led` s textovým políčkem `"LED"`. Projde, ale student hodnotu nemá kde vybrat.
  - Simulace pošle `bridge.output("LED", 'led', v)`. Na desce v `Board.tsx` takový vývod neexistuje, takže se nic nerozsvítí.
  - Kontrola `checks()` hledá jen `Pin\((\d+)`.
- **Dopad:** úplně první úloha „blikni LED“ bez nepájivého pole a součástek v programu není a v simulaci nefunguje.
- **Řešení:**
  - Nový blok `ledOnboard`, skupina Komponenty, titulek „@ = vestavěná LED na desce“, vzor `@ = Pin("LED", Pin.OUT)`, výchozí `['led']`.
  - Nápověda: „Pico W má malou zelenou LED přímo na desce. Nepotřebuješ žádné dráty ani rezistor. Zapneš ji blokem zapni.“
  - Cílový typ zůstává `led`, takže zapni/vypni/přepni fungují. V `named`, `labels` a `colors` ho mapuj jako `led`.
  - Simulace: v `Board.tsx` vykresli LED na obrázku Pico, která reaguje na pin `"LED"`.
  - Zařaď ho na první místo palety, protože nepotřebuje součástku.
  - Import zůstává `from machine import Pin`.
  - Podle AGENTS.md doplň blok, generování Pythonu, nápovědu, simulaci, importy a testy: převod tam i zpět a test, že simulace rozsvítí LED.
- **Hotovo když:** prázdný projekt, blok vestavěné LED, opakuj stále, přepni a čekej 500 ms rozbliká LED na obrázku desky.

### A2 · Řetězené porovnání mění význam programu (chyba převodu) · P1
- **Důkaz:**
  - `x = 3 < y < 5` se po převodu změní na `x = (3 < y) < 5`, stejně tak `a == b == c` na `(a == b) == c` (out.txt).
  - Příčina: `BinaryExpression` v `values.ts:801` bere jen levý a pravý potomek a `codeOf` přidává závorky (`values.ts:978`).
  - Pro y = 10 dává původní kód False, převedený True.
- **Dopad:** porušuje pravidlo z AGENTS.md „Neztrať ručně psaný kód při převodu“. Program se tiše chová jinak.
- **Řešení:** pokud `BinaryExpression` obsahuje víc než jeden porovnávací operátor, nebo je některý potomek porovnání pod porovnáním, vrať `null`, aby výraz zůstal textem.
- **Hotovo když:** v `flow.test.ts` je test převodu tam i zpět pro `3 < y < 5` a `a == b == c`.

### A3 · Blok „neplatí“ (`not`) se po obnovení rozpadne na text · P1
- **Důkaz:**
  - `codeOf` generuje `(not (x))` (`values.ts:969`).
  - `expression()` nezná `UnaryExpression` ani `ParenthesizedExpression`, takže po obnovení ze zdroje vznikne bílé políčko s textem `(not (a))`.
  - `if not a:` zůstane jako text `not a`.
- **Dopad:** student blok přetáhne, a po přepnutí do Pythonu a zpět nebo po importu souboru blok zmizí. Kód navíc vypadá zvláštně.
- **Řešení:**
  - Generuj `not x` a závorky přidávej jen tam, kde jsou nutné (rodič je binární operace).
  - V `expression()` převáděj `UnaryExpression` s `not` na builtin `not`.
  - `ParenthesizedExpression` rozbal, pokud vnitřek jde převést.
  - Přidej testy.
- **Hotovo když:** `if not hotovo:` se převede na blok pokud a v něm blok neplatí. Převod tam i zpět dá stejný text.

### A4 · Zbytečné závorky v ručně psaných výpočtech · P2
- **Důkaz:** `x = adc.read_u16() * 3.3 / 65535` se změní na `(adc.read_u16() * 3.3) / 65535` a `a - b - c` na `(a - b) - c` (out.txt).
- **Dopad:** výsledek je stejný, ale student vidí, že mu aplikace přepsala kód. Učitel ho pak hůř porovná s předlohou.
- **Řešení:** v `codeOf` přidávej závorky podle priority a asociativity operátorů. Levý potomek se stejnou prioritou závorky nepotřebuje.
- **Hotovo když:** převod tam i zpět je beze změny u řetězů `+ - * /`, které jsou v ukázkách.

### A5 · Úprava položky seznamu nebo slovníku `seznam[i] = x`, `d[k] = v` · P1
- **Důkaz:** obojí skončí jako raw. Regex bloku `set` (`python.ts`, `defs.set.regex = /^([A-Za-z_]\w*) = (.+)$/`) nepovolí cíl s indexem.
- **Dopad:** seznam se dá jen číst (`seznam[i]`) a rozšiřovat (`append`), ne měnit. Úlohy typu skóre hráčů nebo stav LED v poli nejdou složit z bloků.
- **Řešení:**
  - Nový blok `setItem`, skupina Seznamy, titulek „v @ nastav položku [ @ ] na @“, vzor `@[@] = @`.
  - Cíl je výběr z typu `list` nebo `dict`, takže ho přidej do `targets`.
  - Nápověda: „Přepíše hodnotu na daném místě. U seznamu je první místo 0. U slovníku napiš klíč, třeba "r". Chybějící klíč se vytvoří.“
  - Simulace funguje, je to čistý Python. Import není potřeba.
  - Test převodu tam i zpět. `matchLine` musí ověřit, že index je platný výraz (stejně jako u `drawText`).
- **Hotovo když:** `body[0] = body[0] + 1` je blok, ne raw.

### A6 · Zmenšení proměnné a další složená přiřazení `-=`, `*=` · P1 (`-=`) / P3 (ostatní)
- **Důkaz:** `x -= 1` i `x *= 2` jsou raw. Blok `zvyš @ o @` existuje (`python.ts:343`). `x += -1` funguje, ale pro začátečníka to není intuitivní.
- **Řešení:**
  - Blok `decrease`, titulek „sniž @ o @“, vzor `@ -= @`, nápověda „Odečte číslo od proměnné. Hodí se pro odpočet.“, výchozí `['x', '1']`.
  - `slot()` nastav stejně jako u `increase`.
  - Druhá varianta: rozšiř `increase` o rozbalovací seznam `+= / -= / *=` s českými popisky „zvyš“, „sniž“, „vynásob“.
- **Hotovo když:** odpočet `zbyva -= 1` je blok. Přidej test.

### A7 · Metody seznamu: pop, remove, insert, index, sort, sorted, reverse, count, del · P2
- **Důkaz:**
  - Jako příkazy (`seznam.pop()`, `remove`, `insert`, `sort`, `reverse`, `del seznam[0]`) skončí raw.
  - Jako výrazy (`x = seznam.pop()`, `seznam.index(3)`, `seznam.count(1)`) zůstanou textem.
  - `sorted(seznam)` je jen obecné volání `sorted( … )` bez nápovědy.
  - Runtime je umí, ověřeno: `sort`, `sorted(reverse=True)`, `pop`, řezy.
- **Řešení:**
  - Příkazové bloky po vzoru `appendItem`:
    - `removeItem` „ze seznamu @ odeber hodnotu @“ (`@.remove(@)`)
    - `insertItem` „do seznamu @ vlož na místo @ hodnotu @“ (`@.insert(@, @)`)
    - `sortList` „seřaď seznam @“ (`@.sort()`)
    - `popItem` „@ = vyjmi poslední položku z @“ (`@ = @.pop()`)
  - Výrazové bloky v `palette()`: „pozice hodnoty @ v @“ (`index`), „seřazená kopie @“ (`sorted`).
  - Všechny s cílem typu `list` v `targets` a s nápovědou typu: „remove odebere první výskyt hodnoty. Když hodnota chybí, nastane ValueError.“
- **Hotovo když:** úloha „seřaď naměřené hodnoty a vypiš medián“ jde složit z bloků. Přidej testy převodu.

### A8 · Práce s textem: f-string, upper/lower, split, join, replace, délka textu · P2
- **Důkaz:**
  - `text.upper()`, `split`, `join`, `replace`, `.format`, f-stringy zůstávají textem v políčku.
  - Spojování přes `str(x) + " cm"` funguje (binary `+` a `str`).
  - `len` existuje a nápověda zmiňuje i text (`values.ts`, `singleArg.len`).
  - Runtime f-stringy umí, ověřeno.
- **Dopad:** výpis „Teplota: 23 °C“ jde jen přes `print` s více hodnotami, což stačí. Pro displeje (LCD, OLED, TM1637) ale student potřebuje text složit do jedné hodnoty.
- **Řešení:**
  - P2: výrazový blok „text se vloženými hodnotami“, který generuje f-string. Pole na text a `+` přidá `{hodnota}`. Druhá možnost je „spoj text @ a @“ nad `str(a) + str(b)`.
  - P3: bloky „velkými písmeny @“ (`upper`) a „rozděl @ podle @“ (`split`).
  - Nápověda: „Hodnoty ve složených závorkách se při běhu nahradí číslem. Na LCD vypiš text bez diakritiky.“
- **Hotovo když:** `lcd.line(1, f"T {t} C")` se převede na blok bez textového políčka pro f-string.

### A9 · min/max ze dvou hodnot, round na desetiny, matematika (sqrt, pi) · P2
- **Důkaz:**
  - `singleArg.min/max` přijímá jeden argument (seznam) (`values.ts:469`).
  - `max(a, b)` se převede na obecné volání `max( a , b )` bez české nápovědy. V paletě takový blok není.
  - `round(x, 2)` je obecné volání. `sqrt(9)` je obecné volání.
  - `math.sqrt(9)` zůstává textem. Modul `math` v `imports()` (`python.ts:432`) chybí, takže se import nedoplní.
  - Simulace math umí (`sqrt` a `pi` ověřeny).
- **Dopad:** úloha „omez hodnotu na 0–100“, tedy `min(max(x, 0), 100)`, typická pro střídu a servo, nejde složit z bloků. Kdo použije `sqrt`, dostane v běhu NameError.
- **Řešení:**
  - V paletě nabídni `min`/`max` se dvěma vstupy: „menší z @ a @“, „větší z @ a @“.
  - Přidej blok „omez @ mezi @ a @“, který generuje `min(max(@, @), @)`.
  - `round` dostane volitelný druhý vstup „na @ desetinných míst“.
  - Do `imports().needs` přidej `math: ['sqrt', 'sin', 'cos']` a pro `pi` pravidlo, které hledá samotné slovo.
  - Do Matematiky blok „odmocnina @“.
- **Hotovo když:** po vložení bloku odmocnina se automaticky doplní `from math import sqrt`. Přidej test do `core.test.ts`.

### A10 · Operátory `in`, `not in`, `is`, unární minus · P2
- **Důkaz:**
  - `x in seznam`, `x not in seznam`, `x is None` zůstávají textem. Nabídka porovnání (`values.ts`, `defineValue` binary) obsahuje jen `== != < > <= >= and or`.
  - `-y` je text. `-5` je text, ale jako číslo to nevadí.
- **Řešení:**
  - Do rozbalovací nabídky Boolean přidej `in` s popiskem „je v“ a `not in` s popiskem „není v“. V `expression()` převáděj `BinaryExpression` s operátory `in` a `not in` (Lezer je vrací jako `in`, `not in`).
  - `is` nechej jen pro `is None` (P3).
  - Unární minus převáděj na blok „− @“, pokud operand není číslo.
- **Hotovo když:** `if klavesa in "ABCD":` je blok pokud s porovnáním „je v“.

### A11 · `None` a `pass` · P3
- **Důkaz:** `x = None` je text. `pass` je jen výchozí hodnota bloku `raw` (`python.ts:385`). Prázdné tělo bloku dostane `pass` automaticky (`flow.ts:226`).
- **Řešení:** přidej `None` do bloků pravda/nepravda s popiskem „None · nic“ a nápovědou „Proměnná zatím nemá hodnotu.“. Pro `pass` stačí automatika, samostatný blok netřeba.

### A12 · Vstup z klávesnice `input()` · P3 (pro Pico spíš nevhodné)
- **Důkaz:**
  - `input()` se převede na obecné volání.
  - Ve WASM běhu pod Node `input()` zablokoval běh: nic nevypsal a skončil až na časový limit 20 s.
  - Terminál v aplikaci nemá vstupní pole. Na Picu přes raw REPL by vstup šel jen psaním do terminálu, a to aplikace neumí.
- **Řešení:** zatím nenabízet. Do `checks()` přidej upozornění: „input() v simulaci ani v terminálu aplikace nefunguje. Pro vstup použij tlačítko nebo potenciometr.“

### A13 · Vestavěné teplotní čidlo `ADC(4)` · P2
- **Důkaz:**
  - `cidlo = ADC(4)` se převede na `set` a obecné volání `ADC`.
  - Simulace vyhodí `ValueError('ADC: GP26–GP28')` (`sim.worker.js:150`).
  - `checks()` sice hlídá jen `ADC(Pin(n))`, ale blok `adc` vždy generuje `ADC(Pin(@))`.
- **Dopad:** oblíbená první úloha „změř teplotu čipu bez součástek“ nejde ani v simulaci.
- **Řešení:**
  - Blok `chipTemp` „@ = teplota čipu °C“, vzor `@ = 27 - (ADC(4).read_u16() * 3.3 / 65535 - 0.706) / 0.001721`. Druhá možnost jsou dva bloky: „@ = vnitřní teploměr“ (`ADC(4)`) a čtení.
  - Simulace: v `ADC` povol id 4 s hodnotou odpovídající zhruba 22 °C, případně posuvník v panelu.
  - Nápověda: „Čidlo je uvnitř čipu RP2040, měří spíš teplotu desky než místnosti.“
  - Import `ADC`.
- **Hotovo když:** blok vrací v simulaci rozumnou teplotu. Přidej test.

### A14 · Čas: `sleep_us`, `ticks_us`; přerušení a Timer · P3
- **Důkaz:**
  - `sleep_us(10)` je raw. V `_Clock` simulace (`sim.worker.js:217`) chybí `sleep_us` i `ticks_us`.
  - `Timer(...)` se převede na obecné volání, `tlacitko.irq(...)` je raw.
  - Nabídka importu `machine` nabízí `SPI`, `UART`, `Timer` (`values.ts:119`), ale `_Machine` v simulaci (`sim.worker.js:286`) je nemá. Výsledek je ImportError až za běhu.
  - Události `on_press` a `every` (`pie_events.py`) potřebu Timer/irq pro začátečníky pokrývají.
- **Řešení:**
  - Z nabídky importu `machine` odeber `SPI`, `UART`, `Timer`, nebo je označ „jen na desce“.
  - `checks()` ať upozorní: „Timer v simulaci není. Použij blok po @ ms opakuj @.“
  - Do `_Clock` doplň `sleep_us` a `ticks_us`.
- **Hotovo když:** import, který simulace nemá, vyvolá české upozornění ještě před spuštěním.

### A15 · `print(..., end="")` · P3
- **Důkaz:** `print("a", end="")` je raw. Blok print umí jen `sep` (`values.ts`, `parsePrint`).
- **Řešení:** do `printBlock` přidej volitelné „konec řádku“ stejně jako oddělovač.

### A16 · PWM `deinit()` · P3
- **Důkaz:** `zvuk.deinit()` je raw. Simulace `deinit` umí (`sim.worker.js`, `PWM.deinit`). Bzučák po skončení programu na Picu dál píská, pokud ho program nevypne.
- **Řešení:**
  - Blok „vypni PWM @“, vzor `@.deinit()`, cíl `pwm`.
  - Nápověda: „Zastaví pulzy. Bez toho může bzučák pískat i po konci programu.“
  - Do ukázek s bzučákem přidej `try/finally` s `deinit`.

### Co už funguje (ověřeno, není potřeba nový blok)
- `while … else` se převede na blok `else`.
- Výchozí parametry funkce `def f(a, b=2)` fungují. Volání s pojmenovanými argumenty vytvoří obecný blok volání.
- `global` a `range` se 1–3 argumenty fungují.
- Výraz `len(text)` funguje.
- Volání `abs`, `int`, `str`, `choice`, `randint`, `random()`, `chr`, `ord`, `hex` fungují.

### A17 · Přeplněnost a matoucí bloky · P2
1. **Anglické názvy metod TM1637.**
   - Smyčka v `python.ts` (řádky 241–251) dává titulky `'@ ' + id + ' ( @ )'`. V paletě jsou tedy vidět „displej number ( 42 )“, „displej temperature ( 25 )“, „displej show ( "AHOJ" )“, „displej brightness ( 5 )“.
   - Řešení: české titulky „@ ukaž číslo @“, „@ ukaž teplotu @ °C“, „@ ukaž text @“, „@ jas @ (0–7)“. Vzor Pythonu zůstane stejný.
2. **Dva bloky střídy.**
   - `percent` „střída @ %“ a `duty` „střída @“ (0–65535) jsou v paletě vedle sebe.
   - Řešení: v paletě nech jen procenta. `duty` nabídni až při hledání nebo v pokročilém režimu. Nápovědu procent doplň: „50 % = poloviční jas.“
3. **Blok „převeď @ z 0–65535 na 0– @“** (`python.ts:326`).
   - Funguje jen pro ADC a vrací `int(x * max / 65535)`.
   - Řešení: přejmenuj na „přepočítej měření ADC @ na rozsah 0 až @“. Volitelně přidej obecný blok „přepočítej @ z @–@ na @–@“.
4. **ms/s jsou vyřešené.** Blok `ms` má přepínač jednotky a `sec` se ukáže jen bez importu `sleep_ms`. Matoucí není.
5. **Anglická slova bez vysvětlení.**
   - `break`, `continue`, `try`, `except`, `finally` mají titulek jen anglicky (`python.ts`, smyčky `break/continue` a `try`).
   - Řešení: „ukonči smyčku (break)“, „přeskoč na další kolo (continue)“, „zkus (try)“, „při chybě (except)“, „nakonec vždy (finally)“.
6. **Ve skupině Události a úlohy je 7+ bloků s async/await.** Pro začátečníka je to pokročilé. Doporučuju kategorii zařadit až za Smyčky a Podmínky a označit ji „pokročilé“.
7. **Nabídka importu obsahuje `sys`, `os`, `json` bez vysvětlení.** Doplň krátkou nápovědu ke každému modulu, nebo je přesuň pod „Další…“.

---

## B. Hlášení chyb

### Shrnutí současného stavu
- **Simulace** (`main.tsx` řádky 211–228):
  - Do terminálu jde celý anglický traceback s prefixem `PythonError:` a s řádkem `File "<stdin>", line 1, in <module>`, který pochází z obalu `exec(compile(...))`.
  - Čísla řádků v `main.py` se přemapují na „řádek N“. V jednom tracebacku tak vznikne mix češtiny a angličtiny.
  - `errorHelp` (`trace.ts`) pokrývá 6 typů. Pro ostatní se ukáže jen „Zkontroluj hlášení v terminálu.“
  - Blok s chybou dostane oranžový rámeček „executing“, stejný jako při běhu (`workspace.css:306`). Červené označení chyby chybí.
- **Fyzické Pico** (`device.ts` `raw(code, true)` a `main.tsx:453–460`):
  - Výstup a traceback jdou do terminálu bez úprav. Chybí překlad, mapování řádku, zvýraznění bloku i lišta „Chyba“.
  - Chyba kompilace (`pico.compile`) přijde jako `⚠ Traceback… SyntaxError: invalid syntax` (`attempt()`, `main.tsx:155`).
- **Editor Pythonu:** jediné hlášení lintu je „Zkontroluj syntaxi a odsazení.“ (`Editor.tsx`, `linter`). Záložka Chyby píše jen „Chyba syntaxe na řádku N“ (`python.ts:463`, `checks()`).
- **MicroPython neříká podrobnosti syntaktických chyb.** Ověřeno: `if x = 5:`, chybějící dvojtečka, neuzavřená uvozovka i závorka a chybějící odsazení dávají všechny jen `SyntaxError: invalid syntax`. Konkrétní radu musí aplikace odvodit sama ze stromu Lezer.

### B1 · Chybí výklad AttributeError, ValueError, OSError, ImportError, MemoryError · P1
- **Důkaz:** ověřeno v runtime MicroPythonu, `errorHelp` žádnou z nich nezná. Koordinátor v prohlížeči viděl u `led.toggel()` jen „Zkontroluj hlášení v terminálu.“

Skutečné hlášky a navržené české texty:

| Výjimka (skutečný text MicroPythonu) | Navržený text (co se stalo + co zkusit) |
| --- | --- |
| `AttributeError: 'Pin' object has no attribute 'toggel'` | „Objekt **led** neumí **toggel**. Zkontroluj překlep v názvu příkazu, nebo vyber příkaz z nabídky bloků.“ Z hlášky vytáhni typ a název. Nabídni nejbližší název (Levenshtein nad `on, off, toggle, value…`): „Mysleli jste **toggle**?“ |
| `AttributeError: 'NoneType' object has no attribute 'value'` | „Proměnná zatím nic neobsahuje (None). Nejdřív jí přiřaď součástku nebo hodnotu, třeba blokem výstup GP.“ |
| `AttributeError: 'int' object has no attribute …` | „**x** je číslo, ne součástka. Možná jsi stejné jméno použil pro proměnnou i pro součástku. Zvol odlišná jména.“ |
| `ValueError: invalid syntax for integer with base 10: 'abc'` | „Text 'abc' nejde převést na celé číslo. Ověř, že obsahuje jen číslice.“ |
| `ValueError: ADC: GP26–GP28` / `PWM: 0–65535` (simulace) | Vlastní text simulace už je česky. Doplň radu: „Analogový vstup použij jen na GP26, GP27 nebo GP28.“, „Střída musí být 0 až 65535. Zkus blok střída v %.“ |
| `ValueError` z `list.remove` | „Tuto hodnotu seznam neobsahuje. Před odebráním ji ověř podmínkou ‚je v‘.“ |
| `OSError: [Errno 19] ENODEV` / `[Errno 5] EIO` (I²C na desce) | „Čidlo na sběrnici I²C neodpovídá. Zkontroluj napájení 3V3 a GND, prohozené SDA a SCL a adresu čidla. Pomůže blok najdi adresy (scan).“ |
| `OSError: [Errno 110] ETIMEDOUT` | „Zařízení neodpovědělo včas. Zkontroluj zapojení a napájení.“ |
| `ImportError: no module named 'tm1637'` / `pie_kit` (deska) | „Na Picu chybí knihovna **tm1637.py**. Použij tlačítko Spustit na Pico: aplikace ji nabídne k instalaci. Nebo ji nahraj ve správci souborů.“ |
| `ImportError: can't import name Timer` (simulace) | „Simulace tuto část knihovny nemá. Pro opakování použij blok po @ ms opakuj @. Na skutečné desce Timer funguje.“ |
| `MemoryError: memory allocation failed` | „Pico došla paměť. Zmenši seznamy nebo texty a nevytvářej je znovu v každém kole smyčky.“ |
| `KeyboardInterrupt` (deska po Stop) | „Program jsi zastavil tlačítkem Stop. Nejde o chybu.“ V terminálu zobraz místo tracebacku jen „■ Program zastaven“. |
| `RuntimeError: maximum recursion depth exceeded` | „Funkce volá sama sebe bez konce. Zkontroluj podmínku ukončení.“ |
| `OverflowError` | „Číslo je příliš velké. Zkontroluj výpočet.“ |

- **Řešení:**
  1. `errorHelp` v `trace.ts` přepiš na tabulku pravidel `{type, test: RegExp, help: (match, source) => string, wiki?: string}`, kde `wiki` je slug hesla.
  2. Pravidla musí mít pořadí: konkrétní před obecnými. Například local variable (B2) musí přijít před NameError, jinak se projeví právě chyba popsaná v B2.
  3. Celou chybovou nápovědu sjednoť do jedné funkce, kterou volá simulace i Pico.
- **Hotovo když:** `trace.test.ts` pokrývá každý řádek tabulky skutečným textem MicroPythonu.

### B2 · Změna globální proměnné ve funkci: nápověda radí opak · P1
- **Důkaz:**
  - MicroPython vrátí `NameError: local variable referenced before assignment` (ověřeno).
  - `errorHelp` to chytí jako obecný NameError a radí „vytvoř proměnnou… před prvním použitím“. Proměnná přitom existuje.
  - Koordinátor ověřil totéž v prohlížeči.
- **Dopad:** začátečník proměnnou vytvoří podruhé, a chyba trvá. Je to nejčastější chyba s počítadlem stisků.
- **Řešení:**
  - Nové pravidlo před NameError: `/local variable referenced before assignment/`.
  - Text: „Funkce mění proměnnou, která vznikla mimo ni. Na začátek funkce přidej blok **globální** se jménem té proměnné.“ Vyplň jméno, pokud ho jde zjistit z řádku `x = x + 1` nebo `x += 1`.
  - Pravidlo v `flow.ts` (issues) už před spuštěním: blok `increase` nebo `set` uvnitř `def`/`task`, který čte vlastní cíl a nemá `global`. Upozornění: „Ve funkci {f} měníš {x}. Přidej blok globální {x}.“ Ideálně s tlačítkem „Přidat“.
- **Hotovo když:** test s počítadlem ve funkci dá upozornění už v blocích a správnou nápovědu za běhu.

### B3 · Chyby z fyzického Pico nemají překlad, řádek ani blok · P1
- **Důkaz:**
  - `device.ts` `raw(..., true)` pouze nastaví `running` a vše pošle přes `this.log` do terminálu (`main.tsx:71–73`).
  - Na `errorHelp`, `fail()` ani `select()` nic nenavazuje.
  - Traceback z raw REPL má `File "<stdin>", line N`. Kód se posílá beze změn, takže N přímo odpovídá řádku programu.
- **Dopad:** nejdůležitější chyby z hardwaru (I²C ENODEV, chybějící knihovna) vidí student jen anglicky bez nápovědy.
- **Řešení:**
  1. V `Pico.output` během `running` sbírej text mezi prvním a druhým `\x04`. To je stderr raw REPL.
  2. Při neprázdném stderr zavolej nový callback `onError(text)`.
  3. V `main.tsx` použij stejnou cestu jako v simulaci. Vytáhni z textu `File "<stdin>", line (\d+)`, zavolej `errorHelp`, `fail(help)`, `select({line})` a lištu „Chyba · na Picu“.
  4. `KeyboardInterrupt` po stisku Stop přeskoč (viz B1).
  5. Totéž pro `pico.compile`: z `err` vytáhni řádek, přidej českou radu a zvýrazni blok.
- **Hotovo když:** test s falešným portem (jako v `core.test.ts`) ověří, že stderr `\x04Traceback…OSError: [Errno 19] ENODEV\x04` vyvolá českou radu a řádek. Fyzický test na desce zapiš do TODO.md podle AGENTS.md bod 5.

### B4 · Syntaktické chyby: jediná obecná věta · P1
- **Důkaz:**
  - Lint v editoru píše „Zkontroluj syntaxi a odsazení.“
  - Záložka Chyby píše „Chyba syntaxe na řádku 2“ (koordinátor: `if délka = 5` bez dvojtečky).
  - MicroPython sám nic konkrétního neřekne (viz Shrnutí).
  - Lezer označí místo chyby (ověřeno):
    - `if x = 5:` dává chybu uvnitř IfStatement na pozici `=`.
    - `if x == 5` dává chybu na konci řádku.
    - `for … range(5)` bez dvojtečky dává chybu na konci řádku, uzel Body.
    - Neuzavřená uvozovka hlásí chybu až na **dalším** řádku (rodič String).
    - Neuzavřená závorka hlásí také další řádek (rodič ArgList).
    - U `while True:\npass` je chyba v Body (chybí odsazení).
    - Neočekávané odsazení `x = 1\n  y = 2` Lezer **nepozná vůbec**, MicroPython hlásí chybu.
- **Řešení:** nová funkce `syntaxHints(code)` v `python.ts`, která vrací `{line, from, to, message}`. Pravidla podle uzlu a textu řádku:

| Situace (detekce) | Text |
| --- | --- |
| Řádek začíná `if/elif/while` a obsahuje `=` mimo `==, !=, <=, >=` | „Porovnání píšeš dvěma rovnítky ==. Jedno = hodnotu ukládá.“ |
| Řádek `if/elif/else/while/for/def/try/except` nekončí `:` | „Na konec řádku s {if} patří dvojtečka :.“ |
| Chyba v uzlu String nebo v počtu `"` či `'` na řádku | „Text není uzavřený. Přidej druhou uvozovku na konec textu (řádek N).“ Ukaž řádek, kde text začíná, ne následující. |
| Neuzavřená `( [ {` (počítadlo závorek po řádcích) | „Chybí zavírací závorka ) na řádku N.“ |
| Za řádkem s `:` následuje řádek se stejným nebo menším odsazením | „Za dvojtečkou musí následovat odsazený řádek (4 mezery). Pokud tam zatím nic nechceš, napiš pass.“ |
| Odsazení se zvětší bez předchozí `:` (vlastní kontrola, Lezer to propustí) | „Tento řádek je odsazený navíc. Zarovnej ho s předchozím řádkem.“ |
| Odsazení není násobek 4 nebo jsou míchané tabulátory a mezery | „Odsazuj vždy 4 mezerami.“ |
| `else`/`elif` bez předchozího `if` | „jinak musí následovat hned po bloku pokud.“ |
| Ostatní | „Python tomuto řádku nerozumí. Zkontroluj překlepy, závorky a dvojtečku.“ |

- `Editor.tsx` (`linter`) a `checks()` použijí stejné zprávy. Záložka Chyby ukáže „Řádek 2: Porovnání píšeš dvěma rovnítky ==…“ a kliknutím přeskočí na řádek.
- Podle AGENTS.md doplň test do `core.test.ts` pro každý řádek tabulky.
- **Hotovo když:** `if délka = 5` dá v editoru i v záložce Chyby radu o `==` a o dvojtečce.

### B5 · Chyba v blocích není vidět jako chyba · P2
- **Důkaz:**
  - Při `failure` se blok označí třídou `executing`, tedy oranžovou jako běh (`Blocks.tsx:564–568`, `workspace.css:306`).
  - Issues z `compile()` (`flow.ts:142–364`) jsou jen řetězce bez ID bloku. Tlačítko „⚠ Zkontroluj bloky“ přeskakuje jen na bloky s prázdným políčkem (`issueBlocks = result.missing`) a ukazuje vždy `issues[0]` (`Blocks.tsx:359–366`).
- **Dopad:** u chyby „Úloha X má více definic“ nebo „Nejdřív vytvoř vstup…“ student neví, který blok to způsobil.
- **Řešení:**
  1. Změň `issues: string[]` na `{text, block?: string}[]`. Každé `issues.push` v `flow.ts` dostane `b.id`.
  2. Tlačítko Zkontroluj bloky prochází dvojice (blok, text) a text ukáže u bloku přes `setWarningText` nebo bublinu.
  3. Chyba za běhu dostane třídu `.failedBlock` (červený rámeček) a bublinu s textem `errorHelp` přímo u bloku.
  4. Kvůli kompatibilitě ukládej `layout.issues` dál jako texty.
- **Hotovo když:** test v `flow.test.ts` ověří, že issue má ID bloku. `journey.mjs` klikne na Zkontroluj bloky a ověří označený blok.

### B6 · Traceback v terminálu je pro začátečníka nečitelný · P2
- **Důkaz:** text obsahuje `PythonError: Traceback (most recent call last):` a `File "<stdin>", line 1, in <module>` z obalu. Mapuje se jen `line`, slova zůstávají anglicky (`main.tsx:212–215`).
- **Řešení:**
  - V terminálu ukaž nejdřív český blok: „✖ Chyba na řádku 5 (ve funkci blikni): {česká rada}“.
  - Pod něj sbalitelný detail „Původní hlášení Pythonu“, kde odstraníš prefix `PythonError: `, řádky s `<stdin>` a rámce knihoven `pie_*.py`. Ponech poslední řádek s typem výjimky, aby se student učil číst skutečné hlášky.
  - Z `pathAt` doplň cestu: „Funkce blikni › Smyčka“.
- **Hotovo když:** `trace.test.ts` převede vzorový traceback na očekávaný český text.

### B7 · Upozornění v zapojení a v blocích: ne vždy říkají, CO udělat · P2
- **Dobré příklady:** „Přidej sériový rezistor.“, „Použij GP26, GP27 nebo GP28.“, „Zkontroluj SDA a SCL. Zkus GP4 a GP5 pro I²C 0.“
- **Vágní texty, které potřebují konkrétní krok** (`model.ts`, funkce `analyze`, `err(...)`):

| Současný text | Návrh |
| --- | --- |
| „Zkontroluj polaritu a napájení.“ (LED, bzučák) | „Delší nožička LED (anoda) patří přes rezistor na GPIO, kratší (katoda) na GND.“ |
| „Zkontroluj můstek a napájení.“ | „Připoj VM na +5 V zdroje, GND společně s Pico a IN1/IN2 na dvě různá GPIO.“ |
| „Zkontroluj samostatný zdroj a zapojení země podle návodu.“ | Uveď, který vývod chybí (+5 V / GND), a přidej odkaz do wiki na zdroj. |
| „Vývody jsou ve stejné vodivé řadě.“ | „Obě nožičky jsou ve stejné řadě pole, takže jsou zkratované. Posuň jednu do vedlejšího sloupce.“ |
| „GP{n} v programu nenalezen.“ | „Součástka je na GP{n}, ale program ji nepoužívá. Přidej blok výstup GP{n}, nebo součástku přepoj.“ |
| `flow.ts` „Opakovaný odkaz. Zkontroluj šipky.“ | „Dvě šipky vedou na stejný blok. Jednu odpoj tlačítkem × Odpojit.“ |
| `flow.ts` „Doplň bílá políčka v aktivních blocích (3).“ | Ponech a přidej „Klikni na ⚠ Zkontroluj bloky, ukážu ti je postupně.“ |
| `checks()` „GP{n} má více přiřazení.“ | „GP{n} používáš pro dvě součástky. Každá potřebuje vlastní pin.“ |

- Každé upozornění by mělo mít odkaz do wiki (komponenta nebo pojem), protože wiki podporuje prokliky.

### B8 · Nativní `confirm()`, `alert()` a `prompt()` · P3
- **Důkaz:**
  - `main.tsx`: 9× `confirm`, například řádky 311, 326, 441, 457, 466, 784, 862, 891.
  - `device.ts`: `confirm` pro instalaci knihoven.
  - `values.ts`: `prompt` ve volbě „Vlastní…“.
  - U spuštění na Pico (`main.tsx:457`) se všechna varování spojí do jednoho `confirm` s textem „…Pokračovat na fyzickém Pico?“.
- **Dopad:** na Chromebooku nativní dialog přeruší práci, nedá se v něm odkázat na blok ani na wiki a dlouhý seznam varování je nečitelný.
- **Řešení:** vlastní `<dialog>` se seznamem varování (každé s tlačítkem „Ukaž“) a tlačítky „Opravit“ a „Přesto spustit“. Začni u varování před nahráním na Pico.

### B9 · Diakritika v názvech proměnných · P2
- **Ověření:**
  - MicroPython (WASM 1.30) **přijme** `počet = 5` a vypíše 5. Ne-ASCII identifikátory tedy nejsou chyba běhu.
  - Pole názvu v blocích diakritiku tiše odstraní (`identifier()` `values.ts:135`, validátor u `named`), takže „počet“ se změní na „pocet“.
  - V Pythonu napsané `počet = 5` se převede na raw blok (out.txt), protože `isName` a `defs.set.regex` povolují jen ASCII. Jméno se pak neobjeví v Moje názvy.
  - Pole proměnné cyklu `for`/`range` validátor nemají, takže `pro č v rozsahu` projde jako text.
- **Dopad:** nekonzistence. Totéž jméno funguje v Pythonu, ale v blocích se buď přejmenuje, nebo z něj vznikne raw blok, a student neví proč.
- **Řešení:**
  - Rozhodni jedno pravidlo. Doporučuju „názvy bez diakritiky“ kvůli LCD, souborům a kompatibilitě.
  - Validátor v blocích ať místo tichého odstranění ukáže nápovědu: „Názvy piš bez háčků a čárek: pocet.“
  - Lint v editoru přidá varování (ne chybu) s rychlou opravou „Přejmenovat na pocet“.
  - Stejný validátor dej i polím cyklů a bloku `increase`.
- **Hotovo když:** `počet = 5` v Pythonu dá varování s opravou. Test převodu.

### B10 · Další chyby začátečníků bez kontroly před spuštěním · P2
- **Nekonečná smyčka bez čekání:**
  - V simulaci nezamrzne (`_step` předává řízení). Výpis se omezí na 100 zpráv za 500 ms (`sim.worker.js`) bez vysvětlení.
  - Na desce `while True:` s `print` bez čekání zahltí terminál.
  - Pravidlo v `flow.ts`: blok `forever`, v jehož těle (rekurzivně) není `ms`, `sec`, `awaitMs` ani volání funkce. Upozornění: „V nekonečné smyčce chybí čekání. Přidej čekej 100 ms, jinak Pico běží naplno a terminál se zahltí.“
  - Při oříznutí výpisu napiš do terminálu „… výpis zkrácen, program vypisuje příliš rychle. Přidej čekání.“
- **Porovnání `x == 5` jako samostatný příkaz** (Lezer ho bere jako platný kód): varování „Tento řádek jen porovnává a nic neukládá. Chtěl jsi = (uložit)?“
- **Špatný počet argumentů vlastní funkce:**
  - MicroPython: `TypeError: f() takes 1 positional arguments but 2 were given` (ověřeno).
  - Pravidlo v B1: „Funkce **f** čeká 1 hodnotu, ale dostala 2. Uprav volání nebo parametry v bloku definuj.“
  - Před spuštěním porovnej počet vstupů bloku volání s parametry `def`, protože `symbols()` je zná.
- **TypeError `'str', 'int'`:** současný text „Číslo v uvozovkách je text“ je dobrý. Doplň: „Při spojování textu s číslem použij str(číslo).“ Rozliš podle `unsupported types for __add__: 'str', 'int'`.
- **Neznámé jméno (NameError):** přidej návrh nejbližšího existujícího jména („Mysleli jste **tlacitko**?“) z `symbols()`. Zvlášť zachyť `print`/`Print` a `true`/`True`.

---

## Doporučené pořadí práce pro Codex
1. **P1 opravy převodu:** A2 (řetězené porovnání) a A3 (`not`). Jde o ztrátu nebo změnu kódu.
2. **P1 chyby:**
   - B2 (global)
   - B1 (tabulka výjimek v `trace.ts`)
   - B4 (`syntaxHints` pro editor a záložku Chyby)
   - B3 (chyby z Pico)
3. **P1 bloky:**
   - A0 (rada a tlačítko pro import v prázdné kategorii)
   - A1 (vestavěná LED)
   - A5 (úprava položky)
   - A6 (sniž o)
4. **P2:** B5 (chyba na bloku), B6, B7, B9, B10, potom A7–A10, A13 a A17.
5. **P3:** zbytek.

U každého nového bloku platí AGENTS.md: blok, generování Pythonu, česká nápověda, simulace, požadavky na importy a test převodu tam i zpět. Pak postupně spusť `npm test`, `npm run build`, `node smoke.mjs` a `node journey.mjs`.
