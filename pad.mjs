// Zkouška vlastního ovladače auta. Po sestavení spusť node pad.mjs, nebo přidej URL nasazeného webu.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { preview } from 'vite'
const server = process.argv[2] ? null : await preview({ preview: { host: '127.0.0.1', port: 4194, strictPort: true } })
const site = process.argv[2] || 'http://127.0.0.1:4194/'
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] })
const problems = []
async function open(code, width = 1366, height = 768, touch = false) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch })
  const page = await context.newPage()
  page.setDefaultTimeout(12000)
  page.on('pageerror', e => problems.push(String(e).slice(0, 300)))
  page.on('dialog', d => { if (d.type() !== 'prompt') problems.push('Dialog prohlížeče: ' + d.message()); void d.accept(d.defaultValue()) })
  await page.addInitScript(() => {
    localStorage.setItem('pipython:platform', 'picar')
    // Náhradní gamepad, skutečný se v prohlížečové zkoušce připojit nedá.
    window.testPad = null
    navigator.getGamepads = () => [window.testPad]
    window.plug = (axes, pressed = [], mapping = 'standard') => {
      window.testPad = axes && { id: 'Zkušební gamepad (Vendor: 1)', index: 0, connected: true, mapping, axes, buttons: [...Array(17).keys()].map(i => ({ pressed: pressed.includes(i), value: +pressed.includes(i) })) }
      window.dispatchEvent(new Event(axes ? 'gamepadconnected' : 'gamepaddisconnected'))
    }
  })
  await page.goto(site)
  if (code !== null) await load(page, 'zkouska.py', code)
  return page
}
async function load(page, name, data) {
  await page.locator('input[accept=".pipython,.py"]').setInputFiles({ name, mimeType: 'text/plain', buffer: Buffer.from(data) })
  await page.locator('.project', { hasText: 'zkouska' }).waitFor()
}
const tab = (page, name) => page.locator('aside > nav').getByRole('button', { name, exact: true }).click()
const terminal = page => page.locator('#terminal-pane pre').innerText()
async function until(page, test, message, limit = 15000) {
  for (const end = Date.now() + limit; Date.now() < end; await page.waitForTimeout(60)) if (await test()) return
  throw Error(message + '\n' + (await terminal(page)).slice(-400))
}
const says = (page, text) => until(page, async () => (await terminal(page)).includes(text), 'Chybí „' + text + '“')
const run = page => page.getByLabel('Simulovat', { exact: true }).click()
const tile = (page, name) => page.locator('[data-tile="' + name + '"]')
const middle = async l => { const b = await l.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2, b] }
const received = (page, text) => page.getByLabel('Co program dostává').getByText(text, { exact: true }).waitFor()
const project = async page => {
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByLabel('Uložit', { exact: true }).click()])
  return readFile(await file.path(), 'utf8')
}
const layout = async (page, name) => { await page.getByRole('button', { name: 'Rozložení', exact: true }).click(); await page.locator('.padLayouts').getByRole('button', { name }).click() }
const fits = async page => {
  const faults = await page.evaluate(() => {
    const board = document.querySelector('.padBoard').getBoundingClientRect(), all = [...document.querySelectorAll('.padTile')].map(e => [e.dataset.tile, e.getBoundingClientRect()])
    const out = all.filter(([, r]) => r.left < board.left - 1 || r.right > board.right + 1 || r.top < board.top - 1 || r.bottom > board.bottom + 1 || r.right > innerWidth + 1).map(([n]) => n + ' je mimo')
    all.forEach(([n, a], i) => all.slice(i + 1).forEach(([m, b]) => { if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push(n + ' překrývá ' + m) }))
    if (document.documentElement.scrollWidth > innerWidth + 1) out.push('stránka přetéká')
    return out
  })
  assert.deepEqual(faults, [])
}
const reading = names => 'from sunfounder_controller import SunFounderController\nfrom time import sleep\novladac = SunFounderController()\novladac.start()\nold = None\nwhile True:\n    new = [' + names.map(n => 'ovladac.get("' + n + '")').join(', ') + ']\n    if new != old:\n        print(*new)\n    old = new\n    sleep(0.03)'
const jobs = {
  async 'složení od nuly, program, přejmenování, Zpět a uložení'() {
    const page = await open('')
    await tab(page, 'Ovladač')
    await layout(page, /Prázdná plocha/)
    await page.getByRole('button', { name: 'Hotovo' }).waitFor()
    for (const name of ['Plyn', 'Volant', 'Tlačítko', 'Dálkoměr', 'Kamera']) await page.getByRole('button', { name: 'Přidat: ' + name, exact: true }).click()
    assert.equal(await page.locator('.padTile').count(), 5)
    await fits(page)
    // Přetažení na obsazené místo odsune ostatní, za roh se mění velikost.
    const [fx, fy] = await middle(tile(page, 'plyn')), [tx, ty] = await middle(tile(page, 'kamera'))
    await page.mouse.move(fx, fy); await page.mouse.down(); await page.mouse.move(tx, ty, { steps: 6 }); await page.mouse.up()
    await fits(page)
    assert.ok(Math.abs((await middle(tile(page, 'plyn')))[0] - tx) < 40, 'Prvek se nepřesunul')
    const wide = (await tile(page, 'plyn').boundingBox()).width, corner = tile(page, 'plyn').locator('.padCorner'), [cx, cy] = await middle(corner)
    await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + 60, cy + 5, { steps: 4 }); await page.mouse.up()
    assert.ok((await tile(page, 'plyn').boundingBox()).width > wide + 20, 'Prvek se nezvětšil')
    await fits(page)
    // Klávesnice: posun, velikost a odebrání.
    await tile(page, 'tlacitko').focus()
    const place = () => tile(page, 'tlacitko').evaluate(e => e.style.gridArea)
    const before = await place()
    await page.keyboard.press('Shift+ArrowRight')
    assert.notEqual(await place(), before)
    await tile(page, 'dalkomer').focus()
    await page.keyboard.press('Delete')
    await tile(page, 'dalkomer').waitFor({ state: 'detached' })
    await page.getByRole('button', { name: 'Zpět', exact: true }).click()
    await tile(page, 'dalkomer').waitFor()
    // Program vznikne podle prvků, jméno se mění na obou místech a Zpět vrátí obojí.
    await page.getByRole('button', { name: 'Vložit program k tomuto ovladači' }).click()
    await until(page, async () => /get\("plyn"\)/.test(JSON.parse(await project(page)).code), 'Program se nevložil')
    await tile(page, 'plyn').click()
    await page.getByText('Program ho čte.').waitFor()
    const name = page.locator('.padSettings').getByLabel('Jméno')
    await name.fill('volant'); await name.press('Enter')
    await page.getByText('Jméno volant už má jiný prvek.').waitFor()
    await name.fill('a"b'); await name.press('Enter')
    await page.getByText(/bez uvozovek/).waitFor()
    await name.fill('rychlost auta'); await name.press('Enter')
    await tile(page, 'rychlost auta').waitFor()
    const saved = await project(page), data = JSON.parse(saved)
    assert.match(data.code, /plyn = ovladac\.get\("rychlost auta"\)/)
    assert.ok(data.car.pad.items.some(i => i.name === 'rychlost auta'))
    assert.equal(data.format, 1)
    await page.locator('.blockPanel').click({ position: { x: 500, y: 20 } })
    await page.keyboard.press('Control+z')
    await tile(page, 'plyn').waitFor()
    assert.match(JSON.parse(await project(page)).code, /get\("plyn"\)/)
    // Obnovený soubor má stejný ovladač a program ho čte.
    await load(page, 'zkouska.pipython', saved)
    await tile(page, 'rychlost auta').waitFor()
    await fits(page)
    await run(page)
    await received(page, 'rychlost auta → 0')
    const [x, y, b] = await middle(tile(page, 'rychlost auta').getByRole('slider'))
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, b.y + 4, { steps: 4 })
    await until(page, async () => +(await tile(page, 'rychlost auta').getByRole('slider').getAttribute('aria-valuenow')) > 80, 'Plyn nejde nahoru')
    await page.mouse.up()
    await received(page, 'rychlost auta → 0')
    return page
  },
  async 'dvě páčky současně dotykem na telefonu'() {
    const page = await open(null, 800, 360, true)
    await tab(page, 'Ovladač')
    await layout(page, /Dvě páčky/)
    await page.getByRole('button', { name: 'Vložit program k tomuto ovladači' }).click()
    await page.getByRole('button', { name: 'Nahradit' }).click()
    await page.getByLabel('Ovladač na celou obrazovku').click()
    await page.getByLabel('Spustit simulaci').click()
    await page.getByText('Simulace běží').waitFor()
    await fits(page)
    const small = await page.evaluate(() => [...document.querySelectorAll('.padPanel.full .padBar button')].map(e => e.getBoundingClientRect()).filter(r => r.width < 40 || r.height < 36).length)
    assert.equal(small, 0, 'Tlačítka lišty jsou na prst malá')
    const cdp = await page.context().newCDPSession(page), left = tile(page, 'jizda').getByRole('slider'), right = tile(page, 'pohled').getByRole('slider')
    const [lx, ly, l] = await middle(left), [rx, ry, r] = await middle(right), now = s => s.getAttribute('aria-valuetext')
    assert.ok(l.width >= 100, 'Páčka je malá: ' + l.width)
    const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) })
    await touch('touchStart', [[lx, ly]])
    await touch('touchStart', [[lx, ly], [rx, ry]])
    await touch('touchMove', [[lx, ly - l.height / 2], [rx + r.width / 2, ry]])
    await until(page, async () => await now(left) === 'x 0, y 100' && await now(right) === 'x 100, y 0', 'Páčky nejdou ovládat zároveň: ' + await now(left) + ' | ' + await now(right))
    await page.waitForFunction(() => /rotate/.test(document.querySelector('.smallCar').getAttribute('transform')) && +document.querySelector('.smallCar').getAttribute('transform').match(/[\d.]+/)[0] > 75)
    await touch('touchEnd', [[rx + r.width / 2, ry]])
    await touch('touchEnd', [])
    await until(page, async () => await now(left) === 'x 0, y 0' && await now(right) === 'x 0, y 0', 'Po puštění nejsou páčky v klidu')
    assert.ok(await page.evaluate(() => document.fullscreenElement), 'Celá obrazovka se nezapnula')
    await page.getByLabel('Zastavit simulaci').click()
    await page.getByText('Program neběží').waitFor()
    await page.getByLabel('Ukončit celou obrazovku').click()
    await page.locator('.padPanel.full').waitFor({ state: 'detached' })
    assert.equal(await page.evaluate(() => document.fullscreenElement), null)
    return page
  },
  async 'plyn a kříž, klid po ztrátě okna a při úpravách'() {
    const page = await open('', 1024, 720)
    await tab(page, 'Ovladač')
    await layout(page, /Plyn a kříž/)
    await page.getByRole('button', { name: 'Vložit program k tomuto ovladači' }).click()
    await run(page)
    await received(page, 'pohled → "stop"')
    await fits(page)
    const right = page.getByLabel('pohled vpravo'), [x, y] = await middle(right)
    await page.mouse.move(x, y); await page.mouse.down()
    await received(page, 'pohled → "right"')
    await page.waitForTimeout(400)
    // Palec sjede z jedné šipky na druhou bez zvednutí.
    const [ux, uy] = await middle(page.getByLabel('pohled nahoru'))
    await page.mouse.move(ux, uy, { steps: 5 })
    await received(page, 'pohled → "forward"')
    await page.mouse.up()
    await received(page, 'pohled → "stop"')
    const gas = tile(page, 'plyn').getByRole('slider'), [gx, gy, g] = await middle(gas)
    for (const leave of [() => page.evaluate(() => window.dispatchEvent(new Event('blur'))), () => page.getByRole('button', { name: 'Upravit' }).focus().then(() => page.keyboard.press('Enter'))]) {
      await page.mouse.move(gx, gy); await page.mouse.down(); await page.mouse.move(gx, g.y + 3, { steps: 3 })
      await received(page, 'plyn → 100').catch(() => { throw Error('Plyn nedošel do programu') })
      await leave()
      await until(page, async () => await gas.count() === 0 || await gas.getAttribute('aria-valuenow') === '0', 'Plyn drží dál')
      await page.mouse.up()
    }
    await page.getByRole('button', { name: 'Hotovo' }).click()
    await received(page, 'plyn → 0')
    // Kamera se podle kroků kříže opravdu otočila.
    await tab(page, 'Auto')
    assert.match(await page.locator('.carValues').innerText(), /Kamera\s+[1-9]\d?°/)
    return page
  },
  async 'gamepad, zkouška, naučení a odpojení'() {
    const page = await open(reading(['jizda', 'plyn', 'klakson']))
    await tab(page, 'Ovladač')
    await run(page)
    await says(page, '[0, 0] 0 False')
    await tab(page, 'Zapojení')
    await page.evaluate(() => plug([0, 0, 0, 0]))
    await page.locator('.padNews').getByText('Zkušební gamepad je připojený.').waitFor()
    // Gamepad řídí i ve chvíli, kdy je vidět jiná záložka.
    await page.evaluate(() => plug([1, 0, 0, 0], [7]))
    await says(page, '[100, 0] 100 False').catch(async e => { throw Error(e.message + await page.locator('.padNews').innerText()) })
    await page.locator('.padNews').getByRole('button', { name: 'Ovladač' }).click()
    await page.getByLabel(/^Gamepad Zkušební gamepad je připojený/).click()
    await page.locator('.padTest .moved', { hasText: 'plyn' }).getByText('100').waitFor()
    await page.evaluate(() => plug(null))
    await page.locator('.padNews').getByText(/odpojil.*v klidu/).waitFor()
    await until(page, async () => (await terminal(page)).trimEnd().endsWith('[0, 0] 0 False'), 'Po odpojení nejsou hodnoty v klidu')
    await page.evaluate(() => plug([0, 0, 0, 0]))
    await page.getByRole('button', { name: 'Upravit' }).click()
    await tile(page, 'klakson').click()
    await page.getByRole('button', { name: 'Naučit' }).click()
    await page.evaluate(() => plug([0, 0, 0, 0], [5]))
    await until(page, async () => await page.getByLabel('Na gamepadu').inputValue() === 'b5', 'Tlačítko se nenaučilo')
    await page.evaluate(() => plug([0, 0, 0, 0]))
    await page.waitForTimeout(100)
    await page.getByRole('button', { name: 'Hotovo' }).click()
    await page.evaluate(() => plug([0, 0, 0, 0], [5]))
    await says(page, '[0, 0] 0 True')
    // Neznámé rozložení na sebe upozorní.
    await page.evaluate(() => plug(null)); await page.waitForTimeout(120)
    await page.evaluate(() => plug([0, 0], [], ''))
    await page.locator('.padNews').getByText(/nezná rozložení/).waitFor()
    return page
  },
  async 'klávesy, vývod Robot HAT a chybějící prvek'() {
    const page = await open('from readchar import readkey\nfrom robot_hat import ADC, Pin\nfrom time import sleep\nprint("cekam")\nk = readkey()\nprint("mam", k)\na = ADC("A3")\nt = Pin("D0", Pin.IN, Pin.PULL_UP)\nwhile t.value():\n    sleep(0.02)\nprint("vyvod", a.read() > 3000)')
    await tab(page, 'Ovladač')
    // Plocha podle programu nabídne klávesy sama.
    await tile(page, 'jizda').waitFor()
    await page.getByRole('button', { name: 'Upravit' }).click()
    for (const name of ['Posuvník', 'Tlačítko']) {
      await page.getByRole('button', { name: 'Přidat: ' + name, exact: true }).click()
      await page.getByLabel('Posílá').selectOption('pin')
    }
    assert.equal(await page.locator('.padSettings label', { hasText: /^Vývod/ }).locator('select').inputValue(), 'D0')
    await page.getByText(/Na skutečném autě rozhoduje součástka/).waitFor()
    await page.getByRole('button', { name: 'Hotovo' }).click()
    const slider = tile(page, 'posuvnik').getByRole('slider'), [sx, sy, s] = await middle(slider)
    await page.mouse.click(s.x + s.width - 4, sy)
    assert.equal(await slider.getAttribute('aria-valuenow'), '100', 'Posuvník nezůstal na místě')
    await run(page)
    await says(page, 'cekam')
    await page.waitForTimeout(300)
    await page.getByLabel('jizda vlevo').click({ delay: 60 })
    await says(page, 'mam a')
    await page.waitForTimeout(200)
    const push = tile(page, 'tlacitko').getByRole('button'), [px, py] = await middle(push)
    await page.mouse.move(px, py); await page.mouse.down()
    await says(page, 'vyvod True')
    await page.mouse.up()
    // Program čte jméno, které na ploše není. Jedno kliknutí ho přidá.
    const saved = JSON.parse(await project(page))
    await load(page, 'zkouska.pipython', JSON.stringify({ ...saved, layout: undefined, code: reading(['svetla']) + '\n    ovladac.set("teplota", 21)' }))
    await tab(page, 'Ovladač')
    await page.getByText(/Program čte prvek svetla/).waitFor()
    await page.getByRole('button', { name: 'Přidat na plochu' }).click()
    await tile(page, 'svetla').waitFor()
    await run(page)
    await tile(page, 'teplota').getByText('21').waitFor()
    return page
  },
  async 'zvětšený panel, celá obrazovka a úpravy v ní'() {
    const page = await open('')
    await tab(page, 'Ovladač')
    await layout(page, /Dvě páčky/)
    const inside = async () => assert.ok(await page.evaluate(() => { const b = document.querySelector('.padBoard').getBoundingClientRect(); return b.bottom <= innerHeight + 1 && b.height > innerHeight * .55 && b.width > innerWidth * .6 }), 'Plocha nevyužívá okno')
    await page.locator('[title="Zvětšit panel"]').click()
    await fits(page); await inside()
    await page.getByLabel('Ovladač na celou obrazovku').click()
    await page.locator('.padPanel.full').waitFor()
    await fits(page); await inside()
    await page.getByRole('button', { name: 'Upravit' }).click()
    await tile(page, 'pohled').click()
    await page.locator('.padSettings').getByLabel('Jméno').waitFor()
    await fits(page)
    await page.getByRole('button', { name: 'Přidat: Přepínač' }).click()
    await fits(page)
    await page.getByRole('button', { name: 'Hotovo' }).click()
    // Nahrazení programu se ptá přímo v ovladači, dialog prohlížeče by celou obrazovku ukončil.
    await page.getByLabel('Ovladač na celou obrazovku').or(page.getByLabel('Ukončit celou obrazovku')).click()
    await page.locator('.padPanel.full').waitFor({ state: 'detached' })
    await tab(page, 'Auto')
    const plan = await page.locator('.carPlan').boundingBox(), scene = await page.locator('.carPanel .carScene').first().boundingBox()
    assert.ok(plan.height < 768 * .75 && scene.x > plan.x, 'Zvětšený panel Auto nemá části vedle sebe')
    return page
  },
  async 'dva kříže a klávesy dostanou program, který jede'() {
    const page = await open('')
    const at = async () => (await page.locator('.smallCar').getAttribute('transform')).match(/-?[\d.]+/g).map(Number), pan = async () => +await page.locator('.smallCar').getAttribute('data-pan')
    await tab(page, 'Ovladač')
    await layout(page, /Prázdná plocha/)
    for (const name of ['Směrový kříž', 'Směrový kříž', 'Místnost']) await page.getByRole('button', { name: 'Přidat: ' + name, exact: true }).click()
    for (const keys of [false, true]) {
      if (keys) {
        await page.getByRole('button', { name: 'Upravit' }).click()
        for (const [name, letters] of [['kriz', 'wasd'], ['kriz2', 'ijkl']]) {
          await tile(page, name).click()
          await page.getByLabel('Posílá').selectOption('keys')
          for (const [n, k] of [...letters].entries()) { await page.locator('.keyCatch button').nth(n).click(); await page.keyboard.press(k) }
        }
      }
      await page.getByRole('button', { name: 'Vložit program k tomuto ovladači' }).click()
      if (keys) await page.getByRole('button', { name: 'Nahradit' }).click()
      await page.getByRole('button', { name: 'Hotovo' }).click()
      await run(page)
      await page.locator('.padBoard.live').waitFor()
      await page.waitForTimeout(600)
      const hold = async (label, test, message) => { const [x, y] = await middle(page.getByLabel(label, { exact: true })); await page.mouse.move(x, y); await page.mouse.down(); await until(page, test, message); await page.mouse.up() }
      const [x] = await at()
      await hold('kriz nahoru', async () => (await at())[0] > x + 8, 'Auto nejede, klávesy: ' + keys)
      await hold('kriz2 vpravo', async () => await pan() > 5, 'Kamera se neotáčí, klávesy: ' + keys)
      await page.getByLabel('Zastavit', { exact: true }).first().click()
    }
    return page
  },
  async 'nic nezůstane držené a zprávy vracejí jen svou změnu'() {
    const page = await open(reading(['jizda', 'plyn']))
    await tab(page, 'Ovladač')
    await run(page)
    await says(page, '[0, 0] 0')
    const last = text => until(page, async () => (await terminal(page)).trimEnd().endsWith(text), 'Naposledy nepřišlo ' + text)
    const pull = async name => { const [x, y, b] = await middle(tile(page, name).getByRole('slider')); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, b.y + 2, { steps: 3 }) }
    // Záložka se přepne, zatímco prst drží páčku.
    await pull('jizda'); await last('[0, 100] 0')
    await page.evaluate(() => [...document.querySelectorAll('aside > nav button')].find(b => b.textContent === 'Auto').click())
    await last('[0, 0] 0')
    await page.mouse.up()
    await tab(page, 'Ovladač')
    // Plyn, který drží místo, zastaví ztráta okna i nové spuštění.
    await page.getByRole('button', { name: 'Upravit' }).click()
    await tile(page, 'plyn').click()
    await page.getByLabel(/Po puštění zůstane/).check()
    await page.getByRole('button', { name: 'Hotovo' }).click()
    await run(page).catch(() => {})
    await page.locator('.padBoard.live').waitFor()
    await pull('plyn'); await page.mouse.up(); await last('[0, 0] 100')
    await page.evaluate(() => window.dispatchEvent(new Event('blur')))
    await last('[0, 0] 0')
    // Klik na jiný prvek rozepsané jméno uloží.
    await page.getByRole('button', { name: 'Upravit' }).click()
    await tile(page, 'plyn').click()
    await page.locator('.padSettings').getByLabel('Jméno').fill('rychlost')
    await tile(page, 'jizda').click()
    await tile(page, 'rychlost').waitFor()
    // Zpět ve zprávě zmizí, jakmile přijde jiná změna.
    await tile(page, 'rychlost').focus(); await page.keyboard.press('Delete')
    await page.getByText('Prvek je odebraný.').waitFor()
    await page.getByRole('button', { name: 'Přidat: Přepínač' }).click()
    await page.getByText('Prvek je odebraný.').waitFor({ state: 'detached' })
    // Dotek u středu páčky auto nerozjede.
    await page.getByRole('button', { name: 'Hotovo' }).click()
    const [x, y] = await middle(tile(page, 'jizda').getByRole('slider'))
    await page.mouse.move(x + 3, y); await page.mouse.down()
    assert.equal(await tile(page, 'jizda').getByRole('slider').getAttribute('aria-valuetext'), 'x 0, y 0')
    await page.mouse.up()
    return page
  },
  async 'mezerník po kliknutí myší zastaví, držená klávesa se nehromadí'() {
    const page = await open('from readchar import readkey\nfrom time import sleep\nwhile True:\n    k = readkey()\n    print("klavesa", repr(k))\n    if k == "w":\n        sleep(0.5)')
    const count = async key => (await terminal(page)).split("klavesa '" + key + "'").length - 1
    await tab(page, 'Ovladač')
    await run(page)
    await until(page, async () => { await page.keyboard.press('x'); return await count('x') > 0 }, 'Program nečte klávesy')
    // Klik myší na záložku i na šipku kříže nesmí mezerníku vzít význam STOP.
    await tab(page, 'Ovladač')
    await page.keyboard.press('w'); await page.keyboard.press('Space')
    await until(page, async () => await count(' ') === 1, 'Mezerník po kliknutí na záložku nedošel')
    await page.getByLabel('jizda nahoru', { exact: true }).click()
    await until(page, async () => await count('w') === 2, 'Šipka neposlala klávesu')
    await page.keyboard.press('Space')
    await until(page, async () => await count(' ') === 2, 'Mezerník po kliknutí na šipku nedošel')
    assert.equal(await count('w'), 2)
    // Kdo dojde na tlačítko klávesou Tab, ten ho mezerníkem stiskne.
    await page.locator('.padEditButton').focus(); await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Space')
    await page.getByRole('button', { name: 'Hotovo' }).waitFor()
    await page.getByRole('button', { name: 'Hotovo' }).click()
    const [x, y] = await middle(page.getByLabel('jizda nahoru', { exact: true }))
    await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(2500); await page.mouse.up()
    const after = await count('w')
    await page.waitForTimeout(1600)
    assert.ok(await count('w') - after <= 2, 'Po puštění běží nahromaděné klávesy')
    // Důvod, proč program nejde spustit, je vidět i v celé obrazovce.
    await page.getByLabel('Zastavit', { exact: true }).first().click()
    await load(page, 'zkouska.py', '')
    await tab(page, 'Ovladač')
    await page.getByLabel('Ovladač na celou obrazovku').click()
    await page.getByLabel('Spustit simulaci').click()
    await page.locator('.padState.bad').waitFor()
    return page
  },
  async 'otázka programu v celé obrazovce a klávesnice'() {
    const page = await open('jmeno = input("Kdo ridi? ")\nprint("ridi", jmeno)')
    await tab(page, 'Ovladač')
    await page.getByRole('button', { name: 'Rozložení', exact: true }).click()
    await page.keyboard.press('Escape')
    await page.locator('.padLayouts').waitFor({ state: 'detached' })
    await page.getByLabel('Ovladač na celou obrazovku').click()
    await page.getByLabel('Spustit simulaci').click()
    await page.getByLabel('Kdo ridi?').fill('Eva')
    await page.keyboard.press('Enter')
    await says(page, 'ridi Eva')
    for (let i = 0; i < 25; i++) { await page.keyboard.press('Tab'); assert.ok(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement.closest('.padPanel')), 'Tab vede pod celou obrazovku') }
    return page
  },
  async 'chybějící dovolení a starší projekt'() {
    // Projekt bez uložené plochy dostane prvky podle programu a dřívějšího nastavení.
    const page = await open(null, 1024, 720)
    await load(page, 'zkouska.pipython', JSON.stringify({ format: 1, platform: 'picar', name: 'zkouska', circuit: { parts: [], wires: [] }, code: reading(['K', 'A']), car: { widgets: { K: 'joystick', A: 'slider' } } }))
    await tab(page, 'Ovladač')
    await fits(page)
    assert.deepEqual((await page.locator('.padTile').evaluateAll(l => l.map(e => e.dataset.tile))).sort(), ['A', 'K', 'mistnost'])
    await run(page)
    const [x, y, b] = await middle(tile(page, 'K').getByRole('slider'))
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, b.y + 3, { steps: 3 })
    await says(page, '[0, 100] 0')
    await page.mouse.up()
    assert.equal(JSON.parse(await project(page)).car?.pad, undefined, 'Plocha se uložila bez úprav')
    return page
  },
}
try {
  const failed = []
  const only = process.env.ONLY, list = Object.entries(jobs).filter(([n]) => !only || n.includes(only))
  await Promise.all(list.map(async ([name, job]) => { try { const page = await job(); await page.context().close() } catch (e) { failed.push(name + ': ' + e.message) } }))
  assert.deepEqual([...failed, ...problems], [])
  console.log('Vlastní ovladač: vše prošlo')
} finally {
  await browser.close()
  await server?.close()
}
process.exit()
