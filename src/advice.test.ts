import {describe,expect,it} from 'vitest'
import {checks} from './python'
import {errorHelp} from './trace'
import {syntaxHints} from './diagnostics'

describe('Rady k běhovým chybám',()=>{
  // Texty hlášení pocházejí ze skutečného MicroPythonu v simulátoru.
  it.each([
    ['ValueError: object not in sequence','print(s.index(9))','',/v seznamu není/],
    ['ValueError: math domain error','print(sqrt(-1))','',/Odmocnina/],
    ["ValueError: invalid syntax for integer with base 10: 'a'",'x = int("a")','',/celé číslo/],
    ['ValueError: invalid syntax for number','x = float("a")','',/tečku/],
    ['ValueError: need more than 1 values to unpack','a, b = [1]','',/počet jmen/],
    ['ValueError: too many values to unpack (expected 2)','a, b = [1, 2, 3]','',/počet jmen/],
    ["TypeError: unsupported types for __gt__: 'str', 'int'",'if x > 5:','',/porovnat/],
    ["TypeError: unsupported types for __add__: 'str', 'int'",'x = "a" + 1','',/str\(cislo\)/],
    ["TypeError: unsupported types for __add__: 'NoneType', 'int'",'x = f() + 1','',/None/],
    ['TypeError: list indices must be integers, not str','x["a"]','',/číslo 0/],
    ["TypeError: 'int' object isn't callable",'x(1)','x = 5\nx(1)',/^x není funkce/],
    ["TypeError: 'int' object isn't iterable",'for i in 5:','',/range\(5\)/],
    ["TypeError: 'tuple' object doesn't support item assignment",'t[0] = 5','',/seznam/],
    ["TypeError: 'int' object isn't subscriptable",'x[0]','',/Hranaté/],
    ["TypeError: can't convert str to int",'for i in range("a"):','',/patří číslo/],
    ['TypeError: function takes 1 positional arguments but 2 were given','sleep(0,5)','',/tečku/],
    ["NameError: name 'prnt' isn't defined",'prnt("a")','',/Myslíš print\?/],
    ["NameError: name 'Print' isn't defined",'Print("a")','',/Myslíš print\?/],
    ["NameError: name 'true' isn't defined",'while true:','',/Napiš True/],
    ["NameError: name 'sleep' isn't defined",'sleep(1)','',/from time import sleep/],
    ["NameError: name 'Pin' isn't defined",'led = Pin(15, Pin.OUT)','',/from machine import Pin/],
    ["NameError: name 'time' isn't defined",'time.sleep(1)','',/import time/],
    ["NameError: name '___' isn't defined",'print(___)','',/políčko/],
    ["AttributeError: 'int' object has no attribute 'on'",'led.on()','',/V proměnné led je číslo/],
    ['IndexError: pop from empty list','s.pop()','',/prázdný/],
    ['OSError: I2C: na adrese 0x44 nic neodpovídá. Zkontroluj napájení, SDA, SCL a adresu.','','',/^I2C: na adrese 0x44/],
    ['ValueError: Zvol DHT11 nebo DHT22.','','',/./],
  ])('%s',(message,source,code,expected)=>{
    const help=errorHelp(message,source,code)
    expect(help).toMatch(expected)
    expect(help).not.toContain('  ')
  })
  it('nedefinovaná led nenabízí len',()=>{
    expect(errorHelp("NameError: name 'led' isn't defined",'led.on()')).not.toContain('len')
  })
  it('najde proměnnou čtenou před přiřazením',()=>{
    const message='NameError: local variable referenced before assignment'
    const inner='def f():\n    print(pocet)\n    pocet = 1\nf()'
    expect(errorHelp(message,'    print(pocet)',inner,2)).toBe('Funkce čte proměnnou pocet dřív, než jí dá hodnotu. Přiřazení pocet = … přesuň nad tento řádek.')
    expect(errorHelp(message,'    print(pocet)','pocet = 0\n'+inner,3)).toContain('global pocet')
    expect(errorHelp(message,'')).not.toContain('„globální x')
  })
})

describe('Rady k zápisu',()=>{
  it.each([
    ['if x == 5\n    print(1)','dvojtečku'],['for i range(5):\n    print(i)','slovo in'],['def f:\n    print(1)','závorky'],
    ['if x:\n    print(1)\nelseif y:\n    print(2)','elif'],['if x:\n    print(1)\nelse if y:\n    print(2)','elif'],
    ['if x => 5:\n    print(1)','>='],['if x =< 5:\n    print(1)','<='],['print "ahoj"','závorek'],
    ['While True:\n    print(1)','malými'],['If x:\n    print(1)','malými'],['moje promenna = 5','moje_promenna'],
    ['x++','x += 1'],['if x == 1 a y == 2:\n    print(1)','and'],['if x > 1,5:\n    print(1)','tečku'],
  ])('%s dostane jedinou správnou radu',(code,part)=>{
    const hints=syntaxHints(code)
    expect(hints.map(h=>h.message)).toHaveLength(1)
    expect(hints[0].message).toContain(part)
  })
  it('skutečně odsazený řádek se dál hlásí',()=>{
    expect(syntaxHints('x = 1\n    print(x)')[0].message).toContain('odsazený navíc')
  })
  it.each([['sleep(0,5)','tečku'],['x = 1,5','tečku'],['list = [1]','jiné jméno'],['led.on','led.on()']])('varuje u %s',(code,part)=>
    expect(checks(code).join()).toContain(part))
  it.each(['x = 1, 5','for i in range(0,5):\n    print(i)','print(1,5)','x = a if b else c','if a and b:\n    print(a)','if x == a or b:\n    print(1)','led.on()'])('mlčí u %s',code=>
    expect(checks(code)).toEqual([]))
})
