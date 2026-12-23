import { carSession } from './carSession'
import { byName, isControl, keeps, marksOf, restValue, viaOf, type Pad, type PadItem, type Vector } from './pad'
import { valueOf, type Snap } from './gamepad'
import { wayOf, type Way } from './carControls'

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const ways: Way[] = ['forward', 'left', 'backward', 'right']
// A button wired to a pull-up gives 0 when pressed, the same as the button USER of the car.
const pulledDown = (code: string, pin: string) => new RegExp('Pin\\(\\s*["\']' + pin + '["\'][^\\n]*PULL_DOWN').test(code)
// Holds the position of every control. The screen, the keyboard and the gamepad move it, the program gets the result.
export class PadDriver {
  view: Record<string, unknown> = {}
  private pad: Pad = { items: [] }
  private code = ''
  private frozen = false
  private fed: Record<string, unknown> = {}
  private typing = new Map<string, { key: string, timer: number }>()
  private listeners = new Set<() => void>()
  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f) } }
  read = () => this.view
  private put(id: string, value: unknown) { this.view = { ...this.view, [id]: value }; this.listeners.forEach(f => f()) }
  value(i: PadItem) { return i.id in this.view ? this.view[i.id] : restValue(i.type) }
  // Controls of the gamepad that have to pass through the middle before they drive again.
  private wait = new Set<string>()
  private source = -1
  // Nobody watches the controller behind another window or a dialog.
  private away = () => typeof document !== 'undefined' && (!document.hasFocus?.() || !!document.querySelector?.('.modal, dialog[open]'))
  // While tiles are being arranged, nothing may drive the car.
  freeze(on: boolean) {
    if (on && !this.frozen) this.rest()
    this.frozen = on
  }
  use(pad: Pad, code: string) {
    const old = this.pad
    this.code = code
    if (old !== pad) {
      for (const i of old.items) {
        const now = pad.items.find(x => x.id === i.id)
        // A control that disappeared or speaks differently first lets go of what it held.
        if (!now || now.type !== i.type || now.name !== i.name || !same([now.via, now.keys, now.pin], [i.via, i.keys, i.pin])) {
          this.set(i, restValue(i.type))
          const { [i.id]: _, ...rest } = this.view
          this.view = rest
          delete this.fed[i.id]
        }
      }
      this.pad = pad
      if (carSession.view.place) for (const i of pad.items) if (byName(i) && !(i.name in carSession.view.controls)) carSession.control(i.name, this.value(i))
      this.listeners.forEach(f => f())
    }
  }
  private pinValue(i: PadItem, value: unknown) {
    return i.type === 'slider' ? Math.round(+(value as number) * 40.95) : pulledDown(this.code, i.pin!) ? +!!value : +!value
  }
  // The first values of a program that has just started. The car must not set off on its own.
  begin(pad: Pad) {
    this.rest()
    // A sentence is a command that was already said and nobody sees it any more.
    for (const i of pad.items) if (i.type === 'speech') this.set(i, '')
    const controls: Record<string, unknown> = {}, inputs: Record<string, unknown> = {}
    for (const i of pad.items) {
      if (byName(i)) controls[i.name] = this.value(i)
      if (isControl(i.type) && viaOf(i) === 'pin' && i.pin) inputs[i.pin] = this.pinValue(i, this.value(i))
    }
    return { controls, inputs }
  }
  set(i: PadItem, value: unknown) {
    if (this.frozen && !same(value, restValue(i.type)) || same(this.value(i), value)) return
    this.put(i.id, value)
    const via = viaOf(i)
    if (via === 'keys') return this.type(i, i.type === 'button' ? value ? i.keys?.[0] : '' : this.keyFor(i, value))
    if (!carSession.view.place) return
    if (via === 'pin') { if (i.pin) carSession.input(i.pin, this.pinValue(i, value)) }
    else carSession.control(i.name, value)
  }
  private keyFor(i: PadItem, value: unknown) {
    const way = i.type === 'dpad' ? value as Way : wayOf(value as Vector)
    return i.keys?.[ways.indexOf(way)] || ''
  }
  // A held control repeats its key like a real keyboard, only slower, so that the program keeps up.
  private type(i: PadItem, key = '') {
    const old = this.typing.get(i.id)
    if (old?.key === key) return
    if (old) {
      window.clearInterval(old.timer)
      this.typing.delete(i.id)
      carSession.hold(old.key, false)
    }
    // The program may start to listen only while the arrow is already held.
    if (!key || !carSession.view.place) return
    carSession.key(key)
    carSession.hold(key, true)
    // A button is pressed once, a direction lasts as long as the finger.
    this.typing.set(i.id, { key, timer: i.type === 'button' ? 0 : window.setInterval(() => carSession.key(key, true), 180) })
  }
  rest(only?: (i: PadItem) => boolean) {
    for (const i of this.pad.items) if (isControl(i.type) && !keeps(i) && (!only || only(i))) {
      this.set(i, restValue(i.type))
      if (i.id in this.fed && !same(this.fed[i.id], restValue(i.type))) this.wait.add(i.id)
    }
  }
  // Everything that no gamepad holds, for a tab that is being closed.
  letGo() { this.rest(i => !(i.id in this.fed) || same(this.fed[i.id], restValue(i.type))) }
  // Positions of sliders and switches that somebody moved on another screen.
  adopt(values: Record<string, unknown>) {
    for (const i of this.pad.items) if (byName(i) && ['slider', 'switch'].includes(i.type) && typeof values[i.name] === typeof restValue(i.type) && !same(this.value(i), values[i.name])) {
      this.put(i.id, values[i.name])
      carSession.moved(i.name, values[i.name])
    }
  }
  feed(snap: Snap | null) {
    const blocked = this.frozen || !!snap && this.away(), fresh = !!snap && snap.index !== this.source
    this.source = snap ? snap.index : -1
    const marks = marksOf(this.pad.items, snap?.standard !== false)
    for (const i of this.pad.items) {
      const mark = marks[i.id]
      if (!mark || mark === 'none') continue
      const before = this.fed[i.id] ?? restValue(i.type), now = snap ? valueOf(i.type, mark, snap) : restValue(i.type)
      const calm = same(now, restValue(i.type))
      if (calm) this.wait.delete(i.id)
      // A gamepad that is just being connected, or is held during a pause, first has to be let go.
      else if (fresh || blocked) { if (!keeps(i)) this.wait.add(i.id); if (!same(before, now)) this.fed[i.id] = now; if (!keeps(i) && (blocked || !same(before, restValue(i.type)))) this.set(i, restValue(i.type)); continue }
      if (this.wait.has(i.id)) { this.fed[i.id] = now; continue }
      if (same(before, now)) continue
      this.fed[i.id] = now
      if (i.type === 'switch') { if (now) this.set(i, !this.value(i)) }
      else this.set(i, now)
    }
    if (!snap) { this.fed = {}; this.wait.clear() }
  }
}
export const padDriver = new PadDriver()
// The car must not drive on when nobody can see the controls.
export function guardWindow() {
  const leave = () => padDriver.rest(), hide = () => { if (document.hidden) padDriver.rest() }
  window.addEventListener('blur', leave)
  window.addEventListener('pagehide', leave)
  document.addEventListener('visibilitychange', hide)
  return () => { window.removeEventListener('blur', leave); window.removeEventListener('pagehide', leave); document.removeEventListener('visibilitychange', hide) }
}
