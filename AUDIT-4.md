# Čtvrtý audit b(M)acke the Pi · 22. 12. 2026

Nezávislá kontrola commitu `66b9689`. Zkoušel jsem místní sestavení v `dist` v Google Chromu na Windows 11, skutečný simulační worker a pro M1 a M2 také veřejný web. Kód aplikace se při auditu neměnil.

> **Stav po opravách, 22. 12. 2026:** Nálezy M1 až M18 jsou opravené v pracovní kopii, text níže popisuje stav před nimi. Testy jsou v `src/multiline.test.ts`, `src/audit4.test.ts` a na konci `journey.mjs`. U M15 lze blok klávesnicí najít a vložit, přesouvat ho klávesnicí zatím nejde.

## Odpovědi na pět otázek

| Otázka | Stav | Shrnutí |
| --- | --- | --- |
| 1. Fungují bloky? | Ano, s jednou vážnou chybou | Běžné programy projdou převodem beze změny. Příkaz `return` rozepsaný na více řádků se ale po úpravě libovolného bloku může přeházet (M1). Víceřádková podmínka s `else` přestane jít spustit (M2). |
| 2. Pomáhá diagnostika? | Většinou ano | Řádek a rada v terminálu a v Chybách se shodují. Nepravdivá rada zůstává u neukončeného textu (M7), u rozbalení do proměnných (M8) a u několika překlepů (M11). Krokování neukazuje proměnné funkce (M3). |
| 3. Dá se napsat, co začátečník potřebuje? | Ano | Podmínky, smyčky, funkce, seznamy, text, náhoda i součástky v paletě jsou. Hledání nezná několik běžných slov (M14). |
| 4. Je wiki správná a propojená? | Ano, s jednou chybou | Návod na bod zastavení posílá na místo, kde klik nic neudělá (M10). |
| 5. Jsou návody dobré? | Ano | V textech, programech a zapojení všech 38 ukázek jsem nenašel věcnou chybu. |

**Pořadí oprav:** nejdřív M1 a M2, mají společnou příčinu. Potom M4, protože se týká každého, kdo píše v Pythonu, a M3. Dále M5 a M6 (shoda simulace s Picem), M7 až M11 a nakonec P3.

## Nálezy

P1 = chybný výsledek nebo ztráta práce, P2 = mate začátečníka, P3 = drobnost.

### M1 · Víceřádkový `return` se po úpravě bloku přehází · P1

```python
x = 5
def body():
    return [
  1,
  2,
]
print(body(), x)
```

- **Kroky:** otevřít jako `.py`, spustit (`[1, 2] 5`), v bloku změnit 5 na 6, spustit znovu.
- **Skutečnost:** Python se přepíše na `1,` / `2,` / `return [` / `]`. Program vypíše `[] 6`, bez chyby a bez varování.
- **Očekávání:** `[1, 2] 6` a nedotčený text funkce.
- Víceřádkový text (`return """a`, prázdný řádek, `  b"""`) a slovník v `return` skončí po úpravě chybou syntaxe. Přehází se i `return (x +` a `raise ValueError(`, když další řádek začíná blíž k okraji než příkaz.
- **Ověřeno:** text a slovník místně přetažením nesouvisejícího bloku „vypiš“, text a seznam na veřejném webu změnou čísla. Zpět původní Python vrátí. Pokračovací řádky odsazené aspoň jako příkaz se nepřehází.
- **Příčina:** `restore` v `src/flow.ts` (přibližně řádky 535–620) skládá do jednoho celku jen víceřádková přiřazení a výrazy. U ostatních příkazů bere každý řádek zvlášť a zařadí ho podle odsazení.
- **Oprava:** každý příkaz přes více řádků, který neumíme rozložit, převést na jeden blok „Python“ s celým textem. Navíc po sestavení porovnat výsledek s původním kódem a při rozdílu Python nepřepisovat.
- **Hotovo když:** všechny uvedené vstupy přežijí změnu jiného bloku beze změny textu.

### M2 · Víceřádková podmínka s `else` po úpravě bloku nejde spustit · P2

```python
x = 5
if (x > 3 and
        x < 10):
    print("ano")
else:
    print("ne")
```

- **Skutečnost:** po otevření program běží, jen svítí „Zkontroluj bloky“. Po jakékoli úpravě bloku simulace místo spuštění napíše „Blok jinak patří za podmínku, smyčku nebo větev except.“ Python je přitom beze změny a správný. Podle kódu stejná kontrola zastaví i nahrání na Pico.
- Stejnou výtku dostane `if … and \`, `while (…` s `else`, víceřádkové `elif` a `except (A,` / `B):` s `else`. U `elif (x == 5 or` / `x == 6):` navíc Chyby tvrdí „Výsledek porovnání se zahodí“.
- **Ověřeno:** místně přetažením bloku, na veřejném webu změnou čísla.
- **Příčina:** hlavička se v `src/flow.ts` pozná jen na jednom řádku. Falešnou výtku porovnání dává `codeWarnings` v `src/diagnostics.ts`, které čte řádky odděleně.
- **Oprava:** hlavičku spojit podle stromu Lezeru do jednoho bloku i s větvemi, případně nehlásit chybu větve, když je Python sám v pořádku.
- **Hotovo když:** všech pět zápisů jde po úpravě jiného bloku spustit.

### M3 · Krokování ve funkci neukazuje její proměnné, někdy ukáže cizí hodnotu · P2

```python
x = 100
def pricti(x):
    x = x + 1
    return x
print(pricti(3))
```

- **Kroky:** tlačítkem Krok dojít na `return x`, otevřít Proměnné.
- **Skutečnost:** panel píše „V programu x = 100“ a stejné číslo 100 svítí u bloku `x = x + 1` uvnitř funkce. Správně je tam 4. U `def f(a):` s proměnnými `b` a `c` chybějí všechny tři.
- **Očekávání:** nadpis „Ve funkci“ a hodnoty parametrů. Nadpis v `src/Monitor.tsx:9` existuje, ale nikdy se neukáže.
- **Příčina:** `src/python.ts:34–48` předává `locals()`. V MicroPythonu tato funkce uvnitř funkce vrací globální proměnné (ověřeno výpisem ve workeru).
- **Oprava:** jména parametrů a místních proměnných zjistit z Lezeru a do `_step` předávat jejich hodnoty. Dokud to nejde, uvnitř funkce raději neukazovat u stejného jména nic.
- **Hotovo když:** u `return x` je vidět `x = 4`.

### M4 · Editor sám odsadí o dvě mezery a pak to vytkne · P2

- **Kroky:** nový projekt, Python, napsat `if x > 2:`, Enter, `print("ano")`.
- **Skutečnost:** Enter vloží dvě mezery. Chyby hned ukážou „Pro každou úroveň v blocích používej čtyři mezery místo tabulátoru nebo jiného počtu mezer.“ Student přitom odsazení nepsal. Klávesa Tab neodsadí, ale odejde z editoru.
- **Kde:** `src/Editor.tsx:70–87`, chybí nastavení jednotky odsazení. Radu dává `src/diagnostics.ts:182`.
- **Oprava:** přidat `indentUnit.of('    ')` z `@codemirror/language`.
- **Hotovo když:** program napsaný jen s Enterem nemá v Chybách nic.

### M5 · Simulace přijme hodnoty, které Pico odmítne · P2

| Vstup | Simulace | MicroPython |
| --- | --- | --- |
| `sleep_ms(100 / 2)` | proběhne | TypeError, potřebuje celé číslo |
| `displej.number(21.5)`, `displej.temperature(21.5)` | proběhne | ValueError |
| `displej.show("12:30")`, `displej.show("ŽÁK")` | proběhne | ValueError, neznámý znak |
| `displej.show(25)`, `displej.brightness(9)` | proběhne | TypeError, ValueError |
| `led.duty_u16(65535 / 2)`, `led.freq(440.5)` | proběhne | podle zdrojů MicroPythonu TypeError |

- První čtyři řádky jsem ověřil ve skutečném MicroPythonu (WebAssembly) s modulem `time` a se souborem `public/tm1637.py`, poslední řádek ne. Dělení dá v Pythonu vždy desetinné číslo a jde složit i z bloků.
- Rada k této chybě navíc nesedí. `randint(1, 6 / 2)` dostane „Číslo v uvozovkách je text“, přitom žádné uvozovky v programu nejsou.
- **Kde:** `_sleep_ms`, `PWM` a `TM1637` v `src/sim.worker.js:105`, `:167` a `:187`, rada v `errorHelp` v `src/trace.ts`.
- **Oprava:** v náhradních třídách kontrolovat celé číslo a znaky stejně jako skutečná knihovna. Pro „can't convert float to int“ radit `int(…)` nebo `//`.
- **Hotovo když:** každý řádek tabulky skončí v simulaci chybou s použitelnou radou.

### M6 · `sleep("1")` simulaci zasekne · P2

- **Vstup:** `from time import sleep` / `print("start")` / `sleep("1")` / `print("konec")`
- **Skutečnost:** po pěti sekundách je v terminálu jen `start`, stav zůstává „Běží“, žádná chyba. Pomůže až Zastavit.
- **Očekávání:** rada převést text na číslo.
- **Příčina:** text se bez kontroly dostane do čekání, `src/sim.worker.js:31` a `:105`.
- **Hotovo když:** vstup skončí chybou na řádku 3.

### M7 · Neukončený text s mezerou dostane nepravdivou radu · P2

| Vstup | Skutečnost |
| --- | --- |
| `print("Ahoj svete)` | „Text napiš do uvozovek, například print("Ahoj").“ |
| `print("dobry den'')`, `print('It's Eva')` | „Mezi hodnotami chybí čárka.“ |

- **Očekávání:** „Ukonči text stejnou uvozovkou, jakou začíná.“ Tak už správně radí jednoslovné `print("ahoj)`.
- **Kde:** `src/diagnostics.ts:67–77`. Kontrola dvou hodnot vedle sebe běží dřív než kontrola uvozovek.
- **Hotovo když:** všechny tři vstupy mají očekávanou radu.

### M8 · Falešná výtka „přidej global“ · P2

- **Vstup:** `a = 1` / `def f():` / `    a, b = 1, 2` / `    a = a + 1` / `    return a` / `print(f())`
- **Skutečnost:** program správně vypíše 2, Chyby přesto radí přidat „globální a“. Kdo poslechne, přepíše si vnější proměnnou.
- **Příčina:** `codeWarnings` v `src/diagnostics.ts` nezná jména z rozbalení. Stejně dopadne parametr s typem (`def f(x: int):`) a jméno z `except ValueError as e:`.
- **Hotovo když:** žádný z těchto zápisů nemá varování.

### M9 · Chybějící závorky u čtení projdou bez upozornění · P2

- **Vstupy:** `if b.value == 0:` (nikdy neplatí), `x = b.value`, `pozdrav` místo `pozdrav()`, `led.value = 1`.
- **Skutečnost:** program skončí bez chyby, tlačítko nereaguje nebo se funkce nespustí, Chyby píšou „Bez zjištěných chyb“. U `led.on` bez závorek přitom rada existuje.
- **Kde:** seznam příkazů v `codeWarnings`, `src/diagnostics.ts`.
- **Hotovo když:** všechny čtyři vstupy dostanou radu doplnit závorky.

### M10 · Wiki posílá pro bod zastavení na nesprávné místo · P2

- **Vstup:** Principy, ladění: „Klikni na číslo druhého řádku a spusť simulaci. Bod zastaví program před příkazem.“
- **Skutečnost:** klik na číslo nic neudělá a program doběhne. Bod vznikne jen klikem do úzkého sloupce vlevo od čísel.
- **Kde:** `src/wikiBasics.ts:151`, sloupec `stopGutter` v `src/Editor.tsx`.
- **Oprava:** přijmout klik i na číslo řádku, nebo opravit větu.

### M11 · Rady, které vedou jinam · P2

| Vstup | Skutečnost | Očekávání |
| --- | --- | --- |
| `import machine from Pin` | „Napiš from Pin import machine.“ | `from machine import Pin` |
| `d = {"a" 1}` | „Mezi hodnotami chybí čárka.“ | chybí dvojtečka |
| `function f():`, `repeat 5:` | „Dvojtečka patří jen na konec hlavičky“ | použij `def`, `for` |
| `int x = 5` | navrhne `int(5)` | typ se nepíše, stačí `x = 5` |
| `else print("b")` | „Větev else podmínku nemá“ | chybí dvojtečka |
| `for i in range("5"):` | chyba na řádku 2 | řádek 1 |

- **Kde:** `syntaxAdvice` v `src/diagnostics.ts` (prohozený import na řádku 27) a řádek chyby v `src/trace.ts`.

### Drobnosti · P3

- **M12 · Tiché logické chyby.** `while i < 3:` s `i = i + 1` až za smyčkou dostane radu přidat čekání, ne že se `i` v těle nemění. `if x == 1 or 2:` a `x =+ 1` projdou bez upozornění.
- **M13 · Vlastní konec a vlastní chyba.** `sys.exit()` se ukáže jako chyba. U `raise ValueError("moje chyba")` se v české radě ztratí text studenta.
- **M14 · Hledání bloků.** Nic nenajde `modulo`, `random`, `zaokrouhlit`, `čekat`, `volat`, `když`, `blikat`. Tvary `zbytek`, `náhoda`, `počkej` a `opakuj` fungují.
- **M15 · Bloky nejdou skládat klávesnicí.** Paleta se klávesnicí otevře, blok z ní ale vložit ani posunout nejde. Tlačítka a editor Pythonu klávesnicí fungují.
- **M16 · Vedle sebe v okně 1024 × 720.** Pro bloky zbývá asi 210 px a štítek „Mimo main“ překrývá tlačítko „Z main“. Nic nepřetéká mimo okno.
- **M17 · Výsledky ve wiki.** Princip o knihovnách uvádí výsledek 3, program vypíše `3.0`. Princip o jednotkách uvádí 25 cm, vypíše se `25.0 cm`.
- **M18 · Mírnější simulace.** `led = Pin(15)` bez `Pin.OUT` a `Pin("15", Pin.OUT)` v simulaci svítí. Podle dokumentace na Picu ne.

## Stav nálezů z AUDIT-3.md

Všech 19 nálezů je opravených. Vstupy z N1 až N10, N14 až N16 a N18 jsem znovu spustil ve skutečném simulačním workeru a porovnal rady v terminálu a v Chybách.

| Nález | Stav | Jak ověřeno |
| --- | --- | --- |
| N1 `not` s `and`/`or` | Opraveno | V prohlížeči změna čísla v bloku, pět podmínek včetně tří složenin se závorkou zůstalo beze změny. |
| N19 nesouhlasné odsazení | Opraveno | Správná rada v terminálu i v Chybách. V prohlížeči u dvou vstupů blok vložit nešel a kód zůstal stejný. |
| N2 až N7 řádky a rady | Opraveno | Všechny tři podmínky `while`, neuzavřené závorky, české uvozovky, větve a našeptané názvy. |
| N8, N9 importy a příkazy desky | Opraveno | Chybějící import hlásí i simulace. `high`, `low`, `init` fungují, u ostatních rada mluví o omezení simulace. |
| N10 `input()` | Opraveno | Rada už před spuštěním i po něm. |
| N11 hledání | Opraveno | Dvanáct slov z nálezu v prohlížeči. Další chybějící slova viz M14. |
| N12, N17 texty lekcí | Opraveno | Kontrola textů všech lekcí a tvarů čísla v `src/Logic.tsx:118`. |
| N13 odkazy wiki | Opraveno | V prohlížeči zkontrolované odkazy v principech, pojmech, blocích a součástkách. |
| N14, N15 překlepy | Opraveno pro zkoušené vstupy | Podobné vstupy dál selhávají, viz M7 a M11. |
| N16 falešné `global` | Opraveno pro `for` | Jiné zápisy stejné výtky zůstávají, viz M8. |
| N18 `Pin("GP0")` | Opraveno | Rada použít samotné číslo. |

Oprava N14 zřejmě přinesla M7: nová rada o chybějící čárce se vyhodnotí dřív než kontrola uvozovek. Starší audity jsem jinak znovu neprocházel.

## Co funguje dobře

- Asi 300 krátkých programů, správných i chybných. Až na uvedené nálezy se převod nelišil a rada seděla na správném řádku.
- Odložené bloky, komentáře a kód přežily uložení a otevření `.pipython`. Tlačítko Zpět vrátilo původní Python ve všech čtyřech zkoušených případech.
- Všech 38 ukázek běží ve workeru bez chyby. Ukázky principů také, kromě té, která chybu záměrně předvádí.
- Bod zastavení ze správného sloupce zastaví program na zvoleném řádku.
- Okno 1024 × 720 s terminálem a režimem Vedle sebe nemá vodorovné ani svislé přetečení.
- `npm test` (1024 testů), `smoke.mjs`, `journey.mjs` a `lessons.mjs` prošly, sady jsem spouštěl postupně.

## Domněnky

Vycházejí jen ze čtení kódu, na desce jsem je nezkoušel.

- Pico se mezi běhy neresetuje úplně. Import nebo proměnná z minulého běhu může zakrýt chybu v novém programu.
- Zastavit posílá na Pico přerušení, ale nevypíná PWM. Bzučák nebo motor může po zastavení běžet dál (`src/device.ts`).
- Desetinná čísla se na Picu vypíšou kratší než v simulaci, například `0.1 + 0.2` jako `0.3`.

## Neověřeno

- Fyzické Pico W a WH, sériový přenos a skutečné součástky.
- Chromebook, macOS, Edge a skutečný touchpad.
- Přihlášení, ukládání online a práce se skutečnými studenty.
