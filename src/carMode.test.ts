import {beforeAll,afterAll,describe,expect,it} from 'vitest'
import {setPlatform} from './platform'
import {carById,carCommands,engineReady} from './picar'
import {carSample} from './BlockHelp'
import {wikiBlocks} from './wikiBlocks'
import {checks,imports,inspect,traced} from './python'
import {carExample,carSamples} from './carProjects'
import {readSetup,usedRegions,widgetOf} from './carSetup'
import {reply} from './carReply'
import {carAddress,carInvite} from './carLink'
import {failureInfo} from './trace'
beforeAll(()=>setPlatform('picar'))
afterAll(()=>setPlatform('pico'))
describe('Režim PiCar-X',()=>{
  it.each(carCommands.map(c=>[c.id,c] as const))('ukázka v nápovědě pro %s je úplná',(_,c)=>{
    const code=carSample(c),whole=imports(code).concat(code).join('\n')
    expect(inspect(whole).errors).toEqual([])
    expect(imports(whole)).toEqual([])
  })
  it('wiki obsahuje bloky auta a žádné bloky Pica',()=>{
    const all=wikiBlocks()
    expect(all.some(e=>e.id==='car_forward')).toBe(true)
    expect(all.filter(e=>['led','adc','wifi_station','tm'].includes(e.id))).toEqual([])
    expect(all.filter(e=>!e.title||e.title.includes('@'))).toEqual([])
    setPlatform('pico')
    expect(wikiBlocks().some(e=>e.id.startsWith('car_'))).toBe(false)
    setPlatform('picar')
  })
  it.each(carSamples.map((s,i)=>[s.name,i] as const))('ukázka %s nemá chyby ani chybějící importy',(_,i)=>{
    const p=carExample(i)
    expect(checks(p.code)).toEqual([])
    expect(imports(p.code)).toEqual([])
    expect(readSetup(JSON.parse(JSON.stringify(p.car)))).toMatchObject({manual:false})
  })
  it('nastavení ze souboru ověří',()=>{
    expect(readSetup({widgets:{K:'joystick',Z:'button',A:'__proto__'},replies:[{when:1,say:'x'}],manual:1})).toMatchObject({widgets:{K:'joystick'},replies:[{when:'',say:'x'}],manual:false})
    expect(usedRegions('a.get("K")\n# a.get("B")\na.set("D_region",1)')).toEqual({read:['K'],shown:['D']})
    expect(widgetOf(readSetup(null),'K')).toBe('joystick')
  })
  it('náhradní AI odpovídá podle pravidel, obrazu a akcí',()=>{
    const ask=(content:string,system='')=>[{role:'system',content:system},{role:'user',content}]
    expect(reply(ask('Jak se MÁŠ?'),null,{replies:[{when:'jak se mas',say:'Dobře'}]})).toBe('Dobře')
    expect(reply(ask('Zatancuj'),null,{replies:[]})).toContain('Simulovaná')
    expect(reply(ask('Zatancuj','Napiš ACTIONS: …'),null,{replies:[]})).toMatch(/\nACTIONS: twist body$/)
    expect(reply(ask('Co vidíš?'),[],{replies:[]})).toContain('nepoznávám')
  })
  it('odkaz z terminálu vyplní jen adresu z místní sítě',()=>{
    expect(carInvite('#auto=192.168.1.5:8767/012345')).toEqual({address:'192.168.1.5',code:'012345'})
    expect(carInvite('#auto=10.0.0.7:9999/000001')).toEqual({address:'10.0.0.7:9999',code:'000001'})
    for(const bad of ['','#auto=8.8.8.8:8767/123456','#auto=192.168.1.5:8767/12345','#ovladac=192.168.1.5:8767/123456'])expect(carInvite(bad)).toBeNull()
  })
  it('připojí jen místní adresu',()=>{
    expect(carAddress(' 192.168.1.5 ')).toBe('192.168.1.5:8767')
    expect(carAddress('raspberrypi:9999')).toBe('raspberrypi.local:9999')
    for(const bad of ['8.8.8.8','example.com','192.168.1.5/x','http://10.0.0.1','10.0.0.999',''])expect(()=>carAddress(bad)).toThrow()
  })
  it('vlákno dostane souběžnou podobu a řádky zůstanou původní',()=>{
    const {code,map}=traced('def prace():\n    while True:\n        print(1)\n        sleep(1)\nThread(target=prace).start()')
    expect(code).toContain('def _t_prace():')
    expect(code).toContain('_pie_call(sleep,1)')
    expect(code.split('\n')).toHaveLength(map.length)
    expect(Math.max(...map)).toBe(5)
  })
  it('chyba ze skutečného auta ukáže řádek programu',()=>{
    const raw='Traceback (most recent call last):\n  File "/home/pi/pipython/main.py", line 2, in <module>\n    print(x)\nNameError: name \'x\' is not defined'
    expect(failureInfo(raw,'y = 1\nprint(x)',true)).toMatchObject({line:2})
    expect(failureInfo(raw,'y = 1\nprint(x)',true).summary).toContain('na Raspberry Pi')
    expect(failureInfo("ModuleNotFoundError: No module named 'secret'",'x',true).help).toContain('secret.py')
  })
})

describe('Texty a hlasy v režimu auta', () => {
  it('wiki nepíše o Picu ani o jeho příkazech', async () => {
    setPlatform('picar')
    const {basics}=await import('./carWiki'),{glossary,principles}=await import('./wikiBasics')
    const {wikiBlocks}=await import('./wikiBlocks'),{wikiText}=await import('./wikiText'),{topicNames}=await import('./wikiLinks')
    const pico=/(?<!-)\bPic[aou]\b|\bGP\d|USB|VBUS|sleep_ms|ticks_|\bmachine\b|duty_u16|read_u16|Pin\(\d|MicroPython|tm1637/
    const texts=[...basics(principles).map(p=>[p.id,p.title+p.text+p.code+p.question+p.answer]),...basics(glossary).map(g=>[g.id,g.title+g.text]),
      ...wikiBlocks().map(e=>[e.id,e.title+e.help+wikiText(e.textKey)])]
    expect(texts.filter(([,t])=>pico.test(t))).toEqual([])
    const names=topicNames(),links=basics(principles).flatMap(p=>[...p.text.matchAll(/\[\[([^|\]]+)/g)].map(m=>m[1]))
    expect(links.filter(id=>!names.has(id))).toEqual([])
  })
  it('hlas nabízí jen své příkazy', () => {
    setPlatform('picar')
    const code='from picarx.tts import Piper\nhlas = Piper()\n'
    expect(checks(code+'hlas.set_speed(150)').join()).toMatch(/Hlas Piper tento příkaz nezná/)
    expect(checks(code+'hlas.set_model("cs_CZ-jirka-medium")').join()).not.toMatch(/nezná/)
    expect(engineReady(carById.car_speed,'from picarx.tts import Piper')).toBe(false)
    expect(engineReady(carById.car_voiceModel,'from picarx.tts import Piper')).toBe(true)
  })
})
