// Prohlížečová zkouška součástek pro Raspberry Pi 4. Po sestavení spusť node pikit.mjs, nebo přidej URL nasazeného webu.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
const port = 4181, server = process.argv[2] ? null : await preview({ preview: { host: '127.0.0.1', port, strictPort: true } })
const site = process.argv[2] || 'http://127.0.0.1:' + port + '/'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const problems = []
const header = ['3V3', 'VBUS', 'GP2', 'VBUS', 'GP3', 'GND', 'GP4', 'GP14', 'GND', 'GP15', 'GP17', 'GP18', 'GP27', 'GND', 'GP22', 'GP23', '3V3', 'GP24', 'GP10', 'GND', 'GP9', 'GP25', 'GP11', 'GP8', 'GND', 'GP7', 'ID_SD', 'ID_SC', 'GP5', 'GND', 'GP6', 'GP12', 'GP13', 'GND', 'GP19', 'GP16', 'GP26', 'GP20', 'GND', 'GP21']
const part = (type, pins, value = 0, more = {}) => ({ type, pins, value, ...more })
const row = (letter, from, count) => Array.from({ length: count }, (_, i) => letter + (from + i))
const across = (start, count) => Array.from({ length: count }, (_, i) => i < count / 2 ? 'F' + (start + i) : 'E' + (start + count - i - 1))
const converter = part('mcp3008', across(3, 16)), power = ['GND A10', 'GP8 A9', 'GP10 A8', 'GP9 A7', 'GP11 A6', 'GND A5', '3V3 A4', '3V3 A3']
const supply = [part('supply', ['E24', 'E25'])]
const lights = (type, count, gpio) => {
  const holes = across(14, count), wires = [], parts = [part(type, holes)]
  let column = 1
  holes.forEach((hole, i) => {
    const end = (hole[0] === 'F' ? 'J' : 'A') + hole.slice(1)
    if (!gpio[i]) return wires.push('GND ' + end)
    parts.push(part('res', ['E' + column, 'F' + column], 1000))
    wires.push('GP' + gpio[i] + ' A' + column, 'J' + column + ' ' + end)
    column++
  })
  return [parts, wires]
}
const [barParts, barWires] = lights('bar', 20, [17, 27, 22, 5, 6, 13, 19, 26, 16, 20]), [digitParts, digitWires] = lights('seven', 10, [12, 6, 0, 5, 13, 27, 17, 0, 19, 26])
// name: parts, wires, program, texts in the terminal and what the wiring shows
const cases = {
  potenciometr: [[converter, part('pot', row('E', 20, 3), 50)], [...power, '3V3 A20', 'J3 A21', 'GND A22'], 'from gpiozero import MCP3008\nm = MCP3008(channel=0)\nprint(round(m.value, 1), round(m.voltage, 1), m.raw_value)', ['0.5 1.7 512']],
  fotorezistor: [[converter, part('ldr', ['E13', 'E15'], 50), part('res', ['D15', 'D17'], 10000)], [...power, '3V3 A13', 'J4 A15', 'GND A17'], 'from gpiozero import MCP3008\nm = MCP3008(channel=1)\nprint(m.value > 0.6, m.value < 0.9)', ['True True']],
  joystick: [[converter, part('stick', row('E', 20, 5), 100, { readings: { y: 0, pressed: 1 } })], [...power, '3V3 A20', 'GND A21', 'J3 A22', 'J4 A23', 'GP6 A24'], 'from gpiozero import MCP3008, Button\nx = MCP3008(channel=0)\ny = MCP3008(channel=1)\nt = Button(6)\nprint(round(x.value, 1), round(y.value, 1), t.is_pressed)', ['1.0 0.0 True']],
  světlo: [[converter, part('light', row('E', 20, 4), 50)], [...power, 'J10 A20', '3V3 A22', 'GND A23'], 'from gpiozero import MCP3008\nm = MCP3008(channel=7)\nprint(round(m.value, 1))', ['0.5']],
  zvuk: [[converter, part('sound', row('E', 20, 4), 50)], [...power, 'J10 A20', 'VBUS A22', 'GND A23'], 'from gpiozero import MCP3008\nm = MCP3008(channel=7)\nprint(round(m.value, 2))', ['0.45']],
  sloupec: [barParts, barWires, 'from gpiozero import LEDBarGraph\nfrom time import sleep\ns = LEDBarGraph(17, 27, 22, 5, 6, 13, 19, 26, 16, 20)\ns.lit_count = 7\nprint(s.value, s.lit_count)\nsleep(60)', ['0.7 7'], '[data-bits="127"]'],
  sedmisegment: [digitParts, digitWires, 'from gpiozero import LEDCharDisplay\nfrom time import sleep\nd = LEDCharDisplay(17, 27, 5, 6, 12, 19, 26, dp=13)\nd.value = str(5)\nprint("svítí")\nsleep(60)', ['svítí'], '[data-bits="109"]'],
  registr: [[part('shift', across(11, 16))], ['3V3 A11', '3V3 A17', 'GND A14', 'GND J18', 'GP17 A13', 'GP27 A16', 'GP22 A15'], 'from pie_pi import Shift595\nfrom time import sleep\nr = Shift595(data=17, clock=27, latch=22)\nr.write_byte(170)\nprint("posláno")\nsleep(60)', ['posláno'], '[data-bits="170"]'],
  tm1637: [[part('tm', row('E', 10, 4), 5)], ['3V3 A10', 'GND A11', 'GP23 A12', 'GP24 A13'], 'from pie_pi import TM1637\nfrom time import sleep\nd = TM1637(clk=23, dio=24)\nd.brightness(5)\nd.scroll("PI", delay=0.01)\nd.numbers(12, 30)\nprint("čas")\nsleep(60)', ['čas'], 'text=12:30'],
  lcd: [[part('lcd', row('E', 10, 5))], ['VBUS A10', 'GND A11', 'GP2 A12', 'GP3 A13', '3V3 A14'], 'from pie_pi import GroveLCD\nfrom time import sleep\nl = GroveLCD()\nl.line(1, "Ahoj Pi")\nl.line(2, 21.5)\nl.backlight(0, 120, 255)\nprint("napsáno")\nsleep(60)', ['napsáno'], 'text=Ahoj Pi'],
  oled: [[part('oled', row('E', 10, 4))], ['3V3 A10', 'GND A11', 'GP2 A12', 'GP3 A13'], 'from pie_pi import Oled128\nfrom time import sleep\no = Oled128()\no.draw_text("Kresba", 0, 0)\no.dot(5, 40)\nprint("hotovo")\nsleep(60)', ['hotovo'], 'text=Kresba'],
  ultrazvuk: [[part('ranger', row('E', 10, 4), 45)], ['GP5 A10', '3V3 A12', 'GND A13'], 'from pie_pi import GroveRange\nd = GroveRange(5)\nprint(d.cm(), "cm")', ['45 cm']],
  dht: [[part('climate', row('E', 10, 4), 22, { humidity: 55 })], ['GP4 A10', '3V3 A12', 'GND A13'], 'from pie_pi import GroveDHT\nk = GroveDHT(4, 22)\nk.sample()\nprint(k.celsius(), k.relative())', ['22 55']],
  krokový: [[...supply, part('stepper', row('E', 10, 6))], ['GND A25', 'GP5 A10', 'GP6 A11', 'GP13 A12', 'GP19 A13', 'A24 A14', 'B25 A15'], 'from pie_pi import Stepper\nfrom time import sleep\nm = Stepper(5, 6, 13, 19)\nm.move_steps(256, 0.002)\nprint("dotočeno", m.position)\nsleep(60)', ['dotočeno 256'], '[data-angle="256"]'],
  pásek: [[...supply, part('strip', row('E', 10, 4))], ['GND A25', 'GP10 A10', 'A24 A11', 'B25 A12', '3V3 A13'], 'from pie_pi import Strip8\nfrom time import sleep\np = Strip8()\np.paint(2, 255, 0, 0)\nprint("svítí")\nsleep(60)', ['svítí'], 'circle[fill="#ff0000"]'],
  klávesnice: [[part('keypad', row('E', 10, 8), 6)], [5, 6, 13, 19, 12, 16, 20, 21].map((n, i) => 'GP' + n + ' A' + (10 + i)), 'from pie_pi import Keypad4\nk = Keypad4(5, 6, 13, 19, 12, 16, 20, 21)\nprint("znak", k.read_key())', ['znak 5']],
  'I²C': [[part('sht31', row('E', 3, 4), 22, { humidity: 40 }), part('bh1750', row('E', 9, 4), 350), part('bme280', row('E', 15, 4), 1013), part('lis3dh', row('E', 21, 4), 0), part('vl53l0x', row('J', 25, 4), 450)],
    [3, 9, 15, 21].flatMap((c, i) => [...(i ? ['D3 B' + c, 'D4 B' + (c + 1), 'D5 B' + (c + 2), 'D6 B' + (c + 3)].map(w => w.replace(/^D(\d)/, (_, n) => 'ABCD'[3 - i + 0] + n)) : ['3V3 A3', 'GND A4', 'GP2 A5', 'GP3 A6'])]).concat(['C21 F25', 'C22 F26', 'C23 F27', 'C24 F28']),
    'from pie_pi import SHT31, BH1750, BME280, LIS3DH, VL53L0X\na = SHT31(address=0x44)\nb = BH1750(address=0x23)\nc = BME280(address=0x76)\nd = LIS3DH(address=0x18)\ne = VL53L0X(address=0x29)\nprint(a.temperature(), a.humidity(), b.lux(), c.pressure(), c.air_temperature(), d.accel_z(), e.distance())', ['22 40 350 1013 22 1 450']],
  'měření ve vlákně': [[converter, part('pot', row('E', 20, 3), 50)], [...power, '3V3 A20', 'J3 A21', 'GND A22'], 'from gpiozero import MCP3008\nfrom threading import Thread\nfrom time import sleep\nm = MCP3008(channel=0)\ndef mer():\n    for i in range(3):\n        print("měřím", round(m.value, 1))\n        sleep(0.05)\nThread(target=mer).start()\nprint("hlavní")\nsleep(0.4)\nprint("konec")', ['hlavní\nměřím 0.5', 'konec']],
  'prvky sloupce': [[], [], 'from gpiozero import LEDBarGraph\ns = LEDBarGraph(17, 27, 22, 5)\ns.value = -0.5\nprint("a", s.value, s.lit_count, [l.value for l in s])\ns.off()\ns[1].on()\nprint("b", s.value, len(s), s.leds[1].is_lit)\ns.toggle()\nprint("c", s.lit_count)\np = LEDBarGraph(6, 13, pwm=True)\np.value = 0.25\nprint("d", round(p[0].value, 2), p[1].value, p.lit_count)', ['a -0.5 -2 [0, 0, 1, 1]', 'b 0.25 4 True', 'c 3', 'd 0.5 0 0.5']],
  'sloupec podle potenciometru': [[converter, part('pot', row('E', 20, 3), 50)], [...power, '3V3 A20', 'J3 A21', 'GND A22'], 'from gpiozero import LEDBarGraph, MCP3008, PWMLED\nfrom time import sleep\nm = MCP3008(channel=0)\ns = LEDBarGraph(17, 27, 22, 5)\ns.source = m\nl = PWMLED(18)\nl.source = m.values\nsleep(0.3)\nprint("a", s.lit_count, round(l.value, 1))\ns.source = None\ns.value = 1\nsleep(0.2)\nprint("b", s.lit_count)', ['a 2 0.5', 'b 4']],
  'znaky sedmisegmentu': [[], [], 'from gpiozero import LEDCharDisplay\nd = LEDCharDisplay(17, 27, 5, 6, 12, 19, 26, dp=13)\nfor c in "321GO": d.value = c\nd.value = "A."\nprint("a", d.value, d.a.is_lit, d[7].value)\nd.off()\nd[6].on()\nprint("b", d.value)\ntry:\n    d.value = "-"\nexcept KeyError as e:\n    print("c", e)\nd.value = 5', ['a A. True 1', 'b None', 'c -', 'Displej ukazuje text. Číslo převeď pomocí str()']],
  'úseky tm1637': [[part('tm', row('E', 10, 4), 5)], ['3V3 A10', 'GND A11', 'GP23 A12', 'GP24 A13'], 'from pie_pi import TM1637\nfrom time import sleep\nd = TM1637(clk=23, dio=24)\nd.show("12")\nd.write([63], 3)\nprint("znak")\nsleep(60)', ['znak'], 'text=12 0'],
  'adresy I²C': [[part('sht31', row('E', 3, 4), 22, { humidity: 40 })], ['3V3 A3', 'GND A4', 'GP2 A5', 'GP3 A6'], 'from pie_pi import i2c_scan\nprint(i2c_scan())', ['[68]']],
  'bzučák podle potenciometru': [[converter, part('pot', row('E', 20, 3), 50)], [...power, '3V3 A20', 'J3 A21', 'GND A22'], 'from gpiozero import MCP3008, TonalBuzzer\nfrom time import sleep\nb = TonalBuzzer(12)\nprint("a", b.value)\nb.play(880)\nprint("b", round(b.value, 2))\nb.source = MCP3008(channel=0)\nsleep(0.2)\nprint("c", round(b.value, 1))', ['a None', 'b 1.0', 'c 0.5']],
  kamera: [[part('camera', ['CSI'])], [], 'from vilib import Vilib\nfrom time import sleep\nVilib.camera_start(vflip=False, hflip=False)\nVilib.display(local=False, web=True)\nsleep(1)\nVilib.take_photo("snimek", "/home/pi/Pictures")\nprint("vyfoceno")\nsleep(60)', ['vyfoceno'], '[data-part="camera"]'],
  'obsazené SPI': [[], [], 'from gpiozero import MCP3008, LED\nm = MCP3008(channel=0)\nl = LED(7)', ['GPIO7']],
  'chybějící čidlo': [[], [], 'from pie_pi import SHT31\na = SHT31(address=0x44)', ['na adrese 0x44 nic neodpovídá']],
}
async function open() {
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } }), page = await context.newPage()
  page.setDefaultTimeout(15000)
  page.on('pageerror', e => problems.push(String(e).slice(0, 300)))
  page.on('dialog', d => d.accept(d.defaultValue()))
  await page.addInitScript(() => localStorage.setItem('pipython:platform', 'picar'))
  await page.goto(site)
  return page
}
const terminal = page => page.locator('#terminal-pane pre').innerText()
async function check(page, name) {
  const [parts, wires, code, texts, seen] = cases[name]
  const used = new Set()
  const pin = id => {
    if (!/^(GP\d|3V3|VBUS|GND)/.test(id)) return id
    const all = header.flatMap((n, i) => n === id ? [i + 1] : []), free = all.find(n => !used.has(n)) ?? all[0]
    used.add(free)
    return 'P' + free
  }
  const circuit = { parts: parts.map((p, i) => ({ id: String(i + 1), ...p })), wires: wires.map(w => { const [a, b] = w.split(' '); return { a: pin(a), b: pin(b), color: '#2683d5' } }) }
  const file = { format: 1, platform: 'picar', name, code, circuit }
  await page.locator('input[accept=".pipython,.py"]').setInputFiles({ name: 'dil.pipython', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) })
  await page.locator('.project', { hasText: name }).waitFor()
  assert.deepEqual(await page.locator('.board [style*="#e89437"], .board [style*="232, 148, 55"]').count(), 0, name + ': zapojení není v pořádku')
  await page.getByLabel('Simulovat', { exact: true }).click()
  for (const text of texts) {
    const end = Date.now() + 15000
    while (!(await terminal(page)).includes(text)) {
      if (Date.now() > end) throw Error(name + ': chybí „' + text + '“ v:\n' + await terminal(page))
      await page.waitForTimeout(60)
    }
  }
  if (seen) await page.locator('.schematic').locator(seen).first().waitFor({ state: 'attached' })
  const stop = page.getByLabel('Zastavit', { exact: true })
  if (await stop.count()) await stop.click().catch(() => {})
}
try {
  const names = Object.keys(cases), failed = []
  await Promise.all(Array.from({ length: 4 }, async () => {
    const page = await open()
    for (let name; (name = names.shift());) try { await check(page, name) } catch (e) { failed.push(name + ' · ' + e.message.slice(0, 900)) }
  }))
  // The catalogue offers the converter and the student can put it on the board.
  const page = await open()
  await page.locator('input[accept=".pipython,.py"]').setInputFiles({ name: 'p.py', mimeType: 'text/plain', buffer: Buffer.from('print("x")') })
  await page.getByRole('button', { name: '＋ Součástka' }).click()
  assert.equal(await page.locator('.partGrid [data-kind]').count(), 42)
  await page.locator('.partGrid [data-kind="mcp3008"]').click()
  await page.locator('[data-hole="F3"]').click()
  await page.locator('[data-part="mcp3008"]').waitFor()
  // The camera plugs itself into the board, a second choice only marks the first one.
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: '＋ Součástka' }).click()
    await page.locator('.partGrid [data-kind="camera"]').click()
    assert.equal(await page.locator('[data-part="camera"]').count(), 1)
  }
  await page.locator('.cameraView .carScene').waitFor()
  await page.locator('.zoom button[title="Zpět"]').click()
  await page.locator('[data-part="camera"]').waitFor({ state: 'detached' })
  await page.locator('.zoom button[title="Znovu"]').click()
  await page.getByLabel('Technické schéma', { exact: true }).click()
  await page.locator('.diagram [data-net="CSI"]').waitFor()
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT.replace('.png', '-schema.png') })
  await page.getByRole('button', { name: /Zpět na pole/ }).click()
  await page.getByLabel('Simulovat', { exact: true }).click()
  await page.locator('.cameraView .carScene, .cameraView .padNote').first().waitFor()
  await page.setViewportSize({ width: 1024, height: 720 })
  await page.locator('.cameraView').scrollIntoViewIfNeeded()
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT.replace('.png', '-uzke.png') })
  await page.getByRole('button', { name: 'Změnit, co kamera vidí' }).click()
  await page.locator('.carPanel').waitFor()
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.getByRole('button', { name: 'Zapojení', exact: true }).click()
  await page.locator('[data-part="camera"]').waitFor()
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT })
  assert.deepEqual(failed, [])
  assert.deepEqual(problems, [])
  console.log('Součástky pro Raspberry Pi 4: ' + Object.keys(cases).length + ' zapojení v pořádku.')
} finally {
  await browser.close()
  await server?.close()
}
