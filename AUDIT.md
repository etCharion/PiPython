# Audit b(M)acke the Pi · 21. 12. 2026

Audit hodnotí aplikaci z pohledu studenta, který začíná bez znalostí programování a elektroniky. Pokrývá bloky a jejich zapojování, chybějící bloky Pythonu, hlášení chyb, wiki a návody k projektům.

Podrobné podklady jsou ve složce [audit/](audit/). Obsahují důkazy, tabulky, vzorové texty a vstupy pro testy:

- [1-bloky-a-prevod.md](audit/1-bloky-a-prevod.md): převod Python ↔ bloky, asi 100 testovaných programů
- [2-chybejici-bloky-a-chyby.md](audit/2-chybejici-bloky-a-chyby.md): chybějící bloky a tabulka skutečných hlášek MicroPythonu s českými texty
- [3-wiki.md](audit/3-wiki.md): tabulka 41 součástek, glosář asi 70 pojmů, návrh prokliků a vzorové texty principů
- [4-vyuka-a-diagramy.md](audit/4-vyuka-a-diagramy.md): tabulka 33 projektů, šablona kroku, 3 přepsané kroky a návrh diagramů

## Jak audit proběhl

- Windows, Node.js 24, vývojový server Vite, vestavěný Chrome při 1024 × 768. Prošel nový projekt, Python editor, simulace, wiki, Výuka a diagram Blikající LED.
- `npx vitest run` doběhl úspěšně: 19 souborů a 449 testů. Převod se ověřoval dočasnými testy, které byly smazány. Chybové hlášky pocházejí přímo z MicroPython WASM z `node_modules`.
- Výuka se počítala voláním `lesson(i)` pro všech 33 ukázek: 332 hardwarových kroků (106 dílů a 226 vodičů) a 163 kódových kroků.
- Neověřeno: fyzické Pico W, Chromebook, macOS a srozumitelnost ve třídě. Úpravy v textech pocházejí z odborného čtení, ne ze zkoušky se studenty.
- Repozitář se během auditu neměnil. Přibyly jen nesledované soubory `AUDIT.md` a `audit/`.

## Odpovědi na otázky

**1. Fungují bloky? Jsou v zapojování chyby?**
V zásadě ano. Převod je robustní, nic nespadlo a ručně psaný kód se při převodu neztratí, neznámé řádky zůstanou jako blok „Python @“. Našly se ale dvě chyby, které **mění význam programu**:
- Řetězené porovnání `0 < x < 10` se změní na `(0 < x) < 10`, což platí vždy.
- Blok přepočtu `map` nezávorkuje vložený výraz.

Další problém zatěžuje běžnou práci. Bloky závorkují každý vnořený výraz a mažou prázdné řádky. Úprava obyčejného Pythonu (`a + b * 2`, prázdný řádek, nový řádek v těle `if`) proto přepne bloky do režimu jen pro čtení. Řádky `x=5`, `if(x>1):` a řádky s komentářem na konci se změní na šedé bloky Pythonu. `elif` se po načtení nepřipojí jako větev k bloku „pokud“.

**2. Má program všechny potřebné bloky?**
Pro ukázky ano. Pro samostatnou práci začátečníka chybí:
- Vestavěná LED `Pin("LED")`. Nejjednodušší první projekt bez zapojení dnes nejde postavit ani simulovat.
- Úprava položky `seznam[i] = x` a blok „sniž o“ (`-=`).
- Metody seznamu, skládání textu (f-string), `min`/`max` ze dvou hodnot a „omez“, `in` a `not in`, teplota čipu `ADC(4)`.

Největší překážka pro nováčka je ale jinde: v novém projektu jsou kategorie **Připojení komponent** a **Čas prázdné**, protože filtr skrývá bloky bez importu. Aplikace přitom neřekne, co má student udělat.

**3. Funguje dobře hlášení chyb?**
Jen částečně. Česká rada existuje pro 6 typů výjimek a jen v simulaci.
- AttributeError, ValueError, OSError (I²C) a ImportError dostanou jen „Zkontroluj hlášení v terminálu.“
- Při změně globální proměnné ve funkci rada **radí opak** toho, co je potřeba.
- Syntaktické chyby mají jedinou obecnou větu.
- Chyby z fyzického Pica nemají překlad, číslo řádku ani zvýrazněný blok.
- Chyba se na bloku nezobrazí jako chyba.

**4. Je wiki kvalitní a srozumitelná?**
Texty k blokům jsou pečlivé, krátké a mají konkrétní příklady (známka B). Pro úplného začátečníka ale wiki zatím **není průvodcem**:
- Nejsou v ní **žádné prokliky**.
- Chybí glosář. Pojmy jako střída, PULL_UP, bit, maska a 0x3C se používají bez vysvětlení.
- Součástky popisují, k čemu díl je, ale **ne, jak ho použít v programu**: jaký blok, ukázka kódu, typická chyba, v jaké ukázce díl je.
- Principy přeskakují úplné základy: datové typy, uvozovky, pojmenování, čtení chyb, Ohmův zákon a nepájivé pole.

**5. Jsou návody k projektům dobré?**
Kódové kroky jsou věcně správné a navazují na sebe. Mají ale tři hlavní slabiny:
- **Velké zbytečné opakování.** Každý hardwarový krok opakuje stejné odstavce (věta o řadách A–E se objeví 332×). Stejné díly a vodiče jdou po jednom, takže začátečnický LED sloupec má 41 kroků.
- **Husté odstavce.** Jeden odstavec míchá pokyn, vysvětlení, experiment a otázku.
- **Kód studenta se nekontroluje.** Zpětnou vazbu dostane jen zapojení.

Diagram programu kreslí jeden rámeček na každý řádek se stejným nadpisem a nezvládá `elif`, `except` ani `else` u smyček. Obtížnost spojuje programování a elektroniku do jednoho štítku. Chybí úvodní projekty bez hardwaru.

---

## Pokyny pro Codex

- Než začneš, přečti `AGENTS.md`, `README.md` a `TODO.md`. U každé položky zapiš do `TODO.md` stav a výsledek.
- Každý nový blok dostane společně: blok, generování Pythonu, českou nápovědu, simulaci, požadavky na importy a test převodu tam i zpět (`AGENTS.md`). Importy pouze ve tvaru `from … import …`. Ručně psaný kód se nesmí ztratit.
- Po každé fázi spusť postupně `npm test`, `npm run build`, `node smoke.mjs` a `node journey.mjs`. Rozhraní ověř při 1024 × 720 s otevřeným terminálem, v režimu Vedle sebe a se skrytým zapojením.
- Texty piš česky, tykáním a krátkými větami. Každá rada má říct, co se stalo a co zkusit.
- Indexy ukázek v katalogu neměň, `.pipython` na ně odkazuje přes `lesson`. Nové ukázky přidávej na konec a pořadí řeš v `ProjectChoices.tsx`.
- Pořadí fází: **F1 → F2 → F3 → F4 → F5**. Úkoly uvnitř fáze jsou seřazené podle priority. P1 = nutné, P2 = důležité, P3 = vylepšení.

---

## F1 · Převod bloků a Pythonu

### K1 · Řetězené porovnání mění význam programu · P1
- **Problém:** `if 0 < x < 10:` se změní na `if (0 < x) < 10:` (vždy True) a `a == b == 1` na `(a == b) == 1`. Přepíše se to při první úpravě libovolného bloku.
- **Důkaz:** `src/values.ts:976–978`. Vnořený `binary` se vždy uzavře do závorek. `expression()` (~`values.ts:801`) rozloží řetěz na dva binární bloky. `Blocks.tsx` ~241 uloží celý program znovu z bloků.
- **Řešení:** V `expression()` u porovnávacích operátorů (`< > <= >= == != in is`) poznat řetěz a vrátit `null`, takže výraz zůstane textem ve slotu. Druhá možnost je samostatný blok „řetěz porovnání“.
- **Hotovo když:** `restore`+`compile` vrátí přesně `x = 5\nif 0 < x < 10:\n    print(x)` i `if a == b == 1:`, a to i po uložení a načtení layoutu v2.
- **Test:** `src/flow.test.ts`, it.each s oběma programy.

### K2 · Blok „převeď z 0–65535“ (map) má chybnou prioritu · P1
- **Problém:** Vstup `a + b` vytvoří `int(a + b * 100 / 65535)`.
- **Důkaz:** `src/python.ts:329` šablona `'@ = int(@ * @ / 65535)'`. Bloky `percent` a `servoAngle` vstup závorkují správně (`python.ts:138, 225`).
- **Řešení:** Šablonu změnit na `int((@) * (@) / 65535)`. `matchLine` musí dál rozpoznat i starou podobu. Projít všechny šablony, kde `@` sousedí s operátorem.
- **Hotovo když:** `codeOf(state('map',['v','a + b','100']))` vrátí `v = int((a + b) * (100) / 65535)` nebo ekvivalent se závorkami. Starší `int(x * 100 / 65535)` se dál načte jako blok map.
- **Test:** `src/core.test.ts`.

### K3 · Blok „neplatí“ (`not`) se po obnovení rozpadne na text · P1
- **Problém:** Blok generuje `(not (x))`. `expression()` nezná `UnaryExpression` ani `ParenthesizedExpression`, takže po přepnutí do Pythonu a zpět zůstane bílé políčko s textem.
- **Důkaz:** `src/values.ts:969`.
- **Řešení:** Generovat `not x`, závorky jen tam, kde jsou nutné (viz K4). `UnaryExpression not` převádět na builtin `not`. `ParenthesizedExpression` rozbalit, pokud se vnitřek dá převést.
- **Hotovo když:** `if not hotovo:` vytvoří blok pokud s blokem neplatí a převod tam i zpět dá stejný text.
- **Test:** `src/flow.test.ts`.

### K4 · Závorky podle priority, zachování prázdných řádků, vkládání do těla · P1
- **Problém:** Bloky generují `a + (b * c)`, `(a - b) - c`, `("Ahoj " + j) + "!"`, `((a == 1) and (b == 2)) or (a == 3)` a mažou prázdné řádky. `reconcile` pak vrátí `pending` a Vedle sebe zamkne bloky. Ruční úprava obyčejného programu tak působí jako chyba aplikace. Totéž se stane při přidání řádku do těla `if`.
- **Důkaz:** `src/values.ts:978` (binary), `src/shapes.ts` `testCode` (and/or), `src/flow.ts:450` (`if (!s.trim()) return`), `src/reconcile.ts` (porovnání textu), `main.tsx` ~298–303. Seznam vstupů je v příloze `audit/1-bloky-a-prevod.md`.
- **Řešení:**
  1. Tabulka priorit Pythonu (`or < and < not < porovnání < | < ^ < & < shift < + - < * / // % < unární < **`). Závorky přidat jen tam, kde má vnitřní operátor nižší prioritu, nebo stejnou prioritu na pravé straně levě asociativního operátoru (u `**` obráceně). Totéž v `testCode`. Subscript `(a + b)[0]` musí mít závorky.
  2. Počet prázdných řádků před blokem uložit do `data` bloku a `compile` je vrátí.
  3. `patch()` v `reconcile.ts` umí vložit řádek na konec těla složeného bloku podle odsazení.
- **Hotovo když:** Všechny vstupy z přílohy (kromě K1, ten řeší K1) projdou `restore`→`compile` beze změny. `reconcile` vrátí OK pro úpravu `print` v programu s `a + b * 2`, pro přidání prázdného řádku i pro přidání řádku do těla `if`. Blok item s binárním a0 dá `(a + b)[0]`.
- **Test:** `src/flow.test.ts` (round trip), nový `describe('reconcile')`.

### K5 · `elif` a `else` po načtení nejsou větve bloku „pokud“ · P2
- **Problém:** Restore převádí do větve jen `else:` hned za `if` (`flow.ts:459`). Z `elif` vznikne samostatný `pi_elif`, který lze odtrhnout. Výsledek je neplatný Python a jen obecná zpráva „Chyba syntaxe na řádku N“. Totéž platí pro `else` za `for`/`while` a `else` za řetězem `elif`.
- **Řešení:** Při `elif …:` rozšířit `form.terms` předchozího `pi_if` a podmínku vložit do `elif{n}` a tělo do `elifBody{n}`. `else` převést do `elseBody`. Pro osamocený `pi_elif`/`pi_else`/`except` přidat issue s ID bloku: „Blok jinak pokud musí následovat hned po bloku pokud.“
- **Hotovo když:** Načtený řetěz if/elif/else nevytvoří žádný `pi_elif` ani `pi_else`, převod je přesný a odtržený blok vrátí srozumitelné issue.
- **Test:** `src/flow.test.ts` (`getBlocksByType('pi_elif').length === 0`).

### K6 · Komentář na konci řádku, `x=5`, `if(x>1):` → šedý blok Pythonu · P2
- **Problém:** Regexy v `add()` jsou kotvené a vyžadují standardní mezery. `if x > 5:  # pozn` se změní na raw **včetně celého těla**. `x = 5  # c` uloží komentář do políčka hodnoty. `x = y = 0` a `x = 1; y = 2` vytvoří chybný blok set.
- **Důkaz:** `src/python.ts:352` (`defs.set.regex`), `src/flow.ts` restore (raw pro odsazené tělo).
- **Řešení:** Před `matchLine` oddělit koncový komentář přes Lezer, uložit ho do `data.comment` a v `compile` vrátit. Řádek normalizovat přes strom Lezeru (AssignStatement, IfStatement). Původní zápis uložit, aby převod tam i zpět zůstal přesný. `set` povolit jen pro jedno přiřazení s jedním cílem.
- **Hotovo když:** `if x > 5:  # komentar\n    print(x)` dá `pi_if` s `pi_print` a vrátí stejný text. `x=5` dá `pi_set`. `x = y = 0` dá raw.
- **Test:** `src/flow.test.ts`.

### K7 · Automatické importy reagují na text, komentáře a vlastní funkce · P2
- **Problém:** `print("sleep(1)")` i `# sleep(1)` přidají `from time import sleep`. Vlastní `def schedule()` přidá `from pie_events import schedule` (ImportError na desce). `from time import (sleep)` vytvoří duplicitní import.
- **Důkaz:** `src/python.ts:432–462`, regex `(?<![.\w])name\(`.
- **Řešení:** Volání hledat přes Lezer (`CallExpression` s `VariableName`), řetězce a komentáře vynechat. Jména definovaná v programu vynechat. Explicitní importy parsovat přes `ImportStatement` včetně závorek a `as`.
- **Hotovo když:** Všech pět vstupů vrátí `[]` (bez duplicitního importu).
- **Test:** `src/core.test.ts`.

---

## F2 · Hlášení chyb

### E1 · Tabulka výjimek MicroPythonu s českou radou · P1
- **Problém:** `errorHelp` zná jen NameError, ZeroDivisionError, IndexError, KeyError, TypeError a Syntax/IndentationError. Ostatní dostanou „Zkontroluj hlášení v terminálu.“ (ověřeno s `led.toggel()`).
- **Důkaz:** `src/trace.ts:35–45`, `src/main.tsx:217–218`.
- **Řešení:** Přepsat na tabulku pravidel `{type, test: RegExp, help(match, source), wiki?}` seřazenou od konkrétních pravidel k obecným. Texty pro AttributeError (s nabídkou „Mysleli jste toggle?“ z Levenshteinovy vzdálenosti nad metodami cíle), `NoneType`, ValueError (int, remove, ADC, PWM), OSError ENODEV, EIO a ETIMEDOUT (I²C), ImportError (tm1637, pie_kit, Timer v simulaci), MemoryError, KeyboardInterrupt po Stop (není chyba), rekurzi, OverflowError, TypeError s počtem argumentů a `str + int` a NameError s nejbližším existujícím jménem z `symbols()` jsou v `audit/2-…md`, B1 a B10. Jednu funkci volá simulace i Pico.
- **Hotovo když:** Každý řádek tabulky má test se skutečným textem MicroPythonu.
- **Test:** `src/trace.test.ts`.

### E2 · Změna globální proměnné ve funkci: rada radí opak · P1
- **Problém:** `NameError: local variable referenced before assignment` dostane radu „vytvoř proměnnou před prvním použitím“, i když proměnná existuje. Je to nejčastější chyba s počítadlem (ověřeno v prohlížeči).
- **Důkaz:** `src/trace.ts:38`.
- **Řešení:** Pravidlo zařadit před NameError: „Funkce mění proměnnou {x}, která vznikla mimo ni. Na začátek funkce přidej blok **globální {x}**.“ V `flow.ts` přidat kontrolu před spuštěním: `set` nebo `increase` uvnitř `def`/`task`, který čte vlastní cíl a nemá `global`. Ideálně s tlačítkem „Přidat“.
- **Hotovo když:** Program s počítadlem ve funkci dostane upozornění už v blocích a za běhu správnou radu.
- **Test:** `src/trace.test.ts`, `src/flow.test.ts`.

### E3 · Konkrétní rady u syntaktických chyb · P1
- **Problém:** Editor hlásí vždy „Zkontroluj syntaxi a odsazení.“, záložka Chyby „Chyba syntaxe na řádku N“. MicroPython sám hlásí jen „invalid syntax“, radu tedy musí odvodit aplikace.
- **Důkaz:** `src/Editor.tsx:82–88`, `src/python.ts:463–475`. Ověřeno s `if délka = 5`.
- **Řešení:** `syntaxHints(code)` v `python.ts` nad stromem Lezeru a textem řádku vrátí `{line, from, to, message}`. Pravidla:
  - `=` místo `==`
  - chybějící `:`
  - neuzavřený text (hlásit řádek, kde text začíná)
  - neuzavřená závorka
  - chybějící odsazení za `:` (+ `pass`)
  - odsazení navíc (Lezer ho nepozná, nutná vlastní kontrola)
  - odsazení, které není násobek 4, nebo tabulátor
  - `else`/`elif` bez `if`

  Texty jsou v `audit/2-…md`, B4. Stejné zprávy použije linter i `checks()`, kliknutí v záložce Chyby skočí na řádek.
- **Hotovo když:** `if délka = 5` dá v editoru i v Chybách radu o `==` a o dvojtečce.
- **Test:** `src/core.test.ts`, jeden případ na každé pravidlo.

### E4 · Chyby z fyzického Pica · P1
- **Problém:** `pico.raw(code, true)` posílá výstup do terminálu beze změny. Chybí překlad, řádek, blok i lišta Chyba. Platí to i pro chyby kompilace.
- **Důkaz:** `src/device.ts` (`raw`, `output`), `src/main.tsx:71–73, 155, 453–460`.
- **Řešení:** V `Pico.output` během běhu sbírat stderr raw REPL (text mezi `\x04`). Při neprázdném stderr zavolat `onError`. V `main.tsx` pak stejná cesta jako v simulaci: řádek z `File "<stdin>", line N`, `errorHelp`, `fail`, `select` a lišta „Chyba · na Picu“. `KeyboardInterrupt` po Stop zobrazit jako „■ Program zastaven“.
- **Hotovo když:** Test s falešným portem převede `\x04Traceback…OSError: [Errno 19] ENODEV\x04` na českou radu a řádek. Zkoušku na fyzickém Picu zapsat do `TODO.md` (`AGENTS.md`, bod 5).

### E5 · Chyba je vidět přímo na bloku · P2
- **Problém:** Při chybě má blok stejný oranžový rámeček jako při běhu. Issues z `compile()` jsou jen řetězce bez ID bloku. Tlačítko „⚠ Zkontroluj bloky“ najde jen prázdná políčka a ukáže vždy `issues[0]`.
- **Důkaz:** `src/Blocks.tsx:251–252, 359–366, 564–568`, `src/workspace.css:306`, `src/flow.ts:142–290`.
- **Řešení:** `issues: {text, block?}[]` a každé `issues.push` doplnit o `b.id`. Zkontroluj bloky prochází dvojice a text ukáže u bloku (warning bubble). Chyba za běhu dostane třídu `.failedBlock` (červená) a bublinu s radou. `layout.issues` dál ukládat jako texty.
- **Hotovo když:** Issue nese ID bloku a `journey.mjs` klikne na Zkontroluj bloky a ověří označený blok.
- **Test:** `src/flow.test.ts`, `journey.mjs`.

### E6 · Čitelný výpis chyby v terminálu · P2
- **Problém:** Terminál ukazuje `PythonError: Traceback…`, řádek `File "<stdin>", line 1` z obalu a míchá angličtinu s češtinou.
- **Důkaz:** `src/main.tsx:212–223`.
- **Řešení:** Nahoře český souhrn „✖ Chyba na řádku 5 (Funkce blikni › Smyčka): rada“ (`pathAt`). Pod ním sbalitelné „Původní hlášení Pythonu“ bez prefixu, bez `<stdin>` a bez rámců `pie_*.py`, poslední řádek s typem výjimky zůstane.
- **Hotovo když:** Vzorový traceback se převede na očekávaný text.
- **Test:** `src/trace.test.ts`.

### E7 · Kontroly zapojení a pinů, které říkají, co udělat · P2
- **Problém:** `checks()` nehlásí kolizi pinu s I²C, GPIO > 28, `Pin(25)` (na Pico W patří vestavěná LED `Pin("LED")`, na desce neověřeno) ani sdílený kanál PWM (GP0 + GP16). Několik upozornění v zapojení je vágních („Zkontroluj polaritu a napájení.“, „GP{n} v programu nenalezen.“).
- **Důkaz:** `src/python.ts:463–475`, `src/model.ts` `analyze` (`err(...)`), texty `flow.ts`.
- **Řešení:** Sbírat piny ze všech definic (I2C sda a scl, kit, TM1637) a hlásit kolize. Přidat rady pro GP23–25, 29 a > 28. Přepsat vágní texty podle tabulky v `audit/2-…md`, B7. Každé upozornění má odkaz do wiki (po W1).
- **Hotovo když:** Čtyři vstupy z `audit/1-…md` §10 vrátí českou zprávu a žádné upozornění v `model.ts` nekončí jen „Zkontroluj …“ bez konkrétního kroku.
- **Test:** `src/core.test.ts`, `src/wiring.test.ts`.

### E8 · Diakritika v názvech a další kontroly před spuštěním · P2
- **Problém:** MicroPython přijme `počet = 5`, ale bloky diakritiku tiše odstraní (`values.ts:135–141`). Z Pythonu s `počet` vznikne raw blok mimo Moje názvy. Pole cyklů validátor nemají. Nekonečná smyčka bez čekání nemá varování a oříznutí výpisu v simulaci se nevysvětluje. Samostatné `x == 5` projde bez upozornění.
- **Řešení:** Jedno pravidlo: „názvy bez diakritiky“. Validátor v blocích místo tichého odstranění zobrazí radu. Lint v editoru dá varování s rychlou opravou „Přejmenovat na pocet“. Validátor patří i do polí `for`/`range`/`increase`. Přidat kontroly v `flow.ts`:
  - `forever` bez čekání nebo volání v těle
  - samostatné porovnání
  - počet vstupů volání ≠ parametry `def`

  Při oříznutí výpisu napsat do terminálu radu „přidej čekání“.
- **Hotovo když:** Každá situace dá českou radu a test převodu s `počet` dá varování.
- **Test:** `src/core.test.ts`, `src/flow.test.ts`.

### E9 · Vlastní dialogy místo `confirm()` · P3
- **Problém:** `main.tsx` volá `confirm` 9× a před nahráním na Pico (`main.tsx:457`) spojí všechna varování do jednoho nativního dialogu. `device.ts` volá `confirm` a `values.ts` volá `prompt`.
- **Řešení:** Vlastní `<dialog>` se seznamem varování. Každé varování má tlačítko „Ukaž“ a dialog má volby „Opravit“ a „Přesto spustit“. Začít u nahrávání na Pico.
- **Hotovo když:** Nahrání na Pico s varováními ukáže vlastní dialog. Ověří to `journey.mjs`.

---

## F3 · Start nováčka a chybějící bloky

### N1 · Prázdné kategorie v novém projektu · P1
- **Problém:** V novém projektu jsou Připojení komponent a Čas prázdné („Filtry skryly bloky nebo není shoda.“). Importy nabízejí jediný blok. Výuka proto ve všech 33 projektech začíná abstraktním importem, i když aplikace umí importy doplnit sama.
- **Důkaz:** ověřeno v prohlížeči. `src/values.ts` `palette()` → `push()` a `:1237`, `src/Blocks.tsx:40–54` (`auto: true` při každém otevření), `src/Tutorial.tsx:111` („Nejprve připoj importy…“).
- **Řešení:** Rozlišit „nic neodpovídá hledání“ od „bloky skryl filtr kvůli importu“. Ve druhém případě ukázat text „Bloky této skupiny potřebují knihovnu“ a tlačítko **+ Přidat import machine.Pin** (u Času `time.sleep_ms`), které vloží `pi_import`, a odkaz „Proč nic nevidím?“ do wiki. Zvážit, zda filtr nemá zobrazovat bloky bez importu šedě s popiskem „import se doplní sám“.
- **Hotovo když:** V novém projektu ukáže kategorie Připojení komponent radu a tlačítko. Po kliknutí se objeví výstup a vstup.
- **Test:** `src/palette.test.ts`, krok v `journey.mjs`.

### N2 · Vestavěná LED Pico W · P1
- **Problém:** `Pin("LED", Pin.OUT)` nemá blok a simulace na obrázku Pica nic nerozsvítí. Nejjednodušší první úloha bez zapojení tak chybí.
- **Důkaz:** `src/sensors.ts:56` (`gpioPins` jen čísla), `src/python.ts:162`, `Board.tsx` (žádný vývod „LED“).
- **Řešení:** Blok `ledOnboard` „@ = vestavěná LED na desce“, vzor `@ = Pin("LED", Pin.OUT)`, cílový typ `led` (zapni, vypni a přepni fungují). Na obrázku Pica v `Board.tsx` vykreslit malou LED. Blok dát na první místo palety. Nápověda: „Pico W má malou zelenou LED přímo na desce. Nepotřebuješ dráty ani rezistor.“
- **Hotovo když:** Prázdný projekt s vestavěnou LED, opakuj stále, přepni a čekej 500 ms rozbliká LED na obrázku desky.
- **Test:** převod tam i zpět a test simulace výstupu „LED“.

### N3 · Úprava položky seznamu a slovníku, „sniž o“ · P1
- **Problém:** `seznam[i] = x`, `d[k] = v` a `x -= 1` skončí jako raw. Seznam jde jen číst a rozšiřovat. Odpočet jde jen přes `+= -1`.
- **Důkaz:** `src/python.ts:343, 352`.
- **Řešení:** Blok `setItem` „v @ nastav položku [ @ ] na @“ (`@[@] = @`, cíl list nebo dict, index ověřený jako platný výraz). Blok `increase` rozšířit o volbu `+= / -= / *=` s popisky zvyš, sniž, vynásob, nebo přidat samostatný blok `decrease`. Druhý slot `increase` nastavit na Any, aby šlo `text += str(x)`.
- **Hotovo když:** `body[0] = body[0] + 1` i `zbyva -= 1` jsou bloky s přesným převodem tam i zpět.
- **Test:** `src/flow.test.ts`.

### N4 · Další běžné příkazy a výrazy · P2
Každý bod znamená blok, Python, nápovědu, simulaci, importy a test (podrobnosti jsou v `audit/2-…md`, A7–A16, a `audit/1-…md` §6):
- **Seznamy:** odeber hodnotu (`remove`), vlož na místo (`insert`), seřaď (`sort`), vyjmi (`pop`), smaž položku (`del`), pozice (`index`), seřazená kopie (`sorted`).
- **Text:** „text s hodnotami“ (f-string). P3: `upper` a `split`.
- **Matematika:** menší / větší ze dvou, „omez @ mezi @ a @“ (`min(max())`), `round` na desetiny, odmocnina. Doplnit `math` do `imports()`.
- **Podmínky:** `in` „je v“ a `not in` „není v“ v nabídce porovnání, unární minus, `None` (P3).
- **Python:** `return` bez hodnoty, `except Typ as e`, `print(end=)`, rozbalení `a, b = …`. Víceřádkové volání převádět jako jeden raw blok, ne jako několik.
- **Hardware:** teplota čipu `ADC(4)` (simulace dnes vyhodí ValueError, `sim.worker.js:150`), `PWM.deinit()` (P3), `sleep_us`/`ticks_us` v simulaci (P3).
- **Hotovo když:** Všechny uvedené řádky dají ne-raw blok s přesným převodem. Úloha „seřaď měření a vypiš medián“ a úloha „omez střídu na 0–100“ se dají složit z bloků.

### N5 · Matoucí bloky a uspořádání palety · P2
- **Problém:**
  - TM1637 má anglické titulky („displej number ( 42 )“, `python.ts:242–251`).
  - Dva bloky střídy (`percent` a `duty`) stojí vedle sebe.
  - „map“ funguje jen pro 0–65535.
  - `break`, `continue`, `try`, `except` a `finally` nemají český popisek.
  - `def`, `return` a `global` jsou v kategorii **Kontejnery** (`values.ts:29–30`), proto návod zní „Do Funkcí vlož z Kontejnerů“.
  - `and` se volí v prostřední nabídce porovnání.
  - Import `machine` nabízí `SPI`, `UART` a `Timer`, které simulace nemá (ImportError až za běhu).
  - Události a úlohy (async) jsou zařazené před Smyčkami.
- **Řešení:**
  - České titulky TM1637 (ukaž číslo, ukaž teplotu, ukaž text, jas 0–7).
  - V paletě nechat střídu v %, `duty` nabídnout jen při hledání.
  - Přejmenovat „map“ na „přepočítej měření ADC … na 0 až …“.
  - Česko-anglické popisky („ukonči smyčku (break)“).
  - Samostatná kategorie **Funkce**.
  - Blok „a zároveň / nebo“ v Podmínkách.
  - Nepodporované importy označit „jen na desce“ a upozornit před spuštěním.
  - Události přesunout za Podmínky se štítkem „pokročilé“.
- **Hotovo když:** V paletě nejsou anglické titulky bez českého popisku. „definuj“ je v kategorii, která má v názvu „Funkce“. Testy `lessonPalette.test.ts` a `audit.test.ts` jsou upravené na nové kategorie a projdou.

---

## F4 · Projektová wiki

### W1 · Prokliky mezi tématy · P1
- **Problém:** Wiki nemá žádné odkazy. `WikiText` umí jen tučné písmo a `kód` a ztučňuje zkratky. Principy a součástky nemají ID. Z bloku, Výuky ani chybové zprávy se do wiki nedá skočit.
- **Důkaz:** `src/Editor.tsx:250–255, 289, 294, 313`, `src/BlockHelp.tsx`, `src/Tutorial.tsx`, `src/trace.ts`.
- **Řešení (podrobně v `audit/3-wiki.md`, Návrh prokliků):**
  - Jeden registr témat se stabilními ID a předponami `g:` (pojem), `p:` (princip), `c:` (součástka), `b:` (blok) a `u:` (ukázka) a se synonymy.
  - Syntaxe `[[c:led]]` a `[[g:strida|střídu]]` ve všech textech (wikiText, partPurpose, principy, lessonNotes, lessonDevices, errorHelp, WiringGuide).
  - Automatická sekce **Související**: součástka → bloky a ukázky, blok → součástky, pojem → principy.
  - `openWiki(id)` s historií a tlačítkem „‹ Zpět“.
  - Odkazy z pravého kliku na blok, z dialogu zapojení, z kroku Výuky a z chybové zprávy.
  - První výskyt pojmu z glosáře se automaticky změní v odkaz a nahradí plošné ztučňování (W8).
- **Hotovo když:** Každé téma má ID a WikiText vykreslí odkazy. Z bloku, součástky, kroku Výuky i chyby se jedním klikem otevře heslo a tlačítko Zpět vrátí předchozí.
- **Test:** `src/wiki.test.ts` ověří, že všechny `[[…]]` vedou na existující ID a každé téma má aspoň jeden odkaz.

### W2 · Součástky: jak je použít v programu · P1
- **Problém:** Heslo součástky má obrázek, 1–3 věty (`partPurpose.ts`) a tlačítko „Zapojení a importy“. Chybí, jakým blokem díl pojmenovat a ovládat, ukázka kódu, typická chyba a odkaz na ukázku. Pouze 27 ze 41 dílů má dostatečné „k čemu“.
- **Důkaz:** `src/Editor.tsx:294–301`, `src/WiringGuide.tsx:17–24`, tabulka v `audit/3-wiki.md`.
- **Řešení:** Pevná šablona hesla:
  1. K čemu je + jak ho poznáš
  2. Zapojení v kostce
  3. V programu: konstrukční blok + 2–4 příkazy jako odkazy + mini-kód z `render(defs[…])`
  4. Typická chyba
  5. Vyzkoušej v ukázce: počítá se z `example(i).circuit.parts`, odkaz do Výuky

  Ruční mapa `partBlocks: Record<partId,{make,use}>`. Přejmenovat „Breadboard“ na „Nepájivé pole“.
- **Hotovo když:** Všech 41 hesel má sekce 1–5. Pasivní díly mají místo sekce 3 větu „V programu se neobjeví“.
- **Test:** `wiki.test.ts`: každý aktivní díl má `make` a všechny `make`/`use` existují v `defs`.

### W3 · Glosář pojmů · P1
- **Problém:** Pojmy se používají bez vysvětlení, například střída, perioda, 0–65535, bit, maska, váha, 0x3C, parametr, výjimka, await, dělič, úbytek napětí, MOSFET, VBUS, nSLEEP, /OE a „vysoká úroveň“.
- **Důkaz:** výčet výskytů je v `audit/3-wiki.md`, W3.
- **Řešení:** Nová sekce **Pojmy** s asi 70 hesly ze seznamu v `audit/3-wiki.md`. Každé heslo má 1–2 věty, příklad z aplikace a odkazy.
- **Hotovo když:** Každý pojem ze seznamu má heslo a každé heslo aspoň jeden odkaz.
- **Test:** `wiki.test.ts`.

### W4 · Principy pro úplného začátečníka · P1
- **Problém:** 10 témat (`Editor.tsx:223–244`) začíná importy a `main`. Chybí tato témata:
  - co je program a pořadí
  - datové typy a uvozovky
  - proměnná a pojmenování bez diakritiky
  - komentáře
  - jak číst chybu
  - napětí, proud, odpor a Ohmův zákon
  - nepájivé pole a polarita
  - bezpečnost
  - bity a šestnáctková soustava
  - čas bez čekání, úlohy, Wi-Fi
- **Řešení:** Asi 28 témat ve 3 skupinách (Programování, Elektronika, Pokročilé) v pořadí učební cesty podle `audit/3-wiki.md`. Struktura tématu: Kód → Co se stane → Proč → Zkus si (otázka) → Související. Přidat tlačítko „Vložit ukázku“. Opravit výklad PULL_UP: stisk spojí vstup se zemí. Vzorové texty pro proměnnou, čtení chyb a Ohmův zákon jsou připravené v `audit/3-wiki.md`.
- **Hotovo když:** Principy obsahují navržená témata a každé má otázku a aspoň 2 odkazy. `journey.mjs:194–197` je upravené na nové pořadí.

### W5 · Přehlednost seznamu bloků a jeden zdroj textů · P2
- **Problém:**
  - 150 hesel se vykreslí jako plné články.
  - Přes 60 nadpisů začíná „… =“, takže řazení podle `rank()` (`Editor.tsx:273`) nefunguje.
  - 11 dvojic hodnota a příkaz čidel a 6 hesel os LIS3DH má stejný text.
  - help v `python.ts` a wikiText často opakují totéž. Text n-tice je natvrdo v `Editor.tsx:316–318`.
  - Pravý klik na blok (`BlockHelp.tsx:51–94`) ukazuje jiný text a jiné příklady než wiki.
- **Řešení:**
  - Hesla sbalit do `<details>` a seskupit podle kategorie palety.
  - Lidský nadpis na začátku („Výstup (LED, relé)“), popisek bloku v podtitulku.
  - Sloučit dvojice hodnota a příkaz do jednoho hesla.
  - **help = co blok dělá** (1 věta, ≤ 120 znaků, bez cizích součástek). **wikiText = kdy a jak** + příklad.
  - BlockHelp použije wikiText a tlačítko „Otevřít ve wiki“.
  - Každé heslo dostane řádek **Najdeš: nabídka › … · Patří do: část plochy · Objeví se po: importu …**.
- **Hotovo když:**
  - Žádné dvě položky nemají shodný text.
  - Nadpisy nezačínají „…“.
  - Hledání „led“ vrátí jako první výstup GP, zapni, vypni a přepni.
  - Text v BlockHelp a ve wiki je shodný.
- **Test:** `wiki.test.ts`.

### W6 · Věcné opravy a terminologie · P2
- **Věcné opravy:**
  - `round(2.5) == 2`: zaokrouhluje se na sudou. Doplnit do `round` (`wikiText.ts:129`) i `tm_temperature` (`:74`).
  - Vzory PWM nenastavují frekvenci, Princip ji nastavuje (`BlockHelp.tsx:16–17`, `python.ts:189`, `Editor.tsx:240`). Sjednotit.
  - sendByte help (`python.ts:127`) je zavádějící.
  - Help u výstupu, vstupu a ADC (`python.ts:168, 176, 184`) je přeplněný. Speciální případy přesunout k součástkám.
- **Terminologie:**
  - „odběr“ používat jen pro spotřebu proudu, u čidel psát měření.
  - Jeden pojem střída.
  - Názvy částí programu přesně podle plochy.
  - „Terminál“ se stejnou velikostí písmen všude.
  - GP4 = číslo v kódu, vývod 6 = místo na desce.

  Krátký slovníček stylu zapsat do `AGENTS.md`.
- **Hotovo když:** Heslo `round` obsahuje příklad 2.5 → 2, všechny vzory PWM mají frekvenci a „odběr“ se nepoužívá ve smyslu měření.

### W7 · Hledání se synonymy · P3
- **Řešení:** Pole `aliases` u každého tématu (pauza, zpoždění, delay, počkej…), zvýraznění nalezeného slova a řazení výsledků Pojem › Princip › Součástka › Blok. Dialog zapojení (`kit.ts:38`, `extensions.ts:11`, `registry.ts:45`) převést na očíslované kroky a zkratky změnit na odkazy do glosáře.
- **Hotovo když:** Test s 15 typickými dotazy začátečníka vrátí očekávané heslo mezi prvními třemi.

---

## F5 · Výuka a diagramy

### V1 · Odstranit opakované odstavce v krocích zapojení · P1
- **Problém:** Každý krok se součástkou opakuje „Klikni na Sestavit na poli…“ a „Šipkou › …“ (106×). Každý hardwarový krok opakuje „Stejné číslo spojuje otvory A–E…“ (332×). Rámeček „na skutečné desce“ se ukáže 232×, v LED sloupci 21× stejný. Výklad GND a GP se opakuje u každého vodiče.
- **Důkaz:** `src/Tutorial.tsx:25–31, 93–107`, ověřeno v prohlížeči.
- **Řešení:**
  - Obecný postup „Jak osazovat a propojovat“ dát na Úvod a do prvního kroku, v dalších krocích nechat odkaz „? Jak se osazuje“.
  - Větu A–E/F–J ukázat jen v prvním kroku a tam, kde díl nebo vodič překračuje mezeru.
  - Rámeček „na skutečné desce“ ukázat jen v kroku osazení dílu.
  - Výklad `connection()` ukázat jen u prvního vodiče daného typu.
- **Hotovo když:** Odstavec delší než 10 slov se v žádném projektu neopakuje ve více než 2 hardwarových krocích.
- **Test:** nový test nad `lesson(i)`.

### V2 · Seskupit stejné díly a vodiče · P1
- **Problém:** `lesson.ts:42–75` vytvoří 1 krok na každý díl a 1 krok na každý vodič. LED sloupec (Začátečnický) má 41 kroků, Kostka a Sedmisegment 27. V seznamu kroků je 10× „Rezistor · 1000 Ω“.
- **Řešení:**
  - Skupinové kroky `{parts?: Part[], wires?: Wire[]}`, například „Osaď 10× rezistor 1 kΩ · řady 14–23“ nebo „Propoj GP0–GP9 s A1–A10“. Všechny cíle se zvýrazní naráz a `stepStatus` hlásí „✓ 7 / 10, chybí řady 21–23“.
  - Opakovanou jednotku (kostka, RGB) vést podrobně jednou a pak „Zopakuj pro LED 2–6“.
  - Nadpisy s cílem („Rezistor 1 kΩ · řada 14“). Psát 1 kΩ, ne 1000 Ω.
  - Úprava `Pinned`, `guideWire` a `Board.tsx`.
- **Hotovo když:** Žádný Začátečnický projekt nemá víc než 10 hardwarových kroků (LED sloupec asi 5) a `lessons.mjs` projde sestavením myší.

### V3 · Struktura kódového kroku · P1
- **Problém:** Medián 44 slov, maximum 83 (SOS 5, Jingle Bells 3, Kostka 4). Jeden odstavec míchá pokyn, vysvětlení, experiment a otázku.
- **Důkaz:** `src/lessonNotes.ts`, `src/lessonDevices.ts`, `Tutorial.tsx:111–122`.
- **Řešení:**
  - Datový tvar `{start, title, goal, steps[], why, tryIt?, question?, answer?}`. Starý řetězec se dál vykreslí postaru, takže lze převádět postupně.
  - Tutorial vykreslí: Cíl · Udělej 1–5 · Proč to funguje · Vyzkoušej s rozbalovací odpovědí.
  - Nabídky a bloky psát jako čip **Nabídka** → „blok“ → kam. Ideálně kliknutím otevřít nabídku a zvýraznit blok.
  - Sjednotit slovesa „přetáhni“ a „připoj pod“.
  - Šablona a tři přepsané vzory (Blikající LED 3, Jingle Bells 4, Kostka 4) jsou v `audit/4-vyuka-a-diagramy.md`.
- **Hotovo když:** Každý krok má nejvýš 5 akcí po nejvýš 25 slovech a „Proč“ nejvýš 2 věty. Test hlídá délky a to, že názvy nabídek existují v `categories`.

### V4 · Kontrola kódu studenta · P1
- **Problém:** `stepStatus` (`lesson.ts:31`) kontroluje jen zapojení. Kódové kroky nemají stav a „Ověř své řešení“ (`Tutorial.tsx:83`) je jen text.
- **Řešení:**
  - `codeStatus(chapter, studentCode)`: normalizace (prázdné řádky, mezery, přejmenování identifikátorů podle prvního výskytu) a hledání řádků úseku ve správném pořadí a odsazení. Výsledek je „✓ Úsek odpovídá vzoru“, „Chybí: `sleep_ms(500)` uvnitř smyčky“ nebo „Liší se: Pin(0) × Pin(1)“, vždy s dovětkem „Jiné řešení může být také správné“.
  - Stav ✓ zobrazit i v seznamu kroků.
  - Závěr jako kontrolní seznam: Zapojení X/Y, Kód, typické chyby projektu.
- **Hotovo když:** Pro všechny ukázky platí: vzor dá ✓, vzor s přejmenovanou součástkou dá ✓, vzor se změněným GPIO dá konkrétní rozdíl.
- **Test:** `src/lesson.test.ts`.

### V5 · Úrovně obtížnosti, nultá řada a pořadí projektů · P1
- **Problém:**
  - Jeden štítek `level` (`ProjectChoices.tsx`) míchá obtížnost programování a zapojení: Tranzistor se 3 řádky kódu je Těžký, Jingle Bells jen Mírně pokročilý.
  - Chybí projekty bez hardwaru, jediný (Wi-Fi) je Velmi těžký.
  - TM1637 je hned druhý a potřebuje cizí knihovnu.
- **Řešení:**
  - Dva štítky: Programování 1–4 a Zapojení 1–4.
  - Nová nultá řada: „Ahoj, Pico“ (print), „Proměnná a počítání“, „Opakuj 10×“, „Rozhodni se“ (if/else).
  - Po N2 přidat ukázku „Blikni LED na desce“.
  - Doporučené pořadí: 0a–0d → vestavěná LED → Blikající LED → RGB → Stmívač → PIR → Ultrazvuk → Čas bez čekání → SOS → Kostka → Jingle Bells. LED sloupec a Sedmisegment až po V2.
  - Nové ukázky přidávat na konec katalogu, indexy se nemění.
- **Hotovo když:** Knihovna má aspoň 3 projekty bez zapojení na nejnižší úrovni a jeden s vestavěnou LED, štítky ukazují obě osy a projekt s programováním 1 má nejvýš 10 hardwarových kroků.

### V6 · Úvod, nové pojmy, importy a opravy obsahu · P2
- **Úvod:** Místo „vyber v nabídce restartu“ tři tlačítka: **Postavím vše sám**, **Jen program**, **Prohlédnu si vzor** (`Tutorial.tsx:68–80`).
- **Nové pojmy:** Na Úvodu ukázat „Nové pojmy v tomto projektu“ (2–4 odkazy do glosáře po W1 a W3). V krocích odkazovat první výskyt pojmu.
- **Importy:** V prvních 2–3 projektech je vysvětlit (do 25 slov), od čtvrtého nabídnout kontrolní seznam a tlačítko **Doplnit importy podle vzoru**. Souvisí s N1.
- **Jingle Bells (idx 4):** Krok 1 přejmenovat na „Připrav bzučák“. Uvést tabulku všech 11 dvojic, případně zapsat melodii jedním seznamem. Prázdný seznam nevytvářet přes „Odebrat položku 1“, ale samostatným blokem `[]`. Projekt přeřadit výš.
- **Opakované věty:** Postupy jako I²C, větev finally a import zapsat jednou do wiki. Později stačí jedna věta a odkaz.
- **Drobnosti:**
  - „2 propojovacích vodičů“ → skloňování (`Tutorial.tsx:77`).
  - `stepStatus` u vodiče má hlásit chybějící konec.
  - Barometr „Pokles tlaku“ porovnává s pevnou mezí. Přejmenovat ho, nebo porovnat s předchozím měřením.
  - `TODO.md` uvádí zastaralých 132 kroků, správně je 163.
- **Hotovo když:**
  - Z Úvodu se jedním kliknutím a jedním potvrzením dostaneš do prvního kroku stavby (`journey.mjs`).
  - Každý projekt má Nové pojmy.
  - Stejná věta delší než 12 slov se v krocích objeví nejvýš 3×.

### D1 · Diagram programu (Logic.tsx) · P1
- **Problém:**
  - Každý řádek je samostatný rámeček s nadpisem kroku. Blikající LED má 2× „Připrav si nástroje“, Jingle Bells 11 stejných uzlů.
  - Importy se kreslí jako kroky toku.
  - `elif` se kreslí jako další příkaz a tělo následujícího `else` se ztratí. `except` a `else` u smyček nejsou podporované.
  - `while podmínka` nemá rozhodnutí.
  - `def` se kreslí v toku, jako by se provedl.
  - U `async def` je popisek „spustí se při volání“.
  - Popisek `break` a koncový uzel jsou natvrdo (`choice.index===11`).
  - Při 1024 × 768 jsou vidět asi 4 uzly.
- **Důkaz:** `src/Logic.tsx` celý, ověřeno v prohlížeči u Blikající LED.
- **Řešení:**
  - Po sobě jdoucí jednoduché příkazy téhož kroku sloučit do jednoho uzlu (max. 4 řádky + „+N dalších“).
  - Importy a součástky dát do uzlu „Příprava“.
  - Plná podpora `if/elif/else`, `try/except/else/finally` a `for/while … else`.
  - `while podmínka` jako rozhodnutí.
  - Funkce a úlohy kreslit stranou, volání ↪ skočí na definici.
  - Popisky odvozovat z kódu.
  - Zvýraznit aktuální krok.
  - Rozvětvení pod 320 px skládat pod sebe a kód nelámat uprostřed slova.
- **Hotovo když:** Jingle Bells má nejvýš 8 uzlů. Syntetický program s `if/elif/else`, `try/except/finally`, `for…else`, `break` a `return` vykreslí každý řádek právě jednou. V `Logic.tsx` nezůstane podmínka podle indexu ukázky.
- **Test:** nový test nad datovým stromem diagramu.

### D2 · Schéma zapojení z Výuky (Diagram.tsx) · P2
- **Problém:**
  - Z Výuky se schéma otevře bez `initial`, takže nezvýrazní aktuální krok.
  - LED sloupec je přes 2 300 px široký a „Přizpůsobit“ se nezapne samo.
  - Uzly N1 a N2 se nevysvětlují.
  - Tlačítko „Zpět na pole“ se zobrazuje i ve Výuce.
  - Chybí symboly NPN, potenciometru a fotorezistoru.
- **Řešení:**
  - Předat `initial` podle aktuálního vodiče nebo dílu. Kliknutím na vodič přepnout krok Výuky.
  - Automaticky zapnout Přizpůsobit (min. 50 %).
  - Přidat vysvětlení „Sloupec = elektrický uzel“ s odkazem do wiki.
  - Text tlačítka podle kontextu.
  - Doplnit tři symboly.
- **Hotovo když:**
  - Ze 3. kroku Blikající LED je zvýrazněný uzel GP0.
  - LED sloupec se při 1024 × 720 vejde celý.
  - `journey.mjs` ověří `aria-pressed` na správném uzlu.

---

## Doporučený postup

1. **F1 (K1–K4)** a **F2 (E1–E3)** jako první. Jde o změnu významu programu a o rady, které dnes studenta vedou špatně.
2. **N1 + N2 + V5 (nultá řada)**: první dojem nováčka. Prázdné kategorie, LED bez zapojení, projekty bez hardwaru.
3. **W1 + W3** (prokliky a glosář) jsou základ pro W2, W4, V3 a V6, které na pojmy odkazují.
4. **V1 + V2 + V3 + D1**: přestavba návodů.
5. Zbytek P2 a P3 podle kapacity. E4 (chyby z Pica) a E9 ověřit na fyzické desce a zapsat do `TODO.md`.
