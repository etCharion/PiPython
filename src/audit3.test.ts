import {describe,expect,it} from 'vitest'
import * as B from 'blockly/core'
import {initBlocks,codeOf,palette,symbols} from './values'
import {compile,restore} from './flow'
import {reconcile} from './reconcile'
import {checks,inspect,traced} from './python'
import {codeWarnings,syntaxAdvice,syntaxHints} from './diagnostics'
import {errorHelp,failureInfo} from './trace'
import {terms} from './wikiLinks'
import {choices} from './ProjectChoices'
import {lesson} from './lesson'

initBlocks()
function roundtrip(code:string){
  const w=new B.Workspace() as B.WorkspaceSvg
  try{
    const result=compile(w,restore(w,{code}).main)
    return {code:result.code,issues:result.issues,raw:w.getAllBlocks(false).filter(b=>b.type==='pi_raw').length}
  }finally{w.dispose()}
}
const block=(op:string,name:string,...inputs:any[])=>({type:'pi_value',extraState:{op,name,check:'Boolean',args:inputs.map(()=>'')},
  inputs:Object.fromEntries(inputs.map((b,i)=>['a'+i,{block:b}]))})
const name=(text:string)=>({type:'pi_value',extraState:{op:'symbol',name:text,args:[]}})

describe('N1 · not má před and a or přednost',()=>{
  const conditions=['not x or y','not (x in s) or y','not btn.value() or y','x or not (y) and z','not hotovo and x < 3',
    'a and not x or y','a and (not x or y)','(not x or y) and a','not (not x or y)','not not x','not x == y or z','not x in s and y',
    'a and b or c and not d','not (a or b)','not a and not b','not a and b or not c']
  it.each(conditions)('%s zůstane beze změny a bez šedého bloku',c=>{
    for(const code of [`if ${c}:\n    print(2)`,`while ${c}:\n    print(2)`,`if q:\n    print(1)\nelif ${c}:\n    print(2)`])
      expect(roundtrip(code)).toEqual({code,issues:[],raw:0})
  })
  const not=(x:any)=>block('builtin','not',x),or=(x:any,y:any)=>block('binary','or',x,y),and=(x:any,y:any)=>block('binary','and',x,y)
  const loose=()=>or(not(name('x')),name('y'))
  it.each([
    ['a and (not x or y)',and(name('a'),loose()),(a:boolean,x:boolean,y:boolean)=>a&&(!x||y)],
    ['(not x or y) and a',and(loose(),name('a')),(a:boolean,x:boolean,y:boolean)=>(!x||y)&&a],
    ['not (not x or y)',not(loose()),(_:boolean,x:boolean,y:boolean)=>!(!x||y)],
  ])('z bloků vznikne %s',(source,entry,expected)=>{
    const w=new B.Workspace()
    try{
      const text=codeOf(B.serialization.blocks.append(entry as any,w))
      expect(text).toBe(source)
      // JavaScript gives the same priorities to !, && and ||.
      const run=new Function('a','x','y','return '+text.replace(/\bnot /g,'!').replace(/\band\b/g,'&&').replace(/\bor\b/g,'||'))
      for(let i=0;i<8;i++){
        const values=[!!(i&1),!!(i&2),!!(i&4)] as [boolean,boolean,boolean]
        expect(run(...values)).toBe(expected(...values))
      }
    }finally{w.dispose()}
  })
})

describe('N19 · nesouhlasné odsazení',()=>{
  const bodies=['if x > 1:','while x > 1:','def f():','for i in range(2):']
  it.each(bodies)('%s hlásí chybu a bloky řádky nepřeskládají',head=>{
    const bad='x = 5\n'+head+'\n        print("a")\n        print("b")\n    print("c")'
    expect(inspect(bad).errors).toContain(5)
    expect(syntaxHints(bad).map(h=>h.message)).toEqual(['Zarovnej řádek s příkazy ve stejném těle.'])
    const w=new B.Workspace() as B.WorkspaceSvg
    try{
      const good='x = 5\n'+head+'\n    print("a")'
      const {main}=restore(w,{code:good})
      const result=compile(w,main)
      const layout:any={...B.serialization.workspaces.save(w),version:2,lines:result.mapping,issues:[]}
      const next=reconcile(layout,good,bad) as any
      // The program waits as a draft, nothing is rebuilt from it.
      expect(next?.draftBase).toBe(good)
    }finally{w.dispose()}
  })
  it.each(['if (a and\n    b):\n    c = 1','if x: # c\n    c = 1\nelse: # d\n    d = 1','if x:\n    print("""a\n  b""")\n    print(2)',
    'def f():\n    if x:\n        return 1\n    # c\n  # d\n    return 2','s = [\n  1,\n 2]\nprint(s)','x = """\nfor = 05\n„a“\n"""','class A:\n    def f(self):\n        pass\n\n    x = 1',
    'x = {"a": 1,\n     "b": 2}','x = 1 if a else 2\ny = [i for i in range(3) if i]','print("a" "b")','x = 0x0F + 0b01\ny = 0\nz = 1.05',
    'def f(a, b=1):\n    return a\nf(1, b=2)','x = not a','lambda_ = 3\nrange_max = 5','t = "x = = 5 && //"','for i in range(3):\n    if i == 1:\n        continue\n    break',
    'x = -1\nx = x - -1','x = a if not b else c','print(f"{x} a")','x = len (s)'])('správný kód %j nemá žádnou výtku',code=>{
    expect(syntaxHints(code)).toEqual([])
    expect(inspect(code).errors).toEqual([])
  })
  it('ukázky nespustí žádnou radu k zápisu',()=>{
    for(const {index} of choices)for(const row of lesson(index)!.lines)expect(syntaxAdvice(row).replace(/^Větev zarovnej.*/,''),row).toBe('')
  })
})

describe('N2 až N7, N14 a N15 · jedna přesná rada',()=>{
  it.each([
    ['x = 0\nwhile x < limit:\n    x += 1\n    print(x)',"NameError: name 'limit' isn't defined",2,2,/^Název limit/],
    ['while true:\n    print(1)\n    x = 2',"NameError: name 'true' isn't defined",1,1,/True/],
    ['x = 0\nwhile x < "5":\n    x += 1\n    print(x)',"TypeError: unsupported types for __lt__: 'int', 'str'",2,2,/porovnat/],
    ['x = 3\nwhile x > 0:\n    x -= 1\n    print(y)',"NameError: name 'y' isn't defined",4,4,/uvozovek/],
  ])('%j ukáže řádek s příčinou',(code,error,step,line,help)=>{
    const {map}=traced(code)
    const raw='Traceback\n  File "main.py", line '+(map.length)+'\n'+error
    const info=failureInfo(raw,code,false,map,step)
    expect(info.line).toBe(line)
    expect(info.help).toMatch(help)
    // The board does not report steps, a name still leads to the right line.
    if(error.startsWith('NameError'))expect(failureInfo('Traceback\n  File "main.py", line 4\n'+error,code,true).line).toBe(line)
  })
  it.each([
    ['print("ahoj"',1,/^Uzavři závorku znakem \)\.$/],
    ['x = 5\nif x == 5:\nprint("a")',2,/^Pod hlavičku/],
    ['s = [1, 2, 3\nprint(s)',1,/znakem \]/],
    ['x = 5\nif x == 5:\n    print(1)\nelif x == 6\n    print(2)\nelse:\n    print(3)',4,/dvojtečku/],
    ['x = 5\nif x == 5:\n    print(1)\nelse x == 6:\n    print(2)',4,/použij elif/],
    ['elif x:\n    print(1)',1,/^Větev zarovnej/],
    ['if True:\n    x = 1\nelse:\n',3,/^Pod hlavičku/],
    ['x = 5\nif x == 5:\n    print("a")\n     print("b")',4,/řádkem nad ním/],
    ['while True:\n    a()\n  b()\n    a()',3,/^Zarovnej řádek/],
    ['print(„ahoj“)',1,/rovné uvozovky/],['print(“ahoj”)',1,/rovné uvozovky/],
    ['print("x je " x)',1,/chybí čárka/],['a = [1, 2 3]',1,/chybí čárka/],['print(Ahoj svete)',1,/do uvozovek/],
    ['for i in range 5:\n    print(i)',1,/range\(5\)/],['sleep 1',1,/do závorek/],['2x = 5',1,/číslicí/],['x = 5 +',1,/chybí hodnota/],
    ['form machine import Pin',1,/from/],['import Pin from machine',1,/from machine import Pin\./],['from machine import Pin PWM',1,/čárkou/],
    ['if x == 5 && x > 1:\n    a()',1,/and/],['if x > 3 and < 10:\n    a()',1,/každé části/],['if x <> 5:\n    a()',1,/!=/],['led.on():',1,/odeber/],
    ['a + = 1',1,/\+= piš bez mezery/],['// komentar',1,/znakem #/],['if x ! = 5:\n    a()',1,/!= piš/],['for = 3',1,/vlastní význam/],
    ['if x větší 5:\n    a()',1,/znaménko/],['if x:\n    a()\nelif:\n    b()',3,/doplň podmínku/],['5 = x',1,/Vlevo/],
    ['return',1,/dovnitř funkce/],['break',1,/dovnitř smyčky/],['x = 08',1,/napiš 8/],
  ])('%j má v Chybách i v terminálu stejnou radu',(code,line,help)=>{
    const hints=syntaxHints(code)
    expect(hints).toHaveLength(1)
    expect(hints[0].line).toBe(line)
    expect(hints[0].message).toMatch(help)
    const info=failureInfo('Traceback\n  File "main.py", line 9\nSyntaxError: invalid syntax',code)
    expect([info.line,info.help]).toEqual([line,hints[0].message])
  })
  it.each([
    ["AttributeError: type object 'Pin' has no attribute 'out'",'led = Pin(15, Pin.out)','',/Myslíš OUT\?/],
    ["AttributeError: type object 'Pin' has no attribute 'PULLUP'",'b = Pin(1, Pin.IN, Pin.PULLUP)','',/Myslíš PULL_UP\?/],
    ["AttributeError: type object 'Pin' has no attribute 'INPUT'",'b = Pin(1, Pin.INPUT)','',/Pin\.IN\./],
    ["NameError: name 'z' isn't defined",'elif x > z:','x = 1',/^(?!.*Myslíš)Název z/],
    ["NameError: name 'x' isn't defined",'print(x)','def f():\n    x = 1\nf()\nprint(x)',/jen uvnitř funkce/],
    ["NameError: name 'LED' isn't defined",'LED.on()','led = Pin(15, Pin.OUT)',/Myslíš led\?/],
    ["NameError: name '„ahoj“' isn't defined",'print(„ahoj“)','',/rovné uvozovky/],
    ["TypeError: object of type 'int' has no len()",'len(5)','',/nemá délku/],
    ["TypeError: unsupported types for __add__: 'list', 'int'",'[1, 2] + 3','',/seznam a číslo/],
    ["AttributeError: 'int' object has no attribute 'append'",'x.append(3)','',/patří k seznamu/],
    ["IndexError: string index out of range",'"ahoj"[10]','',/Text je kratší/],
    ["AttributeError: 'Pin' object has no attribute 'irq'",'p.irq(None)','',/Simulace nepodporuje irq/],
    ["ImportError: no module named 'neopixel'",'import neopixel','',/Simulace nepodporuje neopixel/],
  ])('%s',(message,source,code,help)=>expect(errorHelp(message,source,code,code.split('\n').length)).toMatch(help))
  it('na Picu nepíše o simulaci',()=>
    expect(errorHelp("ImportError: no module named 'neopixel'",'import neopixel','',1,true)).not.toContain('Simulace'))
})

it('N10, N16 a N18 · varování mluví jen o skutečném problému',()=>{
  expect(checks('jmeno = input("Jméno: ")').join()).toMatch(/input/)
  expect(checks('print("input(")')).toEqual([])
  expect(codeWarnings('pocet = 0\ndef f():\n    for pocet in range(3):\n        pocet = pocet + 1\n        print(pocet)\nf()')).toEqual([])
  expect(checks('from machine import Pin\nled = Pin("GP0", Pin.OUT)').join()).toContain('Pin(0)')
})

describe('N11 · hledání vede k bloku',()=>{
  const search=(code:string,query:string)=>{
    const w=new B.Workspace() as B.WorkspaceSvg
    try{
      const {main}=restore(w,{code})
      return palette('',query,symbols(w),new Set(),compile(w,main).code) as any[]
    }finally{w.dispose()}
  }
  it.each([['čekej','time.sleep_ms'],['sleep','time.sleep_ms'],['zapni','machine.Pin'],['výstup','machine.Pin'],['náhoda','random.randint']])(
    '%s nabídne import',(query,key)=>expect(search('',query).map(x=>x.callbackKey)).toContain('add-'+key))
  it.each([['plus','+'],['krát','+'],['porovnej','=='],['délka','len']])('%s najde výraz',(query,shape)=>
    expect(search('',query)[0].extraState.name).toBe(shape))
  it('servo, pípni, blikni a volej najdou svůj blok',()=>{
    const pwm='from machine import Pin, PWM\nservo_1 = PWM(Pin(0))'
    expect(search(pwm,'servo').some(x=>x.type==='pi_servoAngle')).toBe(true)
    expect(search(pwm,'pípni')[0].type).toBe('pi_freq')
    expect(search('from machine import Pin\nled = Pin(0, Pin.OUT)','blikni').map(x=>x.type)).toContain('pi_toggle')
    expect(search('def ton():\n    print(1)','volej')[0].extraState.name).toBe('ton')
    expect(search('from machine import Pin','pípni')[0].text).toContain('pojmenuj součástku')
  })
})

it('N12 a N13 · texty posílají na správné místo',()=>{
  for(const {index,name} of choices)for(const step of lesson(index)!.program){
    for(const text of step.steps)if(/„vypiš/.test(text))expect(text,name).not.toContain('Další Python')
    expect(step.why.length,name+' · '+step.why).toBeGreaterThan(20)
  }
  for(const word of ['cyklus','cyklu','průchod','průchodu','dvojice','dvojicí','modul','řádek'])expect(terms.has(word),word).toBe(false)
  expect(terms.get('smyčky')).toBe('smycka')
})
