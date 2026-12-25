import {withNamesAll} from './names'
import {onCar} from './platform'
// Step by step preparation of the real board: keys, files, libraries and printed cards.
// Lessons and the connection window link to a guide when the program needs it.
export type GuideStep={text:string,code?:string,link?:[string,string]}
export type Guide={id:string,title:string,intro:string,car:boolean,needs?:RegExp,steps:GuideStep[],check:string,trouble:[string,string][]}

const sunfounder='https://docs.sunfounder.com/projects/picar-x-v20/en/latest/python/'
const cards='https://github.com/sunfounder/sf-pdf/raw/master/prop_card/object_detection/'
export const guides:Guide[]=withNamesAll([
  {id:'raspberry',car:true,title:'Připrav Raspberry Pi a spoj ho s aplikací',
    intro:'Simulace nic z toho nepotřebuje. Kroky 1 až 3 stačí udělat jednou, ve škole je obvykle připraví učitel. Kroky 4 až 7 opakuj při každém spuštění.',
    steps:[
      {text:'Zapni Raspberry Pi a připoj ho ke stejné Wi-Fi jako počítač. Zjisti jeho adresu, jméno uživatele a heslo. Adresu vypíše na Raspberry Pi tento příkaz.',code:'hostname -I'},
      {text:'Jen pro auto PiCar-X: knihovny auta nainstaluje pomocník z kroku 4 nebo příkaz z kroku 5. Stačí to jednou, trvá to desítky minut a Raspberry Pi potřebuje internet. Funguje to i na kartě připravené přes EzBlock, jeho služba se přitom vypne. Postup výrobce je tady.',link:['Instalace knihoven SunFounder (anglicky)',sunfounder+'install_all_modules.html']},
      {text:'Na počítači s Windows stáhni pomocníka. Když Windows varují, zvol Další informace a Přesto spustit.',link:['Pomocník pro Windows (priprav-auto.cmd)','https://etcharion.github.io/PiPython/priprav-auto.cmd']},
      {text:'Auto podlož, aby se kola nedotýkala stolu. Pomocníka spusť dvojklikem a zadej adresu, jméno a heslo. Na otázku o knihovnách auta odpověz poprvé a, příště n. Službu sám nainstaluje nebo aktualizuje a spustí.'},
      {text:'Bez Windows se k Raspberry Pi přihlas přes ssh nebo použij monitor a klávesnici. V jeho Terminálu spusť příkaz, který udělá totéž. Kvůli knihovnám auta poprvé místo slova bash na konci napiš PIE_KNIHOVNY=1 bash. Příště stačí napsat auto, třeba i v terminálu Pi Connect.',code:'curl -fsSL https://etcharion.github.io/PiPython/priprav-auto.sh | bash'},
      {text:'Okno s adresou a kódem nech otevřené. V aplikaci klikni vpravo nahoře na ikonu desky s tečkou, opiš adresu a první kód z řádku Kód, zvol Připojit a povol přístup k místní síti.'},
      {text:'Zavři okno připojení a spusť program zeleným tlačítkem. Po práci službu ukonči klávesami Ctrl+C.'},
    ],check:'V aplikaci je stav Připojeno a výpis programu se objevuje v Terminálu pod editorem.',
    trouble:[
      ['Aplikace se nepřipojí','Ověř, že je počítač i Raspberry Pi ve stejné síti a služba běží. Některé školní sítě spojení mezi zařízeními blokují, potom zkus hotspot.'],
      ['Kód nesouhlasí','Při každém spuštění služby vznikne nový. Opiš ten poslední.'],
      ['Chybí knihovna picarx','Spusť pomocníka znovu a nech ho nainstalovat knihovny auta.'],
      ['Program pro auto se nespustí','Služba nejdřív zkouší, zda jdou vypnout motory. Zkontroluj vypínač auta a baterii.'],
      ['Auto s EzBlockem se hýbe samo','V autě může běžet i program uložený z aplikace EzBlock. Zastav ho v ní, nebo ho do restartu vypni příkazem `sudo systemctl stop ezblock`.'],
      ['Bluetooth v nabídce není','Použij Wi-Fi, je spolehlivější. Pro pokus s Bluetooth spusť službu příkazem `python3 picar_service.py --bluetooth` a teprve potom Raspberry Pi v počítači odeber a spáruj znovu.'],
    ]},
  {id:'klic',car:true,needs:/\bfrom secret import\b|\b\w*API_KEY\b/,title:'Klíč pro AI Vibe a soubor secret.py',
    intro:'Vibe je umělá inteligence firmy Mistral a běží na internetu. Program se jí prokáže klíčem ze souboru `secret.py`, který leží jen v Raspberry Pi. Klíč tam nahraješ jednou z Nastavení. Simulace ho nepotřebuje.',
    steps:[
      {text:'Zeptej se učitele, zda už klíč v autě je. Ověříš to i v aplikaci: otevři ozubené kolo Nastavení, v části **Klíče pro AI** připoj Raspberry Pi a zvol **Zjistit uložené klíče**. Pokud tam Vibe je, přejdi ke kroku 5.'},
      {text:'Klíč vytvoří učitel nebo jiný dospělý držitel účtu. Přihlásí se do Mistral Studia, otevře API Keys a zvolí New key. Zadá název, například auto, a datum konce platnosti.',link:['Mistral Studio · API Keys','https://console.mistral.ai/api-keys']},
      {text:'Klíč hned zkopíruj, znovu se celý neukáže. Účet potřebuje tarif nebo kredit pro API, předplatné samotného chatu nemusí stačit. Pro třídu nastav měsíční limit útraty.',link:['Nastavení limitů (anglicky)','https://docs.mistral.ai/admin/billing-usage/limits']},
      {text:'V Nastavení v části **Klíče pro AI** vyber AI Vibe od Mistralu, vlož klíč a zvol **Uložit do Raspberry Pi**. Přenos zatím není šifrovaný, proto ho dělej v důvěryhodné síti. Klíč zůstane v Raspberry Pi i po vypnutí.'},
      {text:'Spusť na autě projekt s umělou inteligencí, například [[u:8|Povídej si s umělou inteligencí]].'},
    ],check:'V Nastavení je u klíče ✓ a auto odpoví na otázku.',
    trouble:[
      ['AI se nepřipojila','Klíč v Raspberry Pi chybí nebo neplatí. Nahraj ho znovu a ověř, že je Raspberry Pi připojené k internetu.'],
      ['Chyba 401','Služba klíč nezná. Zkopíruj ho znovu celý, případně vytvoř nový.'],
      ['Chyba 402','Účet nemá pro API tarif nebo kredit, případně narazil na limit útraty. Vyřeší to držitel účtu.'],
      ['Chyba 429','Přišlo moc otázek najednou nebo je vyčerpaný limit. Počkej minutu.'],
      ['Do secret.py nejde zapisovat','Soubor vytvořil jiný uživatel, nejspíš přes sudo. V Terminálu Raspberry Pi ho smaž příkazem `sudo rm ~/pipython/secret.py` a klíče nahraj znovu.'],
      ['Klíč uviděl někdo cizí','Držitel účtu ho v Mistral Studiu smaže a vytvoří nový. Do projektu, chatu ani na snímek obrazovky klíč nepatří. Kdo může v autě spouštět programy, může si ho vypsat, proto pro třídu použij samostatný klíč.'],
      ['Používám jinou službu','Vyber ji ve formuláři místo Vibe. V programu použij import se stejným jménem klíče.'],
      ['Chci to udělat ručně','V Terminálu Raspberry Pi otevři soubor příkazem `nano ~/pipython/secret.py` a napiš řádek `MISTRAL_API_KEY = "…"`.'],
    ]},
  {id:'zvuk',car:true,needs:/\b(?:picarx|robot_hat)\.(?:music|tts|stt|voice_assistant)\b|\b(?:Music|Piper|EdgeTTS|Espeak|Pico2Wave|OpenAI_TTS|Vosk|VoiceAssistant)\(|\.(?:sound_play|music_play|set_model)\(/,title:'Reproduktor, český hlas a mikrofon',
    intro:'Zvuk se v autě zapíná jednou skriptem. Český hlas a slovník pro poslech se stáhnou samy při prvním spuštění programu.',
    steps:[
      {text:'Pokud auto ještě nikdy nehrálo, spusť v Terminálu Raspberry Pi skript pro reproduktor. Na otázky odpověz y a nech Raspberry Pi restartovat.',code:'cd ~/robot-hat\nsudo bash i2samp.sh'},
      {text:'Připoj Raspberry Pi k internetu. První spuštění poslechu stáhne slovník, proto chvíli trvá. Hlas EdgeTTS vzniká na serverech firmy Microsoft, potřebuje proto internet pokaždé a osobní údaje do vět nepatří. Bez internetu za něj větu řekne Piper přímo v autě.'},
      {text:'Vyzkoušej hlas. Program vlož do nového projektu a spusť ho na Raspberry Pi.',code:'from picarx.tts import EdgeTTS\nhlas = EdgeTTS()\nhlas.set_voice("cs-CZ-VlastaNeural", spare="cs_CZ-kasandra-medium")\nhlas.say("Slyšíš mě?")'},
      {text:'Pokud projekt poslouchá, vyzkoušej i mikrofon. Mluv zblízka a zřetelně.',code:'from picarx.stt import Vosk\nsluch = Vosk(language="cs")\nprint(sluch.listen(stream=False))'},
      {text:'Zvuky car-double-horn.wav a car-start-engine.wav už v autě jsou, nainstalovaly se s knihovnou picar-x. Seznam si můžeš vypsat. Přidání vlastního zvuku popisuje [[n:soubory|návod k souborům]].',code:'ls ~/picar-x/sounds ~/picar-x/musics'},
    ],check:'Auto řekne větu nahlas a v Terminálu vypíše, co slyšelo.',
    trouble:[
      ['Reproduktor mlčí','Spusť skript i2samp.sh znovu, někdy je potřeba víckrát. Když to nepomůže, ukonči službu a spusť ji s právy správce příkazem `sudo python3 picar_service.py`. Starší službu nejdřív stáhni znovu.'],
      ['Program čeká na větu a nic nevypíše','Ověř, že je mikrofon zapojený. Příkaz `arecord -l` vypíše mikrofony, které Raspberry Pi vidí.'],
      ['Hlas se nestáhl','Zkontroluj internet v Raspberry Pi a spusť program znovu.'],
    ]},
  {id:'soubory',car:true,needs:/\btake_photo\(|\brec_video_|\/home\/pi\b|\bopen\(|\blistdir\(/,title:'Fotky, videa a vlastní soubory v autě',
    intro:'Fotky a videa zůstávají v autě. Tady připravíš jejich složky, přeneseš si je do počítače a nahraješ do auta vlastní zvuk.',
    steps:[
      {text:'V Terminálu Raspberry Pi zjisti jméno uživatele.',code:'whoami'},
      {text:'Ukázky počítají se jménem pi. Pokud vyšlo jiné, přepiš v blocích začátek cesty /home/pi na /home/ a své jméno.'},
      {text:'Vytvoř složky pro fotky a videa. Když už existují, příkaz nic nezmění.',code:'mkdir -p ~/Pictures ~/Videos'},
      {text:'Spusť projekt na autě a potom si vypiš, co uložil.',code:'ls ~/Pictures ~/Videos'},
      {text:'Do počítače fotky stáhneš přes prohlížeč. V Terminálu spusť příkaz a v nové kartě otevři adresu auta s portem 8000, například http://192.168.1.50:8000. Složku zatím uvidí každý ve stejné síti, proto ji po stažení zavři pomocí Ctrl+C.',code:'cd ~/Pictures\npython3 -m http.server 8000'},
      {text:'Vlastní zvuk WAV nahraj do auta z Terminálu svého počítače. Bez příkazu scp ho přenes na flash disku a zkopíruj do složky picar-x/sounds. V bloku pak použij cestu "../sounds/fanfara.wav".',code:'scp fanfara.wav pi@192.168.1.50:picar-x/sounds/'},
    ],check:'Výpis složky ukazuje soubory, které program uložil nebo které jsi nahrál.',
    trouble:[
      ['No such file or directory','Složka neexistuje nebo má cesta jiné jméno uživatele. Projdi kroky 1 až 3.'],
      ['Permission denied','Program zapisuje do složky jiného uživatele. Oprav v bloku cestu podle kroku 2.'],
    ]},
  {id:'karty',car:true,needs:/\bVilib\.(?:color_detect|traffic_detect_switch|qrcode_detect_switch|face_detect_switch)\(/,title:'Karty a značky pro kameru',
    intro:'V simulaci jsou karty připravené v místnosti. Pro skutečné auto si vytiskni ty, které projekt hledá.',
    steps:[
      {text:'Pro hledání barvy vytiskni barevné karty. Poslouží i jednobarevný papír.',link:['Barevné karty (PDF)',cards+'color-cards.pdf']},
      {text:'Pro dopravní značky vytiskni sadu značek stop, vlevo, vpravo a vpřed. Jiné značky program nepozná.',link:['Dopravní značky (PDF)',cards+'traffic-sign-cards.pdf']},
      {text:'QR kód vytvoř v libovolném generátoru jako prostý text. Musí obsahovat přesně to slovo, na které program čeká. Vytiskni ho aspoň 8 cm široký.'},
      {text:'Pro hledání tváře stačí fotka na papíře nebo na telefonu.'},
      {text:'Kartu postav kolmo k autu do výšky kamery a osvětli ji zepředu, ať se neleskne.'},
      {text:'Chceš vidět, co kamera vidí? Přidej do programu za spuštění kamery blok {{car_display}} s volbou na webu ano. Za běhu pak otevři v nové kartě adresu auta s portem 9000.',code:'http://192.168.1.50:9000/mjpg'},
    ],check:'V obrazu kamery je kolem karty rámeček a program na ni zareaguje.',
    trouble:[['Kamera kartu nevidí','Zmenši vzdálenost, přidej světlo a zkontroluj, že program hledá stejnou barvu nebo text.']]},
  {id:'telefon',car:true,needs:/\bSunFounderController\b/,title:'Ovladač v telefonu',
    intro:'V simulaci řídíš auto v záložce Ovladač. Skutečné auto můžeš řídit odtud, nebo z telefonu, který si ovladač otevře přes QR kód.',
    steps:[
      {text:'V Terminálu Raspberry Pi jednou nainstaluj knihovnu ovladače. V základní instalaci auta není.',code:'cd ~\ngit clone https://github.com/sunfounder/sunfounder-controller.git\ncd sunfounder-controller\nsudo python3 setup.py install'},
      {text:'Připoj auto k aplikaci v počítači podle návodu [[n:raspberry|Připoj Raspberry Pi]] a spusť na něm program.'},
      {text:'V počítači otevři záložku Ovladač. Prvky na ploše mají stejná jména, jaká čte program, a auto už řídí.'},
      {text:'Telefon s Androidem připoj ke stejné Wi-Fi. V záložce Ovladač klepni na obrázek telefonu, naskenuj QR kód fotoaparátem a stránku otevři v Chromu.'},
      {text:'V telefonu povol přístup k místní síti a zvol Řídit auto. Počítač nech připojený, bez něj se program zastaví.'},
      {text:'Na iPhonu spojení nejspíš zablokuje prohlížeč. Poslouží aplikace SunFounder Controller, zná ale jen jména A až Q, například v projektu Ovládej auto telefonem. Do pole K v ní dej joystick a do pole D číselný ukazatel.',link:['Obrázkový postup SunFounder (anglicky)',sunfounder+'control_by_app.html']},
    ],check:'Auto poslouchá páčku na ploše. Když ji pustíš, zastaví.',
    trouble:[['Telefon se nepřipojí','Zkontroluj, že je ve stejné Wi-Fi jako auto, a na chvíli vypni mobilní data. Školní síť může spojení mezi zařízeními blokovat.'],
      ['Aplikace hlásí starší službu','Spusť znovu pomocníka z okna připojení, nebo v terminálu Raspberry Pi napiš `auto aktualizuj`.'],
      ['Program stále dostává None','Ovladač ještě není připojený, nebo program čte jméno, které na ploše není.']]},
  {id:'kalibrace',car:true,needs:/\bPicarx\(/,title:'Srovnej kola, kameru a čidla čáry',
    intro:'Po sestavení mohou kola nebo kamera mířit trochu do strany. Kalibrace odchylku uloží v autě, proto ji stačí udělat jednou.',
    steps:[
      {text:'Auto podlož a ukonči službu picar_service.py, aby motory neovládaly dva programy najednou.'},
      {text:'V Terminálu Raspberry Pi spusť program výrobce.',code:'cd ~/picar-x/example\nsudo python3 1.cali_servo_motor.py'},
      {text:'Klávesou 1 vyber řízení, 2 otáčení kamery a 3 její náklon. Klávesami W a S srovnej každé servo přesně dopředu.'},
      {text:'Klávesou E vyzkoušej jízdu vpřed. Kolo, které se točí opačně, vyber klávesou 4 nebo 5 a změň jeho směr podle nápovědy na obrazovce.'},
      {text:'Ulož mezerníkem, potvrď y a skonči pomocí Ctrl+C.',link:['Obrázkový postup SunFounder (anglicky)',sunfounder+'python_calibrate.html']},
      {text:'Hranici pro sledování čáry změř projektem [[u:17|Změř podlahu]]. Výsledná tři čísla zapiš do bloku {{car_lineRef}} místo 1000.'},
    ],check:'Při úhlu 0 jede auto rovně a kamera míří přímo před něj.',
    trouble:[['Auto stále uhýbá','Zkontroluj, že se kola volně točí a baterie je nabitá. Malý rozdíl motorů vyrovná blok {{car_calSpeed}}.']]},
  {id:'pico',car:false,title:'Připoj Pico a spusť na něm program',
    intro:'Simulace desku nepotřebuje. Kroky 1 a 2 stačí udělat jednou pro každé Pico.',
    steps:[
      {text:'Na počítač stáhni MicroPython pro svou desku, soubor má příponu .uf2.',link:['MicroPython pro Pico W a WH','https://micropython.org/download/RPI_PICO_W/']},
      {text:'Drž na desce tlačítko BOOTSEL a připoj ji datovým kabelem USB. V počítači se objeví disk RPI-RP2. Přetáhni na něj stažený soubor, deska se sama restartuje.'},
      {text:'V Chromu nebo Edge otevři v aplikaci vpravo nahoře ikonu desky s tečkou, zvol **Vybrat USB port** a vyber Pico.'},
      {text:'Program spusť tlačítkem **Spustit na Pico**. Když mu chybí knihovna, například pro displej nebo čidlo, aplikace nabídne její instalaci.'},
      {text:'Aby program běžel i bez počítače, zvol **Uložit main.py**.'},
    ],check:'Tečka u ikony desky ukazuje připojení a výpis programu je v Terminálu.',
    trouble:[
      ['Pico v seznamu není','Vyzkoušej jiný kabel, některé jen nabíjejí. Zavři jiné programy, které port používají, například Thonny.'],
      ['Chybí knihovna','V okně desky použij **Přidat .py / .mpy** a vyber stažený soubor knihovny.'],
    ]},
  {id:'wifi',car:false,needs:/\bwifi_config\b/,title:'Heslo k Wi-Fi a soubor wifi_config.py',
    intro:'Program načítá název sítě a heslo ze souboru `wifi_config.py`. Ten není součástí projektu, vytvoříš ho v počítači a jednou nahraješ do Pica. Simulace má vlastní cvičnou síť.',
    steps:[
      {text:'Zjisti od učitele název sítě a heslo. Pico W umí jen Wi-Fi 2,4 GHz a nepřipojí se k síti, která se ptá na uživatelské jméno nebo otevírá přihlašovací stránku.'},
      {text:'V počítači otevři prostý textový editor, na Chromebooku aplikaci Text, na Windows Poznámkový blok. Napiš dva řádky se skutečnými údaji a uvozovky zachovej.',code:'SSID = "název sítě"\nPASSWORD = "heslo"'},
      {text:'Ulož soubor přesně pod názvem wifi_config.py. Zkontroluj, že na konci nezůstalo .txt.'},
      {text:'Připoj Pico podle návodu [[n:pico|Připoj Pico a spusť na něm program]].'},
      {text:'V okně desky zvol **Přidat .py / .mpy** a vyber wifi_config.py. Soubor se objeví v seznamu na desce.'},
      {text:'Spusť program na Picu. Soubor s heslem potom z počítače smaž a s nikým ho nesdílej.'},
    ],check:'V Terminálu se objeví IP adresa Pica.',
    trouble:[
      ['no module named wifi_config','Soubor na desce chybí nebo má jiný název. Podívej se do seznamu souborů v okně desky.'],
      ['Čas pro připojení vypršel','Zkontroluj velikost písmen v názvu i heslu, vzdálenost od routeru a zda síť vysílá na 2,4 GHz.'],
    ]},
])
export const shownGuides=()=>guides.filter(g=>g.car===onCar())
// The guides that a program needs on the real board. A part of a program gets only its own topics.
export function guidesFor(code:string,whole=false){
  const source=code.split('\n').filter(row=>!/^\s*#/.test(row)).join('\n')
  return shownGuides().filter((g,i)=>g.needs?g.needs.test(source)&&(whole||g.id!=='kalibrace'):whole&&!i)
}
