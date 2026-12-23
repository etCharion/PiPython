import { describe, it, expect } from 'vitest'
import * as B from 'blockly/core'
import { example, analyze } from './model'
import { matchLine, checks, imports, traced, eventsGroup } from './python'
import { initBlocks, state, codeOf, palette, symbols } from './values'
import { compile } from './flow'

initBlocks()
function scene() {
  const w = new B.Workspace() as B.WorkspaceSvg
  const main = w.newBlock('pi_main')
  let last = main
  function add(line: string, parent?: B.Block, previous?: B.Block) {
    const {id,fields} = matchLine(line)
    const b = B.serialization.blocks.append(state(id,fields),w) as B.BlockSvg
    if (previous) previous.nextConnection!.connect(b.previousConnection!)
    else if (parent) parent.getInput('body')!.connection!.connect(b.previousConnection!)
    else {
      last.nextConnection!.connect(b.previousConnection!)
      last = b
    }
    return b
  }
  return { w, add, build: () => compile(w, main) }
}
describe('Události a úlohy', () => {
  it('ověří zapojení, importy a sestavení ukázky po řádcích', () => {
    const {code,circuit} = example(11)
    expect(analyze(circuit,code).errors).toEqual([])
    expect(imports(code)).toEqual([])
    expect(checks(traced(code).code)).toEqual([])
    const {add,build} = scene()
    let task: B.Block | undefined
    let tail: B.Block | undefined
    for (const line of code.split('\n')) {
      const current = add(line.trim(), line.startsWith(' ') ? task : undefined, line.startsWith(' ') ? tail : undefined)
      if (line.startsWith('async def')) task = current
      tail = line.startsWith(' ') ? current : undefined
      expect(codeOf(current)).toBe(line.trim())
    }
    expect(build().issues).toEqual([])
    expect(build().code).toBe(code)
  })
  it.each(['t, h = await trida.measure_async()', 'luxy = await svetlo.lux_async()', 'await async_sleep_ms(0)'])('zachová %s po uložení', line => {
    const {w,add} = scene()
    const block = add(line)
    const saved = B.serialization.blocks.save(block)!
    expect(codeOf(B.serialization.blocks.append(saved,w))).toBe(line)
  })
  it('nabídne pojmenované vstupy a vloží importy', () => {
    const {add,w,build} = scene()
    add('vstup = Pin(1, Pin.IN, Pin.PULL_UP)')
    const task = add('async def pozdrav():')
    add('await async_sleep_ms(20)',task)
    const options = palette('Další Python › Události a úlohy','',symbols(w))
    const press = options.find(x => x.type === 'pi_on_press')
    expect(press.fields).toMatchObject({f0:'vstup', f1:'pozdrav', f2:'0'})
    add('on_press(vstup, pozdrav, 0)')
    add('run_events()')
    expect(build().pre).toEqual(['from machine import Pin','from pie_events import on_press, run_events','from asyncio import sleep_ms as async_sleep_ms'])
    expect(build().issues).toEqual([])
  })
  it('odmítne await mimo úlohu, nulový interval a neznámou úlohu', () => {
    const {add,build} = scene()
    add('await async_sleep_ms(100)')
    add('every(0, nic)')
    const errors = build().issues.join(' ')
    expect(errors).toMatch(/dovnitř/)
    expect(errors).toMatch(/alespoň 1/)
    expect(errors).toContain('nic')
    expect(errors).toContain('spusť události')
  })
  it('vyžaduje správnou polaritu a čekání uvnitř nekonečné smyčky', () => {
    const {add,build} = scene()
    add('tl = Pin(1, Pin.IN, Pin.PULL_DOWN)')
    const task = add('async def test():')
    const loop = add('while True:', task)
    add('print(1)', loop)
    add('on_release(tl, test, 0)')
    add('run_events()')
    expect(build().issues.join()).toMatch(/PULL_DOWN/)
    expect(build().issues.join()).toMatch(/nekonečné/)
  })
})
