import {reconcile} from './reconcile'
import { freeOffset } from './regions'
import { describe, it, expect } from 'vitest'
import * as B from 'blockly/core'
import { compile, areaOf, join, groupError, restore, setArea } from './flow'
import { initBlocks, codeOf, state, symbols, visibleNames, palette, kind, importRemovalOptions } from './values'
import { setupMain, removalOptions, updateArguments } from './shapes'
import { matchLine } from './python'
initBlocks()
function scene() {
  const w = new B.Workspace() as B.WorkspaceSvg
  const append = (data: any) => B.serialization.blocks.append(data, w) as B.BlockSvg
  const main = append({ type: 'pi_main' })
  const block = (s: string) => {
    const { id, fields } = matchLine(s)
    return append(state(id, fields))
  }
  const then = (a: B.Block, b: B.Block) => a.nextConnection!.connect(b.previousConnection!)
  return { w, main, append, block, then, build: () => compile(w, main) }
}
describe('Větve výjimek', () => {
  it.each([
    'try:\n    print(1)\nexcept:\n    print(2)\nfinally:\n    print(3)\nprint(4)',
    'try:\n    try:\n        print(1)\n    finally:\n        print(2)\nexcept:\n    print(3)',
    'try:\n    print(1)\nexcept ValueError as e:\n    print(e)\nfinally:\n    print(3)',
  ])('obnoví zdroj i rozložení %s', code => {
    const w = new B.Workspace() as B.WorkspaceSvg
    const { main } = restore(w, { code })
    expect(compile(w, main).code).toBe(code)
    if (!code.includes('ValueError')) {
      expect(w.getBlocksByType('pi_except', false)).toHaveLength(0)
      expect(w.getBlocksByType('pi_finally', false)).toHaveLength(0)
    }
    const layout = { ...B.serialization.workspaces.save(w), version: 2 }
    w.clear()
    expect(compile(w, restore(w, { code, layout }).main).code).toBe(code)
    w.dispose()
  })
  it('odloží tělo odebrané větve a upozorní na neúplné try', () => {
    const w = new B.Workspace() as B.WorkspaceSvg
    const { main } = restore(w, { code: 'try:\n    print(1)\nexcept:\n    print(2)' })
    const b = w.getBlocksByType('pi_try', false)[0]
    removalOptions(b)[0].callback()
    expect(compile(w, main).issues.join()).toContain('except')
    expect(w.getTopBlocks(false).some(x => codeOf(x) === 'print(2)')).toBe(true)
    w.dispose()
  })
})
describe('Úprava vstupů', () => {
  it('rozdělí import s aliasem a obnoví všechny položky ze serializace', () => {
    const {append, block} = scene()
    const source = 'from machine import Pin as GPIO, PWM, Timer'
    const imported = block(source)
    expect(imported.getFieldValue('f1')).toBe('Pin as GPIO')
    expect(imported.getFieldValue('member1')).toBe('PWM')
    expect(imported.getFieldValue('member2')).toBe('Timer')
    expect(codeOf(append(B.serialization.blocks.save(imported)))).toBe(source)
    importRemovalOptions(imported)[1].callback()
    expect(codeOf(imported)).toBe('from machine import Pin as GPIO, Timer')
  })
  it('rozdělí kombinaci uloženou v původním poli importu', () => {
    const legacy = scene().append({ type: 'pi_import', fields: { f0: 'wifi_config', f1: 'SSID, PASSWORD' } })
    expect(legacy.getFieldValue('f1')).toBe('SSID')
    expect(legacy.getFieldValue('member1')).toBe('PASSWORD')
    expect(codeOf(legacy)).toBe('from wifi_config import SSID, PASSWORD')
    const dropdown = legacy.getField('f1') as B.FieldDropdown
    expect(dropdown.getOptions(false).map(([,value]) => value)).toEqual(['SSID','PASSWORD','__custom__'])
  })
  it.each([
    ['seznam = [1, 2, 3]', 'seznam = [1, 3]'],
    ['seznam = [1, foo(x), 3]', 'seznam = [1, 3]'],
    ['seznam = [1, 2, foo(x)]', 'seznam = [1, foo(x)]'],
    ['a = {"a": 1, "b": 2, "c": 3}', 'a = {"a": 1, "c": 3}'],
  ])('odebere prostřední prvek z %s', (source, expected) => {
    const {w, block} = scene()
    const b = block(source)
    removalOptions(b)[1].callback()
    expect(codeOf(b)).toBe(expected)
    if (source.includes('foo(x),')) expect(w.getTopBlocks(false).some(x => codeOf(x) === 'foo(x)')).toBe(true)
  })
  it('přesune následující větev i její tělo a nechá prvotní příkaz stranou', () => {
    const {append, block, main, then, build} = scene()
    const t = append({ ...state('if', ['0']), extraState: {terms:[0,0,1], otherwise:true},
      inputs: { ...state('if', ['0']).inputs, elif1: state('if',['True']).inputs.f0,
        elif2: state('if',['2']).inputs.f0, term2_1:state('if',['1']).inputs.f0 },
      fields: {op2_1:'or'} })
    then(main,t)
    const first = block('print(1)')
    t.getInput('elifBody1')!.connection!.connect(first.previousConnection!)
    t.getInput('elifBody2')!.connection!.connect(block('print(2)').previousConnection!)
    removalOptions(t)[0].callback()
    expect(first.getParent()).toBeNull()
    expect(build().code).toBe('if 0:\n    pass\nelif 2 or 1:\n    print(2)\nelse:\n    pass')
  })
  it.each(['for i in range(5, 0, -1):','for a, b in dvojice:', 'b.duty_u16(round((50) * 65535 / 100))',
    'd.numbers(10, 15)', 'd.scroll("Text", delay=250)', 'd.write([63], 1)', 'sleep(0.1)'])('obnoví %s', line => {
    expect(codeOf(scene().block(line))).toBe(line)
  })
  it.each(['for i in range(1, 10, 0):', 'a = choice([])', 'ceny = {"x": 1, "x": 2}', 'hod = randint(4, 2)'])('zachytí chybu v %s', line => {
    const {block, main, then, build} = scene()
    then(main, block(line))
    expect(build().issues.length).toBeGreaterThan(0)
  })
  it('po změně parametrů přenese hodnoty podle jmen a odloží zrušený blok', () => {
    const {w, block, append} = scene()
    block('def prevod(a, b, c):')
    const entry = palette('Funkce › Moje funkce', '', symbols(w))[0]
    entry.inputs.a0 = state('print', ['10']).inputs.a0
    entry.inputs.a1 = state('print', ['foo(x)']).inputs.a0
    entry.inputs.a2 = state('print', ['20']).inputs.a0
    const call = append(entry)
    updateArguments(call, ['c', 'a'])
    expect(codeOf(call)).toBe('prevod(20, 10)')
    expect(w.getTopBlocks(false).some(x => codeOf(x) === 'foo(x)')).toBe(true)
    updateArguments(call, ['c', 'a', 'd'])
    expect(codeOf(call)).toBe('prevod(20, 10, ___)')
  })
  it('přepne jednotky a import', () => {
    const {block, main, then, build} = scene()
    const b = block('sleep_ms(1)')
    then(main, b)
    b.setFieldValue('sec', 'unit')
    expect(build().code).toBe('from time import sleep\nsleep(1)')
  })
  it('vytvoří všechny bloky z nabídky včetně vícenásobného výpisu', () => {
    const {w,append} = scene()
    for (const g of ['Matematika','Čas','Proměnné a seznamy','Vstup a výpis textu','Podmínky','Ovládání › Displeje','Smyčky','Ovládání']) {
      const blocks = palette(g, '', symbols(w)).filter(x => x.type).map(x => codeOf(append(x)))
      if (g === 'Vstup a výpis textu') expect(blocks).toContain('print(___)')
      if (g === 'Matematika') expect(blocks).toContain('uniform(___, ___)')
      if (g === 'Proměnné a seznamy') expect(blocks).toContain('(___).get(___, ___)')
    }
  })
})
describe('main, skupiny a šipky', () => {
  it('nezahrne nepřipojený příkaz ani jeho import', () => {
    const { block, main, build, w } = scene()
    const a = block('sleep_ms(30)')
    expect(main.isDeletable()).toBe(false)
    expect(build().code).toBe('')
    expect(join(w, main, 'next', a)).toBe('')
    expect(build().code).toBe('from time import sleep_ms\nsleep_ms(30)')
    expect(join(w, main, 'next', null)).toBe('')
    expect(build().code).toBe('')
  })
  it('omezuje šipky pro importy, připojení komponent a funkce', () => {
    const {append, block, w} = scene()
    const main = append({ type: 'pi_main', extraState: { sections: true } })
    const library = block('from machine import Pin')
    const pin = block('led = Pin(0, Pin.OUT)')
    const print = block('print(1)')
    const fn = block('def f():')
    const nested = block('def g():')
    expect(join(w,main,'next',library)).toContain('Importy knihoven')
    expect(join(w,main,'next',pin)).toContain('Připojení komponent')
    expect(join(w,print,'next',fn)).toContain('Funkce')
    expect(join(w,main,'functions',fn)).toBe('')
    expect(join(w,fn,'next',print)).toContain('Funkce')
    expect(join(w,fn,'yes',nested)).toContain('Funkce')
    expect(join(w,fn,'yes',print)).toBe('')
    expect(compile(w, main).code).toBe('def f():\n    print(1)')
    const shared = block('global stav')
    expect(groupError(shared,2,[])).toContain('na začátek funkce')
    expect(groupError(shared,4,[])).toBe('')
  })
  it('po obnově zachová příslušnost volné definice k části a pořadí podle šipek', () => {
    const w = new B.Workspace() as B.WorkspaceSvg
    const { main } = restore(w, { code: '' })
    const add = (name:string) => B.serialization.blocks.append(state('def', [name,'']),w) as B.BlockSvg
    const first = add('f'), second = add('g'), spare = add('h')
    setArea(first,3)
    setArea(second,3)
    setArea(spare,3)
    expect(join(w,main,'functions',second)).toBe('')
    expect(join(w,second,'next',first)).toBe('')
    const expected = 'def g():\n    pass\ndef f():\n    pass'
    expect(compile(w,main).code).toBe(expected)
    const layout = { ...B.serialization.workspaces.save(w), version: 2 }
    w.clear()
    const loaded = restore(w, { code: expected, layout })
    expect(compile(w,loaded.main).code).toBe(expected)
    expect(areaOf(w.getBlockById(spare.id)!)).toBe(3)
  })
  it('nepřesune importy a definice z nepravidelného Pythonu před předchozí příkazy', () => {
    const w = new B.Workspace() as B.WorkspaceSvg
    const code = 'print(1)\nfrom time import sleep\ndef f():\n    sleep(1)'
    const { main } = restore(w, { code })
    expect(compile(w,main).code).toBe(code)
  })
  it('rozvětví if a vrátí se ke společnému pokračování', () => {
    const { main, block, then, w, build } = scene()
    const test = block('if x == 0:'),
      a = block('print(1)'),
      b = block('print(2)'),
      end = block('print(3)')
    then(main, test)
    then(test, end)
    expect(join(w, test, 'yes', a)).toBe('')
    expect(join(w, test, 'no', b)).toBe('')
    expect(build().code).toBe('if x == 0:\n    print(1)\nelse:\n    print(2)\nprint(3)')
    expect(join(w, test, 'next', a)).not.toBe('')
  })
  it('nedovolí zpětnou šipku', () => {
    const { block, w } = scene(),
      a = block('print(1)'),
      b = block('print(2)')
    join(w, a, 'next', b)
    expect(join(w, b, 'next', a)).toContain('cyklus')
  })
  it('nepropustí nevyplněný vstup', () => {
    const { main, then, build, append } = scene()
    const empty = append(state('ms', ['']))
    expect(build().issues).toEqual([])
    then(main, empty)
    expect(build().issues).toHaveLength(1)
  })
})
describe('vnořené výrazy', () => {
  it('má skutečné vstupy pro vlastní funkci i měření', () => {
    const { block } = scene(),
      src = 'vyska = prepocet(svetlo.read_u16(), 200, 2000)'
    const b = block(src),
      call = b.getInputTargetBlock('f1')!
    expect(kind(call)).toBe('value')
    expect(call.getInputTargetBlock('a0')!.getFieldValue('name')).toBe('svetlo')
    expect(codeOf(b)).toBe(src)
  })
  it('nabídne obě varianty funkce a rozliší proměnné a slovník', () => {
    const { block, w } = scene()
    block('def prevod(x, y):')
    block('hodnoty = [1, 2]')
    block('x = 0')
    block('ceny = {"a": 42}')
    const idx = symbols(w)
    expect(idx.get('ceny')?.id).toBe('dict')
    expect(idx.get('x')?.id).toBe('set')
    expect(palette('Proměnné a seznamy › Moje názvy', '', idx).map(x => x.extraState.name)).toEqual(['x', 'hodnoty', 'ceny'])
    const calls = palette('Funkce › Moje funkce', '', idx)
    expect(calls.map((x) => x.extraState.output)).toEqual([true, false])
  })
  it('vypíše uživatelský název místo výchozího', () => {
    const { block } = scene()
    expect(codeOf(block('majak.toggle()'))).toBe('majak.toggle()')
    expect(codeOf(block('from time import sleep_ms'))).toBe('from time import sleep_ms')
  })
})

describe('Skládání programu', () => {
  it('nabídne jediný blok pokud a čtení přesune do samostatné skupiny', () => {
    const { w } = scene()
    const find = (name: string) => palette(name, '', symbols(w))
    const conditions = find('Podmínky')
    expect(conditions.filter(x => x.type !== 'pi_value').map(x => x.type)).toEqual(['pi_if'])
    expect(conditions.filter(x => x.extraState?.op === 'boolean').map(x => x.extraState.name)).toEqual(['True', 'False'])
    expect(conditions.some(x => x.extraState?.op === 'method')).toBe(false)
    expect([...new Set(find('Čtení').filter(x => x.extraState?.op === 'method').map(x => x.extraState.name))].sort())
      .toEqual(['value', 'read_u16', 'scan', 'temperature', 'humidity', 'lux', 'pressure', 'air_temperature', 'air_humidity', 'accel_x', 'accel_y', 'accel_z', 'distance'].sort())
  })
  it('přijme digitální hodnotu v podmínce a zachová větve po obnově', () => {
    const { main, build, then, append, w, block } = scene()
    const t = append({
      ...state('if', ['start.value()']),
      extraState: { terms: [1, 0], otherwise: true },
      fields: { op0_1: 'or' },
      inputs: {
        ...state('if', ['start.value()']).inputs,
        term0_1: state('if', ['False']).inputs.f0,
        elif1: state('if', ['1']).inputs.f0,
      },
    })
    then(main, t)
    t.getInput('elifBody1')!.connection!.connect(block('print(1)').previousConnection!)
    then(t, block('print(2)'))
    expect(kind(t.getInputTargetBlock('f0')!)).toBe('value')
    const expected = 'if start.value() or False:\n    pass\nelif 1:\n    print(1)\nelse:\n    pass\nprint(2)'
    expect(build().code).toBe(expected)
    const saved = B.serialization.workspaces.save(w)
    w.clear()
    B.serialization.workspaces.load(saved, w)
    expect(compile(w, w.getBlocksByType('pi_main', false)[0] as B.BlockSvg).code).toBe(expected)
  })
  it.each(['a = []', 'ceny = {}', 'a = [1, 2, foo(x, y)]', 'a = {"a": 1, "b": [3, 5]}', 'a = [x for x in xs]', 'a = [1,2,3]'])('zachová %s', src => {
    const { block } = scene()
    expect(codeOf(block(src))).toBe(src)
  })
  it('projde všechny části main v pořadí a vynechá odloženou skupinu', () => {
    const { w, append, block } = scene()
    const main = append({ type: 'pi_main', extraState: { sections: true } })
    for (const [i, line] of ['from machine import Pin', 'led = Pin(0, Pin.OUT)', 'x = 0', 'def f():', 'led.value(True)'].entries())
      main.getInput('part' + i)!.connection!.connect(block(line).previousConnection!)
    block('print(99)')
    expect(compile(w, main).code).toBe('from machine import Pin\nled = Pin(0, Pin.OUT)\nx = 0\ndef f():\n    pass\nled.value(True)')
  })
})

describe('I²C přímo i na pojmenované sběrnici', () => {
  function program(...items: string[][]) {
    const {w,main,append,then,build} = scene()
    const blocks = items.map(([id,...args]) => append(state(id,args)))
    setupMain(main)
    main.getInput('part1')!.connection!.connect(blocks[0].previousConnection!)
    blocks.slice(1).forEach((b,i) => then(blocks[i],b))
    return {...build(), index:symbols(w)}
  }
  const light = ['direct_bh1750','svetlo','2','3']
  const bus = ['i2c','linka','1','2','3']
  it('sdílí piny a zachová typ pro čtení', () => {
    const p = program(light,['direct_sht31','klima','2','3'])
    expect(p.issues).toEqual([])
    expect(p.code.match(/I2C\(/g)).toHaveLength(1)
    expect(p.code).toContain('I2C(1, sda=Pin(2), scl=Pin(3)')
    expect(p.code).toContain('BH1750(_i2c1, 0x23)')
    expect(p.index.get('klima')?.id).toBe('sht31')
    const w = new B.Workspace() as B.WorkspaceSvg
    const {main} = restore(w,{code:p.code})
    expect(compile(w,main).code).toBe(p.code)
  })
  it('kombinuje oba způsoby i druhou adresu', () => {
    const p = program(bus,light,['device','druhe','BH1750','linka','0x5C'])
    expect(p.issues).toEqual([])
    expect(p.code).toContain('druhe = BH1750(linka, 0x5C)')
    expect(p.code).toContain('svetlo = BH1750(linka, 0x23)')
    expect(p.index.get('druhe')?.id).toBe('bh1750')
  })
  it('odhalí konflikty', () => {
    expect(program(light,['direct_bh1750','druhe','2','3']).issues.join()).toContain('už použitá')
    expect(program(['direct_sht31','klima','3','2']).issues.join()).toContain('Neplatné')
    expect(program(light,['direct_sht31','klima','6','7']).issues.join()).toContain('stejnou dvojici')
  })
})

it('zachová volné místo a odsune překryv za celou skupinu', () => {
  const box = {left:20,top:50,right:120,bottom:100}
  expect(freeOffset(box,[],44)).toEqual({x:0,y:0})
  expect(freeOffset(box,[box],44)).toEqual({x:0,y:74})
  expect(freeOffset(box,[box,{...box,top:124,bottom:300}],44)).toEqual({x:136,y:0})
})
it('nechá skupinu těsně vedle jiné a pod jejím širokým řádkem', () => {
  const wide = {left:20,top:50,right:400,bottom:100}, short = {left:20,top:100,right:120,bottom:150}
  expect(freeOffset({left:130,top:110,right:300,bottom:200},[wide,short],44)).toEqual({x:0,y:0})
  expect(freeOffset({left:130,top:90,right:300,bottom:200},[wide,short],44)).toEqual({x:0,y:34})
})

describe('Rozšířené výrazy',()=>{
  it.each([
    ['a = funkce(\n    12,\n    jas = 30,\n)', 'pi_value'],
    ['a = (1,)', 'pi_tuple'],
    ['a = (1, 2, 3)', 'pi_tuple'],
    ['a = [1,2,  3,]', 'pi_list'],
    ['a = {"x":1,  "y" : (2,3)}', 'pi_dict'],
    ['a = [\n    1,\n    2,\n]\nprint(a)', 'pi_list'],
    ['a = funkce(1, barva="red", jas=23)', 'pi_value'],
  ])('obnoví a znovu načte %s',(code,type)=>{
    const w=new B.Workspace() as B.WorkspaceSvg
    const {main}=restore(w,{code})
    expect(w.getBlocksByType(type,false).length).toBeGreaterThan(0)
    expect(compile(w,main).code).toBe(code)
    const layout={...B.serialization.workspaces.save(w),version:2}
    w.clear()
    expect(compile(w,restore(w,{code,layout}).main).code).toBe(code)
    w.dispose()
  })
})

it('rozliší lokální jména, parametry a global mezi funkcemi',()=>{
  const w=new B.Workspace() as B.WorkspaceSvg
  const code='def jedna(x):\n    a = [1]\n    return a\ndef druha(y):\n    global sdilena\n    sdilena = 1\n    a = {}\n    return a'
  const {main,mapping}=restore(w,{code})
  const names=symbols(w)
  expect(names.has('a')).toBe(false)
  expect(names.has('sdilena')).toBe(true)
  const first=visibleNames(names,w.getBlockById(mapping[3]))
  const second=visibleNames(names,w.getBlockById(mapping[8]))
  expect(first.get('a')?.id).toBe('list')
  expect(second.get('a')?.id).toBe('dict')
  expect(first.has('x')).toBe(true)
  expect(second.has('x')).toBe(false)
  expect(compile(w,main).code).toBe(code)
  w.dispose()
})

describe('Místní úpravy Pythonu',()=>{
  function fixture(){
    const {w,main,then,block,build}=scene()
    const first=block('print(1)'),second=block('print(2)'),parked=block('print(999)')
    first.moveBy(300,110)
    parked.moveBy(660,200)
    join(w,main,'next',first)
    then(first,second)
    const {mapping,code}=build()
    const layout={...B.serialization.workspaces.save(w),version:2,lines:mapping,spatial:true}
    const ids=[first.id,second.id,parked.id]
    w.dispose()
    return {layout,code,ids}
  }
  it.each(['print(15)\nprint(2)','print(1)\nprint(3)\nprint(2)','print(1)','print(1)\nprint(2)\nprint(3)'])('zachová odkaz, souřadnice a odložený příkaz při %s',next=>{
    const {layout,code,ids}=fixture()
    const result=reconcile(layout,code,next)
    expect(result.draftBase).toBeUndefined()
    const w=new B.Workspace() as B.WorkspaceSvg
    const {main}=restore(w,{code:next,layout:JSON.parse(JSON.stringify(result))})
    expect(compile(w,main).code).toBe(next)
    expect(result.lines[1]).toBe(ids[0])
    expect(w.getBlockById(ids[0])?.getRelativeToSurfaceXY().x).toBe(300)
    expect(w.getBlockById(ids[2])?.getRelativeToSurfaceXY().x).toBe(660)
    expect(codeOf(w.getBlockById(ids[2]))).toBe('print(999)')
    w.dispose()
  })
  it('uchová graf během syntaktické chyby, po načtení i po zrušení',()=>{
    const {layout,code,ids}=fixture()
    const draft=JSON.parse(JSON.stringify(reconcile(layout,code,'print(')))
    expect(draft.draftBase).toBe(code)
    expect(reconcile(draft,'print(',code)).toEqual(layout)
    const fixed=reconcile(draft,'print(','print(42)\nprint(2)')
    expect(fixed.draftBase).toBeUndefined()
    expect(fixed.lines[1]).toBe(ids[0])
    expect(reconcile(layout,code,'while True:\n    print(1)').draftBase).toBe(code)
  })
})

it('při úpravě podmínky i obsahu zachová šipky Ano a Ne',()=>{
  const {w,main,then,block,build}=scene()
  const condition=block('if x == 0:'),yes=block('print(1)'),no=block('print(2)')
  then(main,condition)
  join(w,condition,'yes',yes)
  join(w,condition,'no',no)
  const {mapping,code}=build()
  const layout={...B.serialization.workspaces.save(w),version:2,lines:mapping,spatial:true}
  const edited=code.replace('x == 0','x == 3').replace('print(2)','print(42)')
  const result=reconcile(layout,code,edited)
  expect(result.draftBase).toBeUndefined()
  expect(result.lines).toEqual(mapping)
  w.clear()
  const restored=restore(w,{code:edited,layout:result})
  expect(compile(w,restored.main).code).toBe(edited)
  w.dispose()
})
describe('Převod výrazů a ručního zápisu',()=>{
  it.each([
    'x = 5\nif 0 < x < 10:\n    print(x)',
    'if a == b == 1:\n    print(x)',
    'if not hotovo:\n    pass',
    'if (not (hotovo)):\n    pass',
    'if a == 1 and b == 2 or a == 3:\n    print(1)',
    'x = (a + b)[0]',
    'if x:\n  print(x)\n  print(2)',
    'if x:\n\tprint(x)',
    'while x:\n    print(x)\nelse:\n    print(1)',
    'for i in range(3):\n    print(i)\nelse:\n    print(1)',
    'for x in xs:\n    print(x)\nelse:\n    print(1)',
    'x = a + b * 2\n\nprint(x)\n',
    'x = a - b - c',
    'x = a ** b ** c',
    'x = -a ** b',
    'x = (a < b) < c',
    'x = 1; y = 2',
    'x = y = 0',
    'x=5\nif(x>1):\n    print(x)',
    'if x > 5:  # komentar\n    print("#")  # druhý',
    'if x:\n    print(1)\nelif y > 3:\n    print(2)\nelif z:\n    print(3)\nelse:\n    print(4)',
    'print(\n    1,\n    2\n)',
    'with open("x") as f:\n    data = [\n        1,\n        2\n    ]\nprint(data)',
    'with open("x") as f:\n\tdata = [\n\t\t1,\n\t\t2\n\t]\nprint(data)',
  ])('obnoví přesně i po uložení %s',code=>{
    const w=new B.Workspace() as B.WorkspaceSvg
    const {main}=restore(w,{code})
    expect(compile(w,main).code).toBe(code)
    if(code.includes('else:'))for(const t of ['pi_elif','pi_else'])expect(w.getBlocksByType(t,false)).toHaveLength(0)
    if(code.includes('not hotovo'))expect((w.getBlocksByType('pi_if',false)[0].getInputTargetBlock('f0') as any).shape.name).toBe('not')
    if(code.includes('x=5'))expect(w.getBlocksByType('pi_set',false)).toHaveLength(1)
    if(code.includes('y = 0')||code.includes(';'))expect(w.getBlocksByType('pi_raw',false)).toHaveLength(1)
    if(code.includes('# komentar'))expect(w.getBlocksByType('pi_if',false)).toHaveLength(1)
    const layout={...B.serialization.workspaces.save(w),version:2}
    w.clear()
    expect(compile(w,restore(w,{code,layout}).main).code).toBe(code)
    w.dispose()
  })
  it('závorkuje oba vstupy přepočtu',()=>{
    const {append,w}=scene()
    expect(codeOf(append(state('map',['v','a + b','100'])))).toBe('v = int((a + b) * 100 / 65535)')
    expect(matchLine('v = int(x * 100 / 65535)').id).toBe('map')
    w.dispose()
  })
  it.each(['print(x + 1)','\nprint(x)','    print(42)\nprint(x)','print(x)\n'])('synchronizuje %s',suffix=>{
    const w=new B.Workspace() as B.WorkspaceSvg
    const prefix='x = a + b * 2\nif x:\n    print(1)\n'
    const code=prefix+'print(x)'
    const {mapping}=restore(w,{code})
    const layout={...B.serialization.workspaces.save(w),version:2,lines:mapping}
    const result=reconcile(layout,code,prefix+suffix)
    expect(result.draftBase).toBeUndefined()
    w.dispose()
  })
})
