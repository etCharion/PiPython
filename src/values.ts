import * as B from 'blockly/core'
import { parser } from '@lezer/python'
import { defs, groups, render } from './python'

export const named = [
  'led',
  'button',
  'adc',
  'tm',
  'pwm',
  'def',
  'set',
  'list',
  'tuple',
  'dict',
  'rand',
  'map',
  'read',
  'analog',
  'ticks',
  'diff',
]
const targets: Record<string, [number, string]> = {
  on: [0, 'led'],
  off: [0, 'led'],
  toggle: [0, 'led'],
  write: [0, 'led'],
  read: [1, 'button'],
  analog: [1, 'adc'],
  freq: [0, 'pwm'],
  duty: [0, 'pwm'],
}
const labels = {
  led: 'výstup',
  button: 'vstup',
  adc: 'ADC',
  tm: 'displej',
  pwm: 'PWM',
  list: 'seznam',
  dict: 'slovník',
  tuple: 'n-tice',
  def: 'funkce',
}
const colors = {
  led: '#087759',
  button: '#1165ab',
  adc: '#087c81',
  tm: '#267894',
  pwm: '#8a4c99',
  list: '#ae571c',
  dict: '#897017',
  tuple: '#b95836',
  def: '#824da5',
}
const modules = {
  machine: ['Pin', 'ADC', 'PWM', 'Pin, ADC, PWM', 'Pin, PWM', 'Pin, ADC', 'I2C', 'SPI', 'UART', 'Timer'],
  time: ['sleep', 'sleep_ms', 'sleep, sleep_ms', 'ticks_ms', 'ticks_diff'],
  random: ['randint', 'choice', 'random', 'uniform'],
  tm1637: ['TM1637'],
  math: ['sqrt', 'pi', 'sin', 'cos'],
  sys: ['version', 'platform'],
  os: ['listdir', 'remove'],
  json: ['loads', 'dumps'],
}
const identifier = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, '_')
const isName = (s: string) =>
  /^[a-zA-Z_]\w*$/.test(s) &&
  !/^(if|else|elif|for|in|while|def|try|except|finally|return|True|False|None|class|and|or|not|import|from|as|break|continue|pass|is|global|del|lambda|yield|raise|with|assert|async|await|nonlocal)$/.test(
    s,
  )
export type SymbolInfo = { name: string; id: string; args: string[]; color: string; label: string }
export type Index = Map<string, SymbolInfo>
const indices = new WeakMap<B.Workspace, Index>()
function indexOf(b: B.Block): Index {
  return indices.get((b.workspace as B.WorkspaceSvg).targetWorkspace || b.workspace) || new Map()
}
export const kind = (b: B.Block) => b.type.slice(3)
export function symbols(w: B.Workspace) {
  const idx: Index = new Map()
  for (const b of w.getAllBlocks(false)) {
    const id = kind(b)
    if (!named.includes(id) && !['range', 'for'].includes(id)) continue
    for (const name of String(b.getFieldValue('f0') || '')
      .split(',')
      .map((x) => x.trim())) {
      if (!name || !isName(name)) continue
      const args =
        id === 'def'
          ? String(b.getFieldValue('f1') || '')
              .split(',')
              .map((s) => s.trim().split('=')[0])
              .filter(Boolean)
          : []
      if (!idx.has(name) || labels[id])
        idx.set(name, {
          id,
          name,
          args,
          label: labels[id] || 'proměnná',
          color: colors[id] || groups['Proměnné'],
        })
    }
  }
  indices.set(w, idx)
  return idx
}
function choices(b: B.Block, type: string) {
  const all = [...indexOf(b).values()]
  if (type === 'module') return Object.keys(modules)
  if (type === 'member') return modules[b.getFieldValue('f0')] || []
  if (type === 'button' || type === 'led')
    return all
      .filter((x) => ['led', 'button'].includes(x.id))
      .sort((a, b) => Number(b.id === type) - Number(a.id === type))
      .map((x) => x.name)
  return all.filter((x) => x.id === type || !type).map((x) => x.name)
}
class Choice extends B.FieldDropdown {
  constructor(block: B.Block, type: string, initial: string) {
    super(function (this: B.FieldDropdown) {
      const items = choices(block, type)
      const values = [
        ...new Set([...items, (this as Choice).pending || this.getValue() || initial].filter(Boolean)),
      ]
      const opts = values.map((name) => {
        const info = indexOf(block).get(name)
        return [
          info && ['button', 'led'].includes(info.id)
            ? name + ' · ' + info.label + (type === 'led' && info.id === 'button' ? ' (jen čtení)' : '')
            : name,
          name,
        ] as [string, string]
      })
      return [...opts, ['Vlastní…', '__custom__'] as [string, string]]
    })
    this.setValue(initial)
    this.setValidator((v) => {
      if (type === 'led' && indexOf(block).get(v)?.id === 'button') {
        window.alert(
          'Tlačítko je vstup. Jeho stav přečteš blokem ' +
            v +
            '.value() v Ovládání. Zapínat nebo přepínat lze výstup, například LED.',
        )
        return null
      }
      if (v !== '__custom__') return v
      return prompt('Napiš vlastní název nebo výběr oddělený čárkou', this.getValue() || '')?.trim() || null
    })
  }
  private pending?: string
  protected doValueUpdate_(v: string) {
    this.pending = v
    this.getOptions(false)
    super.doValueUpdate_(v)
    this.pending = undefined
  }
  protected doClassValidation_(v: string) {
    return v || null
  }
}
class Suggest extends B.FieldTextInput {
  protected getText_() {
    return this.getValue() || '\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0'
  }
  protected showEditor_(e?: Event, quiet?: boolean, focus?: boolean) {
    super.showEditor_(e, quiet, focus)
    const el = this.htmlInput_,
      b = this.getSourceBlock()
    if (!el || !b) return
    const dl = document.createElement('datalist')
    dl.id = 'names-' + crypto.randomUUID()
    const idx = indexOf(b)
    for (const x of idx.values()) {
      const option = document.createElement('option')
      option.value = x.name
      option.label = x.label
      dl.appendChild(option)
    }
    el.parentNode?.appendChild(dl)
    el.setAttribute('list', dl.id)
  }
}
export function slot(id: string, i: number) {
  if (i === 0 && named.includes(id)) return ''
  if (
    ['import', 'module', 'def', 'comment', 'raw', 'global', 'increase', 'list', 'dict'].includes(id) &&
    !(id === 'increase' && i === 1)
  )
    return ''
  if (id === 'button' && i === 2) return ''
  if (['range', 'for'].includes(id) && !i) return ''
  if ((id.startsWith('tm_') && i === 0) || targets[id]?.[0] === i) return ''
  if (['if', 'elif', 'while'].includes(id)) return 'Boolean'
  if (
    [
      'ms',
      'sec',
      'button',
      'led',
      'adc',
      'pwm',
      'tm',
      'rand',
      'map',
      'freq',
      'duty',
      'ticks',
      'diff',
      'range',
      'increase',
    ].includes(id)
  )
    return 'Number'
  return 'Any'
}
function addInput(b: B.Block, name: string, check: string, label = '') {
  const i = b.appendValueInput(name)
  if (label.trim()) i.appendField(label.trim())
  if (check !== 'Any') i.setCheck(check)
}
const allTypes = ['Number', 'Boolean', 'String', 'List', 'Object']
type Shape = { op: string; name: string; args: string[]; color?: string; output?: boolean; check?: string }
function defineValue(b: B.Block, s: Shape) {
  const { op, name, args, output = true } = s
  ;(b as any).shape = s
  b.setColour(s.color || groups['Proměnné'])
  if (output) {
    b.setOutput(true, s.check || allTypes)
    if (!s.check) b.setOutputShape(2)
  } else {
    b.setPreviousStatement(true)
    b.setNextStatement(true)
  }
  b.setInputsInline(true)
  if (op === 'symbol') {
    b.appendDummyInput().appendField(new B.FieldLabelSerializable(name), 'name')
  } else if (op === 'call') {
    b.appendDummyInput().appendField(new B.FieldLabelSerializable(name), 'name').appendField('(')
    args.forEach((v, i) => addInput(b, 'a' + i, 'Any', v))
    b.appendDummyInput().appendField(')')
  } else if (op === 'method') {
    b.appendDummyInput()
      .appendField(new Choice(b, name === 'value' ? 'button' : 'adc', args[0]), 'name')
      .appendField('.' + name + '()')
  } else if (op === 'binary') {
    const bool = s.check === 'Boolean'
    const ops = bool ? ['==', '!=', '<', '>', '<=', '>=', 'and', 'or'] : ['+', '-', '*', '/', '//', '%', '**']
    addInput(b, 'a0', 'Any')
    b.appendDummyInput().appendField(new B.FieldDropdown(ops.map((v) => [v, v] as [string, string])), 'name')
    b.setFieldValue(name, 'name')
    addInput(b, 'a1', 'Any')
  } else if (op === 'item') {
    addInput(b, 'a0', 'Any')
    addInput(b, 'a1', 'Any', '[')
    b.appendDummyInput().appendField(']')
  }
}
export function initBlocks() {
  B.Blocks.pi_main = {
    init(this: B.BlockSvg) {
      this.appendDummyInput().appendField('▶  main')
      this.setNextStatement(true)
      this.setColour('#97143c')
      this.setDeletable(false)
      this.setTooltip('Začátek programu. Připoj blok pod main nebo pokračuj šipkou.')
      this.contextMenu = false
    },
  }
  B.Blocks.pi_value = {
    init() {},
    saveExtraState() {
      return this.shape
    },
    loadExtraState(s: Shape) {
      defineValue(this, s)
    },
  }
  for (const check of ['Boolean', 'Number', 'Any']) {
    B.Blocks['pi_slot' + check] = {
      init(this: B.Block) {
        this.setOutput(true, check === 'Any' ? allTypes : check)
        if (check === 'Any') this.setOutputShape(2)
        this.appendDummyInput().appendField(new Suggest(''), 'v')
        this.setColour('#ffffff')
        this.setTooltip('Napiš hodnotu nebo sem přetáhni výraz z nabídky.')
      },
    }
  }
  for (const [id, d] of Object.entries(defs)) {
    B.Blocks['pi_' + id] = {
      init(this: B.Block) {
        let index = 0,
          txt = ''
        for (const token of d.title.split(/(@)/)) {
          if (token !== '@') {
            txt += token
            continue
          }
          const i = index++,
            ref = id.startsWith('tm_') ? ([0, 'tm'] as [number, string]) : targets[id],
            check = slot(id, i),
            def = d.defaults[i]
          if (check) addInput(this, 'f' + i, check, txt)
          else {
            const input = this.appendDummyInput()
            if (txt.trim()) input.appendField(txt.trim())
            let field: B.Field = new Suggest(def)
            if (!i && named.includes(id))
              field.setValidator((s) => {
                const x = identifier(String(s))
                return !x || isName(x) ? x : null
              })
            if (ref?.[0] === i) field = new Choice(this, ref[1], def)
            if (id === 'button' && i === 2)
              field = new B.FieldDropdown([
                ['PULL_UP', 'Pin.PULL_UP'],
                ['PULL_DOWN', 'Pin.PULL_DOWN'],
              ])
            if (id === 'import' || id === 'module') field = new Choice(this, i ? 'member' : 'module', def)
            input.appendField(field, 'f' + i)
          }
          txt = ''
        }
        if (txt.trim()) this.appendDummyInput().appendField(txt.trim())
        if (d.body) this.appendStatementInput('body')
        this.setInputsInline(true)
        this.setPreviousStatement(true)
        this.setNextStatement(true)
        this.setColour(colors[id] || groups[d.group])
        this.setTooltip(d.help + '\n' + render(d))
      },
    }
  }
}
const shadow = (v: string, check = 'Any') => ({ type: 'pi_slot' + check, fields: { v } })
function argument(v: string, check = 'Any', depth = 0): any {
  const nested = depth < 15 && v ? expression(v, depth) : null
  return nested && (!nested.extraState.check || check === 'Any' || nested.extraState.check === check)
    ? { shadow: shadow('', check), block: nested }
    : { shadow: shadow(v, check) }
}
export function value(s: Shape, args: string[] = [], depth = 0): any {
  return {
    type: 'pi_value',
    extraState: s,
    inputs: Object.fromEntries(args.map((a, i) => ['a' + i, argument(a, 'Any', depth + 1)])),
  }
}
export function expression(src: string, depth = 0): any {
  const n = parser.parse(src).topNode.firstChild?.firstChild
  if (!n || n.from !== 0 || n.to !== src.length) return null
  const text = (x) => src.slice(x.from, x.to)
  if (n.name === 'VariableName' && isName(src)) return value({ op: 'symbol', name: src, args: [] })
  if (n.name === 'CallExpression') {
    const name = text(n.firstChild!),
      args: string[] = []
    const method = name.match(/^(\w+)\.(value|read_u16)$/)
    for (let x = n.lastChild?.firstChild?.nextSibling; x?.nextSibling; x = x.nextSibling)
      if (x.name !== ',') args.push(text(x))
    if (method && !args.length)
      return value({
        op: 'method',
        name: method[2],
        args: [method[1]],
        color: groups['Ovládání'],
        check: 'Number',
      })
    if (!isName(name) || args.length > 8 || args.some((a) => a === '=')) return null
    return value({ op: 'call', name, args: args.map(() => ''), color: colors.def }, args, depth)
  }
  if (n.name === 'BinaryExpression') {
    const left = n.firstChild!,
      right = n.lastChild!,
      name = text(left.nextSibling!)
    if (!['==', '!=', '<', '>', '<=', '>=', 'and', 'or', '+', '-', '*', '/', '//', '%', '**'].includes(name))
      return null
    const bool = /^(==|!=|<|>|<=|>=|and|or)$/.test(name)
    return value(
      {
        op: 'binary',
        name,
        args: ['', ''],
        check: bool ? 'Boolean' : 'Number',
        color: groups[bool ? 'Podmínky' : 'Matematika'],
      },
      [text(left), text(right)],
      depth,
    )
  }
  if (
    n.name === 'MemberExpression' &&
    n.lastChild?.name === 'Subscript' &&
    !text(n.lastChild).includes(':')
  ) {
    return value(
      { op: 'item', name: '', args: ['', ''], color: colors.list },
      [text(n.firstChild!), text(n.lastChild).slice(1, -1)],
      depth,
    )
  }
  return null
}
export function state(id: string, fields: string[]) {
  const inputs = {},
    plain = {}
  fields.forEach((v, i) => {
    const check = slot(id, i)
    if (check) inputs['f' + i] = argument(v, check)
    else plain['f' + i] = v
  })
  return { type: 'pi_' + id, inputs, fields: plain }
}
export function codeOf(b: B.Block | null, missing?: Set<string>): string {
  if (!b) return ''
  const id = kind(b)
  if (id === 'main') return 'main'
  if (id.startsWith('slot')) {
    const v = b.getFieldValue('v')?.trim() || ''
    if (!v && missing) missing.add(b.getParent()?.id || b.id)
    return v || '___'
  }
  const read = (k: string) => codeOf(b.getInputTargetBlock(k), missing)
  if (id === 'value') {
    const s: Shape = (b as any).shape,
      name = b.getFieldValue('name')
    if (s.op === 'method') return name + '.' + s.name + '()'
    if (s.op === 'symbol') return name
    if (s.op === 'item') return read('a0') + '[' + read('a1') + ']'
    if (s.op === 'binary') {
      const v = read('a0') + ' ' + name + ' ' + read('a1')
      return (b.getParent() as any)?.shape?.op === 'binary' ? '(' + v + ')' : v
    }
    return name + '(' + s.args.map((_, i) => read('a' + i)).join(', ') + ')'
  }
  const d = defs[id]
  return render(
    d,
    d.defaults.map((_, i) => {
      const k = 'f' + i
      if (b.getInput(k)) return read(k)
      const v = b.getFieldValue(k)
      if (!v && i === 0 && named.includes(id)) {
        missing?.add(b.id)
        return '___'
      }
      return v || ''
    }),
  )
}
export function palette(group: string, query: string, idx: Index) {
  const items: any[] = []
  const norm = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
  function include(g: string, s: string) {
    return query ? norm(s + ' ' + g).includes(norm(query)) : g === group
  }
  function push(x: any) {
    items.push({ kind: 'block', ...x, gap: 16 })
  }
  for (const x of idx.values()) {
    if (x.id === 'def') {
      for (const output of [true, false])
        if (include('Vlastní', x.name) || include('Moje názvy', x.name))
          push(
            value(
              { op: 'call', name: x.name, args: x.args, color: x.color, output },
              x.args.map(() => ''),
            ),
          )
    } else if (
      include('Moje názvy', x.name + ' ' + x.label) ||
      include(labels[x.id] ? 'Komponenty' : 'Proměnné', x.name)
    )
      push(value({ op: 'symbol', name: x.name, args: [], color: x.color }))
  }
  for (const [op, src, g] of [
    ['==', 'x == 0', 'Podmínky'],
    ['+', 'x + 1', 'Matematika'],
    ['item', 'seznam[i]', 'Seznamy'],
  ]) {
    if (include(g, src)) push(value(expression(src).extraState, ['', '']))
  }
  for (const [id, method] of [
    ['button', 'value'],
    ['adc', 'read_u16'],
  ]) {
    const name = [...idx.values()].find((x) => x.id === id)?.name || (id === 'button' ? 'tlacitko' : 'svetlo')
    if (include('Ovládání', method + ' ' + name) || include('Podmínky', method + ' ' + name))
      push(expression(name + '.' + method + '()'))
  }
  for (const [id, d] of Object.entries(defs)) {
    if (id === 'call' || !include(d.group, d.title + d.help + d.pattern)) continue
    const a = d.defaults.map((v, i) => (slot(id, i) ? '' : v))
    const ref = id.startsWith('tm_') ? ([0, 'tm'] as [number, string]) : targets[id]
    if (ref) a[ref[0]] = [...idx.values()].find((x) => x.id === ref[1])?.name || a[ref[0]]
    if (named.includes(id)) a[0] = ''
    if (id === 'def') a[1] = ''
    push(state(id, a))
  }
  if (!items.length)
    items.push({
      kind: 'label',
      text: query
        ? 'Žádná shoda'
        : group === 'Vlastní'
          ? 'Nejprve definuj funkci.'
          : 'Pojmenuj proměnnou nebo pin.',
    })
  return items
}
export function adjustField(b: B.Block, e: any, w: B.WorkspaceSvg) {
  const id = kind(b)
  if (id === 'import' && e.name === 'f0' && modules[e.newValue]) b.setFieldValue(modules[e.newValue][0], 'f1')
  const old = e.oldValue
  if (!named.includes(id) || e.name !== 'f0' || !old || !e.newValue || !isName(old)) return
  if (w.getAllBlocks(false).some((x) => x !== b && named.includes(kind(x)) && x.getFieldValue('f0') === old))
    return
  for (const x of w.getAllBlocks(false)) {
    const key = kind(x)
    if (key === 'value' && x.getFieldValue('name') === old) x.setFieldValue(e.newValue, 'name')
    const ref = key.startsWith('tm_') ? 0 : targets[key]?.[0]
    if (ref !== undefined && x.getFieldValue('f' + ref) === old) x.setFieldValue(e.newValue, 'f' + ref)
  }
}
