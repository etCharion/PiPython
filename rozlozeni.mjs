// Rozložení bloků drží na místě a šipky nevedou přes sebe. Zkušební program má skupiny vedle sebe.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const source = `from picarx import Picarx
from picarx.tts import EdgeTTS
from readchar import readkey
from threading import Thread
from time import sleep
auto = Picarx()
mluvci = EdgeTTS()
klavesa = ''
kontrola = True
def nouzove_zastaveni():
    global klavesa
    if readkey() == ' ':
        global kontrola
        kontrola = False
        auto.stop()
def rizeni_klavesnice():
    while True:
        global klavesa
        if klavesa == '\\x1b[D':
            auto.set_dir_servo_angle(-30)
            print("Levo")
        elif klavesa == '\\x1b[C':
            auto.set_dir_servo_angle(30)
            print("Pravo")
        elif klavesa == '\\x1b[A':
            auto.set_dir_servo_angle(0)
def klavesa_kontrola():
    global klavesa
    while True:
        klavesa = readkey()
        sleep(0.1)
Thread(target=klavesa_kontrola, daemon=True).start()
Thread(target=rizeni_klavesnice, daemon=True).start()
Thread(target=nouzove_zastaveni, daemon=True).start()
while auto.get_distance() > 30 and kontrola == True:
    auto.forward(30)
    sleep(0.05)
auto.stop()
print("Stojím", auto.get_distance(), "cm před zdí")
mluvci.say("Stojím před překážkou ve vzdálenosti")
mluvci.say(auto.get_distance())`

const server = process.argv[2] ? null : await preview({ preview: { host: '127.0.0.1' } })
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage({ viewport: { width: 1900, height: 1500 }, serviceWorkers: 'block' })
const errors = []
p.on('pageerror', e => errors.push(e.stack))
p.on('dialog', d => d.accept(d.defaultValue()))
p.setDefaultTimeout(9000)
const wait = (n = 400) => p.waitForTimeout(n)
const canvas = p.locator('.canvas .pieCanvas')
let ids = {}
const spots = () => canvas.evaluate((el, ids) => Object.fromEntries(Object.entries(ids).map(([name, id]) => {
  const g = [...el.children].find(x => x.dataset.id === id)
  const m = g?.transform.baseVal.consolidate()?.matrix
  return [name, m && [Math.round(m.e), Math.round(m.f)]]
})), ids)
const open = async (name, content) => {
  await p.locator('input[accept=".pipython,.py"]').setInputFiles({ name, mimeType: 'text/plain', buffer: Buffer.from(content) })
  await wait(1200)
}
const save = async () => {
  const saved = p.waitForEvent('download')
  await p.getByRole('button', { name: 'Uložit', exact: true }).first().click()
  return JSON.parse(await readFile(await (await saved).path(), 'utf8'))
}
const fit = async () => { await p.getByTitle('Zobrazit vše').click(); await wait(250) }
const shot = async name => { await fit(); await p.locator('.blockStage').screenshot({ path: '.test-rozlozeni-' + name + '.png' }) }
// Žádné dvě šipky nesmí ležet v delším úseku na sobě.
const arrowsApart = async when => {
  const hits = await canvas.evaluate(el => {
    const lines = [...el.querySelectorAll('.flowLinks path[stroke-dasharray]')].map(path => {
      const points = path.getAttribute('d').match(/[MLQ][^MLQ]*/g).filter((_, i, all) => !all[i][0].startsWith('L') || i === all.length - 1)
        .map(part => part.slice(1).trim().split(' ').map(Number))
      return points.slice(1).map((point, i) => [points[i].slice(0, 2), point.slice(0, 2)])
    })
    const found = []
    lines.forEach((a, i) => lines.slice(i + 1).forEach((b, j) => {
      for (const [p, q] of a) for (const [r, s] of b) for (const k of [0, 1]) {
        if (p[k] !== q[k] || r[k] !== s[k] || Math.abs(p[k] - r[k]) >= 6) continue
        const o = 1 - k, common = Math.min(Math.max(p[o], q[o]), Math.max(r[o], s[o])) - Math.max(Math.min(p[o], q[o]), Math.min(r[o], s[o]))
        if (common > 1) found.push([i, i + 1 + j, common, p, q, r, s])
      }
    }))
    return { count: lines.length, found }
  })
  assert.ok(hits.count > 8)
  assert.deepEqual(hits.found, [], 'Šipky vedou přes sebe ' + when)
}
const type = async (old, text) => {
  await fit()
  await canvas.getByText(old, { exact: true }).last().click()
  await p.locator('.blocklyHtmlInput').fill(text)
  await p.keyboard.press('Enter')
  await wait()
}
// Odpojí skupinu od předchozího bloku a připojí ji zpět šipkou na dané místo.
function split(project, text, area, x, y) {
  const line = project.code.split('\n').findIndex(row => row.startsWith(text)) + 1
  const id = project.layout.lines[line]
  const visit = block => {
    if (block.next?.block.id === id) {
      const group = block.next.block
      delete block.next
      block.data = JSON.stringify({ ...JSON.parse(block.data || '{}'), next: id })
      group.data = JSON.stringify({ ...JSON.parse(group.data || '{}'), area })
      project.layout.blocks.blocks.push({ ...group, x, y })
      return true
    }
    return [block.next, ...Object.values(block.inputs ?? {})].some(slot => slot?.block && visit(slot.block))
  }
  assert.ok(project.layout.blocks.blocks.some(visit), text)
  return id
}
try {
  await p.goto(process.argv[2] || server.resolvedUrls.local[0])
  // Rozložení vznikne až první změnou v blocích.
  await open('a.py', source.replace('sleep(0.1)', 'sleep(0.25)'))
  await type('0.25', '0.1')
  const project = await save()
  assert.equal(project.code, source)
  // Skupina bez uložené části vzniká puštěním pod konec programu. Patří tam, odkud vede šipka.
  ids = {
    mluvci: split(project, 'mluvci.say("Stoj', undefined, 830, 1990),
    klavesa: split(project, 'def klavesa_kontrola', 3, 70, 1170),
    rizeni: split(project, 'def rizeni_klavesnice', 3, 560, 748),
  }
  delete project.layout.places
  const placed = { mluvci: [830, 1990], klavesa: [70, 1170], rizeni: [560, 748] }
  await open('a.pipython', JSON.stringify(project))
  const start = await spots()
  assert.deepEqual(start, placed, 'Otevření projektu posunulo skupiny')
  await arrowsApart('po otevření')
  await shot('otevreni')

  // Krátká úprava textu nesmí pohnout ničím, ani po opakování.
  for (const [old, text] of [['0.1', '0.2'], ['0.2', '0.15'], ['0.05', '0.1'], ['0.1', '0.05'], ['"Levo"', '"Vlevo"'], ['"Vlevo"', '"Levo"'], ['0.15', '0.1']]) {
    await type(old, text)
    assert.deepEqual(await spots(), start, 'Změna ' + old + ' na ' + text + ' posunula skupiny')
  }
  console.log('Úpravy textu drží rozložení OK')

  // Rostoucí blok smí souseda odsunout jen při překryvu a po zmenšení ho pustí zpět.
  await type('"cm před zdí"', '"centimetrů před zdí, kterou auto právě vidí"')
  const pushed = await spots()
  assert.notDeepEqual(pushed.mluvci, start.mluvci)
  assert.deepEqual({ ...pushed, mluvci: 0 }, { ...start, mluvci: 0 })
  await arrowsApart('po odsunutí')
  await type('"centimetrů před zdí, kterou auto právě vidí"', '"cm před zdí"')
  assert.deepEqual(await spots(), start, 'Skupina se nevrátila na své místo')
  console.log('Odsunutí při překryvu a návrat OK')

  // Řádek dopsaný v Pythonu posune všechny skupiny pod ním společně.
  await p.getByRole('button', { name: 'Vedle sebe', exact: true }).first().click()
  await p.locator('.cm-line').filter({ hasText: /^klavesa = ''$/ }).click()
  await p.keyboard.press('End')
  await p.keyboard.type('\nrychlost = 5')
  await wait(1500)
  const lower = await spots()
  const shifts = Object.keys(start).map(name => [lower[name][0] - start[name][0], lower[name][1] - start[name][1]])
  assert.ok(shifts[0][1] > 20 && shifts.every(([x, y]) => x === 0 && Math.abs(y - shifts[0][1]) <= 1), JSON.stringify(shifts))
  await p.getByTitle('Zpět', { exact: true }).click()
  await wait(1000)
  for (let i = 0; i < 6 && (await spots()).rizeni[1] !== start.rizeni[1]; i++) { await p.getByTitle('Zpět', { exact: true }).click(); await wait(800) }
  assert.deepEqual(await spots(), start, 'Zpět nevrátilo rozložení')
  await p.getByRole('button', { name: 'Bloky', exact: true }).first().click()
  await wait(800)
  assert.deepEqual(await spots(), start)
  console.log('Úprava v Pythonu a Zpět drží rozložení OK')

  // Tažením skupina zůstane tam, kam ji student pustí, i pod koncem programu.
  await fit()
  const say = canvas.locator('g[data-id="' + ids.mluvci + '"]')
  const box = await say.boundingBox()
  await p.mouse.move(box.x + 7, box.y + 9)
  await p.mouse.down()
  await p.mouse.move(box.x - 113, box.y + 69, { steps: 12 })
  await p.mouse.up()
  await wait()
  const moved = await spots()
  assert.ok(moved.mluvci[0] < start.mluvci[0] - 100 && moved.mluvci[1] > start.mluvci[1] + 50, JSON.stringify(moved))
  await type('0.05', '0.06')
  assert.deepEqual(await spots(), moved)
  const again = await save()
  assert.equal(again.code, source.replace('0.05', '0.06'))
  await open('b.pipython', JSON.stringify(again))
  assert.deepEqual(await spots(), moved, 'Uložení a otevření změnilo rozložení')
  await arrowsApart('po přetažení')
  await shot('pretazeni')
  console.log('Přetažení, uložení a otevření OK')

  await p.getByTitle('Uspořádat').click()
  await wait()
  const tidy = await spots()
  assert.ok(Math.abs(tidy.rizeni[1] - tidy.klavesa[1]) <= 1 && tidy.klavesa[0] > tidy.rizeni[0], 'Uspořádat neskládá funkce vedle sebe')
  assert.ok(tidy.mluvci[1] < 2600, 'Uspořádat nechalo velkou mezeru')
  await arrowsApart('po uspořádání')
  await shot('usporadani')
  assert.equal((await save()).code, again.code)
  await p.getByTitle('Zpět', { exact: true }).click()
  await wait(800)
  assert.deepEqual(await spots(), moved)
  console.log('Uspořádat vedle sebe a Zpět OK')
  assert.deepEqual(errors, [])
} finally {
  await b.close()
  await server?.close()
}
