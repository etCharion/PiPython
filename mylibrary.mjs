// Moje knihovna v prohlížeči. Nejdřív npm run build, potom node mylibrary.mjs.
// S adresou jako argumentem ověří nasazený web.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { preview } from 'vite'

const server = process.argv[2] ? null : await preview({ build: { outDir: process.env.DIST || 'dist' }, preview: { host: '127.0.0.1', port: 4191, strictPort: true } })
const browser = await chromium.launch({ channel: 'chrome' })
const source = `from machine import Pin
from time import sleep_ms
lampa = Pin(15, Pin.OUT)
kolik = 2
def blikni(krat):
    for i in range(krat):
        lampa.toggle()
        sleep_ms(20)
        print("blik", i)
def soucet(a, b):
    return a + b
kolik = kolik + 1
blikni(kolik)
print("konec", kolik)`
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 720 }, acceptDownloads: true })
  page.setDefaultTimeout(9000)
  const problems = [], asked = [], answers = []
  page.on('pageerror', e => problems.push(String(e)))
  page.on('dialog', d => { asked.push(d.message()); return d.type() === 'prompt' ? d.accept(answers.shift() ?? d.defaultValue()) : d.accept() })
  const button = name => page.getByRole('button', { name, exact: true }).first()
  const panel = page.locator('.libraryPanel'), output = page.locator('footer pre'), close = () => page.locator('.modal > button').click()
  const openFile = async (name, text) => {
    await page.locator('input[accept=".pipython,.py"]').setInputFiles({ name, mimeType: 'text/plain', buffer: Buffer.from(text) })
    await page.locator('header .project').filter({ hasText: name.replace(/\.\w+$/, '') }).waitFor()
  }
  const manage = async () => { await page.locator('header .project').click(); await page.locator('.modal').getByRole('button', { name: 'Moje knihovna' }).click(); await panel.waitFor() }
  const store = async (what, name, category = '') => {
    await panel.getByLabel('Co uložit').selectOption(what)
    await panel.getByLabel('Název').fill(name)
    await panel.getByLabel('Kategorie', { exact: true }).selectOption(category)
    await panel.getByRole('button', { name: 'Uložit do knihovny' }).click()
    await panel.locator('.good').filter({ hasText: 'Uloženo' }).waitFor()
  }
  const python = async () => { await button('Python').click(); const text = await page.locator('.cm-content').evaluate(e => e.cmTile?.view?.state.doc.toString() ?? e.innerText); await button('Bloky').click(); return text }
  const menu = path => page.locator('.paletteList button[data-path="' + path + '"]')
  // A real drag from the menu under the last command of the program.
  const drag = async text => {
    const from = await page.locator('.blocklyFlyout .blocklyDraggable').filter({ hasText: text }).first().boundingBox()
    const to = await page.locator('.pieCanvas .blocklyDraggable.pi_print, .pieCanvas .blocklyDraggable').filter({ hasText: 'zacatek' }).last().boundingBox()
    await page.mouse.move(from.x + 8, from.y + 12)
    await page.mouse.down()
    await page.mouse.move(to.x + 60, to.y + to.height + 30, { steps: 8 })
    await page.mouse.move(to.x + 9, to.y + to.height + 9, { steps: 8 })
    await page.mouse.up()
    await page.waitForTimeout(250)
  }
  const run = async wanted => {
    await button('Simulovat').click()
    await output.filter({ hasText: wanted }).waitFor()
    if (await button('Zastavit').count()) await button('Zastavit').click()
  }
  await page.goto(process.argv[2] || 'http://127.0.0.1:4191/')

  // Uložení funkce, funkce s výsledkem a celého programu do vlastních kategorií.
  await openFile('Blikani.py', source)
  await manage()
  answers.push('Světla')
  await panel.getByRole('button', { name: '+ Nová kategorie' }).click()
  await store('blikni', 'zablikej', 'Světla')
  assert.match(await panel.locator('.good').innerText(), /lampa/)
  await store('soucet', 'soucet')
  await store('program', 'moje show', 'Světla')
  await page.screenshot({ path: '.test-library-panel.png' })
  await close()

  // Knihovna přežije obnovení stránky. Přetažení bloku přidá i definici, součástku a importy.
  await page.reload()
  await openFile('Novy.py', 'print("zacatek")')
  assert.equal(await page.locator('.paletteList button').last().getAttribute('data-path'), 'Moje knihovna › Světla')
  await menu('Moje knihovna › Světla').click()
  await page.screenshot({ path: '.test-library-menu.png' })
  await drag('zablikej')
  assert.match(await page.locator('.importHint').innerText(), /lampa/)
  await page.screenshot({ path: '.test-library-inserted.png' })
  let code = await python()
  for (const part of ['from machine import Pin', 'from time import sleep_ms', 'lampa = Pin(15, Pin.OUT)', 'def zablikej(krat):', 'zablikej(']) assert.ok(code.includes(part), part + '\n' + code)
  console.log('Funkce z knihovny se vloží i s tím, co potřebuje OK')

  // Uložení pravým tlačítkem na definici rovnou vybere její funkci.
  await page.locator('.pieCanvas text').filter({ hasText: 'definuj' }).first().click({ button: 'right' })
  await page.waitForTimeout(200)
  await page.screenshot({ path: '.test-library-context.png' })
  await page.getByText('Uložit do Mojí knihovny').click()
  assert.equal(await panel.getByLabel('Co uložit').inputValue(), 'zablikej')
  await close()

  // Program se připojí importem a zavoláním proběhne.
  await openFile('Druhy.py', 'print("zacatek")')
  await menu('Moje knihovna').click()
  await drag('moje_show')
  code = await python()
  assert.match(code, /^from moje_show import moje_show\n/)
  assert.match(code, /\nmoje_show\(\)$/)
  await run(/zacatek\s+blik 0\s+blik 1\s+blik 2\s+konec 3/)
  // Krok provede celé volání najednou.
  for (const line of [1, 2, 3]) { await button('Krok').click(); await page.locator('.traceBar button').filter({ hasText: 'Řádek ' + line + ' ↗' }).waitFor() }
  await button('Krok').click()
  await output.filter({ hasText: /konec 3\s+✓/ }).waitFor()
  // Projekt si program nese s sebou, knihovna k němu potřeba není.
  const [file] = await Promise.all([page.waitForEvent('download'), button('Uložit').click()])
  const project = await readFile(await file.path(), 'utf8')
  assert.ok(JSON.parse(project).modules.moje_show.includes('def moje_show():'))
  console.log('Program z knihovny se importuje, spustí a uloží s projektem OK')

  // Hledání a vložení klávesnicí.
  await openFile('Treti.py', 'print("zacatek")')
  await page.getByLabel('Hledat blok').fill('moje show')
  await page.keyboard.press('Enter')
  await page.waitForTimeout(250)
  assert.match(await python(), /from moje_show import moje_show/)

  // V Pythonu stačí import napsat. Nekonečná smyčka v programu jde zastavit.
  await openFile('smycka.py', 'x = 0\nwhile True:\n    x = x + 1\n    if x == 5:\n        print("tocim")')
  await manage(); await store('program', 'smycka_navzdy'); await close()
  await openFile('Ctvrty.py', 'print("zacatek")')
  await button('Python').click()
  await page.locator('.cm-content').click()
  await page.keyboard.press('Control+a')
  await page.keyboard.insertText('from smycka_navzdy import smycka_navzdy\nprint("pred")\nsmycka_navzdy()')
  await page.waitForTimeout(900)
  await run(/pred\s+tocim/)
  await button('Simulovat').waitFor()
  await button('Bloky').click()
  assert.equal(await page.locator('.pieCanvas .blocklyDraggable').filter({ hasText: 'smycka_navzdy' }).count() > 0, true)
  // Totéž na Raspberry Pi.
  await openFile('auto.py', 'from picarx import Picarx\nauto = Picarx()\nprint("jedu")\nauto.stop()')
  await manage(); await store('program', 'jizda'); await close()
  await openFile('cesta.py', 'from picarx import Picarx\nfrom jizda import jizda\njizda()\nprint("hotovo")')
  await menu('Moje knihovna').click()
  assert.equal(await page.locator('.blocklyFlyout').filter({ hasText: 'moje_show' }).count(), 0, 'Program pro Pico se u auta nenabízí')
  await run(/jedu\s+hotovo/)
  console.log('Psaný import, nekonečná smyčka a simulace auta OK')

  // Projekt otevřený jinde, s prázdnou knihovnou.
  const other = await (await browser.newContext({ viewport: { width: 1024, height: 720 } })).newPage()
  other.on('pageerror', e => problems.push(String(e)))
  await other.goto(page.url())
  await other.locator('input[accept=".pipython,.py"]').setInputFiles({ name: 'Druhy.pipython', mimeType: 'text/plain', buffer: Buffer.from(project) })
  await other.locator('header .project').filter({ hasText: 'Druhy' }).waitFor()
  await other.getByRole('button', { name: 'Simulovat', exact: true }).click()
  await other.locator('footer pre').filter({ hasText: /konec 3/ }).waitFor()
  await other.close()

  // Viditelnost: kategorie, příkaz i položka knihovny. Výběr zůstane v projektu.
  await openFile('Paty.py', 'from machine import Pin\nprint("zacatek")')
  await button('Viditelnost komponent').click()
  await page.getByText('Kategorie a příkazy').click()
  const box = name => page.locator('.visibleBlocks').getByLabel(name, { exact: true }).first()
  await box('Smyčky').uncheck()
  await box('zablikej').uncheck()
  await page.screenshot({ path: '.test-library-visible.png' })
  await button('Hotovo').click()
  assert.equal(await menu('Smyčky').count(), 0)
  await menu('Moje knihovna').click()
  await page.locator('.blocklyFlyout .blocklyDraggable').filter({ hasText: 'moje_show' }).first().waitFor()
  assert.equal(await page.locator('.blocklyFlyout .blocklyDraggable').filter({ hasText: 'zablikej' }).count(), 0)
  const [kept] = await Promise.all([page.waitForEvent('download'), button('Uložit').click()])
  const hiding = await readFile(await kept.path(), 'utf8')
  assert.equal(JSON.parse(hiding).hidden.length, 2)
  await openFile('Sesty.py', 'from machine import Pin\nprint("zacatek")')
  await menu('Smyčky').waitFor()
  await openFile('Paty.pipython', hiding)
  await menu('Smyčky').waitFor({ state: 'detached' })
  console.log('Viditelné kategorie a příkazy platí pro projekt OK')

  // Správa: přejmenování, kategorie, záloha, smazání a načtení zpět.
  await manage()
  answers.push('světlo show', 'Lampy')
  await panel.getByRole('button', { name: 'Přejmenovat moje_show', exact: true }).click()
  await panel.getByText('svetlo_show()', { exact: true }).waitFor()
  await panel.getByRole('button', { name: 'Přejmenovat kategorii Světla' }).click()
  await panel.getByRole('heading', { name: /^Lampy/ }).waitFor()
  await panel.getByLabel('Kategorie položky soucet').selectOption('Lampy')
  const [backup] = await Promise.all([page.waitForEvent('download'), panel.getByRole('button', { name: 'Stáhnout knihovnu' }).click()])
  const saved = await readFile(await backup.path())
  const before = await panel.locator('.libraryItem').count()
  await panel.getByRole('button', { name: 'Smazat svetlo_show', exact: true }).click()
  await page.waitForFunction(n => document.querySelectorAll('.libraryItem').length === n - 1, before)
  await panel.getByRole('button', { name: 'Smazat kategorii Lampy' }).click()
  assert.equal(await panel.getByRole('heading', { name: /^Lampy/ }).count(), 0)
  await panel.locator('input[type=file]').setInputFiles({ name: 'moje-knihovna.json', mimeType: 'application/json', buffer: saved })
  await page.waitForFunction(n => document.querySelectorAll('.libraryItem').length === n, before)
  await panel.getByRole('heading', { name: /^Lampy/ }).waitFor()
  await panel.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('nic') })
  await panel.locator('.bad').waitFor()
  assert.deepEqual(problems, [])
  console.log('Přejmenování, kategorie, mazání a záloha OK')
} finally {
  await browser.close()
  await server?.close()
}
