import {withNamesAll} from './names'
// Topics of the wiki that exist only for the car. They have the same shape as those in wikiBasics.
type Principle={id:string,group:string,title:string,text:string,code:string,question:string,answer:string}
type Term={id:string,title:string,text:string,aliases:string[]}
export const carGlossary:Term[]=[]
export const carPrinciples:Principle[]=[]
export const carPrincipleUse:Record<string,string>={}
export const carPrincipleBlocks:Record<string,string>={}
type Topic={id:string,title:string,use:string,blocks:string,code:string,result:string,why:string,question:string,answer:string,terms:string[][]}
function topic(raw:Topic){
  const {id,title,use,blocks,code,result,why,question,answer,terms}=withNamesAll(raw)
  carPrincipleUse[id]=use
  carPrincipleBlocks[id]=blocks
  carPrinciples.push({id,group:'Auto',title,code,question,answer,
    text:'**Co se stane** · '+result+'\n\n**Proč to funguje** · '+why+'\n\n**Související** · '+terms.map(([key,name])=>'[[g:'+key+'|'+name+']]').join(' · ')})
  for(const [key,name,text,...aliases] of terms)carGlossary.push({id:key,title:name,aliases,text:text+'  [[p:'+id+'|'+title+']]'})
}

topic({id:'jizda',title:'Jak auto jede a zatáčí',
  use:'Většina strojů na kolech potřebuje dvě rozhodnutí, jak rychle jet a kam zatočit. Stejně řídíš kolo, auto i vozík ve skladu. Když obě části oddělíš, složíš z nich jakoukoli trasu.',
  blocks:'Příkazy pro motory i natočení kol jsou v nabídce {{menu:drive}}. Čekání mezi nimi najdeš v nabídce {{menu:time}}.',
  code:'from picarx import Picarx\nfrom time import sleep\nauto = Picarx()\nauto.set_dir_servo_angle(20)\nauto.forward(30)\nsleep(1)\nauto.stop()',
  result:'Auto jede sekundu obloukem vpravo a zastaví.',
  why:'Zadní kola pohánějí motory, přední kola natáčí servo. Příkaz jeď vpřed motory jen zapne a program hned pokračuje. Jak dlouho auto pojede, určí až čekání. Natočení kol platí, dokud ho nezměníš.',
  question:'Kam auto pojede s úhlem −20?',answer:'Obloukem vlevo. Záporné úhly zatáčejí vlevo, kladné vpravo a nula znamená rovně.',
  terms:[
    ['rizeni','Řízení','Natočení předních kol od −30 do 30 stupňů. Záporné číslo zatáčí vlevo.'],
    ['servo','Servo','Motor, který se natočí na zadaný úhel a drží ho. Auto má tři, jedno pro kola a dvě pro kameru.'],
    ['kalibrace','Kalibrace','Zjištění a uložení odchylky. Po kalibraci řízení jede auto při nule opravdu rovně.']]})

topic({id:'cidla',title:'Jak auto měří vzdálenost',
  use:'Stroj, který se pohybuje mezi lidmi a věcmi, musí poznat překážku dřív, než do ní narazí. Ultrazvuk používají parkovací senzory i robotické vysavače a v přírodě se jím řídí netopýři.',
  blocks:'Měření je hodnota z nabídky {{menu:carSensors}}. Vlož ho do výpisu, do proměnné nebo rovnou do porovnání.',
  code:'from picarx import Picarx\nfrom time import sleep\nauto = Picarx()\nfor i in range(5):\n    vzdalenost = auto.get_distance()\n    print(vzdalenost, "cm")\n    sleep(0.5)',
  result:'Terminál pětkrát vypíše vzdálenost překážky před autem v centimetrech.',
  why:'Čidlo vyšle neslyšitelný zvuk a změří, kdy se vrátí ozvěna. Každé volání změří vzdálenost znovu, uložená proměnná se sama nemění. Když se ozvěna nevrátí, dostaneš záporné číslo.',
  question:'Proč nestačí změřit vzdálenost jednou před smyčkou?',answer:'Auto se mezitím pohne, ale v proměnné by zůstalo staré číslo.',
  terms:[
    ['ultrazvuk','Ultrazvuk','Zvuk tak vysoký, že ho člověk neslyší. Z doby návratu ozvěny se vypočítá vzdálenost.']]})

topic({id:'podlaha',title:'Jak auto pozná čáru a okraj',
  use:'Vozíky v továrnách a skladech jezdí podle čáry na podlaze, protože je to levné a spolehlivé. Hledání hranice mezi dvěma stavy využiješ u každého čidla, třeba když se má v šeru rozsvítit lampa.',
  blocks:'Odstíny i polohu čáry najdeš v nabídce {{menu:carSensors}}. Jedno číslo ze seznamu vybere blok s hranatými závorkami z nabídky {{menu:variables}}.',
  code:'from picarx import Picarx\nauto = Picarx()\nauto.set_line_reference([1000, 1000, 1000])\nodstiny = auto.get_grayscale_data()\nprint(odstiny)\nprint(auto.get_line_status(odstiny))',
  result:'Nejdřív uvidíš tři odstíny zleva doprava, potom seznam nul a jedniček. Jednička znamená čáru.',
  why:'Pod autem jsou tři čidla. Svítí na podlahu a měří, kolik světla se vrátí. Světlá podlaha dá vysoké číslo, tmavá čára nízké a prázdno za okrajem stolu nejnižší. Hranice leží mezi nimi.',
  question:'Čidla vrátila `[1, 0, 0]`. Kam má auto zatočit?',answer:'Vlevo. Čáru vidí jen levé čidlo, auto se tedy vychýlilo vpravo.',
  terms:[
    ['odstin','Odstín podlahy','Číslo z čidla pod autem. Čím světlejší podlaha, tím vyšší číslo.'],
    ['hranice','Hranice','Číslo, podle kterého program rozliší dva stavy. Zvol ji zhruba uprostřed mezi naměřenými hodnotami.']]})

topic({id:'videni',title:'Jak auto vidí',
  use:'Rozpoznávání obrazu odemyká telefon obličejem, čte poznávací značky a hlídá kvalitu ve výrobě. Program z celého obrazu potřebuje jen pár čísel, například kde věc je a jak je velká.',
  blocks:'Kameru zapneš v nabídce {{menu:camera}}. V nabídce {{menu:recognition}} vybereš, co má hledat, a blokem {{car_detected}} přečteš nález.',
  code:'from vilib import Vilib\nfrom time import sleep\nVilib.camera_start(vflip=False, hflip=False)\nVilib.color_detect("red")\nsleep(1)\nprint(Vilib.detect_obj_parameter["color_n"])\nprint(Vilib.detect_obj_parameter["color_x"], Vilib.detect_obj_parameter["color_w"])\nVilib.camera_close()',
  result:'Program vypíše počet červených ploch a pod ním polohu středu a šířku té největší.',
  why:'Obraz má 640 bodů na šířku a 480 na výšku. Souřadnice x roste zleva doprava, y shora dolů a střed obrazu má x 320. Čím je věc blíž, tím je v obrazu širší. Šířka tak poslouží jako odhad vzdálenosti.',
  question:'Karta má v obrazu x 500. Na které straně od auta je?',answer:'Vpravo, protože 500 je víc než 320.',
  terms:[
    ['detekce','Rozpoznávání obrazu','Hledání barvy, tváře nebo značky v obrazu. Výsledkem je počet, poloha a velikost nálezu.'],
    ['souradnice','Souřadnice v obrazu','Poloha bodu v obrazu. x se měří zleva, y shora, obojí v bodech.'],
    ['snimek','Snímek','Jeden uložený obraz z kamery. Auto ho uloží jako soubor JPG.'],
    ['qr','QR kód','Čtvercový kód, do kterého se dá uložit text. Kamera ho přečte celý najednou.']]})

topic({id:'zvukauta',title:'Zvuky a melodie',
  use:'Zvuk upozorní i toho, kdo se zrovna nedívá. Proto pípá pračka, couvající dodávka i přechod pro chodce. Melodie je navíc pěkný příklad údajů, které program čte po řadě ze seznamu.',
  blocks:'Přehrávač vytvoříš v části {{area:parts}}. Tóny, zvuky a hudbu najdeš v nabídce {{menu:music}}.',
  code:'from picarx.music import Music\nhudba = Music()\nhudba.tempo(120)\nfor nota in ["C4", "E4", "G4"]:\n    hudba.play_tone_for(hudba.note(nota), hudba.beat(1/4))',
  result:'Zazní tři stoupající tóny, každý půl sekundy.',
  why:'Název noty se převede na frekvenci, délka noty na sekundy podle tempa. Program při každém tónu čeká, dokud nedozní.',
  question:'Jak zahraješ stejné tóny dvakrát rychleji?',answer:'Zdvojnásob tempo, tedy `hudba.tempo(240)`.',
  terms:[
    ['tempo','Tempo','Rychlost skladby v dobách za minutu. Při tempu 120 trvá čtvrťová nota půl sekundy.']]})

topic({id:'recauta',title:'Jak auto mluví a poslouchá',
  use:'Mluvené povely používají navigace, telefony i chytré domácnosti. Pomáhají při práci, kdy máš plné ruce, a lidem, kteří nevidí na obrazovku.',
  blocks:'Hlas a poslech vytvoříš v části {{area:parts}}. Příkazy {{car_say}} a {{car_listen}} jsou v nabídce {{menu:sound}}.',
  code:'from picarx.tts import EdgeTTS\nfrom picarx.stt import Vosk\nhlas = EdgeTTS()\nsluch = Vosk(language="cs")\nhlas.set_voice("cs-CZ-VlastaNeural", spare="cs_CZ-kasandra-medium")\nhlas.say("Co mám udělat?")\npovel = sluch.listen(stream=False)\nprint(povel)',
  result:'Auto se zeptá, počká na tvou odpověď a vypíše ji jako text.',
  why:'Mluvení převádí text na zvuk, poslech převádí zvuk na text. S textem pak program pracuje jako s každým jiným. Rozpoznaná věta nemusí přesně odpovídat tomu, co jsi řekl, proto je lepší hledat jen jedno slovo.',
  question:'Proč je podmínka `"stop" in povel` lepší než `povel == "stop"`?',answer:'Zareaguje i na celou větu, například „auto stop prosím“. Porovnání by vyžadovalo jen samotné slovo.',
  terms:[
    ['rozpoznavani','Rozpoznávání řeči','Převod mluvené věty na text. Vosk to zvládne přímo v autě bez internetu.']]})

topic({id:'jazyk',title:'Umělá inteligence v autě',
  use:'Jazykové modely odpovídají na volně položené otázky, shrnují texty a popisují obrázky. Obyčejný program by takovou odpověď musel mít připravenou předem. Je potřeba znát i jejich slabiny, protože si umí věci vymyslet.',
  blocks:'Blok {{car_vibe}} najdeš v části {{area:parts}}. V nabídce {{menu:ai}} jí dáš pokyny a položíš otázku.',
  code:'from picarx.llm import LLM\nfrom secret import MISTRAL_API_KEY\nai = LLM(base_url="https://api.mistral.ai/v1", api_key=MISTRAL_API_KEY, model="mistral-small-latest")\nai.set_instructions("Odpovídej jednou krátkou větou.")\nprint(ai.prompt("Proč je nebe modré?"))',
  result:'Program pošle otázku a vypíše odpověď. V simulaci odpovídá jednoduchá náhrada bez internetu.',
  why:'Vibe je umělá inteligence francouzské firmy Mistral. Model neběží v autě. Otázka odejde na internet ke službě, která podle klíče pozná, kdo ji položil. Model skládá pravděpodobný text, pravdivost si neověřuje. Důležité údaje proto kontroluj jinde.',
  question:'Proč klíč nepatří přímo do programu?',answer:'Kdo program dostane, mohl by klíč použít na tvůj účet. V souboru secret.py zůstane jen v autě. Jak ho připravit, popisuje [[n:klic|návod ke klíči]].',
  terms:[
    ['jazykovy','Jazykový model','Program, který z velkého množství textů odvodil, jak na sebe navazují slova. Zkratka je LLM.'],
    ['klicai','Klíč ke službě','Tajný text, podle kterého služba pozná tvůj účet. Zachází se s ním jako s heslem.']]})

topic({id:'ovladani',title:'Ovládání na dálku',
  use:'Drony, záchranářští roboti i vozítka na Marsu dostávají povely od člověka na dálku. Program v nich převádí povely na pohyb a posílá zpět, co stroj naměřil.',
  blocks:'Ovladač si složíš v záložce Ovladač a blok pro něj je v části {{area:parts}}. Hodnoty prvků čteš {{in:padValues}}, zobrazíš je v nabídce {{menu:wifiPad}}.',
  code:'from sunfounder_controller import SunFounderController\nfrom time import sleep\novladac = SunFounderController()\novladac.start()\nfor i in range(20):\n    print(ovladac.get("K"))\n    sleep(0.5)',
  result:'Deset sekund se vypisuje poloha páčky jako dvě čísla od −100 do 100. Páčkou pohybuj v záložce Ovladač.',
  why:'Každý prvek ovladače má jméno. Program se na jeho hodnotu ptá stále dokola. Dokud se ovladač nepřipojí, dostane None. Jméno si vymyslíš sám, aplikace SunFounder v telefonu zná jen písmena A až Q.',
  question:'Joystick vrátil `[0, 100]`. Co to znamená?',answer:'Páčka je vodorovně uprostřed a svisle úplně nahoře, tedy plný plyn vpřed.',
  terms:[
    ['prvek','Prvek ovladače','Páčka, směrový kříž, plyn, tlačítko nebo údaj na ploše Ovladače. Program ho najde podle jména, například `ovladac.get("plyn")`.'],
    ['joystick','Joystick','Páčka se dvěma osami. Program ji čte jako seznam, první číslo je x a druhé y.']]})

topic({id:'soubeh',title:'Dvě činnosti současně',
  use:'Telefon přehrává hudbu a zároveň stahuje zprávy. Robot má při jízdě blikat, mluvit nebo hlídat čidla. Souběžná funkce dovolí každou činnost napsat zvlášť, takže se nepletou dohromady.',
  blocks:'Funkci připrav v části {{area:functions}}. Blok {{car_thread}} je také v nabídce {{menu:functions}} a napíšeš do něj jen její jméno.',
  code:'from threading import Thread\nfrom time import sleep\ndef tikej():\n    while True:\n        print("tik")\n        sleep(0.5)\nThread(target=tikej, daemon=True).start()\nfor i in range(3):\n    print("jedu", i)\n    sleep(1)',
  result:'Výpisy tik a jedu se střídají, dokud neskončí hlavní program.',
  why:'Funkce tikej běží ve vlastním vlákně. Hlavní program na ni nečeká a pokračuje. Každá nekonečná smyčka ve vlákně musí obsahovat čekání, jinak by ostatním nenechala čas. Jak vlákno ukončit, vysvětluje [[p:konecvlakna|zastavení souběžné funkce]].',
  question:'Proč je v bloku jen tikej bez závorek?',answer:'Závorky by funkci hned spustily a hlavní program by u ní zůstal. Bez nich předáš jen její jméno.',
  terms:[
    ['vlakno','Vlákno','Část programu, která běží souběžně s hlavní částí. Anglicky thread.']]})

topic({id:'konecvlakna',title:'Jak zastavit souběžnou funkci',
  use:'Každý stroj ve výrobě má nouzové tlačítko, které funguje kdykoli. V programu ho může hlídat jedna souběžná funkce, zatímco druhá řídí auto.',
  blocks:'Do části {{area:variables}} dej přiřazení bezi = True. Smyčku {{while}} najdeš v nabídce {{menu:loops}}. Blok {{global:bezi}} je v nabídkách {{menu:functions}} a {{menu:variables}} a patří na začátek funkce, která hodnotu mění.',
  code:'from threading import Thread\nfrom time import sleep\nbezi = True\ndef tikej():\n    while bezi:\n        print("tik")\n        sleep(0.2)\n    print("Tikání skončilo")\ndef zastav():\n    global bezi\n    sleep(1)\n    bezi = False\nThread(target=tikej, daemon=True).start()\nThread(target=zastav, daemon=True).start()\nwhile bezi:\n    sleep(0.1)\nsleep(0.5)',
  result:'Asi sekundu se vypisuje tik. Potom funkce zastav změní proměnnou a tikání samo skončí.',
  why:'Python nemá příkaz, kterým by jedno vlákno ukončilo druhé. Vlákno by mohlo skončit uprostřed práce a nechat třeba běžet motory. Proto mají společnou proměnnou. Jedno ji změní, druhé ji ve smyčce kontroluje a po změně skončí samo. Všimne si jí ale až po čekání, proto mají být čekání krátká. Hlavní program na konci chvíli počká, protože tato vlákna skončí spolu s ním.',
  question:'Co se stane, když z funkce zastav smažeš `global bezi`?',answer:'Tikání neskončí. Funkce si vytvoří vlastní proměnnou bezi a společná zůstane True.',
  terms:[
    ['priznak','Příznak','Proměnná s hodnotou True, nebo False, kterou si části programu předávají zprávu. Například bezi říká, jestli má práce pokračovat. Anglicky flag.']]})

topic({id:'zkouska',title:'Bezpečná zkouška s autem',
  use:'Program v simulaci nic nerozbije, skutečné auto ano. Stejný postup používají technici ve výrobě. Stroj nejdřív zkoušejí bez nákladu, potom pomalu a vždy mají po ruce vypínač.',
  blocks:'Blok {{car_stop}} najdeš v nabídce {{menu:drive}}. Dej ho na konec každého programu, který auto rozjíždí.',
  code:'from picarx import Picarx\nfrom robot_hat import get_battery_voltage\nfrom time import sleep\nauto = Picarx()\nprint(get_battery_voltage(), "V")\nauto.forward(10)\nsleep(0.5)\nauto.stop()',
  result:'Program vypíše napětí baterie, kola se půl sekundy točí a zastaví.',
  why:'Nejdřív auto podlož, aby se kola nedotýkala stolu. Zkontroluj směr kol, řízení a baterii. Potom ho polož na zem, kde má volné místo. Zastavit ho můžeš červeným čtvercem v aplikaci nebo vypínačem na autě.',
  question:'Program skončil, ale auto jede dál. Co mu chybí?',answer:'Příkaz zastav. Konec programu motory sám vypnout nemusí.',
  terms:[
    ['volnobeh','Dojezd','Dráha, kterou auto ujede od povelu zastav do úplného zastavení. Roste s rychlostí.']]})
// Inflected forms for links in the texts, see wikiForms.
export const carForms:Record<string,string>={
  servo:'serva, servem, serv',
  kalibrace:'kalibraci, kalibrací',
  ultrazvuk:'ultrazvuku, ultrazvukem',
  hranice:'hranici, hranicí',
  snimek:'snímku, snímkem, snímky, snímků',
  qr:'QR kódu, QR kódem, QR kódy, QR kódů',
  tempo:'tempa, tempem',
  jazykovy:'jazykového modelu, jazykovému modelu, jazykové modely, jazykových modelů',
  joystick:'joysticku, joystickem',
  vlakno:'vlákna, vlákně, vláknem, vláken',
  priznak:'příznaku, příznakem, příznaky, příznaků',
}
