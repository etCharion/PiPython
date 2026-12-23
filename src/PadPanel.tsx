import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import type { CarSetup } from './carSetup'
import { keyLabel, readsKeys } from './carControls'
import { Icon } from './ToolbarIcon'
import { gamepads, learn, markChoices, markLabel, type Snap } from './gamepad'
import { Board, Caption, PlainTile, Received, Tile, areaOf, titleOf, useCar } from './PadTiles'
import { addItem, byName, canType, clamp, editItem, goodName, grid, isControl, isData, isVector, marksOf, padKinds, padPins, padUse, placeItem, removeItem, reserved, viaOf, type Pad, type PadItem, type PadType, type Rect, type Via } from './pad'
import { drives, layoutPad, layouts, padOf, programFor } from './padLayouts'
import { CarAsk } from './CarPanel'
import { padDriver } from './padDriver'
import './pad.css'

export const useGamepad = () => useSyncExternalStore(gamepads.subscribe, gamepads.read)
const wasd = ['w', 'a', 's', 'd']
const nudge: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

// One tile while the student arranges the controller. Dragging moves it, the corner changes its size.
function EditTile({ item, chosen, choose, drag, drop, step, remove, note, children }: { item: PadItem, chosen: boolean, choose: () => void, drag: (dx: number, dy: number, size: boolean) => void, drop: () => void, step: (dx: number, dy: number, size: boolean) => void, remove: () => void, note: string, children: ReactNode }) {
  const start = useRef<{ x: number, y: number, size: boolean, id: number } | null>(null)
  const down = (e: PointerEvent<HTMLElement>, size: boolean) => { if (e.button) return; e.stopPropagation(); if (document.activeElement !== e.currentTarget) (document.activeElement as HTMLElement | null)?.blur(); choose(); start.current = { x: e.clientX, y: e.clientY, size, id: e.pointerId }; e.currentTarget.setPointerCapture(e.pointerId) }
  const move = (e: PointerEvent<HTMLElement>) => { const s = start.current; if (s && s.id === e.pointerId) drag(e.clientX - s.x, e.clientY - s.y, s.size) }
  const up = (e: PointerEvent<HTMLElement>) => { if (start.current?.id === e.pointerId) { start.current = null; drop() } }
  const hold = (size: boolean) => ({ onPointerDown: (e: PointerEvent<HTMLElement>) => down(e, size), onPointerMove: move, onPointerUp: up, onPointerCancel: up })
  return <div className={'padTile editing ' + item.type + (chosen ? ' chosen' : '')} style={areaOf(item)} data-tile={item.name} role="button" tabIndex={0} aria-pressed={chosen}
    aria-label={(isControl(item.type) || isData(item.type) ? padKinds[item.type].label + ' ' : '') + titleOf(item) + (note ? ', program ho nečte' : '')} onFocus={choose} {...hold(false)}
    onKeyDown={(e: KeyboardEvent) => {
      const d = nudge[e.key]
      if (d) { e.preventDefault(); step(d[0], d[1], e.shiftKey) }
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove() }
    }}>
    <div className="padFace" inert>{children}</div><Caption item={item} />{note && <em title="Program tenhle prvek nečte">{note}</em>}
    <span className="padCorner" aria-hidden="true" {...hold(true)} />
  </div>
}
// The student presses the key instead of looking up its name.
function KeyCatch({ label, value, set }: { label: string, value: string, set: (key: string) => void }) {
  const [wait, listen] = useState(false)
  useEffect(() => {
    if (!wait) return
    const special: Record<string, string> = { Enter: '\r', Backspace: '\x7f', Escape: '\x1b', Tab: '\t', ArrowUp: '\x1b[A', ArrowDown: '\x1b[B', ArrowRight: '\x1b[C', ArrowLeft: '\x1b[D' }
    const press = (e: globalThis.KeyboardEvent) => {
      const key = special[e.key] || (e.key.length === 1 ? e.key.toLowerCase() : '')
      if (!key) return
      e.preventDefault(); e.stopImmediatePropagation(); listen(false); set(key)
    }
    window.addEventListener('keydown', press, true)
    return () => window.removeEventListener('keydown', press, true)
  }, [wait])
  return <label className="keyCatch">{label}<button aria-pressed={wait} onBlur={() => listen(false)} onClick={() => listen(!wait)}>{wait ? 'stiskni klávesu' : keyLabel(value) || '–'}</button></label>
}
type Props = { pad: Pad, item: PadItem, code: string, change: (pad: Pad) => void, rename: (item: PadItem, name: string) => void, remove: () => void }
function Settings({ pad, item, code, change, rename, remove }: Props) {
  const kind = padKinds[item.type], via = viaOf(item), pins = padPins(item.type), use = padUse(code), control = isControl(item.type)
  const [name, type] = useState(item.name), [wrong, warn] = useState('')
  const [before, wait] = useState<Snap | null>(null), [moved, keep] = useState<Snap | null>(null), { snap } = useGamepad()
  useEffect(() => { type(item.name); warn('') }, [item.id, item.name])
  useEffect(() => { wait(null); keep(null) }, [item.id])
  const set = (data: Partial<PadItem>) => change(editItem(pad, item.id, data))
  useEffect(() => {
    if (!before || !snap) return
    const done = (mark: string) => { wait(null); keep(null); set({ pad: mark }) }
    if (snap.standard) { const mark = learn(item, before, snap); if (mark) done(mark); return }
    // Triggers of an unknown gamepad rest at the end of their axis, and some report it only after the first press.
    // Where the part rests is known once the student lets it go.
    if (!moved) { if (snap.axes.some((v, n) => Math.abs(v - (before.axes[n] || 0)) > .6) || snap.buttons.some((v, n) => v > .5 && !((before.buttons[n] || 0) > .5))) keep(snap); return }
    const timer = window.setTimeout(() => { const mark = learn(item, snap, moved); if (mark) done(mark) }, 600)
    return () => window.clearTimeout(timer)
  }, [snap, before, moved])
  const commit = () => {
    const next = name.trim()
    if (next === item.name) return warn('')
    if (reserved(next)) return warn('Slovo ' + next + ' používá knihovna. Zvol jiné jméno.')
    if (!goodName(next)) return warn('Zadej 1 až 24 znaků bez uvozovek.')
    if (pad.items.some(i => i.id !== item.id && i.name === next)) return warn('Jméno ' + next + ' už má jiný prvek.')
    warn('')
    rename(item, next)
  }
  const order = snap?.standard !== false, marks = marksOf(pad.items, order), own = item.pad, auto = marks[item.id] || 'none'
  const number = (key: 'min' | 'max', usual: number) => <input type="number" aria-label={key === 'min' ? 'Nejmenší hodnota' : 'Největší hodnota'} value={item[key] ?? usual} onChange={e => {
    const low = key === 'min' ? +e.target.value : item.min ?? 0, high = key === 'max' ? +e.target.value : item.max ?? 100
    if (low < high) set({ min: low, max: high })
  }} />
  return <section className="padSettings" aria-label={'Nastavení prvku ' + item.name}>
    <header><h4>{kind.label}</h4><button className="padRemove" onClick={remove}>Odebrat</button></header>
    {kind.group !== 'Obraz' && <label>Jméno<input value={name} maxLength={24} spellCheck={false} aria-invalid={!!wrong} onChange={e => type(e.target.value)} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); commit() } if (e.key === 'Escape') { e.stopPropagation(); type(item.name); warn('') } }} /></label>}
    {wrong && <p role="alert">{wrong}</p>}
    {control && (canType(item.type) || pins.length > 0) && <label>Posílá<select value={via} onChange={e => {
      const next = e.target.value as Via
      set({ via: next === 'name' ? undefined : next, keys: next === 'keys' ? item.type === 'button' ? [' '] : wasd : undefined, pin: next === 'pin' ? pins.find(p => !pad.items.some(i => i.pin === p)) || pins[0] : undefined })
    }}><option value="name">hodnotu pod jménem</option>{canType(item.type) && <option value="keys">klávesy</option>}{pins.length > 0 && <option value="pin">vývod Robot HAT</option>}</select></label>}
    {control && via === 'name' && <p>V programu blok <b>stav prvku</b>: <code>ovladac.get("{item.name}")</code> vrátí {kind.gives}. {use.read.includes(item.name) ? <em className="ok">Program ho čte.</em> : <em>Program ho zatím nečte.</em>}{!/^[A-Q]$/.test(item.name) && <small> Aplikace SunFounder v telefonu zná jen jména A až Q.</small>}</p>}
    {via === 'keys' && <div className="padKeys">{item.type === 'button' ? <KeyCatch label="Klávesa" value={item.keys?.[0] || ''} set={k => set({ keys: [k] })} />
      : ['nahoru', 'vlevo', 'dolů', 'vpravo'].map((label, n) => <KeyCatch key={label} label={label} value={item.keys?.[n] || ''} set={k => set({ keys: (item.keys || wasd).map((x, m) => m === n ? k : x) })} />)}
      <p>Program je čte blokem <b>stisknutá klávesa</b>. {readsKeys(code) ? <em className="ok">Program klávesy čte.</em> : <em>Program klávesy zatím nečte.</em>}</p></div>}
    {via === 'pin' && <><label>Vývod<select value={item.pin} onChange={e => set({ pin: e.target.value })}>{pins.map(p => <option key={p} disabled={p !== item.pin && pad.items.some(i => i.pin === p)}>{p}</option>)}</select></label>
      <p>{item.type === 'slider' ? <>Zastupuje potenciometr. Program ho čte jako <code>ADC("{item.pin}")</code>, hodnoty jsou 0 až 4095.</> : <>Zastupuje tlačítko zapojené na zem. Program ho čte jako <code>Pin("{item.pin}", Pin.IN, Pin.PULL_UP)</code>, v klidu dává 1 a při stisku 0.</>} Na skutečném autě rozhoduje součástka, ne obrazovka.</p></>}
    {(item.type === 'throttle' || item.type === 'wheel') && <label className="check"><input type="checkbox" checked={!!item.hold} onChange={e => set({ hold: e.target.checked || undefined })} /> Po puštění zůstane, kde je{item.type === 'throttle' && item.hold && <small> Pozor, auto pojede i bez prstu na obrazovce.</small>}</label>}
    {item.type === 'gauge' && <div className="padRange">Rozsah {number('min', 0)} až {number('max', 100)}</div>}
    {isData(item.type) && <p>{['value', 'gauge'].includes(item.type) ? 'Ukazuje, co pošle program' : 'Simulace měří sama. Na skutečném autě hodnotu pošle program'} blokem <b>ukaž v prvku</b>: <code>ovladac.set("{item.name}", …)</code>. {use.shown.includes(item.name) && <em className="ok">Program ji posílá.</em>}</p>}
    {item.type === 'camera' && <p>Obraz zapíná program bloky <b>spusť kameru</b> a <b>ukaž obraz</b> na webu.</p>}
    {item.type === 'room' && <p>Plán ukazuje jízdu v simulaci. Věci v místnosti měníš v záložce Auto.</p>}
    {control && item.type !== 'speech' && <div className="padLearn"><label>Na gamepadu<select value={own || ''} onChange={e => set({ pad: e.target.value || undefined })}>
      <option value="">samo · {markLabel(own ? marksOf(pad.items.map(i => i.id === item.id ? { ...i, pad: undefined } : i), order)[item.id] || 'none' : auto)}</option>
      {[...new Set([...markChoices(item.type), ...own ? [own] : []])].map(m => <option key={m} value={m}>{markLabel(m)}</option>)}</select></label>
      <button disabled={!snap} aria-pressed={!!before} title={snap ? 'Pohni na gamepadu částí, která má prvek ovládat' : 'Nejdřív připoj gamepad a stiskni na něm tlačítko'} onClick={() => { keep(null); wait(before ? null : snap) }}>{before ? moved ? 'Teď pusť…' : isVector(item.type) || item.type === 'throttle' || item.type === 'wheel' ? 'Pohni páčkou…' : 'Stiskni tlačítko…' : 'Naučit'}</button></div>}
  </section>
}
const Mini = ({ pad }: { pad: Pad }) => <svg viewBox={`-.2 -.2 ${grid.w + .4} ${grid.h + .4}`} aria-hidden="true">{pad.items.map(i => <rect key={i.id} x={i.x + .15} y={i.y + .15} width={i.w - .3} height={i.h - .3} rx={isVector(i.type) ? 2 : .5} className={padKinds[i.type].group === 'Obraz' ? 'view' : isControl(i.type) ? 'control' : 'data'} />)}</svg>

// The whole gamepad as a picture. Pressed parts light up, so a broken button or a swapped stick shows at once.
export function GamepadPicture({ snap }: { snap: Snap | null }) {
  const on = (n: number) => (snap?.buttons[n] || 0) > .5 ? 'lit' : 'knob', axis = (n: number) => snap?.axes[n] || 0
  const stick = (x: number, y: number, a: number, press: number) => <><circle cx={x} cy={y} r="16" className="hollow" /><circle cx={x + axis(a) * 8} cy={y + axis(a + 1) * 8} r="9" className={on(press) === 'lit' || Math.hypot(axis(a), axis(a + 1)) > .15 ? 'lit' : 'knob'} /></>
  return <svg className="padPicture" viewBox="0 0 220 142" role="img" aria-label={snap ? 'Stav gamepadu ' + snap.name : 'Gamepad není připojený'}>
    {[[34, 6], [146, 7]].map(([x, n]) => <g key={n}><rect x={x} y="2" width="40" height="11" rx="5" className="hollow" /><rect x={x} y="2" width={40 * (snap?.buttons[n] || 0)} height="11" rx="5" className="lit" /><text x={x + 20} y="11">{n === 6 ? 'LT' : 'RT'}</text></g>)}
    {[[30, 4], [142, 5]].map(([x, n]) => <g key={n}><rect x={x} y="17" width="48" height="10" rx="5" className={on(n)} /><text x={x + 24} y="25">{n === 4 ? 'LB' : 'RB'}</text></g>)}
    <path d="M50 30H170Q202 32 212 104Q214 138 192 136Q178 134 162 106H58Q42 134 28 136Q6 138 8 104Q18 32 50 30Z" className="body" />
    {stick(56, 58, 0, 10)}{stick(136, 88, 2, 11)}
    {[[84, 80, 12], [84, 96, 13], [76, 88, 14], [92, 88, 15]].map(([x, y, n]) => <rect key={n} x={x - 4.5} y={y - 4.500} width="9" height="9" rx="2" className={on(n)} />)}
    {[[166, 72, 0, 'A'], [180, 58, 1, 'B'], [152, 58, 2, 'X'], [166, 44, 3, 'Y']].map(([x, y, n, name]) => <g key={n}><circle cx={x} cy={y} r="7.500" className={on(+n)} /><text x={x} y={+y + 3}>{name}</text></g>)}
    {[[96, 56, 8], [124, 56, 9]].map(([x, y, n]) => <rect key={n} x={x - 6} y={y - 3} width="12" height="6" rx="3" className={on(n)} />)}<circle cx="110" cy="44" r="5" className={on(16)} />
  </svg>
}
export function GamepadTest({ pad }: { pad: Pad }) {
  const { snap } = useGamepad(), marks = marksOf(pad.items, snap?.standard !== false), controls = pad.items.filter(i => isControl(i.type) && i.type !== 'speech')
  const [on, light] = useState<Record<string, unknown>>({})
  useEffect(() => { const read = () => light(Object.fromEntries(controls.map(i => [i.id, padDriver.value(i)]))); read(); return padDriver.subscribe(read) }, [pad])
  const shown = (v: unknown) => typeof v === 'boolean' ? v ? 'stisk' : '' : Array.isArray(v) ? v.some(Boolean) ? v.join(', ') : '' : v === 'stop' ? '' : v ? String(v) : ''
  return <div className="padTest"><GamepadPicture snap={snap} />
    <div><p role="status">{snap ? <><b>{snap.name}</b> je připojený.</> : 'Připoj gamepad přes USB nebo Bluetooth a stiskni na něm libovolné tlačítko. Prohlížeč ho dřív neukáže.'}</p>
      {snap && !snap.standard && <p>Prohlížeč nezná rozložení tohoto gamepadu, sám proto přiřadil jen první páčku a tlačítka. Ostatní prvky přiřaď v úpravách tlačítkem <b>Naučit</b>.</p>}
      {snap && !snap.standard && <p>Osy {snap.axes.map(v => v.toFixed(1)).join(' · ')}. Stisknutá tlačítka: {snap.buttons.flatMap((v, n) => v > .5 ? [n + 1] : []).join(', ') || 'žádné'}.</p>}
      {controls.length ? <dl>{controls.map(i => <div key={i.id} className={shown(on[i.id]) ? 'moved' : ''}><dt>{i.name}</dt><dd>{markLabel(marks[i.id] || 'none')}<b>{shown(on[i.id])}</b></dd></div>)}</dl> : <p>Na ploše zatím není žádný ovládací prvek.</p>}</div></div>
}

// The program that runs may be older than the one in the editor.
export type Running = { code: string, active: boolean, driving: boolean, connected: boolean, failure: string, old: boolean, start: () => void, stop: () => void, startCar: () => void }
export function PadPanel({ setup, pad, code, change, rename, insert, undo, full, setFull, run, address, phone }: {
  setup: CarSetup, pad: Pad, code: string, change: (pad: Pad | undefined) => void, rename: (item: PadItem, name: string, pad: Pad) => boolean, insert: (code: string) => void, undo: () => void
  full: boolean, setFull: (on: boolean) => void, run: Running, address: string, phone?: ReactNode
}) {
  const [editing, edit] = useState(false), [drawer, open] = useState<'' | 'layouts' | 'gamepad' | 'phone'>(''), [chosen, choose] = useState(''), [note, say] = useState<{ text: string, layout?: string, back?: boolean, ask?: string } | null>(null)
  const [draft, sketch] = useState<{ id: string, pad: Pad | null } | null>(null)
  const { snap } = useGamepad(), { place } = useCar(), board = useRef<HTMLDivElement>(null), root = useRef<HTMLDivElement>(null)
  const item = pad.items.find(i => i.id === chosen), use = useMemo(() => padUse(code), [code])
  useEffect(() => { padDriver.freeze(editing); return () => padDriver.freeze(false) }, [editing])
  useEffect(() => () => padDriver.letGo(), [])
  // The button Zpět in a message takes back only the change that the message speaks about.
  const now = useRef({ code, car: setup }), told = useRef(now.current)
  now.current = now.current.code === code && now.current.car === setup ? now.current : { code, car: setup }
  useEffect(() => { told.current = now.current }, [note])
  useEffect(() => { if (note?.back && told.current !== now.current) say(null) }, [code, setup])
  // Under the full screen, the keyboard and a screen reader must not reach what nobody can see.
  useEffect(() => {
    if (!full) return
    const hidden: Element[] = []
    for (let e: Element | null = root.current; e?.parentElement && e.tagName !== 'BODY'; e = e.parentElement)
      for (const other of e.parentElement.children) if (other !== e && !other.matches('dialog,.modal,.padNews,script,style') && !other.hasAttribute('inert')) { other.setAttribute('inert', ''); hidden.push(other) }
    return () => hidden.forEach(e => e.removeAttribute('inert'))
  }, [full])
  useEffect(() => {
    if (!drawer) return
    const close = (e: globalThis.KeyboardEvent) => { if (e.key !== 'Escape' || document.querySelector('.modal')) return; e.preventDefault(); e.stopImmediatePropagation(); open(''); root.current?.querySelector<HTMLElement>('.padBar [aria-expanded=true]')?.focus() }
    window.addEventListener('keydown', close, true)
    return () => window.removeEventListener('keydown', close, true)
  }, [drawer])
  // A finished step needs no message about the previous one.
  useEffect(() => { if (place) say(null) }, [place])
  const names = new Set(pad.items.filter(byName).map(i => i.name)), screens = new Set(pad.items.filter(i => isData(i.type)).map(i => i.name))
  const lost = use.read.filter(n => !pad.items.some(i => i.name === n && isControl(i.type))), unseen = use.shown.filter(n => !screens.has(n))
  const add = (type: PadType, more: Partial<PadItem> = {}) => {
    const next = addItem(pad, type, more)
    if (!next) return say({ text: 'Na ploše už není místo. Zmenši nebo odeber některý prvek.' })
    say(null)
    change(next.pad)
    choose(next.id)
  }
  const missing = () => {
    let next = pad
    const ghost = padOf({ ...setup, pad: undefined }, code)
    for (const i of ghost.items) if (lost.includes(i.name) && byName(i) || unseen.includes(i.name) && isData(i.type)) next = addItem(next, i.type, { name: i.name, w: i.w, h: i.h, x: i.x, y: i.y })?.pad || next
    if (next === pad) say({ text: 'Na ploše už není místo. Zmenši nebo odeber některý prvek.' })
    else change(next)
  }
  const drag = (i: PadItem, dx: number, dy: number, size: boolean) => {
    const r = board.current!.querySelector('.padBoard')!.getBoundingClientRect(), x = Math.round(dx / r.width * grid.w), y = Math.round(dy / r.height * grid.h)
    const want: Rect = clamp(i.type, size ? { ...i, w: Math.min(grid.w - i.x, i.w + x), h: Math.min(grid.h - i.y, i.h + y) } : { ...i, x: i.x + x, y: i.y + y })
    sketch({ id: i.id, pad: placeItem(pad, i.id, want) })
  }
  const drop = () => {
    if (draft?.pad && JSON.stringify(draft.pad) !== JSON.stringify(pad)) { change(draft.pad); say(null) }
    else if (draft && !draft.pad) say({ text: 'Tady se prvky nevejdou. Nejdřív některý zmenši nebo odeber.' })
    sketch(null)
  }
  const step = (i: PadItem, dx: number, dy: number, size: boolean) => {
    const next = placeItem(pad, i.id, size ? { ...i, w: Math.min(grid.w - i.x, i.w + dx), h: Math.min(grid.h - i.y, i.h + dy) } : { ...i, x: i.x + dx, y: i.y + dy })
    if (next && JSON.stringify(next) !== JSON.stringify(pad)) { change(next); say(null) }
  }
  const remove = (id: string) => { change(removeItem(pad, id)); choose(''); say({ text: 'Prvek je odebraný.', back: true }); root.current?.querySelector<HTMLElement>('.padEditButton')?.focus() }
  const layout = (id: string) => { change(id === 'program' ? undefined : layoutPad(id)); choose(''); open(''); root.current?.querySelector<HTMLElement>('.padEditButton')?.focus(); say(id === 'program' ? { text: 'Ovladač se řídí programem.', back: true } : id === 'prazdna' ? { text: 'Plocha je prázdná. Přidej prvky.', back: true } : { text: 'Rozložení ' + layouts.find(l => l.id === id)!.name + ' je na ploše.', layout: id, back: true }); if (id === 'prazdna') edit(true) }
  // Replacing a program takes one more click, a browser dialog would end the full screen.
  const program = (id = '', sure = false) => {
    const next = programFor(pad, id)
    if (!sure && code.trim() && code.trim() !== next) return say({ text: 'Nahradit celý současný program? Zpět ho vrátí.', ask: id })
    insert(next)
    say({ text: drives(next) ? 'Program je v editoru. Spusť ho a vyzkoušej ovladač.' : 'Program je v editoru, zatím jen vypisuje hodnoty prvků. Doplň, co mají dělat.', back: true })
  }
  const toggle = (name: typeof drawer) => open(drawer === name ? '' : name)
  const shown = draft?.pad || pad, silent = !use.read.length && !readsKeys(code) && !pad.items.some(i => viaOf(i) === 'pin' && new RegExp('["\']' + i.pin + '["\']').test(code))
  // Nothing on the board speaks to this program, so a new one is worth offering.
  const deaf = silent || !pad.items.some(i => viaOf(i) === 'name' ? byName(i) && use.read.includes(i.name) : viaOf(i) === 'keys' ? readsKeys(code) : true)
  const speaks = pad.items.some(i => isControl(i.type) && viaOf(i) !== 'pin')
  // The program in the car keeps the names it was started with.
  const older = run.driving && padUse(run.code).read.some(n => !names.has(n)) && !padUse(run.code).read.every(n => use.read.includes(n))
  const messages = <>
    {note && <div className="padMessage" role="status"><span>{note.text}</span>{note.ask !== undefined && <><button className="primary" onClick={() => program(note.ask, true)}>Nahradit</button><button onClick={() => say(null)}>Nechat</button></>}{note.layout && <button onClick={() => program(note.layout)}>Vložit program k tomuto ovladači</button>}{note.back && <button onClick={() => { undo(); say(null) }}>Zpět</button>}<button aria-label="Zavřít zprávu" onClick={() => say(null)}>×</button></div>}
    {run.old && pad.items.some(byName) && <div className="padMessage warn" role="status"><span>Služba v Raspberry Pi je starší a hodnoty z ovladače nepřijímá. Stáhni do něj nový soubor <a href="./picar_service.py" download>picar_service.py</a> a spusť ho znovu.</span></div>}
    {older && <div className="padMessage warn" role="status"><span>V autě běží program s dřívějšími jmény prvků. Zastav ho a spusť znovu.</span></div>}
    {!setup.pad && lost.length > 0 && <div className="padMessage warn" role="status"><span>Na plochu se nevešly prvky <b>{lost.join(', ')}</b>.</span></div>}
    {setup.pad && (lost.length > 0 || unseen.length > 0) && <div className="padMessage warn" role="status"><span>{lost.length > 0 && <>Program čte {lost.length > 1 ? 'prvky' : 'prvek'} <b>{lost.join(', ')}</b>, na ploše {lost.length > 1 ? 'nejsou' : 'není'}. </>}{unseen.length > 0 && <>Program posílá <b>{unseen.join(', ')}</b> a nic to neukazuje.</>}</span><button onClick={missing}>Přidat na plochu</button></div>}
    {deaf && !note && speaks && <div className="padMessage"><span>{silent ? 'Program ovladač zatím nečte.' : 'Program zatím žádný prvek z této plochy nečte.'}</span><button onClick={() => program()}>Vložit program k tomuto ovladači</button></div>}
    {silent && !pad.items.some(i => isControl(i.type)) && !editing && <div className="padMessage"><span>Vyber hotové rozložení, nebo si ovladač slož z vlastních prvků.</span><button onClick={() => open('layouts')}>Vybrat rozložení</button></div>}
  </>
  return <div ref={root} className={'padPanel' + (full ? ' full' : '') + (editing ? ' arranging' : '')} onContextMenu={full && !editing ? e => e.preventDefault() : undefined}>
    <div className="padBar" role="toolbar" aria-label="Ovladač">
      {full && <>
        <button className={'tool ' + (run.active ? 'stop' : 'primary')} aria-label={run.active ? 'Zastavit simulaci' : 'Spustit simulaci'} title={run.active ? 'Zastavit simulaci' : 'Spustit simulaci'} onClick={run.active ? run.stop : run.start}>{run.active ? <Icon name="stop" /> : <><Icon name="play" /><Icon name="screen" /></>}</button>
        {(run.connected || run.driving) && <button className={'tool ' + (run.driving ? 'stop' : 'usb')} aria-label={run.driving ? 'Zastavit auto' : 'Spustit na autě'} title={run.driving ? 'Zastavit program v autě' : 'Spustit program v autě'} onClick={run.driving ? run.stop : run.startCar}>{run.driving ? <Icon name="stop" /> : <><Icon name="play" /><Icon name="pi4" /></>}</button>}
        <span className={'padState' + (run.failure ? ' bad' : '')} role="status">{run.failure || (run.driving ? 'Řídíš skutečné auto' : run.active ? 'Simulace běží' : 'Program neběží')}</span></>}
      <button className="padEditButton" aria-pressed={editing} onClick={() => { edit(!editing); open(''); choose(''); say(null) }}><Icon name="edit" /> {editing ? 'Hotovo' : 'Upravit'}</button>
      <button aria-expanded={drawer === 'layouts'} onClick={() => toggle('layouts')}><Icon name="layout" /> Rozložení</button>
      <div className="spacer" />
      <button className={'padChip' + (snap ? ' on' : '')} aria-expanded={drawer === 'gamepad'} aria-label={snap ? 'Gamepad ' + snap.name + ' je připojený, vyzkoušet' : 'Gamepad není připojený, jak na to'} title={snap ? snap.name + ' · vyzkoušet' : 'Připojit gamepad'} onClick={() => toggle('gamepad')}><i /><Icon name="gamepad" /></button>
      {phone && <button className="tool" aria-expanded={drawer === 'phone'} aria-label="Ovládat z telefonu" title="Ovládat z telefonu" onClick={() => toggle('phone')}><Icon name="phone" /></button>}
      <button className="tool" aria-label={full ? 'Ukončit celou obrazovku' : 'Ovladač na celou obrazovku'} title={full ? 'Ukončit celou obrazovku' : 'Ovladač na celou obrazovku'} onClick={() => setFull(!full)}><Icon name={full ? 'restore' : 'expand'} /></button>
    </div>
    {drawer && <div className="padDrawer">
      <button className="padClose" aria-label="Zavřít" onClick={() => open('')}><Icon name="close" /></button>
      {drawer === 'layouts' && <div className="padLayouts">{[{ id: 'program', name: 'Podle programu', text: 'Prvky, které program čte. Mění se spolu s ním.', pad: padOf({ ...setup, pad: undefined }, code) }, ...layouts.map(l => ({ ...l, pad: layoutPad(l.id) })), { id: 'prazdna', name: 'Prázdná plocha', text: 'Složíš si všechno po svém.', pad: { items: [] } }].map(l =>
        <button key={l.id} onClick={() => layout(l.id)}><Mini pad={l.pad} /><strong>{l.name}</strong><span>{l.text}</span></button>)}</div>}
      {drawer === 'gamepad' && <GamepadTest pad={pad} />}
      {drawer === 'phone' && phone}
    </div>}
    {messages}
    {full && run.active && <CarAsk />}
    <div className="padWork">
      <div className="padStage" ref={board}><Board pad={shown} className={editing ? 'grid' : place ? 'live' : ''} tile={i => editing
        ? <EditTile key={i.id} item={i} chosen={chosen === i.id} choose={() => choose(i.id)} drag={(x, y, size) => drag(pad.items.find(p => p.id === i.id)!, x, y, size)} drop={drop} step={(x, y, size) => step(i, x, y, size)} remove={() => remove(i.id)}
          note={!silent && byName(i) && !use.read.includes(i.name) ? 'nečte se' : ''}><Tile item={i} world={setup.world} address="" code={code} /></EditTile>
        : <PlainTile key={i.id} item={i} world={setup.world} address={address} code={code} />}>
        {!pad.items.length && <p className="padBlank">Plocha je prázdná.</p>}
      </Board>
        {!editing && (place ? <Received pad={pad} code={run.driving ? run.code : code} /> : <p className="padHint">{silent ? '' : 'Spusť program a ovládej ho z plochy, z gamepadu nebo z klávesnice.'}</p>)}</div>
      {editing && <div className="padSide">
        {item && <Settings key={item.id} pad={pad} item={item} code={code} change={change} rename={(i, name) => { if (!rename(i, name, pad)) say({ text: 'Program už jméno ' + name + ' čte. Přejmenoval se jen prvek na ploše.', back: true }) }} remove={() => remove(item.id)} />}
        <section className="padAdd" aria-label="Přidat prvek">{(['Ovládání', 'Obraz', 'Údaje'] as const).map(group => <div key={group}><h4>{group}</h4>{(Object.keys(padKinds) as PadType[]).filter(t => padKinds[t].group === group).map(t => <button key={t} aria-label={'Přidat: ' + padKinds[t].label} onClick={() => add(t)}>＋ {padKinds[t].label}</button>)}</div>)}</section>
        <p className="padHint">Prvek přetáhni, velikost změň za roh. Na klávesnici šipky posouvají, Shift a šipky mění velikost, Delete odebere.</p>
      </div>}
    </div>
  </div>
}
// The news about a gamepad reaches the student in every tab.
export function GamepadNews({ open }: { open: () => void }) {
  const { note } = useGamepad()
  useEffect(() => { if (note) { const t = window.setTimeout(() => gamepads.close(), 7000); return () => window.clearTimeout(t) } }, [note?.id])
  return <div className="padNews" role="status">{note && <div key={note.id}><Icon name="gamepad" /><span>{note.text}</span><button onClick={() => { gamepads.close(); open() }}>Ovladač</button><button aria-label="Zavřít oznámení" onClick={() => gamepads.close()}>×</button></div>}</div>
}
