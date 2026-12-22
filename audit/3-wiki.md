# Audit projektové wiki (záložka Nápověda)

Rozsah: `src/Editor.tsx` 223–335 (Principy, Help, WikiText), `src/wikiText.ts`, `src/wikiBlocks.ts`, `src/python.ts` (help), `src/partPurpose.ts`, `src/registry.ts`, `src/WiringGuide.tsx`, `src/kit.ts`, `src/extensions.ts`, `src/BlockHelp.tsx`, `src/WikiPreview.tsx`, `src/Tutorial.tsx`, `src/trace.ts` (errorHelp).
Ověřeno spuštěním `npx vitest run src/wiki.test.ts`: wiki má **150 hesel bloků** (151 testů prošlo), **41 součástek** (board + 40 druhů) a **10 Principů**. Mapu součástka → ukázka jsem získal z `example(i).circuit.parts` (jen čtení, repozitář beze změny).

---

## Souhrnné hodnocení

| Oblast | Známka | Shrnutí |
| --- | --- | --- |
| Texty k blokům (wikiText.ts) | **B** | Jazykově pečlivé, krátké věty, konkrétní čísla, srovnání s podobným blokem („místo toho použij…“). Málo věcných chyb. Slabina: předpokládají pojmy, které nikde nevysvětlují. Navíc je moc hesel a některá se opakují. |
| Krátké help v python.ts | **C** | Často je moc odborné nebo přeplněné (u LED zmiňuje relé, LR7843, motor a diodu). Opakuje wikiText, nebo je naopak příliš strohé („Nastaví vysokou úroveň.“). |
| Součástky | **D** | K čemu díl je, popisují 1–3 věty a obvykle správně. **Chybí ale celá část „jak to použiju v programu“**: jaký blok, ukázka kódu, typická chyba, ve které ukázce díl je. Zapojení je v samostatném dialogu a plné zkratek (VBUS, nSLEEP, /OE, QH′). |
| Principy | **C** | 10 dobrých, ale hustých témat. Úplně chybí úvod pro nováčka: co je program, datové typy, uvozovky, pojmenování, komentáře, čtení chyb, Ohmův zákon, nepájivé pole, polarita, bezpečnost, bity a hex. |
| Prokliky | **F** | **Žádné odkazy mezi tématy neexistují.** `WikiText` umí jen tučné písmo a `kód` (Editor.tsx:250–255). Principy a součástky nemají ani ID, na které by šel odkaz. |
| Struktura a hledání | **C** | Filtr i hledání bez diakritiky fungují. Jenže 150 hesel bloků je vykresleno jako plné, nesbalené články. Většina nadpisů začíná „… =“, takže řazení podle nadpisu nefunguje a seznam se špatně prochází očima. |

Celkově: na rychlou nápovědu pro někoho, kdo už ví, co hledá, je wiki dobrá. **Pro úplného začátečníka zatím není průvodcem.** Chybí vstupní cesta, glosář a prokliky. U součástek chybí vazba na bloky a ukázky.

---

## Zjištění

### W1 · Wiki nemá žádné prokliky · P1
- **Důkaz:** `Editor.tsx:250–255`. `WikiText` rozpozná jen `**…**`, `` `…` `` a seznam zkratek (LED|PWM|ADC|GPIO…), které jen ztuční. Principy (`Editor.tsx:289`) a součástky (`:294`) nemají `id`, kotvu ani `data-wiki`. ID mají jen články bloků (`data-wiki={entry.id}`, `:313`), ale nic na ně neodkazuje. BlockHelp (pravý klik na blok, `BlockHelp.tsx:96–110`), WiringGuide, Výuka (`Tutorial.tsx:92`) ani chybová hlášení (`trace.ts:35–45`) do wiki neodkazují.
- **Dopad:** Student narazí na „střída“, „PULL_UP“ nebo „0x3C“ a nemá kam kliknout. Uživatel výslovně chce prokliky mezi tématy.
- **Řešení:** viz kapitola *Návrh prokliků* (syntaxe `[[…]]`, registr témat, automatická sekce „Související“, historie a tlačítko Zpět, hluboké odkazy).
- **Hotovo když:** každé téma má stabilní ID. WikiText vykreslí `[[cíl|text]]` jako odkaz. Test ověří, že všechny cíle existují. Z bloku, součástky, kroku Výuky i chybového hlášení se lze jedním klikem dostat na heslo.

### W2 · Součástky nevysvětlují použití v programu · P1
- **Důkaz:** `Editor.tsx:294–301`: heslo = obrázek, název, `desc`, `purpose` a tlačítko „Zapojení a importy“. `WiringGuide.tsx:17–24` ukáže jen materiál, piny, import a soubor ovladače. Nikde není uvedeno, kterým blokem díl pojmenovat a jakými bloky ho ovládat či číst. Chybí i ukázka kódu, typická chyba a odkaz na ukázkový projekt.
- **Dopad:** Student ví, co je LED, ale neví, že potřebuje „výstup GP“ v *Připojení komponent* a „zapni“ v *Ovládání komponent*. Vazba díl → blok je přitom pro začátečníka klíčová.
- **Řešení:** do každého hesla součástky přidat pevnou šablonu:
  1. **K čemu je** (stávající `purpose`, rozšířit o „jak ho poznáš“: dlouhá nožička, proužek…),
  2. **Zapojení v kostce** (1 věta + odkaz na dialog),
  3. **V programu**: konstrukční blok (odkaz) + 2–4 hlavní příkazy (odkazy) + mini-kód vygenerovaný z `defs` přes `render()`,
  4. **Typická chyba** (1–2 body),
  5. **Vyzkoušej v ukázce** (seznam ukázek spočítaný automaticky z `example(i).circuit.parts`, proklik do Výuky).
  Mapu díl → bloky zapsat ručně jako `partBlocks: Record<partId, {make:string[], use:string[]}>` (např. `led:{make:['led','pwm'],use:['on','off','toggle','write','duty','percent']}`) a pokrýt testem: každý díl kromě pasivních má aspoň jeden `make`.
- **Hotovo když:** všech 41 hesel má sekce 1–5 (pasivní díly bez sekce 3, místo ní „V programu se neobjeví, jde jen o zapojení“). Test `wiki.test.ts` ověří, že každý `make`/`use` odkazuje na existující blok.

### W3 · Chybí glosář. Základní pojmy se používají bez vysvětlení · P1
- **Důkaz (výběr):**
  - „střída“: `python.ts:192` „Střídou měníš jas LED“, `wikiText.ts:20` (nikde definice; „perioda“ jen v `Editor.tsx:241`),
  - „stupnice“ 0–65535: `wikiText.ts:29`, `Editor.tsx:241` (proč zrovna 65535?),
  - „bit / maska / váha“: `python.ts:124,126,127`, `wikiText.ts:40,42,43`,
  - šestnáctková soustava: `Editor.tsx:243` „šestnáctkovému zápisu `0x3C`“, `python.ts:152`,
  - „parametr“: `Editor.tsx:235`, „výjimka“: `python.ts:374`, „await / úloha“: `wikiText.ts:8–9`,
  - elektronika: „úbytek napětí“ `partPurpose.ts:21`, „dělič“ `partPurpose.ts:8`, „MOSFET“ `:17`, „VBUS“ `registry.ts:45`, „nSLEEP“ `extensions.ts:11`, „/MR, /OE, QH′“ `kit.ts:38`, „vysoká úroveň“ `python.ts:203`.
- **Dopad:** Student se zasekne na slově, které neumí dohledat. Hledání ve wiki ho pošle na desítky hesel, kde se pojem jen *používá*.
- **Řešení:** nová sekce **Pojmy** (glosář, ~70 hesel, viz seznam níže). Každé heslo má 1–2 věty, příklad z aplikace a odkazy na související principy, bloky a součástky. První výskyt pojmu v textu se automaticky podtrhne jako odkaz (náhrada stávajícího ztučňování zkratek, `Editor.tsx:251`).
- **Hotovo když:** každý pojem ze seznamu má heslo. Test ověří, že každý term z glosáře se ve wiki někde vyskytuje a každé heslo má aspoň 1 odkaz.

### W4 · Principy nepokrývají úplné základy · P1
- **Důkaz:** `Editor.tsx:223–244`. Hned první téma „Jak číst bloky a Python“ předpokládá import, funkci i `main`. Chybí program a pořadí, datové typy, uvozovky, pojmenování, komentáře, čtení chyby, Ohmův zákon, nepájivé pole, polarita, bezpečnost, bity a hex, čas bez čekání, úlohy, Wi-Fi.
- **Řešení:** rozšířit na ~28 témat v pořadí učební cesty (viz *Vzorové texty* a navržené pořadí). Principy rozdělit do tří skupin: **Programování**, **Elektronika**, **Pokročilé**.
- **Hotovo když:** Principy obsahují navržená témata ve stanoveném pořadí a každé má: kód → výklad → „Zkus“ (otázka) → odkazy. `journey.mjs:194–197` upravit na nové pořadí.

### W5 · 150 hesel bloků je dlouhá zeď. Nadpisy se špatně prochází · P2
- **Důkaz:** `Editor.tsx:312–331` vykreslí každé heslo jako plný `<article>` s help, wikiText, kódem a tlačítkem. V režimu „Vše“ je na stránce 10 + 41 + 150 položek. Nadpisy vznikají z popisku bloku (`wikiBlocks.ts:58–60`): přes 60 hesel začíná „… =“ („… = výstup GP …“, „… = Teplota (°C) z …“). Proto `rank()` (`Editor.tsx:273`), které řadí podle `startsWith`, u většiny dotazů nic nezmění. Hledání „LED“ najde „… = výstup GP …“ až mezi ostatními.
- **Řešení:**
  - Hesla bloků sbalit do `<details>` jako součástky. Rozbalit jen při hledání s ≤ 5 výsledky nebo při příchodu přes odkaz.
  - Přidat lidský nadpis (`titles` ve `wikiBlocks.ts` rozšířit na všechna hesla): „Výstup (LED, relé) · `led = Pin(0, Pin.OUT)`“. Popisek bloku dát do podtitulku.
  - V sekci Bloky seskupit hesla pod mezititulky podle kategorie palety ve stejném pořadí jako v nabídce bloků.
  - Sloučit hodnotu a příkaz téhož měření do jednoho hesla se dvěma podobami (viz W6). Tím se počet sníží zhruba na 115.
- **Hotovo když:** výchozí pohled Bloků ukazuje jen sbalené nadpisy seskupené po kategoriích. Každý nadpis začíná slovem, ne „…“. Hledání „led“ dá jako první výstup GP, zapni, vypni a přepni.

### W6 · Duplicitní hesla a opakování help + wikiText · P2
- **Důkaz:**
  - 11 dvojic hodnota a příkaz čidel (`Teplota (°C) · hodnota` × `… = Teplota (°C) z …`) má stejný `textKey` → identický text (`wikiBlocks.ts:66`, `wikiText.ts:160–165`).
  - `accel_x/y/z` × 2 podoby = 6 hesel se stejným textem (`wikiText.ts:161–164`).
  - `options` a `sequence` sdílejí text `choice` (`wikiText.ts:145`).
  - Help a wikiText říkají totéž: `range` (`python.ts:294` „range(5) vrátí postupně čísla 0 až 4“ × `wikiText.ts:94`), `i2c` (`python.ts:146` × `wikiText.ts:60`), `list` (`python.ts:339` × `wikiText.ts:106`), `percent`, `ticks`.
  - U n-tice je zvláštní text natvrdo v komponentě (`Editor.tsx:316–318`) a help se schovává podmínkou `entry.id!=='tuple'`.
- **Řešení:** Jasně oddělit role. **help = co blok dělá** (1 věta, bez žargonu, zobrazí se i v Blockly tooltipu). **wikiText = kdy a jak ho použít** + příklad + rozdíl oproti podobnému bloku. Duplicitní hesla sloučit. Speciální text n-tice přesunout do `wikiText.ts` (klíč `tupleUse`).
- **Hotovo když:** žádné dvě položky v seznamu nemají shodný text. V `Editor.tsx` nezůstanou výjimky podle `id` pro text.

### W7 · Krátké help je přeplněné nebo zavádějící · P2
- **Důkaz:**
  - `python.ts:168` (výstup, první blok každého začátečníka): „…SIG relé Grove nebo PWM modulu LR7843. Motor vyžaduje samostatný zdroj a ochrannou diodu.“
  - `python.ts:176` (vstup): „Pro PIR zvol PULL_DOWN a ověř, že OUT nepřekročí 3,3 V.“
  - `python.ts:184` (ADC): „Grove Sound na 5 V potřebuje dělič před ADC.“
  - `python.ts:127` (sendByte): „Nejprve odešli nejvyšší bit…“. Je to rozkazovací způsob, ale bit odesílá blok sám, student nic dělat nemusí.
  - `python.ts:203–204`: „Nastaví vysokou úroveň / nízkou úroveň.“ Pojem „úroveň“ není vysvětlen. U LED proti zemi stačí „rozsvítí (nastaví 1 = 3,3 V)“.
  - `python.ts:263`: „Časovač používej s ticks_diff().“ Jde o časovou značku, ne o časovač.
- **Řešení:** help zkrátit na jednu větu pro začátečníka. Speciální případy (PIR, Grove Sound, LR7843) přesunout do hesel příslušných součástek a z help na ně jen odkázat. Přepsat sendByte: „Pošle osm bitů najednou; QA dostane nejnižší bit (váha 1).“
- **Hotovo když:** help u Komponent a Ovládání má ≤ 120 znaků a nezmiňuje jiné součástky než tu, kterou blok typicky ovládá.

### W8 · Nekonzistentní terminologie · P2
- **Důkaz a návrh sjednocení:**
  - „odběr“ znamená měření (`wikiText.ts:57` „spusť jeden odběr“) i spotřebu proudu (`registry.ts:40` „s malým odběrem“). U DHT používat **„měření“**.
  - Střída: „podíl času v zapnutém stavu“ (`python.ts:226`), „délka impulzu“ (`lessonNotes` 3, „pro řízení délky impulzu“), „sled pulzů“ (`wikiText.ts:20`). Zavést jeden pojem **střída** s odkazem do glosáře.
  - Části programu: Principy píší „Importy → Komponenty → Proměnné → Funkce → main“ (`Editor.tsx:224`), plocha a Výuka „Připojení komponent“, „Počáteční proměnné“, „Program · main“. Použít **přesné názvy částí z plochy**.
  - Kategorie palety „Kontejnery“ obsahuje i `def`, `return` a `global` (`values.ts:29–30`). Lekce proto říká „Do Funkcí vlož z Kontejnerů ‚definuj‘“, což začátečník nečeká. Buď kategorii přejmenovat („Proměnné a funkce“), nebo to heslo `def` výslovně uvede (viz W9).
  - „Breadboard“ (`registry.ts:67`) je jediný anglický název součástky. Má být **Nepájivé pole**.
  - „Terminál“ a „terminál“ (`Editor.tsx:227` × `wikiText.ts:115`), „vývod“, „pin“ a „GPIO“ střídavě. Zavést pravidlo: **GP4 = číslo v kódu, vývod 6 = fyzické místo na desce**.
- **Hotovo když:** v `src/*.ts(x)` se „odběr“ nevyskytuje ve smyslu měření. Názvy částí plochy se ve wiki shodují s plochou. V repozitáři je krátký slovníček stylu (např. v AGENTS.md nebo `docs/styl-wiki.md`).

### W9 · Heslo bloku neříká dost jasně, kde blok najdu a kam ho dám · P2
- **Důkaz:** `Editor.tsx:314` ukazuje jen `{entry.group} · Příkaz`, tedy kategorii palety. Neuvádí, do které části plochy blok patří (Importy / Připojení komponent / Program · main), ani podmínku, kdy se v nabídce objeví (po importu nebo po pojmenování součástky; Výuka to vysvětluje v `Tutorial.tsx` „Nejprve připoj importy…“).
- **Řešení:** řádek „**Najdeš:** Nabídka › Ovládání komponent · **Patří do:** Program · main · **Objeví se po:** importu `Pin` a vytvoření výstupu“. Data odvodit z `category()` ve `values.ts` a z požadavků v `imports()`.
- **Hotovo když:** každé heslo bloku má řádek Najdeš / Patří do. U bloků podmíněných importem je uvedena podmínka.

### W10 · Principy jsou husté a čtou se v nesprávném pořadí · P2
- **Důkaz:** `Editor.tsx:291` vykreslí výklad **před** kódem, i když text na kód odkazuje („Z původní dvojky tak vznikne trojka“). Téma 1 má místo kódu šipkový diagram v `<pre>`. „Digitální vstup“ (`:239`) vysvětluje příčinu nejasně: „při stisku vrátí 0, protože vstup je přitažený k napájení jen přes odpor“. Chybí, že stisk vstup spojí se zemí. Principy nemají tlačítko Vyzkoušet ani Vložit, ačkoli bloky ho mají (`WikiPreview`). Otázku k vyzkoušení nemá žádné téma.
- **Řešení:** pořadí *Kód → Co se stane → Proč → Zkus si → Související*. Doplnit tlačítko „Vložit ukázku“ přes `insert`. Rozdělit téma „ADC a PWM“ na dvě.
- **Hotovo když:** každý princip má otázku „Zkus“ a aspoň 2 odkazy. Výklad navazuje na kód zobrazený nad ním.

### W11 · Věcné nepřesnosti a chybějící upozornění · P2
Ověřeno proti MicroPythonu (port RP2) a proti `public/tm1637.py`:
- **Správně:** `tm_brightness` (úroveň 0 = 1/16 pulzu, tedy stále svítí; `tm1637.py:100–103`), `tm_number` −999…9999 a zarovnání doprava (`:163–168`), `tm_temperature` −9…99 (`:180–188`), `ticks_diff` a přetečení (RP2: `ticks_ms` se přetočí po 2³⁰ ms ≈ 12,4 dne, rozdíl platí pro intervaly < polovina), `int(-3.9) == -3`, 25 % → 16384, servo 3277 + 18,2·úhel (1–2 ms při 50 Hz), GP4 = fyzický vývod 6, `scan()` vrací desítková čísla, 0x3C = 60.
- **Doplnit:**
  - `round` v MicroPythonu i CPythonu zaokrouhluje **na sudou**: `round(2.5) == 2`, `round(3.5) == 4`. Heslo `round` (`wikiText.ts:129`) to neříká a `tm_temperature` (`:74`) doporučuje `round(teplota)`. Přidat větu a příklad.
  - PWM bez frekvence: vzory `led = PWM(Pin(4))` + `duty_u16` (`BlockHelp.tsx:16–17`, `python.ts:189`) frekvenci nenastavují, kdežto Princip používá `freq=1000` (`Editor.tsx:240`). Na RP2 doporučuji frekvenci vždy nastavit. Sjednotit vzory (blok PWM s volitelnou frekvencí, nebo `freq` hned pod ním).
  - `sendByte` help (W7) je zavádějící.
  - `climate` „čekej aspoň 2 s“ platí pro DHT22, DHT11 zvládne 1 s. Je to v pořádku, ale můžeš to upřesnit.
- **Hotovo když:** heslo `round` obsahuje příklad 2.5 → 2. Všechny vzory PWM nastavují frekvenci.

### W12 · Pravý klik na blok ukazuje jiný text než wiki · P2
- **Důkaz:** `BlockHelp.tsx:51–94` sestavuje vlastní nápovědu (help + obecné `usage` + vlastní `samples`) a nepoužívá `wikiText`. Ve wiki je tak třetí, odlišná sada příkladů (`samples` × `ExampleCode` × `WikiPreview`).
- **Řešení:** BlockHelp = help + wikiText + příklad + tlačítko **„Otevřít ve wiki“**. Jeden zdroj příkladů (`samples` přesunout vedle `wikiText`).
- **Hotovo když:** text v BlockHelp a ve wiki je pro stejný blok shodný a dialog má proklik.

### W13 · Dialog zapojení je pro začátečníka moc odborný · P2
- **Důkaz:** `kit.ts:38` „DS data · CLK posun · LAT přenos · /OE na zem · /MR a VCC na 3V3“, `extensions.ts:11` „Kanál A modulu s aktivním nSLEEP“, `registry.ts:45` „VBUS“, `kit.ts:47` (supply, 4 věty o zemích). `WiringGuide.tsx:20` jen vypíše dvojice pin → cíl bez pořadí kroků a bez vysvětlení 3V3, GND a VBUS. Kalkulačka rezistoru (`Electronics.tsx`) vzorec ukazuje, ale nevysvětluje Ohmův zákon a neodkazuje na něj.
- **Řešení:** očíslované kroky („1. Zasuň LED dlouhou nožičkou do …“), zkratky jako odkazy do glosáře, odkaz na princip Ohmův zákon a na Bezpečnost. Dialog doplnit o odkaz „Celé heslo ve wiki“.
- **Hotovo když:** každá zkratka v dialogu je odkaz do glosáře a každý dialog má aspoň jeden odkaz na princip.

### W14 · Hledání bez synonym a s ostrým filtrem · P3
- **Důkaz:** `Editor.tsx:264–275`: všechna slova dotazu musí být v textu jako podřetězec. Synonyma jsou jen výjimečně (`wikiBlocks.ts:63–64`: „sleep sekundy“). Dotazy „zpoždění“, „delay“, „světýlko“, „opakování“ nebo „proměnná bez háčků“ nenajdou nic vhodného.
- **Řešení:** pole `aliases` u každého tématu (glosář, princip, součástka, blok), např. `ms: ['pauza','zpoždění','delay','počkej']`. Zvýrazňovat nalezené slovo. Výsledky řadit podle typu: Pojem › Princip › Součástka › Blok.
- **Hotovo když:** test s 15 typickými dotazy začátečníka vrací očekávané heslo mezi prvními třemi.

### W15 · Ztučňování zkratek zahlcuje text · P3
- **Důkaz:** `Editor.tsx:251` ztuční každé LED, PWM, GND, GP\d+… Odstavec u LED nebo PWM je pak plný tučného písma, které nic nezvýrazňuje.
- **Řešení:** zrušit automatické ztučňování. Místo něj odkaz do glosáře jen u prvního výskytu v hesle.

### W16 · Pojmenování bez diakritiky se nikde nevysvětluje · P2
- **Důkaz:** příklady používají `pocet`, `dvakrat`, `tlacitko`, ale proč, wiki neříká. Slovník naopak používá klíč `"červená"` (`Editor.tsx:232`), což je jako text v pořádku, ale nováčka to zmate.
- **Řešení:** nový princip „Proměnná a pojmenování“ (vzorový text níže). Do hesel `set` a `def` přidat větu „Jméno piš bez háčků a mezer“.

### W17 · Testy kontrolují jen délku textu · P3
- **Důkaz:** `wiki.test.ts:22` `expect(wikiText(...).length).toBeGreaterThan(45)`.
- **Řešení:** testy na platnost odkazů, pokrytí glosáře, mapu díl → blok, neexistenci duplicitních textů a na to, že nadpisy nezačínají „…“.

---

## Tabulka součástek

Legenda: **OK** = dostačující pro začátečníka, **slabé** = je, ale chybí podstatné, **chybí** = není.
Sloupce *Program* (blok + kód), *Typická chyba* a *Ukázka* nejsou v hesle wiki zatím u **žádné** součástky (W2). Sloupec „Bloky / ukázky“ proto uvádí, co se má doplnit.

| Součástka (id) | K čemu (purpose) | Zapojení (dialog) | Co chybí / bloky k doplnění · ukázky |
| --- | --- | --- | --- |
| Breadboard (board) | OK | slabé | Přejmenovat na „Nepájivé pole“. Mezera E/F a lišty +/− jako obrázek. Patří spíš do Principů. |
| LED (led) | slabé | OK | Jak poznat anodu (delší nožička). Bloky `led`, `on`, `off`, `toggle`, `write`, `pwm`, `duty`. Chyba: obrácená LED / bez rezistoru. Ukázky 0, 1, 2, 7, 10–15, 29 |
| RGB LED (rgb) | slabé | slabé | Vysvětlit společnou katodu (je jen v `extra`). Bloky 3× `pwm` + `duty`/`percent`. Ukázka 16 |
| Rezistor (res) | OK | slabé | Ohmův zákon, barevný kód (kalkulačka je jen v dialogu). Ukázka 0 a další |
| Potenciometr (pot) | OK | OK | Střed na GP26. Bloky `adc`, `read_u16`/`analog`, `map`. Chyba: střed na 3V3. Ukázka 15 |
| Fotorezistor (ldr) | slabé | OK | Vysvětlit dělič (pojem). Bloky `adc`, `read_u16`. Ukázka 3 |
| Tlačítko (button) | OK | OK | Zákmity, přemostění mezery E/F. Bloky `button`, `value`, `read`, `on_press`. Chyba: čtu 1 při stisku (PULL_UP). Ukázky 1, 2, 11 |
| Bzučák (buzz) | slabé | OK | Aktivní vs. pasivní bzučák. Bloky `pwm`, `freq`, `percent`. Chyba: střída 0 = ticho. Ukázky 3, 4 |
| TM1637 (tm) | OK | slabé | Soubor `tm1637.py` jako krok. Bloky `tm`, `tm_*`. Ukázka 5 |
| LED sloupec (bar) | OK | slabé | Bloky `bar`, `level`, `bars` (bity!). Ukázka 17 |
| Sedmisegment (seven) | OK | slabé | Maska a bity bez vysvětlení. Bloky `seven`, `digit`, `segments`. Ukázka 19 |
| 74HC595 (shift) | slabé | slabé | Žargon /OE, /MR, QH′, pojem bit. Bloky `shift`, `sendByte`. Ukázka 18 |
| Grove LCD (lcd) | slabé | slabé | Převodník úrovní bez výkladu. Bloky `i2c`, `lcd`, `lcdLine`, `backlight`. Ukázka 23 |
| PIR (pir) | slabé | slabé | Doba náběhu čidla, výdrž signálu. Bloky `button` (PULL_DOWN), `value`. Ukázka 21 |
| MOSFET LR7843 (switchDC) | slabé | slabé | Pojem MOSFET/spínač. Bloky `led` nebo `pwm`, `percent`. Ukázky 24, 25 |
| Zdroj 5 V (supply) | OK | slabé | Pojem společná zem (pravidlo je jen v `kit.ts:47`). Ukázky 24–28, 31 |
| Čerpadlo (pump) | OK | slabé | „Nespouštěj nasucho“ je jen v dialogu. Bloky přes `switchDC`. Ukázka 24 |
| Kondenzátor (cap) | slabé | OK | Polarita jako obrázek, pojem náboj. Ukázky 24, 25 |
| Dioda 1N5819 (diode) | slabé | slabé | „Úbytek napětí“, Schottky. **Žádná ukázka** |
| Ochranná dioda (flyback) | OK | OK | Odkaz na motor. Ukázky 24, 25 |
| USB adaptér (usb) | slabé | slabé | Nejasné, k čemu ho začátečník potřebuje. **Žádná ukázka** |
| Grove Light (light) | OK | OK | Bloky `adc`, `read_u16`. Ukázka 20 |
| Grove Sound (sound) | OK | OK | Varování „5 V nepřipojuj přímo“ je jen ve Výuce. Ukázka 20 |
| Grove Relay (relay) | OK | OK | Bloky `led`, `on`, `off`. Ukázka 21 |
| Grove ultrazvuk (ranger) | OK | OK | Bloky `ranger`, `readCm`. Chyba: 0 = bez odezvy. Ukázka 22 |
| Grove DHT (climate) | slabé | OK | Pořadí `sample` → `celsius`. Bloky `climate`, `sampleDHT`, `celsius`, `relative`. Ukázka 23 |
| SHT31 (sht31) | OK | OK | Bloky `i2c`, `device`/`direct_sht31`, `sense_temperature`, `sense_humidity`, `asyncClimate`. Ukázka 9 |
| BME280 (bme280) | OK | OK | Pojem hPa. Ukázka 12 |
| LIS3DH (lis3dh) | slabé | OK | Jednotka g. Bloky `sense_accel_*`, `abs`. Ukázka 13 |
| BH1750 (bh1750) | OK | OK | Pojem lux. Bloky `sense_lux`, `asyncLight`. Ukázky 9, 10, 11 |
| VL53L0X (vl53l0x) | OK | slabé | Soubor `pie_vl53.py`. mm vs. cm. Ukázka 14 |
| DC motor (motor) | OK | slabé | Nikdy přímo na GPIO. Ukázky 25, 27 |
| Servo SG90 (servo) | OK | OK | Bloky `pwm`, `freq` 50, `servoAngle`. Chyba: zapomenutých 50 Hz. Ukázka 26 |
| H-můstek (bridgeDC) | OK | slabé | Žargon nSLEEP, A01/A02. Bloky 2× `led`/`pwm`. Ukázka 27 |
| Krokový motor (stepper) | OK | OK | Bloky `stepper`, `turnSteps`. Ukázka 28 |
| Tranzistor NPN (npn) | OK | OK | Vývody C, B, E jako obrázek. Bloky `led`. Ukázka 29 |
| Joystick (stick) | OK | OK | Bloky 2× `adc`, `button`. Ukázka 30 |
| WS2812B (strip) | OK | slabé | Převodník logiky. Bloky `strip`, `pixelRGB`. Ukázka 31 |
| Klávesnice 4×4 (keypad) | OK | OK | Bloky `keypad`, `keyRead`. Chyba: `"0"` vs `0`. Ukázka 32 |
| OLED (oled) | OK | OK | Bloky `i2c`, `oled`, `drawText`, `drawPoint`, `eraseOLED`. Ukázka 33 |

Shrnutí: „K čemu“ je OK u 27 ze 41, slabé u 14. „Zapojení“ je OK u 22, slabé u 19. Program, typická chyba a ukázka chybí u všech. Bez ukázky jsou `diode`, `usb` a `board`.

---

## Seznam pojmů do glosáře

**Programování:** program, příkaz, pořadí provádění, `main`, blok, hodnota, výraz, proměnná, přiřazení (`=` × `==`), jméno (bez diakritiky), datový typ, celé číslo, desetinné číslo (tečka), text/řetězec, uvozovky, logická hodnota True/False, porovnání, `and`/`or`/`not`, podmínka, větev, odsazení, dvojtečka, komentář, smyčka, průchod (iterace), `range`, index (od nuly), seznam, n-tice, slovník, klíč, funkce, definice × volání, parametr × argument, návratová hodnota, metoda (zápis s tečkou), objekt / pojmenovaná součástka, import, knihovna/modul, ovladač (soubor `.py` na Picu), výjimka / chyba, traceback, `try`/`except`, terminál, výpis, krokování, bod přerušení, úloha, `async`/`await`, plánovač, událost, časová značka (`ticks_ms`), přetočení čítače.

**Elektronika:** napětí (V), proud (A, mA), odpor (Ω), Ohmův zákon, obvod, zem / GND, společná zem, 3V3, VBUS / VSYS, GPIO, číslo GP × fyzický vývod, vstup × výstup, digitální × analogový, logická 1/0 (vysoká/nízká úroveň), plovoucí vstup, pull-up / pull-down, zákmity, anoda / katoda, polarita, rezistor, barevný kód, dělič napětí, úbytek napětí, kondenzátor, dioda, tranzistor, MOSFET, H-můstek, budič, relé, převodník úrovní, ADC, rozlišení / stupnice 0–65535, PWM, frekvence (Hz), perioda, střída, impulz, nepájivé pole, lišta.

**Data a sběrnice:** bit, bajt, binární zápis, váha bitu, maska, šestnáctková soustava (`0x`), I²C, SDA, SCL, adresa I²C, sběrnice.

**Síť a jednotky:** Wi-Fi, SSID, heslo a `wifi_config.py`, stanice (WLAN), IP adresa; °C, % relativní vlhkosti, hPa, lx, g, mm/cm, ms/s.

---

## Návrh prokliků

### Datový model
```ts
// src/wikiTopics.ts
type TopicKind = 'pojem'|'princip'|'soucastka'|'blok'|'ukazka'
type Topic = {
  id: string            // 'g:strida', 'p:promenna', 'c:led', 'b:duty', 'u:15'
  kind: TopicKind
  title: string         // lidský nadpis
  aliases: string[]     // synonyma pro hledání a auto-odkazy (glosář)
  summary: string       // 1 věta – tooltip / náhled
  body?: string         // WikiText s [[…]]
  related?: string[]    // ruční „Viz též“
}
export const topics: Map<string, Topic>   // sestaví se z principles, registry, wikiBlocks(), glossary, choices
export function relatedOf(id): {blocks, parts, examples, terms}   // automaticky
```
- **Syntaxe v textu:** `[[c:led]]` (zobrazí title), `[[g:strida|střídu]]` (vlastní text, kvůli skloňování), `[[u:15|Stmívač]]`. Prefixy: `g:` pojem, `p:` princip, `c:` součástka (id z `registry`), `b:` blok (`entry.id` / `textKey`), `u:` ukázka (index z `choices`).
- **Principy** dostanou stabilní `id` (např. `p:promenna`), místo pole trojic objekt `{id,title,code,body,try,links}`.
- **Automatické „Související“** (počítá se, nepíše ručně):
  - součástka → bloky: `partBlocks[id].make/use`; → ukázky: `example(i).circuit.parts` (mapa v tabulce výše); → pojmy: `aliases` nalezené v `purpose`/`guide`,
  - blok → součástky: inverze `partBlocks`; → ukázky: řádky `example(i).code`, které `matchLine()` rozpozná jako tento blok; → principy: ruční `related`,
  - pojem → kde se používá: fulltext `aliases` ve všech tématech (prvních 5).
- **Auto-odkaz glosáře:** WikiText při vykreslení podtrhne první výskyt každého aliasu z glosáře v hesle (místo regexu na ztučňování, `Editor.tsx:251`). Ruční `[[…]]` má přednost.
- **Validace (test):** každý `[[x]]` existuje; každé `partBlocks` míří na existující `defs`/hesla; každý pojem z glosáře má aspoň 1 příchozí odkaz; žádné heslo nemá prázdné „Související“.

### UI
- `Help` dostane stav `route: string|null` a `history: string[]`. Klik na odkaz zavolá `open(id)`: nastaví sekci a hledání se vymaže, příslušný `<details>` se rozbalí, `scrollIntoView` a heslo se krátce zvýrazní (`:target`-like třída). Nahoře přibude tlačítko **„‹ Zpět“** (pop historie) a drobečková navigace „Wiki › Součástky › LED“.
- Odkaz = `<button class="wikiLink">` (dostupnost: klávesnice, `aria-describedby` se `summary`). Při najetí myší tooltip se `summary`, na Chromebooku bez hoveru stačí klik.
- Na konci každého hesla blok **Související**: čipy *Bloky · Součástky · Ukázky · Pojmy*. Ukázka otevře Výuku dané lekce (s potvrzením, pokud jsou neuložené změny; respektovat `main.tsx` pravidla).
- **Hluboké odkazy:** globální `openWiki(id)` v `main.tsx` (přepne pravý panel na Nápovědu) a volitelně hash `#wiki=c:led` pro sdílení učitelem.
  - **Výuka** (`Tutorial.tsx`): pojmy v `chapter.body` auto-odkazem, karty „Co budeš potřebovat“ s ikonou ⓘ → `c:…`, u kroku programu odkaz na použité bloky (`b:…`).
  - **Chybová hlášení** (`trace.ts:35–45`): `errorHelp` vrací `{text, wiki}`, např. NameError → `p:promenna`, IndentationError → `p:odsazeni`, IndexError → `g:index`, TypeError → `p:datove-typy`. V terminálu se zobrazí odkaz „Vysvětlení ve wiki“. Podobně u kontrol `checks()` (`python.ts:463`): „ADC vyžaduje GP26–GP28“ → `g:adc`.
  - **Pravý klik na blok** (`Blocks.tsx:300–305`): položka „Otevřít ve wiki“ vedle „Nápověda k bloku“ a v dialogu BlockHelp odkaz.
  - **Pravý klik na součástku / katalog** (`Board.tsx:953`, `Catalog.tsx:44`): ve WiringGuide odkaz „Celé heslo ve wiki“ a u zkratek pinů odkazy do glosáře.
- **Úvodní stránka wiki:** při prázdném hledání a sekci „Vše“ zobrazit „Začni tady“: učební cestu Principů (očíslovanou) a vstupy *Pojmy A–Z*, *Součástky*, *Bloky podle nabídky*.

---

## Doporučená učební cesta Principů

**A. Programování:** 1 Co je program a pořadí příkazů (simulace × Pico) · 2 Jak číst bloky a Python (stávající, s přesnými názvy částí) · 3 Hodnoty a datové typy (číslo, text v uvozovkách, True/False) · 4 Proměnná a pojmenování (bez diakritiky) · 5 Výpis do terminálu · 6 Komentáře · 7 Odsazení a dvojtečka · 8 Podmínka (stávající) · 9 Smyčky (stávající) · 10 Seznam, n-tice, slovník (stávající) · 11 Funkce (stávající) · 12 Jak číst chybové hlášení · 13 Ladění krokováním a body přerušení.
**B. Elektronika:** 14 Napětí, proud, odpor a Ohmův zákon · 15 Nepájivé pole · 16 Polarita · 17 Bezpečnost · 18 GPIO, zem a napětí (stávající) · 19 Digitální vstup a výstup, pull-up a zákmity (stávající, rozšířit) · 20 Analogové měření ADC · 21 PWM: frekvence, perioda, střída.
**C. Pokročilé:** 22 Bity a binární čísla (váhy, masky) · 23 Šestnáctková soustava · 24 Sběrnice I²C a adresy (stávající) · 25 Čas bez čekání · 26 Události a úlohy (`async`/`await`) · 27 Wi-Fi a bezpečné heslo · 28 Knihovny a soubory na Picu.

---

## Vzorové texty

Formát odpovídá navrženému objektu principu: **kód → výklad → Zkus → Související**.

### 1) Proměnná a pojmenování (`p:promenna`)
```python
pocet_stisku = 0
pocet_stisku = pocet_stisku + 1
print(pocet_stisku)
```
**Proměnná** je krabička se jménem. Do krabičky uložíš hodnotu a později ji podle jména najdeš. Znak `=` neznamená „rovná se“. Znamená **ulož**. Python nejdřív spočítá pravou stranu, `0 + 1`, a výsledek 1 uloží pod jméno vlevo.

Jméno vymýšlíš ty. Dodržuj tři pravidla:
- **Bez háčků a čárek.** Piš `teplota`, `pocet`, `tlacitko`. Diakritika dělá potíže při psaní i v některých nástrojích.
- **Bez mezer.** Více slov spoj podtržítkem: `pocet_stisku`.
- **Nezačínej číslicí.** `led1` je v pořádku, `1led` ne.

Velikost písmen rozhoduje: `Pocet` a `pocet` jsou dvě různé krabičky. Jméno vybírej podle toho, co v krabičce je. Za týden si vzpomeneš, co znamená `teplota`, ale co znamenalo `x`?

**Zkus:** Přidej druhý řádek `pocet_stisku = pocet_stisku + 1` ještě jednou. Co vypíše terminál? A co se stane, když v `print` napíšeš `Pocet_stisku`?
**Související:** [[g:prirazeni|přiřazení]] · [[p:datove-typy|datové typy]] · [[b:set]] · [[b:increase]] · [[p:chyby|NameError]]

### 2) Jak číst chybové hlášení (`p:chyby`)
```text
Traceback (most recent call last):
  File "<stdin>", line 3, in <module>
NameError: name 'teplota' isn't defined
```
Chyba není trest. Program ti jen říká, kde se zasekl. Hlášení čti **odspodu**:
1. **Poslední řádek** říká, *co* se stalo. `NameError` znamená, že Python nezná jméno `teplota`.
2. **Řádek nad ním** říká, *kde*: `line 3`, tedy třetí řádek programu. V režimu Vedle sebe aplikace tento řádek i blok zvýrazní.
3. Pod hlášením najdeš **radu** aplikace v češtině.

Nejčastější chyby začátečníků:
- `NameError`: překlep ve jménu, nebo proměnnou používáš dřív, než jsi ji vytvořil.
- `SyntaxError` / `IndentationError`: chybí dvojtečka, závorka nebo uvozovka, případně nesedí odsazení. Podívej se i na řádek **nad** označeným.
- `TypeError`: sčítáš text a číslo, třeba `"Teplota " + 25`. Číslo převeď přes `str(25)`.

**Zkus:** Napiš `print(Ahoj)` bez uvozovek a spusť. Jakou chybu dostaneš a na kterém řádku? Pak doplň uvozovky.
**Související:** [[p:promenna]] · [[p:datove-typy|uvozovky]] · [[p:odsazeni]] · [[p:krokovani|krokování]] · [[b:try]]

### 3) Napětí, proud, odpor a Ohmův zákon (`p:ohm`)
```text
3V3 → rezistor 330 Ω → LED → GND
(3,3 V − 2 V) / 330 Ω ≈ 0,004 A = 4 mA
```
Představ si vodu v hadici. **Napětí** (volty, V) je tlak, který vodu tlačí. Pico dává na výstupu 3,3 V. **Proud** (ampéry, A, nebo miliampéry, mA) je množství vody, které proteče. **Odpor** (ohmy, Ω) je zúžení hadice, které proud brzdí.

**Ohmův zákon** je spojuje: *proud = napětí / odpor*. LED si „vezme“ asi 2 V. Na rezistoru zůstane 3,3 − 2 = 1,3 V. Při 330 Ω proteče 1,3 / 330 ≈ 0,004 A, tedy **4 mA**. To LED i Picu stačí a nic se nespálí.

Bez rezistoru by odpor byl skoro nulový a proud by vyletěl nahoru. LED nebo výstup Pica se může zničit. Proto má každá LED **vlastní rezistor**.

**Zkus:** V dialogu *Zapojení a importy* u LED otevři „Rezistor pro LED“. Nastav proud na 2 mA. Jaký odpor ti vyjde? Bude LED svítit víc, nebo méně?
**Související:** [[g:napeti|napětí]] · [[g:proud|proud]] · [[c:res]] · [[c:led]] · [[p:polarita|polarita]] · [[p:bezpecnost|bezpečnost]] · [[u:0|Blikající LED]]
