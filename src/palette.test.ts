import { describeBlock } from './BlockHelp'
import { describe, expect, it } from 'vitest'
import * as B from 'blockly/core'
import { inspect, matchLine } from './python'
import { removalOptions } from './shapes'
import { activeCategories, codeOf, initBlocks, palette, state, symbols } from './values'

initBlocks()

function scene() {
  const w = new B.Workspace()
  const append = (data: any) => B.serialization.blocks.append(data, w)
  const fromPython = (line: string) => {
    const { id, fields } = matchLine(line)
    return append(state(id, fields))
  }
  return { w, append, fromPython }
}

it('filtruje stejné příkazy v podkategoriích, hlavních skupinách a vyhledávání', () => {
  const {w, fromPython} = scene()
  fromPython('lampa = Pin(4, Pin.OUT)')
  const idx = symbols(w)
  const types = (g, q = '', hidden = new Set<string>(), available?: string) =>
    palette(g, q, idx, hidden, available).map(x => x.type)
  for (const g of ['Ovládání › LED', 'Ovládání']) {
    expect(types(g, '', new Set(), 'from machine import Pin')).toContain('pi_toggle')
    expect(types(g, '', new Set(['led']))).not.toContain('pi_toggle')
  }
  expect(types('', 'toggle', new Set(['led']))).not.toContain('pi_toggle')
  expect(types('Čas', '', new Set(), '')).not.toContain('pi_ms')
  expect(types('Čas', '', new Set(), 'from time import sleep_ms')).toContain('pi_ms')
  expect(types('Čtení', '', new Set(), 'from machine import ADC')).not.toContain('pi_analog')
  expect(types('Čtení › Prostředí')).toContain('pi_sense_pressure')
  expect(types('Čtení › Vzdálenost a pohyb')).not.toContain('pi_sense_lux')
  expect(types('', 'finally')).toEqual(['pi_try'])
  w.dispose()
})

describe('Smyčky z jedné nabídky', () => {
  it('vytvoří rozbalení tří názvů a uchová upravenou smyčku po exportu', () => {
    const { w, append, fromPython } = scene()
    const b = fromPython('for nota, delka, hlasitost in melodie:')
    expect(b.type).toBe('pi_for')
    expect(codeOf(b)).toBe('for nota, delka, hlasitost in melodie:')
    expect(symbols(w).has('hlasitost')).toBe(true)
    removalOptions(b)[1].callback()
    expect(codeOf(b)).toBe('for nota, hlasitost in melodie:')
    expect(codeOf(append(B.serialization.blocks.save(b)))).toBe(codeOf(b))
    w.dispose()
  })

  it('načte původní uloženou dvojici a převede nové rozsahy s krokem', () => {
    const { w, append, fromPython } = scene()
    const legacy = append({
      type: 'pi_pairs',
      fields: { f0: 'a', f1: 'b' },
      inputs: { f2: { shadow: { type: 'pi_slotAny', fields: { v: 'xs' } } } },
    })
    expect(codeOf(legacy)).toBe('for a, b in xs:')
    removalOptions(legacy)[0].callback()
    expect(codeOf(legacy)).toBe('for b in xs:')
    const range = fromPython('for i in range(2, 9, 3):')
    expect(range.type).toBe('pi_range')
    expect(codeOf(append(B.serialization.blocks.save(range)))).toBe('for i in range(2, 9, 3):')
    removalOptions(range)[0].callback()
    expect(codeOf(range)).toBe('for i in range(2, 9):')
    removalOptions(range)[0].callback()
    expect(codeOf(range)).toBe('for i in range(9):')
    const visible = palette('Smyčky', '', symbols(w)).map(block => block.type)
    expect(visible).not.toContain('pi_rangeStep')
    expect(visible).not.toContain('pi_pairs')
    w.dispose()
  })
})

describe('Paleta bez předpokládaných součástek', () => {
  it('najde měření a PWM podle běžného použití', () => {
    const index = new Map()
    const search = (query: string) => palette('', query, index)
    expect(search('zvuk').map(block => block.type)).toContain('pi_pwm')
    expect(search('světlo měření').some(block => block.extraState?.name === 'read_u16')).toBe(true)
    expect(search('teplota').some(block => block.extraState?.name === 'temperature')).toBe(true)
  })

  it('při více vhodných součástkách žádnou nevybere a nabídne jen správný typ', () => {
    const { w, append, fromPython } = scene()
    fromPython('start = Pin(1, Pin.IN, Pin.PULL_UP)')
    fromPython('kontrolka = Pin(2, Pin.OUT)')
    fromPython('podsviceni = Pin(3, Pin.OUT)')
    const entry = palette('Ovládání', '', symbols(w)).find(block => block.type === 'pi_toggle')
    const command = append(entry)
    const field = command.getField('f0') as B.FieldDropdown
    expect(field.getValue()).toBe('')
    expect(field.getOptions(false).map(([, value]) => value)).toEqual(['', 'kontrolka', 'podsviceni', '__custom__'])
    const missing = new Set<string>()
    expect(codeOf(command, missing)).toBe('___.toggle()')
    expect(missing.has(command.id)).toBe(true)
    const read = append(palette('Čtení', '', symbols(w)).find(block => block.extraState?.name === 'read_u16'))
    expect(codeOf(read)).toBe('___.read_u16()')
    w.dispose()
  })
})

it('pro každý blok nabídne vysvětlení a syntakticky platný příklad Pythonu',()=>{
  const {w,append} = scene()
  for (const [group] of activeCategories()) {
    for (const data of palette(group, '', new Map())) {
      if (!data.type) continue
      const info = describeBlock(append(data))
      expect(info.help.trim(),data.type).toBeTruthy()
      expect(info.example,data.type).not.toContain('___')
      expect(inspect(info.example).errors,info.example).toEqual([])
    }
  }
  w.dispose()
})

describe('Výpis a převody', () => {
  it.each(['print(1)', 'print()', 'print(a, b)', 'print("x, y", str(int(float("2.5"))), sep=": ")', 'print(a, end="!")', 'print(a,b)'])('zachová %s', source => {
    const {w, append, fromPython} = scene()
    const block = fromPython(source)
    expect(codeOf(block)).toBe(source)
    expect(codeOf(append(B.serialization.blocks.save(block)))).toBe(source)
    w.dispose()
  })
  it('načte starý výpis, skryje oddělovač a při rozšíření ho obnoví', () => {
    const {w, append} = scene()
    const slot = (v: string) => ({shadow: {type: 'pi_slotAny', fields: {v}}})
    const block = append({
      type: 'pi_print', extraState: {op:'collection', name:'print', args:['']},
      inputs: {a0: slot('1'), separator: slot('"-"')},
    })
    expect(block.getInput('separator')?.isVisible()).toBe(false)
    expect(codeOf(block)).toBe('print(1)')
    block.loadExtraState!({op:'collection', name:'print', args:['','']})
    expect(block.getInput('separator')?.isVisible()).toBe(true)
    expect(codeOf(block)).toBe('print(1, ___, sep="-")')
    w.dispose()
  })
  it('po odebrání druhé položky odstraní oddělovač', () => {
    const {w, fromPython} = scene()
    const block = fromPython('print(a, b, sep="-")')
    expect(block.getInput('separator')).toBeTruthy()
    removalOptions(block)[1].callback()
    expect(block.getInput('separator')).toBeNull()
    expect(codeOf(block)).toBe('print(a)')
    w.dispose()
  })
  it.each(['int', 'str', 'float'])('najde %s v nabídce a načte z Pythonu', name => {
    const {w, fromPython, append} = scene()
    const item = palette('Vstup a výpis textu', '', symbols(w)).find(x => x.extraState?.name === name)
    expect(codeOf(append(item))).toBe(name + '(___)')
    const block = fromPython('x = ' + name + '(v)')
    expect(block.getInputTargetBlock('f1')?.saveExtraState?.()).toMatchObject({op:'builtin', name})
    expect(codeOf(block)).toBe('x = ' + name + '(v)')
    w.dispose()
  })
})

describe('Hledání a vyhodnocení skóre', () => {
  it.each(['vypis', 'vypiš', 'VYPIŠ'])('najde %s před zmínkou v nápovědě čidla', q => {
    expect(palette('',q,new Map())[0].type).toBe('pi_print')
  })
  it.each(['abs','len','sum','round','min','max'])('nabídne %s a zachová jeho argument', name => {
    const {w,fromPython,append}=scene()
    const first = palette('',name,new Map())[0]
    expect(first.extraState).toMatchObject({op:'builtin', name})
    expect(codeOf(append(first))).toBe(name+'(___)')
    const source = 'x = '+name+'(data)'
    const b = fromPython(source)
    expect(b.getInputTargetBlock('f1')?.saveExtraState?.()).toMatchObject({op:'builtin',name})
    expect(codeOf(append(B.serialization.blocks.save(b)))).toBe(source)
    w.dispose()
  })
})
