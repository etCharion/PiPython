# Sedmý audit b(M)acke the Pi · 22. 12. 2026

Nezávislá kontrola pracovní kopie nad commitem `66b9689`, včetně necommitnutých změn. Zkoušel jsem sestavení v `dist` v Google Chromu na Windows 11 (okna 1280 × 800 a 1024 × 720, skutečná myš a psaní po znacích) a skutečný simulační worker. Kód aplikace jsem neměnil. Změny kolem PiCar-X do auditu nepatří. AUDIT-6 jsem četl až po vlastním hledání.

> **Stav po opravách, 22. 12. 2026:** Nálezy R1 až R11 jsou opravené v pracovní kopii. Bloky se při psaní obnovují po krátké pauze a plocha se nevytváří znovu. Text níže popisuje stav před opravou. Testy jsou v `src/audit7.test.ts` a v `journey.mjs`.

## Odpovědi na otázky

| Otázka | Stav | Shrnutí |
| --- | --- | --- |
| Fungují bloky? | Většinou ano | Skládání myší i klávesnicí, Zpět, Znovu, uložení a otevření fungují. Psaní Pythonu ve Vedle sebe je pomalé a zabírá stále víc paměti (R1, R2). Vzácný zápis `while … else` přijde o odložené bloky (R3). |
| Pomáhá diagnostika? | Většinou ano | Ze 242 chybných programů dostala velká většina přesnou radu na správném řádku. Několik běžných omylů vede na radu, která posílá jinam (R5). U 106 správných programů jsem falešnou výtku nenašel. |
| Dá se napsat a najít, co začátečník potřebuje? | Napsat ano, najít zčásti | Bloky nechybí. Běžná slova jako „násobit“, „větší než“ nebo „ukončit“ ale nenajdou nic (R6). |
| Je wiki správná a propojená? | Ano | V přečtených textech jsem věcnou chybu nenašel. Slabé je hledání (R6). |
| Jsou návody dobré? | Ano | Dva návody jsem prošel celé, jeden i se zapojením. `lessons.mjs` sestavil všech 38. |
| Odpovídá simulace Picu? | Většinou ano | Při jiné rychlosti než 1× nesedí naměřený čas (R7). |
| Klávesnice a okno 1024 × 720 | Ano | Nic nepřetéká, ovládací prvky jsou dostupné klávesou Tab. Drobnost je R9. |

**Počty:** 0 × P1, 6 × P2, 5 × P3. P1 = chybný výsledek nebo ztráta práce, P2 = začátečníka při běžném používání zmate nebo zdrží, P3 = drobnost, vzácný vstup nebo námět.

**Pořadí oprav:** R1 a R2 společně (mají stejný základ), pak R4 a R5 (krátké opravy), R3 a R6.

## Nálezy

### R1 · Psaní ve Vedle sebe je pomalé · P2

- **Kroky:** otevřít program o 15 až 30 řádcích, zvolit Vedle sebe a na konec psát `x = 123`.
- **Skutečnost:** každý znak, po kterém je program platný, zdrží stránku. V režimu Python se to neděje.

| Program | Režim | Rychlý počítač | Procesor zpomalený 4× |
| --- | --- | --- | --- |
| 15 řádků | Python | asi 20 ms | asi 100 ms |
| 15 řádků | Vedle sebe | asi 250 ms | 1,1 až 1,3 s |
| 30 řádků | Vedle sebe | asi 330 ms | 1,8 až 2,4 s |

- **Očekávání:** text se objevuje hned, bloky se mohou opozdit.
- **Ověřeno:** dvě měření se shodným výsledkem, navíc samostatné měření práce na úhoz (15 řádků 192 ms, 60 řádků 484 ms, 100 řádků 840 ms). Čtyřnásobné zpomalení je náhrada za slabší Chromebook, skutečný jsem neměřil.
- **Příčina:** `src/main.tsx:353` po každém platném znaku volá `reload`. Efekt `[visible, version]` v `src/Blocks.tsx:668` pak celou plochu Blockly zruší a vytvoří znovu. Stejné je to i v základním commitu.
- **Oprava:** obnovu bloků odložit asi o 300 ms po posledním znaku a plochu nevytvářet znovu, jen do ní načíst nový stav.

### R2 · Při psaní ve Vedle sebe roste paměť a neuvolní se · P2

- **Kroky:** program o 24 řádcích, Vedle sebe, psát další řádky.
- **Skutečnost:** proces stránky má na začátku asi 140 MB, po 60 úhozech asi 440 MB, po 125 asi 780 MB a po 600 asi 2,9 GB. Měřeno po vynuceném úklidu paměti. Při 200 ms mezi znaky je růst stejný.
- **Očekávání:** paměť zůstane přibližně stejná.
- **Ověřeno:** pět běhů. Pád stránky jsem nevyvolal ani při 830 úhozech s omezenou pamětí. Na školním počítači s malou pamětí ho nelze vyloučit.
- **Příčina:** stejná obnova plochy jako v R1. Zrušenou plochu drží v paměti Blockly 12.5.1 na dvou místech: nabídka koše (`trashcan: true`, `src/Blocks.tsx:77`) a fronta vykreslování, ve které zůstávají zrušené bloky.
- **Ověření příčiny:** se zkušební úpravou obou míst (jen v paměti prohlížeče) zůstal proces na 231 MB po 125 úhozech místo 789 MB. Úprava jen jednoho místa nepomohla.
- **Oprava:** plochu nevytvářet znovu (R1). Pokud to nepůjde, nastavit `maxTrashcanContents: 0` a před zrušením plochy dokončit vykreslování.

### R3 · Změna hlavičky `while … else` tiše zahodí odložené bloky · P2, vzácný zápis

```python
x = 0
while x < 5:
    x = x + 1
else:
    print("konec")
print("odloz")
```

- **Kroky:** poslední „vypiš“ odtáhnout stranou. Ve Vedle sebe přepsat 5 na 7.
- **Skutečnost:** odložený blok zmizí z plochy bez upozornění. Po další úpravě v Blocích chybí i v uloženém souboru. Ctrl+Z ho vrátí.
- **Očekávání:** změní se jen číslo.
- **Ověřeno:** v prohlížeči čtyřikrát (čísla 7 a 9), mimo prohlížeč dvěma úpravami. Jde o ztrátu práce, P2 dávám kvůli vzácnému zápisu a funkčnímu Zpět.
- **Příčina:** `src/reconcile.ts:104–108` uloží do bloku `otherwise` bez `terms`. Načtení v `src/values.ts:720` pak nevytvoří větev „po dokončení bez break“, rozložení nejde načíst a bloky se potichu sestaví znovu z Pythonu. Stejné je to i v základním commitu.
- **Oprava:** hlavičku `while` převádět stejnou cestou jako `if` (funkce `header`). Když se rozložení nepodaří načíst, říct to studentovi.

### R4 · Chybějící import · plocha tvrdí, že je doplněný, nebo bloky zamkne · P2

- **Kroky A:** prázdný projekt, Vedle sebe, napsat `sleep(1)`.
- **Skutečnost A:** nad bloky stojí „Doplněno automaticky · from time import sleep“. V Pythonu ale import není, Chyby píšou „Bez zjištěných chyb.“ a běh skončí radou „Chybí import. Na začátek programu přidej from time import sleep.“
- **Kroky B:** totéž v projektu s odloženým blokem.
- **Skutečnost B:** bloky zešednou s textem „Tuto změnu bloky se šipkami samy nepřevezmou. Program můžeš spustit i tak.“ Žádná šipka v projektu není a program spustit nejde.
- **Očekávání:** obě místa řeknou, že chybí import, a nabídnou ho přidat.
- **Ověřeno:** A i B v prohlížeči dvakrát, B také mimo prohlížeč.
- **Příčina:** `src/Blocks.tsx:270` ukazuje `result.pre`, i když se import do textu nepřidal. `src/reconcile.ts:167` a `198` odmítnou každou změnu, u které `result.pre` není prázdné. Text je v `src/main.tsx:632`. Funkce `checks` chybějící import nehlásí.
- **Oprava:** v Chybách hlásit chybějící import předem. Hlášku A změnit na „Chybí import …“ a v B uvést skutečný důvod. Slovo „šipkami“ použít jen v projektu se šipkami.

### R5 · U několika běžných omylů rada posílá jinam · P2

| Vstup | Rada teď | Lepší rada | Místo |
| --- | --- | --- | --- |
| `Pin(LED, Pin.OUT)` | Myslíš led? | napiš `"LED"` v uvozovkách | `src/trace.ts:256` |
| `if 1 == 1::` a odsazené tělo | řádek 2 je odsazený navíc | na řádku 1 je dvojtečka dvakrát | `src/diagnostics.ts:353` |
| `x = 5 // komentář` | zvol název bez diakritiky, `komentar` | poznámka začíná znakem # | `src/diagnostics.ts:342`, `src/trace.ts:289` |
| `b = 2a`, `y = 5m + 1`, když `a` a `m` existují | číslo napiš bez jednotek, tedy 2 | `2 * a` | `src/diagnostics.ts:97–99` |
| `"Seznam: " + body`, kde body je seznam | číslo v uvozovkách je text | použij čárku v `print` nebo `str(body)` | `src/trace.ts:295` |
| `"5" - b` | text a číslo nelze sečíst, použij `str` | převeď text pomocí `int` | `src/trace.ts:254` |

- **Ověřeno:** ve workeru a potom v prohlížeči, `5m + 1` dvakrát jen mimo okno aplikace.
- **Oprava:** u jména LED uvnitř `Pin(` nabídnout uvozovky dřív než podobné jméno. Jednotku předpokládat jen tehdy, když takové jméno v programu není.

### R6 · Hledání nezná běžná slova · P2

- **Kroky:** Nový projekt, do Hledat blok nebo Hledat ve wiki napsat slovo z tabulky.

| Místo | Nenajde nic |
| --- | --- |
| Paleta (vypsaný je i zobrazený text „Žádná shoda“) | násobit, dělit, odečíst, sčítání, porovnat, větší než, průměr, seřadit, přidat do seznamu, napsat, tisk, vrátit hodnotu, zastavit program, ukončit, zmáčknout, pípnout |
| Wiki | násobit, sčítání, větší než, rovná se, plus, děleno, mocnina, zaokrouhlit, převést na číslo, minimum, seřadit, jestli, napsat, tisk, zmáčknout, pípnout |

- Zavádějící je ve wiki „dělit“ (mazání položky seznamu), „porovnat“ (vlhkost) a „vrátit hodnotu“ (globální proměnná).
- **Očekávání:** potřebné bloky existují, takže je hledání nabídne. „Vynásob“ a „seřaď“ v paletě fungují.
- **Ověřeno:** 96 slov v prohlížeči, vybraná slova podruhé.
- **Příčina:** `finds` v `src/values.ts:1180` porovnává jen začátky slov a neurčitek se v nich nevyskytuje. Slova pro paletu jsou na řádcích 1241–1246, pro wiki v `blockAliases` v `src/wikiBlocks.ts:39`.
- **Oprava:** doplnit infinitivy a sdílet jeden seznam slov pro paletu i wiki.

### Drobnosti · P3

- **R7 · Rychlost simulace mění naměřený čas.** Program změří `sleep(1)` pomocí `ticks_ms`. Při 1× vypíše 1017, při 2× 510, při 4× 257, při 0,25× 4068. Na Picu vyjde vždy asi 1000. Příčina: `now` v `src/sim.worker.js:82` vrací skutečný čas, čekání se ale dělí rychlostí (řádek 55). Oprava: vracet simulovaný čas. Ověřeno pěti rychlostmi v prohlížeči.
- **R8 · Editor při psaní přidá znak navíc.** Kdo sám napíše koncovou `]`, `}` nebo `)` na nový řádek, má na konci programu ještě jednu závorku. Chyby to ohlásí. Uzavření textu `"""` vytvoří pět uvozovek, program přesto běží. Ověřeno v Pythonu i ve Vedle sebe. Příčina: automatické párování v `basicSetup` (`src/Editor.tsx:97`). Oprava: závorku přepsat i přes prázdné řádky a párování `"""` vypnout.
- **R9 · Vkládání klávesnicí opustí smyčku po bloku z jiné části.** Po „opakuj stále“ a „čekej“ vlož „vestavěná LED“ a „vypiš“. Výpis skončí až za nekonečnou smyčkou. Chyby na to upozorní. Ověřeno dvakrát. Příčina: `insert` v `src/Blocks.tsx:443–447` zná jen poslední blok, ne poslední místo v programu.
- **R10 · Obecné rady.** Pomohla by přesnější rada u těchto zápisů:
  - `time.delay(500)`, `delay(100)`, `time.wait(1)` → `sleep_ms` nebo `sleep`
  - `led.blink()` → `toggle` a čekání
  - `random(1, 6)` → `random.randint(1, 6)`
  - `led..on()`, `if x ==:`, `print(f"{x")`, `print("Řekl "ahoj"")` → konkrétní místo chyby
  - `print(x)` nad `x = 5` → přesuň přiřazení výš, ne „text napiš do uvozovek“
  - LED bez vodiče na GND → „chybí GND“, ne „dodrž polaritu“ (`src/model.ts:166`)
- **R11 · Tiché omyly.** Bez upozornění projde `Pin(Pin.OUT, 15)`, `led.on()` u vstupu, `led.value("on")`, `led.on;`, `x == 5` s textem `"5"`, `r ^ 2`, rezistor 1 Ω u LED a tlačítko bez klidové hodnoty, když je číslo vývodu v konstantě (`src/model.ts:182–188` hledá jen číslo).

## Stav nálezů z AUDIT-6.md

| Nález | Stav | Jak ověřeno |
| --- | --- | --- |
| Q1 vložení klávesou Enter | Opraveno, zbývá R9 | Program z nálezu v prohlížeči, blok přišel do smyčky. |
| Q2 nový řádek vedle odloženého bloku | Opraveno | V prohlížeči řádek, vnořené `if` a `else` po znacích. Mimo prohlížeč asi 8 000 náhodných úprav, zamkly se jen chybějící importy (R4). |
| Q3 víceřádkový příkaz | Opraveno | Program z nálezu, navíc s odloženým blokem. |
| Q4 `while true:` | Opraveno | Tři obměny. U `tru` a `TRUE` Chyby mlčí, Terminál radí správně. |
| Q5 počkej, teplota, hodiny | Opraveno | V prohlížeči nabídnou import. |
| Q6 `from time import *` | Opraveno | `time`, `utime`, `network`, `machine`, `random`, `math`. |
| Q7 falešné výtky | Opraveno | Čtyři vstupy a tři obměny bez výtky. |
| Q8 nepřesné rady | Opraveno, obměna zůstává | Šest vstupů v pořádku. `2a` a `5m` stále mluví o jednotkách (R5). |
| Q9 tiché omyly | Opraveno | Příkaz za nekonečnou smyčkou i `PULL_DOWN` proti GND. Smyčka s `break` nebo `return` bez výtky. |
| Q10 hledání | Opraveno pro slova z nálezu | Další běžná slova chybí (R6). |
| Q11 příkazy mimo simulaci | Opraveno | `freq`, `time_pulse_us`, `asyncio.run`, `localtime` a `reset` odkážou na Pico, `CORE_TEMP` běží, `datetime` má jasnou radu. |
| Q12 poskočení plochy | Opraveno | Lišta plochu posune o 36 bodů, blok zůstane na místě (rozdíl 4 body). |

Z oprav nevznikla žádná nová závažná chyba. R1 až R4 jsou starší. Rada o jednotkách z R5 je v necommitnutých změnách.

## Co funguje dobře

- 70 správných programů se převedlo na bloky a zpět beze změny textu, i po uložení a načtení.
- Program složený jen myší v okně 1024 × 720 i vkládání přes Hledat blok. Zpět a Znovu vrátily všechny kroky.
- Návody „Rozhodni se“ a „Stmívač · Potenciometr a LED“ psané po znacích. Pokyny k zapojení vedou přesně a kontrola úseků souhlasí.
- Kontrola zapojení odhalila ve 22 chybných a neobvyklých obvodech zkrat, obrácenou LED, chybějící rezistor, 5 V, špatný vývod i nožky ve stejné řadě. Tři správné obvody prošly bez výtky.
- Chyby a Terminál se u chyb zápisu téměř vždy shodují.
- Prošlo 1259 testů Vitest, `smoke.mjs`, `journey.mjs` a `lessons.mjs`, spouštěné postupně.

## Domněnky

- Na slabém Chromebooku může R2 při delší hodině skončit zavřením karty. Pád jsem nepozoroval.
- `slovo[::-1]` skončí v simulaci chybou `only slices with step=1`. Podle všeho se tak chová i MicroPython na Picu.
- Simulace počítá s větší přesností než Pico (`0.1 + 0.2` vypíše `0.30000000000000004`). Wiki o přibližném uložení mluví, rozdíl proti desce ale nezmiňuje.

## Neověřeno

- Fyzické Pico W a WH, sériový přenos a skutečné součástky.
- Chromebook, macOS, Edge, skutečný touchpad a čtečka obrazovky.
- Přihlášení a ukládání online, offline režim.
- Ruční vedení šipek jsem sám nezkoušel, pokrývá ho `journey.mjs`.
- Přesun bloků na ploše jen klávesnicí.
- Celou wiki a zbylých 36 návodů jsem nečetl slovo od slova.
