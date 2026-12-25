import { parser } from '@lezer/python'
import type { SyntaxNode } from '@lezer/common'
import { breathing } from './library'
// MicroPython in the browser has no threads. Every function of a program that starts threads gets
// a twin, a generator that hands over after each command. The simulation then switches between the
// twins and the main program. The names _pie_* are defined in carPython.js.
export type Twin = { row: number, before?: boolean, lines: string[], map: number[] }
const mark = '\u0001'
const plainCalls = new Set(['print', 'range', 'len', 'int', 'float', 'str', 'bool', 'list', 'dict', 'tuple', 'set', 'abs', 'min', 'max', 'round', 'sum', 'sorted', 'enumerate', 'zip', 'isinstance', 'type', 'super', 'open'])
export const usesThreads = (code: string) => /\b(threading|Thread|Timer)\b|\.when_\w+\s*=/.test(code)
// A method taken without a call, such as target=self.work, remembers where its twin is.
export function threadTargets(code: string) {
  if (!usesThreads(code)) return code
  const tree = parser.parse(code), methods = new Set<string>()
  const edits: { from: number, to: number, text: string }[] = []
  const text = (n?: SyntaxNode | null) => n ? code.slice(n.from, n.to) : ''
  tree.iterate({ enter(ref) {
    if (ref.name === 'FunctionDefinition') {
      let owner = ref.node.parent
      if (owner?.name === 'DecoratedStatement') owner = owner.parent
      if (owner?.parent?.name === 'ClassDefinition') methods.add(text(ref.node.getChild('VariableName')))
    }
  } })
  const assigned = (n: SyntaxNode) => {
    for (let x: SyntaxNode | null = n; x?.parent; x = x.parent) {
      if (/^(DeleteStatement|ForStatement)$/.test(x.parent.name) && x.name !== 'Body') {
        let y = x.prevSibling
        while (y && y.name !== 'in') y = y.prevSibling
        return !y
      }
      if (/^(AssignStatement|UpdateStatement)$/.test(x.parent.name)) {
        for (let y = x.nextSibling; y; y = y.nextSibling) if (/^(AssignOp|UpdateOp)$/.test(y.name)) return true
        return false
      }
      if (/Statement$|^Body$/.test(x.parent.name)) return false
    }
    return false
  }
  tree.iterate({ enter(ref) {
    const n = ref.node
    if (/String/.test(n.name)) return false
    if (n.name === 'MemberExpression' && n.lastChild?.name === 'PropertyName' && methods.has(text(n.lastChild)) &&
      !(n.parent?.name === 'CallExpression' && n.parent.firstChild?.from === n.from && n.parent.firstChild.to === n.to) &&
      n.parent?.name !== 'MemberExpression' && !/^super\b/.test(text(n)) && !text(n).includes('\n') && !assigned(n))
      edits.push({ from: n.from, to: n.to, text: '_pie_bound(' + text(n.firstChild) + ',"' + text(n.lastChild) + '")' })
    if (n.name === 'LambdaExpression' && /^(Thread|Timer|threading\.(Thread|Timer))$/.test(text(n.parent?.parent?.firstChild)) && !text(n).includes('\n')) {
      // A lambda cannot hand over, but the call inside it returns the generator of its twin.
      const body = n.lastChild!, twin = new Printer(code).text(body).match(/^\(yield from (_pie_.*)\)$/)?.[1]
      if (twin && !twin.includes('yield')) edits.push({ from: n.from, to: n.to, text: '_pie_lambda(' + text(n) + ',lambda' + code.slice(n.from + 6, body.from) + twin + ')' })
      return false
    }
  } })
  for (const e of edits.sort((a, b) => b.from - a.from)) code = code.slice(0, e.from) + e.text + code.slice(e.to)
  return code
}
class Printer {
  private starts = [0]
  constructor(private code: string, private step: (row: number) => string = () => '0') {
    for (let i = 0; i < code.length; i++) if (code[i] === '\n') this.starts.push(i + 1)
  }
  row(pos: number) {
    let low = 0, high = this.starts.length - 1
    while (low < high) { const mid = (low + high + 1) >> 1; if (this.starts[mid] <= pos) low = mid; else high = mid - 1 }
    return low + 1
  }
  // Every new line of the source carries its number, inserted lines borrow the number of their command.
  private raw(from: number, to: number) {
    let out = ''
    for (let i = from; i < to; i++) out += this.code[i] === '\n' ? '\n' + mark + this.row(i + 1) + mark : this.code[i]
    return out
  }
  private inside(n: SyntaxNode, from = n.from, to = n.to) {
    let out = '', pos = from
    for (let x = n.firstChild; x; x = x.nextSibling) {
      if (x.from < pos || x.to > to) continue
      out += this.raw(pos, x.from) + this.text(x)
      pos = x.to
    }
    return out + this.raw(pos, to)
  }
  private indent(n: SyntaxNode) { return this.code.slice(this.starts[this.row(n.from) - 1], n.from) }
  text(n: SyntaxNode): string {
    const inner = n.name === 'DecoratedStatement' ? n.getChild('FunctionDefinition') : null
    if (inner) {
      const twin = this.twin(inner, false), gap = '\n' + mark + this.row(inner.from) + mark + this.indent(inner)
      if (twin) return twin + '\n' + mark + this.row(n.from) + mark + this.indent(n) + this.raw(n.from, inner.from) + this.register(inner) + gap + this.raw(inner.from, n.to)
    }
    if (n.name === 'FunctionDefinition' || n.name === 'ClassDefinition' || n.name === 'DecoratedStatement') {
      const end = n.from + this.code.slice(n.from, n.to).trimEnd().length, own = this.raw(n.from, end), twin = n.name === 'FunctionDefinition' && this.twin(n)
      return twin ? own + '\n' + mark + this.row(n.from) + mark + this.indent(n) + twin + this.raw(end, n.to) : own + this.raw(end, n.to)
    }
    // A comprehension, a lambda and a text cannot hand over from inside.
    if (/Comprehension|Lambda|String/.test(n.name)) return this.raw(n.from, n.to)
    if (n.name === 'CallExpression') return this.call(n)
    if (!n.name.endsWith('Statement')) return this.inside(n)
    const indent = this.indent(n), alone = !indent.trim(), row = this.row(n.from)
    const next = '\n' + mark + row + mark + indent
    let body = this.inside(n)
    if (n.name === 'WhileStatement') {
      const test = n.firstChild!.nextSibling!, block = n.getChild('Body')!
      body = 'while (yield ' + this.step(row) + ') or (' + this.text(test) + ')' + this.raw(test.to, block.from) + this.inside(n, block.from)
      return body
    }
    let before = 'yield ' + this.step(row)
    if (n.name === 'WithStatement' && alone) {
      const lock = n.firstChild?.nextSibling
      if (lock && /^(VariableName|MemberExpression)$/.test(lock.name)) before += next + 'yield from _pie_free(' + this.raw(lock.from, lock.to) + ')'
    }
    return before + (alone ? next : '; ') + body
  }
  private call(n: SyntaxNode) {
    const f = n.firstChild!, args = n.getChild('ArgList')
    if (!args) return this.inside(n)
    const list = this.inside(args).slice(1, -1).replace(/,\s*$/, '')
    if (f.name === 'MemberExpression' && f.lastChild?.name === 'PropertyName') {
      const owner = f.firstChild!
      const member = '"' + this.code.slice(f.lastChild.from, f.lastChild.to) + '"' + (list.trim() ? ',' + list : '')
      if (/^super\(\)$/.test(this.code.slice(owner.from, owner.to))) {
        let method: SyntaxNode | null = n
        while (method && !(method.name === 'FunctionDefinition' && /^(ClassDefinition)$/.test((method.parent?.name === 'DecoratedStatement' ? method.parent.parent : method.parent)?.parent?.name || ''))) method = method.parent
        const home = method && (method.parent!.name === 'DecoratedStatement' ? method.parent!.parent! : method.parent!).parent!
        const own = method?.getChild('ParamList')?.getChild('VariableName'), title = home?.getChild('VariableName')
        if (own && title) return '(yield from _pie_super(super(),' + this.raw(title.from, title.to) + ',' + this.raw(own.from, own.to) + ',' + member + '))'
        return this.raw(f.from, f.to) + '(' + list + ')'
      }
      return '(yield from _pie_method(' + this.text(owner) + ',' + member + '))'
    }
    if (f.name !== 'VariableName' || plainCalls.has(this.code.slice(f.from, f.to))) return this.inside(n)
    return '(yield from _pie_call(' + this.raw(f.from, f.to) + (list.trim() ? ',' + list : '') + '))'
  }
  register(n: SyntaxNode) { const title = n.getChild('VariableName')!; return '@_pie_reg(_t_' + this.code.slice(title.from, title.to) + ')' }
  twin(n: SyntaxNode, listed = true): string {
    const title = n.getChild('VariableName'), body = n.getChild('Body')
    if (!title || !body || n.firstChild?.name === 'async') return ''
    // A generator of the student has its own way of handing over.
    let own = false
    body.cursor().iterate(x => { if (/^(FunctionDefinition|LambdaExpression)$/.test(x.name)) return false; if (/^Yield/.test(x.name)) own = true })
    if (own) return ''
    const name = this.code.slice(title.from, title.to), indent = this.indent(n), row = this.row(n.from)
    let text = this.raw(n.from, title.from) + '_t_' + name + this.raw(title.to, body.from) + this.inside(body).replace(/\s+$/, '')
    if (listed) text += '\n' + mark + row + mark + indent + '_pie_twins[' + name + '] = _t_' + name
    return text
  }
}
export function threadTwins(code: string, step: (row: number) => string, all = usesThreads(code)): Twin[] {
  if (!all) return []
  const printer = new Printer(code, step), twins: Twin[] = []
  const split = (text: string, start: number) => {
    const lines: string[] = [], map: number[] = []
    let row = start
    for (const part of text.split('\n')) {
      const own = part.match(/^\u0001(\d+)\u0001/)
      if (own) row = +own[1]
      lines.push(own ? part.slice(own[0].length) : part)
      map.push(row)
    }
    return { lines, map }
  }
  parser.parse(code).iterate({ enter(ref) {
    const n = ref.node
    if (n.name !== 'FunctionDefinition') return
    const outer = n.parent?.name === 'DecoratedStatement' ? n.parent : null
    const text = printer.twin(n, !outer)
    if (!text) return
    const start = printer.row(n.from), first = outer || n
    const column = code.slice(code.lastIndexOf('\n', first.from - 1) + 1, first.from)
    if (outer) twins.push({ row: printer.row(outer.from), before: true, ...split(column + text, start) },
      { row: start, before: true, lines: [column + printer.register(n)], map: [start] })
    else twins.push({ row: printer.row(n.from + code.slice(n.from, n.to).trimEnd().length), ...split(column + text, start) })
  } })
  // An inner function ends where its owner ends, its twin must stand first.
  return twins.reverse()
}
/** A program from the library for the simulation. Its functions get twins too, so a thread can start it. */
export function simulated(name: string, code: string, threads: boolean) {
  if (!threads) return breathing(code)
  const base = threadTargets(code), lines = breathing(base).split('\n'), end: string[] = []
  for (const twin of threadTwins(base, row => '_pie_inside("' + row + ' programu ' + name + '")', true)) {
    // At the end of the file a twin does not move the lines that an error reports.
    if (!twin.before && /^(async\s+)?def /.test(twin.lines[0])) end.push(...twin.lines)
    else lines.splice(twin.row - (twin.before ? 1 : 0), 0, ...twin.lines)
  }
  return [...lines, ...end].join('\n') + '\n'
}
