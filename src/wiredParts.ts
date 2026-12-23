import { analyze, type Circuit } from './model'
import { innerNames, type Index } from './values'

// One output pin can drive a lamp, a motor or a buzzer. The wiring says which of them it is.
export function wireParts(names: Index, circuit?: Circuit) {
  const all = [names, ...innerNames(names)].flatMap(index => [...index.values()])
  const pins = all.filter(item => item.pin !== undefined && !Number.isNaN(item.pin))
  const parts = new Map<number, Set<string>>()
  if (pins.length && circuit?.parts.length) for (const { p, pin, reverse, gpio } of analyze(circuit, '').links)
    for (const n of [pin, reverse, ...gpio]) if (n >= 0) parts.set(n, (parts.get(n) || new Set()).add(p.type))
  for (const item of all) item.parts = item.onboard ? ['led'] : [...parts.get(item.pin ?? NaN) || []]
}
