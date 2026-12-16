import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
const server = process.argv[2]
  ? null
  : await preview({ preview: { host: '127.0.0.1', port: 4173, strictPort: true } })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 720 } })
  page.on('pageerror', (e) => console.log('ERROR', String(e).slice(0, 200)))
  page.on('console', (m) => {
    if (['warning', 'error'].includes(m.type())) console.log(m.text().slice(0, 140))
  })
  page.on('dialog', (d) => d.accept())
  page.on('requestfailed', (r) => console.log('failed', r.url(), r.failure()))
  page.setDefaultTimeout(8000)
  await page.goto(process.argv[2] || 'http://127.0.0.1:4173/')
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
  await page.waitForTimeout(500)
  console.log('blocks', await page.locator('.blocklyDraggable').count())
  await page.screenshot({ path: '.test-screen.png' })
  await page.locator('.brand').click()
  const photo = page.locator('.photo')
  await photo.evaluate((img) => img.decode())
  assert.ok(await photo.evaluate((img) => img.naturalWidth > 1000))
  await page.locator('.modal').screenshot({ path: '.test-project.png' })
  await page.locator('.modal button').first().click()
  if (!process.env.QUICK) {
    await click('Vedle sebe')
    await page.locator('.pieCanvas').getByText('500', { exact: true }).first().click()
    await page.keyboard.type('480')
    await page.keyboard.press('Enter')
    await page.waitForTimeout(300)
    console.log('edit', await page.locator('.cm-content').innerText())
    const save = page.waitForEvent('download')
    await click('↓ Uložit')
    const path = await (await save).path()
    const data = await import('node:fs/promises').then((fs) => fs.readFile(path))
    await page
      .locator('input[accept=".pipython,.py"]')
      .setInputFiles({ name: 'zkouska.pipython', mimeType: 'application/json', buffer: data })
    await page.waitForTimeout(300)
    assert.ok(
      (
        await page
          .locator('.pieCanvas')
          .innerText()
          .catch(() => page.locator('.pieCanvas').textContent())
      ).includes('480'),
    )
    console.log('Projekt obnoven')
    await page.locator('.project').click()
    await click('Blikající LED')
    await click('▶ Simulovat')
    const wait = (ms) => page.waitForTimeout(ms)
    const log = () => page.locator('footer pre').innerText()
    const lit = () => page.locator('.schematic circle[fill="#ff372d"]').count()
    await wait(300)
    console.log('LED', await lit(), await log())
    await wait(500)
    console.log('LED', await lit(), await log())
    await wait(500)
    console.log('LED', await lit(), await log())
    await click('■')
    for (const name of ['Maják SOS', 'Hrací kostka', 'Světelný theremin', 'Jingle Bells', 'Displej TM1637']) {
      await page.locator('.project').click()
      await click(name)
      await click('▶ Simulovat')
      await wait(300)
      const btn = page.getByText('Podržet', { exact: true })
      if (await btn.count()) {
        await btn.hover()
        await page.mouse.down()
        await wait(100)
        await page.mouse.up()
      }
      await wait(250)
      assert.doesNotMatch(await log(), /Error|Chyba/)
      if (name === 'Hrací kostka') assert.ok((await lit()) > 0)
      if (name === 'Jingle Bells') assert.match(await page.locator('.components').innerText(), /Hz/)
      if (name === 'Displej TM1637')
        assert.match(
          await page
            .locator('.schematic text[font-family="monospace"]')
            .innerText()
            .catch(() => page.locator('.schematic text[font-family="monospace"]').textContent()),
          /\d/,
        )
      console.log(name, 'OK')
      await click('■')
    }
  }
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await page.context().setOffline(true)
  await page.reload()
  await click('▶ Simulovat')
  await page.waitForTimeout(500)
  assert.doesNotMatch(await page.locator('footer pre').innerText(), /Error|Chyba/)
  console.log('Offline OK')
} finally {
  await browser.close()
  await server?.close()
}
