import * as B from 'blockly/core'

export const sections = ['Importy knihoven', 'Připojení komponent', 'Počáteční proměnné', 'Funkce', 'Program · main']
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
      .appendField(button(b, '−', 'Sbalit nebo rozbalit · ' + name, f => {
        const input = b.getInput(key)!
        const show = !input.isVisible()
        for (const child of input.setVisible(show)) child.queueRender()
        f.setValue(icon(show ? '−' : '+'))
        b.queueRender()
        const event = new B.Events.BlockChange(b, 'section', key, !show, show)
        event.recordUndo = false
        B.Events.fire(event)
      })).appendField((i === 4 ? '▶ ' : '') + name)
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
    input.connection!.setShadowState({ type: 'pi_slot' + (input.connection!.getCheck()?.[0] || 'Any'), fields: { v: '' } })
  }
}
function menu(b: B.Block, field: B.FieldImage, items: [string, () => void][]) {
  const rect = field.getSvgRoot()!.getBoundingClientRect()
  B.ContextMenu.show(new MouseEvent('contextmenu', { clientX: rect.left, clientY: rect.bottom }),
    items.map(([text, callback]) => ({ text, callback, enabled: true })), false, b.workspace as B.WorkspaceSvg, new B.utils.Coordinate(rect.left, rect.bottom))
}
export function conditionShape(b: B.Block, form: Form) {
  const old = (b as any).form as Form | undefined
  ;(b as any).form = form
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
        b.appendValueInput('elif' + i).setCheck(['Boolean', 'Number']).appendField('jinak pokud')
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
        .appendField(new B.FieldDropdown([['a zároveň', 'and'], ['nebo', 'or']]), 'op' + i + '_' + j)
      b.moveInputBefore(key, 'more' + i)
    }
  })
  if (!isIf) return
  if (!b.getInput('branch')) b.appendDummyInput('branch')
    .appendField(button(b, '+', 'Přidat větev', f => {
      const current: Form = (b as any).form
      const options: [string, () => void][] = [
        ['Jinak pokud', () => mutate(b, { ...current, terms: [...current.terms, 0] })],
      ]
      if (!current.otherwise && !b.data?.includes('"no":'))
        options.push(['Jinak', () => mutate(b, { ...current, otherwise: true })])
      menu(b, f, options)
    })).appendField('větev')
  if (form.otherwise && !old?.otherwise) {
    b.appendDummyInput('elseTitle').appendField('jinak')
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
    result = '(' + result + ') ' + b.getFieldValue('op' + suffix) + ' (' + read('term' + suffix) + ')'
  }
  return result
}
export function collectionShape(b: B.Block, s: {name: string, args: string[]}) {
  const dict = s.name === 'dict'
  if (!b.getInput('open')) {
    b.appendDummyInput('open').appendField(dict ? '{' : '[')
    b.appendDummyInput('close').appendField(button(b, '+', dict ? 'Přidat dvojici' : 'Přidat prvek', () => {
      const current = (b as any).shape
      mutate(b, { ...current, args: [...current.args, ...(dict ? ['', ''] : [''])] })
    })).appendField(dict ? '}' : ']')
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
export function collectionCode(s: {name: string, args: string[]}, read: (k: string) => string) {
  const dict = s.name === 'dict'
  return (dict ? '{' : '[') + s.args.map((_, i) =>
    (i === 0 ? '' : dict && i % 2 ? ': ' : ', ') + read('a' + i)).join('') + (dict ? '}' : ']')
}
