# Projektový seznam úkolů

Aktualizováno 16. 12. 2026. Úkoly zpracovávej shora dolů podle priority. Před začátkem označ položku jako rozpracovanou a přidej jméno pracovníka. Po dokončení připoj odkaz na změnu a konkrétní test. Postup ověření je v [AGENTS.md](AGENTS.md).

## P0 • Intuitivní bloky (Codex, první etapa dokončena)

1. Rozdělit knihovnu podle postupu práce. U každého příkazu rozlišit příkaz a hodnotu, povinné vstupy, varianty, import a krátký příklad. Začít logikou 0/1, větvemi, spojkami, kolekcemi a náhodným výběrem.
2. Přidat sbalitelné části podle náčrtu, viditelné importy, koncové spojky s návraty a nápovědu. Zachovat pořadí podle main, odložené bloky i starší soubory.
3. Doplnit měřítko zapojení a Wi-Fi (stanice, připojení, stav, adresa, odpojení, simulace bez sítě). Ověřit generování, soubory a použití myší v Chrome.
4. Další MicroPython po školním ověření: nejprve ukázka neblokujícího časování se stávajícími ticks_ms a ticks_diff, rozsahy s krokem, iterace přes dvojice a bezpečné čtení slovníku. Pak I²C a senzory, nakonec události a asynchronní úlohy. Pro každou variantu ověřit typy, výchozí hodnoty, prázdné vstupy, knihovnu, simulaci a příklad na desce.

**Výsledek 16. 12. 2026.** [Tvary bloků](src/shapes.ts), [knihovna](src/values.ts), [tok programu](src/flow.ts) a [měřítko zapojení](src/Board.tsx) jsou připravené lokálně. Node 24, 42 testů a produkční sestavení prošly. [Smoke](smoke.mjs) ověřil sbalení, přiblížení, simulaci včetně Wi-Fi a offline režim. [Journey](journey.mjs) ověřil přetažení True, rozšíření větví, seznam a slovník, Zpět a Znovu, nápovědu a šipky. Chrome ve Windows včetně 1024 × 720 s terminálem a skrytým zapojením. Ověřená jsou simulovaná gesta kolečka, nikoli fyzický touchpad ani Pico. Verze nebyla nasazená.

**Omezení a další krok.** Starší uložené plochy ponechávají původní rozložení. Převod Pythonu zatím může zobrazit samostatné elif a else. Ověřit s žáky čitelnost hustých návratových šipek a práci na Chromebooku, potom doplnit odebírání jednotlivých položek a větví. Wi-Fi ověřit na skutečné desce mimo sdílený projekt.

### Plán variant příkazů

| Skupina | Další krok | Ověření |
| --- | --- | --- |
| Knihovny a součástky | Nabídnout jen importy vyžadované konkrétní definicí, přidat výběr existující stanice a kontrolu pořadí definic. | Změna názvu, chybějící definice, dva vstupy a jeden výstup. |
| Kontejnery a funkce | Doplnit odebrání libovolného prvku bez ztráty vložené hodnoty, výběr dle klíče, get s výchozí hodnotou, úpravu počtu argumentů. | Prázdný seznam, duplicitní klíč, Zpět a obnova projektu. |
| Čtení a ovládání | Sjednotit čtení jako vložený výraz i uložení do proměnné. U PWM oddělit procenta od duty_u16, u displeje rozdělit argumenty podle metody. | Shoda simulace a desky pro hraniční hodnoty. |
| Čas, smyčky a podmínky | K čekání přidat volbu jednotky, k rozsahu začátek a krok, k logice negaci a odebrání konkrétní větve. | Nulový krok, vnořené větve a jejich návraty. |
| Matematika | Vedle výběru ze seznamu a možností přidat randint jako hodnotu, desetinný rozsah a kontrolu prázdného výběru. | Stejná dolní a horní mez, jednoprvkový seznam. |
| Další Python a Wi-Fi | Rozšířit výpis o více vstupů a oddělovač, přidat příklad časového limitu připojení. Před sdílením vyřešit oddělené zadávání hesla. | Výpadek sítě, odpojení, export bez tajných údajů. |

## 1. Ověření ve škole

- [ ] **P1.1 • Skutečné Pico W a WH.** V desktopovém Chrome na školním Chromebooku ověř USB oprávnění, datový kabel a obsazený port. Na záložní desce projdi instalaci UF2, načtení verze, kompilaci a zastavení smyčky. Obnov soubor z Pico, porovnej ho s originálem, ověř nahrazení existujícího main.py a restart. Před přepisem zálohuj práci. Výchozí místa jsou src/device.ts a dialog Pico W v src/main.tsx.
- [ ] **P1.2 • Periferie.** Ověř v hodině tlačítko s PULL_UP, GP0–GP5 pro kostku, oba analogové vstupy thereminu a zvuk na GP15. Vyzkoušej instalaci TM1637 a opakovaný import po restartu. Porovnej hodnoty a časování s ukázkami v src/model.ts. Nespoléhej na simulaci jako kontrolu elektrické bezpečnosti.
- [ ] **P1.3 • Uživatelský test.** Dej studentovi bez předchozí instrukce za úkol vytvořit nový projekt, pojmenovat dvě součástky, vložit funkci do proměnné a obnovit práci na jiném zařízení. Zaznamenej místa, kde potřeboval pomoc. Bez osobních údajů. Ověř ChromeOS s touchpadem, Chrome na macOS a Edge na Windows.

## 2. Bloky a výukové prostředí

- [ ] **P2.1 • Zachování prostorového uspořádání.** Dnes se před úpravou Pythonu u rozpojených skupin vyžádá potvrzení nového rozložení. Zachovej odložené bloky, odkazy a pozice při lokální editaci kódu. Testuj návrat do bloků, zrušení převodu a neplatnou syntaxi. Viz src/flow.ts, src/Blocks.tsx a src/main.tsx.
- [ ] **P2.2 • Rozšíření parseru.** Rozšiř převod seznamů a slovníků i na nestandardní mezery, doplň editaci n-tic, pojmenované argumenty, víceřádkové výrazy a úplné rozlišení lokálních proměnných. V případě změny počtu parametrů funkce nabídni připojení starých argumentů bez ztráty bloků. Testy doplň do src/flow.test.ts.
- [ ] **P2.3 • Lepší navigace.** Ověř kreslení šipek u hustých programů, více větví nad sebou a přetahování na malém displeji. Přidej ovládání spojování klávesnicí. Další podněty ber z P1.3.
- [ ] **P2.4 • Nápověda pro elektroniku.** Interaktivní mapa pinů, výpočet rezistoru, barevné proužky a podrobnější vysvětlení chyb. Při každém příkladu ukaž legendu povinného a volitelného zápisu.

## 3. Simulace a další hardware

- [ ] **P3.1 • Zapojení.** Rozšiř nynější model přímých spojů a jednoduchých děličů o složitější sítě, vložitelné Pico a přetažení součástky po poli. Nepředstírej validaci neznámých obvodů. Viz src/model.ts a src/Board.tsx.
- [ ] **P3.2 • Registr nových součástek.** Sjednoť popis pinů, kompatibilní bloky, kód, nápovědu, verzi knihovny a simulaci. Ověř na jedné nové periferii, např. servu. Vlastní moduly nesmějí samy spouštět cizí skripty při otevření projektu.
- [ ] **P3.3 • Kompatibilita.** Prozkoumej náhradní režim simulace bez JSPI. Udržuj možnost editace a exportu v Safari i bez Web Serial.

## 4. Až po stabilizaci školní verze

- [ ] **P4.1 • Online úložiště, uživatelé a třídy.** Nejdřív navrhni oprávnění učitele a studenta, ochranu dat, export a migraci formátu. Odděl službu od statického klienta na GitHub Pages. Zachovej anonymní režim bez účtu.
- [ ] **P4.2 • Sdílení.** Až po vyřešení oprávnění a izolace nedůvěryhodného kódu přidej sdílení bloků, komponent a spravovaný školní katalog. Nyní se předává celý projekt nebo samotný Python.

## Hotovo v této etapě

- [x] Nový projekt z horní lišty, samostatně skrývatelné panely, nižší terminál pod kódem a kontextové ovládání komponent.
- [x] Přetahování skutečných bloků z palety, bílá vstupní pole a vnořené výrazy. Vlastní funkce lze volat jako příkaz i hodnotu.
- [x] Jediný chráněný main, samostatné skupiny, pokračování šipkou, Ano a Ne u if, odmítnutí cyklu.
- [x] Nabídka Moje názvy, výběr knihoven a importů, vysvětlená barevná syntaxe v nápovědě.
- [x] Testovací scénáře v journey.mjs a src/flow.test.ts. Simulace je ověřitelná na PC bez USB.

## Výukové zdroje

Originální pracovní listy zůstávají u učitele ve složce IT. Do veřejného repozitáře je nekopíruj. Veřejné protějšky najdeš v src/model.ts podle názvů ukázek.

| Předloha | Ukázka a cíl |
| --- | --- |
| 1.1. Cheatsheet Raspberry Pi | Nápověda, Pin, ADC, PWM a displej TM1637 |
| 1.3. Raspberry Pi, SOS chalenges | Maják SOS, funkce, časování a čtení vstupu |
| 1.4. Raspberry Pi, Dice challange | Hrací kostka, cykly a náhodná čísla |
| 1.4. Raspberry Pi, Theremin Challenge | Světelný theremin, vnořené volání funkce, dva vstupy ADC |
| X. Raspberry Pi, Jingle bells Challenge, upraveno | Jingle Bells, seznam dvojic a parametry funkcí |

[MicroPython RP2](https://docs.micropython.org/en/latest/rp2/quickref.html) · [Firmware Pico W](https://micropython.org/download/RPI_PICO_W/) · [Raw REPL](https://docs.micropython.org/en/latest/reference/repl.html) · [Blockly](https://developers.google.com/blockly) · [Historie vydání](https://github.com/etCharion/PiPython/actions)
