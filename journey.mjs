import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const server = process.argv[2] ? null : await preview({ preview: { host: '127.0.0.1' } })
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage({ viewport: { width: 1250, height: 750 } })
const wait = (n = 300) => p.waitForTimeout(n)
const btn = (n) => p.getByRole('button', { name: n, exact: true }).first().click()
const palette = (n) => p.locator('.palette').getByRole('button', { name: n, exact: true }).click()
const blocks = p.locator('.canvas .pieCanvas')
const errors = []
p.on('pageerror', (e) => {
  errors.push(e.message)
  console.log('ERROR', e.stack.slice(0, 350))
})
p.on('dialog', (d) => {
  console.log('Dialog', d.message())
  d.accept()
})
p.setDefaultTimeout(9000)
async function drag(el, x, y) {
  const a = await el.boundingBox(),
    r = await p.locator('.canvas').boundingBox()
  assert.ok(a)
  await p.mouse.move(a.x + 8, a.y + 12)
  await p.mouse.down()
  await p.mouse.move(r.x + x, r.y + y, { steps: 18 })
  await p.mouse.up()
  await wait()
}
const fly = p.locator('.canvas .blocklyFlyout .blocklyBlockCanvas > g[data-id]')
const outside = blocks.locator('> g.outside')
try {
  await p.goto(process.argv[2] || server.resolvedUrls.local[0])
  await btn('＋ Nový projekt')
  await p.locator('[title="Skrýt postranní panel"]').click()
  await p.locator('[title="Skrýt terminál"]').click()
  await btn('Vedle sebe')
  await palette('Čas')
  await drag(fly.first(), 350, 100)
  console.log('free', await outside.count(), await p.locator('.flowBar').innerText())
  assert.equal(await outside.count(), 1)
  await outside.locator('.blocklyEditableField').first().click()
  await p.keyboard.type('250')
  await p.keyboard.press('Enter')
  await wait()
  await p.locator('.canvas').click({ position: { x: 50, y: 250 } })
  await p.locator('.flowBar button').first().click()
  await outside.first().click({ position: { x: 15, y: 16 } })
  await wait()
  console.log('flow', await p.locator('.flowBar').innerText(), await p.locator('.cm-content').innerText())
  assert.match(await p.locator('.cm-content').innerText(), /sleep_ms\(250\)/)
  assert.equal(await p.locator('.flowLinks path').count(), 2)
  const download = p.waitForEvent('download')
  await btn('↓ Uložit')
  const data = await import('node:fs/promises').then(async (fs) => fs.readFile(await (await download).path()))
  await btn('＋ Nový projekt')
  await p
    .locator('input[accept=".pipython,.py"]')
    .setInputFiles({ name: 'sipka.pipython', mimeType: 'application/json', buffer: data })
  await wait(600)
  assert.equal(await p.locator('.flowLinks path').count(), 2)
  await btn('Vedle sebe')
  assert.match(await p.locator('.cm-content').innerText(), /sleep_ms\(250\)/)
  await btn('◧ Zapojení')
  await btn('Nápověda')
  await p.locator('.help input').fill('PULL_UP')
  assert.equal(await p.locator('.help article .role-optional').count(), 1)
  await btn('Zapojení')
  await p.locator('.brand').click()
  await btn('Blikající LED')
  await p.locator('[data-part=led] circle').first().click({ button: 'right' })
  assert.ok(await p.locator('.partMenu').isVisible())
  await p.keyboard.press('Escape')
  await p.locator('.brand').click()
  await btn('Světelný theremin')
  await p.locator('[title="Zobrazit vše"]').click()
  await wait()
  assert.ok((await blocks.getByText('prepocet', { exact: true }).count()) >= 3)
  await p.locator('[title="Skrýt postranní panel"]').click()
  const loadPy = async (src) => {
    await p
      .locator('input[accept=".pipython,.py"]')
      .setInputFiles({ name: 'zkouska.py', mimeType: 'text/plain', buffer: Buffer.from(src) })
    await wait()
  }
  await loadPy(
    'from machine import Pin, ADC\nsvetlo = ADC(Pin(26))\ndef prepocet(x, dolni, horni):\n    return x\nvyska = 0',
  )
  const toSlot = async (from, target) => {
    const a = await from.boundingBox(),
      t = await target.boundingBox()
    await p.mouse.move(a.x + 10, a.y + a.height / 2)
    await p.mouse.down()
    await p.mouse.move(a.x + 35, a.y + a.height / 2, { steps: 4 })
    await p.mouse.move(t.x + 10, t.y + t.height / 2, { steps: 28 })
    await p.mouse.up()
    await wait(550)
  }
  await palette('Vlastní')
  await toSlot(fly.first(), blocks.getByText('0', { exact: true }).last())
  const call = blocks.locator('g[data-id]').filter({ has: p.getByText('prepocet', { exact: true }) })
  console.log('calls', await blocks.getByText('prepocet', { exact: true }).count(), await call.count())
  assert.equal(await blocks.getByText('prepocet', { exact: true }).count(), 2)
  const empty = blocks.locator('.blocklyEditableField').filter({ hasText: /^\s*$/ })
  await palette('Ovládání')
  await toSlot(fly.filter({ hasText: 'read_u16' }).first(), empty.first())
  for (const v of ['200', '2000']) {
    await empty.first().click()
    await p.keyboard.type(v)
    await p.keyboard.press('Enter')
    await wait()
  }
  await btn('Vedle sebe')
  console.log('nested', await p.locator('.cm-content').innerText())
  assert.match(
    await p.locator('.cm-content').innerText(),
    /vyska = prepocet\(svetlo\.read_u16\(\), 200, 2000\)/,
  )
  await loadPy(
    'from machine import Pin\nmajak = Pin(0, Pin.OUT)\nstart = Pin(1, Pin.IN, Pin.PULL_UP)\nmajak.toggle()\nstav = start.value()',
  )
  await blocks.locator('.blocklyDropdownText').filter({ hasText: 'majak' }).last().click()
  assert.match(await p.locator('.blocklyMenu').last().innerText(), /start/)
  await p.keyboard.press('Escape')
  await blocks.locator('.blocklyDropdownText').filter({ hasText: 'machine' }).first().click()
  await p
    .locator('.blocklyMenuItem')
    .filter({ hasText: /^time$/ })
    .first()
    .click()
  await wait()
  await blocks.locator('.blocklyDropdownText').filter({ hasText: 'sleep' }).first().click()
  assert.match(await p.locator('.blocklyMenu').last().innerText(), /ticks_ms/)
  await p.keyboard.press('Escape')
  assert.deepEqual(errors, [])
  console.log('Průchod OK')
} finally {
  await p.screenshot({ path: '.test-journey.png' })
  await b.close()
  await server?.close()
}
