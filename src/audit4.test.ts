import {describe,expect,it} from 'vitest'
import * as B from 'blockly/core'
import {initBlocks,palette,symbols} from './values'
import {compile,restore} from './flow'
import {checks,traced} from './python'
import {scopes,syntaxAdvice,syntaxHints} from './diagnostics'
import {errorHelp,failureInfo} from './trace'
import {choices} from './ProjectChoices'
import {lesson} from './lesson'

initBlocks()
describe('M3 · krokování posílá místní proměnné funkce',()=>{
  const step=(code:string,row:number)=>traced(code).code.split('\n').find(s=>s.includes('_step('+row+','))!
  it('parametr zakryje stejnojmennou vnější proměnnou',()=>{
    const code='x = 100\ndef pricti(x):\n    x = x + 1\n    return x\nprint(pricti(3))'
    expect(step(code,4)).toContain('("x",lambda:x)')
    expect(step(code,5)).toContain('locals()')
  })
  it('rozliší parametry, rozbalení, smyčky, výjimky, global a vnořené funkce',()=>{
    const {found}=scopes(['def f(a, b=c, *d, e: int=1):','    global g','    h, (i, j) = 1, (2, 3)','    g = 1','    for k in range(2):',
      '        l += k','    try:','        m = [n for n in a]','    except ValueError as o:','        p = lambda q: q','    def r(s):','        t = 1','    self.u = 1','    v[0] = 1'].join('\n'))
    expect([...found[0].names.keys()].sort()).toEqual(['a','b','d','e','h','i','j','k','l','m','o','p','r'])
    expect([...found[1].names.keys()]).toEqual(['s','t'])
  })
})

describe('M5, M6, M13 a M18 · rady k chybám hodnot',()=>it.each([
  ["TypeError: can't convert float to int",'sleep_ms(100 / 2)',/celé číslo.*\/\//],
  ["TypeError: can't convert str to float",'sleep("1")',/int\(text\)/],
  ["ValueError: unknown format code 'd' for object of type 'float'",'d.number(21.5)',/round/],
  ["ValueError: Character out of range: 58 ':'",'d.show("12:30")',/neumí znak :/],
  ["ValueError: Character out of range: 381 'Ž'",'d.show("ŽÁK")',/neumí znak Ž/],
  ["ValueError: Brightness out of range",'d.brightness(9)',/od 0 do 7/],
  ["TypeError: object of type 'int' has no len()",'d.show(25)',/čeká text/],
  ['ValueError: unknown named pin "15"','led = Pin("15", Pin.OUT)',/bez uvozovek/],
  ['ValueError: moje chyba','    raise ValueError("moje chyba")',/ohlásil chybu: moje chyba\./],
  ['ValueError:','raise ValueError',/příkazem raise/],
])('%s',(message,source,help)=>expect(errorHelp(message,source,source,1)).toMatch(help)))

describe('M7 a M11 · rada míří na příčinu',()=>it.each([
  ['print("Ahoj svete)',/^Ukonči text/],['print("dobry den\'\')',/^Ukonči text/],['print("ahoj)',/^Ukonči text/],["print('It's Eva')",/^Apostrof/],
  ['import machine from Pin',/Napiš from machine import Pin\./],['import Pin from machine',/Napiš from machine import Pin\./],
  ['d = {"a" 1}',/dvojtečka/],['d = {"a": 1 "b": 2}',/čárka/],['d = [1 2]',/čárka/],
  ['function f():\n    a()',/def f\(\)/],['repeat 5:\n    a()',/range\(5\)/],['int x = 5',/Stačí x = 5\./],['string s = "a"',/Stačí s = "a"\./],
  ['if x:\n    a()\nelse print("b")',/dvojtečku/],
])('%j',(code,help)=>{
  const hints=syntaxHints(code)
  expect(hints).toHaveLength(1)
  expect(hints[0].message).toMatch(help)
}))
it('M11 · chyba v range ukáže řádek smyčky',()=>{
  const code='for i in range("5"):\n    print(i)'
  const raw='Traceback\n  File "main.py", line 2\nTypeError: unsupported types for __lt__: \'int\', \'str\''
  expect(failureInfo(raw,code,true)).toMatchObject({line:1,help:expect.stringContaining('range')})
})

const pin='from machine import Pin, ADC\nb = Pin(1, Pin.IN)\nled = Pin(2, Pin.OUT)\na = ADC(26)\n'
describe('M8, M9 a M12 · varování',()=>{
  it.each([
    'a = 1\ndef f():\n    a, b = 1, 2\n    a = a + 1\n    return a',
    'x = 1\ndef f(x: int):\n    x = x + 1\n    return x',
    'e = 1\ndef f():\n    try:\n        g()\n    except ValueError as e:\n        e = str(e)',
    'x = 1\ndef f(\n    x,\n    y):\n    x += y\n    return x',
    pin+'if b.value() == 0:\n    led.value(1)\nx = a.read_u16()',
    'def pozdrav():\n    print("a")\npozdrav()\nf = pozdrav',
    'i = 0\nwhile i < 3:\n    i += 1','i = 0\nwhile i < 3:\n    i, j = i + 1, 2','i = 0\nwhile i < 3:\n    if i:\n        break',
    'i = 0\ndef dalsi():\n    global i\n    i += 1\nwhile i < 3:\n    dalsi()','s = [1]\nwhile s:\n    s.pop()','n = 5\nwhile len(s) < n:\n    s.append(1)',
    'i = 0\nwhile i < 3:\n    for i in range(5):\n        print(i)',
    'if x == 1 or x == 2:\n    print(1)','if x == 1 or y:\n    print(1)','x = -1','x =-1','x = +1','print("x == 1 or 2")','led = 5\nled.value = 1',
    's = dict(a=1,\n  b=2,\n  c = 3)',
  ])('správný program %j nemá varování',code=>expect(checks(code)).toEqual([]))
  it.each([
    [pin+'if b.value == 0:\n    print(1)',/b\.value\(\)/],[pin+'x = b.value',/b\.value\(\)/],[pin+'x = a.read_u16',/a\.read_u16\(\)/],
    [pin+'led.value = 1',/led\.value\(1\)/],['def pozdrav():\n    print("a")\npozdrav',/pozdrav\(\)/],
    ['i = 0\nwhile i < 3:\n    print(i)\ni = i + 1',/nemění i/],['if x == 1 or 2:\n    print(1)',/x == 1 or x == 2/],['x = 1\nx =+ 1',/x \+= 1/],
    ['from machine import Pin\nled = Pin(15)\nled.on()',/Pin\.OUT/],['from machine import Pin\nled = Pin("15", Pin.OUT)',/bez uvozovek/],
    ['a = 1\ndef f():\n    a = a + 1\n    return a',/global a/],
  ])('%j dostane radu',(code,help)=>{
    const found=checks(code)
    expect(found).toHaveLength(1)
    expect(found[0]).toMatch(help)
  })
  it('žádná ukázka nedostane nové varování',()=>{
    for(const {index,name} of choices){
      const code=lesson(index)!.lines.join('\n')
      expect(checks(code).filter(s=>/závorek|nemění|celé porovnání|Zápis =|směr|uvozovek/.test(s)),name).toEqual([])
      for(const row of lesson(index)!.lines)expect(syntaxAdvice(row).replace(/^Větev zarovnej.*/,''),row).toBe('')
    }
  })
})

it('M14 · hledání zná běžná slova a tvary',()=>{
  const w=new B.Workspace() as B.WorkspaceSvg
  try{
    const code='from machine import Pin\nfrom time import sleep_ms\nfrom random import randint, choice, uniform\nled = Pin(0, Pin.OUT)'
    const {main}=restore(w,{code})
    for(const word of ['modulo','random','zaokrouhlit','čekat','volat','když','blikat','rozsvítit','zhasnout','opakovat','vypsat','uložit'])
      expect((palette('',word,symbols(w),new Set(),compile(w,main).code) as any[]).some(x=>x.type),word).toBe(true)
  }finally{w.dispose()}
})
