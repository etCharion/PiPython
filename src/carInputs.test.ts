import { describe, expect, it } from 'vitest'
import { fieldsFor, keyFor, keyText, phrases, readPad, usedKeys, wayOf } from './carControls'
import { emptySetup, readSetup } from './carSetup'
import { distanceOf, emptyWorld, grayOf, look, readWorld, shades, startPose, type World } from './carWorld'
import { carRuntime } from './carRuntime.js'

const world = (senses: World['senses']): World => ({ ...emptyWorld(), items: [], senses })
describe('Ovládání auta', () => {
  it('pozná klávesy, které program porovnává', () => {
    const code = 'k = readkey().lower()\nif k == "w":\n    pass\nelif "q" == k or k in "xy" or k in ("1", "2"):\n    pass\nelif k == key.SPACE:  # "z" == k\n    pass'
    expect([...usedKeys(code)].sort()).toEqual([' ', '1', '2', 'q', 'w', 'x', 'y'])
    expect(usedKeys('if k == "w":\n    pass').size).toBe(0)
  })
  it('směr posílá klávesy, kterým program rozumí', () => {
    expect(keyFor(new Set(['w']), 'left')).toBe('a')
    expect(keyFor(new Set(['\x1b[A']), 'left')).toBe('\x1b[D')
    expect(keyFor(new Set(['w', '\x1b[A']), 'forward')).toBe('w')
    expect(keyFor(new Set(['w']), 'stop')).toBe('')
    expect(keyFor(new Set(['i']), 'right', true)).toBe('l')
    expect(keyFor(new Set(['w']), 'right', true)).toBe('')
    expect([keyText('w'), keyText(' '), keyText('\x1b[A'), keyText('\r'), keyText('\x03')]).toEqual(['"w"', 'key.SPACE', 'key.UP', 'key.ENTER', 'KeyboardInterrupt'])
  })
  it('páčka mění pole telefonu podle prvku', () => {
    const setup = (widgets: Record<string, string>) => readSetup({ widgets })
    expect(fieldsFor(emptySetup(), ['A', 'K', 'Q'], [10, 80])).toEqual({ K: [10, 80] })
    expect(fieldsFor(emptySetup(), ['K', 'Q'], [10, 80], true)).toEqual({ Q: [10, 80] })
    expect(fieldsFor(setup({ A: 'dpad' }), ['A'], [-90, 20])).toEqual({ A: 'left' })
    expect(fieldsFor(setup({ A: 'throttle' }), ['A'], [0, -60])).toEqual({ A: -60 })
    expect(fieldsFor(emptySetup(), ['A'], [0, 100])).toEqual({})
    expect(wayOf([20, -20])).toBe('stop')
  })
  it('gamepad má klidovou zónu a křížek má přednost', () => {
    const buttons = (on: number[]) => [...Array(17).keys()].map(i => ({ pressed: on.includes(i), touched: false, value: 0 }))
    expect(readPad({ axes: [.05, -.8, 0, 1], buttons: buttons([1]) })).toEqual({ left: [0, 80], right: [0, -100], buttons: [false, true, false, false] })
    expect(readPad({ axes: [.5, .5, 0, 0], buttons: buttons([14]) }).left).toEqual([-100, 0])
    expect(readPad({ axes: [], buttons: [] })).toEqual({ left: [0, 0], right: [0, 0], buttons: [false, false, false, false] })
  })
  it('nabídne věty, na které program čeká', () => {
    expect(phrases('sluch = Vosk(language="cs")\nif "vpřed" in text:\n    pass\nelif text == "konec":\n    pass')).toEqual(['vpřed', 'konec'])
    expect(phrases('if text == "konec":\n    pass')).toEqual([])
  })
})
describe('Podněty pro senzory', () => {
  it('ruční hodnota má přednost před místností', () => {
    const w = world({ distance: { mode: 'set', value: 12 }, gray: [1, 2, 3] }), p = startPose(w)
    expect(distanceOf(w, p)).toBe(12)
    expect(grayOf(w, p)).toEqual([1, 2, 3])
    expect(distanceOf(world({ distance: { mode: 'none', value: 5 } }), p)).toBe(-1)
    const wave = world({ distance: { mode: 'wave', value: 5 } })
    expect([distanceOf(wave, p, 0), distanceOf(wave, p, 3000), distanceOf(wave, p, 6000)]).toEqual([100, 10, 100])
    expect(grayOf(world(undefined), p)).toEqual([shades.floor, shades.floor, shades.floor])
  })
  it('věc před kamerou je v obraze při každém natočení', () => {
    const w = world({ shown: { type: 'sign', value: 'stop', side: 'left' } })
    for (const angle of [0, 90, 200]) expect(look(w, { ...startPose(w), angle })[0]).toMatchObject({ type: 'sign', value: 'stop', x: 130 })
  })
  it('hodnoty ze souboru ověří', () => {
    expect(readWorld({ senses: { distance: { mode: 'x' }, gray: 'x', shown: { type: '__proto__' } } }).senses).toBeUndefined()
    expect(readWorld({ senses: { distance: { mode: 'set', value: 1e9 }, gray: [-5, null, 9999], shown: { type: 'color', value: '<b>', side: 'x' } } }).senses)
      .toEqual({ distance: { mode: 'set', value: 400 }, gray: [0, shades.floor, 4095], shown: { type: 'color', value: 'red', side: 'middle' } })
    expect(readWorld({ senses: { shown: { type: 'wall' } } }).senses).toBeUndefined()
  })
  it('běžící program dostane změnu hned a panel ví, co čte', () => {
    const states: any[] = []
    const car = carRuntime({ world: world(undefined), config: {}, remote: {}, now: () => 0, send: (kind: string, data: any) => { if (kind === 'car') states.push(data) }, running: () => true })
    const ask = (op: string, ...args: unknown[]) => JSON.parse(car.call(op, JSON.stringify(args)) || 'null')
    expect(ask('sonar')).toBeCloseTo(229)
    car.receive({ world: world({ distance: { mode: 'set', value: 12 }, gray: [1, 2, 3] }) })
    expect(ask('sonar')).toBe(12)
    expect(ask('gray')).toEqual([1, 2, 3])
    ask('part', 'USER', 'in', 0)
    expect(ask('read', 'USER')).toBe(1)
    car.receive({ inputs: { USER: 0 } })
    expect(ask('read', 'USER')).toBe(0)
    car.finish()
    expect(states.at(-1)).toMatchObject({ read: { distance: true, gray: true }, sensed: { distance: 12, gray: [1, 2, 3] } })
  })
})
