// Zkouška spojení aplikace se službou picar_service.py bez auta.
// Vyžaduje sestavení a Python s balíčkem websockets: PYTHON=cesta node carservice.mjs [port webu] [port služby]
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const site = Number(process.argv[2] || 4175), port = Number(process.argv[3] || 8766)
const origin = 'http://127.0.0.1:' + site
const web = await preview({ build: { outDir: process.env.DIST || 'dist' }, preview: { host: '127.0.0.1', port: site, strictPort: true } })
// Služba ukládá do domovské složky, test jí proto dá vlastní dočasnou.
const home = mkdtempSync(join(tmpdir(), 'pipython-'))
// Náhrada knihovny sunfounder_controller. Chová se stejně: zpráva přepíše všechny hodnoty a po odpojení zůstanou poslední.
mkdirSync(join(home, 'pipython'))
writeFileSync(join(home, 'pipython', 'sunfounder_controller.py'), `import asyncio, json, threading, websockets
class SunFounderController:
    def __init__(self):
        self.recv_dict, self.send_dict = {}, {'Name': '', 'Type': None, 'Check': 'SunFounder Controller'}
    def set_name(self, name): self.send_dict['Name'] = name
    def get(self, key, default=None): return self.recv_dict.get(key, default)
    def set(self, key, value): self.send_dict[key] = value
    def start(self): threading.Thread(target=lambda: asyncio.run(self.main()), daemon=True).start()
    async def main(self):
        async with websockets.serve(self.client, '127.0.0.1', ${port + 1}): await asyncio.Future()
    async def client(self, link):
        async def send():
            while True:
                await link.send(json.dumps(self.send_dict))
                await asyncio.sleep(0.01)
        sender = asyncio.create_task(send())
        try:
            async for text in link: self.recv_dict = json.loads(text)
        except websockets.ConnectionClosed: pass
        finally: sender.cancel()
`)
const car = spawn(process.env.PYTHON || 'python', [process.env.SERVICE || 'public/picar_service.py', '--simulate', '--host', '127.0.0.1', '--port', port, '--origin', origin, '--controller', port + 1],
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
  await wait(() => log.includes('/PiPython/#auto='), 'Služba nevypsala odkaz')
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } })
  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  page.on('dialog', d => d.accept(d.defaultValue()))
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
  // Druhý kód v terminálu je jen pro telefon.
  await page.getByLabel('Kód z terminálu').fill(log.match(/telefonu: (\d{6})/)[1])
  await page.locator('.carConnect .primary').click()
  await page.getByText('Tohle je kód jen pro ovladač v telefonu').waitFor()
  await page.getByLabel('Kód z terminálu').fill(code)
  await page.locator('.carConnect .primary').click()
  await page.getByText('Připojeno · zkušební režim bez součástek').waitFor()
  // Kontrola knihoven. Náhradní auto má jen ovladač, který si test vytvořil ve složce s programy.
  const libraries = page.getByLabel('Knihovny v Raspberry Pi')
  await libraries.getByText('✗ Knihovna auta').waitFor()
  await libraries.getByRole('button', { name: 'Zkontrolovat znovu' }).click()
  await libraries.getByText('✓ Zkontrolováno').waitFor()
  if (process.env.SHOTS) { await libraries.scrollIntoViewIfNeeded(); await page.screenshot({ path: process.env.SHOTS + '/knihovny.png' }) }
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

  // Program z Mojí knihovny putuje uvnitř hlavního programu a neposune řádky.
  await page.locator('input[accept=".pipython,.py"]').setInputFiles({ name: 'show.pipython', mimeType: 'text/plain', buffer: Buffer.from(JSON.stringify({ format: 1, name: 'show', platform: 'picar', circuit: { parts: [], wires: [] },
    code: 'from ukazka import ukazka, deleni\nukazka()\nukazka()\ndeleni(0)', modules: { ukazka: 'pocet = 0\ndef deleni(x):\n    return 1 / x\n\ndef ukazka():\n    global pocet\n    pocet = pocet + 1\n    print("ř z knihovny", pocet)\n' } })) })
  await page.waitForTimeout(300)
  await start()
  await says('ř z knihovny 2')
  await says('Chyba na Raspberry Pi na řádku 4')
  await says('uvnitř programu ukazka z knihovny, na jeho řádku 3')

  await open('from time import sleep\nwhile True:\n    print("jede")\n    sleep(0.2)  # picarx')
  await start()
  await says('jede')
  await page.getByLabel('Zastavit na Raspberry Pi').click()
  await says('■ Program na Raspberry Pi zastaven, motory dostaly povel k vypnutí')
  await page.getByLabel('Spustit na Raspberry Pi', { exact: true }).waitFor()

  // Otevřený dialog zastaví stránku stejně jako tahle smyčka. Bez programu spojení vydrží, za jízdy se program zastaví a spojení se samo obnoví.
  const freeze = () => page.evaluate(() => { for (const end = Date.now() + 4500; Date.now() < end;); })
  const restored = async () => (await terminal.innerText()).split('je obnovené').length, drops = () => log.split('Odpojeno, program stojí').length
  const calm = drops()
  await freeze()
  await page.waitForTimeout(1500)
  if (!process.env.SERVICE) assert.equal(drops(), calm, 'Nečinný prohlížeč přišel o spojení')
  await wait(async () => await page.locator('.tool.connect i').evaluate(e => getComputedStyle(e).backgroundColor) === 'rgb(7, 134, 96)', 'Nečinný prohlížeč se znovu nepřipojil', 15000)
  await start()
  await wait(async () => (await page.getByLabel('Zastavit na Raspberry Pi').count()) > 0, 'Program neběží')
  const renewed = await restored(), running = drops()
  await freeze()
  await wait(async () => await restored() > renewed, 'Spojení se samo neobnovilo', 15000)
  assert.ok(drops() > running, 'Mlčící prohlížeč nechal program běžet')
  await page.getByLabel('Spustit na Raspberry Pi', { exact: true }).waitFor()
  await start()
  await page.getByLabel('Zastavit na Raspberry Pi').click()
  await page.getByLabel('Spustit na Raspberry Pi', { exact: true }).waitFor()

  // Druhý prohlížeč má přijít o službu, dokud je první připojený.
  const other = await context.newPage()
  const denied = await other.goto(origin).then(() => other.evaluate(({ code, port }) => new Promise(done => {
    const ws = new WebSocket('ws://127.0.0.1:' + port)
    ws.onopen = () => ws.send(JSON.stringify({ code })); ws.onmessage = e => done(JSON.parse(e.data).text)
  }), { code, port }))
  assert.match(denied, /někdo jiný/)
  await other.close()

  // Ovladač: počítač i telefon řídí stejný program, hodnoty z programu vidí oba.
  const own = { items: [{ id: 'a', type: 'joystick', name: 'jízda', x: 0, y: 4, w: 4, h: 5 }, { id: 'b', type: 'button', name: 'klakson', x: 12, y: 6, w: 4, h: 3 }, { id: 'c', type: 'slider', name: 'jas', x: 5, y: 7, w: 5, h: 2 }, { id: 'd', type: 'value', name: 'krok', x: 0, y: 0, w: 4, h: 2 }] }
  const program = 'from sunfounder_controller import SunFounderController\nfrom time import sleep\novladac = SunFounderController()\novladac.start()\nold = None\nn = 0\nwhile True:\n    new = [ovladac.get("jízda"), ovladac.get("klakson"), ovladac.get("jas")]\n    if new != old:\n        print("mam", *new)\n        n += 1\n        ovladac.set("krok", n)\n    old = new\n    sleep(0.02)  # picarx'
  const last = async () => (await terminal.innerText()).trimEnd().split('\n').at(-1)
  const hears = (text, ms) => wait(async () => await last() === text, 'Program nemá naposledy ' + text, ms).catch(async e => { throw Error(e.message + '\nmá: ' + await last()) })
  await page.locator('input[accept=".pipython,.py"]').setInputFiles({ name: 'ovladac.pipython', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ format: 1, platform: 'picar', name: 'ovladac', code: program, circuit: { parts: [], wires: [] }, car: { pad: own } })) })
  await page.locator('aside > nav').getByRole('button', { name: 'Ovladač', exact: true }).click()
  await start()
  await hears('mam [0, 0] False 0')
  const stickOf = p => p.locator('[data-tile="jízda"]').getByRole('slider')
  const pull = async (p, up) => { const b = await stickOf(p).boundingBox(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.mouse.move(b.x + b.width / 2, up ? b.y + 2 : b.y + b.height - 2, { steps: 3 }) }
  await pull(page, true)
  await hears('mam [0, 100] False 0')
  await page.locator('[data-tile=krok]').getByText(/^\d+$/).waitFor()
  await page.mouse.up()
  await hears('mam [0, 0] False 0')

  const second = log.match(/telefonu: (\d{6})/)[1]
  await page.getByLabel('Ovládat z telefonu').click()
  await page.getByRole('img', { name: 'QR kód s odkazem na ovladač' }).waitFor()
  await page.getByText('Zatím se žádný telefon nepřipojil.').waitFor()
  const mobile = await browser.newContext({ viewport: { width: 800, height: 360 }, hasTouch: true, isMobile: true })
  const join2 = async () => {
    const phone = await mobile.newPage()
    phone.setDefaultTimeout(8000)
    phone.on('pageerror', e => { log += '\nPAGE ' + e })
    await phone.goto(origin + '/#ovladac=127.0.0.1:' + port + '/' + second)
    await phone.getByRole('button', { name: 'Řídit auto' }).click()
    await stickOf(phone).waitFor()
    return phone
  }
  let phone = await join2()
  await page.getByText('Telefon je připojený.').waitFor()
  await phone.getByText('Řídíš skutečné auto').waitFor()
  await pull(phone, false)
  await hears('mam [0, -100] False 0')
  await phone.locator('[data-tile=krok]').getByText(/^\d+$/).waitFor()
  await phone.mouse.up()
  await hears('mam [0, 0] False 0')
  // Zavřený telefon i telefon, který se odmlčel, vrátí prvky do klidu. Posuvník zůstává.
  await pull(phone, true)
  await hears('mam [0, 100] False 0')
  await phone.close()
  await hears('mam [0, 0] False 0', 4000)
  phone = await join2()
  await pull(phone, true)
  await hears('mam [0, 100] False 0')
  // Zastavená stránka neposílá nic, stejně jako telefon bez signálu.
  await phone.evaluate(() => { const send = WebSocket.prototype.send; WebSocket.prototype.send = function () {}; window.back = () => { WebSocket.prototype.send = send } })
  await hears('mam [0, 0] False 0', 4000)
  await phone.evaluate(() => window.back())
  await wait(async () => await stickOf(phone).getAttribute('aria-valuetext') === 'x 0, y 0', 'Páčka v telefonu po výpadku není v klidu')
  await phone.mouse.up()
  // Po obnoveném spojení nic nejede samo a posuvník z počítače zůstává.
  const jas = page.locator('[data-tile=jas]').getByRole('slider')
  await jas.scrollIntoViewIfNeeded()
  const jb = await jas.boundingBox()
  await page.mouse.click(jb.x + jb.width - 3, jb.y + jb.height / 2)
  await hears('mam [0, 0] False 100')
  await wait(async () => await phone.locator('[data-tile=jas]').getByRole('slider').getAttribute('aria-valuenow') === '100', 'Telefon neukazuje posuvník z počítače')
  await phone.close()
  phone = await join2()
  await phone.waitForTimeout(500)
  await hears('mam [0, 0] False 100')
  assert.equal(await phone.locator('[data-tile=jas]').getByRole('slider').getAttribute('aria-valuenow'), '100')
  // Starý kód se nezkouší pořád dokola a neblokuje přihlášení.
  const stale = await mobile.newPage()
  await stale.goto(origin + '/#ovladac=127.0.0.1:' + port + '/' + (second === '000001' ? '000002' : '000001'))
  await stale.getByText('Kód už neplatí').waitFor()
  await stale.close()
  // Kód ovladače program nespustí, ani nezmění rozložení.
  const forbidden = await phone.evaluate(({ port, second }) => new Promise(done => {
    const ws = new WebSocket('ws://127.0.0.1:' + port), got = []
    ws.onopen = () => { ws.send(JSON.stringify({ code: second })); for (const m of [{ type: 'run', code: 'print("cizi program")' }, { type: 'save', name: 'x', code: 'x' }, { type: 'pad', pad: {}, idle: {} }, { type: 'input', text: 'x' }, { type: 'remote', values: { a: { b: 1 } } }, { type: 'remote', values: 5 }, { type: 'remote', values: { a: 1 / 3 } }]) ws.send(JSON.stringify(m)) }
    ws.onmessage = e => got.push(JSON.parse(e.data).type)
    setTimeout(() => { ws.close(); done(got) }, 800)
  }), { port, second })
  assert.ok(!forbidden.includes('started') && !forbidden.includes('saved'), forbidden.join())
  assert.equal(forbidden.filter(t => t === 'error').length, 2, forbidden.join())
  assert.ok(!(await terminal.innerText()).includes('cizi program'))
  await phone.locator('[data-tile="jízda"]').waitFor()
  // Telefon program zastaví a po dalším spuštění řídí znovu.
  await phone.getByLabel('Zastavit auto').click()
  await says('■ Program na Raspberry Pi zastaven')
  await phone.getByText('Program neběží, spusť ho z počítače').waitFor()
  await page.getByLabel('Spustit na Raspberry Pi', { exact: true }).waitFor()
  await start()
  await phone.getByText('Řídíš skutečné auto').waitFor()
  await pull(phone, true)
  await hears('mam [0, 100] False 100')
  await phone.mouse.up()
  // Simulace spuštěná za jízdy auto zastaví a ovladač řídí ji.
  await page.getByLabel('Simulovat', { exact: true }).click()
  await hears('mam [0, 0] False 100')
  await page.waitForTimeout(2500)
  await pull(page, true)
  await hears('mam [0, 100] False 100')
  await page.mouse.up()
  await hears('mam [0, 0] False 100')
  await page.getByLabel('Zastavit', { exact: true }).first().click()
  await page.getByLabel('Spustit na Raspberry Pi', { exact: true }).waitFor()
  await mobile.close()

  // Prvek přejmenovaný ve chvíli, kdy je telefon bez signálu, nesmí zůstat stisknutý.
  await page.getByLabel('Spustit na Raspberry Pi', { exact: true }).waitFor()
  await page.locator('.tool.connect').click()
  await page.locator('.carConnect').getByRole('button', { name: 'Odpojit' }).click()
  await page.locator('.modal > button').click()
  const kept = await page.evaluate(async ({ port, code, second, program }) => {
    const join = first => new Promise(done => { const ws = new WebSocket('ws://127.0.0.1:' + port); ws.onopen = () => ws.send(JSON.stringify({ code: first })); ws.got = ''; ws.onmessage = e => { const d = JSON.parse(e.data); if (d.type === 'ready') done(ws); if (d.type === 'out') ws.got += d.text } })
    const pause = ms => new Promise(done => setTimeout(done, ms)), say = (ws, data) => ws.send(JSON.stringify(data))
    const main = await join(code), alive = setInterval(() => say(main, { type: 'ping' }), 300)
    say(main, { type: 'pad', pad: { items: [] }, idle: { plyn: 0 } })
    say(main, { type: 'run', code: program })
    const phone = await join(second)
    await pause(1500)
    say(phone, { type: 'remote', values: { plyn: 100 } })
    await pause(500)
    say(main, { type: 'pad', pad: { items: [] }, idle: { rychlost: 0 } })
    await pause(700)
    say(main, { type: 'remote', values: { rychlost: JSON.parse('1' + '0'.repeat(400)) } })
    main.send('{"type":"remote","values":{"rychlost":1' + '0'.repeat(400) + '}}')
    await pause(500)
    const result = [main.got.trim().split('\n').at(-1), main.readyState]
    // Opožděná zpráva telefonu, který vzápětí zmizí.
    say(phone, { type: 'remote', values: { plyn: 91 } }); phone.close(); await pause(900)
    result.push(main.got.trim().split('\n').at(-1), main.got.includes('plyn 91'))
    clearInterval(alive); say(main, { type: 'stop' }); await pause(1200); main.close(); await pause(1200)
    return result
  }, { port, code, second, program: 'from sunfounder_controller import SunFounderController\nfrom time import sleep\no = SunFounderController()\no.start()\nold = 5\nwhile True:\n    new = o.get("plyn")\n    if new != old:\n        print("plyn", new)\n    old = new\n    sleep(0.02)  # picarx' })
  assert.deepEqual(kept, ['plyn 0', 1, 'plyn 0', true])
  await login(code)
  await page.getByText('Připojeno · zkušební režim bez součástek').waitFor()
  await page.locator('.modal > button').click()
  // Klíče z Nastavení. Klíč smí být jen v secret.py, ostatní řádky souboru zůstanou.
  const secret = join(home, 'pipython', 'secret.py'), key = 'zkusebni-klic-123456'
  writeFileSync(secret, '# moje poznámka\nOPENAI_API_KEY = "puvodni"\n')
  const settings = page.getByLabel('Klíče pro AI')
  await open('from secret import MISTRAL_API_KEY\nprint(len(MISTRAL_API_KEY))')
  await start()
  await says('Klíč MISTRAL_API_KEY v souboru secret není')
  await page.getByRole('button', { name: 'Nahrát klíč' }).click()
  assert.ok(await settings.getByLabel(/Šifrovaně/).isDisabled())
  assert.equal(await settings.getByLabel('Služba').inputValue(), 'MISTRAL_API_KEY')
  await settings.getByLabel('Klíč', { exact: true }).fill(key)
  if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/klice.png' })
  await settings.getByRole('button', { name: 'Uložit do Raspberry Pi' }).click()
  await settings.getByText('✓ Klíč je v Raspberry Pi').waitFor()
  assert.equal(readFileSync(secret, 'utf8').replace(/\r/g, ''), '# moje poznámka\nOPENAI_API_KEY = "puvodni"\nMISTRAL_API_KEY = "' + key + '"\n')
  assert.ok(!readFileSync(join(home, 'pipython', 'main.py'), 'utf8').includes(key), 'Klíč zůstal v main.py')
  assert.ok(!existsSync(join(home, 'pipython', 'secret.new')))
  assert.equal(await settings.getByLabel('Klíč', { exact: true }).inputValue(), '')
  await settings.getByLabel('Smazat klíč OpenAI').click()
  await settings.getByText('Klíč je smazaný.').waitFor()
  assert.ok(!readFileSync(secret, 'utf8').includes('OPENAI'))
  writeFileSync(secret, 'MISTRAL_API_KEY = "nedokoncene\n')
  await settings.getByLabel('Klíč', { exact: true }).fill(key)
  await settings.getByLabel('Služba').selectOption('OPENAI_API_KEY')
  await settings.getByRole('button', { name: 'Uložit do Raspberry Pi' }).click()
  await settings.getByText('nic se nezměnilo').waitFor()
  assert.equal(readFileSync(secret, 'utf8'), 'MISTRAL_API_KEY = "nedokoncene\n')
  writeFileSync(secret, 'MISTRAL_API_KEY = "' + key + '"\n')
  await page.locator('.modal > button').click()
  // Připojení z Nastavení vrátí uživatele zpátky ke klíčům, a to i v malém okně.
  await page.setViewportSize({ width: 1024, height: 720 })
  await page.locator('.tool.connect').click()
  await page.locator('.carConnect').getByRole('button', { name: 'Odpojit' }).click()
  await page.locator('.modal > button').click()
  await page.getByLabel('Nastavení', { exact: true }).click()
  await settings.getByRole('button', { name: 'Připojit Raspberry Pi' }).click()
  await page.getByLabel('Kód z terminálu').fill(code)
  await page.locator('.carConnect .primary').click()
  await settings.getByRole('button', { name: 'Zjistit uložené klíče' }).click()
  await settings.getByText('✓ AI Vibe od Mistralu').waitFor()
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Stránka přetéká')
  await page.locator('.modal > button').click()
  await page.setViewportSize({ width: 1366, height: 768 })
  assert.ok(!(await page.locator('body').innerText()).match(/@@PIE|zkusebni-klic/), 'Pomocný program je vidět v aplikaci')
  await start()
  await says(String(key.length))
  await open('from secret import MISTRAL_API_KEY\nprint("Error: 401 Unauthorized")')
  await start()
  await says('AI se nepřipojila. Může to být tím')
  await open('from time import sleep\nwhile True:\n    print("jede")\n    sleep(0.2)  # picarx')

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
  // Zavřený prohlížeč zastaví program v autě, teprve potom může skončit služba.
  await browser.close()
  await new Promise(done => setTimeout(done, 1500))
  car.kill()
  await new Promise(done => car.exitCode === null && car.signalCode === null ? car.once('exit', done) : done())
  await web.close()
  try { rmSync(home, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }) } catch {} // Windows chvíli drží otevřené soubory
}
process.exit()
