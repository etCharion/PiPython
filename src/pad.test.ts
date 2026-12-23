import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import * as B from 'blockly/core'
import { setPlatform } from './platform'
import { carSamples } from './carProjects'
import { emptySetup, readSetup } from './carSetup'
import { checks, imports, inspect } from './python'
import { compile, restore } from './flow'
import { initBlocks, kind } from './values'
import { addItem, editItem, goodName, grid, marksOf, overlap, padKinds, padUse, placeItem, readPad, removeItem, renameInCode, renameInLayout, type Pad, type PadItem, type PadType } from './pad'
import { autoPad, guess, layoutPad, layouts, padOf, programFor } from './padLayouts'
import { learn, markLabel, snapOf, valueOf, type Snap } from './gamepad'
import { carSession } from './carSession'
import { PadDriver } from './padDriver'

initBlocks()
beforeAll(() => setPlatform('picar'))
afterAll(() => setPlatform('pico'))
const fits = (pad: Pad) => {
  for (const i of pad.items) {
    const [w, h] = padKinds[i.type].min
    expect(i.w >= w && i.h >= h && i.x >= 0 && i.y >= 0 && i.x + i.w <= grid.w && i.y + i.h <= grid.h, i.name).toBe(true)
  }
  pad.items.forEach((a, n) => pad.items.slice(n + 1).forEach(b => expect(overlap(a, b), a.name + ' a ' + b.name).toBe(false)))
  expect(new Set(pad.items.map(i => i.id)).size).toBe(pad.items.length)
  expect(new Set(pad.items.map(i => i.name)).size).toBe(pad.items.length)
}
const build = (...types: PadType[]) => types.reduce<Pad>((pad, t) => addItem(pad, t)!.pad, { items: [] })
function sameBlocks(code: string) {
  const w = new B.Workspace() as B.WorkspaceSvg
  try {
    const result = compile(w, restore(w, { code }).main)
    expect(result.code).toBe(code)
    expect(result.issues).toEqual([])
    expect(w.getAllBlocks(false).filter(b => kind(b) === 'raw')).toEqual([])
  } finally { w.dispose() }
}

describe('Plocha ovladače', () => {
  it('nový prvek najde volné místo a vlastní jméno, na plné ploše nevznikne', () => {
    let pad = build('joystick', 'joystick', 'camera', 'button', 'button')
    fits(pad)
    expect(pad.items.map(i => i.name)).toEqual(['paka', 'paka2', 'kamera', 'tlacitko', 'tlacitko2'])
    let count = 0
    for (let next = addItem(pad, 'button'); next; next = addItem(pad, 'button')) { pad = next.pad; if (++count > 60) break }
    fits(pad)
    expect(count).toBeLessThan(60)
    expect(addItem(pad, 'joystick')).toBeNull()
  })
  it('přetažený prvek odsune ostatní a nic se nepřekryje', () => {
    const pad = layoutPad('dve'), left = pad.items.find(i => i.name === 'jizda')!, right = pad.items.find(i => i.name === 'pohled')!
    const next = placeItem(pad, left.id, { ...left, x: right.x, y: right.y })!
    fits(next)
    expect(next.items.find(i => i.id === left.id)).toMatchObject({ x: right.x, y: right.y })
    expect(next.items.map(i => i.id)).toEqual(pad.items.map(i => i.id))
    expect(placeItem(pad, left.id, { x: 0, y: 0, w: 16, h: 9 })).toBeNull()
    expect(placeItem(pad, left.id, { x: -5, y: 99, w: 1, h: 1 })!.items.find(i => i.id === left.id)).toMatchObject({ x: 0, y: 6, w: 3, h: 3 })
    expect(removeItem(pad, left.id).items).toHaveLength(pad.items.length - 1)
  })
  it('soubor ověří a uložený ovladač obnoví beze změny', () => {
    for (const { id } of layouts) { const pad = layoutPad(id); fits(pad); expect(readPad(JSON.parse(JSON.stringify(pad)))).toEqual(pad) }
    const own = editItem(build('button', 'slider', 'gauge', 'throttle'), 'x', {})
    const [b, s, g, t] = own.items
    const full: Pad = { items: [{ ...b, via: 'keys', keys: [' '] }, { ...s, via: 'pin', pin: 'A3' }, { ...g, min: -5, max: 5 }, { ...t, hold: true, pad: 'a1' }] }
    expect(readSetup(JSON.parse(JSON.stringify({ pad: full }))).pad).toEqual(full)
    const bad = readPad({ items: [
      { type: 'constructor', name: 'x' }, null, { type: 'button', name: '"; import os', x: 1e9, y: 'a', w: -4, h: NaN, via: 'pin', pin: 'D2', pad: '<b>', keys: 5, id: '<i>' },
      { type: 'button', name: 'video', x: 0, y: 0, w: 3, h: 2, via: 'keys', keys: [] }, { type: 'joystick', name: 'a', via: 'pin', pin: 'A3' }, { type: 'gauge', min: 5, max: 1 }] })!
    fits(bad)
    expect(bad.items.map(i => i.type)).toEqual(['button', 'button', 'joystick', 'gauge'])
    expect(bad.items.every(i => goodName(i.name) && !i.via && !i.pin && !i.pad && i.min === undefined)).toBe(true)
    expect([readPad(null), readPad({}), readPad({ items: 'x' })]).toEqual([undefined, undefined, undefined])
  })
  it('jméno nemůže rozbít program ani zprávy knihovny', () => {
    expect(['plyn', 'přední světla', 'K', '1'].every(goodName)).toBe(true)
    expect(['', ' plyn', 'a"b', "a'b", 'a\\b', 'a\nb', 'x'.repeat(25), 'video', 'name', 'Heart', 'K_region'].some(goodName)).toBe(false)
  })
})
describe('Ovladač a program', () => {
  it('starší projekty se ovládají jako dřív', () => {
    const old = readSetup({ widgets: { K: 'joystick', A: 'slider' } })
    expect(old.pad).toBeUndefined()
    const pad = autoPad('ovladac = SunFounderController()\nk = ovladac.get("K")\na = ovladac.get("A_region")\novladac.set("D", 1)', old)
    fits(pad)
    expect(pad.items.map(i => [i.name, i.type])).toEqual([['K', 'joystick'], ['mistnost', 'room'], ['A', 'slider'], ['D', 'value']])
    expect(autoPad('k = readkey()\nif k == "w":\n    pass\nif k in "ijkl":\n    pass\nif k == "p":\n    pass', old).items.map(i => [i.name, i.via, i.keys?.join('')]))
      .toEqual([['jizda', 'keys', 'wasd'.split('').join('')], ['pohled', 'keys', 'ijkl'], ['mistnost', undefined, undefined], ['P', 'keys', 'p']])
  })
  it('každá ukázka dostane použitelnou plochu se všemi čtenými prvky', () => {
    for (const s of carSamples) {
      const pad = padOf(readSetup((s as any).car), s.code), names = pad.items.map(i => i.name), use = padUse(s.code)
      fits(pad)
      expect(use.read.filter(n => !names.includes(n)), s.name).toEqual([])
      expect(use.shown.filter(n => !names.includes(n)), s.name).toEqual([])
    }
  })
  it('kříže s klávesami dostanou program se stejnými klávesami', () => {
    const items = build('dpad', 'dpad', 'button', 'button').items, keys = [['w', 'a', 's', 'd'], ['i', 'j', 'k', 'l'], [' '], ['h']]
    const code = programFor({ items: items.map((i, n) => ({ ...i, via: 'keys', keys: keys[n] })) })
    expect(checks(code)).toEqual([])
    expect(imports(code)).toEqual([])
    for (const part of ['klavesa == "w"', 'klavesa == key.SPACE', 'otoceni -= 3', 'print(klavesa)']) expect(code).toContain(part)
    sameBlocks(code)
    const bell = programFor({ items: [{ ...items[2], via: 'keys', keys: ['h'] }] })
    expect(checks(bell)).toEqual([])
    sameBlocks(bell)
  })
  it('druh prvku odhadne podle použití hodnoty', () => {
    expect(guess('A1', 'x, y = o.get("A1")')).toBe('joystick')
    expect(guess('neco', 'v = o.get("neco")\nauto.forward(v[1])')).toBe('joystick')
    expect(guess('neco', 'v = o.get("neco")\nif v == "left":\n    pass')).toBe('dpad')
    expect([guess('plyn', ''), guess('volant', ''), guess('hlasitost', ''), guess('svetla', '')]).toEqual(['throttle', 'wheel', 'slider', 'button'])
  })
  it.each(layouts.map(l => [l.name, l] as const))('program k rozložení %s čte všechny prvky a převede se na bloky i zpět', (_, l) => {
    const pad = layoutPad(l.id), code = programFor(pad, l.id)
    expect(inspect(code).errors).toEqual([])
    expect(checks(code)).toEqual([])
    expect(imports(code)).toEqual([])
    if (l.id !== 'klavesy') expect(padUse(code).read).toEqual(pad.items.filter(i => padKinds[i.type].group === 'Ovládání').map(i => i.name).sort())
    sameBlocks(code)
  })
  it.each([
    ['páčka', ['joystick']], ['dvě páčky a údaj', ['joystick', 'joystick', 'distance']], ['plyn, volant a kříž', ['throttle', 'wheel', 'dpad', 'camera']], ['plyn a páčka', ['throttle', 'joystick']],
    ['volant a páčka', ['wheel', 'joystick', 'button']], ['všechno ostatní', ['slider', 'button', 'switch', 'speech', 'dpad']], ['jen tlačítko', ['button']], ['jen volant', ['wheel']],
    ['dva kříže', ['dpad', 'dpad', 'camera']], ['plyn a kříž', ['throttle', 'dpad', 'camera']], ['plyn a dva kříže', ['throttle', 'dpad', 'dpad']], ['volant a kříž', ['wheel', 'dpad']], ['kříž a páčka', ['dpad', 'joystick', 'button']], ['plyn a dvě páčky', ['throttle', 'joystick', 'joystick']],
  ] as [string, PadType[]][])('vlastní ovladač dostane funkční program: %s', (_, types) => {
    const pad = build(...types), code = programFor(pad)
    expect(inspect(code).errors).toEqual([])
    expect(checks(code)).toEqual([])
    expect(imports(code)).toEqual([])
    expect(padUse(code).read).toEqual(pad.items.filter(i => padKinds[i.type].group === 'Ovládání').map(i => i.name).sort())
    sameBlocks(code)
  })
  it('jména s diakritikou a mezerou zůstanou, proměnné se nepletou', () => {
    let pad = build('button', 'button', 'button')
    ;['přední světla', 'predni svetla', '2'].forEach((name, n) => { pad = editItem(pad, pad.items[n].id, { name }) })
    const code = programFor(pad)
    expect(code).toContain('predni_svetla = ovladac.get("přední světla")')
    expect(code).toContain('predni_svetla_2 = ovladac.get("predni svetla")')
    expect(code).toContain('prvek_2 = ovladac.get("2")')
    sameBlocks(code)
  })
  it('přejmenování změní jen čtení daného ovladače', () => {
    const code = 'ovladac = SunFounderController()\na = ovladac.get("K")\nb = ovladac.get(\'K_region\')\nc = slovnik.get("K")\novladac.set("K", 1)\nprint("K")'
    expect(renameInCode(code, 'K', 'plyn', 'get')).toBe('ovladac = SunFounderController()\na = ovladac.get("plyn")\nb = ovladac.get(\'plyn\')\nc = slovnik.get("K")\novladac.set("K", 1)\nprint("K")')
    expect(renameInCode(code, 'K', 'a$&', 'set')).toContain('ovladac.set("a$&", 1)')
    expect(renameInCode('x = 1', 'K', 'plyn', 'get')).toBe('x = 1')
    // A sign for a comment inside a text is not a comment.
    expect(padUse('o = SunFounderController()\nprint("#", o.get("plyn #1"))').read).toEqual(['plyn #1'])
    const waiting = { version: 2, blocks: { blocks: [{ type: 'pi_car_remoteSet', fields: { f0: 'ovladac', f1: '"K"' } }, { type: 'pi_value', extraState: { op: 'car', name: 'car_remoteGet' }, fields: { f0: 'ovladac', f1: '"K"' } }] } }
    const renamed = renameInLayout(waiting, 'K', 'plyn', 'get')
    expect(renamed.blocks.blocks.map((b: any) => b.fields.f1)).toEqual(['"K"', '"plyn"'])
    expect(renameInLayout({ ...waiting, draftBase: 'x' }, 'K', 'plyn', 'get').blocks).toEqual(waiting.blocks)
    expect(padUse('slovnik.get("plyn")\n# ovladac.get("volant")')).toEqual({ read: [], shown: [] })
  })
})
const pad = (axes: number[], on: number[] = []) => snapOf({ id: 'Zkušební (STANDARD GAMEPAD Vendor: 1 Product: 2)', mapping: 'standard', axes, buttons: [...Array(17).keys()].map(n => ({ pressed: on.includes(n), value: +on.includes(n), touched: false })) } as unknown as Gamepad)
describe('Gamepad', () => {
  it('rozdělí páčky, spouště a tlačítka mezi prvky a volba studenta má přednost', () => {
    const names = (p: Pad) => Object.fromEntries(p.items.filter(i => marksOf(p.items)[i.id]).map(i => [i.name, marksOf(p.items)[i.id]]))
    expect(names(layoutPad('jedna'))).toEqual({ paka: 'v0+cross', klakson: 'b0' })
    expect(names(layoutPad('dve'))).toEqual({ jizda: 'v0+cross', pohled: 'v2' })
    const drive = names(layoutPad('plyn'))
    expect(new Set(Object.values(drive)).size).toBe(3)
    expect(drive.plyn).toBe('triggers')
    let own = layoutPad('jedna')
    own = editItem(own, own.items.find(i => i.name === 'klakson')!.id, { pad: 'b5' })
    expect(names(own).klakson).toBe('b5')
    for (const m of [...Object.values(drive), 'a7', 'v4', 'b30', 'none']) expect(markLabel(m).length).toBeGreaterThan(2)
  })
  it('má klidovou zónu, směr nahoru je kladný a křížek má přednost', () => {
    expect(pad([]).name).toBe('Zkušební')
    expect(valueOf('joystick', 'v0+cross', pad([.05, -1, 0, 0]))).toEqual([0, 100])
    expect(valueOf('joystick', 'v0+cross', pad([.5, .5, 0, 0], [14]))).toEqual([-100, 0])
    expect(valueOf('joystick', 'v2', pad([0, 0, 1, .1]))).toEqual([100, 0])
    expect(valueOf('dpad', 'v0', pad([0, 1]))).toBe('backward')
    expect(valueOf('throttle', 'triggers', pad([], [7]))).toBe(100)
    expect(valueOf('throttle', 'triggers', pad([], [6]))).toBe(-100)
    expect(valueOf('wheel', 'a0', pad([-1, 0]))).toBe(-100)
    expect(valueOf('slider', 'a1', pad([0, -1]))).toBe(100)
    expect(valueOf('button', 'b2', pad([], [2]))).toBe(true)
    expect(valueOf('joystick', 'v0', pad([]))).toEqual([0, 0])
  })
  it('naučí se část, kterou student pohne', () => {
    const calm = pad([0, 0, 0, 0]), item = (type: PadType) => ({ type } as PadItem)
    expect(learn(item('joystick'), calm, pad([0, 0, 0, -.9]))).toBe('v2')
    expect(learn(item('dpad'), calm, pad([0, 0, 0, 0], [13]))).toBe('cross')
    expect(learn(item('wheel'), calm, pad([.9, 0, 0, 0]))).toBe('a0')
    expect(learn(item('throttle'), calm, pad([0, 0, 0, 0], [7]))).toBe('triggers')
    expect(learn(item('button'), calm, pad([0, 0, 0, 0], [3]))).toBe('b3')
    expect(learn(item('button'), calm, pad([.3, 0, 0, 0]))).toBeNull()
    expect(learn(item('joystick'), calm, calm)).toBeNull()
  })
  it('po odpojení, ztrátě okna i při úpravách se prvky vrátí do klidu', () => {
    const d = new PadDriver(), p = layoutPad('plyn'), of = (name: string) => p.items.find(i => i.name === name)!
    d.use(p, '')
    d.feed(pad([0, 0, 0, 0]))
    d.feed(pad([0, 0, 0, 0], [7, 12]) as Snap)
    expect([d.value(of('plyn')), d.value(of('pohled'))]).toEqual([100, 'forward'])
    d.feed(null)
    expect([d.value(of('plyn')), d.value(of('pohled'))]).toEqual([0, 'stop'])
    d.set(of('plyn'), 60)
    d.rest()
    expect(d.value(of('plyn'))).toBe(0)
    d.set(of('plyn'), 60)
    d.freeze(true)
    expect(d.value(of('plyn'))).toBe(0)
    d.set(of('plyn'), 60)
    expect(d.value(of('plyn'))).toBe(0)
    d.freeze(false)
    d.feed(pad([0, 0, 0, 0]))
    // Two controls of the same gamepad and a finger on the screen do not cancel each other.
    d.set(of('volant'), -40)
    d.feed(pad([0, 0, 0, 0], [7]))
    expect([d.value(of('volant')), d.value(of('plyn'))]).toEqual([-40, 100])
    expect(carSession.view.place).toBe('')
  })
  it('gamepad po pauze i po připojení řídí až po návratu do středu', () => {
    const d = new PadDriver(), p = layoutPad('dve'), left = p.items.find(i => i.name === 'jizda')!
    d.use(p, '')
    // Something lies on the stick while the gamepad is being connected.
    d.feed(pad([0, -1, 0, 0]))
    expect(d.value(left)).toEqual([0, 0])
    d.feed(pad([0, 0, 0, 0]))
    d.feed(pad([0, -1, 0, 0]))
    expect(d.value(left)).toEqual([0, 100])
    d.rest()
    d.feed(pad([0, -.9, 0, 0]))
    expect(d.value(left)).toEqual([0, 0])
    d.feed(pad([0, 0, 0, 0]))
    d.feed(pad([0, -1, 0, 0]))
    expect(d.value(left)).toEqual([0, 100])
    // The tab closes, the gamepad drives on. A finger would not.
    d.letGo()
    expect(d.value(left)).toEqual([0, 100])
    d.feed({ ...pad([0, -1, 0, 0]), index: 1 })
    expect(d.value(left)).toEqual([0, 0])
  })
  it('plyn, který drží místo, zastaví ztráta okna, úpravy i nový program', () => {
    const d = new PadDriver(), items = build('throttle', 'slider').items.map(i => i.type === 'throttle' ? { ...i, hold: true } : i), p: Pad = { items }
    d.use(p, '')
    for (const stop of [() => d.rest(), () => { d.freeze(true); d.freeze(false) }, () => { d.begin(p) }]) {
      d.set(items[0], 95); d.set(items[1], 40)
      stop()
      expect([d.value(items[0]), d.value(items[1])]).toEqual([0, 40])
    }
    d.adopt({ posuvnik: 70, plyn: 80 })
    expect([d.value(items[0]), d.value(items[1])]).toEqual([0, 70])
  })
  it('poslední věta se po novém startu neopakuje a prvky podle programu mají stálá id', () => {
    const d = new PadDriver(), p = build('speech', 'slider')
    d.use(p, '')
    d.set(p.items[0], 'jed'); d.set(p.items[1], 30)
    expect(Object.values(d.begin(p).controls)).toEqual(['', 30])
    const code = 'o = SunFounderController()\n' + ['jízda', 'světlo velké', 'č'.repeat(24), 'č'.repeat(23) + 'x'].map(n => 'print(o.get("' + n + '"))').join('\n'), auto = autoPad(code, { widgets: {} })
    expect(new Set(auto.items.map(i => i.id)).size).toBe(auto.items.length)
    expect(readPad(auto)!.items.map(i => i.id)).toEqual(auto.items.map(i => i.id))
  })
  it('neznámý gamepad nejede v klidu a naučí se spoušť i křížek na ose', () => {
    const odd = (axes: number[]): Snap => ({ name: 'x', index: 0, standard: false, axes, buttons: [] }), calm = odd([0, 0, -1, 0, 0, 0, 0, 0, 0, 1.29]), item = (type: PadType) => ({ type } as PadItem)
    const turnTo = (n: number, v: number) => odd(calm.axes.map((a, i) => i === n ? v : a))
    expect(learn(item('throttle'), calm, turnTo(2, .8))).toBe('t2')
    expect([valueOf('throttle', 't2', calm), valueOf('throttle', 't2', turnTo(2, 1)), valueOf('throttle', 'u2', calm)]).toEqual([0, 100, 100])
    expect(learn(item('dpad'), calm, turnTo(9, -1))).toBe('h9')
    expect([1.29, -1, -.43, .14, .71].map(v => valueOf('dpad', 'h9', turnTo(9, v)))).toEqual(['stop', 'forward', 'right', 'backward', 'left'])
    expect(learn(item('throttle'), calm, turnTo(9, -1))).toBeNull()
    const two = build('joystick', 'joystick', 'throttle', 'button').items
    expect(two.map(i => marksOf(two, false)[i.id])).toEqual(['v0', undefined, undefined, 'b0'])
    expect(markLabel('t2') + markLabel('h9')).toContain('osa 3')
    expect(readPad({ items: [{ ...two[2], pad: 't2' }] })!.items[0].pad).toBe('t2')
  })
  it('první hodnoty programu odpovídají klidu prvků', () => {
    const d = new PadDriver(), p: Pad = { items: build('joystick', 'dpad', 'throttle', 'button', 'slider').items.map(i => i.type === 'button' ? { ...i, via: 'pin', pin: 'D0' } : i.type === 'slider' ? { ...i, via: 'pin', pin: 'A3' } : i) }
    d.use(p, 'b = Pin("D0", Pin.IN, Pin.PULL_UP)')
    d.set(p.items[4], 50)
    expect(d.begin(p)).toEqual({ controls: { paka: [0, 0], kriz: 'stop', plyn: 0 }, inputs: { D0: 1, A3: 2048 } })
    d.use(p, 'b = Pin("D0", Pin.IN, Pin.PULL_DOWN)')
    expect(d.begin(p).inputs.D0).toBe(0)
    expect(emptySetup().pad).toBeUndefined()
  })
})
