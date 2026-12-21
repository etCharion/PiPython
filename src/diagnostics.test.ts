import {it,expect} from 'vitest'
import * as B from 'blockly/core'
import {initBlocks} from './values'
import {restore,compile} from './flow'
import {Pico} from './device'
import {checks} from './python'
import {errorHelp,failureInfo} from './trace'
import {syntaxHints} from './diagnostics'

it.each([
  ["AttributeError: 'Pin' object has no attribute 'toggel'",'toggle'],
  ["AttributeError: 'NoneType' object has no attribute 'value'",'None'],
  ["ValueError: invalid syntax for integer with base 10: 'abc'",'celé číslo'],
  ['ValueError: ADC: GP26–GP28','GP26'],['ValueError: PWM: 0–65535','Střída'],
  ['ValueError: list.remove(x): x not in list','seznamu'],
  ['OSError: [Errno 19] ENODEV','scan'],['OSError: [Errno 5] EIO','SDA'],['OSError: [Errno 110] ETIMEDOUT','včas'],
  ["ImportError: no module named 'tm1637'",'tm1637.py'],["ImportError: no module named 'pie_kit'",'pie_kit.py'],
  ["ImportError: can't import name Timer",'Simulace'],
  ['MemoryError','paměť'],['KeyboardInterrupt','zastaven'],['RuntimeError: maximum recursion depth exceeded','sama sebe'],
  ['OverflowError','rozsah'],['TypeError: function takes 2 positional arguments but 1 were given','počet'],
  ["TypeError: unsupported types for __add__: 'str', 'int'",'str(cislo)'],
  ['NameError: local variable referenced before assignment','global pocet'],
  ["NameError: name 'pocett' isn't defined",'pocet?']
])('vysvětlí %s',(message,part)=>expect(errorHelp(message,'pocet += 1','pocet = 0')).toContain(part))

it.each([
  ['if délka = 5','=='],['if délka = 5','dvojtečku'],['print("ahoj)','uvozovkou'],['print(1','závorku'],
  ['if True:\nprint(2)','pass'],['  print(3)','navíc'],['if True:\n\tprint(1)','mezery'],['else:\n    pass','zarovnej']
])('syntaxe %s',(code,part)=>{
  expect(syntaxHints(code).map(h=>h.message).join()).toContain(part)
  expect(checks(code).join()).toContain(part)
})
it.each([
  ['p = Pin(25)','Pin("LED")'],['p = Pin(31)','GP31'],['p = PWM(Pin(0))\nq = PWM(Pin(16))','kanál PWM'],
  ['p = Pin(4)\nb = I2C(0, sda=Pin(4), scl=Pin(5))','GP4 má více'],
  ['x == 5','zahodí'],['počet = 5','pocet'],['while True:\n    x += 1','čekání'],
  ['def f(x):\n    pass\nf()','počet vstupů'],['from machine import Timer','desce']
])('varuje před spuštěním %s',(code,part)=>expect(checks(code).join()).toContain(part))

it('ukáže globální proměnnou na správném bloku a zachová možnost běhu',()=>{
  initBlocks()
  const w=new B.Workspace() as B.WorkspaceSvg
  const code='pocet = 0\ndef pridej():\n    pocet += 1\npridej()'
  const result=compile(w,restore(w,{code}).main)
  expect(result.issues).toEqual([])
  expect(result.diagnostics.find(d=>d.text.includes('global pocet'))?.block).toBe(result.mapping[3])
  expect(checks(code.replace('    pocet','    global pocet\n    pocet'))).toEqual([])
  w.dispose()
})

it('vyčistí obal simulace a zachová řádek a cestu',()=>{
  const info=failureInfo('PythonError: Traceback\n  File "<stdin>", line 1\n  File "main.py", line 6\n  File "pie_kit.py", line 5\nZeroDivisionError','def f():\n    x = 1/0',false,[1,1,1,2,2,2])
  expect(info.original).toBe('Traceback\n  main.py, řádek 2\nZeroDivisionError')
  expect(info.summary).toContain('řádku 2 (Funkce f)')
})

it('spojí části stderr z náhradního portu a správně určí řádek na Picu',async()=>{
  const errors:ReturnType<typeof failureInfo>[]=[]
  const p=new Pico(()=>{},()=>{},undefined,(s,c)=>errors.push(failureInfo(s,c,true)))
  let input!:ReadableStreamDefaultController<Uint8Array>
  const port={readable:new ReadableStream<Uint8Array>({start(c){input=c}})} as SerialPort
  p.port=port
  const listening=p.listen(port)
  p.send=async s=>{
    if(s==='\r\x01')p.buffer='raw REPL; CTRL-B to exit\r\n>'
    if(s==='\x04')p.buffer+='OK42\r\n\x04Traceback\n File "<stdin>", line 2\nOS'
  }
  await p.raw('print(42)\nbus.scan()',true)
  input.enqueue(new TextEncoder().encode('Error: [Errno 19] ENODEV\x04>'))
  input.close()
  await listening
  expect(errors[0].line).toBe(2)
  expect(errors[0].help).toContain('SDA')
})
