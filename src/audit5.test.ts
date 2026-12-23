import {describe,expect,it} from 'vitest'
import * as B from 'blockly/core'
import {initBlocks,palette,symbols} from './values'
import {compile,restore} from './flow'
import {analyze,example,inputs} from './model'
import {checks} from './python'
import {errorHelp} from './trace'
import {moveStops} from './debugView'
import {searchBlocks,wikiBlocks} from './wikiBlocks'

initBlocks()
const machine='from machine import Pin, ADC, PWM\n'
describe('O2 a O10 · zapojení pozná zápis vývodu',()=>{
  const reading=(code:string,turned=false)=>{
    const {circuit}=example(15)
    if(turned){
      const [a,b]=circuit.wires.filter(w=>['A7','A9'].includes(w.b));
      [a.b,b.b]=[b.b,a.b]
    }
    circuit.parts.find(p=>p.type==='pot')!.value=25
    const {links,errors}=analyze(circuit,machine+code)
    return {errors,value:inputs(links)[26]}
  }
  it.each(['a = ADC(26)\nl = PWM(Pin(4))','V = 26\nL = 4\na = ADC(V)\nl = Pin(L, Pin.OUT)','a = ADC(0)\nl = Pin(id=4, mode=Pin.OUT)','for i in [4, 26]:\n    p.append(Pin(i))',
    'a = ADC(Pin(26))\nl = Pin(4)\nz = PWM(l)'])('%j',code=>expect(reading(code)).toEqual({errors:[],value:16384}))
  it('chybějící vývod dál hlásí',()=>{
    for(const code of ['l = Pin(4)\nz = PWM(l)','a = ADC(Pin(27))\nl = Pin(4)','# a = ADC(26)\nl = Pin(4)'])
      expect(reading(code).errors.join()).toMatch(/GP26 v programu nenalezen/)
  })
  it('prohozené kraje potenciometru obrátí směr',()=>expect(reading('a = ADC(26)\nl = Pin(4)',true)).toEqual({errors:[],value:49151}))
  it('tlačítko bez klidové hodnoty dostane upozornění',()=>{
    const {circuit,code}=example(1)
    expect(analyze(circuit,code).errors).toEqual([])
    expect(analyze(circuit,code.replace(', Pin.PULL_UP','')).errors.join()).toMatch(/Pin\.PULL_UP/)
    expect(analyze(circuit,'BTN = 14\n'+code.replace(', Pin.PULL_UP','').replace(/Pin\(\d+/,'Pin(BTN').replaceAll('14',code.match(/Pin\((\d+)/)![1])).errors.join()).toMatch(/Pin\.PULL_UP/)
    expect(analyze(circuit,code.replace('PULL_UP','PULL_DOWN')).errors.join()).toMatch(/stejnou hodnotu. Použij Pin\.PULL_UP/)
  })
})

describe('O3, O4, O8, O12 a O14 · jedna rada na správném řádku',()=>it.each([
  ['fro i in range(5):\n    print(i)',1,'Myslíš for?'],['wile x < 3:\n    x += 1',1,'Myslíš while?'],['if x:\n    a()\nesle:\n    b()',3,'Myslíš else?'],
  ['if x:\n    a()\nelfi x == 2:\n    b()',3,'Myslíš elif?'],['dfe f():\n    pass',1,'Myslíš def?'],['pokud x == 5:\n    a()',1,'Myslíš if?'],
  ['if x:\n    a()\njinak:\n    b()',3,'Myslíš else?'],['retrun x',1,'Myslíš return?'],['improt time',1,'Myslíš import?'],
  ['if x > 0 AND x < 5:\n    a()',1,'Slovo and'],['x == 5:\n    a()',1,'doplň slovo if'],['bla bla:\n    a()',1,'hlavičku začínat nemůže'],['x = 5:',1,'Tady ji odeber'],
  ['if x:\n    print("a"\nelse:\n    print("b")',2,'Uzavři závorku'],['if x:\n    print("a)\nelse:\n    print("b")',2,'Ukonči text'],
  ['if x:\n    y = [1, 2\n\nelse:\n    a()',2,'Uzavři závorku'],['x = "ahoj\ny = 2',1,'Ukonči text'],['muj-vek = 5',1,'muj_vek'],['a + 1 = b',1,'b = a + 1'],
  ['try:\n    a()\nb = 1',1,'except'],['import machine.Pin',1,'from machine import Pin'],['print = 5',1,'jiné jméno'],
  ['x = 5\nif x === 5:\n    a()',2,'pomocí =='],
  ['x = 5 5',1,'znaménko nebo čárka'],
  ['x = 3 x 4',1,'znaménkem *'],
  ['from time import sleep(1)',1,'bez závorek'],
  ['x = [1,,2]',1,'čárku navíc'],
  ['x = 5cm',1,'tedy 5'],
  ['def moje funkce():\n    a()',1,'moje_funkce'],
  ['import from machine Pin',1,'from machine import Pin'],
  ['from machine Pin',1,'from machine import Pin'],
  ['if x == 5 then:\n    a()',1,'then'],
  ['for i in 1..5:\n    a()',1,'range(1, 6)'],
  ['d = {"a" = 1}',1,'dvojtečkou'],
  ['led.on() sleep(1)',1,'vlastní řádek'],
  ['led on()',1,'led.on()'],
  ['while True:\n    break()',2,'break'],
  ['x = 5 × 2',1,'Použij *'],
  ['if x ≥ 5:\n    a()',1,'Použij >='],
  ['vek := 5',1,'vek = 5'],
  ['for (i = 0; i < 5; i++):\n    a()',1,'range(5)'],
  ['while True:\n    led.on(\n    sleep(1)\n    led.off()',2,'Uzavři závorku'],
  ['if x:\n    a()\nb()\nelse:\n    c()',3,'odděluje else'],
  ['def f():\n    if 1:\n        x = 1\n      return x',4,'Zarovnej'],
  ['x = 1\nWhile True:\n    break',2,'while'],
] as [string,number,string][])('%j',(code,line,text)=>{
  const found=checks(code)
  expect(found).toHaveLength(1)
  expect(found[0]).toContain('Řádek '+line+' · ')
  expect(found[0]).toContain(text)
}))

const parts=machine+'tl = Pin(1, Pin.IN, Pin.PULL_UP)\na = ADC(26)\n'
describe('O7, O11 a O13 · varování',()=>{
  it.each([
    ['if tl == 0:\n    print(1)','tl.value()'],['if a > 5:\n    print(1)','a.read_u16()'],['if tl.value() == "0":\n    print(1)','bez uvozovek'],
    ['p = Pin(15, "OUT")','Pin.OUT'],['vek: 5','vek = 5'],['x = x.sort()','x.sort()'],
    ['x = 5\nprint("x je {x}")','napiš f'],
  ])('%j',(code,text)=>{
    const found=checks(parts+code)
    expect(found).toHaveLength(1)
    expect(found[0]).toContain(text)
  })
  it.each(['s = {}\nwhile "b" not in s:\n    s["b"] = 2','vek: int = 5','def f(a):\n    if a > 5:\n        print(a)\nf(a.read_u16())','x = {\n  "a": 1,\n  b: 2}',
    "x = '''it's'''",'"""\nit\'s "x\n"""\nx = 1','x = "a" \\\n  "b"','x = 5 # it\'s','x = lambda y: y','if x: a()','p = [tl, a]','x = 5\nprint(f"x je {x}")','x = 5\nprint("x je {x}".format(x=x))','print("{x}")','a, b = 1, 2\nx = a if a > b else b','x = 0x1F + 1e5 + 0b11','try:\n    a()\nfinally:\n    b()'])(
    'správný zápis %j nemá výtku',code=>expect(checks(parts+code)).toEqual([]))
})

it.each([
  ["TypeError: unsupported types for __gt__: 'ADC', 'int'",'if a > 5:','a.read_u16()'],["TypeError: unsupported types for __mul__: 'ADC', 'float'",'x = a * 3.3','a.read_u16()'],
  ["TypeError: unsupported types for __gt__: 'Pin', 'int'",'if tl > 0:','tl.value()'],["TypeError: unsupported types for __gt__: 'list', 'int'",'if s > 2:','len('],
  ["TypeError: unsupported types for __gt__: 'function', 'int'",'if f > 2:','f()'],["TypeError: unsupported types for __gt__: 'str', 'int'",'if x > 2:','int(text)'],
  ["NameError: name 'GP15' isn't defined",'x = Pin(GP15, Pin.OUT)','číslo, tedy 15'],["NameError: name 'OUT' isn't defined",'x = Pin(15, OUT)','Pin.OUT'],
  ["ImportError: can't import name slep",'from time import slep','Myslíš sleep?'],["ImportError: can't import name pin",'from machine import pin','Myslíš Pin?'],
  ["AttributeError: 'list' object has no attribute 'add'",'s.add(4)','s.append('],["AttributeError: 'ADC' object has no attribute 'read'",'x = a.read()','a.read_u16()'],
  ["AttributeError: 'list' object has no attribute 'length'",'x = s.length','len(s)'],["AttributeError: module 'random' has no attribute 'randit'",'x = random.randit(1, 6)','Myslíš randint?'],
  ["TypeError: can't convert ADC to int",'x = int(a)','a.read_u16()'],["ValueError: invalid pin",'x = Pin(99)','GP0 až GP22'],["ValueError: freq too small",'p.freq(5)','8 Hz'],
])('O5 a O11 · %s',(message,source,text)=>expect(errorHelp(message,source,parts+'def f():\n    pass\n'+source,7)).toContain(text))

describe('O6 · hledání míří na slovo',()=>{
  const search=(code:string,query:string)=>{
    const w=new B.Workspace() as B.WorkspaceSvg
    try{
      const {main}=restore(w,{code})
      return palette('',query,symbols(w),new Set(),compile(w,main).code) as any[]
    }finally{w.dispose()}
  }
  it.each([['LED','machine.Pin'],['tlačítko','machine.Pin'],['časovač','time.ticks_ms'],['potenciometr','machine.ADC'],['kostka','random.randint']])(
    '%s nabídne nejdřív import',(query,key)=>expect(search('',query)[1].callbackKey).toBe('add-'+key))
  it('LED nenajde poslední ani výsledek',()=>{
    expect(JSON.stringify(search('',"LED"))).not.toMatch(/pi_ret|"pop"/)
    expect(search(machine+'led = Pin(0, Pin.OUT)','LED').map(x=>x.type)).toEqual(expect.arrayContaining(['pi_led','pi_on','pi_off']))
  })
  it.each(['krát','if','%'])('dostupný blok pro %s zůstane první',query=>expect(search('',query)[0].kind).toBe('block'))
  it('wiki řadí LED první',()=>expect(searchBlocks(wikiBlocks(),'LED').slice(0,4).map(e=>e.id)).toEqual(['led','on','off','toggle']))
})

it('O9 · bod zastavení přežije úpravu jiného řádku',()=>{
  expect(moveStops([2],'a\nb\nc','a\nb\nc\nd')).toEqual([2])
  expect(moveStops([1,3],'a\nb\nc','a\nx\nb\nc')).toEqual([1,4])
  expect(moveStops([2],'a\nb\nc','a\nbb\nc')).toEqual([2])
  expect(moveStops([2,3],'a\nb\nc','a\nc')).toEqual([2])
})
