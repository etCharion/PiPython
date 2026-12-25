// Program z Mojí knihovny souběžně a mezi funkcemi. Nejdřív npm run build, potom node knihovnavlakno.mjs.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
const server = process.argv[2] ? null : await preview({ preview: { host: '127.0.0.1' } })
const browser = await chromium.launch({ channel: 'chrome' })
// Nekonečná smyčka s pomocnou funkcí, jako řízení klávesnicí.
const program = `from picarx import Picarx
from time import sleep
auto = Picarx()
kolik = 0
def ukaz(cislo):
    print("krok", cislo)
    sleep(0.1)
while True:
    kolik = kolik + 1
    auto.set_dir_servo_angle(kolik)
    ukaz(kolik)`
const main = 'from time import sleep\nprint("zacatek")\nsleep(0.5)\nprint("hlavni")\nsleep(0.5)\nprint("konec")'
try {
  const p = await browser.newPage({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' })
  p.setDefaultTimeout(9000)
  const errors = []
  p.on('pageerror', e => errors.push(e.stack))
  p.on('dialog', d => d.accept())
  const wait = (n = 400) => p.waitForTimeout(n)
  const button = name => p.getByRole('button', { name, exact: true }).first()
  const canvas = p.locator('.canvas .pieCanvas'), output = p.locator('footer pre')
  const open = async (name, text) => {
    await p.locator('input[accept=".pipython,.py"]').setInputFiles({ name, mimeType: 'text/plain', buffer: Buffer.from(text) })
    await p.locator('header .project').filter({ hasText: name.replace(/\.\w+$/, '') }).waitFor()
    await wait(700)
  }
  const python = async () => { await button('Python').click(); const text = await p.locator('.cm-content').evaluate(e => e.cmTile?.view?.state.doc.toString() ?? e.innerText); await button('Bloky').click(); await wait(); return text }
  const fly = p.locator('.blocklyFlyout .blocklyDraggable')
  const drag = async (block, x, y) => {
    const from = await block.boundingBox()
    await p.mouse.move(from.x + 8, from.y + 12)
    await p.mouse.down()
    await p.mouse.move(x + 40, y + 20, { steps: 8 })
    await p.mouse.move(x, y, { steps: 8 })
    await p.mouse.up()
    await wait()
  }
  // Místo hned pod prvním výpisem programu.
  const under = async () => {
    const rows = await canvas.getByText('vypiš', { exact: true }).evaluateAll(all => all.map(x => x.getBoundingClientRect()).map(r => ({ x: r.x, y: r.y + r.height / 2 })))
    const pill = await canvas.getByText('zacatek').last().boundingBox()
    const row = rows.find(r => Math.abs(r.y - pill.y - pill.height / 2) < 12)
    return { x: row.x, y: row.y + 30 }
  }
  // Příkazy obou částí se musí střídat a program musí skončit.
  const together = async when => {
    await button('Simulovat').click()
    await output.filter({ hasText: /konec[\s\S]*✓/ }).waitFor()
    const text = await output.innerText()
    assert.match(text.slice(text.lastIndexOf('zacatek')), /zacatek[\s\S]*krok \d[\s\S]*hlavni[\s\S]*krok \d[\s\S]*konec/, when + '\n' + text)
    assert.doesNotMatch(text, /celou najednou|Chyba/, when)
  }
  await p.goto(process.argv[2] || server.resolvedUrls.local[0])
  await open('jizda.py', program)
  await p.locator('header .project').click()
  await p.locator('.modal').getByRole('button', { name: 'Moje knihovna' }).click()
  await p.locator('.libraryPanel').getByLabel('Název').fill('Ridit')
  await p.getByRole('button', { name: 'Uložit do knihovny' }).click()
  await p.locator('.good').filter({ hasText: 'Uloženo' }).waitFor()
  await p.locator('.modal > button').click()

  // Program obalený vlastní funkcí, jak se to dřív muselo dělat.
  await open('obal.py', 'from Ridit import Ridit\nfrom threading import Thread\n' + main.replace('print("zacatek")', 'def nok():\n    Ridit()\nThread(target=nok, daemon=True).start()\nprint("zacatek")'))
  await together('Obalený program')

  // Výběr v bloku připojí program sám.
  await open('vyber.py', 'from threading import Thread\ndef jina():\n    print("jina")\nThread(target=jina, daemon=True).start()\n' + main)
  await canvas.locator('.pi_car_thread .blocklyDropdownText, .blocklyDropdownText').filter({ hasText: /^jina/ }).first().click()
  await p.locator('.blocklyMenuItem').filter({ hasText: 'Ridit · z knihovny' }).click()
  await wait()
  let code = await python()
  assert.match(code, /from Ridit import Ridit/)
  assert.match(code, /Thread\(target=Ridit, daemon=True\)\.start\(\)/)
  await together('Vybraný program')
  console.log('Program z knihovny vybraný v bloku běží souběžně OK')

  // Hotový blok z nabídky knihovny.
  await open('nabidka.py', main)
  await p.locator('.paletteList button[data-path="Moje knihovna"]').click()
  await wait()
  assert.equal(await fly.filter({ hasText: 'souběžně' }).count(), 1)
  const first = await under()
  await drag(fly.filter({ hasText: 'souběžně' }).first(), first.x, first.y)
  code = await python()
  assert.match(code, /from threading import Thread/)
  assert.match(code, /from Ridit import Ridit/)
  assert.match(code, /Thread\(target=Ridit/)
  await together('Blok z nabídky')

  // Přetažení mezi funkce vloží definici, žádný obal není potřeba.
  await open('funkce.py', 'def prvni():\n    print(1)\n' + main)
  const area = async () => canvas.locator('rect[data-section="Funkce"]').boundingBox()
  await p.locator('.paletteList button[data-path="Moje knihovna"]').click()
  await wait()
  const band = await area()
  await drag(fly.filter({ hasText: 'Ridit' }).first(), band.x + 420, band.y + 60)
  await p.screenshot({ path: '.test-knihovna-funkce.png' })
  assert.equal(await p.locator('.flowBar .problem').count(), 0)
  code = await python()
  assert.match(code, /def prvni\(\):[\s\S]+def Ridit\(\):/)
  assert.match(code, /auto = Picarx\(\)/)
  assert.match(code, /def ukaz\(cislo\):/)
  assert.doesNotMatch(code, /from Ridit/)
  assert.equal(code.match(/def Ridit/g).length, 1)
  await p.locator('.paletteList button[data-path="Moje knihovna"]').click()
  await wait()
  const again = await under()
  await drag(fly.filter({ hasText: 'souběžně' }).first(), again.x, again.y)
  code = await python()
  assert.match(code, /Thread\(target=Ridit/)
  assert.doesNotMatch(code, /from Ridit/)
  await together('Program mezi funkcemi')
  // Smazaná funkce se sama nevrátí, i když ji program ještě spouští.
  await p.getByTitle('Zobrazit vše').click()
  await wait()
  await canvas.getByText('definuj', { exact: true }).last().click()
  await p.keyboard.press('Delete')
  await wait()
  code = await python()
  assert.doesNotMatch(code, /def Ridit|from Ridit/)
  await p.getByTitle('Zpět', { exact: true }).click()
  await wait(800)
  assert.match(await python(), /def Ridit/)
  assert.deepEqual(errors, [])
  console.log('Program přetažený mezi funkce je definice a běží souběžně OK')
} finally {
  await browser.close()
  await server?.close()
}
