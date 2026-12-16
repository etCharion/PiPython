import * as B from 'blockly/core'
import { defs, imports, matchLine, inspect } from './python'
import { codeOf, kind, state, symbols, expression } from './values'
export type Port = 'next' | 'yes' | 'no'
type Edge = { from: B.BlockSvg; to: B.BlockSvg; port: Port }
export const captions = { next: 'Pokračovat', yes: 'Ano', no: 'Ne' }
const ports: Port[] = ['next', 'yes', 'no']
export function links(b: B.Block): Partial<Record<Port, string>> {
  try {
    return JSON.parse(b.data || '{}') || {}
  } catch {
    return {}
  }
}
export function edges(w: B.WorkspaceSvg) {
  const result: Edge[] = []
  for (const from of w.getAllBlocks(false)) {
    if (from.outputConnection) continue
    const targets = links(from)
    for (const port of ports) {
      const id = targets[port],
        to = id && w.getBlockById(id)
      if (to && to.previousConnection && !to.getParent() && !branch(from, port))
        result.push({ from, to, port })
    }
  }
  return result
}
function branch(b: B.Block, port: Port) {
  if (port === 'next') return b.getNextBlock()
  if (port === 'yes') return b.getInputTargetBlock('body')
  return ['else', 'elif'].includes(b.getNextBlock()?.type.slice(3) || '') ? b.getNextBlock() : null
}
export function join(w: B.WorkspaceSvg, from: B.BlockSvg, port: Port, to: B.BlockSvg | null) {
  const data = links(from)
  if (to) {
    if (!to.previousConnection || to.getParent()) return 'Vyber první příkaz samostatné skupiny.'
    if (branch(from, port)) return 'Tady už je připojený blok. Nejdřív ho odpoj.'
    const graph = edges(w).filter((e) => e.from !== from || e.port !== port)
    if (graph.some((e) => e.to === to)) return 'Do této skupiny už jedna šipka vede.'
    const seen = new Set<B.Block>()
    function reaches(b: B.Block): boolean {
      if (b === from) return true
      if (seen.has(b)) return false
      seen.add(b)
      return b.getChildren(false).some(reaches) || graph.some((e) => e.from === b && reaches(e.to))
    }
    if (reaches(to)) return 'Šipka by vytvořila cyklus. Použij blok smyčky.'
    data[port] = to.id
  } else delete data[port]
  const old = from.data
  from.data = JSON.stringify(data)
  B.Events.fire(new B.Events.BlockChange(from, 'data', null, old, from.data))
  return ''
}
export function compile(w: B.WorkspaceSvg, main: B.BlockSvg) {
  const all = edges(w),
    visited = new Set<string>(),
    missing = new Set<string>()
  const lines: string[] = [],
    ids: Record<number, string> = {},
    issues: string[] = []
  const target = (b: B.Block, port: Port) => all.find((e) => e.from === b && e.port === port)?.to
  function emit(text: string, level: number, b: B.Block) {
    lines.push('    '.repeat(level) + text)
    ids[lines.length] = b.id
  }
  function walk(first: B.Block | null, level = 0) {
    for (let b: B.Block | null = first; b; b = b.getNextBlock() || target(b, 'next') || null) {
      if (visited.has(b.id)) {
        issues.push('Opakovaný odkaz. Zkontroluj šipky.')
        break
      }
      visited.add(b.id)
      const key = kind(b)
      if (key === 'main') continue
      emit(codeOf(b, missing), level, b)
      if (defs[key]?.body) {
        const body = b.getInputTargetBlock('body') || target(b, 'yes')
        if (body) walk(body, level + 1)
        else emit('pass', level + 1, b)
        const no = target(b, 'no')
        if (no) {
          emit('else:', level, b)
          walk(no, level + 1)
        }
      }
    }
  }
  walk(main)
  const pre = imports(lines.join('\n'))
  const pins = new Map<string, string>()
  for (const b of w.getAllBlocks(false)) {
    if (!visited.has(b.id)) continue
    if (['button', 'led', 'adc', 'tm', 'pwm'].includes(kind(b))) {
      const name = b.getFieldValue('f0')
      if (name && pins.has(name)) issues.push('Název ' + name + ' patří více součástkám. Zvol odlišná jména.')
      pins.set(name, kind(b))
    }
  }
  for (const b of w.getAllBlocks(false)) {
    if (!visited.has(b.id) || !['on', 'off', 'toggle', 'write'].includes(kind(b))) continue
    const name = b.getFieldValue('f0')
    if (pins.get(name) === 'button') issues.push(name + ' je vstup. Použij ' + name + '.value() pro čtení.')
  }
  const mapping = Object.fromEntries(Object.entries(ids).map(([k, v]) => [Number(k) + pre.length, v]))
  const code = pre.concat(lines).join('\n')
  if (missing.size) issues.push('Doplň bílá políčka v aktivních blocích (' + missing.size + ').')
  const disconnected = w.getTopBlocks(false).filter((b) => !visited.has(b.id)).length
  const spatial = all.length > 0 || disconnected > 0
  return { code, mapping, visited, issues, disconnected, spatial }
}
export function restore(w: B.WorkspaceSvg, project: any) {
  let mapping: Record<number, string> = {}
  if (project.layout?.version === 2) {
    try {
      B.serialization.workspaces.load(project.layout, w)
      const roots = w.getBlocksByType('pi_main', false) as B.BlockSvg[]
      if (roots.length === 1) {
        roots[0].setDeletable(false)
        return { main: roots[0], mapping: project.layout.lines || {} }
      }
    } catch {
      /* Older projects can always be rebuilt from their Python. */
    }
    w.clear()
  }
  const main = w.newBlock('pi_main')
  main.initSvg()
  main.render()
  main.moveBy(36, 28)
  let prev = main,
    indent = 0
  const stack: { indent: number; last: B.BlockSvg }[] = []
  const { starts } = inspect(project.code)
  const funcs = new Set([...String(project.code).matchAll(/^\s*def\s+(\w+)/gm)].map((m) => m[1]))
  project.code.split('\n').forEach((s: string, i: number) => {
    if (!s.trim()) return
    const leading = s.match(/^\s*/)![0].replace(/\t/g, '    ').length
    const text = s.trim(),
      { id, fields } = matchLine(text)
    const supported =
      (starts.has(i + 1) || /^(else:|elif |except|finally:|#)/.test(text)) &&
      (!defs[id].body || text.endsWith(':'))
    let entry: any = supported ? state(id, fields) : state('raw', [text])
    if (id === 'raw' && funcs.has(text.split('(')[0])) {
      const call = expression(text)
      if (call?.extraState.op === 'call') {
        call.extraState.output = false
        entry = call
      }
    }
    if (leading > indent && !prev.getInput('body'))
      entry = state('raw', [' '.repeat(leading - indent) + text])
    const b = B.serialization.blocks.append(entry, w) as B.BlockSvg
    if (leading > indent && prev.getInput('body')) {
      stack.push({ indent, last: prev })
      indent = leading
      prev.getInput('body')!.connection!.connect(b.previousConnection!)
    } else {
      while (stack.length && leading < indent) {
        const frame = stack.pop()!
        prev = frame.last
        indent = frame.indent
      }
      prev.nextConnection!.connect(b.previousConnection!)
    }
    mapping[i + 1] = b.id
    prev = b
  })
  return { main, mapping }
}
export function paint(w: B.WorkspaceSvg, root: SVGGElement) {
  root.replaceChildren()
  const svg = (tag: string, attrs: Record<string, string>) => {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag)
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v)
    root.append(n)
    return n
  }
  for (const { from, to, port } of edges(w)) {
    const a = from.getBoundingRectangleWithoutChildren(),
      b = to.getBoundingRectangleWithoutChildren()
    const x = a.right,
      y = a.top + (port === 'no' ? 42 : 19),
      u = b.left,
      v = b.top + 22
    const color = { next: '#a11348', yes: '#06745a', no: '#be5713' }[port]
    const bend = Math.max(42, Math.abs(x - u) * 0.35)
    svg('path', {
      d:
        'M' +
        x +
        ' ' +
        y +
        ' C' +
        (x + bend) +
        ' ' +
        y +
        ' ' +
        (u - bend) +
        ' ' +
        v +
        ' ' +
        (u - 5) +
        ' ' +
        v,
      fill: 'none',
      stroke: color,
      'stroke-width': '3',
    })
    svg('path', { d: 'M' + u + ' ' + v + 'l-12 -7v14z', fill: color })
    svg('circle', { cx: String(x), cy: String(y), r: '5', fill: color })
    if (port !== 'next')
      svg('text', {
        x: String(x + 7),
        y: String(y - 6),
        fill: color,
        'font-size': '14',
        'font-weight': 'bold',
      }).textContent = captions[port]
  }
}
export function refreshNames(w: B.WorkspaceSvg) {
  const idx = symbols(w)
  for (const b of w.getBlocksByType('pi_value', false)) {
    const shape = (b as any).shape
    const item = idx.get(b.getFieldValue('name'))
    if (shape?.op === 'symbol' && item && b.getColour().toLowerCase() !== item.color.toLowerCase())
      b.setColour(item.color)
  }
  return idx
}
