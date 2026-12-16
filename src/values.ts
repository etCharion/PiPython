import * as B from 'blockly/core'
import { methods, sensors, sensorGroup, hex } from './sensors'
import { parser } from '@lezer/python'
import { defs, eventsGroup, groups, render } from './python'

import { applyContents, setupMain, conditionShape, collectionShape, collectionCode, testCode } from './shapes'

export const categories = [
  ['Importy knihoven', '#52647a'], ['Připojení komponent', groups.Komponenty], [sensorGroup, groups[sensorGroup]],
  ['Kontejnery', groups.Proměnné], ['Moje názvy', groups['Moje názvy']], ['Vlastní', groups.Vlastní],
  ['Ovládání komponent', groups.Ovládání], ['Displej', groups.Displej], ['Wi-Fi', groups['Wi-Fi']],
  ['Čtení komponent', '#1165ab'], ['Čas', groups.Čas], [eventsGroup, groups[eventsGroup]], ['Smyčky', groups.Smyčky],
  ['Podmínky', groups.Podmínky], ['Matematika', groups.Matematika], ['Další Python', groups.Python],
]
function category(id: string) {
  if (['module', 'import'].includes(id)) return 'Importy knihoven'
  if (['read', 'analog'].includes(id)) return 'Čtení komponent'
  if (id === 'wifi_station') return 'Připojení komponent'
  const g = defs[id].group
  return ({ Komponenty: 'Připojení komponent', Ovládání: 'Ovládání komponent', Python: 'Další Python',
    Proměnné: 'Kontejnery', Seznamy: 'Kontejnery', Funkce: 'Kontejnery' })[g] || g
}

export const named = [
  'task', 'asyncLight', 'asyncClimate',
  'wifi_station', 'i2c', ...Object.keys(sensors), ...Object.keys(methods).map(x => 'sense_' + x),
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
  schedule: [0, 'task'],
  every: [1, 'task'],
  on_press: [0, 'buttonInput'],
  on_release: [0, 'buttonInput'],
  asyncLight: [1, 'bh1750'],
  asyncClimate: [2, 'sht31'],
  wifi_active: [0, 'wifi_station'],
  wifi_connect: [0, 'wifi_station'],
  wifi_disconnect: [0, 'wifi_station'],
  on: [0, 'led'],
  off: [0, 'led'],
  toggle: [0, 'led'],
  write: [0, 'led'],
  read: [1, 'button'],
  analog: [1, 'adc'],
  freq: [0, 'pwm'],
  duty: [0, 'pwm'],
  percent: [0, 'pwm'],
}
for (const type of Object.keys(sensors)) targets[type] = [1, 'i2c']
for (const [method, info] of Object.entries(methods)) targets['sense_' + method] = [1, info.type]
const refs = (id: string): [number, string][] => {
  if (id.startsWith('tm_')) return [[0, 'tm']]
  if (id === 'on_press' || id === 'on_release') return [targets[id], [1, 'task']]
  return targets[id] ? [targets[id]] : []
}
const labels = {
  task: 'úloha',
  i2c: 'sběrnice I²C',
  ...Object.fromEntries(Object.entries(sensors).map(([id,s]) => [id, s.model])),
  wifi_station: 'Wi-Fi stanice',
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
  task: groups[eventsGroup], i2c: '#455d87', ...Object.fromEntries(Object.entries(sensors).map(([id,s]) => [id, s.color])),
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
  machine: ['Pin', 'ADC', 'PWM', 'Pin, ADC, PWM', 'Pin, PWM', 'Pin, ADC', 'I2C', 'Pin, I2C', 'SPI', 'UART', 'Timer'],
  time: ['sleep', 'sleep_ms', 'sleep, sleep_ms', 'ticks_ms', 'ticks_diff'],
  network: ['WLAN'],
  wifi_config: ['SSID, PASSWORD'],
  random: ['randint', 'choice', 'random', 'uniform'],
  tm1637: ['TM1637'],
  asyncio: ['sleep_ms', 'gather', 'create_task'],
  pie_events: ['schedule','every','on_press','on_release','run_events'],
  pie_i2c: ['SHT31', 'BH1750', 'SHT31, BH1750'],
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
export type SymbolInfo = { pressed?: string; name: string; id: string; args: string[]; color: string; label: string }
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
    if (!named.includes(id) && !['range', 'rangeStep', 'pairs', 'for'].includes(id)) continue
    for (const name of String(id === 'pairs' || id === 'asyncClimate' ? [b.getFieldValue('f0'), b.getFieldValue('f1')].join(',') : b.getFieldValue('f0') || '')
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
          pressed: id === 'button' ? (b.getFieldValue('f2') === 'Pin.PULL_DOWN' ? '1' : '0') : undefined,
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
  if (type === 'buttonInput') return all.filter(x => x.id === 'button').map(x => x.name)
  if (type === 'controller') return ['0', '1']
  if (type === 'address') return sensors[kind(b)].addresses.map(hex)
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
            '.value() v Čtení komponent. Zapínat nebo přepínat lze výstup, například LED.',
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
  if (['on_press','on_release','asyncClimate'].includes(id)) return ''
  if (id === 'awaitMs' || (id === 'every' && i === 0)) return 'Number'
  if (id === 'i2c') return i === 1 ? '' : 'Number'
  if (sensors[id] && i === 2) return ''
  if (id === 'button' && i === 2) return ''
  if (id === 'pairs' && i < 2) return ''
  if (['range', 'rangeStep', 'for'].includes(id) && !i) return ''
  if (id === 'tm_pair' && i || ['tm_scrollDelay','tm_segments'].includes(id) && i === 2) return 'Number'
  if ((id.startsWith('tm_') && i === 0) || targets[id]?.[0] === i) return ''
  if (['if', 'elif', 'while', 'wifi_active', 'write'].includes(id)) return 'Boolean'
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
      'rangeStep',
      'percent',
      'increase',
    ].includes(id)
  )
    return 'Number'
  return 'Any'
}
function addInput(b: B.Block, name: string, check: string, label = '') {
  const i = b.appendValueInput(name)
  if (label.trim()) i.appendField(label.trim())
  if (check !== 'Any') i.setCheck(check === 'Boolean' ? ['Boolean', 'Number'] : check)
}
const allTypes = ['Number', 'Boolean', 'String', 'List', 'Object']
type Shape = { op: string; name: string; args: string[]; color?: string; output?: boolean; check?: string }
const methodTarget = (name: string) => methods[name]?.type || (name === 'value' ? 'button' : name === 'read_u16' ? 'adc' : 'wifi_station')
function defineValue(b: B.Block, s: Shape) {
  const { op, name, args, output = true } = s
  if (op === 'call' && b.getInput('callEnd')) {
    ;(b as any).shape = s
    for (let i = args.length; b.getInput('a' + i); i++) b.removeInput('a' + i)
    args.forEach((v, i) => {
      const key = 'a' + i
      if (!b.getInput(key)) {
        b.appendValueInput(key)
        b.moveInputBefore(key, 'callEnd')
      }
      const input = b.getInput(key)!
      if (input.fieldRow.length) input.removeField('label' + i)
      if (v) input.appendField(new B.FieldLabel(v), 'label' + i)
    })
    return
  }
  if (op === 'collection' && b.getInput('open')) return collectionShape(b, s)
  ;(b as any).shape = s
  b.setTooltip(({symbol: 'Přečte aktuální hodnotu pojmenovaného objektu.', call: 'Zavolá funkci s hodnotami v závorkách.',
    binary: 'Vyber operaci mezi dvěma hodnotami.', item: 'Přečte prvek podle indexu nebo klíče.',
    method: name === 'value' ? 'Přečte 0 nebo 1 z pinu.' : 'Přečte měření od 0 do 65535.',
    boolean: 'True znamená pravda (1), False nepravda (0).', collection: 'Tlačítkem + přidej další položku.' })[op] || '')
  b.setColour(s.color || groups['Proměnné'])
  if (output) {
    b.setOutput(true, s.check === 'Boolean' ? ['Boolean', 'Number'] : s.check || allTypes)
    if (!s.check) b.setOutputShape(2)
  } else {
    b.setPreviousStatement(true)
    b.setNextStatement(true)
  }
  b.setInputsInline(true)
  if (op === 'builtin') {
    args.forEach((label, i) => addInput(b, 'a' + i,
      name === 'not' ? 'Boolean' : ['randint', 'uniform'].includes(name) ? 'Number' : 'Any', label))
    b.setTooltip({
      get: 'Přečte klíč ze slovníku. Když chybí, vrátí náhradní hodnotu.',
      not: 'Obrátí pravdu na nepravdu a naopak.',
      randint: 'Vybere celé číslo včetně obou mezí.',
      uniform: 'Vybere desetinné číslo mezi zadanými mezemi.',
      ticks_ms: 'Časovou značku porovnej pomocí ticks_diff.',
      ticks_diff: 'Uplynulý čas v milisekundách od uložené značky.',
    }[name] || name)
    if (!args.length) b.appendDummyInput().appendField('čas v ms')
  }
  else if (op === 'collection') collectionShape(b, s)
  else if (op === 'boolean') b.appendDummyInput().appendField(name)
  else if (op === 'symbol') {
    b.appendDummyInput().appendField(new B.FieldLabelSerializable(name), 'name')
  } else if (op === 'call') {
    b.appendDummyInput().appendField(new B.FieldLabelSerializable(name), 'name').appendField('(')
    args.forEach((v, i) => {
      const input = b.appendValueInput('a' + i)
      if (v) input.appendField(new B.FieldLabel(v), 'label' + i)
    })
    b.appendDummyInput('callEnd').appendField(')')
  } else if (op === 'method') {
    const input = b.appendDummyInput()
    if (methods[name]) {
      input.appendField(methods[name].label)
      b.setTooltip(methods[name].help)
    }
    if (name === 'isconnected') input.appendField('je připojena')
    if (name === 'ifconfig') input.appendField('IP adresa')
    input
      .appendField(new Choice(b, methodTarget(name), args[0]), 'name')
    if (!methods[name]) input.appendField(name === 'ifconfig' ? '.ifconfig()[0]' : '.' + name + '()')
    if (name === 'isconnected')
      b.setTooltip('Vrátí True, jakmile se stanice připojí a dostane IP adresu. Předtím vrací False.')
    if (name === 'ifconfig')
      b.setTooltip('Vrátí IPv4 adresu stanice jako text. Čti ji po úspěšném připojení.')
  } else if (op === 'choice') {
    addInput(b, 'a0', 'Any', name === 'options' ? 'náhodně z možností' : 'náhodně ze seznamu')
    b.setTooltip(name === 'options'
      ? 'Vlož seznam možností, například ["levá", "pravá"]. Vybere náhodně jednu.'
      : 'Vlož neprázdný seznam nebo jeho název, například barvy. Vybere náhodně jeden prvek.')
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
      this.appendDummyInput('start').appendField('▶  main')
      this.setNextStatement(true)
      this.setColour('#97143c')
      this.setDeletable(false)
      this.setTooltip('Začátek programu. Připoj blok pod main nebo pokračuj šipkou.')
    },
    saveExtraState() { return this.getInput('part0') ? { sections: true } : null },
    loadExtraState(s) { if (s.sections) setupMain(this) },
  }
  B.Blocks.pi_value = {
    init() {},
    saveExtraState() {
      return this.shape
    },
    loadExtraState({contents, ...s}) {
      defineValue(this, s as Shape)
      applyContents(this, contents)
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
            ref = refs(id).find(([pos]) => pos === i),
            check = slot(id, i),
            def = d.defaults[i]
          if (check) addInput(this, 'f' + i, check, txt)
          else {
            const input = this.appendDummyInput('field' + i)
            if (txt.trim()) input.appendField(txt.trim())
            let field: B.Field = new Suggest(def)
            if ((!i && named.includes(id)) || (id === 'asyncClimate' && i === 1))
              field.setValidator((s) => {
                const x = identifier(String(s))
                return !x || isName(x) ? x : null
              })
            if ((id === 'on_press' || id === 'on_release') && i === 2)
              field = new B.FieldDropdown([['0 · PULL_UP','0'],['1 · PULL_DOWN','1']])
            if (id === 'i2c' && i === 1) field = new Choice(this, 'controller', def)
            if (sensors[id] && i === 2) field = new Choice(this, 'address', def)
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
        if (txt.trim()) this.appendDummyInput('tail').appendField(txt.trim())
        if (id === 'ms' || id === 'sec') {
          this.removeInput('tail')
          this.appendDummyInput('unit').appendField(new B.FieldDropdown(
            id === 'ms' ? [['ms', 'ms'], ['s', 'sec']] : [['s', 'sec'], ['ms', 'ms']]
          ), 'unit')
        }
        if (d.body) this.appendStatementInput('body')
        if (['if', 'while', 'elif'].includes(id)) conditionShape(this, { terms: [0], otherwise: false })
        this.setInputsInline(true)
        this.setPreviousStatement(true)
        this.setNextStatement(true)
        this.setColour(colors[id] || groups[d.group])
        this.setTooltip(d.help + '\n' + render(d))
      },
      saveExtraState() { return this.form || this.shape || null },
      loadExtraState({contents, ...s}) {
        if (s.terms && ['if', 'while', 'elif'].includes(id)) conditionShape(this, {terms: s.terms, otherwise: s.otherwise})
        if (s.op === 'collection' && id === 'print') {
          if (this.getInput('f0')) this.removeInput('f0')
          collectionShape(this, s as Shape)
        }
        if (s.op === 'collection' && ['list', 'dict'].includes(id)) {
          if (!this.getInput('open')) {
            for (const input of this.inputList.slice(1)) this.removeInput(input.name)
            this.getInput('field0').appendField(id === 'dict' ? '= slovník' : '= seznam')
          }
          collectionShape(this, s as Shape)
        }
        applyContents(this, contents)
      },
    }
  }
}
const shadow = (v: string, check = 'Any') => ({ type: 'pi_slot' + check, fields: { v } })
function argument(v: string, check = 'Any', depth = 0): any {
  const nested = depth < 15 && v ? expression(v, depth) : null
  return nested && (!nested.extraState.check || check === 'Any' || nested.extraState.check === check || (check === 'Boolean' && nested.extraState.check === 'Number'))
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
  if (n.name === 'Boolean') return value({ op: 'boolean', name: src, args: [], check: 'Boolean', color: groups.Podmínky })
  if (n.name === 'ArrayExpression' || n.name === 'DictionaryExpression') {
    const name = n.name === 'ArrayExpression' ? 'list' : 'dict'
    const args: string[] = []
    for (let x = n.firstChild?.nextSibling; x?.nextSibling; x = x.nextSibling)
      if (![',', ':'].includes(x.name)) args.push(text(x))
    const shape = { op: 'collection', name, args: args.map(() => ''), color: colors[name] }
    if (collectionCode(shape, key => args[+key.slice(1)]) === src && !args.some(x => x.startsWith('*')))
      return value(shape, args, depth)
  }
  if (n.name === 'VariableName' && isName(src)) return value({ op: 'symbol', name: src, args: [] })
  const ip = src.match(/^(\w+)\.ifconfig\(\)\[0\]$/)
  if (ip) return value({ op: 'method', name: 'ifconfig', args: [ip[1]], color: groups['Wi-Fi'], check: 'String' })
  if (n.name === 'CallExpression') {
    const name = text(n.firstChild!),
      args: string[] = []
    const method = name.match(/^(\w+)\.(value|read_u16|isconnected|scan|temperature|humidity|lux)$/)
    for (let x = n.lastChild?.firstChild?.nextSibling; x?.nextSibling; x = x.nextSibling)
      if (x.name !== ',') args.push(text(x))
    if (method && !args.length)
      return value({
        op: 'method',
        name: method[2],
        args: [method[1]],
        color: colors[methods[method[2]]?.type] || groups[method[2] === 'isconnected' ? 'Wi-Fi' : 'Ovládání'],
        check: method[2] === 'scan' ? 'List' : method[2] === 'isconnected' ? 'Boolean' : 'Number',
      })
    if (name === 'choice' && args.length === 1) {
      const options = args[0].startsWith('[') && args[0].endsWith(']')
      return value({ op: 'choice', name: options ? 'options' : 'sequence', args: [''], color: groups['Matematika'] },
        args, depth)
    }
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
  if (id === 'list' || id === 'dict') {
    const items = expression(id === 'list' ? '[' + fields[1] + ']' : '{' + fields[1] + '}')
    if (items?.extraState.op === 'collection')
      return { ...items, type: 'pi_' + id, fields: { f0: fields[0] } }
  }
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
  const read = (k: string) => {
    const child = b.getInputTargetBlock(k)
    if (!child) missing?.add(b.id)
    return child ? codeOf(child, missing) : '___'
  }
  const shape = (b as any).shape
  if (shape?.op === 'collection') {
    const code = collectionCode(shape, read)
    if (id === 'value' || id === 'print') return code
    const name = b.getFieldValue('f0')
    if (!name) missing?.add(b.id)
    return (name || '___') + ' = ' + code
  }
  if ((b as any).form) return render(defs[id], [testCode(b, 0, read)])
  if (id === 'value') {
    if (shape.op === 'boolean') return shape.name
    const s: Shape = (b as any).shape,
      name = b.getFieldValue('name')
    if (s.op === 'method') return name + '.' + s.name + '()' + (s.name === 'ifconfig' ? '[0]' : '')
    if (s.op === 'builtin') {
      if (s.name === 'get') return '(' + read('a0') + ').get(' + read('a1') + ', ' + read('a2') + ')'
      if (s.name === 'not') return '(not (' + read('a0') + '))'
      if (s.name === 'ticks_diff') return 'ticks_diff(ticks_ms(), ' + read('a0') + ')'
      return s.name + '(' + s.args.map((_, i) => read('a' + i)).join(', ') + ')'
    }
    if (s.op === 'choice') return 'choice(' + read('a0') + ')'
    if (s.op === 'symbol') return name
    if (s.op === 'item') return read('a0') + '[' + read('a1') + ']'
    if (s.op === 'binary') {
      const v = read('a0') + ' ' + name + ' ' + read('a1')
      return (b.getParent() as any)?.shape?.op === 'binary' ? '(' + v + ')' : v
    }
    return name + '(' + s.args.map((_, i) => read('a' + i)).join(', ') + ')'
  }
  const d = defs[id === 'ms' || id === 'sec' ? b.getFieldValue('unit') : id]
  return render(
    d,
    d.defaults.map((_, i) => {
      const k = 'f' + i
      if (b.getInput(k)) return read(k)
      const v = b.getFieldValue(k)
      if (!v && ((i === 0 && named.includes(id)) || (id === 'asyncClimate' && i === 1))) {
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
      include('Kontejnery', x.name)
    )
      push(value({ op: 'symbol', name: x.name, args: [], color: x.color }))
  }
  for (const literal of ['True', 'False'])
    if (include('Podmínky', literal + (literal === 'True' ? ' pravda 1' : ' nepravda 0'))) push(expression(literal))
  for (const [op, src, g] of [
    ['==', 'x == 0', 'Podmínky'],
    ['+', 'x + 1', 'Matematika'],
    ['item', 'seznam[i]', 'Kontejnery'],
  ]) {
    if (include(g, src)) push(value(expression(src).extraState, ['', '']))
  }
  for (const [id, method] of [
    ['button', 'value'],
    ['adc', 'read_u16'],
  ]) {
    const name = [...idx.values()].find((x) => x.id === id)?.name || (id === 'button' ? 'tlacitko' : 'svetlo')
    if (include('Čtení komponent', method + ' ' + name))
      push(expression(name + '.' + method + '()'))
  }
  for (const [method, info] of Object.entries(methods)) {
    const name = [...idx.values()].find(x => x.id === info.type)?.name || defs[info.type].defaults[0]
    if (include(sensorGroup, info.label + ' ' + method + ' ' + name) || group === 'Čtení komponent')
      push(expression(name + '.' + method + '()'))
  }
  const wifi = [...idx.values()].find((x) => x.id === 'wifi_station')?.name || 'wifi'
  if (!query && group === 'Wi-Fi') {
    push(state('wifi_station', ['']))
    push(state('import', ['wifi_config', 'SSID, PASSWORD']))
    push(state('wifi_connect', [wifi, 'SSID', 'PASSWORD']))
  }
  if (include('Wi-Fi', 'stav připojení isconnected ' + wifi)) push(expression(wifi + '.isconnected()'))
  if (include('Wi-Fi', 'IP adresa ifconfig ' + wifi)) push(expression(wifi + '.ifconfig()[0]'))
  if (include('Matematika', 'náhodný výběr ze seznamu choice')) push(expression('choice(seznam)'))
  if (include('Matematika', 'náhodný výběr z možností choice')) {
    const choice = value({ op: 'choice', name: 'options', args: [''], color: groups['Matematika'] })
    choice.inputs.a0 = {
      shadow: shadow(''),
      block: value({ op: 'collection', name: 'list', args: ['', ''] }, ['', '']),
    }
    push(choice)
  }
  for (const [id, d] of Object.entries(defs)) {
    const shared = (group === 'Připojení komponent' && (id === 'i2c' || sensors[id])) ||
      (group === 'Čtení komponent' && id.startsWith('sense_'))
    if (!shared && ((!query && id === 'sec') || ['call', 'elif', 'else', 'tm_numbers', 'tm_scroll', 'tm_write'].includes(id) || !include(category(id), d.group + ' ' + d.title + d.help + d.pattern + (id === 'if' ? ' jinak elif else' : '')))) continue
    const a = d.defaults.map((v, i) => (slot(id, i) ? '' : v))
    for (const [pos, type] of refs(id))
      a[pos] = [...idx.values()].find(x => x.id === (type === 'buttonInput' ? 'button' : type))?.name || a[pos]
    if (id === 'on_press' || id === 'on_release') a[2] = idx.get(a[0])?.pressed ?? '0'
    if (id === 'every' || id === 'awaitMs') a[0] = d.defaults[0]
    if (named.includes(id)) a[0] = ''
    if (id === 'i2c') a.splice(1, 3, '0', '4', '5')
    if (id === 'def') a[1] = ''
    if (id === 'wifi_active') a[1] = 'True'
    if (id === 'rangeStep') { a[1] = '0'; a[3] = '1' }
    if (id === 'list' || id === 'dict') {
      const args = id === 'list' ? [''] : ['', '']
      push({ ...value({ op: 'collection', name: id, args }, args), type: 'pi_' + id, fields: { f0: '' } })
    } else push(state(id, a))
  }
  if (include('Další Python', 'vypiš více hodnot oddělovač print sep')) {
    push({ type: 'pi_print', extraState: { op: 'collection', name: 'print', args: ['', ''] },
      inputs: { a0: argument(''), a1: argument(''), separator: argument('" "') } })
  }
  for (const [name, groupName, args, check] of [
    ['get', 'Kontejnery', ['slovník', 'klíč', 'jinak'], ''],
    ['not', 'Podmínky', ['neplatí'], 'Boolean'],
    ['randint', 'Matematika', ['náhodně celé od', 'do'], 'Number'],
    ['uniform', 'Matematika', ['náhodně desetinné od', 'do'], 'Number'],
    ['ticks_ms', 'Čas', [], 'Number'],
    ['ticks_diff', 'Čas', ['uplynulo v ms od'], 'Number'],
  ] as [string, string, string[], string][]) {
    if (include(groupName, name + ' ' + args.join(' ')))
      push(value({ op: 'builtin', name, args, check, color: groups[groupName] || colors.dict }, args.map(() => '')))
  }
  for (const id of ['list', 'dict']) {
    if (include('Kontejnery', id === 'list' ? 'hodnota seznam' : 'hodnota slovník')) {
      const args = id === 'list' ? [''] : ['', '']
      push(value({ op: 'collection', name: id, args, color: colors[id] }, args))
    }
  }
  if (!query) {
    const order = ['pi_i2c', 'pi_sht31', 'pi_bh1750', 'pi_set', 'pi_increase', 'pi_list', 'pi_dict', 'pi_tuple', 'pi_def', 'pi_ret', 'pi_global', 'pi_if', 'pi_ms', 'pi_range']
    const rank = item => order.includes(item.type) ? order.indexOf(item.type) : order.length
    items.sort((a, b) => rank(a) - rank(b))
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
  if ((id === 'on_press' || id === 'on_release') && e.name === 'f0') {
    const active = indexOf(b).get(e.newValue)?.pressed
    if (active) b.setFieldValue(active, 'f2')
  }
  if (id === 'button' && e.name === 'f2') {
    for (const x of w.getAllBlocks(false))
      if (['on_press','on_release'].includes(kind(x)) && x.getFieldValue('f0') === b.getFieldValue('f0'))
        x.setFieldValue(e.newValue === 'Pin.PULL_DOWN' ? '1' : '0', 'f2')
  }
  const old = e.oldValue
  if (!named.includes(id) || e.name !== 'f0' || !old || !e.newValue || !isName(old)) return
  if (w.getAllBlocks(false).some((x) => x !== b && named.includes(kind(x)) && x.getFieldValue('f0') === old))
    return
  for (const x of w.getAllBlocks(false)) {
    const key = kind(x)
    if (key === 'value' && x.getFieldValue('name') === old) x.setFieldValue(e.newValue, 'name')
    for (const [pos] of refs(key))
      if (x.getFieldValue('f' + pos) === old) x.setFieldValue(e.newValue, 'f' + pos)
  }
}
