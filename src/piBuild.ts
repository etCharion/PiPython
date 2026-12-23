import { kinds, type Circuit } from './model'
import type { Chapter } from './lesson'
import { piHeader } from './piBoard'
// Projects for the pins of a Raspberry Pi 4. The wiring uses the numbers of the header, P11 is GPIO17.
export type PiSample = { name: string, goal: string, level: number, about: string[], terms: string, real: string, code: string, wiring: number, circuit: Circuit, notes: Chapter[] }
export const black = '#344459', red = '#e34d50', blue = '#2683d5', green = '#14a66f', orange = '#ed9b21', violet = '#8055bf'
export function build(draw: (tools: { module: (type: string, start: number, ...wires: string[]) => void, wire: (a: string, b: string, color?: string) => void, part: (type: string, value: number, ...pins: string[]) => void, led: (gpio: number, column: number) => void }) => void): Circuit {
  const c: Circuit = { parts: [], wires: [] }, used = new Set<number>()
  // Every ground wire takes a free pin, as on a real board.
  const pin = (name: string) => {
    const all = piHeader.flatMap((n, i) => n === name ? [i + 1] : []), free = all.find(n => !used.has(n)) ?? all[0]
    if (free === undefined) return name
    used.add(free)
    return 'P' + free
  }
  const wire = (a: string, b: string, color = a === 'GND' ? black : a === '3V3' || a === 'VBUS' ? red : blue) => { c.wires.push({ a: pin(a), b, color }) }
  const part = (type: string, value: number, ...pins: string[]) => { c.parts.push({ id: String(c.parts.length + 1), type, pins, value }) }
  // A module in row E. Each name is the pin of the board, or a hole, that leads to the next contact.
  const module = (type: string, start: number, ...wires: string[]) => {
    part(type, kinds[type][2], ...wires.map((_, i) => 'E' + (start + i)))
    wires.forEach((from, i) => {
      const name = kinds[type][1][i]
      if (from) wire(from, 'A' + (start + i), name === 'GND' || name === '−' ? black : /^(VCC|VM|\+|\+?5V|3V3)$/.test(name) ? red : i % 2 ? green : blue)
    })
  }
  draw({ wire, part, module, led(gpio, column) {
    wire('GP' + gpio, 'A' + column)
    part('res', 330, 'C' + column, 'C' + (column + 2))
    part('led', 0, 'E' + (column + 2), 'F' + (column + 2))
    wire('GND', 'J' + (column + 2))
  } })
  return c
}
export const button = (gpio: number, column: number) => (t: Parameters<Parameters<typeof build>[0]>[0]) => {
  t.wire('GP' + gpio, 'A' + column, green)
  t.part('button', 0, 'E' + column, 'F' + column)
  t.wire('GND', 'J' + column)
}
export const first = 'Před zapojováním Raspberry Pi vypni a odpoj napájení. Vývody desky snesou nejvýš 3,3 V.'
