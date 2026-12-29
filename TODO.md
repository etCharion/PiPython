# Projektový seznam úkolů

## Prázdný projekt po startu a nabídka po přihlášení • nasazeno

- **Podnět** Aplikace se otevírala s hotovou ukázkou. Po přihlášení chyběl přehled starších projektů.
- **Start** Otevře se prázdný projekt pro naposledy zvolenou desku. Stejně tak po odhlášení a po přepnutí účtu, pokud nezůstala neuložená práce.
- **Po přihlášení** Zvýrazněné tlačítko pokračuje v naposledy otevřeném projektu. Následuje rozdělaná práce, jen když na ploše nějaká je, nový projekt a starší projekty obou desek od naposledy upraveného.
- **Testy, 29. 12. 2026, Windows 11, Google Chrome** Prošlo 2589 testů Vitest, sestavení, smoke, journey, library, ownproject, hlaseni, carmode, pad, pikit a carlessons. Bez fyzické desky.
- **Omezení** Účet se zkoušel s náhradní službou a s emulátory, ne se skutečným přihlášením. carservice.mjs nenaběhl, v Pythonu chybí websockets.
- **Příští krok** Spustit carservice.mjs s modulem websockets.
- **Nasazení, 29. 12. 2026** Verze 2aed322 je na webu, běh PiPython Pages 52567350692 prošel včetně pravidel Firestore. Na veřejné adrese prošly smoke, journey a kontrola prázdného startu, okna projektů a otevření formuláře hlášení v Chromu na Windows. Skutečné přihlášení ani odeslání hlášení se na webu nezkoušely.

## Hlášení problémů a nápadů • nasazeno

- **Podnět** Uživatelé neměli kde nahlásit problém nebo nápad.
- **Výsledek** Bublina v horní liště otevře formulář. Přihlášení hlásí bez omezení, ostatní jednou za půl hodiny. Hlášení se ukládají do Firestore a správce je má v přehledu.
- **Testy, 29. 12. 2026, Windows 11, Google Chrome** Prošlo 2589 testů Vitest, sestavení, hlaseni.mjs s náhradní databází, smoke.mjs a journey.mjs. Prohlížečové testy běžely na kopii bez souběžných úprav okna projektů.
- **Pravidla, 29. 12. 2026** cloud.mjs s Javou 25 a emulátory Auth a Firestore prošel na oddělené kopii i na společné verzi s oknem projektů a prázdným projektem po startu.
- **Omezení** Ostrá databáze se nezkoušela. Anonymní limit platí pro jeden prohlížeč.
- **Příští krok** Povolit Anonymous a založit správce podle [FIREBASE.md](FIREBASE.md).
- **Nasazení, 29. 12. 2026** Verze 2aed322 je na webu, běh PiPython Pages 52567350692 prošel včetně pravidel Firestore. Na veřejné adrese prošly smoke, journey a kontrola prázdného startu, okna projektů a otevření formuláře hlášení v Chromu na Windows. Skutečné přihlášení ani odeslání hlášení se na webu nezkoušely.

## Přehlednější okno projektů • nasazeno

- **Podnět** Horní část okna míchala nový projekt s tlačítky otevřeného projektu a okno zůstávalo úzké i na velkém monitoru.
- **Otevřený projekt** Má vlastní pruh v barvě projektu s názvem, úpravou údajů, ukládáním, sdílením a stažením.
- **Knihovna** První dlaždice zakládá nový projekt a otevírá soubor z PC. Záložky a filtry zůstávají při posouvání nahoře. Tužka otevře úpravy přímo na místě dlaždice. Moje knihovna je vpravo u filtrů.
- **Velikost** Okno zabírá 94 % obrazovky, nejvýš 2200 bodů. Na 1920 × 1080 je v řadě šest dlaždic, dřív tři.
- **Testy** 29. 12. 2026, Windows 11, Google Chrome. Prošlo 2584 testů Vitest, sestavení, smoke.mjs, journey.mjs, library.mjs s novou zkouškou okna, ownproject.mjs, carlessons.mjs, mylibrary.mjs a knihovnavlakno.mjs, vše na oddělené kopii bez souběžných změn. Bez fyzické desky.
- **Společná zkouška, 29. 12. 2026** Okno projektů, prázdný projekt po startu a hlášení problémů prošly dohromady: 2589 testů Vitest, sestavení, smoke, journey, library, ownproject, hlaseni, cloud s emulátory, mylibrary, carlessons, carmode, carchoices, carinputs, pikit, pad, knihovnavlakno a rozlozeni. Test pad při souběhu šesti testů jednou nestihl čas, samostatně prošel.
- **Příští krok** Vyzkoušet na školním Chromebooku s touchpadem.
- **Nasazení, 29. 12. 2026** Verze 2aed322 je na webu, běh PiPython Pages 52567350692 prošel včetně pravidel Firestore. Na veřejné adrese prošly smoke, journey a kontrola prázdného startu, okna projektů a otevření formuláře hlášení v Chromu na Windows. Skutečné přihlášení ani odeslání hlášení se na webu nezkoušely.

## Kamera mezi součástkami Raspberry Pi 4 • nasazeno

- **Podnět** V katalogu součástek pro Raspberry Pi 4 chyběla kamera.
- **Výsledek** Kamera se po výběru připojí rovnou do konektoru CAMERA na desce, do pole nepatří. Má ilustraci, návod k zapojení, účel, příklad programu a místo v technickém schématu. Druhou kameru aplikace nepřidá. Bloky a simulace vilib zůstaly stejné.
- **Obraz** Pod kamerou v seznamu součástek je simulovaný obraz. Tlačítko Změnit, co kamera vidí otevře záložku Auto.
- **Testy, 28. 12. 2026, Windows 11, Google Chrome** Prošlo 2584 testů Vitest, sestavení, pikit.mjs s novou zkouškou kamery, smoke.mjs, journey.mjs a carmode.mjs.
- **Omezení** Fyzická kamera ani deska se nezkoušely. USB kamera v nabídce není. Projekt s kamerou starší verze aplikace neotevře.
- **Příští krok** Vyzkoušet příklad programu na Raspberry Pi 4 s kamerou.
- **Nasazení, 28. 12. 2026** Verze a1dab75 je na webu, běh PiPython Pages 52363460374 prošel. Na veřejné adrese prošly pikit s kamerou, smoke a journey v Chromu na Windows. Fyzická deska ani kamera se nezkoušely.

## Simulace po nasazení nové verze • nasazeno

- **Podnět** Ukázka Přikývni a zavrť hlavou skončila hláškou „Chyba simulátoru: undefined“.
- **Příčina** Simulátor byl samostatný soubor s otiskem v názvu. Nasazení ho smazalo a stránka otevřená z dřívější verze ho už nenašla. Na ukázce nezáleželo. Stejnou hlášku vyvolá odebrání souboru ve zkoušce, stav v prohlížeči uživatele se přímo neověřil.
- **Výsledek** Simulátor je součástí hlavního souboru stránky, import je v [main.tsx](src/main.tsx). Když se přesto nenačte, terminál poradí uložit projekt a obnovit stránku.
- **Testy, 25. 12. 2026, Windows 11, Google Chrome** Prošlo 2580 testů Vitest, sestavení, smoke.mjs včetně režimu offline, journey.mjs, carlessons.mjs, knihovnavlakno.mjs a nová [novaverze.mjs](novaverze.mjs), která na dřívějším sestavení selže se stejnou hláškou. Bez fyzické desky a auta.
- **Omezení** Karty otevřené před tímto nasazením je potřeba jednou obnovit.
- **Příští krok** Po dalším nasazení zkusit simulaci v kartě otevřené předtím.
- **Nasazení, 25. 12. 2026** Verze 07d1e92 je na webu, běh PiPython Pages 51838012415 prošel. Po sloučení s kódem auta do schránky prošlo 2581 testů Vitest. Na veřejné adrese prošly novaverze, smoke, journey a ukázka Přikývni a zavrť hlavou v Chromu na Windows. Fyzická deska ani auto se nezkoušely.

## Kód auta do schránky a odkaz pro připojení • nasazeno

- **Podnět** Kód z terminálu Raspberry Pi se musel opisovat.
- **Výsledek** Po spuštění `auto` služba vypíše odkaz, který v aplikaci vyplní adresu a kód, a kód pošle do schránky značkou OSC 52. Připojení se potvrzuje tlačítkem Připojit. Kód se po otevření odkazu odstraní z adresního řádku.
- **Testy, 25. 12. 2026, Windows 11, Google Chrome** Prošlo 2581 testů Vitest, sestavení, smoke.mjs, journey.mjs, carservice.mjs a zkouška odkazu proti službě v zkušebním režimu.
- **Omezení** Schránku umí Windows Terminal a některé další terminály. Raspberry Pi Connect a mobilní aplikace se nezkoušely.
- **Příští krok** Vyzkoušet na počítači a telefonu, kde se kód opravdu vloží.
- **Nasazení, 25. 12. 2026** Verze 13751d1 je na webu, běh PiPython Pages 51836652917 prošel. Na veřejné adrese prošly smoke a journey. Do PiCar-X je nový picar_service.py nahraný, běžící služba se nerestartovala.

## Program z knihovny souběžně a mezi funkcemi • nasazeno

- **Podnět** Uložený program šel souběžně spustit jen přes vlastní funkci, která ho zavolala. Mezi funkce se přetáhnout nedal.
- **Souběžně** Blok spusť souběžně funkci nabízí i položky knihovny bez parametrů, označené „z knihovny“. Po výběru se import nebo definice doplní. Moje knihovna nabízí i hotový blok.
- **Mezi funkcemi** Přetažení do části Funkce vloží program jako upravitelnou funkci se součástkami, proměnnými a pomocnými funkcemi. Při rozdílné funkci stejného jména se nevloží nic. Vedle ostatních funkcí zůstane na místě a napojí se šipkou. Převod je asFunction v [library.ts](src/library.ts).
- **Simulace** Program z knihovny ve vlákně dřív proběhl celý najednou a nekonečná smyčka zastavila zbytek. Teď se střídá, i když ho volá jiná funkce. Kód je simulated v [threads.ts](src/threads.ts).
- **Šipky** Vkládání z knihovny dřív zrušilo šipku mezi funkcemi vedle sebe. Teď přidává až za poslední z nich.
- **Testy, 25. 12. 2026, Windows 11, Google Chrome** Prošlo 2580 testů Vitest, sestavení, smoke.mjs, journey.mjs, mylibrary.mjs, carmode.mjs, carchoices.mjs, ownproject.mjs, pikit.mjs, rozlozeni.mjs a nová [knihovnavlakno.mjs](knihovnavlakno.mjs). Bez fyzické desky a auta.
- **Omezení** Program připojený importem má vlastní objekt auta, na skutečném Raspberry Pi se dvě ovládání jednoho auta nezkoušela. Skryté položky knihovny blok souběžného spuštění nabízí také.
- **Příští krok** Vyzkoušet řízení klávesnicí souběžně s popisem obrazu na autě s koly ve vzduchu.
- **Nasazení, 25. 12. 2026** Verze 2818980 je na webu, běh PiPython Pages 51834654114 prošel. Na veřejné adrese prošly smoke, journey, rozlozeni, knihovnavlakno a mylibrary v Chromu na Windows. Fyzická deska ani auto se nezkoušely.

## Rozložení bloků drží a šipky se nekryjí • nasazeno

- **Podnět** Skupiny položené vedle sebe se po změně občas přeskládaly a návratové šipky větví vedly přes sebe.
- **Příčina** Blockly po překreslení bloku náhodně odstrčí blízké skupiny. Aplikace navíc odsouvala skupiny už při malé mezeře a podle obdélníku celé skupiny, ne podle řádků. Po dopsání řádku v Pythonu se skupiny neposunuly se svou částí.
- **Rozložení** Skupina uhne jen při překryvu a po uvolnění místa se vrátí. Skupina připojená šipkou pod koncem programu patří do části, odkud šipka vede. Kód je v [regions.ts](src/regions.ts), projekt nese pole layout.places.
- **Uspořádat** Skládá skupiny vedle sebe podle pořadí v programu. Dřív je dalo pod sebe s velkou mezerou.
- **Šipky** [routes.ts](src/routes.ts) hledá souběžným šipkám vlastní dráhu s rozestupem 8 bodů. Každá větev podmínky má vlastní hrot. Křížení je dovolené, když by obchůzka byla dlouhá.
- **Testy, 25. 12. 2026, Windows 11, Google Chrome** Prošlo 2577 testů Vitest, sestavení, smoke.mjs, journey.mjs, ownproject.mjs, mylibrary.mjs a nová [rozlozeni.mjs](rozlozeni.mjs). Ta na dosud nasazené verzi selže hned při otevření projektu. Program s 15 funkcemi se otevírá a posouvá rychleji než v nasazené verzi. Bez fyzické desky a auta.
- **Omezení** Ve velmi úzké mezeře mezi skupinami se šipky mohou dál přiblížit. Proměnná dopsaná v Pythonu těsně před první funkci se vloží do části Funkce a posune ji. Chromebook s touchpadem se nezkoušel.
- **Příští krok** Otevřít na webu projekt, na kterém se chyba ukázala.
- **Nasazení, 25. 12. 2026** Verze 2818980 je na webu, běh PiPython Pages 51834654114 prošel. Na veřejné adrese prošly smoke, journey, rozlozeni, knihovnavlakno a mylibrary v Chromu na Windows. Fyzická deska ani auto se nezkoušely.

## Výběr klávesy a natočení kol vlevo nebo vpravo • nasazeno

- **Podnět** Nebylo jasné, co klávesnice vrací, a u řízení musel student sám řešit znaménko úhlu.
- **Klávesa** Blok klávesa v Tlačítkách a klávesnici nabízí i písmena, číslice, česká písmena a znaménka. Do Pythonu píše to, co vrací `readkey()`, tedy `"w"` nebo `key.UP`. V porovnání se stisknutou klávesou se pozná i z Pythonu, jiné texty zůstávají textem. Starší uložené projekty se načtou.
- **Natočení kol** Nový blok má výběr vlevo nebo vpravo a kladný úhel, píše `-20` nebo `+20`. Blok s úhlem od −30 do 30 zůstává. Oba píšou stejný příkaz, [python.ts](src/python.ts) je rozliší podle plusu a podle bloků v projektu.
- **Testy, 25. 12. 2026, Windows 11, Google Chrome** Prošlo 2575 testů Vitest, sestavení, smoke.mjs, journey.mjs, carmode.mjs, carinputs.mjs, pad.mjs, carlessons.mjs, mylibrary.mjs a nová [carchoices.mjs](carchoices.mjs), která oba bloky nastaví myší v okně 1024 × 720. Lessons.mjs sestavil z palety Řiď auto klávesnicí, Nouzové tlačítko a Hledej poklad. Carmode.mjs jednou selhal při souběhu s dalšími zkouškami na čekání na tlačítko, samostatně prošel.
- **Omezení** Soubor .py jen se zatáčením vlevo se otevře s původním blokem, chování je stejné. Velká písmena blok klávesa nenabízí, program má číst klávesu přes malá písmena. Skutečné auto ani Chromebook se nezkoušely.
- **Příští krok** Vyzkoušet oba bloky na autě s koly ve vzduchu.
- **Nasazení, 25. 12. 2026** Verze d2bc44e je na webu, běh PiPython Pages 51826603118 prošel. Na veřejné adrese prošly smoke, journey, carchoices a mylibrary v Chromu na Windows. Fyzická deska ani auto se nezkoušely.

## Moje knihovna funkcí a programů • nasazeno

- **Podnět** Student chce vlastní funkci vložit do nového programu, vlastní program importovat a zavolat, mít je v kategoriích a zvolit, co projekt ukazuje.
- **Výsledek** Poslední kategorie nabídky Moje knihovna, okno pro ukládání, přejmenování, mazání, kategorie a zálohu do souboru. Kód je v [library.ts](src/library.ts) a [LibraryPanel.tsx](src/LibraryPanel.tsx).
- **Funkce** Vloží se kopie i s importy, součástkami, proměnnými a funkcemi, které používá. Hodnoty hesel se s funkcí neukládají.
- **Program** Stane se modulem s funkcí stejného názvu. Projekt nese jeho kopii v poli modules. Na Pico jde jako soubor, do Raspberry Pi uvnitř hlavního programu, takže služba v autě se nemění.
- **Viditelnost** Pod trychtýřem lze skrýt kategorie, jednotlivé příkazy i položky knihovny. Výběr se ukládá v poli hidden.
- **Testy, 25. 12. 2026, Windows 11, Google Chrome** Prošlo 2575 testů Vitest včetně testů souběžné práce na blocích pro klávesy a zatáčení, sestavení, mylibrary.mjs, smoke.mjs, journey.mjs, ownproject.mjs, library.mjs, carmode.mjs a carservice.mjs s náhradním autem.
- **Omezení** Knihovna je jen v prohlížeči, účet ji nepřenáší. Nahrání na Pico ověřil jen náhradní objekt, balíček pro Raspberry Pi jen služba s náhradním autem na Windows. Skutečná deska, auto ani Chromebook se nezkoušely. Souběžné funkce uvnitř programu z knihovny nejsou v simulaci auta ověřené.
- **Příští krok** Vyzkoušet program z knihovny na skutečném Picu a autě, potom rozhodnout o ukládání knihovny do účtu.
- **Nasazení, 25. 12. 2026** Verze d2bc44e je na webu, běh PiPython Pages 51826603118 prošel. Na veřejné adrese prošly smoke, journey, carchoices a mylibrary v Chromu na Windows. Carservice.mjs se před nasazením znovu nespustil, v Pythonu chyběl balíček websockets. Fyzická deska ani auto se nezkoušely.

## Výukový projekt se ukládá jen jako nový • nasazeno

- **Podnět** Upravená ukázka se uložila pod názvem výukového projektu.
- **Výsledek** Uložení ukázky si řekne o název nového projektu, jméno ukázky odmítne a další ukládání jde do nového projektu. Platí to pro účet, stažení souboru, sdílení odkazem, celý projekt na Pico i program v Raspberry Pi. Kód je v [CloudPanel.tsx](src/CloudPanel.tsx), ukázku pozná isSample v [lesson.ts](src/lesson.ts).
- **Spuštění s účtem** Nezměněná ukázka se neukládá. U změněné se nabídka ukáže jednou, její zrušení spuštění nezastaví. V režimu celé obrazovky se neukáže, prohlížeč by ho ukončil.
- **Dřívější projekty** Projekty, které si student v účtu uložil pod názvem ukázky, zůstávají jeho a ukládají se dál do sebe.
- **Testy, 25. 12. 2026, Windows 11, Google Chrome** Prošlo 2542 testů Vitest, sestavení, ownproject.mjs, smoke.mjs, journey.mjs, carlessons.mjs, carmode.mjs, pad.mjs, library.mjs, carinputs.mjs, pikit.mjs a carservice.mjs s náhradním autem.
- **Omezení** Účet v ownproject.mjs nahrazuje paměť stránky. Cloud.mjs s emulátory Firebase se nespustil, chybí Java. Skutečná deska, auto ani Chromebook se nezkoušely.
- **Příští krok** Uložit upravenou ukázku se skutečným účtem.
- **Nasazení, 25. 12. 2026** Verze 603b8b8 je na webu, běh PiPython Pages 51812577591 prošel. Na veřejné adrese prošly smoke a journey v Chromu na Windows a uložení ukázky bez účtu nabídlo nový projekt. Fyzická deska se nezkoušela.

## Zastavení souběžné funkce a Nouzové tlačítko • nasazeno

- **Podnět** Uživatel nenašel, jak z jednoho vlákna ukončit druhé. Python takový příkaz nemá, správně se to dělá společnou proměnnou.
- **Výklad** V [carBasics.ts](src/carBasics.ts) přibylo téma Jak zastavit souběžnou funkci a pojem Příznak. Odkazuje na ně téma Dvě činnosti současně i nápověda bloku.
- **Projekt** Nouzové tlačítko stojí na konci seznamu v [carProjects.ts](src/carProjects.ts). Jedna funkce řídí auto, druhá čeká na klávesu.
- **Blok globální** Je v nabídce Funkce i Proměnné a seznamy. Do Počátečních proměnných ho vložit nejde, Python by hlásil chybu. Nově aplikace vysvětlí, kam patří.
- **Testy, 25. 12. 2026, Windows 11, Google Chrome** Prošlo 2541 testů Vitest, sestavení, smoke.mjs, journey.mjs, carmode.mjs a carlessons.mjs. Lessons.mjs sestavil z palety Nouzové tlačítko a Blikej za jízdy.
- **Omezení** Skutečné auto ani Chromebook se nezkoušely.
- **Příští krok** Vyzkoušet Nouzové tlačítko na autě s koly ve vzduchu.
- **Nasazení, 25. 12. 2026** Verze c03ab75 je na webu, běh PiPython Pages 51811281929 prošel. Na veřejné adrese prošly smoke, journey, carmode a carlessons v Chromu na Windows. Fyzická deska ani auto se nezkoušely.

## Víc štítků v knihovně a zapamatovaný výběr • nasazeno

- **Výsledek** Štítky se v knihovně zaškrtávají, jde jich vybrat víc a zobrazí se projekty s kterýmkoli z nich. Výběr zůstává v prohlížeči i po přepnutí záložky a novém načtení, zvlášť pro Pico a PiCar-X. Kód je v [CloudPanel.tsx](src/CloudPanel.tsx).
- **Testy, 25. 12. 2026, Windows 11, Google Chrome** Prošlo 2534 testů Vitest, sestavení, smoke.mjs, journey.mjs, library.mjs a carlessons.mjs. Nabídku jsem zkontroloval v okně 1024 × 720.
- **Omezení** cloud.mjs s emulátory Firebase jsem upravil, ale nespustil. Chromebook se nezkoušel.
- **Příští krok** Vyzkoušet výběr štítků na Chromebooku.
- **Nasazení, 25. 12. 2026** Verze 241a6a5 je na webu, běh PiPython Pages 51792247706 prošel. Na veřejné adrese prošly smoke, journey a carmode v Chromu na Windows. Fyzická deska se nezkoušela.

## Spojení s autem se samo obnovuje • nasazeno

- **Příčina** Služba odpojila prohlížeč po 3 sekundách ticha. Stránku přitom zastaví i otevřený dialog, například pojmenování součástky. Totéž udělá uspaný počítač nebo výpadek Wi-Fi. Která z příčin nastala v hlášeném případě, výpis neukázal.
- **Aplikace** [carLink.ts](src/carLink.ts) se po výpadku Wi-Fi připojí znovu stejným kódem, program sama nespustí. Funguje i se starší službou v autě.
- **Služba** [picar_service.py](public/picar_service.py) bez běžícího programu snese 10 minut ticha, za běhu dál zastaví po 3 sekundách.
- **Testy, 25. 12. 2026, Windows 11, Google Chrome** Prošlo 2534 testů Vitest, kontrola typů, sestavení, smoke.mjs, journey.mjs, carmode.mjs a carservice.mjs s náhradním autem, s novou i dosavadní verzí služby. Restart služby s novým kódem obnovování ukončí a aplikace si řekne o nový kód.
- **Omezení** Skutečné auto ani Chromebook se nezkoušely. Bluetooth se samo neobnovuje.
- **Příští krok** V autě spustit `auto aktualizuj` a ověřit delší programování v blocích i uspání počítače.
- **Nasazení, 25. 12. 2026** Verze 241a6a5 je na webu, běh PiPython Pages 51792247706 prošel. Na veřejné adrese prošly smoke, journey a carmode v Chromu na Windows. Fyzická deska se nezkoušela.

## Jeden systém pro PiCar-X s knihovnami SunFounder • nasazeno, vyzkoušeno na autě s koly ve vzduchu

- **Rozhodnutí** Uživatel chce jednu kartu pro všechny funkce. Auto jsme převedli z EzBlocku na knihovny SunFounder ve stejném systému, služba EzBlocku je vypnutá. Podpora EzBlocku ve službě zůstává.
- **Instalace** Umí ji [priprav-auto.sh](public/priprav-auto.sh) s `PIE_KNIHOVNY=1` a pomocník pro Windows. Řeší i věci, na kterých návod výrobce selhal: nesouladné verze NumPy, OpenCV a MediaPipe, chybějící `/opt/picar-x` a mikrofon s citlivostí 0 %.
- **Příkaz auto** Instalace přidá do Raspberry Pi příkaz `auto`, který spustí spojení s aplikací, a uvítací hlášku po přihlášení přes ssh i Pi Connect. Vyzkoušeno na autě přes ssh, v Pi Connect ne.
- **Doplněk knihovny** Po startu vrací deska asi sekundu nesmyslné hodnoty čidel, [picar_service.py](public/picar_service.py) na ně počká. Změř podlahu by jinak vyšla špatně.
- **Hlas** Výchozí je Vlasta z EdgeTTS a bez internetu Kasandra z Piperu, uživatel oba hlasy vybral poslechem. Přibyl blok mluv hlasem s náhradou.
- **Zkoušky na autě, 23. 12. 2026, PiCar-X, Raspberry Pi 4, Debian 12 po aktualizaci** Všech 30 projektů s autem se nasucho spustilo, u AI jen po odmítnutí neplatného klíče. Osm funkcí kamery, fotka, video, řeč a náhradní hlas bez internetu fungují. Z aplikace přes Wi-Fi běželo osm projektů, u devátého s AI se správně ukázalo, že chybí klíč.
- **Omezení** AI se skutečným klíčem ani poslech lidského hlasu nikdo nevyzkoušel. Umělý hlas z vlastního reproduktoru auto poznávalo špatně. Na podlaze auto nejelo. Projekty s pie_pi v autě neběžely.
- **Nasazení, 23. 12. 2026** Verze 2e2f63e je na webu a služba v autě jí odpovídá. Pi Connect je přihlášený.
- **Příští krok** Nahrát klíč Mistralu a projít Povídej si s umělou inteligencí, Poslouchej povely a Zastav před zdí na podlaze.

## Přehlednější nabídka bloků a hledání • nasazeno

- **Uspořádání** Kategorie Čtení, Ovládání a další mají podkategorie podle účelu a v nich nadpisy podle součástky. Na Picu je LED zvlášť od výstupů. Tabulka je v [shelves.ts](src/shelves.ts), příkaz se zařadí ke každé součástce, která mu rozumí.
- **Zapojení** Podle vývodu se pozná, co na něm je. Program se servem proto neukazuje bzučák. Bez zapojení zůstanou všechny možnosti. Kód je v [wiredParts.ts](src/wiredParts.ts).
- **Skrývání** Zapnuté oko skryje kategorie bez použitelných bloků, vždy zůstává Připojení komponent.
- **Hledání** Každý blok má v [blockWords.ts](src/blockWords.ts) anglické názvy, synonyma a příbuzná slova. Přesná shoda s názvem zůstává nahoře.
- **Nasazení, 24. 12. 2026** Verze 2675f32 je na webu, běh PiPython Pages 51464045633 prošel. Na veřejné adrese prošly smoke, journey a carmode v Chromu na Windows. Fyzická deska se nezkoušela.
- **Omezení** V prázdném projektu zůstávají Události a úlohy (Pico) a Soubory (auto), jejich bloky fungují i bez importu.
- **Jedna tabulka názvů** Bloky, kategorie i části plochy mají názvy v [names.ts](src/names.ts), texty na ně odkazují. Pro další jazyk zbývá přeložit tabulku, souvislé texty návodů, nápovědy bloků a rozhraní.
- **Nasazení tabulky a kabelů, 25. 12. 2026** Verze 3e1fcbb je na webu, běh PiPython Pages 51787665627 prošel. Na veřejné adrese prošly smoke, journey a carmode v Chromu na Windows. Fyzická deska se nezkoušela. V README jsou názvy dál ručně, test tam hlídá jen podkategorie.
- **Kabely** Vodič na desce zakrývá všechny cizí otvory, vidět zůstávají jen jeho konce.
- **Návody** Průvodce, texty návodů, wiki a README používají nové názvy. Testy jsou v [paletteFilter.test.ts](src/paletteFilter.test.ts).

## Auto s EzBlockem, zastavení motorů a snadná příprava • nasazeno, vyzkoušeno na autě s koly ve vzduchu

- **Výchozí stav** První zkoušky na skutečném PiCar-X s EzBlockem 2.0.2 ukázaly, že programy končí na chybějící knihovně picarx a služba po programu neumí vypnout motory.
- **EzBlock** Služba [picar_service.py](public/picar_service.py) pozná knihovnu v autě bez spuštění hardwaru. Pro EzBlock zapíše do `~/pipython/.ezblock` moduly se jmény standardní knihovny, generovaný Python se proto nemění. Poslech řeči, umělá inteligence, hotové pohyby a video tam vypíšou srozumitelný důvod, proč nejdou.
- **Motory** Služba zapisuje nulu přímo do Robot HAT přes I²C. Dělá to před programem, po něm a opakovaně během zastavování. Když zápis nejde, program pro auto nespustí. Pád nebo zamrznutí služby řeší samostatný hlídač.
- **Příprava** Pomocník [priprav-auto.cmd](public/priprav-auto.cmd) pro Windows a skript [priprav-auto.sh](public/priprav-auto.sh) pro terminál službu nainstalují, aktualizují a spustí. Aplikace upozorní na starší službu.
- **Kontrola knihoven** Okno připojení po spojení vypíše chybějící knihovny, dotčené projekty a postup. Seznam je v [carParts.ts](src/carParts.ts).
- **Ukázky** Vyhni se překážce, Zastav před zdí a Parkovací senzor se rozjedou až po platném měření a bez něj stojí.
- **Zkoušky na autě, 23. 12. 2026, PiCar-X, Raspberry Pi 4, Python 3.11.2, EzBlock 2.0.2, bez pohybu** Rozpoznání knihovny, nulový zápis za 1,8 ms, baterie, dálkoměr, čidla čáry, kamera s fotkou a příprava českého hlasu. Prošel i pomocník pro Windows včetně cesty bez internetu v autě, přihlášení šlo klíčem místo hesla.
- **Zkoušky pohybu, 23. 12. 2026, stejné auto, kola ve vzduchu** Serva řízení i kamery, tón a jízda vpřed a vzad proběhly bez chyby, uživatel potvrdil, že se kola točila a po zastavení žádné netočilo dál. Služba zapsala nulu po běžném konci, po konci bez povelu zastav i po chybě za jízdy. Program, který Stop ignoruje a stále přidává výkon, skončil za 0,97 s po Stop, 3,67 s po odmlčení prohlížeče a 0,03 s po násilném konci služby. Bez pohybu skončil 3 s po zamrznutí služby.
- **Výukové projekty na stejném autě** Nasucho, tedy bez povelů motorům a servům, prošlo 25 z 30 projektů s autem a ukázky ovladače. Poslouchej povely, Povídej si s umělou inteligencí, Popiš, co vidíš, Natoč jízdu a Hlasový asistent potřebují knihovny SunFounder a program to napíše. Zkouška našla chybějící readchar a sunfounder_controller, ztracené rychlé klávesy, LED obsazenou službou EzBlocku a cestu /home/pi u jiného uživatele, vše je opravené. Projekty s gpiozero běžely v autě s náhradními vývody. Třináct projektů s knihovnou pie_pi v autě neběželo.
- **Z aplikace přes Wi-Fi** Chrome na Windows spustil na autě Ahoj, auto, Rozjeď auto, Zastav před zdí, Blikej za jízdy, Řiď auto klávesnicí, Dvě páčky a Jeď a foť, včetně Stop a zavření prohlížeče za jízdy.
- **Testy, 23. 12. 2026, Windows 11, Google Chrome** Prošlo 2341 testů Vitest, kontrola typů, sestavení, smoke.mjs, journey.mjs, carmode.mjs, carservice.mjs, picar.mjs, pad.mjs a carlessons.mjs. Lessons.mjs --picar sestavil od nuly tři změněné lekce.
- **Omezení** Služba sama pozná jen zápis nuly, skutečné zastavení musí vidět člověk. Doběh nikdo nezměřil. Wi-Fi jsme za jízdy nevypnuli, zkouška jen přestala posílat zprávy. Na podlaze auto nejelo. Dokud program i spojení běží, dobu jízdy nic neomezuje. Vlastní služba EzBlocku běží v autě dál a může ho řídit také. Standardní instalaci SunFounder nikdo na autě nevyzkoušel. Bluetooth se připojit nepodařilo, příčina není známá.
- **Nasazení, 23. 12. 2026** Verze a6e2879 je na webu, smoke.mjs a journey.mjs prošly i proti živé stránce. Skript priprav-auto.sh z webu prošel v autě v dočasné složce.
- **Příští krok** Spustit pomocníka z webu se zadáním hesla a projít z aplikace Rozjeď auto a Zastav před zdí, nejdřív s koly ve vzduchu. Dál zbývá plynulé natáčení předních kol a fotka z kamery v aplikaci.

## Vlastní ovladač pro PiCar-X • nasazeno, čeká na ověření na skutečném zařízení

- **Výsledek** Student si v záložce Ovladač složí plochu z páček, křížů, plynu, tlačítek, kamery a údajů. Program čte prvky podle stejných jmen v simulaci i na autě.
- **Model** [pad.ts](src/pad.ts) drží mřížku 16 × 9, vkládání, ověření souboru, jména a přiřazení gamepadu. Uložená plocha je v projektu v `car.pad`. Bez ní se ovladač sestaví podle programu v [padLayouts.ts](src/padLayouts.ts), starší projekty se nemění.
- **Rozhraní** [PadPanel.tsx](src/PadPanel.tsx), [PadTiles.tsx](src/PadTiles.tsx) a [pad.css](src/pad.css). Hodnoty prvků řídí [padDriver.ts](src/padDriver.ts), gamepad [gamepad.ts](src/gamepad.ts).
- **Auto a telefon** [picar_service.py](public/picar_service.py) předává prvky knihovně sunfounder_controller na port 8765. Knihovna si po odpojení pamatuje poslední polohu páčky, služba proto při odmlčení ovladače pošle klidové hodnoty. Druhý kód otevře jen ovladač, stránku s QR kódem má [PadRemote.tsx](src/PadRemote.tsx).
- **Výuka** Přibyly projekty Dvě páčky a Plyn a kříž pro kameru.
- **Audit** Nezávislá kontrola je v [AUDIT-9.md](AUDIT-9.md). Závažné a střední nálezy jsou opravené. Další kontrola všech tří novinek našla 2 závažné chyby: mezerník po kliknutí myší nezastavil auto a poslední věta se po novém startu zopakovala. Obě jsou opravené, stejně jako 5 středních. Následné kolo závažnou ani střední chybu nenašlo.
- **Testy, 23. 12. 2026, Windows 11, Google Chrome** Prošlo 2309 testů Vitest, kontrola typů, sestavení, pad.mjs, carinputs.mjs, carmode.mjs, carlessons.mjs s 58 projekty, smoke.mjs, journey.mjs, library.mjs, pikit.mjs a s náhradním autem carservice.mjs a picar.mjs. Lessons.mjs --picar sestavil z palety od nuly všechny lekce auta. Lekce Plyn a kříž pro kameru jednou neprošla na krátkém čekání při souběhu zkoušek, samostatně prošla třikrát. Cloud.mjs jsme nespouštěli.
- **Nasazení, 23. 12. 2026** Verze b7c1da7 je na webu, smoke.mjs, pad.mjs a journey.mjs prošly i proti živé stránce. Dvě drobné opravy z posledního kola následují v dalším commitu.
- **Omezení** Skutečné auto, telefon ani gamepad nikdo nevyzkoušel, spojení běželo proti službě s náhradou knihovny SunFounder. Stránka na HTTPS nemusí smět otevřít obraz kamery ani spojení v místní síti, iPhone ho nejspíš zablokuje.
- **Příští krok** Na podloženém autě spustit Dvě páčky, naskenovat QR kód telefonem s Androidem a ověřit, že se kola po vypnutí Wi-Fi v telefonu do dvou sekund zastaví. Potom připojit skutečný gamepad na školním Chromebooku.

## Klíče pro AI z Nastavení • nasazeno, čeká na ověření na skutečném zařízení

- **Formulář** Nastavení v režimu Raspberry Pi 4 nahraje, zjistí a smaže klíče v `secret.py`. Kód je v [CarSecrets.tsx](src/CarSecrets.tsx) a [secretFile.ts](src/secretFile.ts). Bez úpravy Raspberry Pi, pomocný program spustí i dnes nasazená služba.
- **Varování** Když se AI nepřipojí nebo klíč odmítne, hlášení odkáže na Nastavení a nabídne tlačítko Nahrát klíč.
- **Testy, 23. 12. 2026, Windows 11, Google Chrome** Prošlo 2167 testů Vitest, kontrola typů, sestavení, smoke.mjs, journey.mjs, carmode.mjs a carlessons.mjs. Carservice.mjs s náhradním autem prošel s novou i s dnes nasazenou verzí služby: uložení, výpis a smazání klíče, zachování ostatních řádků, odmítnutí poškozeného souboru, varování a návrat z připojení do Nastavení.
- **Omezení** Na skutečném Raspberry Pi to nikdo nevyzkoušel. Přenos není šifrovaný.
- **Příští krok** Navrhnout šifrovaný přenos. Bude potřebovat novou verzi služby a nejspíš knihovnu pro šifrování, nešifrovaná volba musí zůstat pro neupravené Raspberry Pi.

## AI Vibe od Mistralu a návody na přípravu • nasazeno, čeká na ověření na skutečném zařízení

- **Vibe** Nový blok, import klíče `MISTRAL_API_KEY`, simulace, vyhledávání a kontroly. Aplikace pozná Mistral zadaný do třídy jiné služby, klíč napsaný v projektu a chyby 401, 402 a 429. Tři lekce s umělou inteligencí používají Vibe místo OpenAI.
- **Návody** Devět postupů je v [guides.ts](src/guides.ts), sedm pro Raspberry Pi a dva pro Pico. Odkazy v lekci a v okně připojení se vybírají podle kódu programu.
- **Opravy** Odkaz na instalaci knihoven SunFounder vedl na neexistující stránku. Služba spuštěná přes `sudo` hledala klíč i zvuky ve složce správce.
- **Testy, 23. 12. 2026, Windows 11, Google Chrome** Prošlo 2162 testů Vitest, kontrola typů, sestavení, smoke.mjs, journey.mjs, carmode.mjs, carlessons.mjs včetně prokliků v okně 1024 × 720 a carservice.mjs s náhradním autem. Lessons.mjs sestavil z palety od nuly tři lekce s Vibe a lekci Wi-Fi s limitem. Na plně vytíženém počítači předtím journey.mjs padal na pevných pauzách, po uvolnění prošel celý.
- **Omezení** Skutečné auto ani klíč Mistralu nikdo nevyzkoušel. Podle dokumentace třída `LLM` vlastní adresu přijímá, podobu chyb a odeslání snímku je potřeba ověřit na autě. Spuštění služby přes `sudo` na Linuxu také neproběhlo.
- **Příští krok** Vytvořit v autě `secret.py` podle návodu a spustit projekty Povídej si s umělou inteligencí a Popiš, co vidíš.

## Součástky pro Raspberry Pi 4 • nasazeno, čeká na ověření na skutečném zařízení

- **Katalog** Raspberry Pi 4 nabízí všechny součástky jako Pico a navíc převodník **MCP3008**. Přibyl potenciometr, fotorezistor, joystick, Grove Light a Sound, LED sloupec, sedmisegment, 74HC595, TM1637, LCD, OLED, čidla SHT31, BH1750, BME280, LIS3DH a VL53L0X, teploměr DHT, krokový motor, LED pásek, klávesnice a ultrazvukový dálkoměr. Popis zapojení je v [README.md](README.md).
- **Bloky** Nová skupina Moduly a čidla je v [gpio.ts](src/gpio.ts), simulace v [piKitPython.js](src/piKitPython.js), knihovna pro skutečnou desku v [pie_pi.py](public/pie_pi.py). Aplikace ji posílá do Raspberry Pi spolu s programem. Adresy modulů I²C vypíše blok **najdi adresy I²C**.
- **Projekty** Nové díly mají 19 projektů se zapojením a lekcí v [piKitProjects.ts](src/piKitProjects.ts), většinou podle projektů pro Pico. Projekty s autem mají štítek **PiCar-X**.
- **Silové projekty • nasazeno** Tranzistor jako spínač, Relé řízené pohybem, Čerpadlo na chvíli, Rozjezd motoru a Motor tam a zpět jsou v [piPowerProjects.ts](src/piPowerProjects.ts). Stojí na konci seznamu od pozice 58, aby se neposunuly projekty z webu. Prošlo 2334 testů Vitest, kontrola typů, sestavení, lessons.mjs --picar, carlessons.mjs, carmode.mjs, carinputs.mjs, pad.mjs, pikit.mjs, library.mjs, smoke.mjs a journey.mjs. Nezávislá kontrola potvrdila zapojení a našla 8 nedostatků v textech, všechny jsou opravené. Verze 94b6b5d je na webu od 23. 12. 2026 a smoke.mjs, carlessons.mjs i journey.mjs prošly proti živé stránce. Journey.mjs na vytíženém počítači předtím dvakrát spadl na pevné pauze po psaní, teď na bloky čeká.
- **Kontrola** Dvě kola nezávislé kontroly součástek našla 23 chyb a nedostatků, třetí kolo u projektů dalších 9. Všechny jsou opravené. Nejzávažnější byla klávesnice 4 × 4, která by na skutečné desce mohla číst špatný znak.
- **Testy, 23. 12. 2026, Windows 11, Google Chrome** Na konečném stavu prošlo 2262 testů Vitest, kontrola typů, sestavení, pikit.mjs s 26 zapojeními, carlessons.mjs s cílem každého projektu, lessons.mjs pro obě desky, carmode.mjs, carinputs.mjs, library.mjs, smoke.mjs a journey.mjs. Před přidáním projektů prošly i carservice.mjs a picar.mjs s náhradním autem. Lessons.mjs při souběhu nečekal na přidání větve, je opravený. Ve složce jsou i nevydané změny pro AI Vibe a návody.
- **Omezení** Nic neběželo na skutečném Raspberry Pi ani se skutečnou součástkou. Knihovnu ověřil jen [pikit_driver.py](pikit_driver.py) s náhradními vývody. LED pásek a MCP3008 nejdou použít v jednom programu, oba potřebují GPIO10. Bez projektu zůstává dioda 1N5819 a USB adaptér.
- **Příští krok** Na skutečném Raspberry Pi 4 zapnout SPI a I²C, zapojit potenciometr přes MCP3008 a jedno čidlo I²C a projít projekty Stmívač s potenciometrem a Počasí ve třídě.

## Ovládání a senzory v panelu Auto • nasazeno a ověřeno

- **Ovládání** Směrový kříž, páčka a gamepad posílají programu klávesy nebo pole telefonu podle toho, co čte. Malý plán ukazuje jízdu a pod ním je vidět, co program dostal. Kód je v [CarInputs.tsx](src/CarInputs.tsx) a [carControls.ts](src/carControls.ts).
- **Klávesnice** Obraz klávesnice svítí u držených kláves a označí ty, které program porovnává. Ukazuje se i pod Zapojením.
- **Senzory** Ručně jde měnit vzdálenost, odstíny pod autem, věc před kamerou, řeč do mikrofonu, tlačítko USER, baterii a náklon. Bez zásahu měří čidla místnost. Podněty pro ultrazvuk, čáru a kameru jsou v projektu v `car.world.senses`.
- **Testy, 23. 12. 2026, Windows 11, Google Chrome** Prošel Vitest, kontrola typů, sestavení, carinputs.mjs, carmode.mjs, carlessons.mjs, smoke.mjs a journey.mjs. Při souběhu s dalšími sadami jednou spadla na časování zkouška času v carmode.mjs, jedno čekání na LED ve smoke.mjs a jeden krok v journey.mjs, po zopakování prošly.
- **Omezení** Gamepad je vyzkoušený jen náhradní, skutečný nikdo nepřipojil. Skutečné auto také ne. Kamera a mikrofon počítače do podnětů pro čidla nevstupují, kromě tlačítka Mluvit pod terminálem. Simulace nemá třídu `UserButton`, tlačítko čte `Pin("USER")`.
- **Příští krok** Připojit skutečný gamepad na školním Chromebooku a na autě ověřit, že tlačítko USER dává při stisku 0.

## Raspberry Pi 4 jako hlavní deska druhého režimu • nasazeno a ověřeno

[Běh pro f66bc3a](https://github.com/etCharion/PiPython/actions/runs/51325860616) úspěšně publikoval web i pravidla Firestore. Na [veřejné adrese](https://etcharion.github.io/PiPython/) v Google Chromu na Windows prošly smoke.mjs, journey.mjs, carlessons.mjs a carinputs.mjs. Zkouška carmode.mjs tam odhalila chybu, která byla v obou částech: tlačítko zůstalo v simulaci stisknuté, když po stisku hned následovalo přepnutí panelu. Oprava vyšla v [běhu pro d2d979c](https://github.com/etCharion/PiPython/actions/runs/51329020584), po něm na webu prošly smoke.mjs, journey.mjs i carmode.mjs.

- **Oprava** Pravé tlačítko na bloku import v režimu auta skončilo chybou a blok zůstal viset na myši. Nabídka se otevře vždy, i kdyby se nápověda nepodařila sestavit.
- **Pohledy** Režim má záložky **Zapojení** a **Auto**. Zapojení ukazuje 40 vývodů Raspberry Pi 4, nepájivé pole, katalog, schéma i kontrolu obvodu stejně jako u Pica. Přepnutí běžící simulaci nezastaví.
- **Vývody GPIO** Nová skupina bloků pro knihovnu gpiozero, je první z nabídky auta. Tabulka je v [gpio.ts](src/gpio.ts), simulace v [gpioPython.js](src/gpioPython.js). Přibylo devět projektů s obvodem a lekcí, první z nich je výchozí projekt.
- **Audit** Čtyři kola srovnala obě části: nabídky, paletu, úpravy, Zpět a Znovu, uložení, krokování, body zastavení, chybová hlášení, katalog, lekce a okno 1024 × 720. Opravily se příkazy Pica v nápovědě, radách k chybám a našeptávání, import ze špatné knihovny u `LED(17)` a klávesnice, která po přidání záložek v Zapojení chyběla. Poslední kolo závažnou chybu nenašlo.
- **Testy, 23. 12. 2026, Windows 11, Google Chrome** Prošlo 1941 testů Vitest, kontrola typů, sestavení, smoke.mjs, journey.mjs, carmode.mjs, carlessons.mjs, library.mjs, carservice.mjs a picar.mjs s náhradním autem a lessons.mjs pro obě desky.
- **Omezení** Skutečné Raspberry Pi 4 ani součástky nikdo nezapojil. Simulace umí jen část gpiozero, chybí třeba RPi.GPIO, I²C a převodník MCP3008. Čidla pro I²C a displeje proto katalog u Raspberry Pi nenabízí.
- **Příští krok** Nahrát ukázku Blikající LED na GPIO17 do skutečného Raspberry Pi 4 a ověřit spuštění, zastavení i zhasnutí LED po konci programu.

## Projekty a Výuka pro PiCar-X a Raspberry Pi 4 • nasazeno a ověřeno

- **Projekty** 28 projektů s autem, z toho 18 nových, a 9 projektů s obvodem na Raspberry Pi 4. Jdou od prvního výpisu a jízdy přes čidla, čáru a kameru po hlasového asistenta. V knihovně jde vybírat podle štítku i součástky.
- **Výuka** Každý projekt má kroky, vysvětlení, úkol s odpovědí, kontrolu programu, diagram a radu pro skutečné zařízení. Texty auta jsou v [carNotes.ts](src/carNotes.ts), obvodů v [piProjects.ts](src/piProjects.ts). Restart u auta vrací místnost, u obvodu zapojení.
- **Wiki** Deset principů a slovník pro auto v [carBasics.ts](src/carBasics.ts). Elektronika má v tomto režimu texty a ukázky pro GPIO a gpiozero.
- **Blok** Přibyl blok pro hledání barvy uložené v proměnné.
- **Testy, 23. 12. 2026, Windows 11, Google Chrome** Prošlo 1931 testů Vitest, kontrola typů, sestavení, carlessons.mjs, smoke.mjs a journey.mjs. Lessons.mjs sestavil z palety od nuly všech 37 lekcí tohoto režimu i 38 lekcí pro Pico. Carmode.mjs prošel až při opakování, zkouška vlákna v metodě předtím při souběhu více zkoušek jednou selhala. Ve složce současně pracovala další sezení, před vydáním je potřeba testy zopakovat na konečném stavu.
- **Omezení** Všechny projekty běžely jen v simulaci. Skutečné auto, Raspberry Pi ani Chromebook nikdo nevyzkoušel. Rychlosti, časy zatáčení a meze čidel čáry bude třeba na autě doladit.
- **Příští krok** Projít s autem prvních pět lekcí a upravit hodnoty podle skutečné jízdy.

## Oddělené projekty pro Pico a PiCar-X • nasazeno, čeká na skutečný účet

- **Hotovo** Každá část má vlastní ukázky, uložené projekty, štítky i přijaté odkazy. Druhou část otevře Nastavení. Otevření poslední práce po přihlášení může přepnout část, tlačítko to předem napíše.
- **Data** Uložený projekt i přijatý odkaz mají nové pole `platform`. U starších ho aplikace zjistí z obsahu projektu, uloží se až při dalším uložení. Zrušený starší odkaz zůstává v obou částech, aby šel odebrat.
- **Nasazení** Pravidla Firestore musí vyjít před webem, jinak ukládání skončí chybou oprávnění. Workflow to dělá v tomto pořadí samo.
- **Testy, 23. 12. 2026, Windows 11, Google Chrome** Prošlo 1932 testů Vitest, kontrola typů, sestavení, library.mjs, smoke.mjs, journey.mjs a carmode.mjs. Lessons.mjs se u této úpravy nespouštěl. Ve složce současně pracovala další sezení, před vydáním je potřeba testy zopakovat na konečném stavu.
- **Omezení** Zkouška účtu používá náhradní službu. Nová pravidla Firestore a rozšířený cloud.mjs se nespustily, na počítači chybí Java pro emulátory.
- **Příští krok** Uložit pod skutečným účtem jeden projekt v každé části.

## Nápověda s bloky, přepnutí účtu a karty projektů • nasazeno, čeká na skutečný účet

- **Nápověda** Každý princip a každý blok začíná odstavcem **K čemu to je** s obecným využitím. Texty jsou v [wikiUse.ts](src/wikiUse.ts). Ukázky principů, součástek a bloků se kreslí v blocích i v Pythonu, stejně tak nápověda z pravého tlačítka. **Ukázat odpověď** je tlačítko, ne rozbalovací heslo.
- **Účet** Přes jméno v liště jde přepnout účet. Zrušené přihlášení nechá původní účet. Neuložená práce zůstane v editoru, uložený projekt předchozího účtu se zavře.
- **Karty** Zvýraznění vede kolem celé karty vlastního i sdíleného projektu. Náročnost ukazují dva štítky s tečkami, Program a Zapojení.
- **Oprava** Nápověda některých bloků v režimu auta končila chybou.
- **Testy, 23. 12. 2026, Windows 11, Google Chrome** Prošlo 1705 testů Vitest, kontrola typů, sestavení, smoke.mjs, journey.mjs, carmode.mjs a lessons.mjs. Všech 368 témat wiki se vykreslilo bez chyby.
- **Omezení** Přepnutí účtu je vyzkoušené jen s náhradní přihlašovací službou. Test je doplněný v cloud.mjs, ale nespustil se, protože na počítači chybí Java pro emulátory Firebase. Se skutečným účtem Google ho nikdo nezkoušel.
- **Příští krok** Spustit cloud.mjs na počítači s Javou nebo přepnutí vyzkoušet po nasazení se dvěma účty.

## Režim PiCar-X • nasazeno, čeká na skutečné auto

[Běh pro 3551d37](https://github.com/etCharion/PiPython/actions/runs/51312523146) úspěšně publikoval verzi na [GitHub Pages](https://etcharion.github.io/PiPython/). V Google Chromu na Windows prošly na veřejné adrese souběžně smoke.mjs, journey.mjs a carmode.mjs. Soubor picar_service.py je na webu ke stažení.

Druhý režim pro PiCar-X a Raspberry Pi 4 se volí v Nastavení za ikonou přihlášení. Přehled příkazů a zjednodušení simulace je v [PICAR-PLAN.md](PICAR-PLAN.md), postup v [README](README.md#režim-picar-x).

- **Hotovo** Bloky, převod z Pythonu a zpět, nápověda, wiki a simulace jízdy, čidel, kamery, zvuku, řeči, AI, ovladače a Robot HAT. Projekty a Výuka mají vlastní oddíl výše.
- **Připraveno** Spojení přes Wi-Fi a Bluetooth se službou [picar_service.py](public/picar_service.py), port 8767. Starší samostatná zkouška spojení má port 8765.
- **Kontroly** Dvě nezávislé kontroly našly dohromady 30 chyb. Opravené jsou všechny, opravy druhé kontroly už další nezávislá kontrola neprověřovala.
- **Testy, 23. 12. 2026, Windows 11, Google Chrome** Prošlo 1703 testů Vitest, kontrola typů, sestavení, carmode.mjs, carservice.mjs s náhradním autem, picar.mjs, smoke.mjs, journey.mjs a lessons.mjs se všemi návody. Z 44 programů z návodu a balíčku SunFounder jich v simulaci běží 39, zbylých pět potřebuje vlastní pomocný soubor, knihovnu openai nebo zápis, který MicroPython nezná.
- **Omezení** Skutečné PiCar-X, Raspberry Pi, Bluetooth, Chromebook ani školní Wi-Fi nikdo nevyzkoušel. Sdílení projektů auta přes účet také ne. Služba na Linuxu používá části, které na Windows nejdou spustit.
- **Příští krok** Zkusit s autem Wi-Fi a Bluetooth podle README. Když školní síť spojení zablokuje, vyzkoušet samostatný router nebo Bluetooth.

## Opravy čtvrtého až osmého auditu • nasazeno a ověřeno

[Běh pro ffed61f](https://github.com/etCharion/PiPython/actions/runs/51204432024) úspěšně publikoval verzi na [GitHub Pages](https://etcharion.github.io/PiPython/). V Google Chromu na Windows prošly na veřejné adrese postupně smoke.mjs a journey.mjs.

Zadání je v AUDIT-4.md až AUDIT-8.md, každé kolo provedl nový nezávislý agent. Šesté až osmé kolo nenašlo žádnou závažnou chybu.

- **Bloky** Vkládání klávesnicí za vybraný příkaz, příkazy na více řádků, úpravy Pythonu vedle odložených bloků, smyčka s `else`.
- **Python** Bloky se při psaní obnovují po krátké pauze a plocha se nevytváří znovu, takže psaní nezdržuje a paměť neroste. Úprava bloku hned po psaní platí. Zpět nechá kurzor u změny. Body zastavení se posouvají se svým řádkem.
- **Rady a hledání** Chybějící import hlásí Chyby před spuštěním, přibyly rady k častým omylům a běžná slova v paletě i wiki.
- **Simulace** Import s hvězdičkou, čas podle rychlosti a pauzy, kontrola čísel vývodů a klidové hodnoty tlačítka.
- **Testy, 23. 12. 2026, Windows 11, Google Chrome** Prošlo 1328 testů Vitest, kontrola typů, sestavení, smoke.mjs, journey.mjs a lessons.mjs se všemi 38 návody.
- **Omezení** Fyzické Pico, školní Chromebook, macOS a Edge neověřeny. Otevřené zůstávají nálezy S3 až S14 z AUDIT-8.md, střední jsou S3 až S5 (rady u desetinných čísel a odsazení, slova v hledání).
- **Příští krok** Opravit S3 až S5 a vyzkoušet program a hlášení chyb na skutečném Picu a na školním Chromebooku.

## Opravy druhého a třetího auditu • nasazeno a ověřeno

[Běh pro 66b9689](https://github.com/etCharion/PiPython/actions/runs/51124851701) úspěšně publikoval verzi na [GitHub Pages](https://etcharion.github.io/PiPython/). V Google Chromu na Windows prošly na veřejné adrese postupně smoke.mjs a journey.mjs.

Zadání je v AUDIT-2.md a AUDIT-3.md. Třetí audit provedl nezávislý agent po opravách druhého.

- **AUDIT-2, A1 až E5** Převod Pythonu beze změn zápisu, jedna rada u chyby, nabídky Výpis a text a Proměnné a seznamy, odpovědi u otázek, kratší diagram programu, sbalení stejných větví ve schématu.
- **AUDIT-3, N1 a N19** Podmínky s `not` a `and` nebo `or` si zachovají význam. Nesouhlasné odsazení se hlásí jako chyba a bloky z něj řádky nepřeskládají.
- **AUDIT-3, N2 až N7, N14 až N16** Terminál i Chyby ukazují stejný řádek a stejnou radu. Přibyly rady k častým překlepům.
- **AUDIT-3, N8 až N10, N18** Program v simulaci bez importu skončí chybou jako na Picu. Simulace umí `high`, `low`, `init`, `duty_ns` a `PWM(15)`, u dalších příkazů desky řekne, že je nepodporuje. Příkaz `input` není podporovaný a program na to upozorní.
- **AUDIT-3, N11 až N13, N17** Hledání bloku nabídne chybějící import, wiki neodkazuje víceznačná slova, opravené texty lekcí.
- **Testy, 22. 12. 2026, Windows 11, Google Chrome** Prošlo 1024 testů Vitest, kontrola typů, sestavení, smoke.mjs, journey.mjs a lessons.mjs se všemi 38 návody. Lessons.mjs nově čeká na kategorii nové součástky nejvýš 2 sekundy, objevuje se asi 50 ms po překreslení a test předtím občas spadl.
- **Omezení** Fyzické Pico, školní Chromebook a macOS neověřeny. Opravy třetího auditu už další nezávislý audit neprověřoval.
- **Příští krok** Vyzkoušet program a hlášení chyb na skutečném Picu a na školním Chromebooku.

## Výuka jen z bloků • rozpracováno

Po vymazání obou částí všech 38 ukázek sestavit zapojení i program podle Výuky. Při stavbě vybírat příkazy a hodnoty z palety bez vkládání Pythonu. Opravit překážky a porovnat výsledky se vzory.

## Audit začátečnického prostředí • nasazeno a ověřeno

[Běh pro 88ac1d5](https://github.com/etCharion/PiPython/actions/runs/50892396698) úspěšně publikoval verzi na [GitHub Pages](https://etcharion.github.io/PiPython/). V Google Chromu na Windows prošly na veřejné adrese postupně smoke.mjs a journey.mjs včetně všech šesti výsledků kostky, čtyř variant restartu, wiki a offline režimu.

- **K1–K7** Opraveno řetězené porovnání, přepočet ADC, negace, priorita operátorů, obnova větví, komentářů a prázdných řádků. Testy pokrývají i víceřádkový zápis a tabulátory v nerozpoznaném kontejneru. Importy se rozhodují podle syntaxe.
- **E1–E7** Česká diagnostika rozlišuje výjimky a časté syntaktické chyby, ukazuje řádek a blok, z varování vede odkaz do wiki. Přenos chyb ověřen s náhradním sériovým portem.
- **E8–E9** Doplněna varování k názvům a smyčkám. Přejmenování zůstává ruční. Před spuštěním na Picu se varování zobrazí ve vlastním dialogu, ostatní potvrzení zůstávají systémová.
- **N1–N5** Prázdné nabídky nabízejí potřebné importy, přibyla vestavěná LED, seznamy, výrazy, funkce, české popisky a označení příkazů jen pro desku. Střída 0–65535 zůstává vedle procent kvůli návodům. ADC(4) v simulaci používá pevný vzorek a čas v mikrosekundách je přibližný.
- **W1–W7** Propojené články, historie, 29 principů, 122 pojmů, 41 součástek, hledání podle synonym a rozbalovací příklady z palety. Principy začínají tématem Co je program. N-tice následuje po smyčkách.
- **V1–V6** Všech 38 projektů má kroky s kontrolou zapojení a porovnáním kódu se vzorem. Celkem 179 úseků programu s očíslovanými pokyny a vysvětlením. LED sloupec má pět skupin místo 41 jednotlivých kroků. Úvodní řada 34–38 zachovává čísla dřívějších ukázek. Kontrola kódu neprokazuje správnost odlišných řešení. Doplnění importů nabízíme jen v prázdném programu.
- **D1–D2** Diagram seskupuje příkazy, odděluje definice a zobrazuje větve. Schéma zvýrazní vybraný uzel a umožní návrat na krok s vodičem. Velké schéma lze přizpůsobit i pod 50 % pro přehled celku.
- **Hrací kostka** Šest bloků pokud s větví Jinak zapíná i vypíná LED. Ověřeno šest výsledků v MicroPythonu včetně přechodu z 6 na 1. Nezávislá kontrola vedla k doplnění pokynů pro tlačítko a čekání a k opravě kontroly pořadí importovaných jmen.

Windows, Node.js 24.14.0, Google Chrome přes Playwright. Prošlo 718 testů, produkční sestavení, smoke.mjs, journey.mjs a lessons.mjs. V rozlišení 1024 × 720 se podařilo u všech 38 ukázek po vymazání obou částí zapojit díly myší a vložit Python po úsecích z Výuky. Po převodu na bloky se kód, hodnoty, vývody a vodiče shodovaly se vzorem. Test dostupnosti bloků proběhl samostatně v Blockly. V Chromu prošel návrat z wiki, označení GP0 ve schématu, Vedle sebe, skrytí zapojení, terminál a simulované gesto touchpadu. Vite upozorňuje na velikost balíčku. Další krok je vyzkoušet diagnostiku a nahrávání na fyzickém Pico W nebo WH a čitelnost na školním Chromebooku se studenty. Tyto zkoušky zatím neproběhly.

## Sestavení od nuly a wiki • nasazeno a ověřeno

[Běh pro c111381](https://github.com/etCharion/PiPython/actions/runs/50692458757) úspěšně publikoval změny. Na [veřejném webu](https://etcharion.github.io/PiPython/) prošly smoke.mjs i journey.mjs včetně restartu a úprav n-tice. [Běh adfa0a0](https://github.com/etCharion/PiPython/actions/runs/50772755138) nasadil čtení bloků a Pythonu na první místo, kolekce za smyčky. Veřejný web prošel smoke.mjs i journey.mjs.

U všech 33 ukázek rozšířeny pokyny na 163 kroků kódu. Nad polem se ukazuje přesný název z katalogu, první otvor nebo konce spoje a kontrola osazení včetně odporu. Wiki čerpá ze skutečné palety, rozlišuje hodnoty a příkazy a dovoluje upravit blok v oddělené ukázce. Rozšířené texty, formátování pojmů a ukázky použití zahrnují i n-tici, seznam a slovník.

Windows, Node.js 24.14.0, Google Chrome přes Playwright. Prošlo 449 testů, build, smoke.mjs, journey.mjs a [lessons.mjs](lessons.mjs). Při 1024 × 720 se po vymazání obou částí ve všech ukázkách podařilo podle zobrazených kroků sestavit zapojení myší a zadat Python po úsecích. Po převodu na bloky odpovídají vývody, hodnoty, spoje a Python vzoru. Barva vodičů a prázdné řádky se neporovnávají. [Kontrola palety](src/lessonPalette.test.ts) ověřuje dostupnost bloků, jmen a importů v pořadí sestavování v Blockly bez myši. Zkontrolováno vykreslení 150 ukázek wiki a přidání i odebrání položky n-tice. Vite upozorňuje na velikost balíčku. Fyzické Pico, Chromebook a srozumitelnost ve třídě čekají na praktické vyzkoušení. Příště nechat začátečníky sestavit např. Jingle Bells bez pomoci učitele.

## Výuka a projektová wiki • nasazeno a ověřeno 20. 12. 2026

Všech 33 vzorů má Výuku, celkem 132 kroků s Blockly a Pythonem a 332 kroků osazení a propojení. Diagram vychází z původního programu. Volitelný údaj lesson v .pipython odkazuje na index ukázky, proto při úpravách katalogu zachovej indexy. Nápověda obsahuje prohledávatelnou wiki. Viz [návod](README.md#výuka-a-projektová-wiki).

Na Windows s Node.js 24.14.0 prošlo 265 testů, build, smoke.mjs a journey.mjs. Chrome přes Playwright ověřil všechny čtyři varianty restartu, wiki, diagramy a vykreslení všech úseků, včetně kontrol při 1024 × 720, Vedle sebe, terminálu, skrytého panelu a simulovaného touchpadu. Ověřeno i umístění LED D9–D11 podle vzoru tranzistoru. Po nezávislé kontrole doplněny rozdíly mezi modelem a reálnými moduly a ochrana restartu při přenosu. Fyzické Pico, ChromeOS a macOS zůstávají neověřené. [Běh pro 2eab1b2](https://github.com/etCharion/PiPython/actions/runs/50679711626) úspěšně publikoval Výuku společně s úpravami ukázek, P2.1 a filtrem. Na [veřejném webu](https://etcharion.github.io/PiPython/) prošly smoke.mjs i journey.mjs včetně offline simulace, všech variant restartu, diagramu a wiki. Další krok je vyzkoušet sestavení se začátečníky a učitelem.

## Ukázkové projekty • nasazeno s Výukou

Převod rozlišuje čtení uvnitř výpisu a zápis na výstup. Joystick samostatně změří obě osy a přečte tlačítko. Theremin, počasí, barometr, Wi-Fi a LCD používají mezivýsledky. Jingle Bells skládá seznam po dvojicích. Paleta podporuje n-tici jako hodnotu, přidání do seznamu a názvy z wifi_config. Jednoduchá větev Jinak je součástí podmínky a čidla na pojmenované sběrnici používají dostupný blok I²C.

[Kontrola ukázek](src/audit.test.ts) prochází celou knihovnu. Hlídá dostupnost bloků se zapnutým filtrem, názvy, běžné vstupy a výstupy, literály v políčkách, shodu Pythonu a obnovu projektu. Windows, Node.js 24 a Google Chrome. Prošlo 230 testů, sestavení, smoke.mjs i journey.mjs. Všech 33 ukázek otevřeno při 1024 × 720. Delší seznamy GPIO mohou vyžadovat posun nebo zvětšení editoru. Srozumitelnost ve třídě zůstává součástí odloženého P1. Součást společného vydání s Výukou.

## P2.1 a výchozí filtr • nasazeno s Výukou

[Převod](src/reconcile.ts) upraví kopii uloženého grafu a ověří úplnou shodu vygenerovaného programu s editorem. Při neshodě zůstane text i původní graf v projektu včetně možnosti vrátit úpravy. Rozsáhlé změny struktury vyžadují potvrzení nového rozložení. Automatické skrytí nedostupných bloků se zapne při každém otevření nebo vytvoření projektu.

Na Windows s Node.js 24.14.0 prošlo 188 testů, sestavení, smoke.mjs a journey.mjs v Google Chrome včetně rozlišení 1024 × 720, režimu Vedle sebe, skrytého zapojení, terminálu a simulovaného touchpadu. Ověřena shoda pozic, ID a odkazů po úpravě prodlevy a exportu, syntaktická chyba, návrat, zrušení převodu i oba stavy filtru. Testy pokrývají také odloženou skupinu a větve Ano a Ne. P2.1 a filtr jsou součástí společného vydání s Výukou. Příště rozšířit převod o složitější změny struktury bez přestavby grafu.

## Rozšíření výuky • nasazeno a ověřeno 20. 12. 2026

Knihovna má 33 ukázek. Devět nových dílů najdeš v [přehledu](src/extensions.ts). [Registr](src/registry.ts) sjednocuje katalog a návody. Návod obsahuje výběr ze 40 fyzických vývodů a přepočet rezistoru pro LED. [Příručka](README.md) popisuje ovládání, modely a omezení.

Převod zachová oddělovače v kolekcích a umí rozložit n-tice, pojmenované argumenty a vybraná víceřádková přiřazení. Nabídka jmen rozlišuje parametry a lokální názvy přímo v tělech funkcí včetně global. Pro neznámou syntaxi zůstává textová záloha.

Na Windows s Node.js 24.14.0 prošly npm ci, 182 testů, produkční sestavení, smoke.mjs a journey.mjs v Google Chrome včetně rozlišení 1024 × 720, režimu Vedle sebe, skrytého zapojení, terminálu a simulovaného gesta touchpadu. Ověřeno otevření všech 33 ukázek, změna otáček a směru motoru, pohyb serva i krokového motoru, mapa pinů, výpočet rezistoru, offline provoz a obnova bloků. Vite upozorňuje na velikost balíčku. Nové periferie byly ověřeny v simulaci, fyzické zkoušky P1 jsou odložené. [Běh pro 6a95d62](https://github.com/etCharion/PiPython/actions/runs/50673592682) úspěšně publikoval GitHub Pages. Na [veřejném webu](https://etcharion.github.io/PiPython/) prošly smoke.mjs i journey.mjs. Následuje P2.1.

## Aktuální plán po kontrole historie 20. 12. 2026

P1 je na přání uživatele odložena. Základní funkčnost fyzického Pica uživatel ověřil. Starší poznámky o dalších zkouškách zůstávají záznamem stavu při vydání.

V plánu z [f78e89d](https://github.com/etCharion/PiPython/commit/f78e89d) byly po RGB LED uvedeny LED sloupec, 74HC595, sedmisegment, servo a řízení motoru. První tři mají v katalogu vlastní díl a ukázky Hladina, Binární čítač a Odpočet. Po čerpadle přibyly samostatný motor a servo v P3.4 a P3.5. Další základní součástky původní zápis nejmenoval.

## Lišta zapojení • nasazeno a ověřeno

Ovladače jsou v jedné řadě v pořadí Součástka, Vodič, barvy, mazání a měřítko. V úzkém panelu se paleta otevře z tlačítka s aktuální barvou. Vodič má stejný vzhled jako Součástka a v aktivním režimu jemný krémový podtón. Schéma je vpravo v řádku s nadpisem Součástky.

Na Windows s Node.js 24 prošlo npm ci, 163 testů, sestavení a oba průchody v Chromu. Při 1024 × 720 bylo ověřeno pořadí a zarovnání ovladačů, otevření schématu, změna barvy vodiče, režim Vedle sebe, skryté zapojení, otevřený terminál a simulované gesto touchpadu. [Běh pro 2f15184](https://github.com/etCharion/PiPython/actions/runs/50416806814) úspěšně publikoval GitHub Pages. Na [veřejném webu](https://etcharion.github.io/PiPython/) prošly smoke.mjs i journey.mjs. Další krok je ověřit ovládání fyzickým touchpadem na školním Chromebooku.

## Rychlost otáčení v simulaci • nasazeno a ověřeno

Rotor čerpadla mění tempo podle střídy PWM se zachováním úhlu a při nule stojí. Digitální výstup zachovává zapnutí a vypnutí. Animace zobrazuje relativní řízení, skutečné otáčky závisejí na motoru a zatížení.

Na Windows s Node.js 24 prošlo npm ci, 163 testů, sestavení, smoke.mjs včetně změn otáčení a journey.mjs v Chromu. [Běh pro 5cc557d](https://github.com/etCharion/PiPython/actions/runs/50414129446) úspěšně publikoval GitHub Pages. Na [veřejném webu](https://etcharion.github.io/PiPython/) prošly smoke.mjs i journey.mjs. Test čerpadla ověřil zapnutí digitálním výstupem, přechody mezi 25 %, 100 %, 50 % a 0 % PWM i opětovný rozběh. Ověření proběhlo v simulátoru v Chromu na Windows. Další krok je školní zkouška s fyzickým Pico W / WH.

## Technické schéma • nasazeno a ověřeno

V zapojení otevři Schéma. Zobrazí se elektrické uzly, skutečné piny Pica, vývody součástek, volné vývody a informace o propojení otvorů. V seznamu vybraného uzlu lze přejít na konkrétní vodič na poli. Schéma používá stejný model jako simulace, nerozhoduje o elektrické bezpečnosti. Při přidání součástky ověř zobrazení všech vývodů a popisků.

Na Windows s Node.js 24 a Google Chrome prošlo 163 testů, sestavení, smoke.mjs i journey.mjs. Ověřeno na šířce 1024 px včetně přechodu z uzlu na fyzický vodič v nákresu a zobrazení během simulace. [Běh pro 587f018](https://github.com/etCharion/PiPython/actions/runs/50411953149) úspěšně sestavil web, ověřil pravidla Firestore a publikoval GitHub Pages. Na [veřejném webu](https://etcharion.github.io/PiPython/) prošly smoke.mjs i journey.mjs. Zbývá zkouška ve třídě s fyzickým Pico W / WH a školním účtem.

## Zapojení, projekty a bloky • [první vydání](https://github.com/etCharion/PiPython/actions/runs/50411112480)

- Pole seskupují osazené díly. Del maže výběr, Ctrl+Z vrací společnou historii zapojení, bloků a Pythonu. Katalog a nabídka součástek používají stejná schémata vývodů. Při rozšíření doplň [návod](src/WiringGuide.tsx) a u mechanických dílů pohyb při simulaci.
- Knihovna zobrazuje název otevřeného projektu. Barvu a název měň při úpravě projektu. Firestore při uložení indexuje použité součástky odděleně od ručních štítků. U starších projektů se seznam získá z obsahu do prvního nového uložení.
- Importy jedné knihovny jsou v řadě. Na pole názvu lze přetáhnout existující proměnnou. Při kreslení spojů se zohledňují překážky včetně dlouhých komentářů a oddělené vstupy a výstupy větví.
- Windows, Node.js 24.14.0, Google Chrome. Prošly npm ci, 160 testů, produkční sestavení, smoke.mjs včetně zvukového signálu a offline provozu, journey.mjs při 1024 × 720 včetně režimu Vedle sebe, skrytého zapojení, otevřeného terminálu a tras kolem překážek i cloud.mjs s emulátory Authentication a Firestore. Vite upozorňuje na velikost balíčku. Sériový port a gesto touchpadu jsou simulované. Další krok je ověřit školní účet, fyzické Pico W / WH, bzučák a touchpad Chromebooku.

## Automatické nasazení Firestore • nasazeno a ověřeno

[Běh pro 34d5cdf](https://github.com/etCharion/PiPython/actions/runs/50390315637) úspěšně sestavil aplikaci, nasadil a ověřil pravidla výchozí databáze bmackethepie a vydal web. Přístup z main používá krátkodobý token a vlastní roli pro čtyři operace s pravidly. Postup a omezení popisuje [FIREBASE.md](FIREBASE.md).

## b(M)acke the Pi • vydáno na GitHub Pages

- Importy vznikají jako bloky a zůstávají po odebrání příkazu. ADC a PWM doplní Pin. Čtení ADC při zapnutém oku vyžaduje aktivní pojmenovaný vstup. Ruční Python může používat celé moduly.
- Katalog s 30 ilustracemi, filtrem podle importů, samostatnými poli, otočením před vložením a úpravami barev vodičů. Simulace podporuje ovládání na obrázku, stálé, postupné a náhodné hodnoty i společnou pauzu. Projekt uchovává režimy a ruční nastavení.
- Oba panely mají vlastní přepínací ikonu. Ukázky používají okrové pozadí a čtyři stupně obtížnosti. Vlastní projekty nabízejí sedm barev.
- Windows, Node.js 24.14.0 a Chrome. Prošly npm ci, 155 testů, produkční sestavení, smoke.mjs a journey.mjs včetně 1024 × 720, režimu Vedle sebe, skrytého zapojení, terminálu a simulovaného gesta touchpadu. cloud.mjs ověřil barvu, obnovení režimu a výchozí hodnoty s místními emulátory Firebase. Sériový port byl náhradní. Fyzické Pico W / WH, Chromebook a skutečný účet nebyly ověřeny.
- Na [veřejném webu](https://etcharion.github.io/PiPython/) prošly smoke.mjs i journey.mjs v Chromu na Windows. Dalším krokem je vyzkoušet ukládání barvy se školním účtem, fyzické Pico a touchpad Chromebooku. Vite upozorňuje na velikost hlavního balíčku.

## Přihlášení a společná knihovna • vydáno na GitHub Pages

Přímé přihlášení Google nabízí ponechání práce, nový projekt a poslední otevřený vlastní projekt. Disketa po přihlášení ukládá online. V nabídce projektu jsou vlastní projekty, ukázky se štítky a přijaté odkazy. Odebrání odkazu se týká jen příjemce.

Na Windows s Node 24 prošly npm ci, 148 testů, sestavení, smoke.mjs a journey.mjs v Chromu včetně simulovaného gesta touchpadu. Test cloud.mjs při 1024 × 720 s emulátory Firebase ověřil dva účty, název při spuštění, založení projektu, rychlé uložení, správu dlaždic, soukromí, sdílení, návrat k poslednímu projektu a odhlášení. Pico zastoupil náhradní sériový port.

[Nasazení 874a1e7](https://github.com/etCharion/PiPython/actions/runs/50340991830) uspělo. Na [veřejném webu](https://etcharion.github.io/PiPython/) prošly smoke.mjs i journey.mjs a Chrome otevřel přímo přihlášení Googlu. V projektu bmackethepie byla nasazena [pravidla Firestore](firestore.rules) pro poslední projekt a soukromé odkazy. Zbývá ověřit školní účet, fyzické Pico W / WH a touchpad Chromebooku.

## Firebase • Codex, vydáno na GitHub Pages

Sestavení s testovací konfigurací z VITE_FIREBASE_CONFIG prošlo. Ověřeno vložení hodnoty do balíčku a relativní cesty pro /PiPython/.

[Moje projekty](src/CloudPanel.tsx) a [Firebase](src/cloud.ts) přidávají dobrovolné přihlášení Google, soukromé štítky a popis, řazení, vyhledávání, automatické uložení a odvolatelné sdílení kopie. Titulek, hlavička a manifest používají b(m)acke the Pi. GitHub Pages načítá konfiguraci při sestavení z proměnné GitHub Actions.

Windows, Node 24, npm ci, 146 testů, sestavení, [smoke](smoke.mjs) i [journey](journey.mjs) v Chromu prošly včetně offline režimu a simulovaného gesta touchpadu. [Test Firebase](cloud.mjs) prošel v Chromu při 1024 × 720 s emulátory Authentication a Firestore, dvěma účty a náhradním sériovým portem. Ověřil uložení při simulaci i spuštění na Pico, soukromí popisu, kopii, odvolání odkazu, zákaz jeho opětovného obsazení, smazání, odhlášení a [pravidla](firestore.rules).

[Vydání fc79c40](https://github.com/etCharion/PiPython/actions/runs/50299163291) po opravě načítání konfigurace bez vnějších závorek uspělo. Prošlo 148 testů včetně [konfigurace](src/cloud.test.ts). Na [veřejném webu](https://etcharion.github.io/PiPython/) prošly smoke.mjs i journey.mjs a Chrome otevřel přihlašovací stránku Googlu. Další krok je dokončit přihlášení školním účtem, ověřit obnovení projektu a sdílení s druhým účtem v produkci. Fyzické Pico W / WH a touchpad Chromebooku zůstávají k ověření.

## Displeje a školní moduly • lokálně ověřeno

- Osm nových ukázek pokrývá LED sloupec, 74HC595, sedmisegment, světlo a zvuk, PIR s relé, ultrazvuk, DHT s LCD V4 a čerpadlo s LR7843. Podrobnosti zapojení a náměty pro výuku jsou v README. Kamera CSI se přímo připojit nedá.
- Windows, Node.js 24, npm ci, 146 testů, sestavení, smoke.mjs a journey.mjs v Chromu prošly. Gesta touchpadu byla simulovaná. Fyzickou desku ani moduly jsem netestoval.
- Další krok je určit osazený typ DHT a ověřit na Pico W / WH napětí PIR, ochrany, chování LCD přes převodník a časování ultrazvuku. U registru jsou výstupy sondy. Pasivní prvky mají kontrolu zapojení bez elektrického výpočtu. Před spuštěním motoru ověřit proud při rozběhu a dimenzování diody.

## I²C, rozmístění bloků a RGB LED • lokálně ověřeno

- BH1750, SHT31, BME280, LIS3DH a VL53L0X mají přímé připojení přes výběr SDA a SCL. Čidla sdílejí řadič na stejných pinech. Pro jinou adresu vytvoř nejprve pojmenovanou sběrnici a vyber model v bloku s adresou. Vlastní neznámé ovladače blok nepodporuje. Při načtení samotného Pythonu se zobrazí explicitní sběrnice.
- Při kolizi skupin v téže sekci se nabídne místo vpravo nebo dole. Kontrola pracuje s obdélníkem celé skupiny a rezervou pro šipky. Neřeší všechna křížení šipek ani bloky odložené mimo sekce.
- RGB LED se společnou katodou má kontrolu tří rezistorů, simulaci Pin a PWM a ukázku Míchání barev. Model nezohledňuje fyzikální charakteristiky diody.
- Windows, Node 24 a Google Chrome přes Playwright. Prošlo 133 testů, produkční sestavení, smoke.mjs a journey.mjs včetně 1024 × 720, skrytého zapojení, režimu Vedle sebe, terminálu a simulovaného gesta touchpadu. Samostatně vyzkoušeno myší přepnutí SDA na GP2, doplnění GP3 a změna modelu na SHT31 s adresou 0x44. Fyzické Pico ani skutečný touchpad nebyly testovány.
- Další krok je LED sloupec, posuvný registr 74HC595 a sedmisegmentový displej. Poté servo, řízení motoru a další základní součástky. Pro každou připravit zapojení, bloky, diagnostiku, simulaci a ověřenou ukázku.

## Zkouška editoru očima začátečníka • lokálně ověřeno

Při skládání myší z prázdné plochy prošly tři úrovně bodovacího programu. Dva spojené výpisy ukázaly Body a 7. Přepojení výpisu zevnitř cyklu až za něj změnilo 2, 4, 6 na jedinou 6. Pro seznam [2, 4, 3] podmínka se součtem alespoň 8 vypsala maximum 4, při hranici 10 se výpis přeskočil. Po exportu a otevření se všechny tři projekty chovaly stejně. U Blikající LED byla ověřena změna prodlev na 100 a 900 ms a opakovaný přechod zapnuto, vypnuto, zapnuto.

Agent bez návodu i samostatný průchod našly „vypiš“ pod čidly. Hledání teď upřednostňuje názvy. Chyba neznámého jména v jednoduchém výpisu vysvětluje uvozovky. Doplněné jednoparametrové bloky sum, len, abs, round, min, max prošly převodem i simulací. Při změně rozměrů editoru v režimu sledování zůstává zastavený příkaz v záběru.

Node.js 24 na Windows, 128 testů, produkční sestavení a obě sady v místním Google Chromu prošly. Další krok je zkouška s žáky a fyzickým touchpadem. Zjistit, zda rozeznají vývod smyčky od vývodu uvnitř, význam různých + a rozdíl mezi Krok a Pokračovat. Návrhy na vzhled zatím nejsou implementované. Fyzickou desku jsem netestoval.

## Vzhled součástek • Codex, lokálně ověřeno

[Nákres zapojení](src/Board.tsx) odlišuje všech 12 typů ve stejném plochém stylu. Ovladač potenciometru se otáčí s posuvníkem v rozsahu 270° a tlačítko mění vzhled při stisku. Moduly I²C mají vlastní obrysy a čitelné označení. Vývody vycházejí z původních pozic v uloženém projektu.

Na Node.js 24 prošlo 119 testů, produkční sestavení, [smoke](smoke.mjs) i [journey](journey.mjs). Chrome na Windows ověřil všech 12 typů, pět obrysů I²C, otáčení potenciometru i jas LED při změně hodnoty, stisk v Hrací kostce a přesun až do exportu. Kontrola při 1024 × 720 zahrnula režim Vedle sebe, terminál a skryté zapojení. Gesto touchpadu bylo simulované. Další krok je školní ověření s fyzickým touchpadem.

## Výběr projektů • Codex, lokálně ověřeno

[Nabídka](src/ProjectChoices.tsx) začíná malinově zvýrazněným Prázdným projektem. Ukázky lze filtrovat podle zapojené součástky a řadit abecedně nebo od nejjednodušších. Každá ukázka má úroveň a výukový cíl.

Na Node.js 24 prošlo 119 jednotkových testů, produkční sestavení, [smoke](smoke.mjs) i [journey](journey.mjs). Chrome na Windows ověřil při 1024 × 720 otevření všech projektů, obě řazení, filtr součástek i stabilní polohu tlačítka při načtení fotky. Nabídka prošla kontrolou také při 1440 × 900 a 390 × 844. Gesto touchpadu bylo simulované. Další krok je ověřit výukové pořadí při práci žáků na Chromebooku.

Pořadí vychází z toho, které dovednosti ukázka předpokládá. Počet neprázdných řádků včetně importů a hlaviček slouží jako měřítko rozsahu. Počet součástek zahrnuje i rezistory a vynechává Pico a vodiče.

| Úroveň | Ukázka | Řádky | Součástky | Co přidává |
| --- | --- | ---: | ---: | --- |
| Základy | Blikající LED | 8 | 2 | Digitální výstup a opakování s čekáním |
| Základy | Displej TM1637 | 9 | 1 | Konečný cyklus a knihovna displeje |
| Základy | Stmívač | 9 | 3 | Analogový vstup a výstup PWM se stejným rozsahem hodnot |
| Mírně pokročilé | Čas bez čekání | 9 | 2 | Podmínka nad rozdílem časových značek |
| Mírně pokročilé | Maják SOS | 18 | 3 | Vstup s pull-up, funkce s parametrem a opakování sekvence |
| Mírně pokročilé | Jingle Bells | 16 | 1 | Funkce se dvěma parametry a průchod seznamem dvojic |
| Pokročilé | Světelný theremin | 13 | 5 | Dva odporové děliče a přepočet vstupů funkcí |
| Pokročilé | Hrací kostka | 24 | 13 | Šest výstupů, náhoda a vnořené čekání na uvolnění tlačítka |
| Pokročilé | I²C · Automatická lampička | 11 | 3 | První sběrnice a použití měření v porovnání |
| Pokročilé | I²C · Počasí ve třídě | 13 | 2 | Vyhledání dvou adres a měření ze dvou čidel |
| Pokročilé | Barometr | 11 | 3 | Více veličin z jednoho čidla a signalizace mezní hodnoty |
| Pokročilé | Parkovací asistent | 15 | 3 | Větev pro neplatné měření a samostatná kontrola meze |
| Pokročilé | Vodováha | 17 | 3 | Absolutní hodnota a spojení podmínek nad třemi osami |
| Nejnáročnější | Wi-Fi s limitem | 16 | 0 | Stav sítě, časový limit, `break` a samostatná konfigurace |
| Nejnáročnější | Události · Měření a tlačítko | 25 | 4 | `async`/`await`, předání funkcí a souběh úloh |

## Sjednocení ikon • Codex, vydáno

[Ikony lišt](src/ToolbarIcon.tsx) mají rozměr 14 × 14 px a tenčí obrys. Trychtýř otevírá výběr viditelných komponent, oko přepíná automatické skrytí nedostupných bloků.

Prošlo 119 testů, produkční sestavení a oba průchody v Chromu na Windows. Ověřeno i při 1024 × 720 v režimu Vedle sebe s otevřeným terminálem a skrytým zapojením. Gesto bylo simulované. Další krok je praktické ověření touchpadem na Chromebooku.

Commit [8bcbb30](https://github.com/etCharion/PiPython/commit/8bcbb303f44905333ecfeb2947332d4bc94a5034) prošel [nasazením na GitHub Pages](https://github.com/etCharion/PiPython/actions/runs/50126295448). Smoke i journey prošly proti [veřejnému webu](https://etcharion.github.io/PiPython/).

## Výjimky a nabídka bloků • Codex, vydáno

Commit [777f3ee](https://github.com/etCharion/PiPython/commit/777f3eef1d488ecad6a63952d7037f104d11eaf2) prošel [nasazením na Pages](https://github.com/etCharion/PiPython/actions/runs/50095188262). Obě kontroly smoke a journey prošly i na [veřejném webu](https://etcharion.github.io/PiPython/).

[Blok try](src/shapes.ts) nabízí except a finally. [Nabídka](src/Blocks.tsx) filtruje ručně podle komponent a automaticky podle importů a názvů v aktivním programu. [Podkategorie](src/values.ts) zachovávají původní příkazy. [Pico](src/Board.tsx) má osm hranatých kontaktů včetně AGND.

Na Windows prošlo 119 testů včetně [převodu a obnovy výjimek](src/flow.test.ts) a [filtrů](src/palette.test.ts), produkční sestavení a obě sady v místním Google Chromu. [Smoke](smoke.mjs) ověřuje zachycení dělení nulou a pokračování po finally. [Journey](journey.mjs) kontroluje tvary pinů, výběr BME280, automatický filtr, přidání i odebrání except a úzké okno s terminálem. Složitější except s typem výjimky zůstává textem. Dalším krokem je vyzkoušet posouvání delší nabídky na Chromebooku s fyzickým touchpadem. Pico ani touchpad nebyly fyzicky testovány.

## Výpis, převody a Moje názvy • Codex, lokálně ověřeno

[Výpis](src/shapes.ts) nabízí oddělovač od dvou hodnot. [Paleta](src/values.ts) spojuje názvy a funkce, doplňuje text v uvozovkách a převody int, float a str. Prošlo 114 testů, sestavení, [smoke](smoke.mjs) a [journey](journey.mjs) v Chromu na Windows včetně 1024 × 720, odebrání položky, Zpět, přetažení funkce a výstupu 42-2.5-x7. Výběr uvozovek byl simulovaný událostí vstupu. Ve třídě ověřit nativní nabídku na Chromebooku.

## Zvětšení editoru, ikony, touchpad a vodiče • Codex, vydáno

[Editor](src/main.tsx) obnoví panely po zvětšení. Ikony spuštění se mění na Stop. [Plocha](src/Blocks.tsx) skrývá nevyužitý řádek a rozlišuje posun ve dvou osách od přiblížení. [Šipky](src/flow.ts) u smyčky mají oddělené hroty. [Vodiče](src/Board.tsx) překrývají mezilehlé otvory, které lze dále vybrat.

Prošlo 103 testů, sestavení, [smoke](smoke.mjs) a [journey](journey.mjs) v Chromu na Windows včetně 1024 × 720, režimu Vedle sebe, skrytého zapojení, obnovy výšky terminálu, polohy Stop a vedení B11–D11 pod spojem B8–B14. Gesta a sériový vstup byly simulované. Další krok je ověřit fyzický touchpad na Chromebooku a běh na Pico W / WH. Commit [3dc3460](https://github.com/etCharion/PiPython/commit/3dc3460479afda302defa3f9fc3578fa8d8e6700) prošel [nasazením na Pages](https://github.com/etCharion/PiPython/actions/runs/50050641757). Obě kontroly prošly také proti [veřejné aplikaci](https://etcharion.github.io/PiPython/).

## Výška terminálu a přibližování bloků • Codex, lokálně ověřeno

Horní hranou terminálu lze měnit výšku tažením nebo klávesami se šipkami. Výška zůstává po skrytí a zobrazení. Bloky se přibližují kolečkem nebo roztažením a stažením prstů. Shift s kolečkem posouvá plochu. Prošlo 102 jednotkových testů, sestavení, smoke a journey. Journey při 1024 × 720 v Chromu na Windows ověřuje tažení, šipky, skrytí, návrat, kolečko a simulovaný vstup pro gesto. Fyzický touchpad zbývá ověřit ve škole.

**Vydání.** Commit `692dae9` na `main` prošel [nasazením na GitHub Pages](https://github.com/etCharion/PiPython/actions/runs/50046958309). Smoke i journey prošly proti veřejné adrese. Vydání zahrnuje také úpravy textových polí, importů a toku mezi částmi.

## Šířka textových polí v blocích • Codex, lokálně ověřeno

Při psaní se bílé pole zvětšuje spolu s blokem a zachovává volné místo na obou koncích textu. Journey ověřuje krátký i dlouhý název při 1024 × 720 v Chromu na Windows. Prošlo 102 jednotkových testů, sestavení a oba průchody v Chromu.

## Více položek v importu • Codex, lokálně ověřeno

Každá položka importu má vlastní řádek a nabídku. Tlačítko + přidá další položku a kontextová nabídka umožní vybranou položku odebrat. Starší kombinace se rozdělí při otevření projektu. Jednotkové testy ověřují alias a obnovu uloženého bloku. Journey v Chromu na Windows ověřuje přidání, výběr, odebrání, změnu knihovny a Zpět.

## Odstup bloků a tok mezi částmi • Codex, lokálně ověřeno

Bloky mají větší odstup od spodní hrany. Šipky vedou od nadpisu k prvnímu bloku a mezi použitými částmi. Journey v Chromu na Windows ověřuje pořadí šipek, sbalení i odstup v okně 1024 × 720 s terminálem a režimem Vedle sebe. Posun byl simulovaný kolečkem.

## Výběr ukázek a zakončení vodičů • Codex, vydáno

V nabídce projektu je prostor pro fotku vyhrazený už před jejím načtením. Ukázky mají pevné sloupce a posuvník má vyhrazené místo. Test při 1024 × 720 pozdrží načtení fotky až do stisku a kontroluje polohu tlačítek a otevření všech položek za Prázdným projektem včetně Stmívače. Křivka vodiče končí ve vybraných otvorech. Journey kontroluje krátký vodič k záporné liště i oddělení obou lišt.

## Zapojení, bloky a výukové ladění • Codex, implementováno

[Stmívač](README.md#stmívač-a-zapojení) ukazuje analogové měření i výstup PWM. Nákres odlišuje výběr vodiče od smazání, popisuje všech 40 vývodů a při najetí na součástku označí její kontakty. [Programové části](src/regions.ts) kontrolují vkládání deklarací. Funkce mohou ležet vedle sebe. Odložené skupiny se zapojují šipkou. Paleta filtruje kompatibilní názvy, hledá podle použití a sjednocuje varianty smyček i výpisu. Kontextová nápověda obsahuje ukázky Pythonu.

[Ladění](src/debugView.ts) přidává poslední výsledky podmínek, hodnoty u bloků, rozbalení položek v panelu Proměnné a body zastavení v blocích i Pythonu. Při ruční změně zdroje se body smažou. Výsledek se zobrazuje pro jednoduché jednořádkové hlavičky if, elif a while bez komentáře. Stejnojmenné místní proměnné v různých funkcích zatím nejsou vizuálně oddělené.

Na Windows prošlo 100 jednotkových testů, produkční sestavení a obě sady v místním Google Chromu. [Smoke](smoke.mjs) ověřuje i zadání bez čekání, jas 0 → 25 → 50 → 100 → 65 → 0 %, výběr vodiče v obou směrech a obnovu bodu zastavení. [Journey](journey.mjs) ověřuje 1024 × 720, otevřený terminál, režim Vedle sebe, skryté zapojení, kolečko, přetažení, nápovědu a dvě funkce spojené šipkou. Další krok je zkouška ve třídě na Chromebooku s fyzickým touchpadem a porovnání stmívače s reálným Pico W nebo WH. Tento běh ověřuje simulaci, fyzickou desku jsem netestoval.

## První program a sledování běhu • Codex, implementováno

Podněty z pohledu začátečníka byly nejasný první krok, odložený kód bez navigace, záměna vybraného a prováděného příkazu a málo místa na malém displeji. [První program](README.md#první-program-krok-za-krokem) vede od vložení ukázky po graf. [Sledování](src/trace.ts) používá pro bloky i Python původní čísla řádků. [Proměnné a graf](src/Monitor.tsx) běží lokálně v paměti. Při tažení se odkládá změna náhledu a prázdný vstup přijme kompatibilní výraz i podle polohy kurzoru.

Prošlo 86 testů včetně [testů sledování](src/trace.test.ts) a produkční sestavení. [Smoke](smoke.mjs) kontroluje první příkazy, krok přes čekání, návrat na podmínku, sledování Pythonu, graf barometru a dělení nulou. [Journey](journey.mjs) ověřuje odložený i neúplný blok a drobná políčka při 1024 × 720 s terminálem a režimem Vedle sebe. Ověřeno v Chromu na Windows.

[První vydání b77e5ab](https://github.com/etCharion/PiPython/actions/runs/49943658613) prošlo i na GitHubu testy, sestavením a nahráním balíčku. Pages ho při následném nasazení nenašly. Opakované vydání má stejné zdroje a testy.

Další krok je vyzkoušet úlohu bez instrukcí se žáky na Chromebooku s touchpadem. Zjistit, zda odliší příkaz na řadě od již vykonaného a chápou vzorkování grafu. Další možné rozšíření je přesnější sledování uvnitř funkcí a rozlišení souběžných úloh. Krokování mění časování, při běžné rychlosti nelze z grafu vyčíst každou změnu.

## Čidla a pracovní plocha • Codex, [vydáno](https://github.com/etCharion/PiPython/actions/runs/49939431216)

[Tři pokusy](README.md#tři-pokusy-se-senzory) využívají BME280, LIS3DH a VL53L0X. Sběrnice a čidla jsou v Připojení komponent, hodnoty a scan ve Čtení komponent. [Oblasti](src/regions.ts) sdílejí pořadí s převodem z Pythonu. [Přichycení](src/placement.ts) kontroluje rozteče, vodivé řady a kolize. Kostka ovládá šest pojmenovaných LED, po hodu čeká na uvolnění. Krátké kliknutí v simulaci trvá nejméně 100 ms.

Prošlo 81 testů včetně [roztečí](src/placement.test.ts) a [čidel](src/sensors.test.ts), sestavení a oba průchody v Chromu na Windows. [Smoke](smoke.mjs) kontroluje všechny ukázky, krátký i dlouhý stisk kostky, měření za běhu a převod zkušebních registrů. [Journey](journey.mjs) ověřuje umístění a přesun až do exportu, odmítnutí napájecí lišty a obsazeného otvoru, zvětšení oblasti programu, šipky a úzké okno.

Zbývá ověřit fyzické moduly na Pico W a WH a ovládání touchpadem na Chromebooku. Simulace nepředpovídá elektrické parametry, přesnost měření ani optické vlastnosti překážek. Nové ovladače měří synchronně. U dálkoměru je vedle pie_i2c.py verze 3 třeba [pie_vl53.py](public/pie_vl53.py).

Aktualizováno 17. 12. 2026. Úkoly zpracovávej shora dolů podle priority. Před začátkem označ položku jako rozpracovanou a přidej jméno pracovníka. Po dokončení připoj odkaz na změnu a konkrétní test. Postup ověření je v [AGENTS.md](AGENTS.md).

## I²C a senzory • Codex, implementace dokončena

[Registr](src/sensors.ts), [ovladač](public/pie_i2c.py) a [testy](src/sensors.test.ts) pokrývají první sadu. Lokálně prošlo 68 testů, sestavení, smoke a journey v Chrome na Windows. Ověřená změna hodnot za běhu, adresa mimo program, odpojené čidlo, kolize, lampička, offline načtení ovladače a přetažení měření. Před nasazením ve škole ověřit na Pico W a WH a fyzickém touchpadu. [Vydání I²C 56a3ad2](https://github.com/etCharion/PiPython/actions/runs/49858925798) a obě kontroly veřejné verze prošly.

**Cíl hodiny.** Student připojí dvě čidla na jednu sběrnici, najde jejich adresy, pojmenuje je a v podmínce otestuje, kdy rozsvítit LED. V simulaci změní prostředí a podle chyb odhalí špatné zapojení.

| Čidlo | Výukový přínos | Rozhodnutí |
| --- | --- | --- |
| SHT31 | Teplota a relativní vlhkost ve třídě, sledování změn a mezních hodnot | První sada. Dvě veličiny na jedné adrese. |
| BH1750 | Osvětlenost v luxech, srovnání s ADC a automatická lampička | První sada. Snadná změna vstupu zastíněním. |
| BME280 | Tlak vzduchu a počasí | Barometr, navíc teplota a vlhkost. Ověřit kalibraci na desce. |
| LIS3DH | Náklon, tři osy, průměrování | Vodováha se třemi osami v g. Ověřit orientaci fyzického modulu. |
| VL53L0X | Vzdálenost, překážky a graf závislosti | Parkovací asistent. Ověřit skutečný dosah a chování na různých površích. |

1. Přidat pojmenovaný I²C řadič, scan, definice čidel a měření jako vložitelné hodnoty i přiřazení. Společný registr určí vývody, adresy a jednotky.
2. Na poli ukázat VCC, GND, SDA a SCL. Kontrolovat správnou dvojici GPIO, napájení a kolize adres. Posuvníky mění prostředí při běhu.
3. Použít stejnou knihovnu pro Pico i simulátor. Simulovat komunikaci a chyby chybějícího modulu. Připravit instalaci po potvrzení a režim offline.
4. Ověřit ukázky, vadné zapojení, obnovu projektu, Chrome a po vydání GitHub Pages. Fyzickou desku ověřit zvlášť.

## Události a souběžné úlohy • Codex, implementace dokončena

Lokálně prošlo všech 75 testů, produkční sestavení i oba průchody v Chromu na Windows. [První vydání událostí](https://github.com/etCharion/PiPython/actions/runs/49860831657) prošlo testy i sestavením, ale Pages při nasazení nenašly nahraný balíček. [Opakované vydání](https://github.com/etCharion/PiPython/actions/runs/49861337670) i oba průchody na veřejné adrese uspěly.

[Knihovna událostí](public/pie_events.py) nabízí stisk, uvolnění, časovač, jednorázovou úlohu a společné spuštění. Obě čidla mají měření s await v [ovladači verze 2](public/pie_i2c.py). [Testy](src/events.test.ts) ověřují generování, importy, polaritu tlačítka a chyby ve skládání. Prostředí má 75 jednotkových testů. V Chrome na Windows jsou v [smoke](smoke.mjs) měření při držení tlačítka, pauza, pokračování, uložení a offline běh. [Journey](journey.mjs) mění PULL_UP na PULL_DOWN a kontroluje nabídku úloh i malé okno.

**Omezení a další krok.** Vstup se vzorkuje a po změně ověřuje s prodlevou, krátké impulzy nemusí být zachyceny. Ověřit skutečnou desku s asyncio, stisk proti GND i 3V3, současná měření a časování. Na Chromebooku vyzkoušet s žáky, zda rozeznají běžné čekání od čekání v úloze. Následně vybrat další čidlo podle vybavení školy.

## P0 • Intuitivní bloky (Codex, první etapa dokončena)

1. Rozdělit knihovnu podle postupu práce. U každého příkazu rozlišit příkaz a hodnotu, povinné vstupy, varianty, import a krátký příklad. Začít logikou 0/1, větvemi, spojkami, kolekcemi a náhodným výběrem.
2. Přidat sbalitelné části podle náčrtu, viditelné importy, koncové spojky s návraty a nápovědu. Zachovat pořadí podle main, odložené bloky i starší soubory.
3. Doplnit měřítko zapojení a Wi-Fi (stanice, připojení, stav, adresa, odpojení, simulace bez sítě). Ověřit generování, soubory a použití myší v Chrome.
4. Další MicroPython po školním ověření: nejprve ukázka neblokujícího časování se stávajícími ticks_ms a ticks_diff, rozsahy s krokem, iterace přes dvojice a bezpečné čtení slovníku. Pak I²C a senzory, nakonec události a asynchronní úlohy. Pro každou variantu ověřit typy, výchozí hodnoty, prázdné vstupy, knihovnu, simulaci a příklad na desce.

**Výsledek 16. 12. 2026.** [Tvary bloků](src/shapes.ts), [knihovna](src/values.ts), [tok programu](src/flow.ts) a [měřítko zapojení](src/Board.tsx) jsou připravené lokálně. Node 24, 42 testů a produkční sestavení prošly. [Smoke](smoke.mjs) ověřil sbalení, přiblížení, simulaci včetně Wi-Fi a offline režim. [Journey](journey.mjs) ověřil přetažení True, rozšíření větví, seznam a slovník, Zpět a Znovu, nápovědu a šipky. Chrome ve Windows včetně 1024 × 720 s terminálem a skrytým zapojením. Ověřená jsou simulovaná gesta kolečka, nikoli fyzický touchpad ani Pico. [Vydání první etapy](https://github.com/etCharion/PiPython/actions/runs/49854358360) pro 2d679e5 uspělo. Obě kontroly prošly i na GitHub Pages.

**Omezení a další krok.** Starší uložené plochy ponechávají původní rozložení. Převod Pythonu zatím může zobrazit samostatné elif a else. Ověřit s žáky čitelnost hustých návratových šipek a práci na Chromebooku, potom vyhodnotit ovládání jednotlivých položek a větví. Wi-Fi ověřit na skutečné desce mimo sdílený projekt.

### Druhá etapa (Codex, implementace a lokální ověření dokončeny)

[Úpravy tvarů](src/shapes.ts) podporují odebrání vybrané větve, podmínky, položky či dvojice a aktualizaci argumentů. [Knihovna](src/values.ts) obsahuje nové varianty z přehledu níže. Přibyly [ukázky](src/model.ts) časování a připojení s limitem. Node 24, 61 testů, sestavení, [smoke](smoke.mjs) a [journey](journey.mjs) prošly. V Chromu na Windows včetně 1024 × 720 ověřeno Zpět, Znovu a opětovné načtení odloženého výrazu.

**Vydání.** [Kontroly commitu 36dca26](https://github.com/etCharion/PiPython/actions/runs/49856324397) na GitHubu prošly až po nahrání balíčku. Při nasazení ho služba Pages nenašla, přestože jej API následně zobrazilo. Opakované vydání má stejné zdroje aplikace i testy.

Další krok po vydání je školní ověření P1. Spustit na Pico W a WH se samostatným wifi_config.py, vyzkoušet neúspěšné připojení, změřit PWM a ověřit displej. Chybí praktické ověření fyzickým touchpadem. I²C a senzory jsou popsány výše.

### Stav variant příkazů

| Skupina | Implementováno | Další ověření |
| --- | --- | --- |
| Knihovny a součástky | Přednostní nabídka potřebných importů, výběr stanice a kontrola pořadí Wi-Fi příkazů. | Změna názvu, chybějící definice, dva vstupy a jeden výstup. |
| Kontejnery a funkce | Odebrání libovolného prvku bez ztráty vložené hodnoty, výběr dle klíče, get s výchozí hodnotou, úprava počtu argumentů. | Prázdný seznam, duplicitní klíč, Zpět a obnova projektu. |
| Čtení a ovládání | Čtení jako výraz, přiřazení do proměnné, PWM v procentech i duty_u16, samostatné vstupy u metod displeje. | Shoda simulace a desky pro hraniční hodnoty. |
| Čas, smyčky a podmínky | Čekání v ms nebo s, rozsah se začátkem a krokem, iterace přes dvojice, negace a odebrání větve. | Nulový krok, vnořené větve a jejich návraty. |
| Matematika | Vedle výběru ze seznamu a možností také randint jako hodnota, desetinný rozsah a kontrola prázdného výběru. | Stejná dolní a horní mez, jednoprvkový seznam. |
| Další Python a Wi-Fi | Výpis s více vstupy a oddělovačem, příklad časového limitu, volitelné oddělení hesla do wifi_config.py. | Výpadek sítě, odpojení, export bez tajných údajů. |

## 1. Ověření ve škole • zbývající zkoušky odloženy

- [x] **Základní funkčnost fyzického Pica.** Potvrdil uživatel. Varianta desky, operační systém a rozsah zkoušky nebyly uvedeny.
- [ ] **Školní účty.** Ověřit přihlášení, obnovu projektu na jiném zařízení a sdílení s druhým účtem.

- [ ] **P1.1 • Skutečné Pico W a WH.** V desktopovém Chrome na školním Chromebooku ověř USB oprávnění, datový kabel a obsazený port. Na záložní desce projdi instalaci UF2, načtení verze, kompilaci a zastavení smyčky. Obnov soubor z Pico, porovnej ho s originálem, ověř nahrazení existujícího main.py a restart. Před přepisem zálohuj práci. Výchozí místa jsou src/device.ts a dialog Pico W v src/main.tsx.
- [ ] **P1.2 • Periferie.** Ověř v hodině tlačítko s PULL_UP, GP0–GP5 pro kostku, oba analogové vstupy thereminu a zvuk na GP15. Vyzkoušej instalaci TM1637 a opakovaný import po restartu. Porovnej hodnoty a časování s ukázkami v src/model.ts. Nespoléhej na simulaci jako kontrolu elektrické bezpečnosti.
- [ ] **P1.3 • Uživatelský test.** Dej studentovi bez předchozí instrukce za úkol vytvořit nový projekt, pojmenovat dvě součástky, vložit funkci do proměnné a obnovit práci na jiném zařízení. Zaznamenej místa, kde potřeboval pomoc. Bez osobních údajů. Ověř ChromeOS s touchpadem, Chrome na macOS a Edge na Windows.

## 2. Bloky a výukové prostředí

- [x] **P2.1 • Zachování prostorového uspořádání.** Místní úpravy a ochrana grafu při neúplném kódu jsou ověřené lokálně.
- [ ] **P2.2 • Další převody.** Ověřit složité víceřádkové výrazy s komentáři, místní názvy při propojení funkcí šipkami a změnu signatury s ruční volbou přiřazení argumentů.
- [ ] **P2.3 • Lepší navigace.** Ověř kreslení šipek u hustých programů, více větví nad sebou a přetahování na malém displeji. Přidej ovládání spojování klávesnicí. Další podněty ber z P1.3.
- [ ] **P2.4 • Elektronika.** Mapa a kalkulačka jsou hotové. Zbývá rozšířit vysvětlení diagnostiky a legendu povinného a volitelného zápisu ve všech příkladech.

## 3. Simulace a další hardware

- [ ] **P3.1 • Zapojení.** Přetažení po poli je hotové. Rozšiř model přímých spojů a jednoduchých děličů o složitější sítě a vložitelné Pico. Nepředstírej validaci neznámých obvodů. Viz src/model.ts a src/Board.tsx.
- [x] **P3.2 • Společný registr.** Katalog a návod sdílejí údaje o vývodech, importech, ovladači, zapojení a kategorii. Nové ovladače jsou v pie_kit.py. Při dalším rozšiřování lze doplnit verzování ovladačů. Vlastní moduly nesmějí samy spouštět cizí skripty při otevření projektu.
- [ ] **P3.3 • Kompatibilita.** Prozkoumej náhradní režim simulace bez JSPI. Udržuj možnost editace a exportu v Safari i bez Web Serial.
- [x] **P3.4 • Samostatný stejnosměrný motor.** LR7843 a PWM, změna směru přes DRV8833, zachování čerpadla.
- [x] **P3.5 • Polohové servo.** SG90 s blokem úhlu a simulací polohy ramene.

- [x] **P3.6 • Další díly.** H-můstek, 28BYJ-48 s ULN2003, NPN, joystick, WS2812B, klávesnice 4×4 a OLED SSD1306.

## 4. Až po stabilizaci školní verze

- [ ] **P4.1 • Třídy.** Na soukromé projekty ve Firebase navázat návrhem rolí učitele a studenta a správou dat tříd. Zachovat režim bez účtu.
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
| 1.4. Raspberry Pi, Theremin Challenge | Světelný theremin, přepočet rozsahu ve funkci, dva vstupy ADC |
| X. Raspberry Pi, Jingle bells Challenge, upraveno | Jingle Bells, seznam dvojic a parametry funkcí |

[MicroPython RP2](https://docs.micropython.org/en/latest/rp2/quickref.html) · [Firmware Pico W](https://micropython.org/download/RPI_PICO_W/) · [Raw REPL](https://docs.micropython.org/en/latest/reference/repl.html) · [Blockly](https://developers.google.com/blockly) · [Historie vydání](https://github.com/etCharion/PiPython/actions)
