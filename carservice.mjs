// Zkouška spojení aplikace se službou picar_service.py bez auta.
// Vyžaduje sestavení a Python s balíčkem websockets: PYTHON=cesta node carservice.mjs [port webu] [port služby]
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const site = Number(process.argv[2] || 4175), port = Number(process.argv[3] || 8766)
const origin = 'http://127.0.0.1:' + site
const web = await preview({ preview: { host: '127.0.0.1', port: site, strictPort: true } })
// Služba ukládá do domovské složky, test jí proto dá vlastní dočasnou.
const home = mkdtempSync(join(tmpdir(), 'pipython-'))
const car = spawn(process.env.PYTHON || 'python', ['public/picar_service.py', '--simulate', '--host', '127.0.0.1', '--port', port, '--origin', origin],
  { env: { ...process.env, PYTHONIOENCODING: 'utf-8', HOME: home, USERPROFILE: home } })
let log = ''
for (const s of [car.stdout, car.stderr]) s.setEncoding('utf8').on('data', text => { log += text })
const wait = async (check, name, ms = 8000) => {
  for (const end = Date.now() + ms; Date.now() < end; await new Promise(r => setTimeout(r, 30))) if (await check()) return
  throw Error(name + '\n' + log)
}
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  await wait(() => /Kód: \d{6}/.test(log), 'Služba nenaběhla')
  const code = log.match(/Kód: (\d{6})/)[1]
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } })
  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  page.on('dialog', d => d.accept())
  page.on('pageerror', e => { log += '\nPAGE ' + e })
  await page.addInitScript(() => localStorage.setItem('pipython:platform', 'picar'))
  await page.goto(origin)
  const terminal = page.locator('#terminal-pane pre')
  const says = (text, ms) => wait(async () => (await terminal.innerText()).includes(text), 'V terminálu chybí ' + text, ms)
  const open = async source => {
    await page.locator('input[accept=".pipython,.py"]').setInputFiles({ name: 'zkouska.py', mimeType: 'text/plain', buffer: Buffer.from(source) })
    await page.waitForTimeout(300)
  }
  const start = async () => { await page.getByLabel('Spustit na Raspberry Pi', { exact: true }).click() }
  const login = async secret => {
    await page.getByLabel('Připojit Raspberry Pi').click()
    await page.getByLabel('Adresa Raspberry Pi').fill('127.0.0.1:' + port)
    await page.getByLabel('Kód z terminálu').fill(secret)
    await page.locator('.carConnect .primary').click()
  }
  await login(code === '000000' ? '000001' : '000000')
  await page.getByText('Kód nesouhlasí').waitFor()
  await page.getByLabel('Kód z terminálu').fill(code)
  await page.locator('.carConnect .primary').click()
  await page.getByText('Připojeno · zkušební režim bez součástek').waitFor()
  await page.locator('.modal > button').click()

  await open('# picarx\njmeno = input("Jméno? ")\nprint("Ahoj " + jmeno + " žluťoučký")')
  await start()
  await says('Jméno?')
  await page.getByPlaceholder('Text pro program na Raspberry Pi').fill('Evo')
  await page.keyboard.press('Enter')
  await says('Ahoj Evo žluťoučký')
  await says('✓ Program na Raspberry Pi skončil')
  await wait(() => log.includes('AUTO stojí'), 'Kola se po programu nezastavila')

  await open('x = 1\nprint(x + y)')
  await start()
  await says('Chyba na Raspberry Pi na řádku 2')

  await open('from time import sleep\nwhile True:\n    print("jede")\n    sleep(0.2)  # picarx')
  await start()
  await says('jede')
  await page.getByLabel('Zastavit na Raspberry Pi').click()
  await says('■ Program na Raspberry Pi zastaven')
  await page.getByLabel('Spustit na Raspberry Pi', { exact: true }).waitFor()

  // Druhý prohlížeč má přijít o službu, dokud je první připojený.
  const other = await context.newPage()
  const denied = await other.goto(origin).then(() => other.evaluate(({ code, port }) => new Promise(done => {
    const ws = new WebSocket('ws://127.0.0.1:' + port)
    ws.onopen = () => ws.send(JSON.stringify({ code })); ws.onmessage = e => done(JSON.parse(e.data).text)
  }), { code, port }))
  assert.match(denied, /někdo jiný/)
  await other.close()

  const stops = () => log.split('AUTO stojí').length
  await start()
  await wait(async () => (await page.getByLabel('Zastavit na Raspberry Pi').count()) > 0, 'Program neběží')
  await says('jede')
  const before = stops()
  await page.close()
  await wait(() => stops() > before && /Odpojeno, program stojí/.test(log), 'Zavření karty program nezastavilo', 12000)

  const refused = await new Promise(resolve => {
    const ws = new WebSocket('ws://127.0.0.1:' + port, { headers: { Origin: 'https://example.com' } })
    ws.onopen = () => resolve(false); ws.onerror = () => resolve(true)
  })
  assert.ok(refused, 'Cizí web prošel')
  assert.ok(!/PAGE|Traceback/.test(log), log)
  console.log('PiCar-X služba: vše prošlo')
} finally {
  car.kill()
  await browser.close()
  await web.close()
  rmSync(home, { recursive: true, force: true })
}
process.exit()
