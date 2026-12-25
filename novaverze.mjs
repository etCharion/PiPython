// Karta otevřená před nasazením nové verze. Nejdřív npm run build, potom node novaverze.mjs, nebo přidej URL webu.
// Nasazení smaže soubory s otiskem v názvu, stránka proto po načtení nesmí žádný další potřebovat.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
const server = process.argv[2] ? null : await preview({ preview: { host: '127.0.0.1' } })
const site = process.argv[2] || server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: 'chrome' })
const lesson = `from picarx import Picarx
from time import sleep
auto = Picarx()
def ano():
    for i in range(2):
        auto.set_cam_tilt_angle(20)
        sleep(0.3)
        auto.set_cam_tilt_angle(-10)
        sleep(0.3)
    auto.set_cam_tilt_angle(0)
ano()
print("hotovo")`
try {
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' })
  page.setDefaultTimeout(15000)
  page.on('dialog', d => d.accept())
  await page.goto(site, { waitUntil: 'networkidle' })
  const gone = []
  await page.route('**/assets/**', route => { gone.push(route.request().url()); return route.fulfill({ status: 404, body: '' }) })
  const output = page.locator('footer pre')
  const run = async (name, text, expected) => {
    await page.locator('input[accept=".pipython,.py"]').setInputFiles({ name, mimeType: 'text/plain', buffer: Buffer.from(text) })
    await page.locator('header .project').filter({ hasText: name.replace('.py', '') }).waitFor()
    await page.waitForTimeout(500)
    await page.getByRole('button', { name: 'Simulovat', exact: true }).first().click()
    await page.waitForFunction(() => /✓ Program skončil|Chyba/.test(document.querySelector('footer pre')?.textContent), null, { timeout: 25000 })
    const said = await output.innerText()
    assert.ok(said.includes(expected) && !said.includes('Chyba'), name + ': ' + said)
  }
  await run('kamera.py', lesson, 'hotovo')
  await run('pico.py', 'from machine import Pin\nled = Pin(15, Pin.OUT)\nled.on()\nprint("sviti")', 'sviti')
  assert.deepEqual(gone, [], 'Stránka po načtení sáhla po souboru, který nové nasazení smaže')
  console.log('Simulace běží i po nasazení nové verze.')
} finally {
  await browser.close()
  await server?.close()
}
