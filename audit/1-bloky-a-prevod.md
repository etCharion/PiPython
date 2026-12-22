# Audit bloků a převodu Python ↔ bloky (b(M)acke the Pi)

Rozsah: src/python.ts, src/flow.ts, src/values.ts, src/shapes.ts, src/reconcile.ts, napojení v src/Blocks.tsx a src/main.tsx.
Metoda: čtení kódu a dočasné vitest testy (`src/.test-audit-blocks.test.ts`, po auditu smazán). Testy volaly stejné API jako `src/flow.test.ts`: `restore(w, {code})`, `compile(w, main)`, `matchLine`, `state`, `codeOf`, `imports`, `checks`, `reconcile`. Round trip Python → bloky → Python jsem zkoušel na zhruba 100 programech, jaké píše začátečník.

Celkově: převod je robustní. Nic nespadlo a ruční kód se nikdy neztratil, neznámé řádky zůstávají jako blok „Python @“. Skutečné chyby se týkají **závorkování binárních výrazů**, šablony **přepočtu ADC** a toho, že **Vedle sebe přejde do režimu jen pro čtení**, jakmile se text liší od kódu vygenerovaného z bloků.

---

## 1. Řetězené porovnání změní význam programu
**Závažnost:** vysoká
**Důkaz:** `src/values.ts` (`codeOf`, větev `s.op === 'binary'`):
```ts
const v = read('a0') + ' ' + name + ' ' + read('a1')
return (b.getParent() as any)?.shape?.op === 'binary' ? '(' + v + ')' : v
```
Lezer načte `0 < x < 10` jako vnořený BinaryExpression a `expression()` z něj udělá dva binární bloky. Při generování se vnitřní blok uzavře do závorek.
- Vstup `if 0 < x < 10:` → výstup `if (0 < x) < 10:`. Výraz `(0 < x) < 10` je vždy True, protože True/False < 10.
- Vstup `if a == b == 1:` → výstup `if (a == b) == 1:`. Jiná sémantika.

Kód se přepíše při první úpravě kteréhokoli bloku: `Blocks.tsx` ~ř. 241 (`save ? syncImports(w, main) : compile(w, main)`) uloží celý program znovu vygenerovaný z bloků.
**Dopad na studenta:** Zápis rozsahu `0 < x < 10` je u čidel častý. Program se po přetažení libovolného bloku tiše rozbije a podmínka platí pořád. Začátečník chybu nenajde.
**Navržené řešení:** V `expression()` u porovnávacích operátorů (`< > <= >= == != in is`) rozpoznat, že levá strana je také porovnání. Celý řetěz potom ponechat jako text ve slotu (`return null`), nebo vytvořit jeden blok „řetěz porovnání“. Druhou možností je v `codeOf` nezávorkovat porovnání vnořené v porovnání, jen pokud vzniklo z řetězu. Jednodušší a bezpečnější je první varianta.
**Hotovo když:** `restore`+`compile` na `x = 5\nif 0 < x < 10:\n    print(x)` a na `if a == b == 1:` vrátí přesně vstup. Přidat test do `src/flow.test.ts` (it.each s oběma programy, kontrola `compile(...).code === code`, i po uložení a načtení layoutu v2).

## 2. Blok „převeď z 0–65535“ (map) generuje chybnou prioritu operátorů
**Závažnost:** vysoká
**Důkaz:** `src/python.ts`, definice `add('map', …, '@ = int(@ * @ / 65535)', …)`. Šablona nevkládá závorky kolem vstupů.
- `state('map', ['v', 'a + b', '100'])` → `v = int(a + b * 100 / 65535)`. Správně má být `int((a + b) * 100 / 65535)`.
- `state('map', ['v', 'x', '50 + 50'])` → `v = int(x * 50 + 50 / 65535)`.

Slot je typu Number a binární blok má výstup Number, proto se do něj dá přetáhnout bez varování. Bloky `percent` a `servoAngle` vstup závorkují správně (`round((@) * 65535 / 100)`, `18.2 * (@)`).
**Dopad na studenta:** Do přepočtu student přirozeně vloží výraz, například rozdíl měření nebo součet. Výsledek nedává smysl a příčina není vidět.
**Navržené řešení:** Šablonu změnit na `'@ = int((@) * (@) / 65535)'`. Kvůli zpětné kompatibilitě musí `matchLine` rozpoznat starou i novou podobu: přidat alias regexu, nebo v `matchLine` zkusit obě šablony. Alternativou je v `codeOf` obecně závorkovat binární podvýraz vložený do šablony, kde vedle `@` stojí operátor. Stejně prověřit všechny šablony v `python.ts`, které obsahují `@` sousedící s operátorem `* / + -`.
**Hotovo když:** `codeOf(state('map',['v','a + b','100']))` vrátí výraz se závorkami a starší projekt s `int(x * 100 / 65535)` se stále načte jako blok map. Testy do `src/core.test.ts` nebo `flow.test.ts`.

## 3. Ruční úprava Pythonu u běžného kódu zamkne bloky (Vedle sebe → jen pro čtení)
**Závažnost:** střední až vysoká, týká se každodenní práce
**Důkaz:** `src/reconcile.ts` vrací `pending`, pokud `compile(...).code !== code`. `src/main.tsx` ř. 298–303 (`text()`) při pending přepne do Vedle sebe a bloky jsou dočasně jen pro čtení. Výsledek testu: v layoutu vytvořeném z kódu jsem změnil jen `print(x)` na `print(1, x)`.
- `y = 1\nprint(y)` → OK
- `a = 1\nb = 2\nx = a + b * 2\nprint(x)` → **PENDING**, protože bloky generují `a + (b * 2)`
- `x = 1\n\nprint(x)` → **PENDING**, protože bloky prázdný řádek nevygenerují
- `x = 5\nif 0 < x < 10: …` → **PENDING**

Totéž platí pro `"Ahoj " + jmeno + "!"` (bloky vytvoří `("Ahoj " + jmeno) + "!"`), `a - b - c`, `a * b + c`, `if a + 1 > 10` a `if a == 1 and b == 2 or a == 3` (→ `((a == 1) and (b == 2)) or (a == 3)`).
Navíc i u „čistého“ kódu: přidání řádku **do těla if** (`addInBody`) a přidání prázdného řádku vrací PENDING. Přidání řádku za konec programu, změna čísla, smazání řádku a komentář na konci řádku fungují.
**Dopad na studenta:** Student napíše v Pythonu úplně normální výraz nebo odsadí kód prázdným řádkem. Každá další úprava pak zamkne bloky a nabídne „Vrátit původní Python“ nebo „Nové rozložení“, které zahodí šipky a odložené bloky. To působí jako chyba aplikace.
**Navržené řešení:**
1. V `codeOf` u binárních výrazů závorkovat podle priority, ne vždy. Potřebná je tabulka priorit Pythonu: `or < and < not < porovnání < | < ^ < & < << >> < + - < * / // % < unární < **`. Závorky přidat jen tam, kde vnitřní operátor má nižší prioritu, nebo kde má stejnou prioritu a stojí na pravé straně levě asociativního operátoru (u `**` naopak). Pak `a + b * c`, `a - b - c` a `"A" + j + "!"` projdou beze změny a `a - (b - c)` zůstane správně.
2. Totéž v `testCode` (`src/shapes.ts`): závorky kolem podmínek and/or přidávat jen tehdy, když je to potřeba.
3. V `reconcile`/`compile` tolerovat prázdné řádky. Například `compile` zachová počet prázdných řádků uložený v datech bloku (`data.blank`), nebo `reconcile` porovnává texty po normalizaci prázdných řádků a skutečný text ponechá od studenta.
4. V `patch()` podporovat vložení řádku na konec těla složeného bloku podle odsazení: řádek s větším odsazením než následující řádek se připojí do těla bloku.

**Hotovo když:** Programy výše (e1–e8 a strconcat v sekci Příloha) projdou `restore`→`compile` beze změny textu. `reconcile` vrátí OK pro změnu `print` v programu s `a + b * 2` a s prázdným řádkem. Test do `src/flow.test.ts` (round trip) a nový test `reconcile` (přidání řádku do těla if, přidání prázdného řádku).

## 4. Komentář na konci řádku nebo chybějící mezery promění celý blok a jeho tělo v „Python @“
**Závažnost:** střední
**Důkaz:** Regexy v `add()` (`src/python.ts`) jsou kotvené `^…$` a vyžadují přesný tvar se standardními mezerami. Výsledky `matchLine`:
- `if x > 5:  # komentar` → raw. Celé tělo pak také skončí jako raw s odsazením (`flow.ts` restore: `if (leading > indent && !prev.getInput('body')) entry = state('raw', …)`). Test `ifcomment`: 3× `pi_raw`.
- `while True:  # navzdy` → raw a tělo raw
- `print(x)  # vypis` → raw
- `x=5`, `x  =  5` → raw (`defs.set.regex = /^([A-Za-z_]\w*) = (.+)$/`)
- `if(x>1):`, `while(x):`, `print ("a")` → raw a u if/while i celé tělo

Opak se stane u `x = 5  # c`: vznikne blok set s hodnotou `5  # c`, komentář tedy skončí uvnitř políčka.
**Dopad na studenta:** Začátečníci píšou `x=5` a `if(x>1):` velmi často a komentáře na konci řádku jsou v učebnicích běžné. Po přepnutí do bloků uvidí šedé řádky Pythonu místo bloků „pokud“ a „opakuj“. Ztratí vizuální strukturu, kterou se mají naučit.
**Navržené řešení:** V `restore` před `matchLine` oddělit koncový komentář pomocí Lezeru (uzel `Comment` na řádku) a uložit ho do dat bloku (`data.comment`). V `compile` ho vrátit za vygenerovaný řádek, nebo vytvořit samostatný blok komentáře nad řádkem. Výchozí tvar musí zůstat zachovaný. Pro `x=5` a `if(x>1):` normalizovat řádek přes Lezer: rozpoznat AssignStatement nebo IfStatement a sestavit blok z podstromů. Původní spelling uložit, aby round trip zůstal přesný, případně studenta upozornit „Python byl upraven na standardní tvar“.
**Hotovo když:** `if x > 5:  # komentar\n    print(x)` dá blok `pi_if` s `pi_print` v těle a vrátí stejný text. `x=5` dá blok `pi_set`. Testy do `src/flow.test.ts`.

## 5. `elif` se po načtení z Pythonu nestane větví bloku „pokud“ a lze ho odtrhnout
**Závažnost:** střední
**Důkaz:** `src/flow.ts` restore převádí do větve jen `else:` hned za `if` (`kind(prev)==='if' && text==='else:'`). Pro `elif` větev chybí, takže vznikne samostatný blok `pi_elif` a za ním případně samostatný `pi_else`. Program `if x == 1 … elif x == 2 … else …` dal typy `pi_if, pi_elif, pi_else`. Když jsem mezi `if` a `elif` vložil `print("mezi")`, `compile` vygeneroval neplatný Python a jediná zpráva byla `checks`: „Chyba syntaxe na řádku 5“. `compile().issues` zůstalo prázdné. Stejně se chová `else:` za `for`/`while` a za řetězem elif (samostatný `pi_else`).
**Dopad na studenta:** Bloky vypadají jinak než při skládání v blocích, kde se používá „+ větev“. Rozdělení řetězu vede k obecné syntaktické chybě bez odkazu na blok.
**Navržené řešení:** V `restore` při `elif …:` na úrovni `if` rozšířit `form.terms` předchozího `pi_if` (`loadExtraState({...terms:[...terms,0]})`), podmínku vložit do `elif{n}` a tělo do `elifBody{n}`. `else:` za elif převést do `elseBody`. V `compile` přidat issue s ID bloku pro samostatný `pi_elif`/`pi_else`/`except`, pokud mu nepředchází odpovídající blok: „Blok jinak pokud musí následovat hned po bloku pokud.“
**Hotovo když:** Načtený řetěz if/elif/else nevytvoří žádný `pi_elif` ani `pi_else`, round trip je přesný a test v `flow.test.ts` ověří, že `w.getBlocksByType('pi_elif').length === 0`. Odtržený `pi_elif` vytvoří srozumitelné issue.

## 6. Chybí bloky pro běžné začátečnické příkazy (padají do „Python @“)
**Závažnost:** střední, souvisí s otázkou 2 auditu
**Důkaz:** Round trip prošel, ale bloky jsou raw: `x -= 1`, `x *= 2`, `seznam[0] = 5`, `seznam[i] = 7`, `barvy["b"] = 3`, `del seznam[0]`, `a, b = b, a`, `x, y = bod`, `pass`, `return` bez hodnoty, `except ValueError:` a `except OSError as e:` včetně těla, `print("a", end="")`, `seznam.sort()`, `seznam.pop()`, `import time` (`state('module')` záměrně vrací raw, `values.ts` `if (id === 'module') return state('raw', …)`), `time.sleep(1)` a docstring. Víceřádkové volání `print(\n 1,\n 2,\n)` dalo 4 samostatné raw bloky, které jdou rozdělit přetažením.
**Dopad na studenta:** „sniž o“, „nastav prvek seznamu“ a „pass“ jsou základní kroky výuky. Šedý blok „Python“ nevysvětluje, co dělá, a nemá nápovědu.
**Navržené řešení:** Přidat bloky (blok + Python + nápověda + test podle AGENTS.md):
- `increase` rozšířit o rozbalovací operátor `+= -= *= /=` (a „sniž o“)
- `setItem`: `@[@] = @`
- `del`
- `pass` jako blok „nic nedělej“
- `return` s nepovinnou hodnotou
- `except` s volitelným typem a `as` v bloku try (pole v `tryShape`)
- `end=` v bloku vypiš (vedle `sep`)
- metody seznamu (`pop`, `sort`, `remove`, `insert`)

Víceřádkový příkaz, který neumíme rozložit, převést na jeden raw blok s celým textem. `restore` už má mechanismus `multiline`, stačí ho použít jako záložní cestu pro libovolný víceřádkový uzel.
**Hotovo když:** Každý uvedený řádek dá ne-raw blok a přesný round trip (it.each v `flow.test.ts`). Víceřádkový print dá jediný blok.

## 7. Prázdné řádky a tabulátory se při převodu tiše zahodí nebo změní
**Závažnost:** nízká až střední, ve spojení s bodem 3 střední
**Důkaz:**
- `x = 1\n\n\nprint(x)\n\nprint(2)` → `x = 1\nprint(x)\nprint(2)`
- prázdný řádek uvnitř funkce zmizí
- `if True:\n\tprint(1)` → odsazení 4 mezerami
- odsazení 2 mezerami → 4 mezery

Restore: `if (!s.trim()) return`. Compile odsazuje vždy `'    '.repeat(level)`.
**Dopad na studenta:** Úprava formátování v Pythonu se při každé úpravě bloku ztratí. Převod tabulátorů na mezery je spíš užitečný, ale student by o něm měl vědět.
**Navržené řešení:** Ukládat počet prázdných řádků před blokem do `data` bloku a v `compile` je vracet. Normalizaci odsazení ponechat, ale při převodu zobrazit jednorázové upozornění „Odsazení bylo sjednoceno na 4 mezery.“
**Hotovo když:** Program s prázdnými řádky projde round tripem přesně (test v `flow.test.ts`).

## 8. Blok „prvek [ ]“: přetažený výraz se nezávorkuje
**Závažnost:** nízká, týká se jen ručního skládání
**Důkaz:** `values.ts` `codeOf`: `if (s.op === 'item') return read('a0') + '[' + read('a1') + ']'`. Do prvního vstupu bloku `seznam[0]` jsem přetáhl blok `a + b` a výsledek byl `v = a + b[0]`, správně `(a + b)[0]`. Stejné riziko mají metody, kde se před `.` vkládá výraz. `get` závorkuje správně.
**Dopad na studenta:** Vygenerovaný Python neodpovídá tomu, co je v blocích vidět.
**Navržené řešení:** Pokud je `a0` binární výraz (nebo jakýkoli `pi_value` s op `binary`/`builtin not`), uzavřít ho do závorek. Lepší je to řešit součástí obecného závorkování podle priority z bodu 3 (subscript má nejvyšší prioritu).
**Hotovo když:** Test sestaví item s binárním výrazem v a0 a `codeOf` vrátí `(a + b)[0]`.

## 9. Automatické importy reagují na text v řetězcích a komentářích a na vlastní funkce
**Závažnost:** nízká až střední
**Důkaz:** `python.ts` `imports()` používá regex `new RegExp('(?<![.\\w])' + name + '\\(')` nad celým kódem:
- `print("sleep(1)")` → `from time import sleep`
- `# sleep(1)` → `from time import sleep`
- `def schedule(x): … schedule(1)` → `from pie_events import schedule`. Na desce bez `pie_events.py` vznikne ImportError.
- `def choice(a): …` → `from random import choice`
- `from time import (sleep)` → nerozpoznáno jako explicitní import, přidá se duplicitní `from time import sleep`

**Dopad na studenta:** Program, který funguje v simulaci, může na Pico spadnout na chybějícím modulu, nebo student dostane nepochopitelný import navíc.
**Navržené řešení:** Hledat volání přes Lezer (uzly `CallExpression`, jejichž callee je `VariableName`), řetězce a komentáře přeskočit. Vynechat jména definovaná v programu (`def name`, `name =` na nejvyšší úrovni). Explicitní importy parsovat přes Lezer (`ImportStatement`) včetně závorek a `as`.
**Hotovo když:** Pět vstupů výše vrátí `[]` (u závorkového importu bez duplicity). Test do `src/core.test.ts`.

## 10. `checks()` nekontroluje některé časté hardwarové chyby
**Závažnost:** nízká až střední, týká se fyzické desky
**Důkaz:** `python.ts` `checks()` sleduje jen řádky `^(\w+)\s*=\s*(?:Pin|ADC|PWM|TM1637)\(`.
- `i2c = I2C(0, sda=Pin(4), scl=Pin(5))` + `led = Pin(4, Pin.OUT)` → `[]`. Kolize s I²C se nehlásí.
- `led = Pin(25, Pin.OUT)` → `[]`. Na Pico W je GP25 interně připojený k Wi-Fi čipu a vestavěná LED je `Pin("LED")`. Studenti tento řádek často kopírují z návodů pro Pico bez W. Že na desce LED nebude svítit, je pravděpodobné, na fyzické desce jsem to neověřoval.
- `led = Pin(30, Pin.OUT)` → `[]`. Neexistující GPIO.
- `a = PWM(Pin(0))` + `b = PWM(Pin(16))` → `[]`. Sdílejí stejný kanál PWM 0A a změna jednoho ovlivní druhý.
- Kolize se součástkami z kitu (LedBar, Stepper, …) a s piny uvnitř funkcí se nekontroluje.

**Dopad na studenta:** Zapojení funguje v simulaci, ale ne na desce, a student nedostane žádnou radu.
**Navržené řešení:** Sbírat piny ze všech definic komponent (I2C sda/scl, kit, TM1637) a hlásit kolize. Upozornit na GP23–25 a 29 a čísla > 28: „Na Pico W ovládá vestavěnou LED Pin("LED").“ Volitelně přidat radu u PWM na pinech se stejným řezem nebo kanálem (n a n+16).
**Hotovo když:** Čtyři vstupy výše vrátí srozumitelnou českou zprávu. Test do `src/core.test.ts`.

## 11. Drobnosti v rozpoznávání řádků
**Závažnost:** nízká
- `x = y = 0` → blok set `x` s hodnotou `y = 0`. Jméno `y` se neobjeví v Moje názvy.
- `x = 1; y = 2` → set `x` s hodnotou `1; y = 2`.

Obojí by mělo jít jako raw (`python.ts` `defs.set.regex`). Řešení: v `matchLine` pro `set` ověřit přes Lezer, že řádek je jeden AssignStatement s jedním cílem. Hotovo když oba řádky dají `raw` a round trip zůstane přesný.

- Typová kontrola: blok `str()` (výstup String) nejde vložit do druhého vstupu „zvyš o“ (slot Number), takže legitimní `text += str(x)` nejde složit z bloků. Řešení: druhý slot `increase` nastavit na Any. Ostatní kontroly typů (`setCheck`) legitimní zapojení neblokují. Proměnné, volání, prvky seznamu a min/max mají výstup bez typu, Boolean vstupy přijímají i Number a String vstupy v katalogu nejsou.
- Kosmetika generovaného kódu: podmínky z „+“ v bloku pokud dávají `(a) and (b)`. Nadbytečné závorky zhoršují čitelnost Pythonu, ze kterého se student učí. Řeší to bod 3.

---

## Co funguje dobře (ověřeno testy)
Přesný round trip včetně uložení a načtení layoutu v2 prošel u těchto programů: vnořené if/else, if/elif/else, while True s break, while s podmínkou a continue, for přes seznam, `range` s 1–3 argumenty, vnořené for s if a správným dedentem, funkce s výchozím parametrem a návratem, volání s pojmenovaným argumentem (`prevod(20, minimum=5)`), global, f-stringy, `(a + b) * c`, `a - (b - c)`, unární minus, `**`, `in` a `not in`, `and`/`or`/`not`, ternární výraz, lambda, list comprehension, víceřádkový seznam s koncovou čárkou, slovník a n-tice, `print(…, sep=…)`, try/except/finally, `x += 1` a Pico programy s Pin, ADC a PWM. Třídy a neznámé konstrukce zůstanou celé jako raw a nic se neztratí. U `2 ** 3 ** 2` vzniknou závorky na správné straně.

## Příloha – vstupy, které změní text při převodu (k použití v testech)
```
x = a + b * c                    → x = a + (b * c)
x = a * b + c                    → x = (a * b) + c
x = a - b - c                    → x = (a - b) - c
x = 2 ** 3 ** 2                  → x = 2 ** (3 ** 2)
if a + 1 > 10:                   → if (a + 1) > 10:
if a == 1 and b == 2 or a == 3:  → if ((a == 1) and (b == 2)) or (a == 3):
if 0 < x < 10:                   → if (0 < x) < 10:      ← změna významu
if a == b == 1:                  → if (a == b) == 1:     ← změna významu
x = a / b // 2 % 3               → x = ((a / b) // 2) % 3
print("Ahoj " + jmeno + "!")     → print(("Ahoj " + jmeno) + "!")
prázdné řádky                    → odstraněny
tab / 2 mezery                   → 4 mezery
```
