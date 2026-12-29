// Hlášení problémů a nápadů. Spusť node hlaseni.mjs.
// Databázi nahrazuje paměť stránky, pravidla a skutečný Firebase ověřuje cloud.mjs s emulátory.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const fake = `import {TooSoon} from '/src/reports.ts'
export async function connect(){
  const sent=window.sent=[]
  let notify, last=false
  return {
    observe(f){notify=f;f(null);return ()=>{}},
    async login(){notify({uid:'u',email:'u',name:'Správce'})},
    async last(){}, async remember(){}, async inbox(){return []}, async list(){return []},
    reports:{
      async send(signed,{source,...r}){
        if(window.broken)throw Object.assign(Error('x'),{code:window.broken})
        if(!signed){if(last)throw new TooSoon(30);last=true}
        sent.push({...r,source,project:!!source,signed,solved:false,id:String(sent.length),created:{toDate:()=>new Date()}})
      },
      async admin(){return true},
      async list(){return sent.map(r=>({...r})).reverse()},
      async source(id){return sent.find(r=>r.id===id).source},
      async solve(id,solved){sent.find(r=>r.id===id).solved=solved},
      async remove(id){sent.splice(sent.findIndex(r=>r.id===id),1)},
    }
  }
}`
process.env.VITE_FIREBASE_EMULATORS = '1'
const server = await createServer({ cacheDir: join(tmpdir(), 'pipython-hlaseni'), server: { host: '127.0.0.1', port: 5198, hmr: false }, plugins: [{
  name: 'memory-reports', enforce: 'pre', load(id) { if (/\/src\/cloud\.ts$/.test(id.split('?')[0])) return fake },
}] })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 720 }, acceptDownloads: true })
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', e => errors.push(e))
  page.on('dialog', d => d.accept())
  const button = name => page.getByRole('button', { name, exact: true })
  const text = page.locator('.report textarea')
  const open = () => button('Nahlásit problém nebo nápad').click()
  await page.goto('http://127.0.0.1:' + server.config.server.port + '/')

  // Anonymně: krátký text neprojde, projekt jen po zaškrtnutí, druhé hlášení počká a text zůstane.
  await open()
  const header = await page.locator('header').evaluate(el => [el.scrollWidth, el.clientWidth])
  assert.ok(header[0] <= header[1], 'Horní lišta se nevejde: ' + header)
  await page.screenshot({ path: '.test-hlaseni.png' })
  await text.fill('ab')
  await button('Odeslat').click()
  await page.getByText('aspoň pár slov').waitFor()
  await text.fill('Nejde mi simulace')
  await button('Odeslat').click()
  await page.getByText('Díky! Hlášení je odeslané.').waitFor()
  const first = await page.evaluate(() => window.sent[0])
  assert.equal(first.source, '')
  assert.equal(first.signed, false)
  assert.match(first.info, /Verze: .+\nDeska: Raspberry Pi Pico W\n/)
  await button('Nápad').click()
  await text.fill('Přidat <b>tmavý</b> režim')
  await button('Odeslat').click()
  await page.getByText('Zkus to za 30 min').waitFor()

  // Rozepsaný text přežije zavření okna i přihlášení.
  await page.locator('.shade').click({ position: { x: 5, y: 5 } })
  await page.locator('header .cloudButton').click()
  await page.locator('.welcome').waitFor()
  await page.locator('.modal > button').click()
  await open()
  assert.equal(await text.inputValue(), 'Přidat <b>tmavý</b> režim')
  await page.getByLabel('Přiložit otevřený projekt').check()
  await page.evaluate(() => { window.broken = 'unavailable' })
  await button('Odeslat').click()
  await page.getByText('(unavailable)').waitFor()
  await page.evaluate(() => { window.broken = '' })
  await button('Odeslat').click()
  await page.getByText('Díky! Hlášení je odeslané.').waitFor()
  await text.fill('Další hlášení hned')
  await button('Odeslat').click()
  await page.waitForFunction(() => window.sent.length === 3)

  // Správce hlášení čte, stáhne projekt, označí je a smaže.
  await button('Přehled hlášení').click()
  const idea = page.locator('.report article').filter({ hasText: 'tmavý' })
  await idea.getByText('Přidat <b>tmavý</b> režim').waitFor()
  await page.screenshot({ path: '.test-hlaseni-prehled.png' })
  const [file] = await Promise.all([page.waitForEvent('download'), idea.getByRole('button', { name: 'Stáhnout projekt' }).click()])
  assert.equal(JSON.parse(await readFile(await file.path(), 'utf8')).format, 1)
  await idea.getByRole('button', { name: 'Vyřešeno' }).click()
  await button('Vyřešená (1)').click()
  await idea.getByRole('button', { name: 'Smazat' }).click()
  await page.getByText('Žádná hlášení.').waitFor()
  await button('Nová (2)').waitFor()
  assert.deepEqual(errors, [])
  console.log('Hlášení anonymně, s účtem, přehled a mazání v pořádku')
} finally {
  await browser.close()
  await server.close()
}
