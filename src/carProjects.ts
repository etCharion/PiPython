import type { Project } from './model'
import type { World } from './carWorld'
import { emptySetup, type CarSetup } from './carSetup'
type Sample = { name: string, goal: string, tags: string[], code: string, world?: Partial<World>, setup?: Partial<CarSetup> }
export const carSamples: Sample[] = [
  { name: 'Rozjeď auto', goal: 'Popojeď vpřed, zatoč a zastav', tags: ['Začátečnický'], code: `from picarx import Picarx
from time import sleep
auto = Picarx()
auto.set_dir_servo_angle(0)
auto.forward(30)
sleep(1)
auto.set_dir_servo_angle(25)
sleep(1)
auto.stop()
auto.set_dir_servo_angle(0)` },
  { name: 'Vyhni se překážce', goal: 'Měř vzdálenost a před překážkou couvni', tags: ['Začátečnický'], code: `from picarx import Picarx
from time import sleep
auto = Picarx()
while True:
    vzdalenost = auto.get_distance()
    print(vzdalenost)
    if vzdalenost > 40 or vzdalenost < 0:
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
  { name: 'Sleduj čáru', goal: 'Podle tří čidel zatáčej tak, aby auto neztratilo čáru', tags: ['Mírně pokročilý'], code: `from picarx import Picarx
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
  { name: 'Nespadni ze stolu', goal: 'Poznej okraj stolu a včas couvni', tags: ['Mírně pokročilý'], code: `from picarx import Picarx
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
  { name: 'Řiď auto klávesnicí', goal: 'Klávesy W, A, S a D ovládají jízdu', tags: ['Mírně pokročilý'], code: `from picarx import Picarx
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
  { name: 'Otoč kameru za tváří', goal: 'Najdi tvář a drž ji uprostřed obrazu', tags: ['Mírně pokročilý'], code: `from picarx import Picarx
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
  { name: 'Jeď za červenou', goal: 'Najdi červenou kartu a dojeď k ní', tags: ['Těžký'], code: `from picarx import Picarx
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
  { name: 'Poslouchej povely', goal: 'Řekni autu vpřed, vzad nebo konec', tags: ['Mírně pokročilý'], code: `from picarx import Picarx
from time import sleep
from picarx.stt import Vosk
from picarx.tts import Piper
auto = Picarx()
hlas = Piper()
hlas.set_model("cs_CZ-jirka-medium")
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
  { name: 'Povídej si s umělou inteligencí', goal: 'Pošli otázku jazykovému modelu a přečti odpověď', tags: ['Těžký'], code: `from picarx.llm import OpenAI
from picarx.tts import Piper
from secret import OPENAI_API_KEY
ai = OpenAI(api_key=OPENAI_API_KEY, model="gpt-4o-mini")
hlas = Piper()
hlas.set_model("cs_CZ-jirka-medium")
ai.set_instructions("Jsi malé auto. Odpovídej česky a krátce.")
while True:
    otazka = input("Zeptej se: ")
    if otazka == "konec":
        break
    odpoved = ai.prompt(otazka)
    print(odpoved)
    hlas.say(odpoved)`, setup: { replies: [{ when: 'jak se máš', say: 'Mám nabitou baterii a chci jezdit.' }] } },
  { name: 'Ovládej auto telefonem', goal: 'Joystick v poli K řídí jízdu a zatáčení', tags: ['Těžký'], code: `from picarx import Picarx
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
]
export function carExample(index = -1): Project {
  const s = carSamples[index], base = emptySetup()
  return {
    platform: 'picar', name: s?.name || 'Prázdný projekt', code: s?.code || '', circuit: { parts: [], wires: [] },
    car: { ...base, ...structuredClone(s?.setup || {}), world: { ...base.world, ...structuredClone(s?.world || {}) } },
  }
}
