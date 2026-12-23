# Pátý audit b(M)acke the Pi · 22. 12. 2026

Nezávislá kontrola pracovní kopie nad commitem `66b9689`, tedy včetně oprav M1 až M18. Zkoušel jsem místní sestavení v `dist` v Google Chromu na Windows 11 a skutečný simulační worker. Kód aplikace jsem neměnil. Zkouška spojení s PiCar-X do auditu nepatří.

> **Stav po opravách, 22. 12. 2026:** Nálezy O1 až O14 jsou opravené v pracovní kopii, z O15 je hotové hledání. Vlastní bloky pro `x %= 5`, `x //= 1`, `x /= 2` a `s.reverse()` zůstávají námětem. Text níže popisuje stav před opravou. Testy jsou v `src/audit5.test.ts` a v `journey.mjs`.

## Odpovědi na otázky

| Otázka | Stav | Shrnutí |
| --- | --- | --- |
| 1. Fungují bloky? | Ano | Převod, odložené bloky, Zpět, uložení i otevření prošly bez ztráty. Při psaní v Pythonu ale našeptávač přepisuje hotové řádky (O1). |
| 2. Pomáhá diagnostika? | Většinou ano | Zbývají tři nepravdivé rady u běžných chyb (O3, O4, O5) a jedna falešná výtka u zapojení (O2). |
| 3. Dá se napsat, co začátečník potřebuje, a najde to? | Ano, hledání má mezeru | Bloky jsou. Hledání „LED“ a „tlačítko“ v prázdném projektu ale nabídne nesouvisející bloky (O6). |
| 4. Je wiki správná a propojená? | Ano | Věcnou chybu jsem v prošlých textech nenašel, ukázky běží. Hledání „LED“ vrací 125 hesel (O6). |
| 5. Jsou návody dobré? | Ano | Kroky, zdůvodnění, programy a zapojení 38 ukázek si odpovídají. |
| Odpovídá simulace Picu? | Většinou ano | Platné zápisy `ADC(26)` a `Pin(LED_PIN, …)` simulace nespojí se součástkou (O2). |
| Klávesnice a okno 1024 × 720 | Ano | Blok jde najít a vložit klávesnicí, z editoru vede Esc a Tab. Nic se nepřekrývá ani s terminálem a režimem Vedle sebe. |

**Pořadí oprav:** O1, protože zasáhne každého, kdo píše v Pythonu. Potom O2, O3 s O4, O5 a O6. Z drobností nejdřív O7, vznikla opravou M12.

Celkem 1 × P1, 5 × P2 a 9 × P3. P1 = chybný výsledek nebo ztráta práce, P2 = začátečníka při běžném používání zmate nebo zdrží, P3 = drobnost, vzácný vstup nebo námět. Každý P1 a P2 jsem v prohlížeči zopakoval aspoň dvakrát.

## Nálezy

### O1 · Enter po dopsání řádku přijme našeptávač a řádek přepíše · P1

- **Kroky:** režim Python nebo Vedle sebe, prázdný program, napsat řádek běžným tempem a stisknout Enter.

| Napsáno | V editoru zůstane |
| --- | --- |
| `from machine import Pin` | `from machine import zvuk = PWM(Pin(15))` |
| `from time import sleep` | `from time import sleep_ms(500)` |
| `stav = True` | `stav = while True:` |
| `return x` | `return x *= 2` |
| `from random import randint` | `from random import hod = randint(1, 6)` |

- Enter přitom nepřejde na nový řádek, takže se další text připojí k pokaženému řádku. Po `b = a` se jen spolkne nový řádek a vznikne `b = ac = a + b`.
- **Ověřeno:** sedm krátkých programů, po dopsání řádku pauza 150 a 600 ms. Pokazilo se šest ze sedmi, pokaždé stejně. Nabídka se otevírá i uvnitř textu v uvozovkách.
- **Očekávání:** Enter ukončí řádek a napsaný text se nezmění.
- **Příčina:** `src/Editor.tsx:102` nabízí celé řádkové vzory i uprostřed řádku a Enter první z nich přijme. Chyba je starší než poslední opravy. Testy ji míjejí, protože kód vkládají najednou nebo nabídku zavřou.
- **Oprava:** celé vzory nabízet jen na začátku řádku, uprostřed pouze jména a metody. V textu a komentáři nenabízet nic. Enter z přijímání vynechat a nechat Tab, nebo nabídku otevírat jen přes Ctrl+mezerník.
- **Hotovo když:** programy z tabulky napsané po znacích s Enterem zůstanou beze změny.

### O2 · Platný zápis vývodu simulace nepozná a součástka nefunguje · P2

- **Vstupy:** potenciometr na GP26 a `a = ADC(26)`. LED na GP0 a `LED_PIN = 0` / `led = Pin(LED_PIN, Pin.OUT)`.
- **Skutečnost:** Chyby píšou „GP26 v programu nenalezen. Doplň definici Pin nebo přepoj vodič podle kódu.“ Simulace čte z potenciometru pořád 0, LED zůstane tmavá. S `ADC(Pin(26))` a `Pin(0, Pin.OUT)` totéž zapojení čte 32768 a LED svítí.
- Stejně dopadne `PWM(0)`, `Pin(id=0, …)` a seznam LED vytvořený ve smyčce. Číslo vývodu v proměnné a `ADC(26)` jsou v návodech pro MicroPython běžné.
- **Příčina:** `src/model.ts:160` (u RGB LED řádek 144) hledá v textu programu přesně `Pin(číslo`. Při neúspěchu součástku označí za neplatnou a hodnoty nepředá.
- **Oprava:** uznat i `ADC(číslo)`, `PWM(číslo)` a jméno s přiřazeným číslem. Když číslo z textu poznat nejde, součástku nechat zapojenou a nanejvýš upozornit.
- **Hotovo když:** všechny uvedené zápisy dají v simulaci stejný výsledek jako `Pin(číslo)` a nemají výtku.

### O3 · Překlep v klíčovém slově dostane škodlivou radu · P2

- **Vstupy:** `fro i in range(5):`, `wile x < 3:`, `esle:`, `elfi x == 2:`, `dfe f():`, také `pokud x == 5:` a `jinak:`.
- **Skutečnost:** Terminál i Chyby radí „Dvojtečka patří jen na konec hlavičky, například if nebo while. Tady ji odeber.“ Dvojtečka je přitom správně. Kdo ji smaže, má o chybu víc.
- Podobně `if x > 0 AND x < 5:` označí až následující řádek a radí vrátit ho na začátek.
- **Příčina:** `src/diagnostics.ts:74`.
- **Oprava:** první slovo porovnat s klíčovými slovy a nabídnout nejbližší, například „Myslíš for?“. Česká slova převést na `if` a `else`, velká `AND`, `OR` a `NOT` na malá. Dvojtečku odebírat jen tam, kde nenásleduje odsazený řádek.

### O4 · Neuzavřená závorka před `else` svede vinu na `else` · P2

```python
x = 1
if x == 1:
    print("a"
else:
    print("b")
```

- **Skutečnost:** „Chyba na řádku 4 · Větev zarovnej s odpovídajícím if nebo jinou hlavičkou.“ Chyba je na řádku 3 a `else` je zarovnané dobře. Totéž dělá `print("a)`, `led.on(` a `x = [1, 2`.
- **Příčina:** `src/diagnostics.ts:269` se na předchozí řádek podívá jen tehdy, když pro označený řádek žádnou radu nemá.
- **Oprava:** u `else`, `elif`, `except` a `finally` nejdřív zkontrolovat závorky a uvozovky na předchozím neprázdném řádku.

### O5 · Porovnání součástky s číslem radí převést text · P2

- **Vstup:** `a = ADC(Pin(26))` / `if a > 5:`, také `if led > 0:`, `if seznam > 2:` a `if funkce > 2:`.
- **Skutečnost:** „Text a číslo nejde porovnat. Převeď text na číslo pomocí int(text).“ V programu přitom žádný text není.
- **Příčina:** `src/trace.ts:198` pozná jen to, že se typy liší.
- **Oprava:** radu o textu dát jen tehdy, když je jedna strana `str`. U ADC poradit `a.read_u16()`, u vývodu `led.value()`, u funkce závorky, u seznamu index nebo `len`.

### O6 · Hledání „LED“ a „tlačítko“ nabídne nesouvisející bloky · P2

- **Kroky:** Nový projekt, výchozí filtr dostupných bloků, do pole Hledat blok napsat `LED`.
- **Skutečnost:** nabídne se „vyjmi poslední ze seznamu“, „vrať“ a „vynásob“, protože obsahují „pos**led**ní“ a „výs**led**ek“. Blok pro LED chybí a chybí i rada, že je potřeba import. `tlačítko` a `časovač` najdou jen „úloha“. Slovo `blikni` přitom správně nabídne „+ Přidat import machine.Pin“.
- Ve wiki vrátí `LED` 125 hesel, první jsou „and, or, not“, „Anoda a katoda“ a „Bit“. Pole samo radí „Hledej třeba LED“.
- **Příčina:** `include` v `src/values.ts` a `searchBlocks` v `src/wikiBlocks.ts` hledají kdekoli uvnitř slova. Import se nabídne jen při prázdném výsledku.
- **Oprava:** porovnávat začátky slov, shodu v názvu řadit první a import nabídnout vždy, když filtr skryl lepší výsledek.

### Drobnosti · P3

- **O7 · Falešná výtka smyčky, vznikla opravou M12.** `s = {}` / `while "b" not in s:` / `    s["b"] = 2` správně skončí, Chyby tvrdí „Ve smyčce se nemění s“. Kontrola v `src/diagnostics.ts:328` nezná přiřazení do položky.
- **O8 · Chyby mlčí, Terminál hlásí chybu.** `x = "ahoj` a za ním další řádek: Terminál radí správně, editor nic nepodtrhne a Chyby píšou „Bez zjištěných chyb“. Totéž `muj-vek = 5`, kde ani Terminál nezmíní pomlčku v názvu, `a + 1 = b` a `try:` bez `except`.
- **O9 · Úprava Pythonu smaže všechny body zastavení.** Stačí připsat řádek na konec, simulace pak nezastaví. `src/main.tsx`, funkce `text`.
- **O10 · Prohozené krajní vývody potenciometru.** Wiki učí, že se směr obrátí. Simulace hlásí „Zapoj 3V3, signál a GND“ a čte 0. Pro výuku stačí hodnotu otočit, `src/model.ts:151`.
- **O11 · Rady u jmen.** `Pin(GP15, Pin.OUT)` radí vytvořit `GP15 = …` místo čísla 15, `Pin(15, OUT)` radí vytvořit `OUT`. `Pin(15, "OUT")` dostane radu o porovnání textu. `from time import slep` a `from machine import pin` nenabídnou správné jméno.
- **O12 · `import machine.Pin` shodí simulaci** bez čísla řádku a s obecnou radou. Správně `from machine import Pin`.
- **O13 · Tiché omyly bez upozornění.** `if tl == 0:` bez `.value()`, `if tl.value() == "0":`, `vek: 5`, `x = x.sort()`. Vstup bez PULL_UP a tlačítko proti GND čte v simulaci stále 0, na Picu bude hodnota kolísat.
- **O14 · Dvě rady k `print = 5`.** Před správnou radou o obsazeném jménu stojí nepravdivé „Zkontroluj odsazení, závorky a dvojtečky“.
- **O15 · Náměty k paletě.** Vlastní blok nemají `x %= 5`, `x //= 1`, `x /= 2` a `s.reverse()`, zůstanou jako blok Python. Hledání nezná `kostka`, `barva`, `počítadlo` a ve wiki `random`.

## Stav nálezů z AUDIT-4.md

M1 až M18 jsou opravené ve všech vstupech, které jsem zkoušel. Jen M12 přinesla nový problém O7.

| Nález | Stav | Jak ověřeno |
| --- | --- | --- |
| M1 víceřádkový `return` | Opraveno | V prohlížeči změna čísla v bloku u seznamu, slovníku, textu, výrazu a `raise`. Text zůstal stejný a výsledek seděl. |
| M2 víceřádková podmínka s větví | Opraveno | Stejně pět zápisů, všechny jdou po úpravě spustit a nemají výtku. |
| M3 krokování ve funkci | Opraveno | Tři funkce včetně rekurze. U `return x` je vidět `3 → 4`. |
| M4 odsazení po Enteru | Opraveno | Čtyři mezery, Chyby prázdné. |
| M5 hodnoty, které Pico odmítne | Opraveno | Všechny řádky tabulky končí chybou s odpovídající radou. |
| M6 `sleep("1")` | Opraveno | Chyba na správném řádku. |
| M7 neukončený text | Opraveno pro tři vstupy z nálezu | Jiné případy viz O4 a O8. |
| M8 falešné `global` | Opraveno | Rozbalení, parametr s typem i `except … as e` bez výtky, skutečná chyba se dál hlásí. |
| M9 chybějící závorky | Opraveno | Čtyři vstupy z nálezu a čtyři podobné. `[led.on, led.off]` výtku nedostane. |
| M10 bod zastavení | Opraveno | Klik na číslo řádku program zastaví. |
| M11 zavádějící rady | Opraveno pro vstupy z tabulky | Další překlepy viz O3. |
| M12 tiché logické chyby | Opraveno, vznikl O7 | Tři vstupy z nálezu a přes 25 správných smyček a podmínek, falešná výtka jen u O7. |
| M13 `sys.exit()` a vlastní chyba | Opraveno | Program skončí řádně, text studenta je v radě. |
| M14 hledání | Opraveno pro slova z nálezu | Všech sedm slov něco najde. Další viz O6 a O15. |
| M15 klávesnice | Částečně, jak nález sám uvádí | Najít a vložit blok jde. Přesun klávesnicí chybí. |
| M16 okno 1024 × 720 | Opraveno | „Z main“ a „Mimo main“ stojí vedle sebe. |
| M17 výsledky ve wiki | Opraveno | `3.0` a `25.0 cm` souhlasí s během. |
| M18 mírnější simulace | Opraveno | `Pin(15)` dostane upozornění, `Pin("15", …)` skončí chybou. |

## Co funguje dobře

- 166 správných programů začátečníka prošlo převodem na bloky a zpět beze změny, stejně tak uložením. Ve workeru daly očekávaný výsledek.
- Asi 1800 náhodných úprav textu, z poloviny s odloženým blokem: žádný rozdíl, žádná ztráta. Rozepsaný řádek zůstal uložený jako koncept.
- V prohlížeči přežil odložený blok úpravu Pythonu, uložení i otevření. Zpět a Znovu po náhodném přetahování vrátily přesně stejné stavy.
- Asi 400 chybných programů: až na uvedené nálezy má rada správný řádek, je srozumitelná a v Terminálu i v Chybách stejná.
- 38 programů Výuky běží v simulaci a kontroly k nim nic nevytýkají. Ukázky principů i součástek také běží, součástky na I²C a DHT podle očekávání potřebují zapojení.
- Obrácená LED, chybějící rezistor nebo zem a zkrat dostanou odpovídající upozornění.
- Prošlo 1110 testů Vitest, `smoke.mjs`, `journey.mjs` a `lessons.mjs`, spouštěné postupně.

## Domněnky

Vycházejí ze znalosti MicroPythonu a z kódu, na desce jsem je nezkoušel.

- `PWM.freq()` pod zhruba 8 Hz Pico odmítne, simulace `freq(5)` přijme.
- Vývod mimo desku, například `Pin(99)`, skončí na Picu chybou. V simulaci program doběhne, Chyby na něj ale upozorní.

## Neověřeno

- Fyzické Pico W a WH, sériový přenos a skutečné součástky.
- Chromebook, macOS, Edge, skutečný touchpad a čtečka obrazovky.
- Přihlášení a ukládání online, offline režim nad rámec `smoke.mjs`.
- Vzhled všech 38 diagramů a schémat. Texty, programy a seznamy vodičů jsem prošel u všech, obrazovku Výuky jen u několika.
