import { isVector, type PadItem, type PadType, type Vector } from './pad'
import { wayOf } from './carControls'
// The gamepad connected to this computer or phone. The browser shows it only after the first press of a button.
export type Snap = { name: string, index: number, standard: boolean, axes: number[], buttons: number[] }
export const padName = (id = '') => id.replace(/\s*\([^)]*\)?\s*$/, '').replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i, '').trim().slice(0, 40) || 'Gamepad'
export const snapOf = (pad: Gamepad): Snap => ({
  name: padName(pad.id), index: pad.index, standard: pad.mapping === 'standard',
  axes: pad.axes.map(v => Math.round(v * 100) / 100), buttons: pad.buttons.map(b => Math.round((b.value || +b.pressed) * 100) / 100),
})
// Sticks never rest exactly in the middle. The edge of the dead zone starts from zero, so that the car moves off gently.
const rest = (v = 0) => Math.abs(v) < .15 ? 0 : Math.round(Math.sign(v) * Math.min(1, (Math.abs(v) - .15) / .82) * 100)
const down = (s: Snap, n: number) => (s.buttons[n] || 0) > .5
const cross = (s: Snap): Vector => [(+down(s, 15) - +down(s, 14)) * 100, (+down(s, 12) - +down(s, 13)) * 100]
// Cheap gamepads report the whole cross as one axis: −1 is up, every 2/7 is one step to the right, more than 1 is rest.
const hat = (v = 2): Vector => { const n = v < -1.05 || v > 1.05 ? -1 : Math.round((v + 1) * 3.5) % 8; return n < 0 ? [0, 0] : [n > 0 && n < 4 ? 100 : n > 4 ? -100 : 0, n < 2 || n > 6 ? 100 : n > 2 && n < 6 ? -100 : 0] }
function vector(mark: string, s: Snap): Vector {
  if (mark[0] === 'h') return hat(s.axes[+mark.slice(1)])
  const n = +(mark.match(/^v(\d+)/)?.[1] ?? -1), c = cross(s)
  if (mark === 'cross' || mark.endsWith('cross') && (c[0] || c[1])) return c
  return n < 0 ? [0, 0] : [rest(s.axes[n]), rest(-(s.axes[n + 1] || 0))]
}
function amount(mark: string, s: Snap) {
  if (mark === 'triggers') return Math.round(((s.buttons[7] || 0) - (s.buttons[6] || 0)) * 100)
  const n = +mark.slice(1)
  // These triggers rest at one end of their axis.
  if (mark[0] === 't' || mark[0] === 'u') { const v = s.axes[n] ?? 0, share = (mark[0] === 't' ? v + 1 : 1 - v) / 2; return share < .06 ? 0 : Math.round(Math.min(1, share) * 100) }
  // Up on a stick is negative for the browser, forward has to be positive.
  if (mark[0] === 'a') return rest(n % 2 ? -(s.axes[n] || 0) : s.axes[n])
  return Math.round((s.buttons[n] || 0) * 100)
}
export function valueOf(type: PadType, mark: string, s: Snap): unknown {
  if (type === 'joystick') return vector(mark, s)
  if (type === 'dpad') return wayOf(vector(mark, s))
  if (type === 'throttle' || type === 'wheel') return amount(mark, s)
  if (type === 'slider') return mark[0] === 'a' ? Math.round((amount(mark, s) + 100) / 2) : amount(mark, s)
  return Math.abs(amount(mark, s)) > 50
}
// The student moves one part of the gamepad and the control remembers it.
export function learn(item: PadItem, before: Snap, now: Snap): string | null {
  const from = (n: number) => before.axes[n] || 0
  const calm = (n: number) => Math.abs(from(n)) <= .3
  const axis = now.axes.findIndex((v, n) => calm(n) && Math.abs(v - from(n)) > .6 && Math.abs(v) > .6)
  const cross = now.axes.findIndex((v, n) => Math.abs(from(n)) > 1.05 && Math.abs(v) <= 1.05)
  const pedal = now.axes.findIndex((v, n) => !calm(n) && Math.abs(from(n)) <= 1.05 && Math.abs(v - from(n)) > .8)
  const button = now.buttons.findIndex((v, n) => v > .5 && !((before.buttons[n] || 0) > .5))
  if (isVector(item.type)) return cross >= 0 ? 'h' + cross : now.standard && button >= 12 && button <= 15 ? 'cross' : axis >= 0 ? 'v' + (axis & ~1) : null
  const trigger = pedal < 0 ? '' : (from(pedal) < 0 ? 't' : 'u') + pedal
  if (item.type === 'throttle' || item.type === 'wheel') return trigger ? trigger : now.standard && (button === 6 || button === 7) ? 'triggers' : axis >= 0 ? 'a' + axis : null
  if (trigger) return trigger
  if (button >= 0) return 'b' + button
  return axis >= 0 && item.type === 'slider' ? 'a' + axis : null
}
const buttonNames = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Zpět', 'Start', 'stisk levé páčky', 'stisk pravé páčky', 'kříž nahoru', 'kříž dolů', 'kříž vlevo', 'kříž vpravo', 'prostřední tlačítko']
export function markLabel(mark: string): string {
  if (mark === 'none') return 'nic'
  if (mark === 'cross') return 'křížek'
  if (mark === 'triggers') return 'spouště RT vpřed, LT vzad'
  if (mark === 'v0+cross') return 'levá páčka nebo křížek'
  const n = +mark.slice(1)
  if (mark[0] === 'h') return 'křížek (osa ' + (n + 1) + ')'
  if (mark[0] === 't' || mark[0] === 'u') return 'spoušť (osa ' + (n + 1) + ')'
  if (mark[0] === 'v') return n === 0 ? 'levá páčka' : n === 2 ? 'pravá páčka' : 'osy ' + (n + 1) + ' a ' + (n + 2)
  if (mark[0] === 'a') return n < 4 ? (n < 2 ? 'levá' : 'pravá') + ' páčka ' + (n % 2 ? 'nahoru a dolů' : 'do stran') : 'osa ' + (n + 1)
  return buttonNames[n] ? (n < 10 ? 'tlačítko ' : '') + buttonNames[n] : 'tlačítko ' + (n + 1)
}
export const markChoices = (type: PadType) => [...isVector(type) ? ['v0+cross', 'v0', 'v2', 'cross'] : type === 'throttle' ? ['triggers', 'a1', 'a3'] : type === 'wheel' ? ['a0', 'a2', 'triggers']
  : type === 'slider' ? ['b7', 'b6', 'a1', 'a3'] : [...Array(17).keys()].map(n => 'b' + n), 'none']

type View = { snap: Snap | null, note: { id: number, text: string } | null }
class Gamepads {
  view: View = { snap: null, note: null }
  private listeners = new Set<() => void>()
  private timer = 0
  private users = 0
  private index = -1
  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f) } }
  read = () => this.view
  private set(next: Partial<View>) { this.view = { ...this.view, ...next }; this.listeners.forEach(f => f()) }
  private say(text: string) { this.set({ note: { id: (this.view.note?.id || 0) + 1, text } }) }
  close() { this.set({ note: null }) }
  watch() {
    if (!this.users++) {
      window.addEventListener('gamepadconnected', this.begin)
      window.addEventListener('gamepaddisconnected', this.poll)
      if (this.list().length) this.begin()
    }
    return () => {
      if (--this.users) return
      window.removeEventListener('gamepadconnected', this.begin)
      window.removeEventListener('gamepaddisconnected', this.poll)
      window.clearInterval(this.timer)
      this.timer = 0
    }
  }
  private list = () => [...navigator.getGamepads?.() || []].filter((g): g is Gamepad => !!g && g.connected !== false)
  private begin = () => { if (!this.timer) this.timer = window.setInterval(this.poll, 30); this.poll() }
  private poll = () => {
    const all = this.list(), old = this.view.snap, now = all.find(g => g.index === this.index)
    // With two gamepads the one where a button was pressed last drives.
    const other = now && !now.buttons.some(b => b.pressed) ? all.find(g => g !== now && g.buttons.some(b => b.pressed)) : undefined, found = other || now || all[0]
    this.index = found?.index ?? -1
    const snap = found ? snapOf(found) : null
    if (JSON.stringify(snap) !== JSON.stringify(old)) this.set({ snap })
    if (snap && !old) this.say(snap.name + ' je připojený.' + (snap.standard ? '' : ' Prohlížeč nezná rozložení jeho tlačítek, přiřaď je v Ovladači volbou Naučit.'))
    if (snap && old && other) this.say('Teď řídí ' + snap.name + '.')
    if (!snap && old) this.say(old.name + ' se odpojil. Prvky, které ovládal, jsou v klidu.')
    if (!snap) { window.clearInterval(this.timer); this.timer = 0 }
  }
}
export const gamepads = new Gamepads()
