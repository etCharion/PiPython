// Zkouška ukázek a Výuky pro PiCar-X. Po sestavení spusť node carlessons.mjs, nebo přidej URL nasazeného webu.
// Každý hotový program musí v simulaci splnit svůj cíl. Sestavení od nuly ověřuje node lessons.mjs --picar.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
const server = process.argv[2] ? null : await preview({ preview: { host: '127.0.0.1', port: 4173, strictPort: true } })
const site = process.argv[2] || 'http://127.0.0.1:4173/'
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] })
const problems = []
async function open() {
  const context = await browser.newContext({ viewport: { width: 1024, height: 720 } })
  const page = await context.newPage()
  page.setDefaultTimeout(12000)
  page.on('pageerror', e => problems.push(String(e).slice(0, 300)))
  page.on('dialog', d => d.accept(d.defaultValue()))
  await page.addInitScript(() => localStorage.setItem('pipython:platform', 'picar'))
  await page.goto(site)
  await page.locator('.brand').click()
  return page
}
const terminal = page => page.locator('#terminal-pane pre').innerText()
async function until(page, test, message, limit = 25000) {
  for (const end = Date.now() + limit; Date.now() < end; await page.waitForTimeout(100)) if (await test()) return
  throw Error(message + '\n' + (await terminal(page)).slice(-500))
}
const says = (page, text) => until(page, async () => (await terminal(page)).includes(text), 'Chybí „' + text + '“')
// Position and angle of the car on the plan.
const pose = async page => (await page.locator('.carPlan [aria-label="Auto"], .smallCar').first().getAttribute('transform')).match(/-?[\d.]+/g).map(Number)
const reaches = (page, test, message) => until(page, async () => test(...await pose(page)), message)
const safe = async page => assert.ok(!/spadlo|Chyba na řádku/.test(await terminal(page)), await terminal(page))
const done = page => says(page, '✓ Program skončil')
const press = async (page, keys) => { for (const k of keys) { await page.keyboard.press(k); await page.waitForTimeout(700) } }
const answer = async (page, label, text) => { await page.getByLabel(label).fill(text); await page.keyboard.press('Enter') }
const lit = (page, level, state = 'attached') => page.locator('[data-part=led][data-led-brightness="' + level + '"]').first().waitFor({ state })
const click = (page, part) => page.locator('[data-part=' + part + '] [data-part-body]').first().click()
// Waits for all values in the given order, for example the colours of a repeating program.
const passes = async (page, locator, values) => { for (const v of values) await until(page, async () => await locator.count() && (await locator.first().innerText().catch(() => '')).includes(v), 'Chybí ' + v) }
// Pulls a control on the tile to its edge and keeps holding it.
const drag = async (page, name, dx, dy) => {
  const b = await page.locator('[data-tile=' + name + ']').getByRole('slider').boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx * b.width * .48, y + dy * b.height * .48, { steps: 4 })
}
const turned = page => until(page, async () => +(await page.locator('.smallCar').getAttribute('data-pan')) !== 0, 'Kamera se neotočila')
// Moves a slider of a part, also when a step or the mouse would not hit the exact number.
const slide = (page, name, value, nth = 0) => page.getByRole('slider', { name: new RegExp(name) }).nth(nth).evaluate((input, value) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}, String(value))
const shows = (page, texts) => (async () => { for (const text of texts) await page.locator('.schematic').getByText(text, { exact: true }).first().waitFor({ state: 'attached' }) })()
const bits = async (page, list) => { for (const n of list) await page.locator('[data-bits="' + n + '"]').first().waitFor({ state: 'attached' }) }
const speed = async (page, list) => { for (const n of list) await until(page, async () => (await page.locator('.part', { hasText: 'DC motor' }).first().innerText()).includes(n + ' %'), 'Motor neběžel na ' + n + ' %') }
const goals = {
  'Tranzistor jako spínač': async p => { await lit(p, 100); await lit(p, 0); await lit(p, 100); await safe(p) },
  'Relé řízené pohybem': async p => { const rele = p.locator('.part', { hasText: 'Relay' }); await rele.getByText('rozepnuto').waitFor(); await p.getByRole('button', { name: 'Pohyb', exact: true }).click(); await rele.getByText('sepnuto', { exact: true }).waitFor(); await p.getByRole('button', { name: 'Ukončit pohyb' }).click(); await rele.getByText('rozepnuto').waitFor() },
  'Čerpadlo na chvíli': async p => { await p.locator('.part', { hasText: 'Čerpá' }).first().waitFor(); await done(p); await says(p, 'Hotovo'); await p.locator('.part', { hasText: 'Stojí' }).first().waitFor() },
  'Rozjezd motoru': async p => { await speed(p, [25, 50, 100, 0]); await done(p) },
  'Motor tam a zpět': async p => { await speed(p, [100, 0, -100, 0]); await done(p) },
  'Blikající LED na GPIO17': async p => { await lit(p, 100); await lit(p, 0); await lit(p, 100); await safe(p) },
  'Tlačítko a LED': async p => {
    await lit(p, 0)
    const hold = p.locator('.part', { hasText: 'Tlačítko' }).getByRole('button', { name: 'Podržet' })
    await hold.focus(); await p.keyboard.down('Enter'); await lit(p, 100); await p.keyboard.up('Enter'); await lit(p, 0)
  },
  'Semafor': async p => {
    const lights = async () => (await p.locator('[data-part=led]').evaluateAll(l => l.map(e => e.dataset.ledBrightness === '100' ? 1 : 0))).join('')
    for (const s of ['100', '110', '001', '010', '100']) await until(p, async () => await lights() === s, 'Semafor neukázal ' + s)
  },
  'Plynulé stmívání': async p => {
    // One step lasts 0.1 s, so the page itself records every change.
    const levels = await p.evaluate(() => new Promise(done => {
      const led = document.querySelector('[data-part=led]'), seen = []
      new MutationObserver(() => seen.push(+led.dataset.ledBrightness)).observe(led, { attributeFilter: ['data-led-brightness'] })
      setTimeout(() => done(seen), 6000)
    }))
    const steps = levels.slice(1).map((n, i) => n - levels[i])
    assert.ok(Math.max(...levels) === 100 && Math.min(...levels) === 0 && steps.filter(n => n > 0).length > 5 && steps.filter(n => n < 0).length > 5 && steps.every(n => Math.abs(n) < 45), levels.join(' '))
  },
  'Míchání barev': async p => { for (const c of ['255,0,0', '255,128,0', '0,0,255', '255,0,0']) await until(p, async () => (await p.locator('[data-rgb]').getAttribute('data-rgb')).split(',').every((n, i) => Math.abs(n - c.split(',')[i]) < 3), 'Chybí barva ' + c) },
  'Melodie z bzučáku': async p => { await passes(p, p.locator('.part', { hasText: 'Bzučák' }), ['262 Hz', '294 Hz', '330 Hz', '349 Hz', '392 Hz', 'Ticho']); await done(p) },
  'Přepínač s událostí': async p => { await p.waitForTimeout(1500); await click(p, 'button'); await lit(p, 100); await p.waitForTimeout(400); await click(p, 'button'); await lit(p, 0); await says(p, 'Stisk\nStisk') },
  'Alarm s čidlem pohybu': async p => { await p.waitForTimeout(1500); await p.getByRole('button', { name: 'Pohyb', exact: true }).click(); await says(p, 'Pohyb!'); await lit(p, 100); await p.locator('.part', { hasText: 'Hz' }).waitFor(); await p.getByRole('button', { name: 'Ukončit pohyb' }).click(); await p.locator('.part', { hasText: 'Ticho' }).waitFor(); await lit(p, 0) },
  'Servo jako závora': async p => {
    const at = n => until(p, async () => Math.abs(await p.locator('[data-part=servo] [data-angle]').getAttribute('data-angle') - n) < 2, 'Servo není v poloze ' + n)
    await at(90); await p.waitForTimeout(1200); await click(p, 'button'); await at(180); await at(90)
  },
  'Stmívač s potenciometrem': async p => { await says(p, '50 %'); await until(p, async () => { const n = +await p.locator('[data-part=led]').getAttribute('data-led-brightness'); return n > 45 && n < 55 }, 'LED nesvítí napůl'); await slide(p, 'Potenciometr', 100); await says(p, '100 %'); await lit(p, 100) },
  'Displej s číslicemi': async p => { await shows(p, ['   3', '   8']); await done(p) },
  'Ukazatel hladiny': async p => bits(p, [1, 1023, 0, 1]),
  'Binární čítač': async p => { await says(p, '\n5\n'); await safe(p) },
  'Odpočet na sedmisegmentu': async p => bits(p, [111, 63, 128, 111]),
  'Světlo a zvuk v místnosti': async p => { await says(p, 'Světlo 60 Zvuk 27'); await slide(p, 'Grove Light', 90); await says(p, 'Světlo 90 Zvuk 27') },
  'Souřadnice joysticku': async p => { await says(p, '50 50'); await slide(p, 'Osa X', 100); await says(p, '100 50'); await p.getByLabel('Stisk páčky').check(); await says(p, 'Stisk') },
  'Ultrazvukový metr': async p => { await says(p, '45 cm'); await slide(p, 'Vzdálenost', 0); await says(p, 'Bez odezvy') },
  'Klima na LCD': async p => shows(p, ['Teplota 22', 'Vlhkost 55']),
  'Počasí ve třídě': async p => says(p, '[35, 68]\n22 °C'),
  'Lampička, která se zapne sama': async p => { await says(p, '350 lx'); await lit(p, 0); await slide(p, 'BH1750', 100); await lit(p, 100) },
  'Hlídač tlaku': async p => { await says(p, '1013 hPa'); await lit(p, 0); await slide(p, 'BME280', 960); await lit(p, 100) },
  'Elektronická vodováha': async p => { await lit(p, 100); await slide(p, 'LIS3DH', 0.5); await lit(p, 0) },
  'Parkovací asistent': async p => { await says(p, '450 mm'); await slide(p, 'VL53L0X', 100); await says(p, 'Stop! 100 mm'); await lit(p, 100) },
  'Otoč motorem o čtvrt otáčky': async p => { const at = async () => +await p.locator('[data-part=stepper] [data-angle]').getAttribute('data-angle'); await until(p, async () => await at() > 900, 'Motor se neotočil'); await until(p, async () => await at() < 100, 'Motor se nevrátil') },
  'Běžící světlo na pásku': async p => { await p.locator('.schematic circle[fill="#5000a0"]').first().waitFor({ state: 'attached' }); await safe(p) },
  'Znak z klávesnice': async p => { await p.waitForTimeout(800); await p.locator('.keyMatrix').getByRole('button', { name: '7', exact: true }).click(); await says(p, '\n7\n7') },
  'Kresba na OLED': async p => { await done(p); await shows(p, ['Ahoj Pi!']) },
  'Světelný theremin': async p => { await says(p, 'Hz'); await slide(p, 'Fotorezistor', 0, 1); await says(p, 'Ticho') },
  'Ahoj, auto': async p => { await says(p, 'Ahoj, auto!\nBaterie 7.9 V'); await done(p) },
  'Rozjeď auto': async p => { await done(p); const [x, y, a] = await pose(p); assert.ok(x > 85 && y > 105 && a > 30, [x, y, a].join()) },
  'Zrychluj postupně': async p => { await says(p, 'Rychlost 100'); await done(p); assert.ok((await pose(p))[0] > 130) },
  'Jeď do čtverce': async p => { await done(p); const [x, y] = await pose(p); assert.ok(Math.hypot(x - 120, y - 60) < 30, x + ' ' + y) },
  'Zastav před zdí': async p => { await done(p); assert.match(await terminal(p), /Stojím 2\d(\.\d+)? cm před zdí/) },
  'Přikývni a zavrť hlavou': done,
  'Zahraj melodii': async p => { await done(p); assert.match(await terminal(p), /C4\nD4\nE4\nC4\nC4\nD4\nE4\nC4/) },
  'Parkovací senzor': async p => { await done(p); const [x] = await pose(p); assert.ok(x > 180 && x < 210, String(x)) },
  'Vyhni se překážce': async p => { await reaches(p, (x, y) => Math.abs(y - 100) > 25, 'Auto neuhnulo'); await safe(p) },
  'Změř podlahu': async p => { await done(p); const n = +(await terminal(p)).match(/Hranice ([\d.]+)/)[1]; assert.ok(n > 900 && n < 1150, String(n)) },
  'Řiď auto klávesnicí': async p => { await says(p, 'W vpřed'); await press(p, ['w', 'd', 'k']); await done(p); const [x, y] = await pose(p); assert.ok(x > 75 && y > 100, x + ' ' + y) },
  'Jeď a foť': async p => { await says(p, 'W vpřed'); await press(p, ['w', 'f', 'f', 'k']); await done(p); await p.getByRole('button', { name: '📷 fotka_2.jpg' }).waitFor() },
  'Natoč jízdu': async p => { await done(p); assert.match(await terminal(p), /🎞 .*jizda_\d\d-\d\d-\d\d/) },
  'Sleduj čáru': async p => { await reaches(p, (x, y) => y > 150, 'Auto neobjelo zatáčku'); const [x, y] = await pose(p); assert.ok(Math.abs(Math.hypot((x - 150) / 105, (y - 100) / 65) - 1) < .25, x + ' ' + y) },
  'Nespadni ze stolu': async p => { await says(p, 'Okraj!'); await p.waitForTimeout(3000); await safe(p) },
  'Vrať se na čáru': async p => { await reaches(p, x => x > 225, 'Auto nedojelo po čáře'); await safe(p) },
  'Otoč kameru za tváří': async p => { await until(p, async () => /[12]\d ?°|[12]\d\./.test(await p.locator('.carPanel').innerText()), 'Kamera se neotočila'); await safe(p) },
  'Jeď za červenou': async p => { await reaches(p, (x, y) => x > 165 && y < 90, 'Auto nedojelo ke kartě'); await safe(p) },
  'Pozor, chodec': async p => { await says(p, 'Chodec!\n♪ car-double-horn.wav'); const [x] = await pose(p); assert.ok(x < 160, String(x)) },
  'Poslechni značky': async p => { await done(p); assert.match(await terminal(p), /left\nright\nstop/) },
  'Program v QR kódu': async p => { await done(p); assert.match(await terminal(p), /vpřed\nvpravo\nvpřed\nvlevo/); assert.ok((await pose(p))[1] > 125) },
  'Blikej za jízdy': async p => { await until(p, async () => /LED/.test(await p.locator('.carPanel').innerText()), 'Chybí LED'); await done(p); assert.ok(Math.abs((await pose(p))[0] - 60) < 8) },
  'Nouzové tlačítko': async p => { await says(p, 'Libovolná klávesa'); await reaches(p, (x, y) => Math.hypot(x - 60, y - 100) > 15, 'Auto nejede'); await p.keyboard.press('Space'); await done(p); await says(p, 'Auto stojí'); const a = await pose(p); await p.waitForTimeout(500); assert.deepEqual(await pose(p), a); await safe(p) },
  'Poslouchej povely': async p => { await says(p, '🔊 Poslouchám'); await answer(p, /Auto poslouchá/, 'jeď prosím vpřed'); await reaches(p, x => x > 75, 'Auto neposlechlo'); await answer(p, /Auto poslouchá/, 'konec'); await says(p, '🔊 Končím') },
  'Povídej si s umělou inteligencí': async p => { await answer(p, 'Zeptej se:', 'Jak se máš?'); await says(p, '🔊 Mám nabitou baterii'); await answer(p, 'Zeptej se:', 'konec'); await done(p) },
  'Popiš, co vidíš': async p => { await done(p); assert.match(await terminal(p), /🔊 Na snímku vidím/) },
  'Ovládej auto telefonem': async p => {
    const stick = p.locator('.padStick')
    await p.locator('.padReceived code').first().waitFor()
    const b = await stick.boundingBox()
    await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
    await p.mouse.down()
    await p.mouse.move(b.x + b.width / 2, b.y + 8, { steps: 4 })
    await reaches(p, x => x > 75, 'Auto neposlechlo joystick')
    await p.mouse.up()
  },
  'Dvě páčky': async p => {
    await drag(p, 'jizda', 0, -1); await reaches(p, x => x > 75, 'Auto neposlechlo levou páčku'); await p.mouse.up()
    await drag(p, 'pohled', 1, 0); await p.locator('.padReceived').getByText('pohled → [100,0]').waitFor(); await p.waitForTimeout(400); await turned(p); await p.mouse.up()
  },
  'Plyn a kříž pro kameru': async p => {
    await drag(p, 'plyn', 0, -1); await reaches(p, x => x > 75, 'Auto neposlechlo plyn'); await p.mouse.up()
    const b = await p.getByLabel('pohled vlevo').boundingBox()
    await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.waitForTimeout(900); await turned(p); await p.mouse.up()
  },
  'Hledej poklad': async p => { await says(p, '🔊 Najdi '); await press(p, ['w', 's']); await safe(p); assert.match(await terminal(p), /Najdi (červenou|zelenou|modrou)/) },
  'Hlasový asistent': async p => { await answer(p, 'Auto čeká na oslovení', 'ahoj auto'); await answer(p, /Auto poslouchá/, 'Kolik je hodin?'); await says(p, 'Slyším kolik je hodin'); await says(p, '🔊 Simulovaná odpověď') },
}
async function sample(name) {
  const page = await open()
  try {
    await page.locator('.projectChoices').getByRole('button', { name, exact: true }).click()
    await page.locator('aside nav button', { hasText: 'Výuka' }).waitFor()
    await page.getByLabel('Simulovat', { exact: true }).click()
    await goals[name](page)
  } catch (e) { throw Error(name + ': ' + e.message) }
  finally { await page.context().close() }
}
async function course() {
  const page = await open(), body = page.locator('.courseBody')
  const names = await page.locator('.projectChoices .exampleTitle').allTextContents()
  assert.deepEqual([...names].sort(), Object.keys(goals).sort())
  await page.getByLabel('Součástka').selectOption('button')
  assert.deepEqual((await page.locator('.projectChoices .exampleTitle').allTextContents()).sort(), ['Přepínač s událostí', 'Servo jako závora', 'Tlačítko a LED'].sort())
  await page.getByLabel('Součástka').selectOption('')
  // Projects with the car carry its label, projects with a circuit do not.
  const tags = page.getByRole('button', { name: /^Štítky/ }), tag = name => page.getByRole('checkbox', { name, exact: true })
  await tags.click()
  await tag('PiCar-X').check()
  await page.locator('.projectChoices').getByRole('button', { name: 'Semafor', exact: true }).waitFor({ state: 'detached' })
  assert.equal(await page.locator('.projectChoices .exampleTitle').count(), 31)
  await tag('PiCar-X').uncheck()
  await tag('Kamera').check()
  assert.ok(await page.locator('.projectChoices .lesson').count() < names.length)
  await page.locator('.projectChoices').getByRole('button', { name: 'Zastav před zdí', exact: true }).waitFor({ state: 'detached' })
  // Another tag adds its projects, the choice is kept after the page is loaded again.
  const cameras = await page.locator('.projectChoices .lesson').count()
  await tag('Zvuk a hudba').check()
  assert.ok(await page.locator('.projectChoices .lesson').count() > cameras)
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('pipython:tags')).picar), ['Kamera', 'Zvuk a hudba'])
  await page.getByRole('button', { name: 'Zrušit výběr', exact: true }).click()
  await page.keyboard.press('Escape')
  await page.locator('.projectChoices').getByRole('button', { name: 'Zastav před zdí', exact: true }).click()
  const lessons = () => page.locator('aside nav button', { hasText: 'Výuka' }).click()
  await lessons()
  assert.equal(await page.locator('.courseHead button', { hasText: 'Obvod' }).count(), 0)
  assert.doesNotMatch(await body.innerText(), /Pic[ou]\b|vodič|GPIO/)
  // Pojem vede do wiki a zpátky, principy pro auto v ní nechybí.
  await body.getByRole('button', { name: 'Ultrazvuk', exact: true }).click()
  await page.locator('details[data-topic="g:ultrazvuk"][open]').waitFor()
  await page.getByText('Principy · Auto', { exact: true }).waitFor()
  await page.getByRole('button', { name: '‹ Zpět' }).click()
  await page.getByRole('button', { name: 'Začít ›' }).click()
  await body.locator('.lessonBlocks svg').first().waitFor()
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Další ›' }).click()
  await body.getByText('Na skutečném autě', { exact: true }).waitFor()
  assert.match(await body.innerText(), /3 \/ 3/)
  await page.getByRole('button', { name: 'Diagram', exact: true }).click()
  await page.locator('.logic').getByText('auto.get_distance() > 30').first().waitFor()
  // Restart vrátí místnost, ale program nechá být.
  await page.locator('aside nav button', { hasText: 'Auto' }).click()
  await page.getByLabel('Co přidat do místnosti').selectOption('sign')
  await page.getByRole('button', { name: '＋ Přidat', exact: true }).click()
  assert.equal(await page.locator('.carPlan .carItem').count(), 3)
  await lessons()
  await page.locator('.courseHead summary').click()
  await page.getByRole('button', { name: 'Obnovit jen místnost' }).click()
  await page.locator('aside nav button', { hasText: 'Auto' }).click()
  assert.equal(await page.locator('.carPlan .carItem').count(), 2)
  await lessons()
  await page.locator('.courseHead summary').click()
  await page.getByRole('button', { name: 'Vymazat jen kód' }).click()
  await body.getByRole('button', { name: 'Doplnit importy podle vzoru' }).click()
  await body.getByText('✓ from picarx import Picarx').waitFor()
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Stránka přetéká')
  // Uložený projekt si lekci pamatuje.
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByLabel('Uložit', { exact: true }).click()])
  const path = await file.path()
  await page.locator('input[accept=".pipython,.py"]').setInputFiles({ name: 'a.pipython', mimeType: 'application/json', buffer: await (await import('node:fs/promises')).readFile(path) })
  await page.locator('aside nav button', { hasText: 'Výuka' }).waitFor()
  await page.context().close()
}
// A project with its own circuit follows the same course as on the Pico, only for the Raspberry Pi.
async function wired() {
  const page = await open(), body = page.locator('.courseBody')
  await page.locator('.projectChoices').getByRole('button', { name: 'Tlačítko a LED', exact: true }).click()
  await page.locator('aside nav button', { hasText: 'Výuka' }).click()
  const intro = await body.innerText()
  assert.match(intro, /Raspberry Pi 4, nepájivé pole a \d/)
  assert.doesNotMatch(intro, /Pic[ou]\b|Ukázat auto|místnost/i)
  await page.locator('.courseHead summary').click()
  await page.getByRole('button', { name: 'Vymazat jen zapojení' }).click()
  // The restart leads straight to the first step of the wiring.
  for (let i = 0; ; i++) {
    const text = await body.innerText()
    assert.doesNotMatch(text, /Pic[ou]\b|\bGP\d|\(pin |VBUS/, text)
    if (/Na skutečném Raspberry Pi/.test(text)) break
    assert.ok(i < 20, 'Výuka nekončí')
    await page.getByRole('button', { name: 'Další ›' }).click()
  }
  assert.match(await body.innerText(), /Zapojení podle vzoru · 0 \/ \d/)
  await page.locator('.courseHead button', { hasText: 'Obvod' }).click()
  await body.getByRole('button', { name: 'Sestavit na poli' }).click()
  await page.locator('.pinned').waitFor()
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Stránka přetéká')
  await page.context().close()
}
// Příprava klíče a souborů. Odkaz musí být v úvodu lekce, v kroku s importem i v okně připojení.
async function prepared() {
  const page = await open(), body = page.locator('.courseBody')
  const guide = id => page.locator('details[data-topic="n:' + id + '"][open]')
  const fits = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Stránka přetéká')
  await page.locator('.projectChoices').getByRole('button', { name: 'Povídej si s umělou inteligencí', exact: true }).click()
  await page.locator('aside nav button', { hasText: 'Výuka' }).click()
  const key = body.locator('.guideLinks').getByRole('button', { name: 'Klíč pro AI Vibe a soubor secret.py' })
  await key.click()
  await guide('klic').getByText('Uložit do Raspberry Pi').waitFor()
  assert.equal(await guide('klic').locator('.guideSteps li').count(), 5)
  await fits()
  if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/navod.png' })
  await page.getByRole('button', { name: '‹ Zpět' }).click()
  if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/lekce.png' })
  await page.getByRole('button', { name: 'Začít ›' }).click()
  await body.getByText('Než to spustíš doopravdy').waitFor()
  if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/krok.png' })
  await key.click()
  await guide('klic').waitFor()
  await page.getByLabel('Připojit Raspberry Pi').click()
  const connect = page.locator('.carConnect')
  if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/pripojeni.png' })
  await connect.getByRole('button', { name: 'Reproduktor, český hlas a mikrofon' }).click()
  await connect.waitFor({ state: 'detached' })
  await guide('zvuk').getByRole('button', { name: 'návod k souborům' }).click()
  await guide('soubory').waitFor()
  await page.getByRole('button', { name: 'Návody', exact: true }).click()
  assert.equal(await page.locator('.wiki details').count(), 7)
  await page.getByLabel('Hledat ve wiki').fill('secret.py')
  assert.match(await page.locator('.wiki summary').first().innerText(), /secret\.py/)
  await page.context().close()
}
try {
  const jobs = [course, wired, prepared, ...Object.keys(goals).map(name => () => sample(name))], failed = []
  await Promise.all([...Array(5)].map(async () => { for (let job; job = jobs.shift();) await job().catch(e => failed.push(e.message)) }))
  assert.deepEqual([...failed, ...problems], [])
  console.log('Výuka PiCar-X: vše prošlo')
} finally {
  await browser.close()
  await server?.close()
}
process.exit()
