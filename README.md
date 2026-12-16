# b(M)acke the Pie

České prostředí pro Raspberry Pi Pico W / WH. [Otevřít aplikaci](https://etcharion.github.io/PiPython/)

## Začínáme

1. Zvol **＋ Nový projekt** pro čistou plochu. Pod logem nebo názvem projektu najdeš ukázky a otevření souboru z PC.
2. Přetáhni příkaz do příslušné části. Program se vykonává shora dolů přes importy, připojení komponent, počáteční proměnné a definice funkcí až do **Program · main**. Znaménko u nadpisu část sbalí nebo rozbalí. Sbalení nemění běh programu. Kliknutí na blok ukáže jeho Python. Odpojené bloky zůstanou v projektu, ale nevykonají se.
3. Do bílého pole napiš hodnotu nebo přetáhni výraz. V **Moje názvy** jsou pojmenované objekty. Tlačítko je vstup, pro zjištění jeho stavu použij value(). Výstupní pin lze přepínat pomocí toggle().
4. V **Kontejnerech** vytvoř definici funkce, pojmenuj ji a přidej parametry oddělené čárkou. Do jejího těla přetáhni **vrať**. Ve **Vlastní** najdeš volání jako příkaz i jako hodnotu do jiného bloku. Zapoj definici do programu před použitím.
5. Pro pokračování šipkou klikni na malinové **+** u konce skupiny a vyber první příkaz volné skupiny. Přerušovaná šipka ukazuje návrat z těla smyčky nebo větve. U podmínky lze stejným způsobem zapojit **Ano** a **Ne**. Po větvi následuje společné pokračování. Pro opakování použij smyčku.
6. V zapojení vyber součástku a postupně její vývody v poli. Pravým tlačítkem na těle součástky otevřeš její nastavení. Tlačítko můžeš držet přímo v zapojení. Křížky skryjí panel zapojení nebo terminál, znovu je otevřeš nad editorem.

## Jak skládat bloky

- V **Podmínkách** najdeš `True`, `False` i porovnání. Vstup můžeš číst přímo z **Čtení komponent**. Nula v podmínce znamená nepravdu, jednička pravdu. U tlačítka s PULL_UP znamená stisk nulu.
- V bloku **pokud** přidá horní bílé **+** další podmínku. Ve výběru změň „a zároveň“ na „nebo“. Spodní **+ větev** nabízí „jinak pokud“ a „jinak“. Stejné horní **+** najdeš u „dokud platí“.
- **Kontejnery** obsahují proměnné, funkce, seznamy a slovníky. Vlož hodnoty do bílých políček, další položku nebo dvojici přidá **+**. V **Matematice** můžeš také náhodně vybrat položku z neprázdného seznamu nebo vlastních možností.
- Pravým tlačítkem na bloku zobrazíš krátkou radu. Šedá barva v nabídce upozorňuje na chybějící import. Po zapojení příkazu nebo definice součástky se potřebný import doplní v Pythonu. Samotný import ještě nevytvoří součástku.
- V zapojení mění **−** a **+** velikost celého nákresu. Kliknutí na procenta obnoví 100 %. Funguje i Ctrl s kolečkem.
- Ve **Wi-Fi** vytvoř stanici, zapni ji a připoj k síti. Před čtením adresy ověř `isconnected()`. Simulace používá virtuální stanici bez skutečné sítě. **Heslo zadané přímo do programu je čitelné i v exportu. Projekt s heslem nesdílej.**

### Úpravy a další ukázky

- Pravým tlačítkem na bloku vyber číslo položky, dvojice, přidané podmínky nebo větve, kterou chceš odebrat. Vnořené bloky se odloží vedle programu. Zpět vrátí i ručně napsané hodnoty.
- Změníš-li parametry funkce, klikni pravým tlačítkem na její volání a zvol **Aktualizovat parametry**. Shodné názvy mají přednost před pořadím. Doplň nová bílá políčka.
- **Kontejnery** nabízejí čtení slovníku s náhradní hodnotou pro chybějící klíč. V **Další Python** najdeš také výpis s tlačítkem + a vlastním oddělovačem. Textové hodnoty zadávej v uvozovkách.
- U čekání přepneš ms a s. Číslo v poli zůstává stejné. V ukázce **Čas bez čekání** bliká LED pomocí časových značek. Pro sestupnou řadu použij záporný krok. Konec rozsahu se nezapočítává.
- Ukázka **Wi-Fi s limitem** čeká na spojení nejvýš 10 sekund. V simulaci používá cvičnou síť. Na Pico vyžaduje samostatný soubor `wifi_config.py` s proměnnými `SSID` a `PASSWORD`. Tento soubor si připrav pouze na desce. IDE ho nepřenáší ani nepřidává do exportu. U vkládání vlastních bloků vyber ve Wi-Fi import obou názvů a připojení s těmito proměnnými.

## Soubory a provoz

Stáhni si před zavřením celý soubor `.pipython`. Obsahuje i zapojení. Soubor `.py` obsahuje samotný kód. Aplikace nemá účty ani serverové úložiště. Spouštěj jen důvěryhodné projekty. Simulátor běží ve webovém workeru s MicroPythonem a jeho JavaScriptovým rozhraním.

Použij aktuální desktopový Chrome nebo Edge s WebAssembly JSPI a Web Serial. Přístup k USB může omezit správce zařízení. Nabídka Připojit Pico obsahuje postup instalace firmwaru. Ověř skutečné zapojení před napájením. Simulace používá zjednodušený model pro podporované obvody, nepočítá proudy obecné sítě. Převod kódu rozpozná podporované příkazy po řádcích. Před složitější úpravou ulož originál.

## Vývoj

Node 24, `npm ci`, `npm run dev`. Testy spustí `npm test`, produkční sestavení `npm run build`. Po sestavení lze s nainstalovaným Chrome použít `node smoke.mjs` nebo předat URL nasazeného webu. GitHub Actions publikuje větev main na Pages.

Před změnami přečti [průvodce pro agenty](AGENTS.md) a [živý seznam úkolů](TODO.md). Interakce myší ověří `node journey.mjs`.

Katalog bloků je v src/python.ts, model obvodů a projekty v src/model.ts. Přidání nového hardwaru vyžaduje doplnění jeho vývodů, chování v simulátoru, generování kódu a případných knihoven. Budoucí sdílení a správa tříd nejsou součástí aktuální verze.

Použité knihovny zahrnují [Blockly](https://github.com/google/blockly), [CodeMirror](https://codemirror.net/), [React](https://react.dev/), [MicroPython](https://github.com/micropython/micropython) a [ovladač TM1637](https://github.com/mcauser/micropython-tm1637) s licencí v public/tm1637.py.
