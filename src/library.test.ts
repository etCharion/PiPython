import * as B from 'blockly/core'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { addPieces, compile, join, restore, setArea } from './flow'
import { simulated } from './threads'
import { reconcile } from './reconcile'
import { Pico } from './device'
import { failureInfo } from './trace'
import { initBlocks, symbols } from './values'
import { setModules, asFunction, asModule, attached, breathing, bundled, emptyLibrary, goodModule, libraryText, makeItem, missingPieces, moduleOf, nameProblem, ownFunctions, parseLibrary, placeInCode, put, pythonName, readModules, renamed, takeFunction, usedModules } from './library'
import { inspect } from './python'
import { setPlatform } from './platform'

initBlocks()
afterEach(() => { setPlatform('pico'); setModules(undefined, emptyLibrary); vi.unstubAllGlobals() })
const lamp = `from machine import Pin, PWM
from time import sleep_ms
import random
lampa = Pin(15, Pin.OUT)
zvuk = PWM(Pin(4))
pocet = 3
HESLO = "tajne"
def pauza():
    sleep_ms(200)
def blikni(kolikrat, jak=1):
    for i in range(kolikrat):
        lampa.on()
        pauza()
        lampa.off()
        if i > pocet:
            blikni(1)
    return kolikrat
for x in range(3):
    pocet = pocet + x
    blikni(pocet)`

describe('funkce v knihovně', () => {
  it('vezme si jen to, co potřebuje', () => {
    const item = takeFunction(lamp, 'blikni')
    expect(item.args).toEqual(['kolikrat', 'jak'])
    expect(item.value).toBe(true)
    expect(item.needs.map(n => n.code)).toEqual(['from machine import Pin', 'from time import sleep_ms', 'lampa = Pin(15, Pin.OUT)', 'pocet = 3', 'def pauza():\n    sleep_ms(200)'])
    expect(ownFunctions(lamp).map(f => [f.name, f.value])).toEqual([['pauza', false], ['blikni', true]])
  })
  it('heslo do knihovny neuloží', () => {
    const item = takeFunction('HESLO = "tajne"\ndef f():\n    print(HESLO)', 'f')
    expect(item.needs[0].code).toBe('HESLO = ""')
  })
  it('co už program má, znovu nevkládá', () => {
    const item = makeItem(lamp, {}, 'function', 'blikni', 'blikni', '')
    const code = 'from machine import Pin\nlampa = Pin(2, Pin.OUT)\nprint(1)'
    const { fresh, shared } = missingPieces(item, code)
    expect(fresh.map(p => p.names[0])).toEqual(['sleep_ms', 'pocet', 'pauza'])
    expect(shared).toEqual(['lampa'])
    const next = placeInCode(item, code)
    expect(inspect(next.code).errors).toEqual([])
    expect(next.code.match(/lampa = /g)).toHaveLength(1)
    expect(next.code.endsWith('print(1)')).toBe(true)
    expect(() => placeInCode(item, next.code)).toThrow('už v programu je')
    expect(() => placeInCode(item, 'blikni = 3')).toThrow('patří něčemu jinému')
  })
  it('přejmenuje i volání sebe sama a hlídá obsazené názvy', () => {
    const item = makeItem(lamp, {}, 'function', 'blikni', 'zablikej', 'LED')
    expect(item.code).toContain('def zablikej(kolikrat')
    expect(item.code).toContain('zablikej(1)')
    expect(item.code).not.toContain('blikni')
    expect(() => renamed(item, 'lampa')).toThrow('Uvnitř funkce')
    expect(nameProblem('print', 'function')).toContain('něco znamená')
    expect(nameProblem('random', 'program')).toContain('něco znamená')
    expect(nameProblem('for', 'function')).toContain('slovo Pythonu')
    expect(pythonName('  Moje blikání č. 2 ')).toBe('Moje_blikani_c_2')
  })
  it('pozná, na které desce funkce funguje', () => {
    expect(makeItem(lamp, {}, 'function', 'blikni', 'blikni', '').platform).toBe('pico')
    expect(makeItem('from random import randint\ndef kostka():\n    return randint(1, 6)', {}, 'function', 'kostka', 'kostka', '').platform).toBeUndefined()
  })
})

describe('program jako modul', () => {
  it('příkazy čekají na zavolání a proměnné začínají pokaždé znovu', () => {
    const code = asModule(lamp, 'blikani')
    expect(inspect(code).errors).toEqual([])
    expect(code).toMatch(/^from machine/)
    const [top, body] = code.split('def blikani():\n')
    expect(top).toContain('lampa = Pin(15, Pin.OUT)')
    expect(body).toMatch(/^    global .*pocet/)
    expect(body).toContain('    pocet = 3')
    expect(body).not.toContain('Pin(')
    expect(body).toContain('    for x in range(3):\n        pocet = pocet + x')
  })
  it('zachová víceřádkový text, poznámky a středníky', () => {
    const code = asModule('# Úvod\ntext = """a\n  b\nc"""\nprint(text); x = 1\nif __name__ == "__main__":\n    print(x)', 'p')
    expect(inspect(code).errors).toEqual([])
    expect(code.match(/text = """a\n {2}b\nc"""/g)).toHaveLength(2)
    expect(code).toContain('if True:')
    expect(asModule('def f():\n    pass', 'p')).toMatch(/def p\(\):\n {4}pass\n$/)
  })
  it('výsledek volání se nečte už při importu', () => {
    const code = asModule('from time import ticks_ms\nstart = ticks_ms()\nprint(start)', 'stopky')
    expect(code.split('def stopky')[0]).not.toContain('start')
  })
  it('odmítne název, který už program používá uvnitř', () => {
    expect(() => makeItem(lamp, {}, 'program', '', 'blikni', '')).toThrow('Uvnitř programu')
    expect(() => makeItem(lamp, {}, 'program', '', 'time', '')).toThrow('něco znamená')
  })
  it('připojí se k projektu podle importu i s programy uvnitř', () => {
    const inner = makeItem('print("a")', {}, 'program', '', 'prvni', '')
    const first = put(emptyLibrary, inner), code = 'from prvni import prvni\nprvni()'
    const modules = attached(code, undefined, first)!
    expect(Object.keys(modules)).toEqual(['prvni'])
    const outer = put(first, makeItem(code, modules, 'program', '', 'druhy', ''))
    const all = attached('import druhy\ndruhy.druhy()', undefined, { ...outer, items: outer.items.slice(1) })!
    expect(Object.keys(all).sort()).toEqual(['druhy', 'prvni'])
    expect(Object.keys(usedModules(code, all))).toEqual(['prvni'])
    // The copy in the project wins over a newer library.
    expect(attached(code, { prvni: 'x = 1' }, first)).toEqual({ prvni: 'x = 1' })
  })
  it('v simulaci dává smyčkám nadechnout a neposune řádky', () => {
    const code = breathing('def a():\n    while True:  # stále\n        while x and y: pass\n')
    expect(code).toBe('def a():\n    while _pie_tick() or (True):  # stále\n        while _pie_tick() or (x and y): pass\n')
  })
  it('pro Raspberry Pi vznikne jeden soubor se stejnými řádky', () => {
    const code = '# první\nfrom prvni import prvni\nprvni()', next = bundled(code, { prvni: 'def prvni():\n    print("ř")' })
    expect(next.split('\n')).toHaveLength(3)
    expect(next.split('\n')[2]).toBe('prvni()')
    expect(inspect(next).errors).toEqual([])
    expect(bundled(code, {})).toBe(code)
  })
})

describe('uložení', () => {
  it('soubor s knihovnou se vrátí stejný a poškozený neprojde', () => {
    const library = put(put(emptyLibrary, makeItem(lamp, {}, 'function', 'blikni', 'blikni', 'LED')), makeItem(lamp, {}, 'program', '', 'hra', 'Hry'))
    expect(parseLibrary(libraryText(library))).toEqual(library)
    expect(library.categories).toEqual(['LED', 'Hry'])
    expect(() => parseLibrary('{"format":1}')).toThrow('Mojí knihovnou')
    expect(() => parseLibrary(JSON.stringify({ format: 1, type: 'library', categories: [], items: [{ kind: 'program', name: 'main', code: '' }] }))).toThrow('poškozený')
  })
  it('stejný název na stejné desce nahradí starší podobu', () => {
    const one = put(emptyLibrary, makeItem(lamp, {}, 'function', 'pauza', 'pauza', ''))
    const two = put(one, { ...makeItem(lamp.replace('200', '900'), {}, 'function', 'pauza', 'pauza', 'Čas') })
    expect(two.items).toHaveLength(1)
    expect(two.items[0]).toMatchObject({ id: one.items[0].id, category: 'Čas' })
    expect(two.items[0].code).toContain('900')
  })
  it('projekt nemůže přinést soubor, který by přepsal main.py nebo knihovnu', () => {
    for (const name of ['main', 'boot', 'time', 'pie_kit', '../x', '_pie_time']) {
      expect(goodModule(name)).toBe(false)
      expect(() => readModules({ [name]: '' })).toThrow('neplatný')
    }
    expect(readModules({ blikani: 'x = 1' })).toEqual({ blikani: 'x = 1' })
    expect(readModules(undefined)).toBeUndefined()
  })
})

describe('bloky a deska', () => {
  const build = (code: string) => {
    const w = new B.Workspace() as B.WorkspaceSvg
    return { w, main: restore(w, { code }).main }
  }
  it('funkce se vloží do správných částí programu', () => {
    const item = makeItem(lamp, {}, 'function', 'blikni', 'blikni', ''), { w, main } = build('from machine import PWM\nprint(1)')
    const { fresh } = missingPieces(item, compile(w, main).code)
    addPieces(w, main, [...fresh, { kind: 'function', names: ['blikni'], code: item.code }])
    const { code } = compile(w, main)
    expect(code).toContain('from machine import Pin, PWM')
    expect(main.getInputTargetBlock('part1')!.type).toBe('pi_led')
    expect(main.getInputTargetBlock('part2')!.getFieldValue('f0')).toBe('pocet')
    expect(main.getInputTargetBlock('part3')!.type).toBe('pi_def')
    expect(code).toContain(item.code)
    expect(code.endsWith('print(1)')).toBe(true)
    expect(inspect(code).errors).toEqual([])
    w.dispose()
  })
  it('součástka závislá na proměnné zůstane pod ní', () => {
    const item = makeItem('from machine import Pin\ncislo = 5\nled = Pin(cislo, Pin.OUT)\ndef f():\n    led.on()', {}, 'function', 'f', 'f', ''), { w, main } = build('print(1)')
    addPieces(w, main, [...missingPieces(item, '').fresh, { kind: 'function', names: ['f'], code: item.code }])
    const { code } = compile(w, main)
    expect(code.indexOf('cislo = 5')).toBeGreaterThan(-1)
    expect(code.indexOf('led = Pin')).toBeGreaterThan(code.indexOf('cislo = 5'))
    w.dispose()
  })
  it('volání programu z knihovny je blok i po změně Pythonu', () => {
    const modules = moduleOf(makeItem(lamp, {}, 'program', '', 'hra', ''))
    setModules(modules, emptyLibrary)
    const code = 'from hra import hra, blikni\nhra()\nblikni(2, 3)', { w, main } = build(code)
    const names = symbols(w)
    expect(names.get('hra')).toMatchObject({ id: 'def', args: [] })
    expect(names.get('blikni')!.args).toEqual(['kolikrat', 'jak'])
    expect(w.getBlocksByType('pi_value', false).filter(b => (b as any).shape?.op === 'call')).toHaveLength(2)
    const result = compile(w, main)
    expect(result.code).toBe(code)
    expect(result.issues).toEqual([])
    const layout = { ...B.serialization.workspaces.save(w), version: 2, lines: result.mapping }
    expect(reconcile(layout, code, code + '\nhra()')?.draftBase).toBeUndefined()
    w.dispose()
  })
  it('chyba uvnitř programu z knihovny ukáže na jeho volání', () => {
    setModules({ hra: 'def hra():\n    print(1/0)' }, emptyLibrary)
    const info = failureInfo('Traceback (most recent call last):\n  File "main.py", line 2, in <module>\n  File "hra.py", line 2, in hra\nZeroDivisionError: divide by zero', 'from hra import hra\nhra()')
    expect(info.line).toBe(2)
    expect(info.help).toContain('uvnitř programu hra')
  })
  it('na Pico se nahraje jen chybějící nebo změněný soubor a přepsání se potvrzuje', async () => {
    const pico = new Pico(() => {}, () => {}), files = new Map([['stejny.py', 'x = 1'], ['jiny.py', 'x = 2']]), sent: string[] = [], raw: string[] = []
    pico.files = async () => [...files.keys()]
    pico.read = async name => new TextEncoder().encode(files.get(name)!)
    pico.upload = async name => { sent.push(name) }
    pico.raw = async code => { raw.push(code); return '' }
    const confirm = vi.fn(() => true)
    vi.stubGlobal('confirm', confirm)
    await pico.modules({ stejny: 'x = 1', jiny: 'x = 3', novy: 'x = 4' })
    expect(sent).toEqual(['jiny.py', 'novy.py'])
    expect(confirm).toHaveBeenCalledTimes(1)
    expect(raw[0]).toContain('del sys.modules')
    confirm.mockReturnValue(false)
    await expect(pico.modules({ jiny: 'x = 3' })).rejects.toThrow('zrušeno')
  })
})

describe('program mezi funkcemi a ve vlákně', () => {
  const ride = 'from picarx import Picarx\nfrom time import sleep\nauto = Picarx()\nkolik = 0\ndef krok():\n    sleep(0.1)\nwhile True:\n    kolik = kolik + 1\n    krok()'
  it('z programu udělá funkci s tím, co potřebuje', () => {
    setPlatform('picar')
    const item = makeItem(ride, {}, 'program', '', 'jizda', ''), fn = asFunction(item)
    expect(fn).toMatchObject({ kind: 'function', name: 'jizda', args: [] })
    expect(fn.code).toMatch(/^def jizda\(\):[^]*    krok\(\)$/)
    expect(fn.needs.flatMap(n => n.names)).toEqual(['sleep', 'kolik', 'krok'])
    expect(missingPieces(fn, 'def krok():\n    print(1)').clash).toEqual(['krok'])
    expect(missingPieces(fn, 'def krok():\n    sleep(0.1)').clash).toEqual([])
    const next = [...fn.needs.map(n => n.code), fn.code].join('\n')
    expect(inspect(next).errors).toEqual([])
  })
  it('souběžná podoba neposune řádky programu', () => {
    const code = asModule(ride, 'jizda'), next = simulated('jizda', code, true)
    expect(simulated('jizda', code, false)).toBe(breathing(code))
    expect(next.startsWith(breathing(code).trimEnd())).toBe(true)
    expect(next).toContain('_pie_twins[jizda] = _t_jizda')
    expect(next).toContain('_pie_twins[krok] = _t_krok')
    expect(inspect(next).errors).toEqual([])
  })
  it('nová funkce přijde za skupiny propojené šipkou a šipku nezruší', () => {
    const w = new B.Workspace() as B.WorkspaceSvg
    const { main } = restore(w, { code: 'def a():\n    pass\ndef b():\n    pass\nprint(1)' })
    const first = main.getInputTargetBlock('part3') as B.BlockSvg, second = first.getNextBlock() as B.BlockSvg
    second.previousConnection!.disconnect()
    setArea(second, 3)
    expect(join(w, first, 'next', second)).toBe('')
    addPieces(w, main, [{ kind: 'function', names: ['c'], code: 'def c():\n    pass' }])
    expect(compile(w, main).code).toBe('def a():\n    pass\ndef b():\n    pass\ndef c():\n    pass\nprint(1)')
    expect(second.getNextBlock()?.getFieldValue('f0')).toBe('c')
    w.dispose()
  })
})
