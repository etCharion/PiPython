import { describe, expect, it, vi } from 'vitest'
import * as B from 'blockly/core'
import { analyze, inputs, example } from './model'
import { controller, sensorGroup } from './sensors'
import { checks, imports, matchLine } from './python'
import { initBlocks, state, codeOf, symbols, palette } from './values'
import { Pico } from './device'
import { compile } from './flow'

initBlocks()
describe('Sběrnice I²C', () => {
  it('přijímá jen dvojice jednoho řadiče na vyvedených GPIO', () => {
    expect([controller(4,5),controller(2,3),controller(26,27),controller(4,9)]).toEqual([0,1,1,0])
    for (const [a,b] of [[5,4],[4,3],[24,25],[28,29]]) expect(controller(a,b)).toBe(-1)
  })
  it('sdílí vodiče, zachová nastavení a vyřadí kolidující adresy', () => {
    const {circuit,code} = example(9)
    const result = () => analyze(circuit,code)
    expect(result().errors).toEqual([])
    expect(inputs(result().links)).toMatchObject({'4:5:68':22,'4:5:68:rh':50,'4:5:35':350})
    circuit.parts.push({...circuit.parts[0], id:'3', pins:['D8','D9','D10','D11']})
    expect(result().errors.join()).toMatch(/Kolize/)
    expect(inputs(result().links)).toEqual({'4:5:35':350})
    circuit.parts[2].address = 69
    circuit.parts[2].humidity = 90
    expect(result().errors).toEqual([])
    expect(inputs(result().links)['4:5:69:rh']).toBe(90)
  })
  it('nezměří nic s prohozenými vodiči ani bez napájení', () => {
    const {circuit,code} = example(9)
    circuit.parts[0].pins = ['E8','E9','E11','E10']
    circuit.wires.splice(4,1)
    const {links,errors} = analyze(circuit,code)
    expect(errors.join()).toMatch(/SDA/)
    expect(errors.join()).toMatch(/3V3/)
    expect(inputs(links)).toEqual({})
  })
  it.each([9,10,12,13,14])('obnoví ukázku %i včetně vnořených měření', index => {
    const {code,circuit} = example(index)
    const w = new B.Workspace()
    expect(analyze(circuit,code).errors).toEqual([])
    expect(checks(code)).toEqual([])
    expect(imports(code)).toEqual([])
    for (const line of code.split('\n')) {
      const {id,fields} = matchLine(line.trim())
      const b = B.serialization.blocks.append(state(id,fields),w)
      expect(codeOf(b)).toBe(line.trim())
    }
    const items = palette('Čtení','',symbols(w)).filter(x=>x.type)
    expect(new Set(items.filter(x => x.extraState?.op === 'method').map(x => x.extraState.name)).size).toBe(13)
    for (const item of items) expect(codeOf(B.serialization.blocks.append(item,w))).toBeTruthy()
    w.dispose()
  })
  it('vygeneruje importy a zkontroluje definice', () => {
    const w = new B.Workspace() as B.WorkspaceSvg
    const main = w.newBlock('pi_main')
    let tail = main
    for (const line of ['bus = I2C(0, sda=Pin(4), scl=Pin(5), freq=100000)', 'trida = SHT31(bus, 0x44)', 'print(trida.temperature())']) {
      const {id,fields} = matchLine(line)
      const block = B.serialization.blocks.append(state(id,fields),w) as B.BlockSvg
      tail.nextConnection!.connect(block.previousConnection!)
      tail = block
    }
    expect(compile(w, main).pre).toEqual(['from machine import Pin, I2C','from pie_i2c import SHT31'])
    expect(compile(w, main).issues).toEqual([])
    main.getNextBlock()!.setFieldValue('1','f1')
    expect(compile(w, main).issues.join()).toMatch(/GPIO/)
    w.dispose()
  })
  it('nepřepisuje existující nefunkční ovladač', async () => {
    const pico = new Pico(() => {}, () => {})
    pico.raw = vi.fn(async () => 'ne')
    pico.files = vi.fn(async () => ['pie_i2c.py'])
    pico.upload = vi.fn()
    await expect(pico.dependencies(example(9).code)).rejects.toThrow(/zálohuj/)
    expect(pico.upload).not.toHaveBeenCalled()
  })
})
