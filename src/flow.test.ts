import { describe, it, expect } from 'vitest'
import * as B from 'blockly/core'
import { compile, join } from './flow'
import { initBlocks, codeOf, state, symbols, palette, kind } from './values'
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
    block('x = 0')
    block('ceny = {"a": 42}')
    const idx = symbols(w)
    expect(idx.get('ceny')?.id).toBe('dict')
    expect(idx.get('x')?.id).toBe('set')
    const calls = palette('Vlastní', '', idx)
    expect(calls.map((x) => x.extraState.output)).toEqual([true, false])
  })
  it('vypíše uživatelský název místo výchozího', () => {
    const { block } = scene()
    expect(codeOf(block('majak.toggle()'))).toBe('majak.toggle()')
    expect(codeOf(block('from time import sleep_ms'))).toBe('from time import sleep_ms')
  })
})
