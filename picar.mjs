// Zkouška stránky picar-test.html se službou picar_server.py a náhradním autem.
// Vyžaduje Python s balíčkem websockets: PYTHON=cesta node picar.mjs [port webu] [port služby]
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { chromium } from 'playwright'
import { preview } from 'vite'

const site = Number(process.argv[2] || 4174), port = Number(process.argv[3] || 8765)
const origin = 'http://127.0.0.1:' + site
const web = await preview({ preview: { host: '127.0.0.1', port: site, strictPort: true } })
const car = spawn(process.env.PYTHON || 'python', ['public/picar_server.py', '--simulate', '--host', '127.0.0.1', '--port', port, '--origin', origin],
  { env: { ...process.env, PYTHONIOENCODING: 'utf-8' } })
let log = ''
car.stdout.setEncoding('utf8').on('data', s => { log += s })
car.stderr.setEncoding('utf8').on('data', s => { log += s })
const wait = async (check, name, ms = 8000) => {
  for (const end = Date.now() + ms; Date.now() < end; await new Promise(r => setTimeout(r, 20))) if (check()) return
  throw Error(name + '\n' + log)
}
const last = () => log.match(/AUTO .*/g)?.at(-1)
// Simulace veřejné adresy zapne v Chromu stejnou ochranu místní sítě jako na GitHub Pages.
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ip-address-space-overrides=127.0.0.1:' + site + '=public'] })
try {
  await wait(() => /Kód: \d{6}/.test(log), 'Služba nenaběhla')
  const code = log.match(/Kód: (\d{6})/)[1]
  const open = async allowed => {
    const context = await browser.newContext({ viewport: { width: 1024, height: 720 } })
    const cdp = await (await browser.newBrowserCDPSession())
    const { targetInfos } = await cdp.send('Target.getTargets')
    const page = await context.newPage()
    const now = (await cdp.send('Target.getTargets')).targetInfos.find(t => !targetInfos.some(o => o.targetId === t.targetId) && t.type === 'page')
    for (const name of ['local-network', 'loopback-network', 'local-network-access'])
      await cdp.send('Browser.setPermission', { permission: { name }, setting: allowed ? 'granted' : 'denied', origin, browserContextId: now.browserContextId })
        .catch(e => console.log('oprávnění', name, e.message.slice(0, 90)))
    page.on('pageerror', e => { throw e })
    await page.goto(origin + '/picar-test.html')
    return page
  }
  const login = async (page, secret) => {
    await page.fill('#address', '127.0.0.1:' + port)
    await page.fill('#code', secret)
    await page.click('#connect')
  }
  const says = (page, text) => page.waitForFunction(t => document.querySelector('#state').textContent.includes(t), text, { timeout: 8000 })

  const denied = await open(false)
  await login(denied, code)
  await says(denied, 'zakázaný')
  await denied.fill('#address', '8.8.8.8')
  await denied.click('#connect')
  await says(denied, 'místní sítě')

  const page = await open(true)
  await login(page, code === '000000' ? '000001' : '000000')
  await says(page, 'Kód nesouhlasí')
  await login(page, code)
  await says(page, 'náhradnímu autu')

  const other = await open(true)
  await login(other, code)
  await says(other, 'někdo jiný')

  const forward = page.locator('[data-drive="1,0"]')
  await forward.hover()
  await page.mouse.down()
  await wait(() => last() === 'AUTO vpřed 30 úhel 0', 'Auto nejede')
  await page.waitForTimeout(1200)
  assert.equal(last(), 'AUTO vpřed 30 úhel 0', 'Držení tlačítka má udržet jízdu')
  await page.mouse.up()
  await wait(() => last() === 'AUTO stojí', 'Uvolnění nezastavilo', 400)

  await page.locator('h1').click()
  await page.keyboard.down('ArrowUp')
  await page.keyboard.down('ArrowLeft')
  await wait(() => last() === 'AUTO vpřed 30 úhel -30', 'Šipky nezatáčejí')
  await page.evaluate(() => dispatchEvent(new Event('blur')))
  await wait(() => last() === 'AUTO stojí', 'Ztráta okna nezastavila', 400)
  await page.keyboard.up('ArrowUp'); await page.keyboard.up('ArrowLeft')

  // Přímé příkazy: omezení hodnot, chybná data a hlídání bez dalších zpráv.
  await page.click('#connect')
  await wait(() => log.includes('Odpojeno'), 'Odpojení')
  const raw = await page.evaluate(async ({ code, port }) => {
    const ws = new WebSocket('ws://127.0.0.1:' + port), errors = []
    await new Promise(r => { ws.onopen = r })
    ws.send(JSON.stringify({ code }))
    ws.onmessage = e => { const d = JSON.parse(e.data); if (d.type === 'error') errors.push(d.text) }
    for (const text of ['nesmysl', '[]', '{"type":"drive","speed":NaN,"angle":0}', '{"type":"drive","speed":true,"angle":0}', '{"type":"exec"}']) ws.send(text)
    ws.send('{"type":"drive","speed":-999,"angle":999}')
    await new Promise(r => setTimeout(r, 1500))
    window.raw = ws
    return errors.length
  }, { code, port })
  assert.equal(raw, 5, 'Každý chybný příkaz má vrátit chybu')
  assert.ok(log.includes('AUTO vzad 30 úhel 30'), 'Chybí omezení rychlosti a úhlu')
  assert.ok(log.includes('Příkazy přestaly chodit'), 'Chybí automatické zastavení')
  assert.equal(last(), 'AUTO stojí')
  await page.evaluate(() => window.raw.close())

  await wait(() => log.match(/Odpojeno/g).length === 2, 'Druhé odpojení')
  await login(page, code)
  await says(page, 'náhradnímu autu')
  await page.waitForFunction(() => +document.querySelector('#count').textContent > 2)
  assert.equal(await page.textContent('#distance'), '42 cm')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Stránka přetéká')
  await page.screenshot({ path: '.test-picar-' + port + '.png' })

  // Zavření karty během jízdy.
  await forward.hover()
  await page.mouse.down()
  await wait(() => last() === 'AUTO vpřed 30 úhel 0', 'Auto nejede podruhé')
  await page.close()
  await wait(() => last() === 'AUTO stojí', 'Zavření karty nezastavilo', 1500)

  // Cizí web se nesmí připojit ani se správným kódem.
  const foreign = await other.evaluate(p => fetch('http://127.0.0.1:' + p).then(() => 'http', () => 'odmítnuto'), port)
  const { WebSocket: Node } = globalThis
  const refused = await new Promise(resolve => {
    const ws = new Node('ws://127.0.0.1:' + port, { headers: { Origin: 'https://example.com' } })
    ws.onopen = () => resolve(false); ws.onerror = () => resolve(true)
  })
  assert.ok(refused, 'Cizí Origin prošel ' + foreign)
  console.log('PiCar-X Wi-Fi: vše prošlo')
} finally {
  car.kill()
  await browser.close()
  await web.close()
}
