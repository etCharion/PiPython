# Druhý audit b(M)acke the Pi · 22. 12. 2026

Kontrola po opravách podle [AUDIT.md](AUDIT.md). Hodnotí commit `88ac1d5` a rozpracované změny, které ležely v pracovní složce 22. 12. 2026 (`lessonNotes.ts`, `lessonDevices.ts`, `LessonBlocks.tsx` a další). Zadání zůstává stejné: aplikace pro začátečníky bez znalosti programování.

## Závěr

Většina oprav funguje. Wiki, hlášení chyb a Výuka jsou výrazně lepší než minule. Před používáním ve třídě je ale potřeba opravit čtyři věci:

1. **`s[0] += 1` se v blocích změní na `x += 1`.** Je to nová chyba, která vznikla při opravách. Studentovi tiše přepíše program (A1).
2. **Staré hlášení z bloků blokuje spuštění nového kódu v Pythonu** (A2).
3. **Správný program se kvůli falešné chybě nespustí**, například když je nad `elif` komentář (A3).
4. **Běžná úprava v Pythonu zamkne bloky**, například změna čísla v `if` s větví `else` (A4).

## Odpovědi na otázky

| Otázka | Stav | Shrnutí |
| --- | --- | --- |
| 1. Fungují bloky a jejich zapojování? | Částečně | Závorky, `not`, `elif`, komentáře i prázdné řádky se převádějí správně. Zbývají chyby A1 až A5. |
| 2. Nechybí důležité bloky? | Téměř hotovo | Přibyla vestavěná LED, práce se seznamy, `sniž o`, `in`, f-string a další. Chybí hlavně `except ValueError:` bez `as` (C1). |
| 3. Funguje hlášení chyb? | Ano, s výjimkami | Česká rada, číslo řádku, červený blok i odkaz do wiki fungují. Některé rady jsou nesprávné nebo příliš obecné (B1 až B5). |
| 4. Je wiki srozumitelná a propojená? | Ano | 29 principů, 122 pojmů a 184 hesel bloků, žádný neplatný odkaz. Ukázky pěti čidel I²C se po převodu na bloky nedají spustit (D1). |
| 5. Jsou návody a diagramy dobré? | Ano, s výjimkami | Kroků zapojení je 187 místo 332, i když ukázek přibylo pět. Jeden krok má špatnou ukázku (E1), Hrací kostka se pořád opakuje (E2) a její diagram je dlouhý (E4). |

## Jak kontrola proběhla

- Windows, Node.js 24.14. Prošlo 756 testů, kontrola typů, sestavení a postupně `smoke.mjs`, `journey.mjs` i `lessons.mjs` (všech 38 návodů sestavených z palety).
- Dočasné testy: přes 140 krátkých programů převedených do bloků a zpět, 21 úprav Pythonu nad uloženým rozložením, 57 chybných programů spuštěných ve skutečném MicroPythonu (WASM), 44 syntaktických chyb a všechny odkazy a ukázky ve wiki.
- Vestavěný prohlížeč při 1024 × 720: nový projekt, paleta, chyby, Vedle sebe, prokliky do wiki, Výuka, diagram a schéma.
- **Neověřeno:** fyzické Pico, Chromebook, macOS a práce se skutečnými studenty. Chyby z Pica (E4 z prvního auditu) ověřuje jen test s náhradním portem.
- Kód aplikace se neměnil.

---

## Pokyny pro Codex

- Platí pokyny z `AUDIT.md` a `AGENTS.md`. Začni úkoly A1 až A4, každý s testem, který před opravou selže.
- P1 = nutné, P2 = důležité, P3 = vylepšení.
- Po každé skupině spusť postupně `npm test`, `npm run build`, `node smoke.mjs`, `node journey.mjs`. Po skupině E také `node lessons.mjs`.
- Současné testy tyto chyby nezachytily. Vstupy níže proto přidej do testů doslova.

## A · Převod mezi bloky a Pythonem

### A1 · `s[0] += 1` se změní na `x += 1` · P1 · nová chyba
- **Problém:** Bloky „zvyš o“ a „sniž o“ přijmou jako cíl i položku seznamu. Pole pro jméno ji neumí zobrazit a nechá výchozí `x` nebo `zbyva`.
- **Ověřeno v prohlížeči:** Z programu `s = [1, 2]`, `x = 10`, `s[0] += 1`, `print(s, x)` ukázaly bloky „zvyš x o 1“. Po změně čísla 10 na 11 se Python přepsal na `x += 1`. Verze `c111381` text zachovala.
- **Postižené vstupy:** `s[0] += 1`, `s[0] -= 1`, `d["a"] += 1`, `self.x += 1`, `body[i] += 5`.
- **Příčina:** `src/python.ts:345` a `:364`. Šablony `@ += @` a `@ -= @` nemají omezený první vstup, `setItem` ho omezený má.
- **Řešení:**
  1. V `matchLine` povolit pro `increase` a `decrease` jen jednoduché jméno. Ostatní řádky zůstanou jako blok „Python“.
  2. Přidat obecnou pojistku do `restore`: když blok nevygeneruje přesně svůj původní řádek, vložit místo něj blok „Python“. Zabrání to celé skupině podobných chyb.
- **Hotovo když:** Všech pět vstupů projde převodem beze změny a pojistku ověří samostatný test.

### A2 · Staré chyby bloků blokují nový Python · P1
- **Problém:** Když se úprava Pythonu nepřenese do bloků, uloží se rozpracovaný stav i se starými chybami. Simulace pak odmítne i úplně jiný program.
- **Ověřeno v prohlížeči:** Po chybě „Blok jinak pokud musí následovat hned po bloku pokud.“ jsem postupně vložil deset nových programů. Místo každého se vypsala stejná stará chyba.
- **Příčina:** `src/reconcile.ts:101` kopíruje `issues` do `pending`. `src/main.tsx:229` a `:498` podle nich zastaví simulaci i nahrání na Pico. Stejná data používá záložka Chyby (`main.tsx:118`).
- **Řešení:** Pokud existuje `draftBase`, chyby bloků nepoužívat a kontrolovat jen aktuální Python (`checks`).
- **Hotovo když:** Student s chybou v blocích opraví program v Pythonu a může ho hned spustit. Přidat do `journey.mjs`.

### A3 · Správný program hlásí chybu a nespustí se · P1
- **Problém:** Kontrola pořadí bloků nezná komentář ani `except` s typem výjimky. Po první úpravě bloku se program nespustí, i když je v pořádku.
- **Ověřeno v prohlížeči** na prvním z těchto platných programů, ostatní testem převodu:

| Program | Falešné hlášení |
| --- | --- |
| `if` / komentář na začátku řádku / `elif` | Blok jinak pokud musí následovat hned po bloku pokud. |
| `if` / komentář na začátku řádku / `else` | Blok jinak patří za podmínku, smyčku nebo větev except. |
| `try` / komentář / `except:` | K try přidej větev except nebo finally. + Blok except musí následovat po bloku try. |
| `try` / `except ValueError:` / `except OSError as e:` | Blok except musí následovat po bloku try. |
| `try` / `except ValueError:` / `except:` | Blok except musí následovat po bloku try. |
| `try` / `except ValueError:` / `else:` | Blok jinak patří za podmínku, smyčku nebo větev except. |
| `while(x):` / `else:` | Blok jinak patří za podmínku, smyčku nebo větev except. |

- **Příčina:** `src/flow.ts:188–190` porovnává jen druh předchozího bloku. V `restore` komentář přeruší připojení větve.
- **Řešení:** Komentář před větví uložit k této větvi, podobně jako prázdné řádky. Blok „Python“ s hlavičkou `except`, `while` nebo `if` brát jako platného předchůdce. Pokud je výsledný Python syntakticky správný, tato hlášení nesmějí zabránit spuštění.
- **Hotovo když:** Všech sedm programů má prázdné `issues`, zachová text a po úpravě bloku se spustí. Skutečně odtržený blok „jinak pokud“ chybu dál hlásí.

### A4 · Běžná úprava Pythonu zamkne bloky · P1
- **Problém:** Jakmile student jednou upraví blok, další úprava textu často skončí hlášením „Změnu se nepodařilo přenést do původního rozložení“ a bloky jsou jen pro čtení.
- **Ověřeno v prohlížeči:** V programu `if x == 2: … else: …` stačilo změnit 2 na 3.
- **Zamkne se:** změna podmínky v `if` s `else` nebo `elif`, změna podmínky v `elif`, přidání celého `if`, přidání `else` nebo `elif`, smazání `if`, přidání funkce, řádek připsaný za poslední `if` a mezera na konci řádku.
- **Funguje:** řádek přidaný do těla, změna čísla v příkazu, smazání příkazu, komentář za příkazem a import.
- **Řešení:**
  1. Pokud projekt nemá odložené bloky ani vlastní šipky (`layout.spatial` je false), sestavit bloky z Pythonu automaticky a bez dotazu. Student tím nepřijde o žádný blok. To vyřeší většinu případů.
  2. V `patch()` (`src/reconcile.ts:55–65`) při změně hlavičky zachovat `terms`, `otherwise` a vstupy `elif`. Dnes se přepíší novým blokem bez větví.
  3. Mezery na konci řádku při porovnání ignorovat.
- **Hotovo když:** Všechny uvedené úpravy projdou bez zamčení v projektu bez šipek. S odloženým blokem se nic neztratí a dotaz zůstane.

### A5 · Zápis bez mezer dál končí jako šedý blok · P2
- **Problém:** `x=5` a `if(x>1):` už fungují, ale tyto podobné zápisy ne: `while(x):`, `elif(x==2):`, `else :`, `x-=1`, `y =3`, `print ("a")`, `print(i,end="")`.
- **Řešení:** Mezery normalizovat podle stromu Lezeru pro všechny příkazy, ne jednotlivými výrazy pro `set` a `if` (`flow.ts`, funkce `restore`). Původní zápis uložit.
- **Hotovo když:** Každý z těchto řádků vytvoří běžný blok a vrátí stejný text.

### A6 · Drobnosti převodu · P3
- Blok přepočtu ADC vytváří `int((x) * (100) / 65535)`. Závorky kolem jednoduché hodnoty jsou zbytečné a začátečníka matou. Použít funkci `operand` z `precedence.ts`.
- `def f(sleep): sleep(1)` přidá import `sleep`, i když jde o parametr.

## B · Hlášení chyb

### B1 · Nesprávná rada u ValueError uvnitř `print` · P1
- **Problém:** `print(s.index(9))` i `print(sqrt(-1))` poradí „Text nelze převést na celé číslo“.
- **Příčina:** `src/trace.ts:80` hledá `int(` v textu řádku a najde ho i ve slově `print(`.
- **Řešení:** Použít `\bint\(` a radu dávat jen při hlášení `invalid syntax for integer`.
- **Hotovo když:** Oba příklady dostanou radu podle skutečné příčiny.

### B2 · Rady, které míří vedle · P2
Skutečné hlášky z MicroPythonu a návrh textu:

| Situace | Hlášení MicroPythonu | Dnes | Návrh |
| --- | --- | --- | --- |
| `print(pocet)` a až pak `pocet = 1` ve funkci | `local variable referenced before assignment` | radí „globální x“ | Zjistit jméno proměnné, která se ve funkci přiřazuje. Jinak radit bez jména. |
| `x > 5`, kde x je text | `unsupported types for __gt__: 'str', 'int'` | „nelze sečíst“ | Text a číslo nelze porovnat. Převeď text pomocí int(). |
| `x["a"]` u seznamu | `list indices must be integers, not str` | „nelze sečíst“ | Položku seznamu vybírej číslem. První má číslo 0. |
| `x(1)` u čísla | `'int' object isn't callable` | „Zkontroluj druh hodnoty“ | x není funkce. Zkontroluj, zda jsi funkci nepřepsal proměnnou stejného jména. |
| `for i in 5` | `'int' object isn't iterable` | „Zkontroluj druh hodnoty“ | Pro opakování použij range(5). |
| `t[0] = 5` u n-tice | `doesn't support item assignment` | „Zkontroluj druh hodnoty“ | N-tici ani text nelze měnit. Použij seznam. |
| `a, b = [1]` | `need more than 1 values to unpack` | „Hodnota není přípustná“ | Vlevo je jiný počet jmen než hodnot vpravo. |
| `float("a")` | `invalid syntax for number` | „Hodnota není přípustná“ | Text není číslo. Použij desetinnou tečku. |
| `prnt("a")`, `while true:` | `name 'prnt' isn't defined` | „vytvoř proměnnou“ | Nabídnout i vestavěná jména: print, True, False, range, sleep, Pin. |
| `sleep(1)` bez importu | `name 'sleep' isn't defined` | „vytvoř proměnnou“ | Chybí import. Přidej from time import sleep. |
| `x.on()` u čísla | `'int' object has no attribute 'on'` | „Objekt  nezná…“ s prázdným místem | Doplnit typ z hlášení a poradit, že x není součástka. |

- **Hotovo když:** Každý řádek má test se skutečným textem hlášení.

### B3 · Desetinná čárka · P2
- **Problém:** Český student napíše `sleep(0,5)` a dostane radu o počtu vstupů funkce. U `x = 1,5` nepřijde žádné upozornění a vznikne n-tice.
- **Řešení:** Před spuštěním upozornit na dvě čísla oddělená čárkou v přiřazení a v `sleep`: „Pro desetinné číslo použij tečku, například 0.5.“ Nevarovat u příkazů, kde čárka patří, například `range(0,5)`.

### B4 · Syntaktické rady · P2
- `if x == 5` bez dvojtečky a s odsazeným řádkem pod ním: první rada zní „Řádek je odsazený navíc. Vrať ho na začátek řádku.“ To je špatně. Má zůstat jen rada o dvojtečce. Stejně `for i range(5):`, `def f:` a `elseif x:`.
- `if x => 5:` radí `==`. Správně: „Použij >=.“
- `print "ahoj"` nedostane v editoru žádnou radu. Správně: „Doplň závorky, print("ahoj").“
- `else if x:` a `elseif x:` mají radit `elif`. `While` a `If` mají radit malé písmeno. `moje promenna = 5` má radit podtržítko. `x++` má radit `x += 1`.
- **Hotovo když:** Každý případ má právě jednu radu a ta je správná. Obecná rada „Zkontroluj odsazení, závorky a dvojtečky“ se nepřidává vedle konkrétní.

### B5 · Zahozená česká zpráva u čidel I²C · P2
- **Problém:** Simulátor vyhodí srozumitelnou větu „I2C: na adrese 0x44 nic neodpovídá. Zkontroluj napájení, SDA, SCL a adresu.“ Student ale nahoře vidí jen „Přečti poslední řádek původního hlášení“.
- **Řešení:** V `errorHelp` rozpoznat vlastní zprávy simulátoru (`src/sim.worker.js:248`) a ukázat je přímo.

## C · Bloky a paleta

### C1 · Blok pro `except ValueError:` · P2
- **Problém:** Blok existuje jen pro `except` a `except … as …`. Nejběžnější tvar `except ValueError:` skončí jako šedý Python včetně těla.
- **Řešení:** Rozšířit blok „zachyť chybu“ o tvar bez jména. Souvisí s A3.

### C2 · „vypiš“ je schované · P2
- **Problém:** První příkaz, který začátečník potřebuje, je v nabídce **Další Python** až pod blokem „zachyť chybu“ a „vypiš jen zakončení“.
- **Řešení:** „vypiš“ dát na první místo, „vypiš a zakonči“ hned pod něj a výjimky na konec. Zvážit samostatnou skupinu **Výpis a text**.

### C3 · Název Kontejnery · P3
- Proměnné, seznamy i „zvyš o“ jsou v nabídce **Kontejnery**. Začátečník tam proměnnou nebude hledat. Návrh: **Proměnné a seznamy**. Upravit i texty Výuky a `lessonMenus.test.ts`.

### C4 · Příkazy bez bloku · P3
- `pass`, prázdné `print()` a `x *= 2` zůstávají jako šedý Python. „Nic nedělej“ (`pass`) se hodí při stavbě větví.

## D · Wiki

### D1 · Ukázky čidel I²C se po převodu na bloky nespustí · P1
- **Problém:** Hesla SHT31, BH1750, BME280, LIS3DH a VL53L0X nabízejí kód `cidlo = SHT31(I2C(0, …), 0x44)`. Jako Python projde. Kontrola bloků ale hlásí „Nejdřív vytvoř sběrnici I²C s názvem I2C(0.“ a „Zkontroluj adresu čidla SHT31.“
- **Příčina:** `src/wikiParts.ts:42–45` skládá ukázku ze šablony přímého zapojení.
- **Řešení:** Vypsat dva řádky, `i2c = I2C(0, sda=Pin(4), scl=Pin(5), freq=100000)` a `cidlo = SHT31(i2c, 0x44)`. Kontrola pojmenované sběrnice nesmí ořezávat text vnořeného volání.
- **Hotovo když:** Test projde ukázky všech součástek a u každé je `issues` i `checks` prázdné.

### D2 · Vzhled odkazů ve Výuce · P2
- **Problém:** Odkazy uvnitř vět mají ve Výuce okraj 6 × 9 px. Mezi slovy a před tečkou jsou velké mezery a řádky mají různou výšku.
- **Příčina:** Pravidlo `.courseBody button` v `src/tutorial.css:8` přebíjí `button.wikiLink` z `src/wiki.css:45`.
- **Řešení:** Přidat `.courseBody button.wikiLink{padding:0;font:inherit}` a zkontrolovat i panel nad polem (`.pinned`).

### D3 · Odkazy u skloňovaných slov · P2
- **Problém:** Automatický odkaz vznikne jen u základního tvaru. Slova jako „rezistoru“, „střídu“, „smyčky“ nebo „proměnné“ zůstanou bez odkazu. U 16 častých pojmů jde o 375 výskytů.
- **Řešení:** K pojmům přidat seznam tvarů (`forms`) a použít ho v `matcher` (`src/wikiLinks.tsx:47`). Nehádat koncovky pravidlem. Dál platí jeden odkaz na pojem v odstavci.

### D4 · Drobnosti · P3
- Otázka „Zkus si“ u 29 principů nemá odpověď. Doplnit rozbalovací „Ukázat odpověď“ jako ve Výuce.
- V panelu Zapojení je dál „Breadboard · Pole 1“ (`src/Board.tsx:955`). Wiki používá název Nepájivé pole.
- Rezistor ve Výuce nabízí odkaz „Jak díl použít v programu“, i když se v programu neobjeví. U pasivních dílů použít „Více o dílu“.

## E · Výuka a diagramy

### E1 · Opakuj 10×: ukázka neodpovídá postupu · P1
- **Problém:** Krok 1 říká, že má student dovnitř smyčky vložit „vypiš“ a `i`. Vzorové bloky i Python ale ukazují jen `for i in range(10):`. Řádek `print(i)` je až v kroku 2 s názvem „Označ konec“.
- **Příčina:** `src/lessonNotes.ts:514`. Začátek kroku `print` najde první výpis, tedy `print(i)`.
- **Řešení:** Začátek změnit na `print("Hotovo")`. Přidat test, že krok, jehož postup vkládá příkaz dovnitř, ho má i v ukázce. Ostatních sedm kroků, které končí hlavičkou s dvojtečkou, je v pořádku.

### E2 · Hrací kostka: 12 střídavých kroků · P2
- **Problém:** Zapojení má 15 kroků, z toho 12 se střídá: rezistor, LED, rezistor, LED… Totéž v menším u Světelného thereminu (fotorezistor a rezistor dvakrát).
- **Příčina:** `groupTargets` (`src/lesson.ts:35`) spojuje jen stejné díly hned za sebou.
- **Řešení:** Rozpoznat opakující se dvojici a udělat jeden krok „6× rezistor a LED“. Červené označení dalšího otvoru už funguje i uvnitř skupiny.
- **Hotovo když:** Kostka má nejvýše 4 kroky zapojení.

### E3 · Chybějící odpovědi u „Vyzkoušej“ · P2
- **Problém:** Odpověď má jen Blikající LED, Hrací kostka a Jingle Bells. Zbývajících 35 projektů položí otázku a začátečník si řešení neověří.
- **Řešení:** Doplnit krátkou odpověď ke každému „Vyzkoušej“, které se ptá. Začít úvodními projekty 34 až 38.

### E4 · Diagram programu · P2
- **Problém:** Diagram Hrací kostky má 34 rámečků a výšku přes 2 800 px. Název „Rozhodni o dalších čtyřech LED“ se v něm opakuje dvanáctkrát. Větev Ne má navíc vlastní rámeček `else:`. Rozhodnutí jsou popsaná jen „Platí podmínka?“ a kódem.
- **Řešení** (`src/Logic.tsx`):
  1. Název kroku ukázat jen jednou u první položky kroku.
  2. Rámeček `else:` nekreslit, stačí popisek „Ne“.
  3. Jednořádkové větve v úzkém panelu zobrazit na jednom řádku: „Ano → led_2.on()“ a „Ne → led_2.off()“.
  4. Podmínku přeložit, pokud je jednoduchá: „Je hod aspoň 2?“, „Je tlačítko stisknuté?“. Kód ponechat menším písmem pod ní.
  5. Šipky ↙ a ↘ použít jen tehdy, když jsou větve vedle sebe.
- **Hotovo když:** Diagram kostky se zkrátí aspoň na polovinu a žádný název se neopakuje hned pod sebou.

### E5 · Schéma velkých zapojení · P3
- LED sloupec se při 1024 × 720 přizpůsobí na 26 % a text není čitelný. Zvýraznění uzlu a výpis vpravo pomáhají. Návrh: deset stejných větví sbalit do jedné s popiskem „10× stejně“ a možností rozbalit.

---

## Stav úkolů z prvního auditu

| Úkol | Stav | Poznámka |
| --- | --- | --- |
| K1 řetězené porovnání | Hotovo | |
| K2 přepočet ADC | Hotovo | Zbytečné závorky, A6 |
| K3 `not` | Hotovo | |
| K4 závorky, prázdné řádky, úpravy textu | Částečně | Závorky a řádky hotové, zamykání bloků A4 |
| K5 `elif` a `else` | Částečně | Falešné chyby A3, úprava podmínky A4 |
| K6 komentáře a zápis bez mezer | Částečně | A5 |
| K7 importy | Hotovo | Okrajový případ A6 |
| E1 tabulka výjimek | Částečně | B1, B2, B5 |
| E2 globální proměnná | Hotovo | Jméno proměnné někdy chybí, B2 |
| E3 syntaktické rady | Částečně | B4 |
| E4 chyby z Pica | V kódu hotovo | Na desce neověřeno |
| E5 chyba na bloku | Hotovo | Červený rámeček a značka ověřeny v prohlížeči |
| E6 čitelný výpis | Hotovo | |
| E7 kontroly pinů | Hotovo | Všechny čtyři vstupy hlásí radu |
| E8 názvy a smyčky | Hotovo | Přejmenování je ruční, stačí to |
| E9 vlastní dialogy | Částečně | Jen před spuštěním na Picu, P3 |
| N1 prázdné nabídky | Hotovo | Tlačítka pro import ověřena v prohlížeči |
| N2 vestavěná LED | Hotovo | |
| N3 položka seznamu, sniž o | Hotovo s chybou | A1 |
| N4 další příkazy | Téměř hotovo | C1, C4 |
| N5 paleta | Téměř hotovo | C2, C3 |
| W1 prokliky | Hotovo | Zpět vrací i do Výuky. Vylepšit D2, D3 |
| W2 součástky v programu | Hotovo s chybou | D1 |
| W3 pojmy | Hotovo | 122 pojmů |
| W4 principy | Hotovo | Chybí odpovědi, D4 |
| W5 texty bloků | Hotovo | Každý blok má vysvětlení i příklad |
| W6 věcné opravy | Hotovo | Při čtení principů, pojmů a účelu součástek jsem nenašel věcnou chybu |
| W7 hledání | Hotovo | Ověřeno testy a čtením kódu, ne ručně |
| V1 opakované odstavce | Hotovo | |
| V2 seskupení | Částečně | E2 |
| V3 struktura kroku | Hotovo | Chyba jen v E1 |
| V4 kontrola kódu | Hotovo | |
| V5 úvodní řada | Hotovo | |
| V6 pojmy a importy | Hotovo | |
| D1 diagram programu | Částečně | E4 |
| D2 schéma | Hotovo | Velká zapojení E5 |

## Doporučené pořadí

1. **A1, A2, A3, B1, D1, E1.** Malé změny s velkým dopadem.
2. **A4.** Nejdřív automatické sestavení bloků u projektů bez šipek.
3. **B2 až B5, C1, C2, A5.**
4. **E2 až E4, D2, D3.**
5. Úkoly P3.
6. Zkouška na fyzickém Picu a školním Chromebooku, nejlépe se dvěma nebo třemi studenty na úvodní řadě 34 až 38.
