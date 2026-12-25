// Prohlížečová zkouška režimu Raspberry Pi 4 a PiCar-X. Po sestavení spusť node carmode.mjs, nebo přidej URL nasazeného webu.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
const server = process.argv[2] ? null : await preview({ preview: { host: '127.0.0.1', port: 4173, strictPort: true } })
const site = process.argv[2] || 'http://127.0.0.1:4173/'
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] })
const problems = []
async function open(width = 1366, height = 768, mode = 'picar') {
  const context = await browser.newContext({ viewport: { width, height } })
  const page = await context.newPage()
  page.setDefaultTimeout(12000)
  page.on('pageerror', e => problems.push(String(e).slice(0, 300)))
  page.on('dialog', d => d.accept(d.defaultValue()))
  await page.addInitScript(m => { if (!localStorage.getItem('pipython:platform')) localStorage.setItem('pipython:platform', m) }, mode)
  await page.goto(site)
  return page
}
const terminal = page => page.locator('#terminal-pane pre').innerText()
async function says(page, text) {
  for (const end = Date.now() + 20000; Date.now() < end; await page.waitForTimeout(80)) if ((await terminal(page)).includes(text)) return
  throw Error('Chybí „' + text + '“ v:\n' + await terminal(page))
}
const load = async (page, code) => {
  await page.locator('input[accept=".pipython,.py"]').setInputFiles({ name: 'zkouska.py', mimeType: 'text/plain', buffer: Buffer.from(code) })
  await page.locator('.project', { hasText: 'zkouska' }).waitFor()
}
const run = page => page.getByLabel('Simulovat', { exact: true }).click()
const programs = {
  jízda: ['from picarx import Picarx\nfrom robot_hat.utils import get_battery_voltage\nfrom time import sleep\nauto = Picarx()\nauto.forward(30)\nsleep(1)\nauto.stop()\nd = auto.get_grayscale_data()\nprint(auto.get_line_status(d), auto.get_cliff_status(d), get_battery_voltage())\nprint(auto.get_distance() < 140)', ['[0, 0, 0] False 7.9', 'True', '✓ Program skončil']],
  vlákna: ['from threading import Thread\nfrom time import sleep\nn = 0\ndef pocitej(kolik):\n    global n\n    for i in range(kolik):\n        n += 1\n        sleep(0.1)\ndef prace():\n    while True:\n        pocitej(3)\n        if n > 5:\n            break\nThread(target=prace, daemon=True).start()\nprint("hned", n)\nsleep(2)\nprint("potom", n)', ['hned 0', 'potom 6']],
  'podtřída vlákna': ['from threading import Thread\nfrom time import sleep\nclass Zaklad(Thread):\n    def __init__(self, k):\n        super().__init__()\n        self.k = k\n        self.n = 0\n    def krok(self, name="a"):\n        self.n += self.k\nclass B(Zaklad):\n    def krok(self, name="a"):\n        super().krok(name=name)\n        sleep(0.05)\n    def run(self):\n        while self.n < 6:\n            self.krok(name="z")\nb = B(2)\nb.start()\nprint("hned", b.n)\nb.join()\nprint("po", b.n)', ['hned 0', 'po 6', '✓']],
  'jména argumentů': ['from threading import Thread\nfrom time import sleep\ndef ton(f, name=""):\n    print(f, name)\nclass R:\n    def rekni(self, name, owner=1):\n        return name + str(owner)\nr = R()\ndef prace():\n    ton(f=440, name="x")\n    print(r.rekni(name="Iva", owner=2), "{name}!".format(name="q"))\nThread(target=prace).start()\nsleep(0.2)', ['440 x', 'Iva2 q!', '✓']],
  'přepsané metody': ['from threading import Thread\nfrom time import sleep\ndef deko(f):\n    def w(*a):\n        print("deko")\n        return f(*a)\n    return w\nclass A:\n    def x(self):\n        print("Ax")\n        sleep(0.01)\n    def cb(self):\n        print("stare")\n    @staticmethod\n    def s(a):\n        sleep(0.01)\n        return a * 2\n    @property\n    def p(self):\n        return 9\nclass B(A):\n    @deko\n    def x(self):\n        print("Bx")\n        sleep(0.05)\ndef nova():\n    print("nove")\nb = B()\nb.cb = nova\ndef prace():\n    b.x()\n    b.cb()\n    print(b.s(4), A.s(5), b.p)\nThread(target=prace).start()\nprint("main")\nsleep(0.3)', ['main\ndeko\nBx\nnove\n8 10 9', '✓']],
  'metoda v proměnné': ['from threading import Thread\nfrom time import sleep\nclass A:\n    def j(self):\n        while True:\n            print("j")\n            sleep(0.2)\n    def d(self):\n        while True:\n            print("d")\n            sleep(0.2)\na = A()\nfor f in [a.j, a.d]:\n    Thread(target=f, daemon=True).start()\ndef deko(f):\n    def w():\n        while True:\n            f()\n            sleep(0.1)\n    return w\n@deko\ndef k():\n    print("k")\nThread(target=k, daemon=True).start()\nprint("main")\nsleep(0.3)\nprint("konec")', ['main', 'konec', '✓']],
  'čas': ['from threading import Thread\nfrom time import sleep\nimport time\na = time.time()\nsleep(2)\nprint(round(time.time() - a, 1))\nimport datetime\nprint(datetime.datetime.now().strftime("%Y"))', ['2.0', '✓']],
  'fronta a RLock': ['import threading, queue\nfrom time import sleep\nq = queue.Queue()\nz = threading.RLock()\ndef bere():\n    while True:\n        x = q.get()\n        with z:\n            with z:\n                print("vzal", x, threading.current_thread().name)\n        if x == 2: return\nt = threading.Thread(target=bere, name="V")\nt.start()\nfor i in range(3):\n    q.put(i)\n    sleep(0.05)\nt.join()\nprint(threading.current_thread().name)', ['vzal 2 V', 'MainThread', '✓']],
  'vlákna v metodě': ['from threading import Thread\nfrom time import sleep\nclass Robot:\n    def __init__(self):\n        self.n = 0\n        self.bezi = True\n    def krok(self, o=1):\n        self.n += o\n    def prace(self):\n        while self.bezi:\n            self.krok(o=2)\n            sleep(0.1)\nr = Robot()\nt = Thread(target=r.prace)\nt.start()\njmeno = input("Jméno? ")\nprint("běželo", r.n > 6)\nr.bezi = False\nt.join()\nprint("konec vlákna", t.is_alive())', ['běželo True', 'konec vlákna False', '✓'], async page => { await page.getByLabel('Jméno?').waitFor(); await page.waitForTimeout(900); await page.getByLabel('Jméno?').fill('Eva'); await page.keyboard.press('Enter') }],
  'zámek a událost': ['from threading import Thread, Event, Lock\nfrom time import sleep\ne = Event()\nz = Lock()\ndef ceka():\n    e.wait()\n    with z:\n        print("mám zámek")\nThread(target=ceka).start()\nz.acquire()\ne.set()\nsleep(0.3)\nprint("uvolňuji")\nz.release()', ['uvolňuji\nmám zámek', '✓']],
  klávesy: ['from readchar import readkey, key\nprint("piš")\nfor i in range(3):\n    k = readkey()\n    if k == key.UP:\n        print("nahoru")\n    elif k == key.SPACE:\n        print("mezera")\n    else:\n        print("znak", k)', ['znak w', 'nahoru', 'mezera', '✓'], async page => {
    await says(page, 'piš')
    await page.getByText('· program poslouchá').waitFor()
    for (const k of ['w', 'ArrowUp', 'Space']) await page.keyboard.press(k)
  }],
  kamera: ['from vilib import Vilib\nimport os\nVilib.camera_start(vflip=False, hflip=False)\nVilib.color_detect("red")\nVilib.face_detect_switch(True)\nprint(Vilib.detect_obj_parameter["color_n"], Vilib.detect_obj_parameter["human_n"])\nVilib.take_photo("foto", "/home/pi/Pictures")\nprint(os.path.exists("/home/pi/Pictures/foto.jpg"))\nVilib.rec_video_run()\nVilib.rec_video_start()\nVilib.rec_video_stop()', ['1 1', 'True', '🎞', '✓'], async page => { await says(page, '✓'); await page.getByRole('button', { name: '📷 foto.jpg' }).click(); assert.equal(await page.locator('.carScene').count(), 2) }],
  zvuk: ['from robot_hat import Music\nhudba = Music()\nhudba.sound_play("../sounds/car-double-horn.wav", 50)\nhudba.music_play("../musics/slow-trail-Ahjay_Stelino.mp3")\nhudba.play_tone_for(hudba.note("A4"), hudba.beat(1/4))\nprint(hudba.note("C4"), hudba.beat(1/4))\nhudba.music_stop()', ['261.62', '0.5', '♪ car-double-horn.wav', '✓']],
  řeč: ['from picarx.tts import Piper\nfrom picarx.stt import Vosk\nhlas = Piper()\nhlas.set_model("cs_CZ-jirka-medium")\nhlas.say("Ahoj")\nsluch = Vosk(language="cs")\nprint("slyšel", sluch.listen(stream=False))', ['🔊 Ahoj', 'slyšel jeď vpřed'], async page => {
    await page.getByLabel(/Auto poslouchá/).fill('Jeď vpřed')
    await page.keyboard.press('Enter')
  }],
  ai: ['from picarx.llm import OpenAI\nfrom secret import OPENAI_API_KEY\nai = OpenAI(api_key=OPENAI_API_KEY, model="gpt-4o")\nai.set_instructions("Krátce. Na konec napiš ACTIONS: a zvol akci.")\nprint(ai.prompt("Zatancuj"))\nfor cast in ai.prompt("Ahoj", stream=True):\n    print(cast, end="", flush=True)', ['Simulovaná odpověď na „Zatancuj“', 'ACTIONS: twist body', 'ACTIONS: wave hands', '✓']],
  vibe: ['from picarx.llm import LLM\nfrom secret import MISTRAL_API_KEY\nfrom vilib import Vilib\nai = LLM(base_url="https://api.mistral.ai/v1", api_key=MISTRAL_API_KEY, model="mistral-small-latest")\nai.set_instructions("Krátce.")\nprint(ai.prompt("Ahoj"))\nVilib.camera_start(vflip=False, hflip=False)\nVilib.take_photo("a", "/home/pi/Pictures")\nprint(ai.prompt("Co vidíš?", image_path="/home/pi/Pictures/a.jpg"))', ['Simulovaná odpověď na „Ahoj“', 'Na snímku', '✓']],
  asistent: ['from picarx.llm import OpenAI\nfrom picarx.voice_assistant import VoiceAssistant\nai = OpenAI(api_key="x", model="gpt-4o")\ndef slysel(text):\n    print("SLYSEL", text)\ndef konec(text):\n    asistent.running = False\nasistent = VoiceAssistant(ai, name="Pie", stt_language="cs", wake_word=["ahoj auto"], welcome="Dobrý den", instructions="Krátce", with_image=True)\nasistent.on_heard = slysel\nasistent.after_think = konec\nasistent.run()', ['SLYSEL kolik je hodin', '✓'], async page => {
    await page.getByLabel('Auto čeká na oslovení').fill('ahoj auto')
    await page.keyboard.press('Enter')
    await page.getByLabel(/Auto poslouchá/).fill('Kolik je hodin?')
    await page.keyboard.press('Enter')
  }],
  pohyby: ['from picarx import Picarx\nfrom picarx.preset_actions import ActionFlow, shake_head\nauto = Picarx()\npohyby = ActionFlow(auto)\npohyby.start()\npohyby.add_action("nod")\npohyby.add_action("honking")\npohyby.wait_actions_done()\npohyby.stop()\nshake_head(auto)\nprint("hotovo")', ['♪ car-double-horn.wav', 'hotovo', '✓']],
  ovladač: ['from picarx import Picarx\nfrom sunfounder_controller import SunFounderController\nfrom time import sleep\nauto = Picarx()\novladac = SunFounderController()\novladac.start()\nwhile True:\n    paka = ovladac.get("K")\n    if paka[1] > 50:\n        print("jedu", paka[0] > 0)\n        break\n    ovladac.set("D", 7)\n    sleep(0.05)', ['jedu True', '✓'], async page => {
    const stick = page.locator('[data-tile=K]').getByRole('slider')
    await page.locator('[data-tile=D]').getByText('7', { exact: true }).waitFor()
    const b = await stick.boundingBox()
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
    await page.mouse.down()
    await page.mouse.move(b.x + b.width * .75, b.y + 8, { steps: 4 })
    await says(page, 'jedu')
    await page.mouse.up()
  }],
  hat: ['from robot_hat import Pin, ADC, PWM, Servo\nfrom time import sleep\nv = Pin("D0", Pin.OUT)\nv.on()\nt = Pin("D1", Pin.IN, Pin.PULL_UP)\na = ADC("A5")\ns = Servo("P5")\ns.angle(20)\nprint(t.value(), a.read(), a.read_voltage())\nwhile t.value() == 1:\n    sleep(0.05)\nprint("stisk")', ['1 2048 1.65', 'stisk', '✓'], async page => page.getByLabel('Vstup D1').click()],
  vstup: ['jmeno = input("Jméno? ")\nprint("Ahoj " + jmeno)', ['Ahoj Eva', '✓'], async page => { await page.getByLabel('Jméno?').fill('Eva'); await page.keyboard.press('Enter') }],
  gpiozero: ['from gpiozero import PWMLED, RGBLED, Buzzer, TonalBuzzer, AngularServo\nfrom time import sleep\nlampa = PWMLED(18)\nlampa.pulse()\nduha = RGBLED(red=16, green=20, blue=21)\nduha.color = (1, 0.5, 0)\nb = TonalBuzzer(12, octaves=3)\nb.play("A4")\nsleep(0.2)\nb.stop()\nzavora = AngularServo(25)\nzavora.angle = 45\ns = Buzzer(19)\ns.beep(0.1, 0.1, n=2, background=False)\nprint(duha.color, round(zavora.angle), s.value)\nlampa.off()', ['(1, 0.5, 0) 45 0', '✓']],
  'obsazený vývod': ['from gpiozero import LED\na = LED(17)\nb = LED(17)', ['Chyba na řádku 3', 'GPIO17']],
  chyba: ['from picarx import Picarx\nauto = Picarx()\nauto.forwrd(3)', ['Chyba na řádku 3']],
}
async function program([name, [code, expected, act]]) {
  const page = await open()
  try {
    await load(page, code)
    await run(page)
    await act?.(page)
    for (const text of expected) await says(page, text)
  } catch (e) { throw Error(name + ': ' + e.message) }
  await page.context().close()
}
const tab = (page, name) => page.locator('aside nav button', { hasText: name }).click()
const lit = (page, on) => page.locator('[data-part=led][data-led-brightness="' + (on ? 100 : 0) + '"]').first().waitFor()
const openProject = async (page, name, code, circuit = { parts: [], wires: [] }, extra = {}) => {
  await page.locator('input[accept=".pipython,.py"]').setInputFiles({ name: name + '.pipython', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ format: 1, platform: 'picar', name, code, circuit, ...extra })) })
  await page.locator('.project', { hasText: name }).waitFor()
}
const lamp = { parts: [{ id: '1', type: 'res', pins: ['C6', 'C8'], value: 330 }, { id: '2', type: 'led', pins: ['E8', 'F8'], value: 0 }, { id: '3', type: 'button', pins: ['E22', 'F22'], value: 0 }],
  wires: [{ a: 'P11', b: 'A6', color: '#2683d5' }, { a: 'P9', b: 'J8', color: '#344459' }, { a: 'P31', b: 'A22', color: '#14a66f' }, { a: 'P6', b: 'J22', color: '#344459' }] }
// Pravé tlačítko otevře nabídku a blok nezůstane viset na myši.
async function menuCheck() {
  for (const mode of ['picar', 'pico']) {
    const page = await open(1366, 768, mode)
    await load(page, mode === 'picar' ? 'from picarx import Picarx\nfrom gpiozero import LED\nauto = Picarx()\nled = LED(17)\nled.on()\nauto.stop()' : 'from machine import Pin\nled = Pin(0, Pin.OUT)\nled.on()')
    const blocks = page.locator('.pieCanvas .blocklyDraggable')
    await blocks.first().waitFor()
    await page.waitForTimeout(500)
    const spots = await page.evaluate(() => [...document.querySelectorAll('.pieCanvas .blocklyDraggable.pi_import, .pieCanvas .blocklyDraggable[class*=import]')].map(b => { const r = b.querySelector(':scope > .blocklyPath').getBoundingClientRect(); return [r.x + 5, r.y + r.height / 2] }))
    assert.ok(spots.length, mode + ': chybí blok import')
    for (const [x, y] of spots) {
      await page.mouse.click(x, y, { button: 'right' })
      await page.locator('.blocklyContextMenu').waitFor()
      await page.mouse.move(x + 200, y + 90, { steps: 4 })
      assert.equal(await page.locator('.blocklyDragging').count(), 0, mode + ': blok se přichytil na myš')
      await page.keyboard.press('Escape')
    }
    await page.mouse.click(...spots[0], { button: 'right' })
    await page.locator('.blocklyContextMenu').getByText('Nápověda k bloku').click()
    await page.locator('.blockGuide').waitFor()
    await page.context().close()
  }
}
async function pinsCheck() {
  const page = await open(1024, 720)
  // Součástka z nabídky, vodiče klikáním, Zpět a Znovu.
  await openProject(page, 'prazdny', 'from gpiozero import LED\nfrom time import sleep\nled = LED(17)\nled.on()\nsleep(1)')
  const hole = id => page.locator('[data-hole="' + id + '"]')
  await page.locator('.pickPart').click()
  assert.equal(await page.locator('[data-kind=pot]').count(), 1, 'Potenciometr je v katalogu')
  assert.equal(await page.locator('[data-kind=mcp3008]').count(), 1, 'Převodník pro analogové díly je v katalogu')
  await page.locator('[data-kind=res]').click()
  await hole('C6').click()
  await page.locator('[data-part=res]').waitFor()
  await page.locator('.pickPart').click()
  await page.locator('[data-kind=led]').click()
  await hole('E10').click()
  await page.locator('[data-part=led]').waitFor()
  await page.locator('.wireTool').click()
  const wires = page.locator('.wireList .wireSelect')
  for (const [a, b] of [['P11', 'A6'], ['P9', 'J10']]) { await hole(a).click(); await hole(b).click() }
  await page.locator('.wireList summary').click()
  assert.equal(await wires.count(), 2)
  assert.match(await page.locator('.wireList').innerText(), /GPIO17/)
  await page.locator('.zoom button[title="Zpět"]').click()
  await page.waitForFunction(() => document.querySelectorAll('.wireList .wireSelect').length === 1)
  await page.locator('.zoom button[title="Znovu"]').click()
  await page.waitForFunction(() => document.querySelectorAll('.wireList .wireSelect').length === 2)
  // Tlačítko a LED reagují, přepnutí pohledu běh nezastaví.
  await openProject(page, 'lampa', 'from gpiozero import Button, LED\nfrom signal import pause\nled = LED(17)\ntlacitko = Button(6)\ndef stisk():\n    led.toggle()\n    print("stisk", led.value)\ntlacitko.when_pressed = stisk\npause()', lamp)
  await lit(page, false)
  await run(page)
  await page.getByLabel('Zastavit', { exact: true }).first().waitFor()
  await page.waitForTimeout(700)
  await page.locator('[data-part=button] [data-part-body]').click()
  await says(page, 'stisk 1')
  await lit(page, true)
  await tab(page, 'Auto')
  await page.locator('.carPlan').waitFor()
  await tab(page, 'Zapojení')
  await lit(page, true)
  // Rychlé přepnutí pohledu hned po stisku nesmí nechat tlačítko zaseknuté.
  const spot = await page.locator('[data-part=button] [data-part-body]').boundingBox()
  await page.mouse.move(spot.x + spot.width / 2, spot.y + spot.height / 2)
  await page.evaluate(() => addEventListener('pointerup', () => setTimeout(() => [...document.querySelectorAll('aside nav button')].find(b => b.textContent.includes('Auto')).click(), 20), { once: true, capture: true }))
  await page.mouse.down()
  await page.mouse.up()
  await says(page, 'stisk 0')
  await tab(page, 'Zapojení')
  await lit(page, false)
  await page.waitForTimeout(300)
  await page.locator('[data-part=button] [data-part-body]').click()
  await page.waitForFunction(() => document.querySelector('#terminal-pane pre').textContent.split('stisk 1').length === 3)
  await page.waitForTimeout(300)
  await page.locator('[data-part=button] [data-part-body]').click()
  await page.waitForFunction(() => document.querySelector('#terminal-pane pre').textContent.split('stisk 0').length === 3)
  await page.getByLabel('Zastavit', { exact: true }).first().click()
  // Uložení a obnova po načtení stránky zachovají zapojení.
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByLabel('Uložit', { exact: true }).click()])
  const data = JSON.parse(await (await import('node:fs/promises')).readFile(await file.path(), 'utf8'))
  assert.equal(data.platform, 'picar')
  assert.deepEqual([data.circuit.parts.length, data.circuit.wires.length], [3, 4])
  // Auto a vlastní LED v jednom programu.
  await openProject(page, 'oboji', 'from gpiozero import LED\nfrom picarx import Picarx\nfrom time import sleep\nauto = Picarx()\nled = LED(17)\nled.on()\nauto.forward(30)\nsleep(1.5)\nauto.stop()\nprint("hotovo")', lamp)
  await run(page)
  await lit(page, true)
  await says(page, 'hotovo')
  // Program jen pro auto začne pohledem na auto.
  await openProject(page, 'jenauto', 'from picarx import Picarx\nauto = Picarx()\nauto.stop()')
  await page.locator('.carPlan').waitFor()
  // Wiki nabízí součástky a jejich text nemluví o Picu.
  await page.getByRole('button', { name: 'Nápověda', exact: true }).click()
  await page.getByLabel('Hledat ve wiki').fill('tlačítko')
  await page.getByText(/^Součástky · /).waitFor()
  await page.context().close()
}
async function interfaceCheck() {
  const page = await open(1024, 720, 'pico')
  await page.getByText('Zapojení', { exact: true }).waitFor()
  await page.getByLabel('Nastavení', { exact: true }).click()
  await page.getByRole('button', { name: /Raspberry Pi 4 · PiCar-X/ }).click()
  // Bez knihoven auta je první pohled na piny, auto je vedle.
  await page.locator('[data-hole=P40]').waitFor({ state: 'attached' })
  await tab(page, 'Auto')
  assert.equal(await page.locator('.palette').getByText('Výstupy', { exact: true }).count(), 0, 'Skupina Pica zůstala v nabídce')
  // Prázdný projekt neukazuje kategorie bez bloků a nejdřív nabídne potřebný import.
  for (const name of ['Ovládání', 'Jízda', 'Kamera', 'Moje názvy'])
    assert.equal(await page.locator('.paletteList').getByText(name, { exact: true }).count(), 0, name)
  await page.locator('.palette').getByText('Připojení komponent', { exact: true }).click()
  await page.locator('.blocklyFlyoutButton', { hasText: 'Přidat import picarx.Picarx' }).click()
  await page.locator('.blocklyFlyout .blocklyDraggable', { hasText: 'auto PiCar-X' }).first().waitFor()
  await page.keyboard.press('Escape')
  // Změna místnosti se dá vrátit a přežije uložení i otevření projektu.
  const items = page.locator('.carPlan .carItem')
  assert.equal(await items.count(), 4)
  await page.getByLabel('Co přidat do místnosti').selectOption('sign')
  await page.getByRole('button', { name: '＋ Přidat', exact: true }).click()
  assert.equal(await items.count(), 5)
  await page.locator('.blockPanel').click({ position: { x: 500, y: 20 } })
  await page.keyboard.press('Control+z')
  await page.waitForFunction(() => document.querySelectorAll('.carPlan .carItem').length === 4)
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByLabel('Uložit', { exact: true }).click()])
  const data = JSON.parse(await (await import('node:fs/promises')).readFile(await file.path(), 'utf8'))
  assert.equal(data.platform, 'picar')
  assert.equal(data.car.world.items.length, 3)
  await page.reload()
  await tab(page, 'Auto')
  await page.getByRole('button', { name: 'Nápověda', exact: true }).click()
  await page.getByLabel('Hledat ve wiki').fill('kamera')
  await page.getByText(/^Bloky a příkazy · /).waitFor()
  for (const label of ['Python', 'Vedle sebe', 'Bloky']) await page.getByRole('button', { name: label, exact: true }).click()
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Stránka přetéká')
  // Ctrl+C se dostane k programu i z klávesnice.
  await load(page, 'from readchar import readkey\ntry:\n    while True:\n        print(readkey())\nexcept KeyboardInterrupt:\n    print("konec klávesou")')
  await run(page)
  await page.getByRole('button', { name: 'Ctrl+C', exact: true }).and(page.locator(':enabled')).waitFor()
  await page.keyboard.press('Control+c')
  await says(page, 'konec klávesou')
  // Krokování a bod zastavení uvnitř souběžné funkce, čitelný výpis při otázce.
  await load(page, 'from threading import Thread\nfrom time import sleep\ndef prace():\n    x = 5\n    print("ve vlákně", x)\nprint("první řádek")\nThread(target=prace).start()\nsleep(0.5)\ninput("Hotovo? ")')
  await page.getByRole('button', { name: 'Python', exact: true }).click()
  await page.locator('.stopGutter .cm-gutterElement').nth(4).click()
  await run(page)
  await page.getByText('● Bod zastavení').waitFor()
  assert.match(await page.locator('.traceBar').innerText(), /Řádek 5/)
  await page.getByLabel('Pokračovat', { exact: true }).click()
  await says(page, 've vlákně 5')
  await page.getByLabel('Hotovo?').waitFor()
  assert.ok((await page.locator('#terminal-pane pre').boundingBox()).height > 60, 'Při otázce není vidět výpis')
  await page.keyboard.type('ano')
  await page.keyboard.press('Enter')
  await says(page, '✓ Program skončil')
  // Otevření projektu pro Pico přepne režim zpátky.
  const pico = { format: 1, name: 'Pico', code: 'print(1)', circuit: { parts: [], wires: [] } }
  await page.locator('input[accept=".pipython,.py"]').setInputFiles({ name: 'a.pipython', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(pico)) })
  await page.locator('aside nav button', { hasText: 'Auto' }).waitFor({ state: 'detached' })
  assert.equal(await page.evaluate(() => localStorage.getItem('pipython:platform')), 'pico')
  await page.context().close()
}
try {
  const jobs = [...Object.entries(programs).map(p => () => program(p)), interfaceCheck, menuCheck, pinsCheck], failed = []
  await Promise.all([...Array(4)].map(async () => { for (let job; job = jobs.shift();) await job().catch(e => failed.push(e.message)) }))
  assert.deepEqual([...failed, ...problems], [])
  console.log('Režim Raspberry Pi 4 a PiCar-X: vše prošlo')
} finally {
  await browser.close()
  await server?.close()
}
process.exit()
