import type { Project } from './model'
import type { World } from './carWorld'
import { emptySetup, type CarSetup } from './carSetup'
import { levels } from './ProjectChoices'
import { piSamples } from './piProjects'
import { piPowerSamples } from './piPowerProjects'
import { layoutPad, layouts } from './padLayouts'
import type { Circuit } from './model'
type Sample = { name: string, goal: string, level: number, about: string[], terms: string, real: string, code: string, world?: Partial<World>, setup?: Partial<CarSetup>, circuit?: Circuit, wiring?: number }
// The same program and tiles as the ready layout in the tab of the controller.
const driven = (id: string) => ({ code: layouts.find(l => l.id === id)!.code, setup: { pad: layoutPad(id) } })
// A saved project remembers its lesson by the position in this list. Add new samples only at the end,
// after the first release also the projects for the pins: a new one between them would move the last lessons.
export const carSamples: Sample[] = [
  { name: 'Rozjeď auto', goal: 'Popojeď vpřed, zatoč a zastav', level: 0, about: ['Jízda'], terms: 'import objekt poradi rizeni', real: 'Auto podlož, ať se kola nedotýkají stolu, a ověř směr jízdy. Teprve potom ho polož na zem a nech mu aspoň metr místa.', code: `from picarx import Picarx
from time import sleep
auto = Picarx()
auto.set_dir_servo_angle(0)
auto.forward(30)
sleep(1)
auto.set_dir_servo_angle(25)
sleep(1)
auto.stop()
auto.set_dir_servo_angle(0)` },
  { name: 'Vyhni se překážce', goal: 'Měř vzdálenost a před překážkou couvni', level: 1, about: ['Čidla'], terms: 'smycka podminka vetev ultrazvuk', real: 'Ultrazvuk hůř vidí měkké látky, tenké nohy židlí a šikmé stěny. Když se ozvěna nevrátí, třeba ve velké prázdné místnosti, auto raději stojí. Zkoušej s krabicí postavenou čelem k autu.', code: `from picarx import Picarx
from time import sleep
auto = Picarx()
while True:
    vzdalenost = auto.get_distance()
    print(vzdalenost)
    if vzdalenost <= 0:
        auto.stop()
    elif vzdalenost > 40:
        auto.set_dir_servo_angle(0)
        auto.forward(30)
    elif vzdalenost > 20:
        auto.set_dir_servo_angle(30)
        auto.forward(20)
    else:
        auto.set_dir_servo_angle(-30)
        auto.backward(30)
        sleep(0.5)
    sleep(0.1)`, world: { items: [{ id: 'a', type: 'wall', x: 190, y: 90, w: 16, h: 60 }, { id: 'b', type: 'wall', x: 110, y: 165, w: 60, h: 14 }] } },
  { name: 'Sleduj čáru', goal: 'Podle tří čidel zatáčej tak, aby auto neztratilo čáru', level: 2, about: ['Čidla'], terms: 'index seznam odstin hranice', real: 'Čísla 1000 nahraď hranicemi, které ti vyjdou v projektu Změř podlahu. Čáru nalep z matné černé pásky.', code: `from picarx import Picarx
from time import sleep
auto = Picarx()
auto.set_line_reference([1000, 1000, 1000])
while True:
    data = auto.get_grayscale_data()
    cara = auto.get_line_status(data)
    if cara[1] == 1:
        auto.set_dir_servo_angle(0)
    elif cara[0] == 1:
        auto.set_dir_servo_angle(-22)
    elif cara[2] == 1:
        auto.set_dir_servo_angle(22)
    auto.forward(5)
    sleep(0.02)`, world: { items: [], track: 'oval', start: { x: 150, y: 35, angle: 0 } } },
  { name: 'Nespadni ze stolu', goal: 'Poznej okraj stolu a včas couvni', level: 2, about: ['Čidla'], terms: 'odstin bool prirazeni promenna', real: 'Začni na zemi s tmavým papírem místo okraje. Na stole měj ruce u auta, čidla vidí okraj jen kousek před koly.', code: `from picarx import Picarx
from time import sleep
auto = Picarx()
zatacka = 0
while True:
    data = auto.get_grayscale_data()
    if auto.get_cliff_status(data):
        print("Okraj!")
        auto.backward(5)
        sleep(0.4)
        zatacka = 40
    elif zatacka > 0:
        zatacka -= 1
        auto.set_dir_servo_angle(30)
        auto.forward(5)
    else:
        auto.set_dir_servo_angle(0)
        auto.forward(5)
    sleep(0.02)`, world: { items: [], edge: 'table' } },
  { name: 'Řiď auto klávesnicí', goal: 'Klávesy W, A, S a D ovládají jízdu', level: 1, about: ['Klávesnice'], terms: 'porovnani vetev metoda vstup', real: 'Klávesy tiskni v aplikaci stejně jako v simulaci. Po každém stisku auto kousek popojede a zastaví.', code: `from picarx import Picarx
from time import sleep
from readchar import readkey
auto = Picarx()
print("W vpřed, S vzad, A vlevo, D vpravo, K konec")
while True:
    klavesa = readkey().lower()
    if klavesa == "w":
        auto.set_dir_servo_angle(0)
        auto.forward(40)
    elif klavesa == "s":
        auto.set_dir_servo_angle(0)
        auto.backward(40)
    elif klavesa == "a":
        auto.set_dir_servo_angle(-30)
        auto.forward(40)
    elif klavesa == "d":
        auto.set_dir_servo_angle(30)
        auto.forward(40)
    elif klavesa == "k":
        break
    sleep(0.3)
    auto.stop()
auto.stop()` },
  { name: 'Otoč kameru za tváří', goal: 'Najdi tvář a drž ji uprostřed obrazu', level: 2, about: ['Kamera'], terms: 'detekce souradnice servo slovnik', real: 'Tvář osvětli zepředu. Pokud se kamera od tváře odvrací, zkontroluj [[n:kalibrace|její kalibraci]] a převrácení obrazu.', code: `from picarx import Picarx
from time import sleep
from vilib import Vilib
auto = Picarx()
uhel = 0
Vilib.camera_start(vflip=False, hflip=False)
Vilib.display(local=False, web=True)
Vilib.face_detect_switch(True)
while True:
    if Vilib.detect_obj_parameter["human_n"] > 0:
        x = Vilib.detect_obj_parameter["human_x"]
        uhel += (x - 320) / 60
        uhel = max(-90, min(90, uhel))
        auto.set_cam_pan_angle(uhel)
    sleep(0.05)`, world: { items: [{ id: 'a', type: 'face', x: 150, y: 125 }] } },
  { name: 'Jeď za červenou', goal: 'Najdi červenou kartu a dojeď k ní', level: 2, about: ['Kamera'], terms: 'detekce souradnice slovnik logika', real: 'Barvu hledej za stálého světla. Červené oblečení nebo nábytek v pozadí auto splete.', code: `from picarx import Picarx
from time import sleep
from vilib import Vilib
auto = Picarx()
Vilib.camera_start(vflip=False, hflip=False)
Vilib.display(local=False, web=True)
Vilib.color_detect("red")
while True:
    if Vilib.detect_obj_parameter["color_n"] > 0 and Vilib.detect_obj_parameter["color_w"] < 220:
        x = Vilib.detect_obj_parameter["color_x"]
        auto.set_dir_servo_angle((x - 320) / 10)
        auto.forward(20)
    else:
        auto.stop()
    sleep(0.05)`, world: { items: [{ id: 'a', type: 'color', x: 220, y: 65, value: 'red' }] } },
  { name: 'Poslouchej povely', goal: 'Řekni autu vpřed, vzad nebo konec', level: 2, about: ['Řeč'], terms: 'rozpoznavani metoda text vetev', real: 'Český balíček pro Vosk se při prvním spuštění stáhne z internetu. Mluv z jednoho metru, hluk motorů rozpoznávání zhoršuje. Samotné „vzad“ občas přeslechne, spolehlivější je „jeď vzad“.', code: `from picarx import Picarx
from time import sleep
from picarx.stt import Vosk
from picarx.tts import EdgeTTS
auto = Picarx()
hlas = EdgeTTS()
hlas.set_voice("cs-CZ-VlastaNeural", spare="cs_CZ-kasandra-medium")
sluch = Vosk(language="cs")
hlas.say("Poslouchám tvé povely")
while True:
    povel = sluch.listen(stream=False)
    print(povel)
    if "vpřed" in povel:
        auto.forward(30)
    elif "vzad" in povel:
        auto.backward(30)
    elif "konec" in povel:
        break
    sleep(1)
    auto.stop()
hlas.say("Končím")` },
  { name: 'Povídej si s umělou inteligencí', goal: 'Pošli otázku AI Vibe od Mistralu a přečti odpověď', level: 2, about: ['Umělá inteligence'], terms: 'jazykovy klicai smycka text', real: 'Klíč MISTRAL_API_KEY patří do souboru secret.py v autě, postup je v návodu [[n:klic|Klíč pro AI Vibe]]. Za dotazy služba účtuje peníze a otázky odesílá na internet, nepiš do nich osobní údaje.', code: `from picarx.llm import LLM
from picarx.tts import EdgeTTS
from secret import MISTRAL_API_KEY
ai = LLM(base_url="https://api.mistral.ai/v1", api_key=MISTRAL_API_KEY, model="mistral-small-latest")
hlas = EdgeTTS()
hlas.set_voice("cs-CZ-VlastaNeural", spare="cs_CZ-kasandra-medium")
ai.set_instructions("Jsi malé auto. Odpovídej česky a krátce.")
while True:
    otazka = input("Zeptej se: ")
    if otazka == "konec":
        break
    odpoved = ai.prompt(otazka)
    print(odpoved)
    hlas.say(odpoved)`, setup: { replies: [{ when: 'jak se máš', say: 'Mám nabitou baterii a chci jezdit.' }] } },
  { name: 'Ovládej auto telefonem', goal: 'Joystick v poli K řídí jízdu a zatáčení', level: 2, about: ['Dálkové ovládání'], terms: 'joystick index podminka smycka', real: 'Telefon i auto musí být ve stejné síti. V aplikaci SunFounder Controller přidej do pole K joystick a do pole D ukazatel. Instalaci popisuje [[n:telefon|návod k ovladači]].', code: `from picarx import Picarx
from time import sleep
from sunfounder_controller import SunFounderController
auto = Picarx()
ovladac = SunFounderController()
ovladac.set_name("PiCar-X")
ovladac.start()
while True:
    paka = ovladac.get("K")
    if paka:
        auto.set_dir_servo_angle(paka[0] * 0.3)
        auto.forward(paka[1])
    ovladac.set("D", auto.get_distance())
    sleep(0.05)` },
  { name: 'Ahoj, auto', goal: 'Pozdrav z programu a zjisti napětí baterie', level: 0, about: ['Začínáme'], terms: 'program terminal promenna knihovna', real: 'Pod 7 V baterie nabij. Slabá baterie se pozná i tak, že se auto při rozjezdu samo restartuje.', code: `from robot_hat import get_battery_voltage
napeti = get_battery_voltage()
print("Ahoj, auto!")
print("Baterie", napeti, "V")` },
  { name: 'Zrychluj postupně', goal: 'Měň rychlost pomocí proměnné ve smyčce', level: 0, about: ['Jízda'], terms: 'promenna smycka pruchod range', real: 'Nech před autem aspoň dva metry volného místa. I nejmenší rychlost roztočí motor na polovinu výkonu, rozdíly proto nejsou velké.', code: `from picarx import Picarx
from time import sleep
auto = Picarx()
rychlost = 0
for i in range(5):
    rychlost += 20
    print("Rychlost", rychlost)
    auto.forward(rychlost)
    sleep(0.5)
auto.stop()` },
  { name: 'Jeď do čtverce', goal: 'Zopakuj rovinku a zatáčku čtyřikrát', level: 0, about: ['Jízda'], terms: 'smycka range promenna rizeni', real: 'Čas zatáčky závisí na podlaze i na baterii. Měň číslo po desetině sekundy, dokud auto neskončí u začátku.', code: `from picarx import Picarx
from time import sleep
auto = Picarx()
zatacka = 0.9
for i in range(4):
    auto.set_dir_servo_angle(0)
    auto.forward(30)
    sleep(1)
    auto.set_dir_servo_angle(30)
    sleep(zatacka)
auto.stop()
auto.set_dir_servo_angle(0)`, world: { items: [], start: { x: 120, y: 60, angle: 0 } } },
  { name: 'Zastav před zdí', goal: 'Jeď, dokud je před autem volno', level: 0, about: ['Čidla'], terms: 'ultrazvuk smycka podminka porovnani', real: 'Poprvé zkoušej s měkkou krabicí. Auto po povelu zastav ještě kousek dojede, proto nech hranici aspoň 30 cm. Číslo −1 znamená, že čidlo nic nevidí, a auto pak nevyjede.', code: `from picarx import Picarx
from time import sleep
auto = Picarx()
while auto.get_distance() > 30:
    auto.forward(30)
    sleep(0.05)
auto.stop()
print("Stojím", auto.get_distance(), "cm před zdí")`, world: { items: [{ id: 'a', type: 'wall', x: 235, y: 100, w: 14, h: 60 }] } },
  { name: 'Přikývni a zavrť hlavou', goal: 'Vytvoř dvě vlastní funkce pro pohyb kamery', level: 1, about: ['Jízda'], terms: 'funkce definice servo smycka', real: 'Kamera se smí naklonit od −35 do 65 stupňů. Když servo bzučí a nehýbe se, narazilo na doraz.', code: `from picarx import Picarx
from time import sleep
auto = Picarx()
def ano():
    for i in range(2):
        auto.set_cam_tilt_angle(20)
        sleep(0.3)
        auto.set_cam_tilt_angle(-10)
        sleep(0.3)
    auto.set_cam_tilt_angle(0)
def ne():
    for i in range(2):
        auto.set_cam_pan_angle(-30)
        sleep(0.3)
        auto.set_cam_pan_angle(30)
        sleep(0.3)
    auto.set_cam_pan_angle(0)
ano()
sleep(1)
ne()` },
  { name: 'Zahraj melodii', goal: 'Projdi seznam not a každou zahraj', level: 1, about: ['Zvuk'], terms: 'seznam smycka frekvence tempo', real: 'Když reproduktor mlčí, zkontroluj hlasitost a projdi návod [[n:zvuk|Reproduktor, český hlas a mikrofon]]. Zesilovač se zapíná skriptem při instalaci.', code: `from picarx.music import Music
hudba = Music()
melodie = ["C4", "D4", "E4", "C4", "C4", "D4", "E4", "C4"]
hudba.tempo(120)
for nota in melodie:
    print(nota)
    hudba.play_tone_for(hudba.note(nota), hudba.beat(1/4))` },
  { name: 'Parkovací senzor', goal: 'Pípej tím rychleji, čím blíž je překážka', level: 1, about: ['Čidla', 'Zvuk'], terms: 'ultrazvuk vyraz podminka frekvence', real: 'Během tónu a pauzy program neměří. Proto auto jede nejpomaleji a zastaví už 20 cm před překážkou.', code: `from picarx import Picarx
from picarx.music import Music
from time import sleep
auto = Picarx()
hudba = Music()
while True:
    vzdalenost = auto.get_distance()
    print(vzdalenost)
    if vzdalenost < 20:
        break
    auto.forward(1)
    hudba.play_tone_for(880, 0.05)
    sleep(vzdalenost / 600)
auto.stop()
hudba.play_tone_for(440, 1)`, world: { items: [{ id: 'a', type: 'wall', x: 235, y: 100, w: 14, h: 60 }] } },
  { name: 'Změř podlahu', goal: 'Najdi hranici mezi podlahou a čárou', level: 1, about: ['Čidla'], terms: 'odstin hranice index kalibrace', real: 'Polož auto před černou pásku a program spusť. Výsledek si zapiš, použiješ ho v projektu Sleduj čáru. Při jiném světle nebo podlaze měř znovu.', code: `from picarx import Picarx
from time import sleep
auto = Picarx()
nejtmavsi = 4095
nejsvetlejsi = 0
auto.forward(1)
for i in range(60):
    odstiny = auto.get_grayscale_data()
    stred = odstiny[1]
    if stred < nejtmavsi:
        nejtmavsi = stred
    if stred > nejsvetlejsi:
        nejsvetlejsi = stred
    sleep(0.05)
auto.stop()
hranice = (nejtmavsi + nejsvetlejsi) / 2
print("Čára", nejtmavsi, "podlaha", nejsvetlejsi)
print("Hranice", hranice)`, world: { items: [], track: 'straight', start: { x: 150, y: 50, angle: 90 } } },
  { name: 'Pozor, chodec', goal: 'Zastav a zatrub, když je tvář blízko', level: 2, about: ['Kamera', 'Zvuk'], terms: 'detekce souradnice slovnik vetev', real: 'Zkoušej s obličejem na obrázku, ne s člověkem před autem. Program není bezpečnostní brzda, tvář z boku nebo ve tmě nenajde.', code: `from picarx import Picarx
from picarx.music import Music
from time import sleep
from vilib import Vilib
auto = Picarx()
hudba = Music()
Vilib.camera_start(vflip=False, hflip=False)
Vilib.display(local=False, web=True)
Vilib.face_detect_switch(True)
while True:
    sirka = Vilib.detect_obj_parameter["human_w"]
    if sirka > 120:
        auto.stop()
        print("Chodec!")
        hudba.sound_play("../sounds/car-double-horn.wav", 60)
    else:
        auto.forward(10)
    sleep(0.1)`, world: { items: [{ id: 'a', type: 'face', x: 200, y: 100 }] } },
  { name: 'Poslechni značky', goal: 'Zatoč a zastav podle dopravních značek', level: 2, about: ['Kamera'], terms: 'detekce text vetev porovnani', real: 'Vytiskni [[n:karty|karty se značkami]] a postav je kolmo k autu do výšky kamery.', code: `from picarx import Picarx
from time import sleep
from vilib import Vilib
auto = Picarx()
Vilib.camera_start(vflip=False, hflip=False)
Vilib.display(local=False, web=True)
Vilib.traffic_detect_switch(True)
while True:
    znacka = Vilib.detect_obj_parameter["traffic_sign_t"]
    sirka = Vilib.detect_obj_parameter["traffic_sign_w"]
    auto.set_dir_servo_angle(0)
    auto.forward(10)
    if sirka > 150:
        print(znacka)
        if znacka == "stop":
            break
        elif znacka == "left":
            auto.set_dir_servo_angle(-30)
            sleep(1)
        elif znacka == "right":
            auto.set_dir_servo_angle(30)
            sleep(1)
    sleep(0.05)
auto.stop()`, world: { items: [{ id: 'a', type: 'sign', x: 165, y: 150, value: 'left' }, { id: 'b', type: 'sign', x: 133, y: 35, value: 'right' }, { id: 'c', type: 'sign', x: 245, y: 66, value: 'stop' }], start: { x: 40, y: 150, angle: 0 } } },
  { name: 'Jeď a foť', goal: 'Řiď auto klávesami a ukládej očíslované fotky', level: 1, about: ['Klávesnice', 'Kamera'], terms: 'funkce parametr text snimek', real: 'Fotky najdeš v autě ve složce /home/pi/Pictures. Foť jen lidi, kteří s tím souhlasí.', code: `from picarx import Picarx
from readchar import readkey
from time import sleep
from vilib import Vilib
auto = Picarx()
pocet = 0
def popojed(uhel):
    auto.set_dir_servo_angle(uhel)
    auto.forward(30)
    sleep(0.3)
    auto.stop()
Vilib.camera_start(vflip=False, hflip=False)
Vilib.display(local=False, web=True)
print("W vpřed, A vlevo, D vpravo, F fotka, K konec")
while True:
    klavesa = readkey().lower()
    if klavesa == "w":
        popojed(0)
    elif klavesa == "a":
        popojed(-30)
    elif klavesa == "d":
        popojed(30)
    elif klavesa == "f":
        pocet += 1
        Vilib.take_photo("fotka_" + str(pocet), "/home/pi/Pictures")
    elif klavesa == "k":
        break` },
  { name: 'Vrať se na čáru', goal: 'Pamatuj si poslední směr a po ztrátě čáry couvni', level: 2, about: ['Čidla'], terms: 'odstin seznam promenna porovnani', real: 'Nejdřív nastav hranici z projektu Změř podlahu. Na lesklé podlaze čidla vidí odlesky a auto čáru ztrácí častěji.', code: `from picarx import Picarx
from time import sleep
auto = Picarx()
smer = 0
auto.set_line_reference([1000, 1000, 1000])
while True:
    data = auto.get_grayscale_data()
    cara = auto.get_line_status(data)
    if cara == [0, 0, 0]:
        auto.set_dir_servo_angle(-smer)
        auto.backward(5)
    else:
        if cara[0] == 1:
            smer = -30
        elif cara[2] == 1:
            smer = 30
        else:
            smer = 0
        auto.set_dir_servo_angle(smer)
        auto.forward(5)
    sleep(0.02)`, world: { items: [], track: 'zigzag', start: { x: 35, y: 150, angle: 0 } } },
  { name: 'Program v QR kódu', goal: 'Přečti povely z QR kódu a proveď je', level: 2, about: ['Kamera'], terms: 'qr funkce seznam smycka', real: 'QR kód s vlastním textem vytvoříš v libovolném generátoru. Vytiskni ho aspoň 8 cm široký a drž ho rovně před kamerou.', code: `from picarx import Picarx
from time import sleep
from vilib import Vilib
auto = Picarx()
text = "None"
def proved(povel):
    if povel == "vlevo":
        auto.set_dir_servo_angle(-30)
    elif povel == "vpravo":
        auto.set_dir_servo_angle(30)
    else:
        auto.set_dir_servo_angle(0)
    auto.forward(20)
    sleep(0.8)
    auto.stop()
Vilib.camera_start(vflip=False, hflip=False)
Vilib.qrcode_detect_switch(True)
while text == "None":
    text = Vilib.detect_obj_parameter["qr_data"]
    sleep(0.1)
for povel in text.split():
    print(povel)
    proved(povel)`, world: { items: [{ id: 'a', type: 'qr', x: 125, y: 75, value: 'vpřed vpravo vpřed vlevo' }] } },
  { name: 'Hledej poklad', goal: 'Najdi s autem tři náhodně zadané barvy', level: 3, about: ['Klávesnice', 'Kamera', 'Řeč'], terms: 'slovnik funkce detekce smycka', real: 'Rozmísti po místnosti červenou, zelenou a modrou kartu. Než začnete soutěžit, ověř, že kamera žádnou z barev nevidí v pozadí.', code: `from picarx import Picarx
from picarx.tts import EdgeTTS
from random import choice
from readchar import readkey
from time import sleep
from vilib import Vilib
auto = Picarx()
hlas = EdgeTTS()
nazvy = {"red": "červenou", "green": "zelenou", "blue": "modrou"}
body = 0
def zadej():
    barva = choice(["red", "green", "blue"])
    Vilib.color_detect(barva)
    hlas.say("Najdi " + nazvy[barva])
hlas.set_voice("cs-CZ-VlastaNeural", spare="cs_CZ-kasandra-medium")
Vilib.camera_start(vflip=False, hflip=False)
Vilib.display(local=False, web=True)
zadej()
while body < 3:
    klavesa = readkey().lower()
    if klavesa == "a":
        auto.set_dir_servo_angle(-30)
    elif klavesa == "d":
        auto.set_dir_servo_angle(30)
    else:
        auto.set_dir_servo_angle(0)
    if klavesa == "s":
        auto.backward(30)
    else:
        auto.forward(30)
    sleep(0.4)
    auto.stop()
    if Vilib.detect_obj_parameter["color_w"] > 100:
        body += 1
        print("Body", body)
        zadej()
hlas.say("Máš všechny poklady")`, world: { items: [{ id: 'a', type: 'color', x: 220, y: 35, value: 'red' }, { id: 'b', type: 'color', x: 260, y: 110, value: 'green' }, { id: 'c', type: 'color', x: 200, y: 170, value: 'blue' }] } },
  { name: 'Popiš, co vidíš', goal: 'Vyfoť místnost a nech ji popsat umělou inteligencí', level: 2, about: ['Kamera', 'Umělá inteligence', 'Řeč'], terms: 'snimek jazykovy klicai promenna', real: 'Fotka se odešle poskytovateli služby na internet. Před spuštěním zkontroluj, že na ní nejsou lidé ani soukromé věci.', code: `from picarx.llm import LLM
from picarx.tts import EdgeTTS
from secret import MISTRAL_API_KEY
from time import sleep
from vilib import Vilib
ai = LLM(base_url="https://api.mistral.ai/v1", api_key=MISTRAL_API_KEY, model="mistral-small-latest")
hlas = EdgeTTS()
hlas.set_voice("cs-CZ-VlastaNeural", spare="cs_CZ-kasandra-medium")
ai.set_instructions("Popiš obrázek jednou krátkou českou větou.")
Vilib.camera_start(vflip=False, hflip=False)
sleep(2)
Vilib.take_photo("pohled", "/home/pi/Pictures")
popis = ai.prompt("Co vidíš?", image_path="/home/pi/Pictures/pohled.jpg")
print(popis)
hlas.say(popis)` },
  { name: 'Blikej za jízdy', goal: 'Spusť dvě činnosti současně', level: 2, about: ['Jízda', 'Robot HAT'], terms: 'vlakno funkce smycka uroven', real: 'Program bliká malou LED přímo na desce Robot HAT. Nic k ní nepřipojuješ.', code: `from picarx import Picarx
from robot_hat import Pin
from threading import Thread
from time import sleep
auto = Picarx()
svetlo = Pin("LED", Pin.OUT)
def blikej():
    while True:
        svetlo.on()
        sleep(0.2)
        svetlo.off()
        sleep(0.2)
Thread(target=blikej, daemon=True).start()
for i in range(3):
    auto.forward(20)
    sleep(1)
    auto.backward(20)
    sleep(1)
auto.stop()` },
  { name: 'Natoč jízdu', goal: 'Nahraj video, které má v názvu čas', level: 1, about: ['Kamera'], terms: 'snimek text metoda poradi', real: 'Video najdeš v autě ve složce /home/pi/Videos. Obraz zároveň ukazuje adresa http://ip-auta:9000/mjpg. Natáčej jen lidi, kteří s tím souhlasí.', code: `from picarx import Picarx
from time import sleep, strftime
from vilib import Vilib
auto = Picarx()
Vilib.camera_start(vflip=False, hflip=False)
Vilib.display(local=False, web=True)
sleep(2)
Vilib.rec_video_set["name"] = strftime("jizda_%H-%M-%S")
Vilib.rec_video_set["path"] = "/home/pi/Videos"
Vilib.rec_video_run()
Vilib.rec_video_start()
auto.forward(20)
sleep(2)
auto.stop()
Vilib.rec_video_stop()
Vilib.camera_close()` },
  { name: 'Hlasový asistent', goal: 'Povídej si s autem, které na tebe reaguje pohybem', level: 3, about: ['Řeč', 'Umělá inteligence'], terms: 'jazykovy rozpoznavani funkce klicai', real: 'Otázky odcházejí na internet a služba je účtuje. Nech kolem auta místo, pohyby hýbou koly i kamerou.', code: `from picarx import Picarx
from picarx.llm import LLM
from picarx.preset_actions import ActionFlow
from picarx.tts import EdgeTTS
from picarx.voice_assistant import VoiceAssistant
from secret import MISTRAL_API_KEY
auto = Picarx()
ai = LLM(base_url="https://api.mistral.ai/v1", api_key=MISTRAL_API_KEY, model="mistral-small-latest")
hlas = EdgeTTS()
pohyby = ActionFlow(auto)
asistent = VoiceAssistant(ai, name="Pie", tts=hlas, stt_language="cs", wake_word=["ahoj auto"], welcome="Ahoj, jsem Pie.", instructions="Odpovídej krátce a česky.", with_image=False)
def slysel(text):
    print("Slyším", text)
    pohyby.add_action("think")
def odpovedel(text):
    pohyby.add_action("nod")
hlas.set_voice("cs-CZ-VlastaNeural", spare="cs_CZ-kasandra-medium")
asistent.on_heard = slysel
asistent.after_think = odpovedel
pohyby.start()
asistent.run()` },
  // Projects for the pins of the Raspberry Pi, their lessons are in piProjects.ts.
  ...piSamples,
  { name: 'Dvě páčky', goal: 'Levou páčkou řiď auto, pravou otáčej kameru', level: 2, about: ['Dálkové ovládání', 'Kamera'], terms: 'prvek joystick index servo', real: 'V záložce Ovladač otevři obrázkem telefonu QR kód a naskenuj ho. Telefon i auto musí být ve stejné síti. První jízdu zkus s autem na podložce, kola ve vzduchu.', ...driven('dve') },
  { name: 'Plyn a kříž pro kameru', goal: 'Řiď auto plynem a volantem, kamerou otáčej po krocích', level: 2, about: ['Dálkové ovládání', 'Kamera'], terms: 'prvek promenna vetev hranice', real: 'Místo telefonu můžeš k počítači připojit gamepad. Spouště ovládají plyn, levá páčka volant a křížek kameru. Zkus to nejdřív s autem na podložce.', ...driven('plyn') },
  ...piPowerSamples,
  { name: 'Nouzové tlačítko', goal: 'Zastav jedoucí auto stiskem klávesy', level: 2, about: ['Jízda', 'Klávesnice'], terms: 'vlakno priznak funkce smycka', real: 'Nejdřív auto podlož, ať se kola nedotýkají stolu, a ověř, že je klávesa zastaví. Funguje jen při spojení s aplikací. Měj proto po ruce i vypínač na autě.', code: `from picarx import Picarx
from readchar import readkey
from threading import Thread
from time import sleep
auto = Picarx()
bezi = True
def jezdi():
    auto.set_dir_servo_angle(30)
    while bezi:
        auto.forward(20)
        sleep(0.1)
    auto.stop()
def hlidej():
    global bezi
    klavesa = readkey()
    bezi = False
print("Libovolná klávesa zastaví auto")
Thread(target=jezdi, daemon=True).start()
Thread(target=hlidej, daemon=True).start()
while bezi:
    sleep(0.1)
sleep(0.5)
print("Auto stojí")`, world: { items: [] } },
]
// The first project of this mode. Raspberry Pi stands before the car.
export const firstCar = carSamples.indexOf(piSamples[0])
// Teaching order. The pins of the Raspberry Pi come first. Driving comes first, then sensors, sound and keys, the camera, speech and AI.
const wired = carSamples.flatMap((s, i) => s.circuit ? [i] : []).sort((a, b) => carSamples[a].level - carSamples[b].level)
const order = [...wired, 10, 0, 11, 12, 13, 14, 15, 16, 1, 17, 4, 20, 26, 2, 3, 21, 5, 6, 18, 19, 22, 25, carSamples.length - 1, 7, 8, 24, 9, firstCar + piSamples.length, firstCar + piSamples.length + 1, 23, 27]
export const carChoices = order.map(index => {
  const { name, goal, level, about, wiring = 0, circuit } = carSamples[index]
  return { index, name, goal, level: levels[level], program: level + 1, wiring, tags: [levels[level], ...(circuit ? [] : ['PiCar-X']), ...about], parts: circuit?.parts.map(p => p.type) || [] }
})
export function carExample(index = -1): Project {
  const s = carSamples[index], base = emptySetup()
  return {
    platform: 'picar', name: s?.name || 'Prázdný projekt', code: s?.code || '', circuit: s?.circuit ? structuredClone(s.circuit) : { parts: [], wires: [] }, lesson: s ? index : undefined,
    car: { ...base, ...structuredClone(s?.setup || {}), world: { ...base.world, ...structuredClone(s?.world || {}) } },
  }
}
