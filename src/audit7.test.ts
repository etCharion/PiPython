import {describe,expect,it} from 'vitest'
import * as B from 'blockly/core'
import {initBlocks,palette,symbols} from './values'
import {compile,restore} from './flow'
import {reconcile} from './reconcile'
import {checks} from './python'
import {errorHelp} from './trace'
import {searchBlocks,wikiBlocks} from './wikiBlocks'
initBlocks()
const parked=(code:string)=>{
  const w=new B.Workspace() as B.WorkspaceSvg
  const {main}=restore(w,{code})
  w.newBlock('pi_forever','parked')
  const result=compile(w,main)
  const layout={...B.serialization.workspaces.save(w),version:2,lines:result.mapping,issues:result.issues,spatial:result.spatial}
  w.dispose()
  return layout as any
}
const load=(layout:any)=>{
  const w=new B.Workspace() as B.WorkspaceSvg
  const result=restore(w,{code:'',layout})
  const found={lost:result.lost,code:compile(w,result.main).code,parked:!!w.getBlockById('parked')}
  w.dispose()
  return found
}
describe('R3 · změna hlavičky smyčky s else',()=>{
  for(const [before,after] of [['while x < 5:','while x < 7:'],['while x < 5 and x > 1:','while x < 9:'],['while x < 5:','while x < 5 and x > 0:'],['for i in range(3):','for i in range(4):'],['for i in range(3):','for i in range(1, 4):'],['for i in [1, 2]:','for i in [1, 3]:']])
    it(before+' → '+after,()=>{
      const code='x = 0\n'+before+'\n    x = x + 1\nelse:\n    print("konec")', next=code.replace(before,after)
      const layout=reconcile(parked(code),code,next) as any
      expect(layout.draftBase).toBeUndefined()
      expect(load(layout)).toEqual({lost:undefined,code:next,parked:true})
    })
  it('nečitelné rozložení se ohlásí',()=>expect(load({version:2,blocks:{blocks:[{type:'neznámý'}]}}).lost).toBe(true))
})
describe('R4 · chybějící import',()=>{
  for(const [code,line] of [['sleep(1)','from time import sleep'],['x = 1\nled = Pin(1, Pin.OUT)','from machine import Pin'],['time.sleep(1)','import time'],['r = math.pi','import math'],['x = randint(1, 6)','from random import randint']])
    it(line,()=>expect(checks(code).join()).toContain('Chybí import. Na začátek programu přidej '+line))
  for(const code of ['from time import *\nsleep(1)','import time\ntime.sleep(1)','class Pin:\n    pass\nx = Pin()','def f(time):\n    return time.x\nprint(1)','def sleep(x):\n    print(x)\nsleep(1)','from machine import Pin as P\nled = P(1, P.OUT)'])
    it('bez výtky '+JSON.stringify(code).slice(0,50),()=>expect(checks(code)).toEqual([]))
})
describe('R5, R10 a R11 · rady',()=>{
  for(const [code,advice] of [['if 1 == 1::\n    print(1)','dvojtečka dvakrát'],['x = 5 // komentář','začíná znakem #'],['a = 3\nb = 2a','2 * a'],['m = 2\ny = 5m + 1','5 * m'],['y = 5m','bez písmen'],['led..on()','jediná tečka'],['x = 1\nif x ==:\n    print(1)','Za == ještě'],
    ['x = 1\nprint(f"{x")','složenou závorku'],['print("Řekl "ahoj"")','apostrofy'],['from machine import Pin\nled = Pin(Pin.OUT, 15)','Pin(15, Pin.OUT)'],['from machine import Pin\ntl = Pin(1, Pin.IN)\ntl.on()','je vstup'],['from machine import Pin\nled = Pin(1, Pin.OUT)\nled.value("on")','led.value(1)'],
    ['from machine import Pin\nled = Pin(1, Pin.OUT)\nled.on;','led.on()'],['x = "5"\nif x == 5:\n    print(1)','je text'],['r = 2\nprint(r ^ 2)','r ** 2']])
    it(advice,()=>{
      const found=checks(code)
      expect(found.join()).toContain(advice)
      expect(found).toHaveLength(1)
    })
  for(const code of ['a = 7\nb = 2\nprint(a // b)','print(f"{1}{{a}}")','x = {"a": f"{1}"}\nprint(x)','x = 1\nprint("a" if x else "b")','print("a" "b")','x = "5"\nx = int(x)\nif x == 5:\n    print(1)','a = [1, 2]\nprint(a[::1])'])
    it('bez výtky '+JSON.stringify(code).slice(0,50),()=>expect(checks(code)).toEqual([]))
  for(const [message,source,advice] of [["NameError: name 'LED' isn't defined",'led = Pin(LED, Pin.OUT)','Pin("LED"'],["TypeError: unsupported types for __add__: 'str', 'list'",'print("a" + body)','str(hodnota)'],["TypeError: unsupported types for __sub__: 'str', 'int'",'x = "5" - b','int(text)'],
    ["AttributeError: module 'time' has no attribute 'delay'",'time.delay(5)','sleep'],["NameError: name 'delay' isn't defined",'delay(100)','sleep_ms'],["AttributeError: 'Pin' object has no attribute 'blink'",'led.blink()','led.toggle()'],["TypeError: 'module' object isn't callable",'x = random(1, 6)','randint(1, 6)']])
    it(source,()=>expect(errorHelp(message,source,source,1)).toContain(advice))
  it('proměnná až níž',()=>expect(errorHelp("NameError: name 'x' isn't defined",'print(x)','print(x)\nx = 5',1)).toContain('na řádku 2'))
})
describe('R6 · běžná slova',()=>{
  const w=new B.Workspace() as B.WorkspaceSvg
  restore(w,{code:'x = [1]'})
  const names=symbols(w), entries=wikiBlocks()
  for(const query of ['násobit','dělit','odečíst','sčítání','porovnat','větší než','průměr','seřadit','přidat do seznamu','napsat','tisk','vrátit hodnotu','zastavit program','ukončit','zaokrouhlit','převést na číslo','minimum','jestli','mocnina','rovná se','děleno'])
    it(query,()=>{
      expect((palette('',query,names) as any[]).filter(x=>x.type).length).toBeGreaterThan(0)
      expect(searchBlocks(entries,query).length).toBeGreaterThan(0)
    })
  it('dělit není mazání',()=>expect(searchBlocks(entries,'dělit')[0].title).toMatch(/Počítání/))
})
