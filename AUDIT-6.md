# Šestý audit b(M)acke the Pi · 22. 12. 2026

Nezávislá kontrola pracovní kopie nad commitem `66b9689`, včetně necommitnutých změn. Zkoušel jsem sestavení v `dist` v Google Chromu na Windows 11 (okno 1024 × 720) a skutečný simulační worker. Kód aplikace jsem neměnil. Změny kolem PiCar-X do auditu nepatří.

> **Stav po opravách, 22. 12. 2026:** Nálezy Q1 až Q12 jsou opravené v pracovní kopii. Bloky pro `x %= 5`, `x //= 1`, `x /= 2` a `s.reverse()` zůstávají námětem. Text níže popisuje stav před opravou. Testy jsou v `src/audit6.test.ts` a v `journey.mjs`.

## Odpovědi na otázky

| Otázka | Stav | Shrnutí |
| --- | --- | --- |
| 1. Fungují bloky? | Většinou ano | Převod, uložení, otevření, Zpět a Znovu prošly beze ztráty. Vkládání klávesou Enter dává bloky na špatné místo (Q1). Psaní Pythonu bloky někdy zbytečně zamkne (Q2, Q3). |
| 2. Pomáhá diagnostika? | Většinou ano | Většina asi 150 běžných omylů má správný řádek a dobrou radu. Špatně radí u `while true:` (Q4), další jsou drobnosti. |
| 3. Dá se napsat, co začátečník potřebuje, a najde to? | Ano, hledání má mezeru | Bloky nechybí. Slova „počkej“, „teplota“ a „hodiny“ ale v prázdném projektu nenabídnou nic (Q5). |
| 4. Je wiki správná a propojená? | Ano | Věcnou chybu jsem v textech nenašel a všechny odkazy míří na existující hesla. Slabší je hledání (Q10). |
| 5. Jsou návody dobré? | Ano | Blikající LED jde podle Výuky postavit od prázdného projektu až po blikání. Rozpor textu s programem jsem nenašel. |
| Odpovídá simulace Picu? | Většinou ano | Chybně končí `from time import *` (Q6). |
| Klávesnice a okno 1024 × 720 | Částečně | Okno, terminál i Vedle sebe jsou v pořádku. Klávesnici kazí Q1. |

**Pořadí oprav:** Q1, protože se tiše mění význam programu. Potom Q4 a Q5, jsou nové a oprava je krátká. Dále Q3, Q2 a Q6. Z drobností nejdřív Q7 a Q8.

Celkem 0 × P1, 6 × P2 a 6 × P3 (některé sdružují víc vstupů). P1 = chybný výsledek nebo ztráta práce, P2 = začátečníka při běžném používání zmate nebo zdrží, P3 = drobnost, vzácný vstup nebo námět. Q1, Q3, Q4 a Q5 vznikly v necommitnutých změnách.

## Nálezy

### Q1 · Blok vložený klávesou Enter nepřijde za vybraný příkaz · P2, nové

- **Kroky:** otevřít program `from time import sleep_ms` / `while True:` / `    print(1)`. V Blocích kliknout na „vypiš“, potom do pole Hledat blok, napsat `čekej`, šipka dolů, Enter.
- **Skutečnost:** `sleep_ms(___)` je až za nekonečnou smyčkou, takže se nikdy neprovede. Žádné upozornění se neukáže.
- **Druhá cesta:** vložit „opakuj stále“, vložit „čekej“, vyplnit 500 a potvrdit Enterem. Blok „čekej“ je dál žlutě označený, další vložené „vypiš“ přesto skončí mimo smyčku.
- **Očekávání:** blok přijde za vybraný příkaz. Slibuje to README (řádek 90) i popisek pole.
- **Ověřeno:** v prohlížeči osmkrát, třemi programy, klikem i přesunem fokusu do pole. Bez opuštění pole hledání vkládání funguje, proto to `journey.mjs` nezachytí.
- **Příčina:** přesun fokusu do pole hledání zruší výběr bloku. Událost `SELECTED` v `src/Blocks.tsx:542` pak nastaví `current` na null a `insert` (řádek 395) vloží blok na konec.
- **Oprava:** pro vkládání si pamatovat poslední vybraný příkaz, dokud ho student nezruší klávesou Esc nebo klikem do plochy. Toto místo při psaní do hledání dál zvýrazňovat.

### Q2 · Nový řádek v Pythonu zamkne bloky, když je na ploše odložený blok · P2

- **Kroky:** projekt s jedním odloženým blokem, Vedle sebe, kurzor na konec řádku `x += 1`, Enter a po znacích `print(x)`.
- **Skutečnost:** bloky zešednou a objeví se „Tahle změna se do bloků se šipkami sama nepřenese.“ V projektu přitom žádná vlastní šipka není. Program jde spustit a nic se neztratí.
- **Očekávání:** jednoduchý příkaz se přidá. Slibuje to README (řádek 100) a stejná změna vložená najednou projde.
- **Ověřeno:** v prohlížeči dvakrát, mimo prohlížeč pěti různými vloženími. Chyba je i v základním commitu.
- **Příčina:** po Enteru se přijme prázdný řádek. Ten pak nemá svůj blok a `src/reconcile.ts:76` (`if(!old||…)return false`) další psaní odmítne.
- **Oprava:** řádek, který byl prázdný, brát při doplnění jako nově vložený. Text upozornění upravit i pro případ bez šipek.

### Q3 · Příkaz na více řádků uvnitř smyčky nebo funkce zamkne bloky · P2, nové

```python
barvy = ["a", "b"]
def ukaz(x):
    print("Hodnota",
          x)
ukaz(1)
```

- **Kroky:** otevřít program, v Blocích přidat „vypiš“ s hodnotou 5, přejít do Vedle sebe, za `ukaz(1)` stisknout Enter a napsat `print("dal")`.
- **Skutečnost:** stejné zamčení jako v Q2, tentokrát bez odložených bloků i bez šipek. S výpisem na jednom řádku se bloky obnoví.
- **Ověřeno:** v prohlížeči dvěma programy (smyčka, funkce). Základní commit bloky ve stejné zkoušce obnoví.
- **Příčina:** `src/flow.ts:676` nově ukládá k bloku údaj `prefix`. Funkce `movable` v `src/reconcile.ts:137` ho nezná a považuje ho za šipku.
- **Oprava:** přidat `prefix` mezi vynechané údaje, podobně jako `indentUnit`.

### Q4 · `while true:` dostane v Chybách nepravdivou radu · P2, nové

- **Vstup:** `while true:` a v těle `led.toggle()` a `sleep(0.5)`.
- **Skutečnost:** Chyby píšou „Ve smyčce se nemění true, proto sama neskončí. Změnu true odsaď do těla smyčky.“ Terminál radí správně „Napiš True“.
- **Ověřeno:** dva programy ve workeru, jeden i v prohlížeči.
- **Příčina:** `src/diagnostics.ts:443` vynechává jen přesné `True`, `False` a `None`.
- **Oprava:** velikost písmen při porovnání nerozlišovat a v Chybách ukázat stejnou radu jako v Terminálu. Totéž platí pro neznámé jméno, například překlep `while tru:`.

### Q5 · Hledání „počkej“, „teplota“ a „hodiny“ nenabídne nic · P2, nové

- **Kroky:** Nový projekt, do Hledat blok napsat `počkej`.
- **Skutečnost:** jen „Zkontroluj importy, názvy a filtry.“ Slovo „čekej“ přitom nabídne „+ Přidat import time.sleep_ms“. Stejně dopadne „teplota“ a „hodiny“, po přidání Pin také „displej“.
- **Ověřeno:** „počkej“ v prohlížeči i mimo něj, ostatní slova voláním palety. V základním commitu „počkej“ a „teplota“ import nabídly.
- **Příčina:** `src/values.ts:1376–1380` nechá jen nejlepší shody a z jejich importů pak vyřadí ty, které nejsou v `searchImports`. Když nezbude žádný, nenabídne se nic.
- **Oprava:** nejdřív vybrat bloky, jejichž import lze nabídnout, a teprve z nich nejlepší shodu. Do `searchImports` (řádek 1189) přidat ovladače čidel a `tm1637`.

### Q6 · Po `from time import *` spadne každé čekání · P2

- **Vstup:** `from time import *` / `sleep(0.5)`.
- **Skutečnost:** Terminál píše „Závorky patří jen za funkci. Zkontroluj, co je před nimi.“ (`'staticmethod' object isn't callable`). Chyby nehlásí nic. Stejně končí `sleep_ms`, `ticks_ms`, `utime` a `WLAN` z `network`.
- **Očekávání:** program čeká. Ve skutečném MicroPythonu je tento zápis platný, na desce jsem ho nezkoušel. S `machine` a `random` hvězdička v simulaci funguje.
- **Ověřeno:** pět programů ve workeru, jeden i v prohlížeči. Chyba je i v základním commitu.
- **Příčina:** `src/sim.worker.js:272–289`, moduly jsou třídy se `staticmethod` a hvězdička zkopíruje obal místo funkce.
- **Oprava:** vkládat instanci nebo skutečný modul s obyčejnými funkcemi.

### Drobnosti · P3

- **Q7 · Falešné výtky u správného kódu.** `x = 5.` hlásí „Zkontroluj odsazení, závorky a dvojtečky“. `if a == b or 0:` radí celé porovnání. `jmeno = "Eva"` / `s = "Ahoj {jmeno}"` / `s.format(jmeno="Jan")` radí f před uvozovky, `src/diagnostics.ts:433`. Všechny tři programy běží správně. Také `bezi = True` / `while bezi:` jako záměrná nekonečná smyčka dostane radu „Změnu bezi odsaď do těla smyčky“, `src/diagnostics.ts:441`.
- **Q8 · Nepřesné rady.** Místa: `src/trace.ts:277` a `src/diagnostics.ts:96, 173, 183`.

| Vstup | Rada teď | Lepší rada |
| --- | --- | --- |
| volání `bliknuti()` nad `def bliknuti():` | vytvoř přiřazením `bliknuti = …` | přesuň volání pod definici |
| `y = 2x` | „tedy 2“ | napiš `2 * x` |
| `elif` až za `else` | zarovnej větev | `elif` patří před `else` |
| `if x =! 4:` | použij `==` | použij `!=` |
| `led,on()` | vytvoř `on = …` | místo čárky tečka |
| `a.lenght` | ověř zápis | počet zjistíš `len(a)` |

- **Q9 · Tiché omyly.** Příkaz za `while True:` bez `break` se nikdy neprovede a Chyby mlčí, což zhoršuje Q1. Tlačítko proti GND s `PULL_DOWN` čte stále 0, tedy trvalý stisk, také bez upozornění (`src/model.ts`, kontrola nad řádkem s „potřebuje klidovou hodnotu“ zná jen chybějící odpor).
- **Q10 · Hledání.** Ve wiki „opakovat“, „sečíst“ a „input“ nenajdou žádný blok, „čekat“ jen mikrosekundy a „vypsat“ vede na čidlo BME280. V paletě nic užitečného nenajde „svítit“, „blikej“, „stisknuto“, „vteřina“, „nekonečno“. „append“ bez seznamu radí import Pin.
- **Q11 · Simulace nezná platné příkazy Pica** a neřekne, že na desce fungovat mohou: `time_pulse_us`, `machine.freq()`, `asyncio.run()`, `ADC.CORE_TEMP`. `import datetime` mluví nesrozumitelně o `gmtime`.
- **Q12 · Plocha s bloky poskočí** asi o 37 bodů, když se objeví nebo zmizí lišta „Zkontroluj bloky“. Další klik pak může minout.

## Stav nálezů z AUDIT-5.md

| Nález | Stav | Jak ověřeno |
| --- | --- | --- |
| O1 našeptávač přepisuje řádky | Opraveno | Deset řádků psaných po znacích, pauza 150 a 600 ms, v prohlížeči beze změny. Tab nabídku přijme. |
| O2 zápis vývodu | Opraveno | `LED_PIN` a `ADC(26)` v prohlížeči, LED svítí a čidlo čte 32768. `PWM(0)`, `Pin(id=0, …)` a smyčka kontrolou zapojení. |
| O3 překlepy klíčových slov | Opraveno | Sedm slov z nálezu a `AND`, Chyby i Terminál radí stejně. |
| O4 závorka před `else` | Opraveno | Čtyři vstupy, správný řádek i rada. |
| O5 porovnání součástky | Opraveno | ADC, Pin, seznam, funkce i text. |
| O6 hledání „LED“ a „tlačítko“ | Opraveno, opravou vznikl Q5 | Paleta nabídne import. Wiki vrací 21 bloků, první je výstup pro LED. |
| O7 smyčka se slovníkem | Opraveno, stejná kontrola má chybu Q4 | Vstup z nálezu a dvě podobné smyčky bez výtky. |
| O8 Chyby mlčí | Opraveno | Čtyři vstupy, Chyby i Terminál souhlasí. |
| O9 body zastavení | Opraveno | V prohlížeči se bod po vložení řádku posunul a program na něm zastavil. |
| O10 prohozený potenciometr | Opraveno | V prohlížeči při 80 % čte 13107, směr se obrátil. |
| O11 rady u jmen | Opraveno | Pět vstupů z nálezu. |
| O12 `import machine.Pin` | Opraveno | Řádek i rada souhlasí. |
| O13 tiché omyly | Opraveno pro vstupy z nálezu | Čtyři zápisy a vstup bez PULL_UP. Opačný odpor viz Q9. |
| O14 dvě rady k `print = 5` | Opraveno | V Chybách je jediná rada. |
| O15 náměty k paletě | Částečně, jak audit sám uvádí | Slova z nálezu se najdou. Bloky pro `%=`, `//=`, `/=` a `reverse` dál chybí. |

## Co funguje dobře

- Asi 80 správných programů a všechny ukázky se převedou na bloky a zpět se stejným významem, i po uložení a otevření.
- Tři projekty od začátku do konce v prohlížeči: Blikající LED podle Výuky včetně zapojení, počítání ve smyčce jen z bloků a program o 13 řádcích psaný v Pythonu po znacích.
- Odložené bloky přežijí změnu čísla v Pythonu i uložení. Při zamčení se text ani bloky neztratí.
- Všech 38 ukázek je bez výtek ke kódu i zapojení. Ukázky principů ve wiki dávají popsaný výsledek.
- Ukázky součástek běží. LCD, OLED, DHT a čidla I²C bez zapojení správně řeknou, co chybí.
- Prošlo 1215 testů Vitest, `smoke.mjs`, `journey.mjs` a `lessons.mjs`, spouštěné postupně.

## Domněnky

- Q2 nejspíš nastane i u projektu s vlastními šipkami. Plyne to z kódu, zkoušel jsem jen odložený blok.
- Simulace vypíše `0.1 + 0.2` jako `0.30000000000000004`. Pico počítá s menší přesností a ukáže jiné číslo.

## Neověřeno

- Fyzické Pico W a WH, sériový přenos a skutečné součástky.
- Chromebook, macOS, Edge, skutečný touchpad a čtečka obrazovky.
- Přihlášení a ukládání online.
- Vzhled všech diagramů a schémat. Obrazovku Výuky jsem prošel u Blikající LED.
- Rychlost u velmi dlouhých programů.
