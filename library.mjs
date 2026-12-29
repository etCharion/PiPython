// Zkouška oddělených knihoven Pica a PiCar-X s náhradní službou účtu. Firebase ani Javu nepotřebuje.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'

process.env.VITE_FIREBASE_EMULATORS = '1'
const server = await createServer({ server: { host: '127.0.0.1', port: 5194, strictPort: true } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
const problems = []

// Replaces src/cloud.ts. Records without platform imitate projects saved by older versions.
const service = `
const at = n => ({ toMillis: () => n, toDate: () => new Date(n) })
const source = (name, platform) => JSON.stringify({ format: 1, name, code: 'print(1)', circuit: { parts: [], wires: [] }, ...(platform ? { platform } : {}) })
const projects = new Map(), shares = new Map(), inbox = new Map(), reads = window.reads = []
const put = (id, name, inside, header) => projects.set(id, { source: source(name, inside), entry: { id, name, description: '', tags: 'moje ' + id, share: '', revision: 1, parts: [], created: at(1), updated: at(1), ...header } })
put('p1', 'Lampa nová', 'pico', { platform: 'pico' })
put('p2', 'Lampa stará', undefined, { updated: at(2) })
put('c1', 'Jízda nová', 'picar', { platform: 'picar' })
put('c2', 'Jízda stará', 'picar', { updated: at(3) })
const token = c => c.repeat(32)
shares.set(token('a'), source('Od Evy pro Pico')); shares.set(token('b'), source('Od Adama pro auto', 'picar'))
inbox.set(token('a'), { name: 'Od Evy pro Pico' }); inbox.set(token('b'), { name: 'Od Adama pro auto' }); inbox.set(token('c'), { name: 'Zrušený odkaz' })
shares.set(token('d'), source('Nový odkaz na auto', 'picar'))
export async function connect() { return {
  observe(notify) { setTimeout(() => notify({ uid: 'u', email: 'zak@example.com', name: 'Zkušební účet' })); return () => {} },
  last: async () => 'c1', remember: async () => {}, login: async () => {}, logout: async () => {},
  inbox: async () => [...inbox].map(([id, e]) => ({ id, updated: at(1), ...e })),
  bookmark: async (uid, id, name, platform) => { inbox.set(id, { name, platform }) },
  remove: async (uid, id) => { inbox.delete(id) },
  list: async () => [...projects.values()].map(p => ({ ...p.entry })),
  read: async (uid, id) => { reads.push(id); return { source: projects.get(id).source, entry: { ...projects.get(id).entry } } },
  shared: async id => { reads.push(id); if (!shares.has(id)) throw Error('Odkaz už není platný.'); return shares.get(id) },
  async change(uid, id, revision, action, info, text) {
    if (action === 'delete') projects.delete(id)
    else projects.set(id, { source: text, entry: { id, share: '', parts: [], created: at(2), updated: at(2), ...info, platform: JSON.parse(text).platform === 'picar' ? 'picar' : 'pico', revision: revision + 1 } })
    return { share: '', revision: revision + 1 }
  },
} }`

const button = (page, name) => page.getByRole('button', { name, exact: true })
const library = page => page.locator('header .project').click()
const names = page => page.locator('.projectChoices article strong').allInnerTexts().then(all => all.sort())
async function shows(page, tab, expected) {
  await button(page, tab).click()
  let seen
  for (const end = Date.now() + 5000; Date.now() < end; await page.waitForTimeout(50)) {
    seen = await names(page)
    if (seen.join() === [...expected].sort().join()) return
  }
  assert.deepEqual(seen, [...expected].sort(), tab)
}
async function choose(page, title) {
  await page.getByLabel('Nastavení', { exact: true }).click()
  await page.locator('.platforms button', { hasText: title }).click()
}
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 720 } })
  page.setDefaultTimeout(12000)
  page.on('pageerror', e => problems.push(String(e).slice(0, 300)))
  page.on('dialog', d => d.accept(d.defaultValue()))
  await page.route('**/src/cloud.ts*', r => r.fulfill({ contentType: 'text/javascript', body: service }))
  await page.goto('http://127.0.0.1:5194/')
  await page.locator('.welcome .primary', { hasText: 'Pokračovat v projektu Jízda nová' }).filter({ hasText: 'Raspberry Pi 4 · PiCar-X' }).waitFor()
  // Prázdná plocha nemá co ponechat. Starší projekty jdou od naposledy upraveného.
  assert.equal(await page.locator('.welcome').getByText('Ponechat rozdělanou práci').count(), 0)
  assert.deepEqual((await page.locator('.olderProjects button').allInnerTexts()).map(t => t.split('\n')[0]), ['Jízda stará', 'Lampa stará', 'Lampa nová'])
  await page.screenshot({ path: '.test-library-welcome.png' })
  await page.locator('.olderProjects button', { hasText: 'Lampa stará' }).click()
  await page.locator('header .project', { hasText: 'Lampa stará' }).waitFor()
  await page.reload()
  await page.locator('.welcome .primary', { hasText: 'Jízda nová' }).click()
  await page.locator('header .project', { hasText: 'Jízda nová' }).waitFor()
  await choose(page, 'Raspberry Pi Pico W')

  await library(page)
  await shows(page, 'Vlastní', ['Lampa nová', 'Lampa stará'])
  await page.getByRole('button', { name: /^Štítky/ }).click()
  const tags = await page.locator('.tagPicker label').allInnerTexts()
  assert.ok(tags.includes('moje p2') && !tags.includes('moje c2'))
  // More tags show projects with any of them, received links stay in their tab.
  await page.getByRole('checkbox', { name: 'moje p1', exact: true }).check()
  await shows(page, 'Vlastní', ['Lampa nová'])
  await page.getByRole('button', { name: /^Štítky/ }).click()
  await page.getByRole('checkbox', { name: 'moje p2', exact: true }).check()
  await shows(page, 'Vlastní', ['Lampa nová', 'Lampa stará'])
  await shows(page, 'Sdílené', ['Od Evy pro Pico', 'Zrušený odkaz'])
  await button(page, 'Vlastní').click()
  await page.screenshot({ path: '.test-library-tags.png' })
  await page.reload()
  await page.locator('.welcome .primary', { hasText: 'Jízda nová' }).waitFor()
  await page.locator('.modal > button').click()
  await library(page)
  assert.match(await page.getByRole('button', { name: /^Štítky/ }).innerText(), /moje p1, moje p2/)
  await page.getByRole('button', { name: /^Štítky/ }).click()
  await page.screenshot({ path: '.test-library-tags.png' })
  await page.getByRole('button', { name: 'Zrušit výběr', exact: true }).click()
  await page.keyboard.press('Escape')
  await shows(page, 'Sdílené', ['Od Evy pro Pico', 'Zrušený odkaz'])
  await button(page, 'Ukázkové').click()
  const pico = await page.locator('.projectChoices .lesson').evaluateAll(all => all.map(e => e.ariaLabel))
  await page.screenshot({ path: '.test-library-pico.png' })
  await page.locator('.cloudModal > button').click()

  await choose(page, 'PiCar-X')
  await library(page)
  await shows(page, 'Vlastní', ['Jízda nová', 'Jízda stará'])
  await page.screenshot({ path: '.test-library-car.png' })
  await shows(page, 'Sdílené', ['Od Adama pro auto', 'Zrušený odkaz'])
  await button(page, 'Ukázkové').click()
  const car = await page.locator('.projectChoices .lesson').evaluateAll(all => all.map(e => e.ariaLabel))
  assert.ok(pico.length > 20 && car.length > 20, 'Chybí ukázky')
  // The source of an older project is read only once. A revoked link is asked again.
  const reads = await page.evaluate(() => window.reads.filter(id => id !== 'c'.repeat(32)))
  assert.deepEqual(reads.sort(), ['a'.repeat(32), 'b'.repeat(32), 'c2', 'p2'].sort())

  // A copy and a new project stay in the part where they were made.
  await button(page, 'Vlastní').click()
  await page.locator('article', { hasText: 'Jízda stará' }).getByText('Duplikovat').click()
  await shows(page, 'Vlastní', ['Jízda nová', 'Jízda stará', 'Kopie · Jízda stará'])
  await page.locator('.cloudModal > button').click()
  await button(page, 'Nový projekt').click()
  await page.getByLabel('Název nového projektu').fill('Moje auto')
  await button(page, 'Vytvořit projekt').click()
  await page.locator('.cloudButton small').filter({ hasText: 'Uloženo' }).waitFor()
  await library(page)
  await shows(page, 'Vlastní', ['Jízda nová', 'Jízda stará', 'Kopie · Jízda stará', 'Moje auto'])
  await page.locator('.cloudModal > button').click()
  await choose(page, 'Pico W')
  await library(page)
  await shows(page, 'Vlastní', ['Lampa nová', 'Lampa stará'])

  // The window grows with the screen, tabs and filters stay in sight and a card is edited in its place.
  await page.setViewportSize({ width: 1920, height: 1080 })
  await button(page, 'Vše').click()
  const columns = () => page.locator('.projectChoices').evaluate(e => getComputedStyle(e).gridTemplateColumns.split(' ').length)
  assert.ok(await columns() >= 6, 'Velký monitor má ukázat víc sloupců')
  await page.setViewportSize({ width: 1024, height: 720 })
  assert.equal(await columns(), 3)
  const inside = await page.locator('.cloudModal').evaluate(e => { e.scrollTop = 900; return e.scrollTop > 0 && e.scrollWidth <= e.clientWidth })
  assert.ok(inside, 'Okno se má posouvat jen svisle')
  for (const at of [page.locator('.cloudModal > button'), button(page, 'Vlastní'), page.getByLabel('Hledat', { exact: true })]) {
    const box = await at.boundingBox()
    assert.ok(box.y > 0 && box.y < 220, 'Ovládání knihovny má zůstat nahoře')
  }
  await button(page, 'Vlastní').click()
  const place = await page.locator('.ownProject', { hasText: 'Lampa stará' }).boundingBox()
  await button(page, 'Upravit Lampa stará').click()
  const form = await page.locator('.cardForm').boundingBox()
  assert.ok(Math.abs(form.x - place.x) < 2 && Math.abs(form.y - place.y) < 2, 'Úpravy mají být na místě karty')
  await page.getByLabel('Upravit název').fill('Lampa opravená')
  await button(page, 'Uložit změny').click()
  await shows(page, 'Vlastní', ['Lampa nová', 'Lampa opravená'])

  // A link for the other part says where to find it.
  await page.evaluate(() => { location.hash = '#projekt=' + 'd'.repeat(32) })
  await button(page, 'Přidat do sdílených').click()
  await page.getByText('Projekt je mezi sdílenými v části Raspberry Pi 4 · PiCar-X').waitFor()
  await shows(page, 'Sdílené', ['Od Evy pro Pico', 'Zrušený odkaz'])
  await page.locator('.cloudModal > button').click()
  await choose(page, 'PiCar-X')
  await library(page)
  await shows(page, 'Sdílené', ['Od Adama pro auto', 'Nový odkaz na auto', 'Zrušený odkaz'])
  assert.deepEqual(problems, [])
  console.log('Oddělené knihovny Pica a PiCar-X: vše prošlo')
} finally {
  await browser.close()
  await server.close()
}
process.exit()
