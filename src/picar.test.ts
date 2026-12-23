import {afterAll, beforeAll, describe, expect, it} from 'vitest'
import * as B from 'blockly/core'
import {setPlatform} from './platform'
import {carById, carCommands, carGroups, carModules, familyOf, makes, type Command} from './picar'
import {gpioCommands} from './gpio'
import {carFields, checks, imports, matchLine, render} from './python'
import {errorHelp} from './trace'
import {activeCategories, codeOf, expression, initBlocks, kind, palette, state, symbols} from './values'
import {compile, restore, sectionFor, syncImports} from './flow'
initBlocks()
beforeAll(()=>setPlatform('picar'))
afterAll(()=>setPlatform('pico'))
const row=(c:Command)=>render(c as any)
// One program with every kind of part, so each command finds the name it needs.
const plainParts=gpioCommands.filter(c=>c.makes&&!c.alt).map(row).join('\n')
const onPins=(c:Command)=>gpioCommands.includes(c)||/^car_(on|off|toggle)$/.test(c.id)
const hatParts=['picarx','music','tts','stt','ollama','assistant','flow','remote','out','input','adc','pwm','servo','motor','sonar','rgb','buzzer','accel','led']
  .map(id=>row(carById['car_'+id])).join('\n')
const helper='def moje_funkce():\n    pass'
// All parts of the kit do not fit on the pins together, each command takes only the part that it needs.
const ownPart=(c:Command)=>gpioCommands.filter(m=>m.makes&&!m.alt&&m.defaults[0]===c.defaults[0]).map(row).join('\n')||'led = LED(17)'
const sample=(c:Command)=>{const parts=onPins(c)?ownPart(c):hatParts;return c.makes?parts.split('\n').map(s=>s.startsWith(c.defaults[0]+' = ')?row(c):s).join('\n'):[parts,helper,c.output?'odstiny = [1, 2, 3]\ntext = "A"\nvysledek = '+row(c):row(c)].join('\n')}
const withImports=(code:string)=>(code.includes('time.sleep')?'import time\n':code.includes('readchar.readkey')?'import readchar\n':'')+imports(code).concat(code).join('\n')
function blocks(code:string,run:(w:B.WorkspaceSvg,main:B.BlockSvg)=>void){
  const w=new B.Workspace() as B.WorkspaceSvg
  try{run(w,restore(w,{code}).main)}finally{w.dispose()}
}
describe('Příkazy PiCar-X', () => {
  it('má jedinečná označení, skupiny a úplný popis', () => {
    expect(new Set(carCommands.map(c=>c.id)).size).toBe(carCommands.length)
    for(const c of carCommands){
      expect(c.pattern.split('@').length-1,c.id).toBe(c.args.length)
      expect(c.title.split('@').length-1,c.id).toBe(c.args.length)
      expect(c.defaults,c.id).toHaveLength(c.args.length)
      expect(c.help.length,c.id).toBeGreaterThan(15)
      c.args.forEach((arg,i)=>{
        if(Array.isArray(arg))expect(arg.map(o=>o[1]),c.id).toContain(c.defaults[i])
        const family=familyOf(arg)
        if(family)for(const name of family.split('|'))expect(Object.values(makes),c.id).toContain(name)
      })
    }
  })
  it.each(carCommands.map(c=>[c.id,c] as const))('převede tam i zpět %s', (id,c) => {
    const text=row(c)
    expect(carFields(c,text)).toEqual(c.defaults)
    if(c.output){
      const entry=expression(text)
      expect(entry?.extraState).toMatchObject({op:'car',name:id})
    }else expect(matchLine(text)).toEqual({id,fields:c.defaults})
    const code=withImports(c.only?sample(c).replace('hlas = EdgeTTS()','hlas = '+c.only[0]+(c.only[0]==='OpenAI_TTS'?'(api_key=OPENAI_API_KEY)':'()')):sample(c))
    blocks(code,(w,main)=>{
      const result=compile(w,main)
      expect(result.code).toBe(code)
      expect(result.issues).toEqual([])
      expect(result.pre).toEqual([])
      if(!c.output)expect(w.getAllBlocks(false).some(b=>kind(b)===id)).toBe(true)
      const layout={...B.serialization.workspaces.save(w),version:2}
      blocks('',copy=>{
        copy.clear()
        expect(compile(copy,restore(copy,{code,layout}).main).code).toBe(code)
      })
    })
    // The sample drives the motors twice on purpose to have every kind of part.
    expect(checks(code).filter(s=>!/Vývod (P13|D[2-4]) už|přidej blok čekej na události/.test(s))).toEqual([])
  })
  it('nabízí každý příkaz ve své skupině', () => {
    blocks(plainParts+'\n'+hatParts,(w,main)=>{
      const names=symbols(w,compile(w,main).visited)
      const available=Object.entries(carModules).map(([m,all])=>'from '+m+' import '+all.join(', ')).join('\n')
      const found=new Set<string>()
      for(const [group] of activeCategories())for(const item of palette(group,'',names,new Set(),available))
        if(item.type)found.add(item.type==='pi_value'?item.extraState.op==='symbol'?'':item.extraState.name:item.type.slice(3))
      for(const c of carCommands)if(!c.alt)expect([...found],c.id).toContain(c.id)
      for(const id of ['led','adc','tm','wifi_station','ms','ticks','ticks_ms'])expect([...found]).not.toContain(id)
    })
  })
  it('bez součástky nabídne import a radu', () => {
    expect(palette('Kamera','',new Map(),new Set(),'').some(x=>x.type)).toBe(false)
    expect(palette('','spusť kameru',new Map(),new Set(),'').some(x=>x.callbackKey==='add-vilib.Vilib')).toBe(true)
    expect(palette('','zatoč',new Map(),new Set(),'').some(x=>x.callbackKey==='add-picarx.Picarx')).toBe(true)
  })
  it('doplní chybějící importy jako bloky', () => {
    blocks('auto = Picarx()\nhlas = Piper()\nVilib.camera_start(vflip=False, hflip=False)\nauto.forward(30)\nsleep(1)',(w,main)=>{
      const result=syncImports(w,main)
      expect(result.code.split('\n').slice(0,4).sort()).toEqual(['from picarx import Picarx','from picarx.tts import Piper','from time import sleep','from vilib import Vilib'])
      expect(w.getBlocksByType('pi_import',false)).toHaveLength(4)
    })
  })
  it('pozná špatný druh součástky a chybějící jméno', () => {
    blocks('hudba = Music()\nhudba.forward(30)\nauto2.stop()',(w,main)=>{
      const text=compile(w,main).issues.join('\n')
      expect(text).toContain('hudba je přehrávač, tento blok potřebuje auto.')
      expect(text).toContain('Nejdřív připoj součástku s názvem auto2.')
    })
  })
  it('hlídá rozsahy, vývody auta a klíče', () => {
    const code='from picarx import Picarx\nfrom robot_hat import Pin\nauto = Picarx()\nled = Pin("D4", Pin.OUT)\nauto.set_dir_servo_angle(45)\nauto.forward(120)\nauto.forward(30)'
    const text=checks(code).join('\n')
    expect(text).toContain('Vývod D4 už používá auto (levý motor)')
    expect(text).toContain('Řádek 5 · Hodnota 45 je mimo rozsah. Zadej číslo od -30 do 30.')
    expect(text).toContain('Řádek 6 · Hodnota 120')
    expect(text).not.toContain('Řádek 7')
    expect(checks('ai = OpenAI(api_key="sk-abcdefghijklmnopqrst", model="gpt-4o")').join()).toContain('Klíč k AI do projektu nepatří')
    const key='MISTRAL_API_KEY = "abcdefghijklmnopqrstuvwx"'
    expect(checks(key).join()).toContain('Klíč k AI do projektu nepatří')
    expect(checks('klic = "abcdefghijklmnop1234"\nai = LLM(api_key=klic, model="m")').join()).toContain('Klíč k AI do projektu nepatří')
    expect(checks('veta = "abcdefghijklmnop1234"\nprint(veta)').join()).not.toContain('Klíč k AI')
    expect(checks('from time import sleep_ms\nsleep_ms(5)').join()).toContain('patří k Raspberry Pi Pico')
  })
  it('rozdělí hodnoty s čárkou a závorkou v textu', () => {
    expect(matchLine('hudba.sound_play("a, b (1).wav", 50)').fields).toEqual(['hudba','"a, b (1).wav"','50'])
    expect(matchLine('ovladac.set("A", mapping(x, 0, 1, 2, 3))').fields).toEqual(['ovladac','"A"','mapping(x, 0, 1, 2, 3)'])
    expect(matchLine('auto.forward(a) + auto.forward(b)').id).toBe('raw')
    expect(expression('auto.get_distance() < 20').inputs.a0.block.extraState.name).toBe('car_distance')
  })
  it('jméno součástky přejmenuje ve výrazech i příkazech', () => {
    expect(sectionFor('car_picarx')).toBe(1)
    expect(Object.keys(carGroups)).toHaveLength(13)
    blocks('auto = Picarx()\nx = auto.get_distance()',(w)=>{
      const value=w.getAllBlocks(false).find(b=>(b as any).shape?.op==='car')!
      expect(codeOf(value)).toBe('auto.get_distance()')
      value.setFieldValue('vuz','f0')
      expect(codeOf(value)).toBe('vuz.get_distance()')
    })
  })
})
describe('AI Vibe od Mistralu', () => {
  const vibe='ai = LLM(base_url="https://api.mistral.ai/v1", api_key=MISTRAL_API_KEY, model="mistral-small-latest")'
  it('doplní importy a jiný model nebo adresu nechá v obecném bloku', () => {
    expect(imports(vibe).sort()).toEqual(['from picarx.llm import LLM','from secret import MISTRAL_API_KEY'])
    expect(checks(imports(vibe).join('\n')+'\n'+vibe)).toEqual([])
    expect(matchLine(vibe)).toEqual({id:'car_vibe',fields:['ai','"mistral-small-latest"']})
    expect(matchLine(vibe.replace('small-latest','small-2603')).id).toBe('car_llm_custom')
    expect(matchLine(vibe.replace('api.mistral.ai','api.example.com')).id).toBe('car_llm_custom')
  })
  it('najde se podle jména Vibe i Mistral', () => {
    for(const word of ['vibe','mistral'])expect(palette('',word,new Map(),new Set(),imports(vibe).join('\n')).some(x=>x.type==='pi_car_vibe'),word).toBe(true)
  })
  it('pozná Mistral ve třídě jiné služby a dvojí adresu', () => {
    expect(checks('ai = OpenAI(api_key=MISTRAL_API_KEY, model="gpt-4o")').join()).toContain('OpenAI je jiná služba než Mistral')
    expect(checks('ai = OpenAI(api_key=OPENAI_API_KEY, model="mistral-small-latest")').join()).toContain('AI Vibe od Mistralu')
    expect(checks('ai = Gemini(base_url="https://a.cz", api_key=GEMINI_API_KEY, model="x")').join()).toContain('patří ke třídě LLM')
    expect(checks('ai = OpenAI(api_key=OPENAI_API_KEY, model="gpt-4o")').join()).not.toMatch(/Mistral|LLM/)
  })
  it('vysvětlí chyby klíče a služby', () => {
    const ask='print(ai.prompt("Ahoj"))',say=(message:string,source=ask)=>errorHelp(message,source,source,1,true)
    expect(say("ImportError: cannot import name 'MISTRAL_API_KEY' from 'secret' (/home/pi/pipython/secret.py)",'from secret import MISTRAL_API_KEY')).toContain('Nahraj ho do Raspberry Pi v Nastavení › Klíče pro AI')
    expect(say("ModuleNotFoundError: No module named 'mistralai'",'from mistralai import Mistral')).toContain('LLM z picarx.llm')
    expect(say('Exception: 401 {"detail":"Invalid API Key"}')).toContain('Nastavení › Klíče pro AI')
    const run='from secret import MISTRAL_API_KEY\n'+ask
    expect(errorHelp('RuntimeError: service failed',ask,run,2,true)).toContain('není nahraný platný klíč')
    expect(errorHelp("NameError: name 'ai' is not defined",ask,run,2,true)).not.toContain('nahraný')
    expect(errorHelp('RuntimeError: service failed',ask,run,2,false)).not.toContain('nahraný')
    expect(say('Exception: 402 Payment Required')).toContain('kredit')
    expect(say('Exception: 429 Too Many Requests')).toContain('čekání')
    expect(say('requests.exceptions.ConnectionError: Max retries exceeded')).toContain('internetu')
  })
})
describe('Režimy se nemíchají', () => {
  it('Pico nezná příkazy auta a naopak', () => {
    setPlatform('pico')
    expect(matchLine('auto.forward(30)').id).toBe('raw')
    expect(matchLine('led.on()').id).toBe('on')
    expect(expression('auto.get_distance()')).toBeNull()
    expect(imports('Vilib.camera_close()')).toEqual([])
    setPlatform('picar')
    expect(matchLine('vystup.on()').id).toBe('car_on')
    expect(matchLine('x = Pin(1, Pin.OUT)').id).toBe('set')
    expect(state('car_forward',['auto','30']).type).toBe('pi_car_forward')
  })
})
