import type {Chapter} from './lesson'

// Steps of the lessons for the car. The keys are the positions in carSamples.
export const carNotes:Record<number,Chapter[]>={
  0:[
    {start:'from picarx',title:'Připrav auto a čas',steps:[
      'Do části {{area:imports}} vlož blok s knihovnou picarx a vyber Picarx.',
      'Pod něj přidej druhý import, změň knihovnu na time a vyber sleep.',
      'Do {{area:parts}} vlož {{car_picarx:*}} a ponech jméno auto.',
    ],why:'Import zpřístupní nástroje. Teprve blok auto = Picarx() auto připraví a dá mu jméno, kterému budeš posílat povely.'},
    {start:'auto.set_dir_servo_angle(0)',title:'Rozjeď se rovně',steps:[
      'Do části {{area:main}} vlož z nabídky {{menu:drive}} {{car_steer}} s číslem 0.',
      'Pod něj připoj {{car_forward}} a zadej 30.',
      'Z nabídky {{menu:time}} přidej {{sec}} a nastav 1 sekundu.',
    ],why:'Příkaz jeď vpřed motory jen zapne. Jak daleko auto dojede, určí čekání, během kterého se kola točí dál.',
    tryIt:'Změň čekání z 1 na 2 sekundy. Co se stane s ujetou vzdáleností?',answer:'Zhruba se zdvojnásobí. Rychlost je stejná, jen auto jede dvakrát déle.'},
    {start:'auto.set_dir_servo_angle(25)',title:'Zatoč a zastav',steps:[
      'Připoj další {{car_steer}} s číslem 25 a pod něj čekání 1 sekundu.',
      'Přidej {{from:drive}} {{car_stop}}.',
      'Nakonec vrať kola do přímého směru úhlem 0.',
    ],why:'Auto při zatáčení pořád jede, protože motory ještě nedostaly jiný povel. Bez příkazu zastav by skutečné auto jelo i po skončení programu.',
    tryIt:'Nastav místo 25 číslo −25. Na kterou stranu auto zatočí?',answer:'Vlevo. Záporný úhel natočí kola doleva.'},
  ],
  1:[
    {start:'from picarx',title:'Připrav auto',steps:[
      'Do Importů knihoven vlož picarx s položkou Picarx a pod něj time se sleep.',
      '{{in:parts}} vytvoř {{car_picarx:*}} se jménem auto.',
    ],why:'Ultrazvukové čidlo je součástí auta. Další knihovnu ani jméno pro něj nepotřebuješ.'},
    {start:'while True',title:'Měř stále dokola',steps:[
      'Do {{area:main}} vlož {{from:loops}} {{forever}}.',
      'Dovnitř dej z nabídky {{menu:variables}} přiřazení a vlevo napiš vzdalenost.',
      'Vpravo vlož {{from:carSensors}} {{car_distance}}.',
      'Pod přiřazení připoj {{print}} a vlož do něj vzdalenost {{from:ownNames}}.',
    ],why:'Auto se pohybuje, takže jedno měření rychle zastará. Uložená hodnota zajistí, že se všechny následující podmínky rozhodují podle stejného čísla.'},
    {start:'if vzdalenost <= 0',title:'Rozhodni se podle vzdálenosti',steps:[
      'Pod výpis vlož {{from:conditions}} {{if}} s porovnáním vzdalenost <= 0. Do větve dej {{from:drive}} {{car_stop}}.',
      'Přes „+ {{word:branch}}“ přidej {{elif}} s porovnáním vzdalenost > 40. Do ní vlož natočení kol na 0 a jízdu vpřed rychlostí 30.',
      'Přidej další {{elif}} s porovnáním vzdalenost > 20. Do ní vlož natočení kol na 30 a jízdu vpřed rychlostí 20.',
    ],why:'Provede se jen první splněná podmínka. Záporné číslo znamená, že se ozvěna nevrátila nebo čidlo selhalo. Auto neví, co je před ním, proto raději stojí a měří znovu.'},
    {start:'else:',title:'Zblízka couvni',steps:[
      'Ke stejné podmínce přidej větev {{else}}.',
      'Vlož do ní natočení kol na −30, {{car_backward}} 30 a čekání 0.5 sekundy.',
      'Pod celou podmínku, stále ve smyčce, připoj čekání 0.1 sekundy.',
    ],why:'Při couvání s koly vlevo se příď vytočí vpravo, takže auto pak pokračuje jiným směrem. Krátká pauza dá čidlu čas na další měření.',
    tryIt:'Přetáhni v panelu Auto překážku přímo před auto. Která větev se provede jako první?',answer:'Záleží na vzdálenosti. Do 20 cm auto couvá, mezi 20 a 40 cm zatáčí a dál jede rovně.'},
  ],
  2:[
    {start:'from picarx',title:'Připrav auto a hranici',steps:[
      'Vlož importy Picarx z knihovny picarx a sleep z knihovny time.',
      '{{in:parts}} vytvoř auto.',
      'Do {{area:main}} vlož {{from:carSensors}} {{car_lineRef}} a ponech [1000, 1000, 1000].',
    ],why:'Tři čísla patří levému, prostřednímu a pravému čidlu. Tmavší odstín než hranice znamená čáru. Vlastní hranici najdeš v projektu Změř podlahu.'},
    {start:'while True',title:'Zjisti, kde je čára',steps:[
      'Vlož {{from:loops}} {{forever}} a do něj dvě přiřazení.',
      'První pojmenuj data a vpravo vlož {{from:carSensors}} {{car_gray}}.',
      'Druhé pojmenuj cara a vpravo vlož {{car_line}} s hodnotou data {{from:ownNames}}.',
    ],why:'První příkaz vrátí tři odstíny, druhý je porovná s hranicí. Výsledek [0, 1, 0] znamená, že čáru vidí jen prostřední čidlo.'},
    {start:'if cara[1]',title:'Zatoč za čárou',steps:[
      'Vlož {{if}} a do něj porovnání. Vlevo dej z nabídky {{menu:variables}} položku cara s číslem 1, vpravo číslo 1.',
      'Dovnitř vlož natočení kol na 0.',
      'Přidej {{elif}} pro položku 0 s natočením −22 a další pro položku 2 s natočením 22.',
    ],why:'Čísla položek začínají nulou, takže 0 je levé čidlo, 1 prostřední a 2 pravé. Když čáru vidí levé čidlo, auto se vychýlilo vpravo a musí zatočit vlevo.'},
    {start:'auto.forward(5)',title:'Jeď pomalu a měř často',steps:[
      'Pod celou podmínku, stále ve smyčce, připoj jízdu vpřed rychlostí 5.',
      'Přidej čekání 0.02 sekundy.',
    ],why:'Mezi dvěma měřeními auto jede poslepu. Čím je rychlejší a čím delší je pauza, tím snáz čáru přejede.',
    tryIt:'Prodluž čekání na 0.3 sekundy. Udrží se auto na oválu?',answer:'Nejspíš ne. Než znovu změří podlahu, stihne z čáry úplně sjet.'},
  ],
  3:[
    {start:'from picarx',title:'Připrav auto a paměť',steps:[
      'Vlož importy Picarx z knihovny picarx a sleep z knihovny time.',
      '{{in:parts}} vytvoř auto.',
      'Do Počátečních proměnných vlož přiřazení zatacka = 0.',
    ],why:'Proměnná zatacka bude počítat, kolik průchodů smyčkou má auto ještě zatáčet.'},
    {start:'while True',title:'Hlídej podlahu',steps:[
      'Do {{area:main}} vlož {{from:loops}} {{forever}}.',
      'Dovnitř dej přiřazení data a vpravo {{from:carSensors}} {{car_gray}}.',
    ],why:'Za okrajem se světlo nemá od čeho odrazit, proto čidlo vrátí velmi nízké číslo. Auto se musí ptát pořád, okraj může přijít kdykoli.'},
    {start:'if auto.get_cliff_status',title:'Couvni a chvíli zatáčej',steps:[
      'Vlož {{if}} a do podmínky {{from:carSensors}} {{car_cliff}} s hodnotou data.',
      'Dovnitř dej výpis "Okraj!", {{car_backward}} 5, čekání 0.4 sekundy a přiřazení zatacka = 40.',
      'Přes „+ {{word:branch}}“ přidej {{elif}} s porovnáním zatacka > 0.',
      'Do ní vlož {{decrease:*}} pro zatacka s číslem 1, natočení kol na 30 a jízdu vpřed rychlostí 5.',
    ],why:'Couvání má přednost, je v podmínce první. Odpočet nahradí jedno dlouhé čekání, takže auto při zatáčení dál měří podlahu a případný další okraj hned pozná.'},
    {start:'else:',title:'Jinak jeď rovně',steps:[
      'Přidej větev {{else}} s natočením kol na 0 a jízdou vpřed rychlostí 5.',
      'Pod celou podmínku připoj čekání 0.02 sekundy.',
    ],why:'Tato větev platí, když auto není u okraje a odpočet už doběhl na nulu.',
    tryIt:'Změň 40 na 5. Jak se změní trasa auta?',answer:'Zatáčka bude velmi krátká. Auto se skoro neotočí a pojede znovu téměř ke stejnému místu na okraji.'},
  ],
  4:[
    {start:'from picarx',title:'Připrav auto a klávesnici',steps:[
      'Vlož importy Picarx z knihovny picarx a sleep z knihovny time.',
      'Třetím importem vyber z knihovny readchar příkaz readkey.',
      '{{in:parts}} vytvoř auto.',
    ],why:'Příkaz readkey přečte jednu klávesu hned po stisku. Nemusíš ji potvrzovat klávesou Enter.'},
    {start:'print(',title:'Čekej na klávesu',steps:[
      'Do main vlož {{print}} s nápovědou "W vpřed, S vzad, A vlevo, D vpravo, K konec".',
      'Pod výpis připoj {{forever}} a do něj přiřazení klavesa.',
      'Vpravo vlož z nabídky {{menu:text}} {{car_lower}} a do jeho políčka {{car_key}}.',
    ],why:'Program na tomto řádku počká, dokud něco nestiskneš. Díky převodu na malá písmena funguje w i W.'},
    {start:'if klavesa == "w"',title:'Každé klávese dej pohyb',steps:[
      'Vlož {{if}} s porovnáním. Vlevo dej klavesa, vpravo {{from:buttons}} {{car_keyName:w}}.',
      'Dovnitř dej natočení kol na 0 a jízdu vpřed rychlostí 40.',
      'Třikrát přidej {{elif}} pro klávesy s, a, d a vlož natočení i jízdu podle vzoru.',
      'Poslední {{elif}} nastav na klávesu k a vlož do něj {{from:loops}} {{break}}.',
    ],why:'Blok s klávesou doplní přesně to, co vrátí readkey(), u písmene je to text "w". Provede se jen jedna větev. Klávesa K smyčku ukončí a program pokračuje příkazem pod ní.'},
    {start:'sleep(0.3)',title:'Popojeď a zastav',steps:[
      'Pod celou podmínku, stále ve smyčce, vlož čekání 0.3 sekundy a {{car_stop}}.',
      'Pod smyčku připoj ještě jedno {{car_stop}}.',
    ],why:'Každý stisk znamená krátký pohyb. Po klávese K se čekání ve smyčce přeskočí, proto je druhé zastavení až za ní.',
    tryIt:'Do které větve bys přidal zatroubení na klávesu H?',answer:'Do nové větve {{elif}} s porovnáním klavesa == "h". Nezapomeň na přehrávač zvuku {{in:parts}}.'},
  ],
  5:[
    {start:'from picarx',title:'Připrav auto a kameru',steps:[
      'Vlož importy Picarx z knihovny picarx, sleep z time a Vilib z vilib.',
      '{{in:parts}} vytvoř auto.',
      'Do Počátečních proměnných vlož přiřazení uhel = 0.',
    ],why:'Proměnná uhel si pamatuje, kam je kamera právě otočená. Začíná pohledem přímo dopředu.'},
    {start:'Vilib.camera_start',title:'Zapni hledání tváří',steps:[
      'Do main vlož z nabídky {{menu:camera}} {{car_start:kameru}} s volbami ne a ne.',
      'Přidej {{car_display:ne|ano}}.',
      'Z nabídky {{menu:recognition}} připoj {{car_face:zapni}}.',
    ],why:'Kamera sama obraz jen snímá. Teprve zapnuté hledání v něm každou chvíli vyhledá tváře a uloží jejich počet a polohu.'},
    {start:'while True',title:'Zjisti, kde je tvář',steps:[
      'Vlož {{forever}} a do něj {{if}} s porovnáním.',
      'Vlevo dej {{from:recognition}} {{car_detected}} a vyber počet tváří, znak změň na > a vpravo napiš 0.',
      'Dovnitř vlož přiřazení x s výsledkem kamery „tvář · poloha x“.',
    ],why:'Polohu má smysl číst, jen když kamera nějakou tvář našla. Střed obrazu má x 320, větší číslo znamená tvář vpravo.'},
    {start:'uhel +=',title:'Otáčej kameru za ní',steps:[
      'Do podmínky přidej {{increase:uhel}}. Vpravo {{from:math}} vlož dělení, nahoru rozdíl x − 320 a dolů číslo 60.',
      'Pod něj vlož přiřazení uhel s blokem {{clamp}} {{from:math}}. Meze jsou −90 a 90.',
      'Připoj z nabídky {{menu:cameraTurn}} {{car_pan}} s hodnotou uhel.',
      'Mimo podmínku, ale ve smyčce, přidej čekání 0.05 sekundy.',
    ],why:'Čím dál je tvář od středu, tím větší krok kamera udělá. Dělení 60 pohyb zjemní, aby kamera tvář nepřejížděla.',
    tryIt:'Co se stane, když dělíš číslem 10?',answer:'Kroky budou šestkrát větší. Kamera tvář přejede a začne kmitat ze strany na stranu.'},
  ],
  6:[
    {start:'from picarx',title:'Připrav auto a kameru',steps:[
      'Vlož importy Picarx z knihovny picarx, sleep z time a Vilib z vilib.',
      '{{in:parts}} vytvoř auto.',
    ],why:'Knihovna picarx řídí jízdu, vilib se stará o kameru a rozpoznávání.'},
    {start:'Vilib.camera_start',title:'Hledej červenou',steps:[
      'Do main vlož z nabídky {{menu:camera}} {{car_start:kameru}} s volbami ne a ne.',
      'Přidej {{car_display:ne|ano}}.',
      'Z nabídky {{menu:recognition}} připoj {{car_color}} a vyber červenou.',
    ],why:'Kamera od této chvíle hledá největší červenou plochu a ukládá její polohu i velikost.'},
    {start:'while True',title:'Jeď, dokud je karta daleko',steps:[
      'Vlož {{forever}} a do něj {{if}}. První porovnání je počet barevných ploch > 0.',
      'Tlačítkem + přidej „{{word:and}}“ a porovnání barva · šířka < 220.',
      'Dovnitř vlož přiřazení x s výsledkem kamery barva · poloha x.',
    ],why:'Šířka karty v obrazu roste, jak se k ní auto blíží. Slouží proto jako jednoduchý odhad vzdálenosti.'},
    {start:'auto.set_dir_servo_angle((x',title:'Zamiř na kartu',steps:[
      'Do podmínky přidej natočení kol. Do pole vlož {{from:math}} dělení, nahoru rozdíl x − 320 a dolů číslo 10.',
      'Pod něj připoj jízdu vpřed rychlostí 20.',
    ],why:'Karta vpravo má x větší než 320, výsledek je kladný a auto zatočí vpravo. Pro x 520 vyjde úhel 20 stupňů.'},
    {start:'else:',title:'U karty zastav',steps:[
      'Přidej větev {{else}} a vlož do ní {{car_stop}}.',
      'Pod celou podmínku připoj čekání 0.05 sekundy.',
    ],why:'Větev platí ve dvou případech. Buď kamera kartu nevidí, nebo už je u ní auto dost blízko.',
    tryIt:'Přesuň v panelu Auto červenou kartu jinam. Kdy auto zůstane stát, i když u ní není?',answer:'Když je karta mimo záběr kamery nebo ji zakrývá překážka. Program ji neumí hledat otáčením.'},
  ],
  7:[
    {start:'from picarx',title:'Připrav auto, hlas a sluch',steps:[
      'Vlož importy Picarx z picarx, sleep z time, Vosk z picarx.stt a EdgeTTS z picarx.tts.',
      '{{in:parts}} vytvoř auto a pod něj {{car_tts}} typu EdgeTTS se jménem hlas.',
      'Přidej z nabídky {{menu:speech}} {{car_voicePair}} s volbou Vlasta, čeština a bez internetu Kasandra, čeština.',
      'Pod něj vlož {{from:parts}} {{car_stt}} čeština a pojmenuj ho sluch.',
    ],why:'EdgeTTS mění text na řeč, Vosk naopak řeč na text. Vlasta mluví ze serveru firmy Microsoft a potřebuje internet. Když vypadne, větu řekne Kasandra přímo v autě.'},
    {start:'hlas.say("Poslouchám',title:'Vyslechni povel',steps:[
      'Do main vlož z nabídky {{menu:speech}} {{car_say}} s textem "Poslouchám tvé povely".',
      'Pod něj připoj {{forever}} a do něj přiřazení povel.',
      'Vpravo vlož z nabídky {{menu:listening}} {{car_listen}} a vyber sluch.',
      'Přidej {{print}} s hodnotou povel.',
    ],why:'Program počká, dokud nedomluvíš, a vrátí větu malými písmeny. Výpis ukáže, jestli ti auto rozumělo správně.'},
    {start:'if "vpřed"',title:'Hledej slovo ve větě',steps:[
      'Vlož {{if}} s porovnáním. Vlevo napiš "vpřed", znak změň na „je v“ a vpravo dej povel.',
      'Dovnitř vlož jízdu vpřed rychlostí 30.',
      'Přidej {{elif}} pro "vzad" s jízdou vzad rychlostí 30.',
      'Další {{elif}} nastav na "konec" a vlož do něj {{break}}.',
    ],why:'Zápis in zjistí, zda text obsahuje jiný text. Povel proto může být součástí delší věty.'},
    {start:'sleep(1)',title:'Popojeď a rozluč se',steps:[
      'Pod podmínku, stále ve smyčce, vlož čekání 1 sekundu a {{car_stop}}.',
      'Za smyčku připoj {{car_say}} s textem "Končím".',
    ],why:'Auto po každém povelu zastaví a znovu poslouchá. Během jízdy by hluk motorů rozpoznávání rušil.',
    tryIt:'V simulaci napiš do pole pod terminálem „jeď prosím vpřed“. Zareaguje auto?',answer:'Ano. Věta obsahuje slovo vpřed, na okolních slovech nezáleží.'},
  ],
  8:[
    {start:'from picarx',title:'Připrav AI, hlas a klíč',steps:[
      'Vlož importy LLM z picarx.llm, EdgeTTS z picarx.tts a MISTRAL_API_KEY ze secret.',
      '{{in:parts}} vyber {{car_vibe}} a pojmenuj ji ai. Model nech Mistral Small.',
      'Pod ni vytvoř {{car_tts}} typu EdgeTTS se jménem hlas.',
    ],why:'Vibe je umělá inteligence francouzské firmy Mistral. Třída LLM se s ní spojí podle adresy a klíče. Klíč je tajný a do programu se píše jen jeho jméno. Skutečná hodnota leží v souboru secret.py v autě. Simulace klíč nepotřebuje.'},
    {start:'hlas.set_voice',title:'Nastav hlas a chování',steps:[
      'Do main vlož z nabídky {{menu:speech}} {{car_voicePair}} s volbou Vlasta, čeština a bez internetu Kasandra, čeština.',
      'Z nabídky {{menu:ai}} připoj {{car_instructions}} s textem "Jsi malé auto. Odpovídej česky a krátce."',
    ],why:'Pokyny platí pro celý rozhovor. Bez nich by model odpovídal dlouze, což se při čtení nahlas špatně poslouchá.'},
    {start:'while True',title:'Ptej se, dokud chceš',steps:[
      'Vlož {{forever}} a do něj přiřazení otazka.',
      'Vpravo dej z nabídky {{menu:text}} {{car_inputText}} s textem "Zeptej se: ".',
      'Přidej {{if}} s porovnáním otazka == "konec" a dovnitř {{break}}.',
    ],why:'Příkaz input počká, až otázku potvrdíš klávesou Enter. Slovo konec se k AI vůbec nepošle.'},
    {start:'odpoved =',title:'Pošli otázku a přečti odpověď',steps:[
      'Ve smyčce pod podmínkou vlož přiřazení odpoved.',
      'Vpravo dej z nabídky {{menu:ai}} {{car_ask:*}} s hodnotou otazka.',
      'Připoj {{print}} a z nabídky {{menu:speech}} {{car_say}}, do obou vlož odpoved.',
    ],why:'Odpověď je obyčejný text uložený v proměnné. Můžeš ji proto vypsat i přečíst, aniž by ses AI ptal dvakrát.',
    tryIt:'V panelu Auto přidej vlastní odpověď na slovo {{car_rgbColor}} a zeptej se na ni. Je to skutečná AI?',answer:'Není. Simulace odpovídá podle připravených pravidel. Skutečný model se ozve až z auta s klíčem.'},
  ],
  9:[
    {start:'from picarx',title:'Připrav auto a ovladač',steps:[
      'Vlož importy Picarx z picarx, sleep z time a SunFounderController ze sunfounder_controller.',
      '{{in:parts}} vytvoř auto a pod něj {{car_remote}} se jménem ovladac.',
    ],why:'Ovladač je plocha s páčkami a tlačítky. V simulaci ji máš v záložce Ovladač, skutečné auto s ní řídíš z telefonu.'},
    {start:'ovladac.set_name',title:'Spusť spojení',steps:[
      'Do main vlož z nabídky {{menu:wifiPad}} {{car_remoteName}} s textem "PiCar-X".',
      'Z nabídky {{menu:wifiPad}} připoj {{car_start}} a vyber ovladac.',
    ],why:'Pod tímto názvem auto uvidíš v aplikaci v telefonu. Dokud ovladač nespustíš, nikdo se k programu nepřipojí.'},
    {start:'while True',title:'Čti joystick',steps:[
      'Vlož {{forever}} a do něj přiřazení paka.',
      'Vpravo dej z nabídky {{menu:padValues}} {{car_remoteGet}} a vyber K.',
      'Přidej {{if}} a do podmínky vlož jen paka {{from:ownNames}}.',
    ],why:'Páčka má jméno K. V záložce Ovladač ji tlačítkem Upravit přejmenuješ a program se změní s ní. Před připojením je v proměnné None a podmínka neplatí. Program se tak nepokusí číst polohu, která ještě neexistuje.'},
    {start:'auto.set_dir_servo_angle(paka',title:'Převeď páčku na jízdu',steps:[
      'Do podmínky vlož natočení kol. Do pole dej {{from:math}} násobení položky paka s číslem 0 a čísla 0.3.',
      'Pod něj připoj jízdu vpřed a vlož do ní položku paka s číslem 1.',
    ],why:'Joystick vrací čísla od −100 do 100, kola se ale natočí nejvýš o 30 stupňů. Násobení 0.3 převede jeden rozsah na druhý.'},
    {start:'ovladac.set("D"',title:'Pošli zpět vzdálenost',steps:[
      'Pod podmínku, stále ve smyčce, vlož {{car_remoteSet:*}} a vyber D.',
      'Do hodnoty dej {{from:carSensors}} {{car_distance}}.',
      'Připoj čekání 0.05 sekundy.',
    ],why:'Spojení funguje oběma směry. Řidič na ovladači vidí, jak daleko je překážka, i když na auto sám nevidí.',
    tryIt:'Proč auto couvá, když joystick stáhneš dolů?',answer:'Druhé číslo je pak záporné. Příkaz jeď vpřed se zápornou rychlostí otočí motory opačně.'},
  ],
  10:[
    {start:'from robot_hat',title:'Změř baterii',steps:[
      'Do Importů knihoven vlož blok, změň knihovnu na robot_hat a vyber get_battery_voltage.',
      'Do Počátečních proměnných dej z nabídky {{menu:variables}} přiřazení a vlevo napiš napeti.',
      'Vpravo vlož {{from:carSensors}} {{car_battery}}.',
    ],why:'Proměnná je pojmenovaná paměť. Naměřené číslo si v ní uložíš a později použiješ podle jména.'},
    {start:'print("Ahoj',title:'Pozdrav',steps:[
      'Do části {{area:main}} vlož z nabídky {{menu:text}} blok {{print}}.',
      'Do políčka napiš "Ahoj, auto!" i s uvozovkami.',
    ],why:'Uvozovky říkají, že jde o text. Bez nich by Python hledal proměnnou s tímto jménem.'},
    {start:'print("Baterie"',title:'Ukaž výsledek',steps:[
      'Připoj druhé {{print}} a tlačítkem + přidej políčka, ať jsou celkem tři.',
      'Do prvního napiš "Baterie", do třetího "V".',
      'Do prostředního přetáhni napeti z nabídky {{menu:ownNames}}.',
      'Spusť simulaci zeleným tlačítkem a přečti výsledek v Terminálu.',
    ],why:'Výpis spojí text a hodnotu proměnné do jednoho řádku a vloží mezi ně mezery.',
    tryIt:'V panelu Auto změň napětí baterie a spusť program znovu. Co se změní?',answer:'Jen číslo ve druhém řádku. Texty v uvozovkách zůstávají při každém spuštění stejné.'},
  ],
  11:[
    {start:'from picarx',title:'Připrav auto a rychlost',steps:[
      'Vlož importy Picarx z knihovny picarx a sleep z knihovny time.',
      '{{in:parts}} vytvoř auto.',
      'Do Počátečních proměnných vlož přiřazení rychlost = 0.',
    ],why:'Rychlost se bude měnit, proto ji neuložíš přímo do příkazu pro jízdu, ale do proměnné.'},
    {start:'for i',title:'Pětkrát zvyš rychlost',steps:[
      'Do main vlož {{from:loops}} {{range:*}} se jménem i a číslem 5.',
      'Dovnitř dej z nabídky {{menu:variables}} {{increase:*}} pro rychlost s číslem 20.',
      'Pod něj připoj {{print}} s textem "Rychlost" a hodnotou rychlost.',
    ],why:'Smyčka zopakuje vše, co je uvnitř. Každý průchod přičte 20 k předchozí hodnotě, takže vznikne 20, 40, 60, 80 a 100.'},
    {start:'auto.forward',title:'Jeď a nakonec zastav',steps:[
      'Ve smyčce přidej jízdu vpřed a do rychlosti vlož rychlost {{from:ownNames}}.',
      'Připoj čekání 0.5 sekundy.',
      'Až pod smyčku dej {{car_stop}}.',
    ],why:'Auto dostane při každém průchodu nový povel. Zastavení je mimo smyčku, proto proběhne jen jednou.',
    tryIt:'Přesuň {{car_stop}} dovnitř smyčky pod čekání. Co se změní?',answer:'Auto po každém kroku zastaví a hned se znovu rozjede. Místo plynulého zrychlování sebou bude škubat.'},
  ],
  12:[
    {start:'from picarx',title:'Připrav auto a délku zatáčky',steps:[
      'Vlož importy Picarx z knihovny picarx a sleep z knihovny time.',
      '{{in:parts}} vytvoř auto.',
      'Do Počátečních proměnných vlož přiřazení zatacka = 0.9.',
    ],why:'Číslo 0.9 je doba zatáčení v sekundách. Budeš ji ladit, proto má vlastní jméno a mění se na jediném místě.'},
    {start:'for i',title:'Projeď rovnou stranu',steps:[
      'Do main vlož {{from:loops}} {{range:*}} se jménem i a číslem 4.',
      'Dovnitř dej natočení kol na 0 a jízdu vpřed rychlostí 30.',
      'Přidej čekání 1 sekundu.',
    ],why:'Čtverec má čtyři stejné strany. Místo čtyř kopií stejných příkazů je napíšeš jednou a necháš zopakovat.'},
    {start:'auto.set_dir_servo_angle(30)',title:'Zatoč v rohu',steps:[
      'Ve smyčce přidej natočení kol na 30.',
      'Připoj čekání a do políčka vlož zatacka {{from:ownNames}}.',
    ],why:'Auto se neumí otočit na místě, projede obloukem. Rohy čtverce proto budou zaoblené.'},
    {start:'auto.stop',title:'Dokonči trasu',steps:[
      'Pod smyčku připoj {{car_stop}}.',
      'Přidej natočení kol na 0.',
    ],why:'Po čtvrtém průchodu smyčka skončí a program pokračuje pod ní.',
    tryIt:'Jak změníš program, aby auto jelo přibližně do trojúhelníku?',answer:'Zadej 3 opakování a delší zatáčku, asi 1.2 sekundy. Auto se v rohu musí otočit o 120 stupňů místo 90.'},
  ],
  13:[
    {start:'from picarx',title:'Připrav auto',steps:[
      'Vlož importy Picarx z knihovny picarx a sleep z knihovny time.',
      '{{in:parts}} vytvoř auto.',
    ],why:'Auto má vpředu ultrazvukové čidlo, které vypadá jako dvě oči. Připraví se spolu s motory.'},
    {start:'while auto',title:'Jeď, dokud je volno',steps:[
      'Do main vlož {{from:loops}} {{while}} a do něj porovnání.',
      'Vlevo dej {{from:carSensors}} {{car_distance}}, znak změň na > a vpravo napiš 30.',
      'Dovnitř smyčky vlož jízdu vpřed rychlostí 30 a pod ni čekání 0.05 sekundy.',
    ],why:'Auto se rozjede, až když změří volno. Před každým dalším průchodem se vzdálenost změří znovu.'},
    {start:'auto.stop',title:'Zastav a změř',steps:[
      'Pod smyčku, ne do ní, připoj {{car_stop}}.',
      'Přidej {{print}} se třemi políčky.',
      'Do prvního napiš "Stojím", do prostředního vlož vzdálenost překážky a do třetího napiš "cm před zdí".',
    ],why:'Sem se program dostane, až když podmínka přestane platit. Nepovedené měření je záporné, takže auto raději také zastaví.',
    tryIt:'Proč vypsaná vzdálenost vyjde menší než 30?',answer:'Mezi dvěma měřeními auto kousek ujede. Čím je rychlejší, tím je rozdíl větší.'},
  ],
  14:[
    {start:'from picarx',title:'Připrav auto',steps:[
      'Vlož importy Picarx z knihovny picarx a sleep z knihovny time.',
      '{{in:parts}} vytvoř auto.',
    ],why:'Kamera sedí na dvou servech. Jedno ji naklání nahoru a dolů, druhé otáčí do stran.'},
    {start:'def ano',title:'Nauč auto přikývnout',steps:[
      'Do části {{area:functions}} vlož {{def}}, napiš ano a parametry nech prázdné.',
      'Dovnitř dej {{range:*}} se jménem i a číslem 2.',
      'Do smyčky vlož z nabídky {{menu:cameraTurn}} {{car_tilt}} 20, čekání 0.3 sekundy, náklon −10 a znovu čekání 0.3.',
      'Pod smyčku, stále ve funkci, připoj náklon 0.',
    ],why:'Funkce dá postupu jméno. Samotná definice ještě nic neprovede, auto se zatím nepohne.'},
    {start:'def ne',title:'Nauč ho zavrtět hlavou',steps:[
      'Pod první funkci vlož další {{def}} se jménem ne.',
      'Dovnitř dej stejnou smyčku, ale s bloky {{car_pan}} −30 a 30.',
      'Po smyčce vrať otočení na 0.',
    ],why:'Obě funkce mají stejnou stavbu. Liší se jen servem a úhly.'},
    {start:'ano()',title:'Zavolej obě funkce',steps:[
      'Do main přetáhni {{from:ownCalls}} příkaz ano.',
      'Připoj čekání 1 sekundu a pod něj příkaz ne.',
    ],why:'Teprve volání provede příkazy uvnitř funkce. Hlavní program má jen tři řádky a hned je jasné, co auto dělá.',
    tryIt:'Jak auto přikývne třikrát za sebou, aniž bys měnil funkci?',answer:'Vlož volání ano do smyčky pro tři opakování.'},
  ],
  15:[
    {start:'from picarx',title:'Připrav přehrávač',steps:[
      'Do Importů knihoven vlož blok, změň knihovnu na picarx.music a vyber Music.',
      '{{in:parts}} zvol {{car_music}} a pojmenuj ho hudba.',
    ],why:'Přehrávač ovládá reproduktor auta. Umí tóny, krátké zvuky i celé skladby.'},
    {start:'melodie =',title:'Zapiš noty do seznamu',steps:[
      'Do Počátečních proměnných vlož z nabídky {{menu:variables}} blok „{{word:list}}“ a vlevo napiš melodie.',
      'Tlačítkem + přidej políčka, ať jich je osm.',
      'Postupně napiš noty "C4", "D4", "E4", "C4" a stejnou čtveřici ještě jednou.',
    ],why:'Písmeno je název noty, číslo oktáva. Seznam drží noty v pořadí, v jakém zazní. Poznáš začátek písničky Bratře Kubo?'},
    {start:'hudba.tempo',title:'Nastav tempo',steps:[
      'Do main vlož z nabídky {{menu:music}} {{car_tempo:*}} s číslem 120.',
    ],why:'Při 120 dobách za minutu trvá jedna čtvrťová nota půl sekundy. Celá melodie tak zabere čtyři sekundy.'},
    {start:'for nota',title:'Zahraj notu po notě',steps:[
      'Připoj {{from:loops}} {{for:*}}, napiš nota a vpravo vlož melodie {{from:ownNames}}.',
      'Dovnitř dej {{print}} s hodnotou nota a pod něj {{car_tone:*}}.',
      'Do tónu vlož {{car_note}} s hodnotou nota, do délky {{car_beat}} a vyber čtvrťovou.',
    ],why:'Smyčka vezme ze seznamu vždy jednu notu. Počet opakování nezadáváš, určí ho délka seznamu.',
    tryIt:'Přidej na konec seznamu "E4", "F4" a "G4". Musíš změnit i smyčku?',answer:'Nemusíš. Smyčka projde seznam celý, ať je jakkoli dlouhý.'},
  ],
  16:[
    {start:'from picarx',title:'Připrav auto a reproduktor',steps:[
      'Vlož importy Picarx z picarx, Music z picarx.music a sleep z time.',
      '{{in:parts}} vytvoř auto a pod něj {{car_music}} se jménem hudba.',
    ],why:'Program spojí dvě součásti. Čidlo měří a reproduktor výsledek převede na zvuk.'},
    {start:'while True',title:'Měř stále dokola',steps:[
      'Do main vlož {{forever}}.',
      'Do smyčky dej přiřazení vzdalenost s hodnotou {{car_distance}}.',
      'Připoj {{print}} s hodnotou vzdalenost.',
    ],why:'Auto zatím stojí. Rozjede se, až když bude vědět, kolik má před sebou místa.'},
    {start:'if vzdalenost',title:'Poznej konec cesty',steps:[
      'Vlož {{if}} s porovnáním vzdalenost < 20.',
      'Dovnitř dej {{from:loops}} {{break}}.',
    ],why:'Podmínka stojí před jízdou i pípnutím, aby auto zastavilo co nejdřív. Platí i pro záporné číslo, tedy pro nepovedené měření.'},
    {start:'auto.forward',title:'Jeď a pípej podle vzdálenosti',steps:[
      'Pod podmínku, stále ve smyčce, vlož jízdu vpřed rychlostí 1.',
      'Pod ni přidej {{car_tone}} s číslem 880 a délkou 0.05.',
      'Přidej čekání a do políčka vlož {{from:math}} dělení. Nahoru dej vzdalenost, dolů 600.',
    ],why:'Rychlost 1 je nejpomalejší jízda, motor i tak dostane polovinu výkonu. Ve vzdálenosti 150 cm vyjde pauza čtvrt sekundy, ve 30 cm jen dvacetina. Blízká překážka proto pípá rychleji.'},
    {start:'auto.stop',title:'Zastav a oznam to',steps:[
      'Pod smyčku připoj {{car_stop}}.',
      'Přidej {{car_tone}} s číslem 440 a délkou 1.',
    ],why:'Dlouhý hlubší tón se liší od pípání. Poznáš i se zavřenýma očima, že auto stojí.',
    tryIt:'Jak zařídíš, aby se s blížící se překážkou měnila i výška tónu?',answer:'Místo 880 vlož výpočet, například 1500 − vzdalenost * 5. Blíž u překážky vyjde vyšší frekvence.'},
  ],
  17:[
    {start:'from picarx',title:'Připrav auto a dvě paměti',steps:[
      'Vlož importy Picarx z knihovny picarx a sleep z knihovny time.',
      '{{in:parts}} vytvoř auto.',
      'Do Počátečních proměnných vlož přiřazení nejtmavsi = 4095 a nejsvetlejsi = 0.',
    ],why:'Začínáš schválně opačně. První skutečné měření bude určitě tmavší než 4095 a světlejší než 0, takže obě čísla hned nahradí.'},
    {start:'auto.forward',title:'Přejeď čáru a měř',steps:[
      'Do main vlož jízdu vpřed rychlostí 1 a pod ni {{range:*}} se jménem i a číslem 60.',
      'Do smyčky dej přiřazení odstiny s hodnotou {{car_gray}}.',
      'Přidej přiřazení stred a vpravo vlož položku odstiny s číslem 1.',
    ],why:'Čidlo vrací tři čísla najednou. Položka 1 patří prostřednímu čidlu, protože se počítá od nuly.'},
    {start:'if stred < nejtmavsi',title:'Pamatuj si krajní hodnoty',steps:[
      'Vlož {{if}} s porovnáním stred < nejtmavsi a dovnitř přiřazení nejtmavsi = stred.',
      'Pod něj dej druhé {{if}} s porovnáním stred > nejsvetlejsi a přiřazením nejsvetlejsi = stred.',
      'Obě podmínky zůstávají vedle sebe. Pod ně připoj čekání 0.05 sekundy.',
    ],why:'Takto se hledá nejmenší a největší hodnota v každé řadě měření. Nové číslo se uloží, jen když překoná to dosavadní.'},
    {start:'auto.stop',title:'Spočítej hranici',steps:[
      'Pod smyčku připoj {{car_stop}} a přiřazení hranice.',
      'Vpravo vlož {{from:math}} dělení. Nahoru dej součet nejtmavsi + nejsvetlejsi, dolů číslo 2.',
      'Přidej dva výpisy podle vzoru. První ukáže obě krajní hodnoty, druhý hranici.',
    ],why:'Průměr leží uprostřed mezi čárou a podlahou. Odchylka čidla tak nezpůsobí omyl na žádnou stranu.',
    tryIt:'Co program vypíše, když auto čáru vůbec nepřejede?',answer:'Čára i podlaha vyjdou skoro stejně, asi 1400. Taková hranice nic nerozliší a měření je potřeba zopakovat.'},
  ],
  18:[
    {start:'from picarx',title:'Připrav auto, zvuk a kameru',steps:[
      'Vlož importy Picarx z picarx, Music z picarx.music, sleep z time a Vilib z vilib.',
      '{{in:parts}} vytvoř auto a pod něj {{car_music}} se jménem hudba.',
    ],why:'Kamera chodce najde, auto zastaví a reproduktor zatroubí. Každou část řídí jiná knihovna.'},
    {start:'Vilib.camera_start',title:'Zapni hledání tváří',steps:[
      'Do main vlož z nabídky {{menu:camera}} {{car_start:kameru}} s volbami ne a ne.',
      'Přidej {{car_display:ne|ano}}.',
      'Z nabídky {{menu:recognition}} připoj {{car_face:zapni}}.',
    ],why:'Obraz na webu ti pomůže zjistit, co kamera opravdu vidí. V simulaci ho ukazuje panel Auto.'},
    {start:'while True',title:'Odhadni vzdálenost chodce',steps:[
      'Vlož {{forever}} a do něj přiřazení sirka.',
      'Vpravo dej {{from:recognition}} {{car_detected}} a vyber „tvář · šířka“.',
    ],why:'Bližší tvář zabere v obrazu víc místa. Když kamera žádnou nenajde, šířka je 0.'},
    {start:'if sirka',title:'Zastav a zatrub',steps:[
      'Vlož {{if}} s porovnáním sirka > 120.',
      'Dovnitř dej {{car_stop}} a {{print}} s textem "Chodec!".',
      'Připoj {{car_sound}} s hlasitostí 60 a ponech soubor car-double-horn.wav.',
    ],why:'Nejdřív se zastaví, potom troubí. Přehrání zvuku program na chvíli zdrží, a kdyby bylo první, auto by mezitím jelo dál.'},
    {start:'else:',title:'Jinak pokračuj',steps:[
      'Přidej větev {{else}} s jízdou vpřed rychlostí 10.',
      'Pod celou podmínku, stále ve smyčce, připoj čekání 0.1 sekundy.',
    ],why:'Jakmile chodec odejde ze záběru, šířka klesne na nulu a auto se samo rozjede.',
    tryIt:'Přetáhni v panelu Auto tvář stranou. Zastaví auto před zdí?',answer:'Nezastaví, program hlídá jen tváře. Doplň podmínku se vzdáleností z projektu Zastav před zdí.'},
  ],
  19:[
    {start:'from picarx',title:'Připrav auto a kameru',steps:[
      'Vlož importy Picarx z knihovny picarx, sleep z time a Vilib z vilib.',
      '{{in:parts}} vytvoř auto.',
    ],why:'Rozpoznání značek obstará knihovna vilib. Ty rozhodneš, co má auto při každé z nich udělat.'},
    {start:'Vilib.camera_start',title:'Zapni hledání značek',steps:[
      'Do main vlož z nabídky {{menu:camera}} {{car_start:kameru}} s volbami ne a ne.',
      'Přidej {{car_display:ne|ano}}.',
      'Z nabídky {{menu:recognition}} připoj {{car_traffic:zapni}}.',
    ],why:'Kamera zná čtyři značky. Jejich názvy jsou anglicky, stop, left, right a forward.'},
    {start:'while True',title:'Čti značku a jeď rovně',steps:[
      'Vlož {{forever}} a do něj přiřazení znacka s výsledkem kamery „značka · název“.',
      'Přidej přiřazení sirka s výsledkem „značka · šířka“.',
      'Pod ně připoj natočení kol na 0 a jízdu vpřed rychlostí 10.',
    ],why:'Název řekne, co značka znamená, šířka jak je blízko. Bez značky auto prostě jede rovně.'},
    {start:'if sirka',title:'Zareaguj až zblízka',steps:[
      'Vlož {{if}} s porovnáním sirka > 150 a dovnitř {{print}} s hodnotou znacka.',
      'Pod výpis, stále uvnitř, vlož druhé {{if}} s porovnáním znacka == "stop" a do něj {{break}}.',
      'Přidej {{elif}} pro "left" s natočením −30 a čekáním 1 sekundu.',
      'Přidej {{elif}} pro "right" s natočením 30 a čekáním 1 sekundu.',
    ],why:'Vnější podmínka hlídá vzdálenost, vnitřní druh značky. Kdyby auto zatočilo hned, jak značku uvidí, minulo by správné místo.'},
    {start:'sleep(0.05)',title:'Dokonči smyčku',steps:[
      'Pod vnější podmínku, stále ve smyčce, vlož čekání 0.05 sekundy.',
      'Pod smyčku připoj {{car_stop}}.',
    ],why:'Po značce stop smyčka skončí a program přejde rovnou k zastavení.',
    tryIt:'Vyměň v panelu Auto první značku za „vpravo“. Kam auto dojede?',answer:'Zatočí na opačnou stranu a další značky mine. Trasu teď určují značky, ne program.'},
  ],
  20:[
    {start:'from picarx',title:'Připrav auto, klávesy a kameru',steps:[
      'Vlož importy Picarx z picarx, readkey z readchar, sleep z time a Vilib z vilib.',
      '{{in:parts}} vytvoř auto.',
      'Do Počátečních proměnných vlož přiřazení pocet = 0.',
    ],why:'Proměnná pocet bude číslovat fotky, aby se navzájem nepřepisovaly.'},
    {start:'def popojed',title:'Vytvoř krátký pohyb',steps:[
      'Do části {{area:functions}} vlož {{def}}, napiš popojed a do parametrů uhel.',
      'Dovnitř dej natočení kol a do políčka vlož uhel {{from:ownNames}}.',
      'Přidej jízdu vpřed rychlostí 30, čekání 0.3 sekundy a {{car_stop}}.',
    ],why:'Všechny směry se liší jen úhlem. Parametr dovolí použít stejnou funkci pro každý z nich.'},
    {start:'Vilib.camera_start',title:'Spusť kameru a nápovědu',steps:[
      'Do main vlož {{car_start:kameru}} s volbami ne a ne.',
      'Přidej {{car_display:ne|ano}}.',
      'Připoj {{print}} s textem "W vpřed, A vlevo, D vpravo, F fotka, K konec".',
    ],why:'Podle obrazu na webu můžeš auto řídit, i když na něj nevidíš.'},
    {start:'while True',title:'Řiď klávesami',steps:[
      'Vlož {{forever}} a do něj přiřazení klavesa. Vpravo dej {{car_lower}} a do nich {{car_key}}.',
      'Přidej {{if}} s porovnáním klavesa == {{car_keyName:w}} a dovnitř příkaz popojed s číslem 0.',
      'Dvě větve {{elif}} pro "a" a "d" zavolají popojed s čísly −30 a 30.',
      'Větev pro "f" zvýší pocet o 1. Pod to vlož {{car_photo}} se složeným názvem podle vzoru.',
      'Poslední {{elif}} pro "k" ukončí smyčku.',
    ],why:'Název fotky vzniká spojením textu "fotka_" a čísla. Číslo se musí nejdřív převést na text pomocí str, jinak by je Python nespojil.',
    tryIt:'Po dvou fotkách program ukončíš a spustíš znovu. Co se stane s původní fotkou 1?',answer:'Přepíše se, protože počítání začíná znovu od nuly. Pomůže přidat do názvu čas jako v projektu Natoč jízdu.'},
  ],
  21:[
    {start:'from picarx',title:'Připrav auto a paměť směru',steps:[
      'Vlož importy Picarx z knihovny picarx a sleep z knihovny time.',
      '{{in:parts}} vytvoř auto.',
      'Do Počátečních proměnných vlož přiřazení smer = 0.',
      'Do main dej {{car_lineRef}} s hodnotou [1000, 1000, 1000].',
    ],why:'Když auto čáru ztratí, čidla mu neřeknou nic. Pomůže jen to, co si pamatuje z předchozí chvíle.'},
    {start:'while True',title:'Změř polohu čáry',steps:[
      'Vlož {{forever}} a do něj přiřazení data s hodnotou {{car_gray}}.',
      'Pod něj dej přiřazení cara s hodnotou {{car_line}} data.',
    ],why:'Seznam cara má tři položky. Jednička říká, které čidlo čáru vidí.'},
    {start:'if cara ==',title:'Po ztrátě čáry couvni',steps:[
      'Vlož {{if}} s porovnáním. Vlevo dej cara, vpravo hodnotu „{{word:list}}“ se třemi nulami.',
      'Dovnitř vlož natočení kol s opačným znaménkem proměnné smer. Blok pro obrácení znaménka najdeš {{in:math}}.',
      'Připoj {{car_backward}} 5.',
    ],why:'Tři nuly znamenají, že čáru nevidí žádné čidlo. Auto couvá s koly natočenými opačně, takže se příď stočí zpět k čáře.'},
    {start:'else:',title:'Na čáře si pamatuj směr',steps:[
      'Přidej větev {{else}} a do ní druhé {{if}} s porovnáním položky 0 seznamu cara a čísla 1.',
      'Do něj dej přiřazení smer = -30, do větve {{elif}} pro položku 2 přiřazení smer = 30.',
      'Do vnitřní větve {{else}} vlož přiřazení smer = 0.',
      'Pod vnitřní podmínku připoj natočení kol na smer a jízdu vpřed rychlostí 5.',
      'Na konec smyčky, mimo obě podmínky, dej čekání 0.02 sekundy.',
    ],why:'Proměnná smer dělá dvě věci. Teď natočí kola a zároveň zůstane v paměti pro chvíli, kdy čára zmizí.',
    tryIt:'V čem je tento program lepší než projekt Sleduj čáru?',answer:'Po ztrátě čáry nejede naslepo dál, ale vrátí se a zkusí zatáčku znovu. Zvládne proto i ostřejší zatáčky.'},
  ],
  22:[
    {start:'from picarx',title:'Připrav auto a místo pro text',steps:[
      'Vlož importy Picarx z knihovny picarx, sleep z time a Vilib z vilib.',
      '{{in:parts}} vytvoř auto.',
      'Do Počátečních proměnných vlož přiřazení text = "None".',
    ],why:'Dokud kamera žádný kód nevidí, vrací text "None". Stejnou hodnotou proto začínáš.'},
    {start:'def proved',title:'Nauč auto jeden povel',steps:[
      'Do části {{area:functions}} vlož {{def}}, napiš proved a do parametrů povel.',
      'Dovnitř dej {{if}} s porovnáním povel == "vlevo" a natočením kol na −30.',
      'Přidej {{elif}} pro "vpravo" s natočením 30.',
    ],why:'Funkce dostane jedno slovo a převede ho na natočení kol.'},
    {start:'else:',title:'Doplň jízdu',steps:[
      'Přidej větev {{else}} s natočením kol na 0.',
      'Pod podmínku, stále ve funkci, připoj jízdu vpřed rychlostí 20, čekání 0.8 sekundy a {{car_stop}}.',
    ],why:'Každé jiné slovo znamená jízdu rovně. Samotná jízda je pro všechny povely stejná, proto stojí až za podmínkou.'},
    {start:'Vilib.camera_start',title:'Čekej na QR kód',steps:[
      'Do main vlož {{car_start:kameru}} s volbami ne a ne a pod ni {{car_qr:zapni}}.',
      'Připoj {{while}} s porovnáním text == "None".',
      'Dovnitř dej přiřazení text s výsledkem kamery „QR kód · text“ a čekání 0.1 sekundy.',
    ],why:'Smyčka se opakuje, dokud kamera kód nepřečte. Potom proměnná obsahuje celou větu s povely.'},
    {start:'for povel',title:'Proveď celý plán',steps:[
      'Pod smyčku vlož {{for:*}} se jménem povel.',
      'Vpravo dej z nabídky {{menu:text}} {{words}} s hodnotou text.',
      'Dovnitř vlož {{print}} s hodnotou povel a příkaz proved, do kterého dáš také povel.',
    ],why:'Rozdělením věty podle mezer vznikne seznam slov. Smyčka je předá funkci jedno po druhém.',
    tryIt:'V panelu Auto vyber QR kód a přepiš jeho text na „vlevo vlevo vlevo vlevo“. Musíš změnit program?',answer:'Nemusíš. Trasa je uložená v kódu, program ji jen čte. Auto teď objede skoro celé kolečko vlevo.'},
  ],
  23:[
    {start:'from picarx',title:'Připrav všechny pomocníky',steps:[
      'Vlož importy Picarx z picarx, EdgeTTS z picarx.tts a choice z random.',
      'Přidej readkey z readchar, sleep z time a Vilib z vilib.',
      '{{in:parts}} vytvoř auto a hlas typu EdgeTTS se jménem hlas.',
    ],why:'Hra spojuje věci z předchozích projektů, řízení klávesami, kameru, řeč a náhodu.'},
    {start:'nazvy =',title:'Připrav barvy a body',steps:[
      'Do Počátečních proměnných vlož přiřazení nazvy s hodnotou {{get}}.',
      'Doplň tři dvojice podle vzoru. Vlevo je anglický název barvy, vpravo české slovo ve čtvrtém pádu.',
      'Pod něj dej přiřazení body = 0.',
    ],why:'Kamera zná jen anglické názvy, auto má ale mluvit česky. Slovník mezi nimi překládá.'},
    {start:'def zadej',title:'Vylosuj úkol',steps:[
      'Do části {{area:functions}} vlož {{def}} se jménem zadej bez parametrů.',
      'Dovnitř dej přiřazení barva. Vpravo vlož {{from:math}} náhodný výběr {{pop}} a do něj seznam tří anglických názvů.',
      '{{from:recognition}} připoj {{car_colorAny}} s hodnotou barva.',
      'Přidej {{car_say}}. Vlož do něj součet textu "Najdi " a položky slovníku nazvy s klíčem barva.',
    ],why:'Nový úkol budeš potřebovat na začátku i po každém bodu. Díky funkci ho napíšeš jen jednou.'},
    {start:'hlas.set_voice',title:'Zahaj hru',steps:[
      'Do main vlož {{car_voicePair}} s volbou Vlasta, čeština a bez internetu Kasandra, čeština.',
      'Připoj {{car_start:kameru}} s volbami ne a ne a {{car_display:ne|ano}}.',
      '{{from:ownCalls}} přidej příkaz zadej.',
    ],why:'Kamera musí běžet dřív, než dostane první barvu k hledání.'},
    {start:'while body',title:'Řiď auto',steps:[
      'Vlož {{while}} s porovnáním body < 3 a dovnitř přiřazení klavesa jako v projektu Řiď auto klávesnicí.',
      'Přidej {{if}} pro "a" s natočením −30, {{elif}} pro "d" s natočením 30 a {{else}} s natočením 0.',
      'Pod ně dej druhé {{if}} pro "s" s jízdou vzad 30 a větví {{else}} s jízdou vpřed 30.',
      'Připoj čekání 0.4 sekundy a {{car_stop}}.',
    ],why:'První podmínka vybírá směr kol, druhá směr jízdy. Protože jsou samostatné, funguje každá zvlášť.'},
    {start:'if Vilib',title:'Počítej nalezené poklady',steps:[
      'Ve smyčce vlož {{if}} s porovnáním výsledku kamery {{car_rgbColor:|· šířka}} > 100.',
      'Dovnitř dej {{increase:body}} 1, {{print}} s textem "Body" a hodnotou body a příkaz zadej.',
      'Pod smyčku připoj {{car_say}} s textem "Máš všechny poklady".',
    ],why:'Široká plocha znamená, že je auto u karty. Po třetím bodu podmínka smyčky přestane platit a hra skončí.',
    tryIt:'Proč někdy dostaneš bod hned při dalším stisku klávesy?',answer:'Náhoda mohla vybrat stejnou barvu znovu a auto u karty ještě stojí. Pomůže losovat, dokud nepadne jiná barva.'},
  ],
  24:[
    {start:'from picarx',title:'Připrav AI, hlas a kameru',steps:[
      'Vlož importy LLM z picarx.llm, EdgeTTS z picarx.tts a MISTRAL_API_KEY ze secret.',
      'Přidej sleep z time a Vilib z vilib.',
      '{{in:parts}} vytvoř {{car_vibe}} se jménem ai a modelem Mistral Small.',
      'Pod ni dej {{car_tts}} typu EdgeTTS se jménem hlas.',
    ],why:'Ne každý jazykový model umí pracovat s obrázkem. Zvolený model to zvládne.'},
    {start:'hlas.set_voice',title:'Nastav hlas a úkol',steps:[
      'Do main vlož {{car_voicePair}} s volbou Vlasta, čeština a bez internetu Kasandra, čeština.',
      'Připoj {{car_instructions}} s textem "Popiš obrázek jednou krátkou českou větou."',
    ],why:'Čím přesnější pokyn dáš, tím použitelnější odpověď dostaneš. Tady určuješ délku, jazyk i úkol.'},
    {start:'Vilib.camera_start',title:'Vyfoť místnost',steps:[
      'Z nabídky {{menu:camera}} vlož {{car_start:kameru}} s volbami ne a ne.',
      'Přidej čekání 2 sekundy.',
      'Připoj {{car_photo}} s názvem "pohled" do složky "/home/pi/Pictures".',
    ],why:'Kamera se po zapnutí chvíli přizpůsobuje světlu. Fotka pořízená hned by mohla být tmavá.'},
    {start:'popis =',title:'Zeptej se na obrázek',steps:[
      'Vlož přiřazení popis a vpravo z nabídky {{menu:ai}} {{car_askImage:*}}.',
      'Otázku nastav "Co vidíš?" a cestu "/home/pi/Pictures/pohled.jpg".',
      'Přidej {{print}} a {{car_say}}, do obou vlož popis {{from:ownNames}}.',
    ],why:'Cesta se skládá ze složky, názvu fotky a přípony .jpg, kterou kamera doplnila sama. Když v ní uděláš překlep, soubor se nenajde.',
    tryIt:'Přesuň v panelu Auto před kameru kočku nebo hrnek a spusť program znovu. Můžeš popisu od skutečné AI vždy věřit?',answer:'Nemůžeš. Model se může splést nebo si věc domyslet. Popis porovnej s fotkou.'},
  ],
  25:[
    {start:'from picarx',title:'Připrav auto, světlo a souběh',steps:[
      'Vlož importy Picarx z picarx, Pin z robot_hat, Thread z threading a sleep z time.',
      '{{in:parts}} vytvoř auto.',
      'Pod něj dej {{car_out}} se jménem svetlo a vyber "LED".',
    ],why:'LED je malé světlo přímo na desce Robot HAT. Výstup na ni posílá zapnuto, nebo vypnuto.'},
    {start:'def blikej',title:'Popiš blikání',steps:[
      'Do části {{area:functions}} vlož {{def}} se jménem blikej bez parametrů a dovnitř {{forever}}.',
      'Do smyčky dej z nabídky {{menu:lights}} {{car_on}} svetlo a čekání 0.2 sekundy.',
      'Přidej {{car_off}} svetlo a další čekání 0.2 sekundy.',
    ],why:'Funkce nikdy neskončí. Kdybys ji zavolal obyčejně, na jízdu by už nedošlo.'},
    {start:'Thread',title:'Spusť blikání souběžně',steps:[
      'Do main vlož z nabídky {{menu:functions}} {{car_thread}}.',
      'V jeho políčku vyber funkci blikej.',
    ],why:'Funkce poběží ve vlastním vlákně a hlavní program hned pokračuje. Vlákno skončí spolu s programem.'},
    {start:'for i',title:'Jezdi tam a zpět',steps:[
      'Pod souběžné spuštění dej {{range:*}} se jménem i a číslem 3.',
      'Dovnitř vlož jízdu vpřed rychlostí 20 a čekání 1 sekundu, potom jízdu vzad rychlostí 20 a další čekání.',
      'Pod smyčku připoj {{car_stop}}.',
    ],why:'Čekání zdrží jen jízdu. Blikání má své vlastní, takže obě činnosti běží vedle sebe.',
    tryIt:'Co by se stalo, kdybys místo souběžného spuštění napsal jen `blikej()`?',answer:'Auto by jen blikalo. Program by zůstal v nekonečné smyčce uvnitř funkce a k jízdě by se nedostal.'},
  ],
  26:[
    {start:'from picarx',title:'Připrav auto, čas a kameru',steps:[
      'Vlož import Picarx z knihovny picarx a pod něj sleep z time. Tlačítkem + k němu přidej strftime.',
      'Třetím importem přidej Vilib z knihovny vilib.',
      '{{in:parts}} vytvoř auto.',
    ],why:'Příkaz strftime převede aktuální čas na text. Využiješ ho v názvu videa.'},
    {start:'Vilib.camera_start',title:'Spusť kameru',steps:[
      'Do main vlož {{car_start:kameru}} s volbami ne a ne.',
      'Přidej {{car_display:ne|ano}}.',
      'Připoj čekání 2 sekundy.',
    ],why:'Kamera potřebuje chvíli na nastavení jasu. Začátek videa by jinak byl tmavý.'},
    {start:'Vilib.rec_video_set["name"]',title:'Pojmenuj video a začni nahrávat',steps:[
      'Z nabídky {{menu:camera}} vlož {{car_recName}} a do políčka z nabídky {{menu:time}} {{car_strftime}} s textem "jizda_%H-%M-%S".',
      'Přidej {{car_recPath}} s textem "/home/pi/Videos".',
      'Připoj {{car_recRun}} a {{car_recStart}}.',
    ],why:'Za %H, %M a %S se doplní hodiny, minuty a sekundy. Každé video má proto jiný název a nepřepíše předchozí.'},
    {start:'auto.forward',title:'Projeď se a ulož záznam',steps:[
      'Vlož jízdu vpřed rychlostí 20, čekání 2 sekundy a {{car_stop}}.',
      'Připoj {{car_recStop}} a {{car_camStop}}.',
    ],why:'Nahrávání běží na pozadí, zatímco auto jede. Soubor se dokončí až příkazem ukonči nahrávání.',
    tryIt:'Jak natočíš video, na kterém se kamera během jízdy rozhlíží?',answer:'Mezi rozjezd a zastavení vlož otočení kamery do strany s krátkým čekáním, například na −40, 40 a zpět na 0.'},
  ],
  27:[
    {start:'from picarx',title:'Připrav importy',steps:[
      'Vlož import Picarx z picarx, LLM z picarx.llm a ActionFlow z picarx.preset_actions.',
      'Přidej EdgeTTS z picarx.tts a VoiceAssistant z picarx.voice_assistant.',
      'Posledním importem vezmi MISTRAL_API_KEY ze secret.',
    ],why:'Asistent skládá hotové části. Každý import přinese jednu z nich, od pohybů po jazykový model.'},
    {start:'auto =',title:'Sestav asistenta',steps:[
      '{{in:parts}} vytvoř auto, {{car_vibe}} se jménem ai a modelem Mistral Small a hlas typu EdgeTTS.',
      'Přidej {{car_flow}} auto a pojmenuj je pohyby.',
      'Vlož {{car_assistant}} se jménem asistent, vyber ai a hlas a zkontroluj ostatní políčka podle vzoru.',
    ],why:'Asistent sám poslouchá, ptá se AI a odpověď přečte. Ty mu určíš jméno, probouzecí větu a pokyny.'},
    {start:'def slysel',title:'Přidej reakce pohybem',steps:[
      'Do části {{area:functions}} vlož {{def}} se jménem slysel a parametrem text. Dovnitř dej {{print}} s textem "Slyším" a hodnotou text.',
      'Připoj z nabídky {{menu:gestures}} {{car_action}} a vyber přemýšlej.',
      'Druhou funkci pojmenuj odpovedel, dej jí parametr text a pohyb přikývni.',
    ],why:'Pohyb se jen zařadí do fronty a předvede se na pozadí. Asistent na něj nemusí čekat.'},
    {start:'hlas.set_voice',title:'Propoj funkce s asistentem',steps:[
      'Do main vlož {{car_voicePair}} s volbou Vlasta, čeština a bez internetu Kasandra, čeština.',
      'Z nabídky {{menu:ai}} přidej {{car_assistantHook}}, vyber vyslechnutá věta a funkci slysel.',
      'Druhou událost nastav na „po odpovědi“ a vlož odpovedel.',
    ],why:'Funkce zadáváš bez závorek. Nespouštíš je, jen říkáš asistentovi, kterou má v dané chvíli zavolat.'},
    {start:'pohyby.start',title:'Spusť rozhovor',steps:[
      'Z nabídky {{menu:gestures}} připoj {{car_start}} a vyber pohyby.',
      'Na konec dej z nabídky {{menu:ai}} {{car_assistantRun}}.',
    ],why:'Asistent běží, dokud program nezastavíš. Příkazy pod ním by se neprovedly, proto je poslední.',
    tryIt:'V simulaci nejdřív napiš „ahoj auto“ a potom otázku. Proč asistent čeká na oslovení?',answer:'Jinak by reagoval na každou větu v místnosti a posílal by ji na internet. Probouzecí věta chrání soukromí i peníze.'},
  ],
}
// Lessons for the own controller stand behind the projects for the pins, so they are found by name.
export const padNotes:Record<string,Chapter[]>={
  'Dvě páčky':[
    {start:'from picarx',title:'Připrav auto, kameru a ovladač',steps:[
      'Vlož importy Picarx z picarx, sleep z time, Vilib z vilib a SunFounderController ze sunfounder_controller.',
      '{{in:parts}} vytvoř auto a pod něj {{car_remote}} se jménem ovladac.',
      'Otevři záložku Ovladač. Páčky jizda a pohled už na ploše jsou.',
    ],why:'Program čte prvky podle jména. Jméno pod páčkou v záložce Ovladač a text v bloku musí být stejné.'},
    {start:'Vilib.camera_start',title:'Spusť kameru a spojení',steps:[
      'Do main vlož {{car_start:kameru}} s volbami ne a ne a {{car_display:ne|ano}}.',
      'Z nabídky {{menu:wifiPad}} přidej {{car_remoteName}} s textem "PiCar-X".',
      'Z nabídky {{menu:wifiPad}} připoj {{car_start}} a vyber ovladac.',
    ],why:'Obraz se posílá zvlášť, proto ho musíš zapnout pro web. Teprve potom ho ukáže dlaždice Kamera na ovladači.'},
    {start:'while True',title:'Přečti obě páčky',steps:[
      'Vlož {{forever}} a do něj přiřazení jizda. Vpravo dej {{car_remoteGet}} a vyber jizda.',
      'Stejně vytvoř proměnnou pohled z prvku pohled.',
      'Přidej {{if}} a do podmínky {{from:conditions}} „{{word:and}}“ s oběma proměnnými.',
    ],why:'Každá páčka má vlastní jméno i vlastní proměnnou. Dokud se ovladač nepřipojí, je v obou None a podmínka auto nepustí dál.'},
    {start:'auto.set_dir_servo_angle',title:'Levá páčka řídí jízdu',steps:[
      'Do podmínky vlož {{car_steer}}. Do pole dej násobení položky jizda s číslem 0 a čísla 0.3.',
      'Pod něj připoj {{car_forward}} a vlož položku jizda s číslem 1.',
    ],why:'Položka 0 je pohyb do stran, položka 1 nahoru a dolů. Obě mají rozsah −100 až 100, kola se natočí nejvýš o 30 stupňů.'},
    {start:'auto.set_cam_pan_angle',title:'Pravá páčka otáčí kameru',steps:[
      'Vlož {{car_pan}} a násob položku pohled s číslem 0 číslem 0.9.',
      'Připoj {{car_tilt}} a násob položku pohled s číslem 1 číslem 0.35.',
    ],why:'Kamera se do strany otočí až o 90 stupňů, dolů jen o 35. Každá osa proto potřebuje jiný převod.',
    tryIt:'Chceš couvat pomaleji než jet vpřed. Které číslo páčky k tomu potřebuješ?',answer:'Položku jizda s číslem 1. Když je záporná, vynásob ji před jízdou například číslem 0.5.'},
    {start:'ovladac.set("dalkomer"',title:'Ukaž vzdálenost řidiči',steps:[
      'Pod podmínku, stále ve smyčce, vlož {{car_remoteSet:*}} a vyber dalkomer.',
      'Do hodnoty dej {{from:carSensors}} {{car_distance}} a připoj čekání 0.05 sekundy.',
      'Spusť simulaci a tlačítkem v rohu zvětši ovladač na celou obrazovku.',
    ],why:'Údaj na ploše má také jméno. Na skutečném autě ho naplní jen program, sám ovladač čidla nečte.'},
  ],
  'Plyn a kříž pro kameru':[
    {start:'from picarx',title:'Připrav auto, kameru a ovladač',steps:[
      'Vlož importy Picarx z picarx, sleep z time, Vilib z vilib a SunFounderController ze sunfounder_controller.',
      '{{in:parts}} vytvoř auto a {{car_remote}} se jménem ovladac.',
      'V Počátečních proměnných nastav otoceni a naklon na 0.',
    ],why:'Proměnné si pamatují, kam se kamera právě dívá. Kříž pohled jen posouvá, sám žádný úhel nezná.'},
    {start:'Vilib.camera_start',title:'Spusť kameru a spojení',steps:[
      'Do main vlož {{car_start:kameru}} s volbami ne a ne a {{car_display:ne|ano}}.',
      'Přidej {{car_remoteName}} s textem "PiCar-X" a z nabídky {{menu:wifiPad}} {{car_start}} pro ovladac.',
    ],why:'Kamera i ovladač se spouštějí jednou, ještě před smyčkou. Uvnitř smyčky by se zapínaly stále znovu.'},
    {start:'while True',title:'Jeď plynem a volantem',steps:[
      'Vlož {{forever}} a do něj přiřazení pohled. Vpravo dej {{car_remoteGet}} a vyber pohled.',
      'Přidej {{if}} s proměnnou pohled v podmínce.',
      'Dovnitř dej {{car_steer}} s násobením {{car_remoteGet}} volant a čísla 0.3.',
      'Připoj {{car_forward}} a vlož do něj {{car_remoteGet}} plyn.',
    ],why:'Plyn a volant vracejí rovnou číslo, nemusíš z nich vybírat položku. Po puštění se samy vrátí na 0 a auto zastaví.'},
    {start:'if pohled == "left"',title:'Otáčej kameru po krocích',steps:[
      'Do stejné podmínky vlož další {{if}} a porovnej pohled s textem "left".',
      'Tlačítkem „+ {{word:branch}}“ přidej tři větve pro "right", "forward" a "backward".',
      'Pro "left" vlož {{decrease:*}} pro otoceni s číslem 3, pro "right" ho o 3 zvyš.',
      'Pro "forward" zvyš naklon o 3, pro "backward" ho o 3 sniž.',
    ],why:'Kříž vrací text se směrem. Dokud šipku držíš, smyčka přidává další tři stupně, a kamera se proto otáčí plynule.'},
    {start:'otoceni = min',title:'Hlídej krajní polohy',steps:[
      'Pod větvení vlož přiřazení otoceni s blokem {{clamp}} {{from:math}} a mezemi −90 a 90.',
      'Stejně omez naklon mezi −35 a 65.',
      'Připoj {{car_pan}} otoceni a {{car_tilt}} naklon.',
    ],why:'Bez omezení by číslo rostlo dál i ve chvíli, kdy kamera už dál nemůže. Zpátky by se pak dlouho nehýbala.',
    tryIt:'Co se změní, když místo 3 přičteš 10?',answer:'Kamera se bude otáčet rychleji, ale po větších skocích. Přesně zamířit bude těžší.'},
    {start:'ovladac.set("dalkomer"',title:'Ukaž vzdálenost řidiči',steps:[
      'Pod vnější podmínku, stále ve smyčce, vlož {{car_remoteSet:*}} a vyber dalkomer.',
      'Do hodnoty dej {{car_distance}} a připoj čekání 0.05 sekundy.',
      'V záložce Ovladač zkus Upravit. Prvky přesuň a přidej si vlastní tlačítko.',
    ],why:'Rozložení patří tobě. Když prvek přejmenuješ, změní se jeho jméno i v programu.'},
  ],
  'Nouzové tlačítko':[
    {start:'from picarx',title:'Připrav auto a společnou proměnnou',steps:[
      'Vlož importy Picarx z picarx, readkey z readchar, Thread z threading a sleep z time.',
      '{{in:parts}} vytvoř auto.',
      'V Počátečních proměnných nastav bezi na True.',
    ],why:'Proměnná bezi je příznak. Dokud je v ní True, auto smí jet. Uvidí ji obě funkce i hlavní program.'},
    {start:'def jezdi',title:'Popiš jízdu',steps:[
      'Do části {{area:functions}} vlož {{def}} se jménem jezdi bez parametrů a dovnitř {{car_steer}} 30.',
      'Pod něj dej {{from:loops}} {{while}} a do podmínky proměnnou bezi.',
      'Do smyčky vlož jízdu vpřed rychlostí 20 a čekání 0.1 sekundy.',
      'Pod smyčku, stále ve funkci, připoj {{car_stop}}.',
    ],why:'Smyčka se před každým kolem podívá na proměnnou bezi. Krátké čekání znamená, že si změny všimne nejpozději za desetinu sekundy. Motory zastaví sama funkce, která je řídí.'},
    {start:'def hlidej',title:'Hlídej klávesu',steps:[
      'Vlož druhou funkci se jménem hlidej a na její začátek {{global:bezi}}. Najdeš ho {{in:functions}} i {{in:variables}}.',
      'Přidej přiřazení klavesa a vpravo {{from:buttons}} {{car_key}}.',
      'Pod něj dej přiřazení bezi = False.',
    ],why:'Funkce u klávesy čeká, jízdu tím ale nezdrží. Blok s globální proměnnou říká, že se má změnit společná hodnota, a ne nová uvnitř funkce.'},
    {start:'print("Libovolná',title:'Spusť obě funkce',steps:[
      'Do main vlož {{print}} s textem "Libovolná klávesa zastaví auto".',
      'Připoj {{car_thread}} a vyber jezdi. Pod něj dej další a vyber hlidej.',
    ],why:'Každá funkce poběží ve vlastním vlákně. Jedna řídí, druhá hlídá a navzájem na sebe nečekají.'},
    {start:'while bezi:',title:'Počkej na zastavení',steps:[
      'Vlož {{while}} s proměnnou bezi a dovnitř čekání 0.1 sekundy.',
      'Pod smyčku připoj čekání 0.5 sekundy a {{print}} s textem "Auto stojí".',
      'Spusť simulaci a po chvíli stiskni libovolnou klávesu.',
    ],why:'Obě vlákna skončí spolu s hlavním programem, proto musí počkat. Půl sekundy navíc dá jízdě čas zastavit motory.',
    tryIt:'Smaž z funkce hlidej blok s globální proměnnou. Zastaví klávesa auto?',answer:'Nezastaví. Funkce si vytvoří vlastní proměnnou bezi a společná zůstane True. Simulaci ukonči červeným čtvercem.'},
  ],
}
