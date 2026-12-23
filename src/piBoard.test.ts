import {afterAll,beforeAll,describe,expect,it} from 'vitest'
import {setPlatform} from './platform'
import {analyze,inputs,net} from './model'
import {piGpio,piHeader,piParts} from './piBoard'
import {piSamples} from './piProjects'
import {piPowerSamples} from './piPowerProjects'
import {partInfo,partPrograms} from './piRegistry'
import {gpioUses} from './gpio'
import {checks,imports,inspect} from './python'
import {point,wirePath,placementAt} from './placement'
import {importedParts} from './Catalog'
import {failureInfo} from './trace'
beforeAll(()=>setPlatform('picar'))
afterAll(()=>setPlatform('pico'))
describe('Vývody Raspberry Pi 4',()=>{
  it('má 40 vývodů a každé GPIO jednou',()=>{
    expect(piHeader).toHaveLength(40)
    expect(piHeader.filter(n=>n.startsWith('GP')).map(n=>+n.slice(2)).sort((a,b)=>a-b)).toEqual(piGpio)
    expect(piHeader.filter(n=>n==='GND')).toHaveLength(8)
    expect([net('P1'),net('P2'),net('P11'),net('P40')]).toEqual(['3V3','VBUS','GP17','GP21'])
    setPlatform('pico')
    expect(net('P1')).toBe('GP0')
    setPlatform('picar')
  })
  it('vývody se nepřekrývají a vodič z vnější řady jde vedle vnitřního vývodu',()=>{
    const places=new Set(piHeader.map((_,i)=>point('P'+(i+1)).join()))
    expect(places.size).toBe(40)
    expect(wirePath('P2','A1')).toBe(wirePath('A1','P2'))
    expect(wirePath('P2','A1')).toMatch(/^M60 34 Q70 34 70 58/)
  })
  it.each([...piSamples,...piPowerSamples].map(s=>[s.name,s] as const))('ukázka %s je zapojená a bez chyb',(_,s)=>{
    const {errors,links}=analyze(s.circuit,s.code)
    expect(errors).toEqual([])
    expect(links.every(l=>l.valid)).toBe(true)
    expect(checks(s.code)).toEqual([])
    const pins=s.circuit.parts.flatMap(p=>p.pins),ends=s.circuit.wires.flatMap(w=>[w.a,w.b])
    expect(new Set([...pins,...ends]).size).toBe(pins.length+ends.length)
    // The strip needs only the data wire of its bus. GPIO7 stays with SPI even without a wire.
    const used=new Set(gpioUses(s.code).flatMap(u=>u.type==='Strip8'?[10]:[...u.pins,...(u.bus||[]).filter(n=>n!==7)])),wired=new Set(ends.map(net).filter(n=>n.startsWith('GP')).map(n=>+n.slice(2)))
    expect(wired).toEqual(used)
  })
  it('příklady součástek jdou spustit a mají správné importy',()=>{
    for(const [id,program] of Object.entries(partPrograms())){
      expect(inspect(program.example).errors,id).toEqual([])
      expect(imports(program.example),id).toEqual([])
      expect(checks(program.example),id).toEqual([])
    }
    for(const id of ['board',...piParts])expect(JSON.stringify(partInfo(id)),id).not.toMatch(/\bGP\d|\bPic[oau]\b|VBUS|machine|PULL_/)
  })
  it('nabídne součástky podle importu',()=>{
    const fits=importedParts('from gpiozero import LED')
    expect([fits('led'),fits('button'),fits('res')]).toEqual([true,false,true])
  })
  it('hlídá směr tlačítka, chybějící rezistor a cizí součástky',()=>{
    const wires=[{a:'P31',b:'A22',color:''},{a:'P1',b:'J22',color:''}],parts=[{id:'1',type:'button',pins:['E22','F22'],value:1}]
    expect(analyze({parts,wires},'t = Button(6)').errors.join()).toContain('pull_up=False')
    expect(analyze({parts,wires},'t = Button(6, pull_up=False)').errors).toEqual([])
    expect(inputs(analyze({parts,wires},'t = Button(6, pull_up=False)').links)).toEqual({6:1})
    expect(analyze({parts,wires},'t = Button(5)').errors.join()).toContain('GPIO6 v programu nenalezen')
    expect(analyze({parts:[{id:'1',type:'led',pins:['E5','F5'],value:0}],wires:[{a:'P11',b:'A5',color:''},{a:'P9',b:'J5',color:''}]},'l = LED(17)').errors.join()).toContain('Přidej sériový rezistor')
    expect(analyze({parts:[{id:'1',type:'pot',pins:['E1','E2','E3'],value:0}],wires:[]},'').errors.join()).toContain('analogové vstupy')
    expect(analyze({parts:[],wires:[{a:'P27',b:'A1',color:''}]},'').errors.join()).toContain('27 a 28')
    expect(placementAt('led','A1',{parts:[],wires:[]}).error).toBe('')
  })
  it('pozná vývody i přes proměnné a jména z Robot HAT',()=>{
    expect(gpioUses('PIN = 17\nled = LED(PIN)\nx = LED("GPIO18")\ny = LED("LED")\nz = Buzzer(PWM("P5"))\nr = RGBLED(red=16, green=20, blue=21)').map(u=>u.pins)).toEqual([[17],[18],[16,20,21]])
    const text=(code:string)=>checks(code).join('\n')
    expect(text('from gpiozero import LED\na = LED(17)\nb = LED(17)')).toContain('Řádek 3 · GPIO17 už používá součástka z řádku 2')
    expect(text('from gpiozero import LED\na = LED(1)')).toContain('patří paměti')
    expect(text('from gpiozero import LED\nfrom picarx import Picarx\nauto = Picarx()\na = LED(23)')).toContain('už používá auto (levý motor)')
    expect(text('from gpiozero import LED\nfrom robot_hat import Pin\na = Pin("D0", Pin.OUT)\nb = LED(17)')).toContain('stejný vývod jako D0')
    expect(text('from picarx.led import LED\na = LED(17)')).toMatch(/patří knihovně gpiozero/)
    expect(text('from gpiozero import Button\nfrom signal import pause\ndef f():\n    pass\nt = Button(6)\nt.when_pressed = f()\npause()')).toContain('bez závorek, tedy f')
    expect(text('from gpiozero import Button\ndef f():\n    pass\nt = Button(6)\nt.when_pressed = f')).toContain('pause()')
  })
  it('radí k chybám příkazy pro Raspberry Pi',()=>{
    const say=(code:string,error:string)=>{const line=code.split('\n').length;return failureInfo('Traceback (most recent call last):\n  File "main.py", line '+line+', in <module>\n'+error,code,false).summary}
    expect(say('a = LED(17)',"NameError: name 'LED' isn't defined")).toContain('from gpiozero import LED')
    expect(say('PIN = 17\na = LED(PIN)',"NameError: name 'LED' isn't defined")).toContain('from gpiozero import LED')
    expect(say('a = LED("LED")',"NameError: name 'LED' isn't defined")).toContain('from picarx.led import LED')
    expect(say('t = Button(6)\nif t.is_pressed():',"TypeError: 'bool' object isn't callable")).toContain('Napiš t.is_pressed.')
    expect(say('a = PWMLED(18)\na.value(0.5)',"TypeError: 'int' object isn't callable")).toContain('a.value = 0.5')
    expect(say('a = LED(17)\na.high()',"AttributeError: 'LED' object has no attribute 'high'")).toContain('Napiš a.on().')
    expect(say('delay(5)',"NameError: name 'delay' isn't defined")).not.toContain('sleep_ms')
  })
  it('import vybere knihovnu podle vývodu',()=>{
    expect(imports('a = LED(17)')).toEqual(['from gpiozero import LED'])
    expect(imports('a = LED("LED")')).toEqual(['from picarx.led import LED'])
    expect(imports('a = Buzzer(PWM("P5"))')).toEqual(['from robot_hat import PWM, Buzzer'])
    expect(imports('from picarx.led import LED\na = LED(17)')).toEqual(['from gpiozero import LED'])
    expect(imports('pause()')).toEqual(['from signal import pause'])
  })
})
