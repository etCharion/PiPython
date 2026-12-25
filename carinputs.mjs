// Zkouška ovládání a senzorů auta. Po sestavení spusť node carinputs.mjs, nebo přidej URL nasazeného webu.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
const server = process.argv[2] ? null : await preview({ preview: { host: '127.0.0.1', port: 4193, strictPort: true } })
const site = process.argv[2] || 'http://127.0.0.1:4193/'
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] })
const problems = []
async function open(code, width = 1366, height = 768) {
  const context = await browser.newContext({ viewport: { width, height } })
  const page = await context.newPage()
  page.setDefaultTimeout(12000)
  page.on('pageerror', e => problems.push(String(e).slice(0, 300)))
  page.on('dialog', d => d.accept(d.defaultValue()))
  await page.addInitScript(() => {
    localStorage.setItem('pipython:platform', 'picar')
    // Náhradní gamepad, skutečný se v prohlížečové zkoušce připojit nedá.
    window.testPad = null
    navigator.getGamepads = () => [window.testPad]
    window.plug = (axes, pressed = []) => {
      window.testPad = axes && { axes, buttons: [...Array(17).keys()].map(i => ({ pressed: pressed.includes(i) })) }
      window.dispatchEvent(new Event('gamepadconnected'))
    }
  })
  await page.goto(site)
  await page.locator('input[accept=".pipython,.py"]').setInputFiles({ name: 'zkouska.py', mimeType: 'text/plain', buffer: Buffer.from(code) })
  await page.locator('.project', { hasText: 'zkouska' }).waitFor()
  await tab(page, 'Auto')
  await page.locator('.sensorDesk').waitFor()
  return page
}
const tab = (page, name) => page.locator('aside > nav').getByRole('button', { name, exact: true }).click()
const terminal = page => page.locator('#terminal-pane pre').innerText()
async function says(page, text) {
  for (const end = Date.now() + 15000; Date.now() < end; await page.waitForTimeout(60)) if ((await terminal(page)).includes(text)) return
  throw Error('Chybí „' + text + '“ v:\n' + await terminal(page))
}
const run = page => page.getByLabel('Simulovat', { exact: true }).click()
const head = 'from picarx import Picarx\nauto = Picarx()\n'
async function held(page, target, act) {
  await target.scrollIntoViewIfNeeded()
  const b = await target.boundingBox()
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
  await page.mouse.down()
  await act(b)
  await page.mouse.up()
}
const jobs = {
  async 'klávesnice, kříž a gamepad posílají klávesy'() {
    const page = await open(head + 'from readchar import readkey\nprint("start")\nwhile True:\n    k = readkey()\n    print("mam", k)\n    if k == "w":\n        auto.forward(30)\n    elif k == "s":\n        auto.stop()\n    elif k == "i":\n        auto.set_cam_tilt_angle(20)\n    elif k == "q":\n        break\nauto.stop()\nprint("konec")')
    const lit = key => page.locator('.keyPicture button[aria-pressed=true]', { hasText: key }).waitFor()
    assert.equal(await page.locator('.keyPicture button.used').count(), 4)
    await run(page)
    await page.getByText('· program poslouchá').waitFor()
    await page.keyboard.down('d')
    await says(page, 'mam d')
    await lit('D')
    await page.keyboard.up('d')
    assert.equal(await page.locator('.keyPicture button[aria-pressed=true]').count(), 0, 'Klávesa zůstala stisknutá')
    await page.locator('.carJump').getByRole('button', { name: 'Ovladač' }).click()
    const place = () => page.locator('.smallCar').getAttribute('transform')
    const before = await place()
    await held(page, page.getByLabel('jizda nahoru'), () => says(page, 'mam w\nmam w'))
    assert.notEqual(await place(), before, 'Auto se na malém plánu nehýbe')
    await held(page, page.getByLabel('jizda dolů'), () => says(page, 'mam s'))
    await page.evaluate(() => plug([0, 0, 0, 0]))
    await page.waitForTimeout(100)
    await page.evaluate(() => plug([-1, 0, 0, 0]))
    await says(page, 'mam a')
    await page.locator('.padNews').getByText('je připojený').waitFor()
    await page.evaluate(() => plug([0, 0, 0, 0], [0]))
    await says(page, 'mam i')
    await page.getByLabel('Co program dostává').getByText('readkey() → "i"').first().waitFor()
    await page.evaluate(() => plug([0, 0, 0, 0], [1]))
    await says(page, 'konec')
    await says(page, '✓ Program skončil')
    return page
  },
  async 'gamepad a páčka mění pole telefonu'() {
    const page = await open(head + 'from sunfounder_controller import SunFounderController\nfrom time import sleep\no = SunFounderController()\no.start()\nwhile not o.get("A"):\n    x, y = o.get("K")\n    if y:\n        print("paka", x, y)\n    sleep(0.05)\nprint("tlacitko")')
    await tab(page, 'Ovladač')
    await run(page)
    await page.getByLabel('Co program dostává').getByText('K → [0,0]').waitFor()
    await held(page, page.locator('[data-tile=K]').getByRole('slider'), async b => {
      await page.mouse.move(b.x + b.width / 2, b.y + b.height - 3, { steps: 3 })
      await says(page, 'paka 0 -100')
    })
    await page.evaluate(() => plug([0, 0, 0, 0]))
    await page.waitForTimeout(100)
    await page.evaluate(() => plug([.5, -.6, 0, 0]))
    // Klidová zóna uprostřed ubírá, plná výchylka zůstává 100.
    await says(page, 'paka 43 55')
    await page.evaluate(() => plug([1, -1, 0, 0]))
    await says(page, 'paka 100 100')
    await page.evaluate(() => plug([0, 0, 0, 0], [0]))
    await says(page, 'tlacitko')
    return page
  },
  async 'senzory berou podněty za běhu'() {
    const page = await open(head + 'from vilib import Vilib\nfrom time import sleep\nfrom robot_hat import Pin\nfrom robot_hat.utils import get_battery_voltage\nVilib.camera_start()\nVilib.traffic_detect_switch(True)\nuser = Pin("USER", Pin.IN)\nprint("user", user.value())\nold = None\nwhile True:\n    d = auto.get_grayscale_data()\n    new = ["cm", auto.get_distance(), "cara", auto.get_line_status(d), "okraj", auto.get_cliff_status(d), "znacka", Vilib.detect_obj_parameter["traffic_sign_t"], "V", get_battery_voltage(), "user", user.value()]\n    if new != old:\n        print(*new)\n    old = new\n    sleep(0.05)')
    await run(page)
    await says(page, 'user 1')
    await page.getByLabel('Co měří ultrazvuk').selectOption('set')
    await page.getByLabel('Vzdálenost překážky', { exact: true }).fill('33')
    await says(page, 'cm 33 ')
    await page.locator('.sense', { hasText: 'Ultrazvuk' }).getByText('program čte').waitFor()
    const hand = page.getByLabel('Překážka před ultrazvukem')
    await hand.focus()
    await page.keyboard.press('ArrowRight')
    await says(page, 'cm 38 ')
    await held(page, hand, async b => { await page.mouse.move(b.x + b.width / 2 + 60, b.y + 20, { steps: 4 }) })
    assert.ok(+await page.getByLabel('Vzdálenost překážky', { exact: true }).inputValue() > 60, 'Překážka se nedá odtáhnout')
    await page.getByLabel('Co měří ultrazvuk').selectOption('none')
    await says(page, 'cm -1 ')
    await page.getByLabel('Co vidí čidla čáry').selectOption({ label: 'čára vpravo' })
    await says(page, 'cara [0, 0, 1] okraj False')
    await page.getByLabel('Co vidí čidla čáry').selectOption({ label: 'okraj nebo zvednuté auto' })
    await says(page, 'okraj True')
    await page.getByLabel('Co ukázat kameře').selectOption('sign|left')
    await says(page, 'znacka left')
    await page.getByLabel('Napětí baterie').fill('6.5')
    await says(page, 'V 6.5')
    await held(page, page.getByLabel('Tlačítko USER na Robot HAT'), () => says(page, 'V 6.5 user 0'))
    await page.getByLabel('Co měří ultrazvuk').selectOption('wave')
    await page.waitForTimeout(1500)
    const far = [...(await terminal(page)).matchAll(/^cm (\d+) /gm)].map(m => +m[1]).slice(-8)
    assert.ok(new Set(far).size > 4, 'Ruka se nehýbe: ' + far)
    const [file] = await Promise.all([page.waitForEvent('download'), page.getByLabel('Uložit', { exact: true }).click()])
    const data = JSON.parse(await (await import('node:fs/promises')).readFile(await file.path(), 'utf8'))
    assert.deepEqual([data.car.world.senses.distance.mode, data.car.world.senses.shown.value], ['wave', 'left'])
    await page.getByRole('button', { name: 'Vrátit čidla do místnosti' }).click()
    await page.waitForFunction(() => document.querySelector('[aria-label="Co měří ultrazvuk"]').value === 'room')
    return page
  },
  async 'mikrofon a náklon'() {
    const page = await open(head + 'from robot_hat import ADXL345\nfrom picarx.stt import Vosk\nfrom time import sleep\nn = ADXL345()\nsluch = Vosk(language="cs")\ntext = sluch.listen()\nif "vpřed" in text:\n    print("rozumim")\nwhile n.read(2) > 0:\n    sleep(0.05)\nprint("prevraceno")')
    assert.ok(await page.getByLabel('Řekni autu').isDisabled())
    await run(page)
    await page.locator('.sense').getByRole('button', { name: 'vpřed', exact: true }).and(page.locator(':enabled')).click()
    await says(page, 'rozumim')
    await page.getByRole('button', { name: 'vzhůru nohama' }).click()
    await says(page, 'prevraceno')
    return page
  },
  async 'úzké okno a program bez ovládání'() {
    const page = await open(head + 'auto.forward(20)\nauto.stop()', 1024, 720)
    for (const name of ['Kamera', 'Senzory', 'Místnost']) {
      await page.locator('.carJump').getByRole('button', { name }).click()
      await page.waitForTimeout(700)
      assert.ok(await page.evaluate(n => { const a = document.querySelector('[data-jump="' + n + '"]').getBoundingClientRect(), b = document.querySelector('.carPanel').getBoundingClientRect(); return a.top < b.bottom - 40 && a.bottom > b.top + 40 }, name), name + ' není vidět')
    }
    const wide = await page.evaluate(() => { const p = document.querySelector('.carPanel'); return [p.scrollWidth, p.clientWidth, document.documentElement.scrollWidth, innerWidth] })
    assert.ok(wide[0] <= wide[1] + 1 && wide[2] <= wide[3] + 1, 'Panel přetéká: ' + wide)
    return page
  },
}
try {
  const failed = []
  await Promise.all(Object.entries(jobs).map(async ([name, job], i) => {
    try {
      const page = await job()
      if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/' + i + '.png' })
    } catch (e) { failed.push(name + ': ' + e.message) }
  }))
  assert.deepEqual([...failed, ...problems], [])
  console.log('Ovládání a senzory auta: vše prošlo')
} finally {
  await browser.close()
  await server?.close()
}
process.exit()
