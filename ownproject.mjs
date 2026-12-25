// Výukový projekt se nikdy neuloží pod svým jménem. Spusť node ownproject.mjs.
// Účet nahrazuje úložiště v paměti stránky, skutečný Firebase ověřuje cloud.mjs s emulátory.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const fake = `export async function connect(){
  const store=window.stored=new Map(), time={toMillis:()=>Date.now(),toDate:()=>new Date()}
  let notify
  return {
    observe(f){notify=f;f(null);return ()=>{}},
    async login(){notify({uid:'u',email:'u',name:'Student'})},
    async last(){}, async remember(){}, async inbox(){return []},
    async list(){return [...store.values()].map(v=>v.entry)},
    async read(uid,id){return store.get(id)},
    async change(uid,id,revision,action,info,source){
      store.set(id,{entry:{...info,id,revision:revision+1,share:'',parts:[],platform:'pico',created:time,updated:time},source})
      return {share:'',revision:revision+1}
    },
  }
}`
process.env.VITE_FIREBASE_EMULATORS = '1'
const server = await createServer({ cacheDir: join(tmpdir(), 'pipython-own'), server: { host: '127.0.0.1', port: 5197, hmr: false }, plugins: [{
  name: 'memory-account', enforce: 'pre', load(id) { if (/\/src\/cloud\.ts$/.test(id.split('?')[0])) return fake },
}] })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 720 }, acceptDownloads: true })
  page.setDefaultTimeout(20000)
  let answers = []
  const asked = []
  page.on('pageerror', e => { throw e })
  page.on('dialog', d => {
    if (d.type() !== 'prompt') { asked.push(d.type()); return d.accept() }
    asked.push(d.defaultValue())
    const answer = answers.length ? answers.shift() : d.defaultValue()
    return answer === null ? d.dismiss() : d.accept(answer)
  })
  const button = name => page.getByRole('button', { name, exact: true })
  const title = name => page.locator('header .project').filter({ hasText: name }).waitFor()
  const names = () => page.evaluate(() => [...window.stored.values()].map(v => v.entry.name + '|' + JSON.parse(v.source).name))
  const taken = () => asked.splice(0)
  const open = async name => { await page.locator('header .project').click(); await button(name).click(); await title(name) }
  const change = () => page.locator('.simMode select').first().selectOption('gradual')
  const runAndStop = async () => { await button('Simulovat').click(); await button('Zastavit').click() }
  const sample = 'Stmívač · Potenciometr a LED', mine = 'Můj projekt · ' + sample
  await page.goto('http://127.0.0.1:' + server.config.server.port + '/')

  // Bez účtu: zrušení nic nestáhne, jméno ukázky se odmítne a soubor dostane nové.
  await open(sample)
  await change()
  answers = [null]
  await button('Uložit').click()
  assert.deepEqual(taken(), [mine])
  await title(sample)
  answers = [sample, 'Moje lampa']
  const [file] = await Promise.all([page.waitForEvent('download'), button('Uložit').click()])
  assert.deepEqual(taken(), [mine, 'alert', sample])
  const data = JSON.parse(await readFile(await file.path(), 'utf8'))
  assert.equal(data.name, 'Moje lampa')
  assert.equal(data.lesson, 15)
  await title('Moje lampa')
  await Promise.all([page.waitForEvent('download'), button('Uložit').click()])
  assert.deepEqual(taken(), [], 'Vlastní projekt se už neptá')

  // S účtem: spuštění nezměněné ukázky nic neuloží ani se neptá.
  await page.locator('header .cloudButton').click()
  await button('Ponechat rozdělanou práci').click()
  await open(sample)
  await runAndStop()
  assert.deepEqual(taken(), [])
  assert.deepEqual(await names(), [])
  // Odmítnutá nabídka spuštění nezastaví a neopakuje se.
  await change()
  answers = [null]
  await runAndStop()
  await runAndStop()
  assert.deepEqual(taken(), [mine])
  assert.deepEqual(await names(), [])
  // Uložení založí nový projekt, další ukládání jde do něj.
  await button('Uložit').click()
  await title(mine)
  await page.locator('.cloudButton small').filter({ hasText: 'Uloženo' }).waitFor()
  assert.deepEqual(taken(), [mine])
  await button('Uložit').click()
  await runAndStop()
  assert.deepEqual(await names(), [mine + '|' + mine])
  assert.deepEqual(taken(), [])
  // Ukázka zůstala původní.
  await open(sample)
  assert.notEqual(await page.locator('.simMode select').first().inputValue(), 'gradual')
  // Spuštění upravené ukázky nabídne nový projekt a uloží ho.
  taken()
  await change()
  answers = ['Druhý']
  await runAndStop()
  await title('Druhý')
  await page.locator('.cloudButton small').filter({ hasText: 'Uloženo' }).waitFor()
  assert.deepEqual(await names(), [mine + '|' + mine, 'Druhý|Druhý'])
  console.log('Ukázka se ukládá jen jako nový projekt: bez účtu, s účtem i při spuštění OK')
} finally {
  await browser.close()
  await server.close()
}
