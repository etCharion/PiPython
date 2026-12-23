# Osmý audit b(M)acke the Pi · 23. 12. 2026

Nezávislá kontrola pracovní kopie nad commitem `66b9689`, včetně necommitnutých změn. Zkoušel jsem sestavení z `dist` v Google Chromu na Windows 11 (okna 1280 × 800 a 1024 × 720, skutečná myš, psaní po znacích) a skutečný simulační worker. Převod na bloky, diagnostiku a kontrolu zapojení jsem navíc volal přímo. Kód aplikace jsem neměnil. Část kolem PiCar-X do auditu nepatří. AUDIT-7 jsem četl až po vlastním hledání, starší audity vůbec.

> **Stav po opravách, 23. 12. 2026:** Nálezy S1 a S2 jsou opravené, kontroly jsou v `journey.mjs`. S3 až S14 zůstávají otevřené. Text níže popisuje stav před opravou.

## Odpovědi na otázky

| Otázka | Stav | Shrnutí |
| --- | --- | --- |
| Fungují bloky? | Ano, s jednou výhradou | Skládání myší i klávesnicí, Zpět, odložené bloky, uložení a otevření fungují. Úprava bloku hned po psaní v Pythonu se ale ztratí (S2). |
| Pomáhá diagnostika? | Většinou ano | Z 243 vlastních chybných programů dostala velká většina přesnou českou radu na správném řádku. U 71 správných programů nebyla žádná falešná výtka. Horší rady jsou v S3, S4 a S7 až S10. |
| Dá se napsat a najít, co začátečník potřebuje? | Napsat ano, najít zčásti | „Odpor“ ve výběru součástek ani „ledka“ ve wiki nic nenajdou (S5). |
| Je wiki správná a propojená? | Ano | V přečtených textech jsem věcnou chybu nenašel. Ukázky u principů dávají popsaný výsledek. Odkazy i ‹ Zpět fungují. |
| Jsou návody dobré? | Ano | „Maják SOS“ a „Joystick · Souřadnice“ jsem prošel celé včetně zapojení. Výsledek se shodoval se vzorem. |
| Odpovídá simulace Picu? | Většinou ano | `sleep` a `ticks_ms` drží rychlost i pauzu, `time.time()` ne (S6). S fyzickou deskou jsem nesrovnával. |
| Klávesnice a okno 1024 × 720 | Ano | Nic nepřetéká. Tab projde ovládací prvky ve smysluplném pořadí. Drobnosti jsou S11 a S12. |

**Počty:** 0 × P1, 5 × P2, 9 × P3. P1 = chybný výsledek nebo ztráta práce, P2 = začátečníka při běžném používání zmate nebo zdrží, P3 = drobnost, vzácný vstup nebo námět.

**Pořadí oprav:** S2 (vznikl opravou R1 z AUDIT-7), S1 a S3 (krátké opravy), potom S4 a S5.

## Nálezy P2

### S1 · Zpět v Pythonu přesune kurzor na začátek programu

- **Kroky:** v editoru připsat něco na konec třetího řádku, stisknout Ctrl+Z a psát dál.
- **Skutečnost:** další znak se objeví na začátku prvního řádku. Z `barva = "modra"` vznikne `Qbarva = "modra"`.
- **Očekávání:** kurzor zůstane u vrácené změny.
- **Ověřeno:** v prohlížeči čtyřikrát, se dvěma programy, v režimech Python i Vedle sebe. Když byl kurzor na konci programu, zůstal tam.
- **Příčina:** `src/Editor.tsx:160`. Každá změna textu zvenčí nahradí celý dokument (`from: 0, to: v.state.doc.length`), takže se poloha kurzoru ztratí. Stejné je to v základním commitu.
- **Oprava:** nahradit jen odlišný úsek mezi společným začátkem a koncem textu a kurzor dát na jeho konec.

### S2 · Úprava bloku krátce po psaní v Pythonu se beze slova ztratí

- **Kroky:** Vedle sebe, na konec programu dopsat `print("b")` a hned v bloku přepsat 5 na 88.
- **Skutečnost:** hodnota se vrátí na 5 a v Pythonu se nezmění nic. Stejně zmizí blok vložený z nabídky a vymaže se rozepsané hledání.
- **Očekávání:** úprava platí, nebo se plocha do obnovení zjevně zamkne.
- **Ověřeno:** v prohlížeči s více programy. Úprava dokončená 320 a 514 ms po poslední klávese se ztratila, od 600 ms zůstala. Zopakováno s čekáním 100 a 250 ms (ztráta) a 900 ms (v pořádku). Při čtyřikrát zpomaleném procesoru se ztratila i úprava dokončená po 1023 ms.
- **Příčina:** `src/main.tsx:693`. Dokud běží časovač `refresh.current`, změna z bloků se neuloží. Obnova pak bloky přepíše z Pythonu. Čekání je 400 až 2000 ms podle rychlosti počítače (`src/main.tsx:360`). Hledání maže `setQuery('')` v `src/Blocks.tsx`. Časovač přibyl s opravou R1, v základním commitu není.
- **Oprava:** při stisku myši nebo klávesy v panelu bloků čekající obnovu hned provést a teprve potom úpravu přijmout. Hledání při obnově nemazat.
- Jde o ztrátu jedné drobné úpravy, kterou student hned vidí. Proto P2, ne P1.

### S3 · Spojení textu s desetinným číslem dostane nejasnou radu

- **Kroky:** spustit `print("Teplota: " + 21.5)`.
- **Skutečnost:** „Zkontroluj druh hodnoty v políčku. Číslo v uvozovkách je text.“ U celého čísla rada správně nabídne `str`. Teplota i napětí přitom vycházejí jako desetinná čísla.
- **Očekávání:** stejná rada jako u celého čísla nebo seznamu, tedy čárka v `print` nebo `str(…)`.
- **Ověřeno:** ve workeru dvakrát, v prohlížeči s číslem i s napětím z ADC.
- **Příčina:** podmínka v `src/trace.ts:265` hledá v hlášení jen `int` nebo `concat`, chybí `float`.
- **Oprava:** doplnit `float` a použít text, který už dostává seznam a slovník.

### S4 · Zapomenuté odsazení uprostřed smyčky: rada míří na správný řádek

```python
for i in range(3):
    a = i * 2
print(a)
    print("dal")
```

- **Skutečnost:** Chyby i Terminál píšou k řádku 4 „Řádek je odsazený navíc. Vrať ho na začátek řádku.“ Kdo poslechne, vyřadí ze smyčky i správný příkaz. Program pak běží, ale dělá něco jiného. U `while True:` přidají Chyby i správnou radu k prostřednímu řádku, Terminál ne.
- **Očekávání:** upozornit, že řádek nad ním možná patří do smyčky.
- **Ověřeno:** tři programy ve workeru, jeden v prohlížeči.
- **Příčina:** `src/diagnostics.ts:368–369` porovnává jen odsazení řádku těsně nad chybou.
- **Oprava:** když předchozí blok končí stejným odsazením, jaké má označený řádek, označit neodsazený řádek mezi nimi: „Patří tento řádek do smyčky? Odsaď ho o čtyři mezery.“

### S5 · Hledání součástek, bloků a wiki nezná běžná slova

| Místo | Nenajde nic | Najde něco jiného |
| --- | --- | --- |
| Výběr součástky | odpor, světlo, teplota, ledka, reproduktor, vodič, drát | |
| Wiki | ledka, rozsvítit ledku, co je proměnná, délka seznamu, main.py, IndentationError, chyba odsazení, semafor, tabulátor | uložit (přiřazení do proměnné), zkrat (odeber poslední položku), graf (jen displej) |
| Hledat blok | stmívat, otázka, input | jinak (nejdřív slovník), není (chybí `not`), for (nejdřív text s hodnotami) |

- **Kroky:** ＋ Součástka a „odpor“. Díl se jmenuje Rezistor a popis zní „Omezení proudu“.
- **Očekávání:** rezistor, snímač světla, teploměr. Wiki vysvětlí i uložení práce a spuštění na desce. Takové téma jsem v ní nenašel.
- **Ověřeno:** v prohlížeči, wiki a bloky dvakrát, součástky jednou a kontrolou podmínky v kódu. Filtr „Jen podle importů“ byl vypnutý.
- **Příčina:** `src/Catalog.tsx:21` hledá zadaný text jen v názvu a popisu. Wiki v `src/wikiBlocks.ts:50` potřebuje shodu u každého slova dotazu, takže stačí jedno neznámé. Slova pro bloky jsou v `searchKeywords` a `everyday` v `src/values.ts`.
- **Oprava:** přidat součástkám hovorová slova a sdílet je s wiki. U víceslovného dotazu vynechat „co je“ a nabídnout i částečnou shodu. Název chyby vést na téma o chybách.

## Drobnosti P3

- **S6 · `time.time()` nesleduje rychlost ani pauzu simulace.** Program měří `sleep(2)`: při 0,25× vyjde 8,01, při 4× asi 0,5, s pauzou 2,5 s vyjde 4,54. Vrací navíc desetinné číslo, Pico podle dokumentace celé sekundy. Ověřeno v prohlížeči, 4× dvakrát. Příčina: `src/sim.worker.js:299` předává `time.time` beze změny. Oprava: počítat z `bridge.now()` a zaokrouhlit dolů.
- **S7 · Dva příkazy na jednom řádku.** `print("a") print("b")`, `x = 5 print(x)`, `a = 1 b = 2` a jednořádkové `if … else` dostanou jen „Zkontroluj odsazení, závorky a dvojtečky“. U `led.on() sleep(1)` je rada přesná. Příčina: `src/diagnostics.ts:179` vynechává klíčová slova, mezi která patří i `print` (řádek 21), a vyžaduje závorku před druhým příkazem. Ověřeno dvakrát.
- **S8 · Nepřesné rady.** Každý vstup ověřen dvakrát ve workeru:
  - `else:` odsazené o dvě mezery má i druhou, falešnou výtku „Pod hlavičku odsaď příkaz“. Tělo tam je (`src/diagnostics.ts:365`).
  - `if barva == zelená:` radí název bez diakritiky, chybí ale uvozovky (`src/diagnostics.ts:358`).
  - `jméno = "Eva"` a `print(jmeno)`: Terminál radí dát text do uvozovek. Hledání podobných jmen v `src/trace.ts` používá `\w`, které české znaky nezná.
  - `g.of()` nabídne `on` místo `off` (`nearest`, `src/trace.ts:37`, při shodě vyhrává první).
  - `print(a b)` s existujícími `a` a `b` radí uvozovky, chybí čárka (`src/diagnostics.ts:172`).
  - `for i in range(seznam)` mluví o porovnávání kolekcí (`src/trace.ts:254`). Lepší je `for x in seznam`.
- **S9 · Tiché omyly.** Bez upozornění projde:
  - `cislo = 5` a `if cislo == "5"`, stejně `randint(…) == "6"`. Opačný směr Chyby hlásí (`src/diagnostics.ts:515–516`).
  - `{"pes" "dog"}` bez dvojtečky.
  - Tlačítko bez klidové hodnoty nebo se špatnou, když je zapsané jako `machine.Pin(14, machine.Pin.IN)`, `Pin(14)` nebo s `pull=`. Simulace pak čte pořád nulu. `src/model.ts:185–197` zná jen tvar `Pin(14, Pin.IN, …)`. Zápis `machine.Pin` ověřen přímo i v prohlížeči, ostatní jen přímo.
- **S10 · LED bez signálu dostane falešnou výtku k polaritě.** Správně otočená LED bez vodiče ke GPIO nebo připojená na 3V3 hlásí vedle „Chybí signál GPIO“ i „Dodrž polaritu“. Začátečník ji může zbytečně otočit. Zemi už řeší vlastní hlášení, signál ne. Příčina: `src/model.ts:169`. Oprava: polaritu hlásit, jen když jsou připojené oba konce. Ověřeno přímo i v prohlížeči.
- **S11 · Chybný Python v čerstvě otevřeném souboru .py.** Bloky zešednou bez vysvětlení, lišta nad nimi chybí. Z klávesnice jde vložit blok, který se v Pythonu ani v uloženém souboru neobjeví. Příčina: lišta (`src/main.tsx:642`) i `inert` (`src/Blocks.tsx:724`) čekají na `draftBase`, které projekt bez rozložení nemá. Myš blokuje jen styl. Ověřeno třemi programy.
- **S12 · Enter v Hledat blok nic neudělá, když chybí import.** Po „čekej“ se nabídne „+ Přidat import time.sleep_ms“. Enter ani šipky ho nevyberou a nic to neřekne. Myší tlačítko funguje. Příčina: `insert` v `src/Blocks.tsx:423` zná jen bloky. Ověřeno třikrát.
- **S13 · Jedno Ctrl+Z smaže i několik řádků.** Při plynulém psaní zmizely čtyři řádky najednou, Znovu je vrátilo. Příčina: `src/main.tsx:335` spojuje úpravy s odstupem do 550 ms bez omezení. Oprava: začít nový krok po Enteru. Ověřeno dvakrát.
- **S14 · Přepínání mezi Pythonem a bloky nechává v paměti staré plochy.** Program o 53 řádcích: 12,8 MB na začátku, 47,5 MB po 120 přepnutích, uzlů stránky 6 600 a 82 400. Po klidu se nic neuvolnilo. Dvacet obnov při psaní už paměť nezvedlo. Příčina: přepnutí plochu zruší a vytvoří znovu (`src/Blocks.tsx:683–687`), koš (`trashcan: true`, řádek 83) v Blockly 12.5.1 svou nabídku neruší a ta drží celou plochu. Potvrzuje to snímek paměti. Oprava: plochu při skrytí ponechat, nebo nabídku koše zrušit. Ověřeno třemi běhy.

## Stav nálezů z AUDIT-7.md

| Nález | Stav | Jak ověřeno |
| --- | --- | --- |
| R1 pomalé psaní | Opraveno, oprava přinesla S2 | 32 řádků, procesor zpomalený 4×: úhoz nejvýš 90 ms, dříve 1,8 až 2,4 s. Při 92 řádcích 155 ms. |
| R2 růst paměti při psaní | Opraveno, zbytek v S14 | 90 úprav: 12,8 → 20,4 MB a dál bez růstu. Přepínání režimů paměť stále zvedá. |
| R3 `while … else` a odložený blok | Opraveno | Program z nálezu, 5 přepsáno na 7, odložený blok zůstal. |
| R4 chybějící import | Opraveno | A i B: lišta i Chyby jmenují import, B nabízí tlačítko. |
| R5 rady posílající jinam | Opraveno, obměna v S3 | Všech šest vstupů a obměny (`while True::`, slovník, `7cm`). |
| R6 hledání | Opraveno pro slova z nálezu | 16 slov v paletě. Další slova chybí (S5). |
| R7 čas a rychlost | Opraveno pro `ticks_ms` | 0,25×, 1×, 4×, pauza a krokování. `time.time()` zůstává (S6). |
| R8 závorka navíc | Opraveno | `[ ]`, `( )` přes řádky, `{}` a `"""` psané po znacích. |
| R9 vkládání klávesnicí | Opraveno | „vypiš“ po „vestavěná LED“ přišlo do smyčky. |
| R10 obecné rady | Opraveno | Všechny vstupy z nálezu. LED bez GND má vlastní hlášení, bez signálu ne (S10). |
| R11 tiché omyly | Opraveno, obměny v S9 | Všechny vstupy z nálezu kromě rezistoru 1 Ω. Ten jsem zkoušel s 10 Ω a výtku dostal. |

Jediná nová chyba, kterou opravy přinesly, je S2.

## Co funguje dobře

- 71 správných programů se převedlo na bloky a zpět beze změny.
- Program složený z bloků myší, mazání, kopírování a odložené bloky. Uložený a znovu otevřený projekt je shodný včetně rozložení.
- Rychlé střídání: přepnutí do Bloků, Zpět, Znovu, simulace i uložení hned po psaní nic neztratí. Výjimkou je S2.
- Kontrola zapojení ve 43 obvodech odhalila zkrat, obrácenou LED i bzučák, chybějící rezistor, příliš malý odpor, špatný vývod, 5 V i nožky ve stejné řadě. Správná základní zapojení prošla bez výtky.
- Zapojení LED myší, přesun součástky a Zpět. Zastavení nekonečné smyčky trvá asi 0,1 s.
- Prošlo 1328 testů Vitest, `smoke.mjs`, `journey.mjs` a `lessons.mjs` pro šest ukázek (RGB LED, Maják SOS, Servo, Joystick, Hrací kostka, Jingle Bells).

## Domněnky

- Simulace počítá desetinná čísla přesněji než Pico: `1 / 3` vypíše `0.3333333333333333`, deska podle všeho asi sedm platných číslic. Wiki ani README rozdíl nezmiňují.
- Na slabém Chromebooku bude okno pro S2 delší. Měřil jsem jen zpomalený procesor.

## Neověřeno

- Fyzické Pico W a WH, sériový přenos a skutečné součástky.
- Chromebook, macOS, Edge, skutečný touchpad a čtečka obrazovky.
- Přihlášení, ukládání online a offline režim.
- Úprava polí a přesun bloků na ploše jen klávesnicí.
- Ruční vedení šipek jsem sám nezkoušel, pokrývá ho `journey.mjs`.
- Zbylých 36 návodů jsem nečetl, `lessons.mjs` jsem pustil jen pro šest ukázek. Celou wiki jsem nečetl slovo od slova.
