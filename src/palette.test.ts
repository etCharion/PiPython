import { describeBlock } from './BlockHelp'
import { describe, expect, it } from 'vitest'
import * as B from 'blockly/core'
import { inspect, matchLine } from './python'
import { removalOptions } from './shapes'
import { categories, codeOf, initBlocks, palette, state, symbols } from './values'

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
    const entry = palette('Ovládání komponent', '', symbols(w)).find(block => block.type === 'pi_toggle')
    const command = append(entry)
    const field = command.getField('f0') as B.FieldDropdown
    expect(field.getValue()).toBe('')
    expect(field.getOptions(false).map(([, value]) => value)).toEqual(['', 'kontrolka', 'podsviceni', '__custom__'])
    const missing = new Set<string>()
    expect(codeOf(command, missing)).toBe('___.toggle()')
    expect(missing.has(command.id)).toBe(true)
    const read = append(palette('Čtení komponent', '', symbols(w)).find(block => block.extraState?.name === 'read_u16'))
    expect(codeOf(read)).toBe('___.read_u16()')
    w.dispose()
  })
})

it('pro každý blok nabídne vysvětlení a syntakticky platný příklad Pythonu',()=>{
  const {w,append} = scene()
  for (const [group] of categories) {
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
