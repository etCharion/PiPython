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
  page.on('dialog', d => d.accept(d.defaultValue()))
  page.on('requestfailed', (r) => console.log('failed', r.url(), r.failure()))
  page.setDefaultTimeout(8000)
  // Tap the real Web Audio gain node without changing sound output or system volume.
  await page.addInitScript(()=>{
    const create=AudioContext.prototype.createGain
    AudioContext.prototype.createGain=function(){
      const gain=create.call(this)
      window.toneMeter=this.createAnalyser()
      gain.connect(window.toneMeter)
      return gain
    }
  })
  await page.goto(process.argv[2] || 'http://127.0.0.1:4173/')
  // Exercise physical register decoding independently of the slider shortcuts.
  await page.evaluate(async () => {
    const {loadMicroPython} = await import('./micropython.mjs')
    const mp = await loadMicroPython({url:new URL('./micropython.wasm',location.href).href})
    for (const name of ['pie_i2c.py','pie_vl53.py']) {
      const file = await fetch('./'+name)
      mp.FS.writeFile(name,await file.text())
    }
    mp.runPython(`
import struct, pie_i2c, pie_vl53
pie_i2c.sleep_ms = lambda n: None
class Registers:
    def writeto_mem(self,addr,reg,data):
        pass
    def readfrom_mem(self,addr,reg,n):
        values = {
            0xd0: bytes([0x60]),
            0x88: struct.pack("<HhhHhhhhhhhh",27504,26435,-1000,36477,-10685,3024,2855,140,-7,15500,-14600,6000),
            0xa1: bytes([75]),
            0xe1: bytes([106,1,0,20,37,3,30]),
            0xf7: bytes([101,90,192,126,237,0,128,0]),
            0x0f: bytes([0x33]),
            0xa8: struct.pack("<h",-16000),
            0xaa: struct.pack("<h",0),
            0xac: struct.pack("<h",16000),
        }
        return values[reg]
b = pie_i2c.BME280(Registers(),0x76)
assert abs(b.pressure()-1006.5)<0.2, b.pressure()
assert abs(b.air_temperature()-25.1)<0.2
assert 0 < b.air_humidity() < 100
a = pie_i2c.LIS3DH(Registers(),0x18)
assert (a.accel_x(),a.accel_y(),a.accel_z()) == (-1,0,1)
class Ranging:
    def __init__(self,bus,address,io_timeout_ms):
        self.range = 8190
pie_vl53.VL53L0X = Ranging
d = pie_i2c.VL53L0X(Registers(),0x29)
assert d.distance() == 0
d.driver.range = 135
assert d.distance() == 135
`)
  })
  console.log('Převody registrů čidel OK')
  const lit = () => page.locator('[data-part=led][data-led-brightness="100"]').count()
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
  // Aplikace začíná prázdným projektem, ukázku si student otevře sám.
  await page.locator('header .project', { hasText: 'Prázdný projekt' }).waitFor()
  assert.equal(await page.locator('[data-part]').count(), 0)
  await page.locator('.brand').click()
  await click('Blikající LED')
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
    await click('Nový projekt')
    await click('＋ Počítej do 5')
    await page.locator('.firstCommand').waitFor({state:'hidden'})
    await click('Simulovat')
    await page.locator('footer pre').filter({hasText:/1\s+2\s+3\s+4\s+5\s+✓/}).waitFor()
    await click('Nový projekt')
    await click('＋ Vypiš Ahoj!')
    await click('Simulovat')
    await page.locator('footer pre').filter({hasText:/Ahoj!\s+✓/}).waitFor()
    const traceCode = async src => {
      await page.locator('input[accept=".pipython,.py"]').setInputFiles({
        name:'krok.py',mimeType:'text/plain',buffer:Buffer.from(src),
      })
      await page.waitForTimeout(300)
    }
    await traceCode(`from machine import Pin, ADC, PWM
from time import sleep_us, ticks_us
from math import sqrt
cip = ADC(4)
pwm = PWM(Pin(4))
body = [8, 2, 5]
body[0] = body[0] + 1
body.insert(0, 3)
body.remove(3)
body.sort()
pozice = body.index(5)
median = sorted(body)[1]
posledni = body.pop()
del body[0]
if 2 not in body:
    print(f"Median {median}")
jas = min(max(150, 0), 100)
pwm.duty_u16(round(jas * 65535 / 100))
pwm.deinit()
start = ticks_us()
sleep_us(10)
print("test", end=" ")
print(cip.read_u16(), round(sqrt(25), 1), jas)`)
    await click('Simulovat')
    await page.locator('footer pre').filter({hasText:/Median 5\s+test 14021 5(?:\.0)? 100\s+✓/}).waitFor()
    console.log('Medián, omezení střídy, ADC čipu a čas v mikrosekundách OK')
    await traceCode('from time import sleep_ms\nx = 2\nsleep_ms(5000)\nx = x + 3\nif x > 3:\n    print(x)\nelse:\n    print(0)')
    await page.setViewportSize({width:1024,height:720})
    await page.locator('[title="Skrýt postranní panel"]').click()
    await click('Vedle sebe')
    const step = async (n,text) => {
      await click('Krok')
      await page.locator('.traceBar button').filter({hasText:'Řádek '+n+' ↗'}).waitFor({timeout:3000})
      await page.locator('.executingLine').filter({hasText:text}).waitFor()
      await page.locator('.pieCanvas .executing').waitFor()
      assert.equal(await page.locator('.pieCanvas .executing').count(),1)
    }
    await step(1,'import')
    await step(2,'x = 2')
    await step(3,'5000')
    await click('Proměnné')
    await page.locator('.variables').filter({hasText:'x = 2'}).waitFor()
    await step(4,'x = x + 3')
    await step(5,'if x')
    assert.match(await page.locator('.variables').innerText(),/2 → 5/)
    await page.screenshot({path:'.test-step.png'})
    await step(6,'print(x)')
    assert.match(await page.locator('.tracePath').innerText(),/Pokud · ano/)
    await page.locator('[title="Skrýt knihovnu bloků"]').click()
    assert.equal(await page.locator('.palette').isVisible(),false)
    await page.getByTitle('Zobrazit knihovnu bloků').click()
    await click('Krok')
    await click('Terminál')
    await page.locator('footer pre').filter({hasText:/5\s+✓/}).waitFor()
    await click('Graf')
    assert.equal(await page.locator('.graph output').innerText(),'5')
    assert.equal(await page.locator('.graph svg').getAttribute('aria-label'),'x, minimum 2, maximum 5')
    await traceCode('i = 0\nwhile i < 1:\n    i = i + 1\nprint(i)')
    await click('Vedle sebe')
    await step(1,'i = 0')
    await step(2,'while')
    await step(3,'i = i + 1')
    await step(2,'while')
    await click('▷ Pomalu')
    await page.locator('.executingLine').filter({hasText:'print(i)'}).waitFor()
    await page.locator('footer pre').filter({hasText:/1\s+✓/}).waitFor()
    await traceCode('print(Ahoj)')
    await click('Simulovat')
    await page.locator('.traceBar.failed').filter({hasText:'Text napiš do uvozovek'}).waitFor()
    await click('Zavřít chybu')
    await traceCode('body = [2, 4, 3]\nif sum(body) >= 8:\n    print(max(body), min(body), len(body), abs(-5), round(3.8))')
    await click('Simulovat')
    await page.locator('footer pre').filter({hasText:/4 2 3 5 4\s+✓/}).waitFor()
    console.log('Výpis textu a vyhodnocení skóre OK')
    await traceCode('x = 1\ny = 0\nprint(x / y)')
    await click('Simulovat')
    await page.locator('.traceBar.failed').filter({hasText:'Dělitel je nula'}).waitFor()
    assert.match(await page.locator('.traceBar').innerText(),/Řádek 3/)
    await click('Zavřít chybu')
    await page.getByTitle('Zobrazit postranní panel').click()
    await page.setViewportSize({width:1100,height:720})
    await page.locator('.project').click()
    await click('Blikající LED')
    await page.locator('.project').click()
    await click('Stmívač · Potenciometr a LED')
    const ledAt = n=>page.locator('[data-part=led][data-led-brightness="'+n+'"]').waitFor()
    await click('Simulovat')
    await ledAt(50)
    await click('Zastavit')
    const dimmer = page.waitForEvent('download')
    await click('Uložit')
    const dim = JSON.parse(await (await import('node:fs/promises')).readFile(await (await dimmer).path(),'utf8'))
    delete dim.layout
    dim.code = ['from machine import ADC','from machine import Pin','from machine import PWM',
      'from time import sleep, sleep_ms','potenciometr = ADC(Pin(26))','led = PWM(Pin(4))',
      'while True:', '    poten_hodnota = potenciometr.read_u16()', '    print(poten_hodnota)',
      '    led.duty_u16(poten_hodnota)'].join('\n')
    await page.locator('input[accept=".pipython,.py"]').setInputFiles({
      name:'jas.pipython',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(dim)),
    })
    await click('Simulovat')
    for (const n of [0,25,50,100,65,0]) {
      await page.getByLabel('Potenciometr',{exact:true}).fill(String(n))
      await ledAt(n)
      const knob = page.locator('[data-part=pot] [data-pot-knob]')
      assert.equal(await knob.getAttribute('transform'), `rotate(${n * 2.7 - 135})`)
    }
    await click('Zastavit')
    await page.locator('[data-part=pot] [data-part-body]').hover()
    assert.match(await page.locator('.componentPinLabels').textContent(),/ADC/)
    assert.match(await page.locator('[data-hole=P31] title').textContent(),/ADC0/)
    const middle = await page.locator('.wireHit').last().evaluate(path=>{
      const point = path.getPointAtLength(path.getTotalLength()/2).matrixTransform(path.getScreenCTM())
      return [point.x,point.y]
    })
    await page.mouse.click(...middle)
    await page.locator('[data-wire="4"][data-selected=true]').waitFor()
    await page.locator('.wireList[open] .wireSelect[aria-pressed=true]').waitFor()
    const wire = page.locator('.wireSelect')
    await wire.first().click()
    assert.equal(await wire.count(),5)
    assert.equal(await page.locator('[data-wire][data-selected=true]').count(),1)
    await page.locator('.wireRemove').first().click()
    assert.equal(await wire.count(),4)
    console.log('ADC GP26, PWM GP4, jas a výběr vodiče OK')
    await traceCode('data = [3, 5, 8]\nbody = {"Eva": 12}\nx = 3\nif x > 2:\n    print(x)')
    await click('Vedle sebe')
    await page.locator('[title="Skrýt postranní panel"]').click()
    await page.locator('[title="Zobrazit vše"]').click()
    const stopTarget=page.locator('.pieCanvas').getByText('vypiš',{exact:true}).first()
    await stopTarget.click({button:'right'})
    await page.locator('.blocklyMenuItem').filter({hasText:'Přidat bod zastavení'}).click()
    await page.locator('.stopPoint').waitFor()
    const savedStop=page.waitForEvent('download')
    await click('Uložit')
    const buffer=await (await import('node:fs/promises')).readFile(await (await savedStop).path())
    assert.deepEqual(JSON.parse(buffer).breakpoints,[5])
    await page.locator('input[accept=".pipython,.py"]').setInputFiles({
      name:'pauza.pipython',mimeType:'application/json',buffer,
    })
    await page.getByRole('button',{name:'Vedle sebe',exact:true}).waitFor()
    await page.waitForTimeout(300)
    await click('Vedle sebe')
    await page.locator('[title="Zobrazit vše"]').click()
    await page.locator('.stopPoint').waitFor()
    await page.locator('.stopGutter span').filter({hasText:'●'}).waitFor()
    await click('Simulovat')
    await page.locator('.traceBar').filter({hasText:/Bod zastavení.*Řádek 5/}).waitFor()
    await page.locator('.liveValue').filter({hasText:'Ano'}).waitFor()
    await page.locator('.liveValue').filter({hasText:/^3$/}).waitFor()
    await click('Proměnné')
    for(const [name,value] of [['data',/2 → 8/],['body',/Eva.*12/]]) {
      const row = page.locator('.inspectItems').filter({hasText:name})
      await row.locator('summary').click()
      assert.match(await row.innerText(),value)
    }
    await page.screenshot({path:'.test-stops.png'})
    await click('Pokračovat')
    await click('Terminál')
    await page.locator('footer pre').filter({hasText:/3\s+✓/}).waitFor()
    console.log('Výsledek podmínky, bod zastavení, seznam a slovník OK')
    console.log('První program, kroky, hodnoty, graf a chyba OK')
    await page.getByTitle('Zobrazit postranní panel').click()
    await page.locator('.project').click()
    await click('Blikající LED')
    const zoom = page.getByRole('group', {name:'Měřítko zapojení'})
    await zoom.getByLabel('Oddálit zapojení').click()
    assert.match(await zoom.innerText(), /90 %/)
    await page.locator('.schematic').hover()
    await page.keyboard.down('Control')
    await page.mouse.wheel(0, -90)
    await page.keyboard.up('Control')
    await zoom.getByText('100 %').waitFor()
    await click('Vedle sebe')
    const foldImports = page.locator('.pieCanvas image').first()
    await foldImports.click()
    await page.locator('.pieCanvas').getByText('machine', {exact:true}).first().waitFor({state:'hidden'})
    assert.match(await page.locator('.cm-content').innerText(), /from machine import Pin/)
    await foldImports.click()
    await page.locator('.canvas').hover()
    await page.keyboard.down('Shift')
    try { await page.mouse.wheel(0, 210) } finally { await page.keyboard.up('Shift') }
    await page.waitForTimeout(300)
    await page.locator('.pieCanvas').getByText('500', { exact: true }).first().click()
    await page.keyboard.type('480')
    assert.equal(await page.locator('.blocklyHtmlInput').inputValue(), '480')
    await page.keyboard.press('Enter')
    await page.waitForTimeout(300)
    console.log('edit', await page.locator('.cm-content').innerText())
    const save = page.waitForEvent('download')
    await click('Uložit')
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
    await click('Simulovat')
    const wait = (ms) => page.waitForTimeout(ms)
    const log = () => page.locator('footer pre').innerText()

    await wait(300)
    console.log('LED', await lit(), await log())
    await wait(500)
    console.log('LED', await lit(), await log())
    await wait(500)
    console.log('LED', await lit(), await log())
    await click('Zastavit')
    await page.locator('.project').click()
    await click('Blikni LED na desce')
    await click('Simulovat')
    await page.locator('[aria-label="Vestavěná LED svítí"]').waitFor({state:'attached'})
    await page.locator('[aria-label="Vestavěná LED nesvítí"]').waitFor({state:'attached'})
    await click('Zastavit')
    console.log('Vestavěná LED na desce OK')
    for (const name of ['DC motor · Rozběh','Servo · Závora','H-můstek · Změna směru','Krokový motor · Čtvrt otáčky','Tranzistor · Spínač LED','Joystick · Souřadnice','WS2812B · Běžící světlo','Klávesnice · Znak','OLED · První kresba','LED sloupec · Hladina', '74HC595 · Binární čítač', 'Sedmisegment · Odpočet', 'Grove · Světlo a zvuk', 'PIR · Pohyb a relé', 'Grove · Ultrazvuk', 'Grove · Klima na LCD', 'Čerpadlo · Časovaný impulz', 'RGB LED · Míchání barev', 'Maják SOS', 'Hrací kostka', 'Světelný theremin', 'Jingle Bells', 'Displej TM1637']) {
      await page.locator('.project').click()
      await click(name)
      if(name==='Hrací kostka'){
        const download=page.waitForEvent('download')
        await click('Uložit')
        const {code}=JSON.parse(await (await import('node:fs/promises')).readFile(await (await download).path(),'utf8'))
        const body=code.slice(code.indexOf('        if hod >= 1:'),code.indexOf('        print(hod)'))
        assert.equal(body.match(/if hod >=/g)?.length,6)
        await page.evaluate(async body=>{
          const {loadMicroPython}=await import('./micropython.mjs')
          const mp=await loadMicroPython({url:new URL('./micropython.wasm',location.href).href})
          mp.runPython(`
class Light:
    def on(self): self.lit = True
    def off(self): self.lit = False
lights = [Light() for _ in range(6)]
led_1, led_2, led_3, led_4, led_5, led_6 = lights
for hod in (6, 1, 5, 2, 4, 3):
${body}
        assert [led.lit for led in lights] == [i < hod for i in range(6)]
`)
        },body)
        console.log('Kostka · všech šest výsledků v MicroPythonu OK')
      }
      await click('Simulovat')
      await wait(300)
      const btn = page.getByText('Podržet', { exact: true })
      if (name === 'Hrací kostka') {
        await page.locator('[data-part=button] [data-part-body]').click()
      } else if (await btn.count()) {
        await btn.hover()
        await page.mouse.down()
        await wait(100)
        await page.mouse.up()
      }
      await wait(250)
      assert.doesNotMatch(await log(), /Error|Chyba/)
      if (name === 'Hrací kostka') {
        const rolls = () => log().then(text => text.split(/\s+/).filter(n => /^[1-6]$/.test(n)).map(Number))
        assert.deepEqual(await rolls(), [await lit()])
        await btn.hover()
        await page.mouse.down()
        await wait(550)
        const result = await rolls()
        assert.equal(result.length, 2)
        assert.equal(await lit(), result[1])
        await page.mouse.up()
      }
      if (name.startsWith('LED sloupec')) await page.waitForFunction(selector=>!!document.querySelector(selector), '[data-part=bar] [data-bits="7"]')
      if (name.startsWith('Sedmisegment')) await page.waitForFunction(selector=>!!document.querySelector(selector), '[data-part=seven] [data-bits="127"]')
      if (name.startsWith('74HC595')) await page.waitForFunction(selector=>!!document.querySelector(selector), '[data-part=shift] [data-bits="3"]')
      if (name.startsWith('Grove · Klima')) await page.locator('[data-part=lcd]').getByText('Teplota 22').waitFor()
      if (name.startsWith('Grove · Ultrazvuk')) assert.match(await log(), /45 cm/)
      if (name.startsWith('PIR ·')) {
        await click('Pohyb')
        await page.locator('[data-part=relay] [data-active=true]').waitFor()
        await page.locator('.boardGroup').getByText('sepnuto',{exact:true}).waitFor()
      }
      if(name.startsWith('DC motor')||name.startsWith('H-můstek')){
        const rate=()=>page.locator('[data-part=motor] [data-rotor]').evaluate(el=>el.getAnimations()[0]?.playbackRate)
        const first=await rate()
        assert.ok(first>0)
        if(name.startsWith('DC motor')){
          await wait(1000)
          assert.ok(await rate()>first)
        }else{
          await page.waitForFunction(()=>document.querySelector('[data-part=motor] [data-rotor]')?.getAnimations()[0]?.playbackRate<0,null,{timeout:5000})
        }
      }
      if(name.startsWith('Servo')||name.startsWith('Krokový')){
        const angle=()=>page.locator('[data-angle]').first().getAttribute('data-angle')
        const before=await angle()
        await wait(850)
        assert.notEqual(await angle(),before)
      }
      if(name.startsWith('OLED'))await page.getByText('Ahoj Pico!',{exact:true}).first().waitFor({timeout:4000})
      if(name.startsWith('Joystick')){
        assert.match(await log(),/32768 32768 1/)
        const canvas=page.locator('.canvas .pieCanvas')
        assert.equal(await canvas.getByText('nastav',{exact:true}).count(),0)
        await canvas.getByText('vypiš',{exact:true}).first().waitFor({state:'attached'})
        for(const name of ['poloha_x','poloha_y','stav_tlacitka'])
          assert.equal(await canvas.getByText(name,{exact:true}).count(),2)
        await page.screenshot({path:'.test-joystick.png'})
      }
      if(name.startsWith('Klávesnice')){
        await page.locator('.keyMatrix button').first().click()
        await wait(350)
        assert.match(await log(),/1/)
      }
      if (name.startsWith('Čerpadlo')) {
        const rotorAt = rate => page.waitForFunction(rate => {
          const rotor = document.querySelector('[data-part=pump] [data-rotor]')
          const [rotation] = rotor?.getAnimations() ?? []
          if (!rotation || rotation.pending) return false
          return rate === 0 ? rotation.playState === 'paused'
            : rotation.playState === 'running' && Math.abs(rotation.playbackRate - rate) < 0.0001
        }, rate)
        await rotorAt(1)
        await click('Zastavit')
        await rotorAt(0)

        const download = page.waitForEvent('download')
        await click('Uložit')
        const project = JSON.parse(await (await import('node:fs/promises')).readFile(await (await download).path(), 'utf8'))
        delete project.layout
        project.code = [
          'from machine import Pin, PWM',
          'from time import sleep_ms',
          'motor = PWM(Pin(2))',
          'for duty in [16384, 65535, 32768, 0]:',
          '    motor.duty_u16(duty)',
          '    sleep_ms(900)',
          'motor.duty_u16(65535)',
          'while True:',
          '    sleep_ms(100)',
        ].join('\n')
        await page.locator('input[accept=".pipython,.py"]').setInputFiles({
          name:'rychlost.pipython',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project)),
        })
        await click('Simulovat')
        for (const duty of [16384, 65535, 32768, 0, 65535]) await rotorAt(duty / 65535)
        const turned = await page.locator('[data-part=pump] [data-rotor]').evaluate(async rotor => {
          const first = getComputedStyle(rotor).transform
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
          return first !== getComputedStyle(rotor).transform
        })
        assert.ok(turned)
      }
      if (name.startsWith('RGB LED')) {
        await page.locator('[data-rgb="255,128,0"]').waitFor()
        await page.locator('[data-rgb="0,128,255"]').waitFor()
      }
      if (name === 'Maják SOS') await page.locator('[data-part=led][data-led-brightness="100"]').first().waitFor()
      if (name === 'Světelný theremin') assert.match(await page.locator('.components').innerText(), /Hz/)
      if (name === 'Jingle Bells') {
        await page.locator('.components').filter({hasText:/Hz/}).waitFor()
        await page.waitForFunction(()=>{
          const samples=new Float32Array(512)
          window.toneMeter?.getFloatTimeDomainData(samples)
          return Math.max(...samples)>0.01
        })
      }
      if (name === 'Displej TM1637')
        assert.match(
          await page
            .locator('.schematic text[font-family="monospace"]')
            .innerText()
            .catch(() => page.locator('.schematic text[font-family="monospace"]').textContent()),
          /\d/,
        )
      console.log(name, 'OK')
      // This program ends by itself after four seconds.
      if(name.startsWith('H-můstek'))await page.getByRole('button',{name:'Zastavit',exact:true}).first().click({timeout:1500}).catch(()=>{})
      else await click('Zastavit')
    }
  }
  if (!process.env.QUICK) {
    await page.locator('input[accept=".pipython,.py"]').setInputFiles({
      name:'vyjimka.py', mimeType:'text/plain', buffer:Buffer.from([
        'try:', '    print(1 / 0)', 'except:', '    print("Zachyceno")',
        'finally:', '    print("Hotovo")', 'print("Pokračuji")',
      ].join('\n')),
    })
    await page.locator('.pieCanvas').getByText('vždy nakonec (finally)', {exact:true}).waitFor()
    await click('Simulovat')
    await page.locator('footer pre').filter({hasText:/Zachyceno\s+Hotovo\s+Pokračuji/}).waitFor()
    console.log('Zachycení výjimky a dokončení finally OK')
    await page.locator('input[accept=".pipython,.py"]').setInputFiles({
      name:'wifi.py', mimeType:'text/plain', buffer:Buffer.from([
        'import network', 'from random import choice', 'wifi = network.WLAN()', 'wifi.active(True)',
        'wifi.connect("Demo", "Demo")', 'print(wifi.isconnected(), wifi.ifconfig()[0], choice(["A"]))',
        'wifi.disconnect()', 'print(wifi.isconnected())',
      ].join('\n')),
    })
    await page.getByText('stanice Wi-Fi', {exact:false}).first().waitFor()
    await click('Simulovat')
    await page.locator('footer pre').filter({hasText:/True 192\.0\.2\.2 A\s+False/}).waitFor()
    console.log('Wi-Fi a choice OK')
    await page.locator('input[accept=".pipython,.py"]').setInputFiles({
      name:'varianty.py', mimeType:'text/plain', buffer:Buffer.from([
        'from random import uniform, randint', 'ceny = {"x": 10}',
        'for i in range(3, 0, -1):', '    print(i, ceny.get("y", 7), randint(2, 2), uniform(1, 1), sep="-")'
      ].join('\n')),
    })
    await page.locator('.pieCanvas').getByText('krok', {exact:true}).first().waitFor()
    await click('Simulovat')
    await page.locator('footer pre').filter({hasText:/1-7-2-1/}).waitFor()
    console.log('Rozsah, slovník, náhoda a výpis OK')
    await page.locator('.project').click()
    await click('Wi-Fi s limitem')
    await click('Simulovat')
    await page.locator('footer pre').filter({hasText:'192.0.2.2'}).waitFor()
    await page.locator('.project').click()
    await click('Čas bez čekání')
    await click('Simulovat')
    await page.locator('[data-part=led][data-led-brightness="100"]').first().waitFor()
    await click('Zastavit')
    console.log('Obě nové ukázky OK')
    await page.locator('.project').click()
    await click('I²C · Počasí ve třídě')
    await click('Simulovat')
    const reading = async pattern => {
      try { await page.locator('footer pre').filter({ hasText: pattern }).waitFor({timeout:4500}) }
      catch (err) { console.log(await page.locator('footer pre').innerText()); throw err }
    }
    await reading(/\[35, 68\]/)
    await reading(/22(\.0)? °C 50(\.0)? % 350(\.0)? lx/)
    await page.getByLabel(/^Vlhkost SHT31/).fill('72')
    await page.getByLabel(/^Teplota SHT31/).fill('-5')
    await reading(/-5(\.0)? °C 72(\.0)? %/)
    await click('Zastavit')
    const downloadSensors = page.waitForEvent('download')
    await click('Uložit')
    const climate = JSON.parse(await (await import('node:fs/promises')).readFile(await (await downloadSensors).path(),'utf8'))
    delete climate.layout
    climate.code = [
      'from machine import Pin, I2C', 'from pie_i2c import SHT31', 'from pie_events import schedule, run_events',
      'bus = I2C(0, sda=Pin(4), scl=Pin(5), freq=100000)', 'trida = SHT31(bus, 0x44)',
      'async def zmer():', '    t, h = await trida.measure_async()', '    print(t, h)', 'schedule(zmer)', 'run_events()',
    ].join('\n')
    await page.locator('input[accept=".pipython,.py"]').setInputFiles({
      name:'klima.pipython', mimeType:'application/json', buffer:Buffer.from(JSON.stringify(climate)),
    })
    await page.locator('.pieCanvas').getByText(/počkej\s+na\s+°C/).first().waitFor()
    await click('Simulovat')
    await reading(/-5(\.0)? 72(\.0)?/)
    await reading(/Program skončil/)
    await page.locator('.project').click()
    await click('I²C · Počasí ve třídě')
    await page.getByLabel(/^Adresa SHT31/).selectOption('69')
    await click('Simulovat')
    await reading(/\[35, 69\]/)
    await reading(/0x44 nic neodpovídá/)
    await page.locator('.project').click()
    await click('I²C · Automatická lampička')
    await click('Simulovat')
    await reading(/350/)
    await page.getByLabel(/^Osvětlenost BH1750/).fill('50')
    await page.locator('[data-part=led][data-led-brightness="100"]').first().waitFor()
    await page.getByLabel(/^Osvětlenost BH1750/).fill('450')
    await page.locator('[data-part=led][data-led-brightness="100"]').first().waitFor({state:'hidden'})
    await click('Zastavit')
    console.log('I²C, scan, změna adresy a živá čidla OK')
    for (const [title, slider, value, before, after] of [
      ['Barometr · Mez tlaku', /^Tlak BME280/, '990', /1013.*hPa/, /990.*hPa/],
      ['Vodováha · Náklon', /^Zrychlení Y LIS3DH/, '-0.5', /1(\.0)? g/, /-0.5.*g/],
      ['Parkovací asistent · Vzdálenost', /^Vzdálenost VL53L0X/, '100', /450.*mm/, /100.*mm/],
    ]) {
      await page.locator('.project').click()
      await click(title)
      await click('Simulovat')
      await reading(before)
      const level = page.getByLabel(slider)
      const initial = title.startsWith('Vodováha') ? 1 : 0
      assert.equal(await lit(),initial)
      await level.fill(value)
      await reading(after)
      if (value === '990') {
        await click('Graf')
        await page.locator('.graph output').filter({hasText:'990'}).waitFor()
        await page.screenshot({path:'.test-graph.png'})
        await click('Terminál')
      }
      await page.waitForTimeout(150)
      assert.equal(await lit(),1-initial)
      if (value === '100') {
        await level.fill('0')
        await reading(/Mimo dosah/)
        assert.equal(await lit(),0)
      }
      await click('Zastavit')
      console.log(title,'OK')
    }
    await page.locator('.project').click()
    await click('Události · Měření a tlačítko')
    await click('Simulovat')
    await reading(/Měření běží/)
    await reading(/350(\.0)? lx/)
    await page.getByLabel(/^Osvětlenost BH1750/).fill('525')
    const press = page.getByText('Podržet', {exact:true}).first()
    await press.hover()
    await page.mouse.down()
    try {
      await reading(/Stisk/)
      await reading(/Stisk[\s\S]*525(\.0)? lx/)
      assert.equal((await page.locator('footer pre').innerText()).match(/Stisk/g)?.length, 1)
      assert.ok(await page.locator('[data-part=led][data-led-brightness="100"]').count())
    } finally { await page.mouse.up() }
    await reading(/Uvolnění/)
    assert.equal(await page.locator('[data-part=led][data-led-brightness="100"]').count(), 0)
    await click('Pauza')
    await page.waitForTimeout(140)
    const pausedLog = await page.locator('footer pre').innerText()
    await page.waitForTimeout(750)
    assert.equal(await page.locator('footer pre').innerText(), pausedLog)
    await click('Pokračovat')
    await page.getByLabel(/^Osvětlenost BH1750/).fill('635')
    await reading(/635(\.0)? lx/)
    await click('Zastavit')
    const project = page.waitForEvent('download')
    await click('Uložit')
    const restored = await (await import('node:fs/promises')).readFile(await (await project).path())
    await page.locator('input[accept=".pipython,.py"]').setInputFiles({
      name:'udalosti.pipython', mimeType:'application/json', buffer:restored,
    })
    await page.getByLabel(/^Osvětlenost BH1750/).waitFor()
    await click('Simulovat')
    await reading(/635(\.0)? lx/)
    await click('Zastavit')
    console.log('Události, pauza, obnova a souběžné měření OK')
  }
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await page.context().setOffline(true)
  await page.reload()
  await page.locator('.brand').click()
  await click('Blikající LED')
  await click('Simulovat')
  await page.waitForTimeout(500)
  assert.doesNotMatch(await page.locator('footer pre').innerText(), /Error|Chyba/)
  await click('Zastavit')
  await page.locator('.project').click()
  await click('I²C · Počasí ve třídě')
  await click('Simulovat')
  await page.locator('footer pre').filter({hasText:/350(\.0)? lx/}).waitFor()
  console.log('Offline včetně I²C OK')
  await click('Zastavit')
  await page.locator('.project').click()
  await click('Události · Měření a tlačítko')
  await click('Simulovat')
  await page.locator('footer pre').filter({hasText:/350(\.0)? lx/}).waitFor()
  await click('Zastavit')
  console.log('Offline události OK')
} finally {
  await browser.contexts()[0]?.pages()[0]?.screenshot({path:'.test-smoke.png'}).catch(()=>{})
  await browser.close()
  await server?.close()
}
