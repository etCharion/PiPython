# b(M)acke the Pie

České prostředí pro Raspberry Pi Pico W / WH. [Otevřít aplikaci](https://etcharion.github.io/PiPython/)

V nabídce pod logem vyber projekt. Blok přidáš kliknutím v kategorii a přemístíš tažením. Kliknutí na blok zobrazí jeho Python. Při zapojování vyber součástku a postupně klikni na její vývody v poli. Tlačítko můžeš podržet přímo v zapojení.

Stáhni si před zavřením celý soubor `.pipython`. Obsahuje i zapojení. Soubor `.py` obsahuje samotný kód. Aplikace nemá účty ani serverové úložiště. Spouštěj jen důvěryhodné projekty. Simulátor běží ve webovém workeru s MicroPythonem a jeho JavaScriptovým rozhraním.

Použij aktuální desktopový Chrome nebo Edge s WebAssembly JSPI a Web Serial. Přístup k USB může omezit správce zařízení. Nabídka Připojit Pico obsahuje postup instalace firmwaru. Ověř skutečné zapojení před napájením. Simulace používá zjednodušený model pro podporované obvody, nepočítá proudy obecné sítě. Převod kódu rozpozná podporované příkazy po řádcích. Před složitější úpravou ulož originál.

## Vývoj

Node 24, `npm ci`, `npm run dev`. Testy spustí `npm test`, produkční sestavení `npm run build`. Po sestavení lze s nainstalovaným Chrome použít `node smoke.mjs` nebo předat URL nasazeného webu. GitHub Actions publikuje větev main na Pages.

Katalog bloků je v src/python.ts, model obvodů a projekty v src/model.ts. Přidání nového hardwaru vyžaduje doplnění jeho vývodů, chování v simulátoru, generování kódu a případných knihoven. Budoucí sdílení a správa tříd nejsou součástí aktuální verze.

Použité knihovny zahrnují [Blockly](https://github.com/google/blockly), [CodeMirror](https://codemirror.net/), [React](https://react.dev/), [MicroPython](https://github.com/micropython/micropython) a [ovladač TM1637](https://github.com/mcauser/micropython-tm1637) s licencí v public/tm1637.py.
