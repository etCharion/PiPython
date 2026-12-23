# Audit 9: vlastní ovladač auta

23. 12. 2026, nezapsané změny proti `3911d00`. Vývojový server Vite, Chrome bez okna na Windows, náhradní gamepad přes `navigator.getGamepads`, služba `picar_service.py --simulate` s náhradou knihovny sunfounder_controller. Skutečné auto, Raspberry Pi, telefon ani gamepad jsem neměl.

Nálezy 1 až 32 jsou **ověřené spuštěním**. Co plyne jen z kódu, je v části Domněnky.

Zkušební program vypisuje hodnoty z `ovladac.get(…)` při každé změně. „Držený plyn“ je Plyn se zaškrtnutým „Po puštění zůstane, kde je“.

## Stav po opravách

Opravené jsou všechny závažné a střední nálezy a z drobných 22 až 27, 29, 31 a 32. Opravy hlídají `src/pad.test.ts`, `pad.mjs`, `carinputs.mjs` a `carservice.mjs`.

- **16** Na telefonu na výšku aplikace vyzve k otočení na šířku. Samotná stránka ovladače z QR kódu funguje i na výšku.
- **21** Otázku z `input()` ukáže celá obrazovka jen v simulaci. U programu v autě zůstává pole v Terminálu.
- **28** Písmena A až Q v nabídce zůstala schválně, používá je aplikace SunFounder.
- **30** Tlačítka v úpravách mají 36 px, roh prvku 32 px a šedý text je tmavší.
- **Domněnky** Kód ovladače už počítadlo chyb nenuluje a obsazený vývod nejde vybrat dvakrát. Port 8765 bez kódu popisuje README. Obraz kamery přes http je potřeba ověřit na skutečném autě.

## Závažné

**1. Páčka držená prstem zůstane po přepnutí záložky vychýlená a auto jede dál.**
Postup: dotyková obrazovka s myší nebo klávesnicí (třeba Chromebook), spuštěná simulace. Prstem drž páčku nahoře, myší klikni na záložku Auto, zvedni prst. Program má dál `[0, 100]`, i po návratu do Ovladače stojí páčka na 100, dokud se jí někdo nedotkne. Samotný druhý prst záložku nepřepne, jen myší to nevznikne.
Příčina: `src/PadTiles.tsx:13`, `useHold` při odebrání prvku ze stránky nevolá `end()`. `src/PadPanel.tsx:139` při odchodu jen uvolní zmrazení.
Oprava: v úklidu `useHold` zavolat `end()`, pokud je prst dole. Při odchodu z PadPanel zavolat `padDriver.rest()`.

**2. Držený plyn nezastaví nic z toho, co slibuje README.**
Postup: nastav držený plyn na 95 a zkus:
- ztrátu okna a tlačítko Upravit: program má dál 95, v úpravách navíc plyn nejde stáhnout,
- v telefonu skrytí stránky a křížek „Zavřít ovladač“: po 2 s má program stále 95, telefon ukazuje jen „Řídit auto“, bez tlačítka Stop,
- zastavení a nové spuštění programu: první přečtená hodnota je 100, auto se rozjede hned. Stejně po novém otevření souboru.

Příčina: `src/pad.ts:39` (`keeps`) platí pro všechny důvody klidu. `src/padDriver.ts:51` (`begin`) posílá starou polohu, `src/padDriver.ts:87` (`rest`) ji vynechá.
Oprava: držení má přežít jen puštění prstu. Při ztrátě okna, skrytí, úpravách, zavření ovladače, konci i startu programu vrátit plyn a volant na 0. Do úvodní stránky telefonu přidat Stop, když program běží.

**3. Telefon po výpadku sám obnoví jízdu a přepíše hodnoty z počítače.**
Postup: v telefonu nastav držený plyn 95 a přeruš spojení. Služba správně pošle 0. Telefon se sám připojí a program má bez dotyku znovu 95. Posuvník nastavený v počítači na 100 přitom spadl na 0, protože telefon poslal svou polohu. Opačně může stará vysoká hodnota rychlosti přepsat nízkou.
Příčina: `src/PadRemote.tsx:53`, při `running` se odešlou všechny hodnoty z `begin()`. Služba (`public/picar_service.py:343`) nově připojenému neřekne, co platí.
Oprava: po novém připojení nejdřív `rest()` i pro držené prvky. Služba ať v `ready` pošle platné hodnoty a ovladač je převezme. Stejně by se měly srovnat posuvníky a přepínače mezi počítačem a telefonem.

**4. „Naučit“ na gamepadu bez standardního rozložení způsobí jízdu v klidu.**
Postup: gamepad s `mapping: ''`, spoušť na ose 2 (klid −1) a křížek na ose 9 (klid 1,29). To je běžné u levných gamepadů DirectInput.
- Nauč Plyn na spoušť. Gamepad leží v klidu a program má plyn −100.
- Nauč Páčku na křížek. Uloží se „osy 9 a 10“ a v klidu má program `[0, −100]`.
- Bez učení: druhý prvek typu páčka nebo kříž dostane osy 3 a 4 a hned po připojení vrací `left`.

Příčina: `src/gamepad.ts:34` (`learn`) si nepamatuje klidovou polohu, `src/gamepad.ts:11` (`rest`) počítá s nulou.
Oprava: klidovou hodnotu osy z chvíle před učením uložit a odečítat. Osu s klidem mimo ±0,3 brát jako spoušť, hodnoty nad 1 jako křížek. U neznámého rozložení nic nepřiřazovat samo, dokud student nepoužije Naučit.

**5. „Vložit program k tomuto ovladači“ dá pro dva kříže nebo klávesy program, který nejede.**
Postup: prázdný projekt, Prázdná plocha, dva Směrové kříže a Kamera, Vložit program, spustit. Šipka jen vypisuje `forward stop`, kola 0 %, kamera 0°. Dva kříže přitom zákazník výslovně chtěl. Pro Plyn a Kříž program jede, ale kamerou neotáčí a čeká 0,2 s.
Když kříž posílá klávesy, vloží se `while True: sleep(0.05)` bez `readkey()` a po zavření zprávy aplikace znovu nabízí totéž.
Příčina: `src/padLayouts.ts:161` (`starter`) zná jen páčku, plyn a volant, prvky s klávesami vynechá.
Oprava: první kříž řídí jízdu (bez plynu), další kameru po krocích jako v rozložení „Plyn a kříž“. Pro klávesy použít vzor z rozložení „Klávesy“. Když program nic neumí řídit, říct to.

## Střední

**6. Napsané jméno zmizí po kliknutí na jiný prvek.** Upravit, vyber `plyn`, do Jména napiš `rychlost`, bez Enteru klikni na `volant`. Prvek je dál `plyn`, bez zprávy. Kliknutí na Hotovo nebo na jinou záložku jméno uloží. Příčina: `src/PadPanel.tsx:19`, výběr při `pointerdown` odstraní pole dřív, než přijde `onBlur` (`:79`). Oprava: před výběrem zavolat `blur()` na aktivním poli, nebo jméno uložit při zániku Settings.

**7. Přejmenování za jízdy skutečného auta odpojí prvek od programu.** Spusť program přes službu, přejmenuj `plyn` na `rychlost`, Hotovo, vytáhni plyn. Program má stále 0, ale pod plochou svítí `rychlost → 100` a stav „řídíš“. Simulace se při přejmenování zastaví, auto ne. Příčina: `src/main.tsx:510`, `modify` zastaví jen simulaci. `Received` (`src/PadTiles.tsx:141`) čte nový kód, ne ten, který běží. Oprava: při `driving` zobrazit „V autě běží starší program, spusť ho znovu“ a přijaté hodnoty počítat z odeslaného kódu.

**8. Gamepad po ztrátě okna jede dál.** Drž páčku na −0,7, ztrať okno: program má 0. Zachvění na −0,68 vrátí `[0, 65]`. Gamepad řídí i s otevřeným dialogem. Příčina: `src/padDriver.ts:108` jen jednou vrátí klid, `feed` (`:90`) pokračuje. Oprava: bez zaměřeného okna `feed` ignorovat a po návratu vyžadovat průchod středem.

**9. Zapomenuté telefony zdržují přihlášení.** Tři telefony s otevřeným ovladačem, službu restartuj (nový kód). Správný kód z počítače čekal 9 s, s více telefony déle. Telefony přitom donekonečna hlásí „Spojení vypadlo, připojuji znovu…“, neplatný kód nezmíní. Příčina: `src/PadRemote.tsx:61` opakuje i po odmítnutí. `public/picar_service.py:301` čeká až 5 s uvnitř společného zámku. Oprava: po `denied` neopakovat a napsat „Kód už neplatí, naskenuj nový“. Ve službě zpomalovat podle adresy, ne všechny.

**10. Telefon ukazuje vymyšlená data.** Připoj telefon, program nespouštěj: dálkoměr hlásí 157 cm a dlaždice Kamera ukazuje kreslenou místnost, ačkoli jde o skutečné auto. Po spuštění správně „čeká na program“. Příčina: `src/PadTiles.tsx:103` a `:91`, vše kromě `place === 'car'` se bere jako simulace. Oprava: v RemoteApp předat, že jde vždy o auto.

**11. Kamera z auta se sama nenačte.** Adresa obrazu začala odpovídat 2 s po spuštění (podvržená odpověď). Aplikace zkusila obraz jednou po 60 ms a pak zůstalo „Obraz z auta se nenačetl“, dokud student neklikl na Zkusit znovu. Kamera se vždy rozbíhá až po startu programu, chyba proto přijde nejspíš pokaždé. Příčina: `src/PadTiles.tsx:86`. Oprava: prvních asi 20 s zkoušet po 1 až 2 s a psát „Čekám na kameru…“.

**12. „Zpět“ ve zprávě vrátí jinou změnu.** Odeber prvek, dopiš řádek do Pythonu, klikni na Zpět ve zprávě „Prvek je odebraný“. Zmizí napsaný řádek, prvek se nevrátí. Příčina: `src/PadPanel.tsx:184` volá obecný krok historie. Oprava: zprávu zavřít při jakékoli další změně projektu.

**13. Přejmenování na jméno, které program už čte, dvě čtení nevratně spojí.** Program čte `plyn` i `rychlost`, na ploše je jen `plyn`. Přejmenuj ho na `rychlost`: program má dvakrát `get("rychlost")`. Přejmenování zpět udělá dvakrát `get("plyn")`. Pomůže jen Ctrl+Z. Příčina: `src/main.tsx:510`, `src/pad.ts:155`. Oprava: když program nové jméno už čte, změnit jen prvek a oznámit to.

**14. Při běžícím `readkey()` nejde upravovat klávesnicí ani zachytit klávesu.** Šipky na vybraném prvku ho neposunou a odejdou do programu. Mezerník na červeném Stop nezastaví, Enter na Rozložení neotevře nabídku (Delete funguje). Příčina: `src/carSession.ts:102` bere klávesy celé stránce, úpravy a tlačítka nevynechává. Zachycení klávesy v `src/PadPanel.tsx:40` stojí až za ním (tuto část jsem vyčetl). Oprava: během úprav a na tlačítkách klávesy nebrat.

**15. Projekt 38 „Plyn a kříž pro kameru“ neodpovídá obrazovce.** Poslední krok říká „přidej si vlastní tlačítko“, aplikace odpoví „Na ploše už není místo“ (`src/carNotes.ts:721`, rozložení `src/padLayouts.ts:101`). Text o autě tvrdí „levá páčka volant a křížek kameru“ (`src/carProjects.ts:495`), zkouška gamepadu ukazuje volant na **pravé** páčce a kameru na **levé** páčce nebo křížku. Student tak pohne něčím jiným, než čeká. Oprava: zmenšit volant nebo místnost. V rozložení pevně přiřadit `volant: a0`, `pohled: cross`.

**16. Na telefonu na výšku (360 × 800) se k Ovladači nedá dostat.** Pravý panel začíná 430 px od levého okraje, posun prstem ani zmenšení v emulaci nepomohly. Na šířku a v celé obrazovce je ovládání dobré, na výšku jsou páčky asi 80 px. Příčina: `src/style.css:16`, `min-width: 780px`, starší než tato funkce. Oprava: na úzké obrazovce zobrazit jen jeden panel, nebo aspoň výzvu „Otoč telefon na šířku“. Ověřit na skutečném telefonu.

**17. Přejmenování vynechá odložené bloky.** Blok „stav prvku plyn“ odložený mimo main zůstal `plyn`, main má `rychlost`. Po připojení čte prvek, který neexistuje. Příčina: `src/main.tsx:510`, mění se jen text programu. Oprava: přejmenovat i pole bloků v uloženém rozložení.

**18. Prvek na vývodu vyvolá nepravdivou výzvu.** Program čte `ADC("A3")`, na ploše je Posuvník s vývodem A3 a funguje. Aplikace trvale hlásí „Program ovladač zatím nečte“ a nabízí nahrazení programu. Příčina: `src/PadPanel.tsx:182`. Oprava: za čtený brát i prvek, jehož vývod je v programu.

**19. Druhý gamepad se tiše ignoruje.** První je připojený v klidu, druhým se hýbe: nic se neděje, neoznámí se, vybrat nejde. Příčina: `src/gamepad.ts:85` a `:89`. Oprava: přepnout na ten, na kterém se něco stisklo, a oznámit to.

**20. Dotek poblíž středu páčky hned dá povel.** Stisk 2 px od středu páčky o průměru 99 px pošle `[6, 6]`. Podle README převádí auto i nejmenší rychlost aspoň na polovinu výkonu, auto by sebou škublo. Gamepad i Plyn klidovou zónu mají. Příčina: `src/PadTiles.tsx:34`. Oprava: zóna kolem 12 % s plynulým začátkem.

**21. V celé obrazovce není vidět otázka programu.** Program s `input("Kdo ridi? ")` spuštěný z celé obrazovky hlásí „Simulace běží“ a nic nedělá. Oprava: ukázat otázku s polem, nebo zprávu „Program čeká na odpověď“.

## Drobné

22. Stejná věta odeslaná dvakrát dojde jednou. Prázdný text mezi nimi program nestihne přečíst (`src/PadTiles.tsx:70`), komentář tvrdí opak.
23. Jméno s `#` (`plyn #1`) nebo `#` v textu na stejném řádku: „Program ho zatím nečte“, i když čte. `src/pad.ts:146` maže vše za `#` i v uvozovkách.
24. Údaj pojmenovaný `name` nikdy nic neukáže. `src/carSession.ts:17` ho zahodí, `reserved` ho nezakáže.
25. Prvek se jménem `del`, `raise`, `except`, `async`, `yield` a podobně vytvoří chybný Python (`src/padLayouts.ts:160`).
26. Program, který čte 24 prvků, dostane v rozložení Podle programu jen 12 ovládacích prvků, bez upozornění (`src/padLayouts.ts:23`).
27. Služba přijme nekonečno (`1e999`), program dostal `inf`. Hluboko vnořený JSON shodí spojení s výpisem chyby, služba běží dál (`public/picar_service.py:195`, `:374`). Oprava: `math.isfinite` a zachytit `RecursionError`.
28. Nabídka jmen v bloku přidává vždy A až Q. Ze dvou skutečných jmen se stane 20 položek.
29. Klávesnice: Escape nezavře zásuvku Rozložení, po výběru rozložení se focus ztratí. V celé obrazovce Tab vede na zakrytý terminál a záložky. Oprava: `inert` na zbytek stránky, focus vracet na tlačítko.
30. Dotykové cíle v úpravách: tlačítka „Přidat“ mají na výšku 29 px, roh 24 × 24, zaškrtávátko 13 × 13. Šedý text `#62738c` na podkladu celé obrazovky má kontrast 4,33 (norma 4,5).
31. V telefonu na výšku je dálkoměr oříznutý na „157 c“, písmo se řídí jen výškou (`src/pad.css:69`).
32. Úvod lekcí s ovladačem posílá „prohlédni si výsledek v panelu Auto“ (`src/Tutorial.tsx:104`), auto ale řídíš v Ovladači.

Navíc v README: řádek 278 uvádí 37 projektů, jinde 39.

## Domněnky z kódu

- Úspěšné přihlášení druhým kódem vynuluje počítadlo chyb (`public/picar_service.py:307`). Kdo zná kód ovladače, může hlavní kód hádat bez rostoucího zpomalení.
- Knihovna SunFounder zřejmě poslouchá na portu 8765 pro celou síť bez kódu. Druhý kód by pak auto před spolužákem ve stejné síti nechránil. Ověřit na autě a zmínit v README.
- Web běží přes https a obraz kamery přes http. Prohlížeč ho může zablokovat i po povolení místní sítě.
- Dva prvky lze ručně nastavit na stejný vývod, platí poslední změna.
- „Vlastní…“ v bloku neplatné jméno tiše zahodí. Otevřený dialog prohlížeče zastaví zprávy autu a po 5 s služba program ukončí (stejný účinek jsem viděl u zablokované stránky).
- `<output>` pod plochou je živá oblast, čtečka může při pohybu páčky mluvit bez přestání.

## Co je v pořádku

- Přetahování, velikost, odsunutí ostatních a Zpět myší i dotykem, dva prsty na dvou prvcích nic nerozbily. Ctrl+Z funguje i v celé obrazovce.
- Delete na prvku nesmaže blok vybraný v programu.
- Přejmenování s diakritikou a mezerou, i když je v Pythonu chyba. Ručně psaný kód zůstal. Vložení programu se ptá a Zpět vrátí i odložené bloky.
- Běžná páčka se po ztrátě okna, odmlčení telefonu, zamrznutí počítače i při úpravách vrátí do klidu. Zamrzlá stránka po 5 s program v autě zastaví.
- Úprava prvků během držení gamepadu auto nerozjede.
- Poškozené rozložení v souboru se opraví nebo zahodí bez pádu.
- Výkon: v klidu žádné zprávy, 120 pohybů páčky dalo 120 zpráv a žádnou dlouhou úlohu. Po 60 přepnutích záložek nepřibyl žádný posluchač.
- Vzhled při 1366 × 768, 1024 × 720 a 800 × 360 bez překryvů, dialog připojení je nad celou obrazovkou.

## Nevyzkoušeno

- Skutečné auto, Raspberry Pi, kamera, Bluetooth, telefon s Androidem, iPhone, Chromebook a skutečný gamepad.
- Chování gamepadu ve skutečně nezaměřeném okně, ztrátu okna jsem jen napodobil událostí.
- Čtečka obrazovky. Kontrast jsem počítal jen u hlavních barev.
- Lekce 9, 37 a 38 jsem nesestavoval blok po bloku, porovnal jsem texty s plochou a gamepadem. U lekce 9 jsem rozpor nenašel.
- Prohození dvou jmen přes pomocné jméno a hotová rozložení jsem neprojížděl celá, pokrývá je `pad.mjs` jen zčásti.

## Další kola, 23. 12. 2026

Dva noví kontroloři prošli všechny tehdy nenasazené změny, tedy ovladač, součástky pro Raspberry Pi 4, AI Vibe, klíče i spojení souběžných prací. Třetí kontrolor potom ověřil opravy.

**Závažné, opravené**

- Mezerník po kliknutí myší nedošel do programu a po kliknutí na šipku kříže auto znovu rozjel. Způsobila to oprava nálezu 14.
- Poslední napsaná věta přežila zastavení a program ji po novém startu hned vykonal.

**Střední, opravené**

- Aplikace posílala starší službě příkazy, které nezná, a plnila Terminál chybami.
- Kód pro telefon zadaný v počítači vypadal jako úspěšné připojení.
- Simulace spuštěná za jízdy auta nereagovala na ovladač.
- Prvek přejmenovaný ve chvíli, kdy byl telefon bez signálu, zůstal stisknutý.
- Návod Ovladač v telefonu popisoval starý postup.

**Drobné**

- Opravené: hromadění držených kláves v simulaci, důvod nespuštění v celé obrazovce, id prvků s diakritikou, příliš velká čísla ve službě, soubor secret.py z Windows, klíč uložený v proměnné, zbytečné varování u kláves se starší službou a opožděná zpráva z telefonu.
- Ponechané: skutečné auto po puštění kříže s klávesami dokončí povely, které už dostalo. Neobvyklé zápisy v secret.py, například dva klíče na jednom řádku, úprava klíče nezachová.

Poslední kolo závažnou ani střední chybu nenašlo.
