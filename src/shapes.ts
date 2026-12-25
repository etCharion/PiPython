import { operand } from './precedence'
import * as B from 'blockly/core'

import { areaNames, wordNames, wordsOf } from './names'
const capital = (text: string) => text[0].toUpperCase() + text.slice(1)
export const sections = Object.values(areaNames)
type Form = { terms: number[], otherwise: boolean }
const icon = (mark: string) => 'data:image/svg+xml,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26"><circle cx="13" cy="13" r="12" fill="white" fill-opacity=".95"/><text x="13" y="19" font-family="Arial" font-weight="bold" font-size="19" text-anchor="middle" fill="#822044">${mark}</text></svg>`)
function button(b: B.Block, mark: string, title: string, action: (field: B.FieldImage) => void) {
  const field = new B.FieldImage(icon(mark), 26, 26, title, f => {
    if (!b.isInFlyout) action(f)
  })
  field.setTooltip(title)
  return field
}
export function setSection(b: B.BlockSvg, i: number, show: boolean) {
  const key = 'part'+i
  const input = b.getInput(key)!
  if (input.isVisible() === show) return
  for (const child of input.setVisible(show)) child.queueRender()
  b.getInput('title'+i)!.fieldRow[0].setValue(icon(show ? '−' : '+'))
  b.queueRender()
  const event = new B.Events.BlockChange(b, 'section', key, !show, show)
  event.recordUndo = false
  B.Events.fire(event)
}
export function setupMain(b: B.BlockSvg) {
  if (b.getInput('part0')) return
  b.removeInput('start')
  b.setNextStatement(false)
  b.setInputsInline(false)
  b.setColour('#68506b')
  b.setTooltip('Program se čte shora dolů. Sbalená část se dál vykonává.')
  sections.forEach((name, i) => {
    const key = 'part' + i
    b.appendDummyInput('title' + i)
      .appendField(button(b, '−', 'Sbalit nebo rozbalit · ' + name, () => setSection(b, i, !b.getInput(key)!.isVisible()))).appendField((i === 4 ? '▶ ' : '') + name)
    b.appendStatementInput(key)
  })
}

// Blockly ukládá změny tvaru i do historie Zpět. Existující vstupy zůstávají připojené.
function mutate(b: B.Block, state: any) {
  const before = JSON.stringify(b.saveExtraState!())
  B.Events.setGroup(true)
  try {
    b.loadExtraState!(state)
    B.Events.fire(new B.Events.BlockChange(b, 'mutation', null, before, JSON.stringify(state)))
    restoreSlots(b)
  } finally {
    B.Events.setGroup(false)
  }
}
// Stín není samostatnou položkou historie Blockly. Po Znovu ho potřebuje i obnovený vstup.
export function restoreSlots(b: B.Block) {
  for (const input of b.inputList) {
    if (input.type !== B.inputs.inputTypes.VALUE || input.connection?.isConnected()) continue
    input.connection!.setShadowState({ type: 'pi_slot' + (input.connection!.getCheck()?.[0] || 'Any'), fields: { v: input.name === 'separator' ? '" "' : '' } })
  }
}
// Historie změny tvaru musí uchovat i text ve stínech a vybrané spojky.
// Vložené bloky přesouvá přímo Blockly, proto si ponechají ID a vazby.
type Contents = { slots: Record<string, string>, ops: Record<string, string> }
export function applyContents(b: B.Block, data?: Contents) {
  if (!data) return
  restoreSlots(b)
  for (const [key, v] of Object.entries(data.slots)) {
    const child = b.getInputTargetBlock(key)
    if (child?.isShadow()) child.setFieldValue(v, 'v')
  }
  for (const [key, v] of Object.entries(data.ops)) if (b.getField(key)) b.setFieldValue(v, key)
}
function shrink(b: B.Block, shape: any, destination: (key: string) => string | null) {
  const before: Contents = { slots: {}, ops: {} }
  const after: Contents = { slots: {}, ops: {} }
  const moves: [B.Block, string | null][] = []
  const old = b.saveExtraState!()
  B.Events.setGroup(true)
  try {
    for (const input of b.inputList) {
      const key = input.name
      const dest = destination(key)
      if (dest === key) continue
      const child = b.getInputTargetBlock(key)
      if (child?.isShadow()) {
        before.slots[key] = child.getFieldValue('v')
        if (dest) after.slots[dest] = before.slots[key]
      } else if (child) {
        child.unplug(false)
        moves.push([child, dest])
      }
      if (key.startsWith('term')) {
        const op = key.replace('term', 'op')
        before.ops[op] = b.getFieldValue(op)
        if (dest) after.ops[dest.replace('term', 'op')] = before.ops[op]
      }
    }
    // Nový vstup po přesunu nesmí dál zobrazovat původní hodnotu.
    for (const key of Object.keys(before.slots)) if (!(key in after.slots)) after.slots[key] = ''
    const previous = JSON.stringify({ ...old, contents: before })
    const next = { ...shape, contents: after }
    b.loadExtraState!(next)
    B.Events.fire(new B.Events.BlockChange(b, 'mutation', null, previous, JSON.stringify(next)))
    let offset = 0
    for (const [child, dest] of moves) {
      if (dest) b.getInput(dest)!.connection!.connect((child.outputConnection || child.previousConnection)!)
      else if (b.workspace.rendered) {
        const box = (b as B.BlockSvg).getBoundingRectangleWithoutChildren()
        const pos = child.getRelativeToSurfaceXY()
        child.moveBy(box.right + 55 - pos.x, box.top + offset - pos.y)
        offset += (child as B.BlockSvg).getHeightWidth().height + 24
      }
    }
  } finally { B.Events.setGroup(false) }
}
export function updateArguments(b: B.Block, args: string[]) {
  const shape = (b as any).shape
  if (shape?.op !== 'call') return
  // Známé názvy mají přednost. Nepojmenované argumenty ze zdrojového kódu zachovají pořadí.
  const used = new Set<number>()
  const positions = shape.args.map((name: string) => {
    const match = name ? args.indexOf(name) : -1
    if (match >= 0) used.add(match)
    return match
  })
  for (let i = 0; i < positions.length; i++) {
    if (positions[i] >= 0 || used.has(i) || i >= args.length) continue
    used.add(i)
    positions[i] = i
  }
  shrink(b, { ...shape, args, keywords:undefined, gaps:undefined }, key => {
    if (!/^a\d+$/.test(key)) return key
    const pos = positions[Number(key.slice(1))]
    return pos >= 0 ? 'a' + pos : null
  })
  restoreSlots(b)
}
const branchLabel={except:wordsOf('except'),finally:wordsOf('finally')}
type TryShape = { op: 'try', except: boolean, finally: boolean }
export function tryShape(b: B.Block, shape: TryShape) {
  ;(b as any).shape = shape
  if (b.getInput('branch')) b.removeInput('branch')
  for (const key of ['except', 'finally'] as const) {
    const name = key + 'Body'
    if (shape[key] && !b.getInput(name)) {
      b.appendDummyInput(key).appendField(branchLabel[key])
      b.appendStatementInput(name)
      if (key === 'except' && b.getInput('finally')) {
        b.moveInputBefore(key, 'finally')
        b.moveInputBefore(name, 'finally')
      }
    } else if (!shape[key] && b.getInput(name)) {
      b.removeInput(key)
      b.removeInput(name)
    }
  }
  if (!shape.except || !shape.finally)
    b.appendDummyInput('branch').appendField(button(b, '+', 'Přidat větev', field => {
      const options: [string, () => void][] = []
      for (const key of ['except', 'finally'] as const)
        if (!shape[key]) options.push([branchLabel[key], () => mutate(b, { ...shape, [key]: true })])
      menu(b, field, options)
    })).appendField(wordNames.branch)
}
export function removalOptions(b: B.Block) {
  const items: { text: string, enabled: boolean, callback: () => void }[] = []
  const form: Form = (b as any).form
  const s = (b as any).shape
  function add(text: string, callback: () => void) {
    items.push({text: '− ' + text, enabled: true, callback})
  }
  if (s?.op === 'try') {
    for (const key of ['except', 'finally'])
      if (s[key]) add('Odebrat ' + key, () =>
        shrink(b, { ...s, [key]: false }, name => name === key + 'Body' ? null : name))
  }
  if (s?.op === 'iterator' && s.variables > 1) {
    const fields = iteratorFields(b)
    fields.forEach((key, index) => add('Odebrat proměnnou ' + (index + 1), () => {
      const previous = Object.fromEntries(fields.map(key => [key, b.getFieldValue(key)]))
      const values = fields.filter(field => field !== key).map(field => previous[field])
      const next = Object.fromEntries(fields.slice(0, -1).map((field, i) => [field, values[i]]))
      const change = (shape, ops) => ({ ...shape, contents: { slots: {}, ops } })
      const before = change(s, previous)
      const after = change({ ...s, variables: s.variables - 1 }, next)
      B.Events.setGroup(true)
      try {
        B.Events.disable()
        try { b.loadExtraState!(after) } finally { B.Events.enable() }
        B.Events.fire(new B.Events.BlockChange(b, 'mutation', null, JSON.stringify(before), JSON.stringify(after)))
      } finally { B.Events.setGroup(false) }
    }))
  }
  if (s?.op === 'range' && s.count > 1)
    add(s.count === 3 ? 'Odebrat krok' : 'Odebrat začátek', () =>
      shrink(b, { ...s, count: s.count - 1 }, key => key === 'f' + s.count ? null : key))
  if (s?.op === 'collection') {
    const size = s.name === 'dict' ? 2 : 1
    for (let i = 0; i < s.args.length; i += size) {
      add('Odebrat ' + (size === 2 ? 'dvojici ' : 'položku ') + (1 + i / size), () => {
        shrink(b, { ...s, args: s.args.slice(size) }, key => {
          if (key === 'separator' && s.args.length === 2) return null
          if (!/^a\d+$/.test(key)) return key
          const j = Number(key.slice(1))
          return j < i ? key : j < i + size ? null : 'a' + (j - size)
        })
      })
    }
  }
  form?.terms.forEach((count, i) => {
    const label = i ? wordsOf('elif') + ' ' + i : wordsOf(b.type === 'pi_while' ? 'while' : 'if')
    if (i) add(wordNames.branch + ' ' + label, () => {
      shrink(b, { ...form, terms: form.terms.filter((_, n) => n !== i) }, key => {
        const m = /^(elifBody|elif|term)(\d+)(.*)$/.exec(key)
        if (!m || +m[2] < i) return key
        return +m[2] === i ? null : m[1] + (+m[2] - 1) + m[3]
      })
    })
    for (let j = 1; j <= count; j++) add('podmínku ' + (j + 1) + ' · ' + label, () => {
      const terms = [...form.terms]
      terms[i]--
      shrink(b, { ...form, terms }, key => {
        const prefix = 'term' + i + '_'
        if (!key.startsWith(prefix)) return key
        const n = Number(key.slice(prefix.length))
        return n < j ? key : n === j ? null : prefix + (n - 1)
      })
    })
  })
  if (s?.otherwise) add('větev po dokončení', () =>
    shrink(b, { ...s, otherwise: false }, key => key === 'elseBody' ? null : key))
  if (form?.otherwise) add(wordNames.branch + ' ' + wordsOf('else'), () =>
    shrink(b, { ...form, otherwise: false }, key => key === 'elseBody' ? null : key))
  return items
}
export function iteratorFields(b: B.Block, count = (b as any).shape?.variables ?? 1): string[] {
  return Array.from({ length: count }, (_, i) => i === 0 ? 'f0' : b.type === 'pi_pairs' && i === 1 ? 'f1' : 'var' + i)
}
export function iteratorShape(b: B.Block, variables: number, field: () => B.Field) {
  const sequence = b.type === 'pi_pairs' ? 'f2' : 'f1'
  const old = iteratorFields(b)
  ;(b as any).shape = { op: 'iterator', variables }
  if (!b.getInput('addVariable')) {
    b.appendDummyInput('addVariable').appendField(button(b, '+', 'Přidat proměnnou smyčky', () => {
      const current = (b as any).shape
      mutate(b, { ...current, variables: current.variables + 1 })
    }))
    b.moveInputBefore('addVariable', sequence)
  }
  for (const key of old.slice(variables)) b.removeInput(key === 'f1' ? 'field1' : key)
  for (const key of iteratorFields(b).slice(1)) {
    if (b.getField(key)) continue
    const input = key === 'f1' ? 'field1' : key
    b.appendDummyInput(input).appendField(',').appendField(field(), key)
    b.moveInputBefore(input, 'addVariable')
  }
}
export function rangeShape(b: B.Block, count: number) {
  ;(b as any).shape = { op: 'range', count }
  if (count < 3) b.removeInput('f3', true)
  if (count < 2) b.removeInput('f2', true)
  if (count === 3) b.removeInput('addRange', true)
  else if (!b.getInput('addRange')) {
    b.appendDummyInput('addRange').appendField(button(b, '+', 'Přidat začátek nebo krok rozsahu', field => {
      const current = (b as any).shape
      const options: [string, () => void][] = []
      if (current.count === 1) options.push(['Přidat začátek', () => mutate(b, { ...current, count: 2 })])
      options.push(['Přidat krok', () => mutate(b, { ...current, count: 3 })])
      menu(b, field, options)
    }))
    b.moveInputBefore('addRange', 'body')
  }
  b.setFieldValue(count > 1 ? wordNames.before : wordNames.range, 'endLabel')
  if (count > 1 && !b.getInput('f2')) {
    b.appendValueInput('f2').setCheck('Number').appendField(wordNames.from)
    b.moveInputBefore('f2', 'f1')
  }
  if (count > 2 && !b.getInput('f3')) {
    b.appendValueInput('f3').setCheck('Number').appendField(wordNames.step)
    b.moveInputBefore('f3', 'body')
  }
}
function menu(b: B.Block, field: B.FieldImage, items: [string, () => void][]) {
  const rect = field.getSvgRoot()!.getBoundingClientRect()
  B.ContextMenu.show(new MouseEvent('contextmenu', { clientX: rect.left, clientY: rect.bottom }),
    items.map(([text, callback]) => ({ text, callback, enabled: true })), false, b.workspace as B.WorkspaceSvg, new B.utils.Coordinate(rect.left, rect.bottom))
}
export function conditionShape(b: B.Block, form: Form) {
  const old = (b as any).form as Form | undefined
  ;(b as any).form = {terms: form.terms, otherwise: form.otherwise}
  const isIf = b.type === 'pi_if'
  if (old?.otherwise && !form.otherwise) {
    b.removeInput('elseTitle')
    b.removeInput('elseBody')
  }
  for (let i = (old?.terms.length || 0) - 1; i >= 0; i--) {
    for (let j = old!.terms[i]; j > (form.terms[i] || 0); j--) b.removeInput('term' + i + '_' + j)
    if (i >= form.terms.length) {
      b.removeInput('more' + i)
      b.removeInput('elif' + i)
      b.removeInput('elifBody' + i)
    }
  }
  form.terms.forEach((count, i) => {
    if (!b.getInput('more' + i)) {
      if (i) {
        b.appendValueInput('elif' + i).setCheck(['Boolean', 'Number']).appendField(wordsOf('elif'))
        b.appendStatementInput('elifBody' + i)
      }
      b.appendDummyInput('more' + i).appendField(button(b, '+', 'Přidat podmínku (and / or)', () => {
        const current: Form = (b as any).form
        mutate(b, { ...current, terms: current.terms.map((n, k) => k === i ? n + 1 : n) })
      }))
      b.moveInputBefore('more' + i, i ? 'elifBody' + i : 'body')
      if (i) for (const key of ['elif', 'more', 'elifBody'])
        b.moveInputBefore(key + i, b.getInput('elseTitle') ? 'elseTitle' : 'branch')
    }
    for (let j = (old?.terms[i] || 0) + 1; j <= count; j++) {
      const key = 'term' + i + '_' + j
      b.appendValueInput(key).setCheck(['Boolean', 'Number'])
        .appendField(new B.FieldDropdown([[wordNames.and, 'and'], [wordNames.or, 'or']]), 'op' + i + '_' + j)
      b.moveInputBefore(key, 'more' + i)
    }
  })
  if (!isIf) return
  if (!b.getInput('branch')) b.appendDummyInput('branch')
    .appendField(button(b, '+', 'Přidat větev', f => {
      const current: Form = (b as any).form
      const options: [string, () => void][] = [
        [capital(wordsOf('elif')), () => mutate(b, { ...current, terms: [...current.terms, 0] })],
      ]
      if (!current.otherwise && !b.data?.includes('"no":'))
        options.push([capital(wordsOf('else')), () => mutate(b, { ...current, otherwise: true })])
      menu(b, f, options)
    })).appendField(wordNames.branch)
  if (form.otherwise && !old?.otherwise) {
    b.appendDummyInput('elseTitle').appendField(wordsOf('else'))
    b.appendStatementInput('elseBody')
    b.moveInputBefore('elseTitle', 'branch')
    b.moveInputBefore('elseBody', 'branch')
  }
}
export function testCode(b: B.Block, i: number, read: (k: string) => string) {
  let result = read(i ? 'elif' + i : 'f0')
  const count = (b as any).form?.terms[i] || 0
  for (let j = 1; j <= count; j++) {
    const suffix = i + '_' + j
    const op = b.getFieldValue('op' + suffix)
    result = operand(result,op) + ' ' + op + ' ' + operand(read('term' + suffix),op,true)
  }
  return result
}
export function collectionShape(b: B.Block, s: {name: string, args: string[]}) {
  const dict = s.name === 'dict'
  const print = s.name === 'print'
  if (!b.getInput('open')) {
    b.appendDummyInput('open').appendField(print ? 'vypiš' : dict ? '{' : s.name==='tuple'?'(':'[')
    b.appendDummyInput('close').appendField(button(b, '+', dict ? 'Přidat dvojici' : 'Přidat prvek', () => {
      const current = (b as any).shape
      mutate(b, { ...current, args: [...current.args, ...(dict ? ['', ''] : [''])] })
    }))
    if (!print) b.getInput('close')!.appendField(dict ? '}' : s.name==='tuple'?')':']')
  }
  if (print) {
    if (s.args.length > 1) {
      const input = b.getInput('separator') || b.appendValueInput('separator')
      if (!input.fieldRow.length) input.appendField(wordNames.separator)
      if (!input.isVisible()) input.setVisible(true)
    }
    if (s.args.length <= 1 && b.getInput('separator')) b.removeInput('separator')
    // Old .pipython files also have a separator input for single-item prints.
    if (s.args.length <= 1 && !('explicitSep' in s)) b.appendValueInput('separator').setVisible(false)
  }
  for (let i = s.args.length; b.getInput('a' + i); i++) b.removeInput('a' + i)
  s.args.forEach((_, i) => {
    if (b.getInput('a' + i)) return
    const input = b.appendValueInput('a' + i)
    if (i) input.appendField(dict && i % 2 ? ':' : ',')
    b.moveInputBefore('a' + i, 'close')
  })
  ;(b as any).shape = s
}
export function collectionCode(s: {name: string, args: string[], explicitSep?: boolean, gaps?:string[]}, read: (k: string) => string) {
  const dict = s.name === 'dict'
  if (s.name === 'print') {
    const args = s.args.map((_, i) => read('a' + i))
    if (args.length > 1) {
      const sep = read('separator')
      if (s.explicitSep !== false || sep !== '" "') args.push('sep=' + sep)
    }
    return 'print(' + args.join(', ') + ')'
  }
  if(s.gaps?.length===s.args.length+1 && s.gaps.every(g=>/^[\s,:{}[\]()]*$/.test(g)))
    return s.args.map((_,i)=>s.gaps![i]+read('a'+i)).join('')+s.gaps.at(-1)
  if(s.name==='tuple')return '('+s.args.map((_,i)=>read('a'+i)).join(', ')+(s.args.length===1?',':'')+')'
  return (dict ? '{' : '[') + s.args.map((_, i) =>
    (i === 0 ? '' : dict && i % 2 ? ': ' : ', ') + read('a' + i)).join('') + (dict ? '}' : ']')
}
