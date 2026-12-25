import { operand, comparison, logic } from './precedence'
import {driven} from './extensions'
import { kit, kitModules } from './kit'
import * as B from 'blockly/core'
import { onCar } from './platform'
import { libraryFunctions, libraryModules, readyNames } from './library'
import { activeIds, activeTree, hiddenPaths, libraryGroup, makerTitle, partsGroup, pathOf, places, rankIn, shortName, textGroup, within, type Named, type Place } from './shelves'
import { blockWords } from './blockWords'
import { blockNames, fieldLabels, withNames, wordNames, wordsOf } from './names'
import { goodName, padNames } from './pad'
import { carById, carCommands, carGroups, carModules, carValues, familyLabels, engineReady, familyOf, inFamily, makes, secretKeys, type Arg } from './picar'
import { methods, sensors, sensorGroup, hex, controller, gpioPins } from './sensors'
import { parser } from '@lezer/python'
import { inspect, imports, forPalette, defs, eventsGroup, groups, render, usable, matchCarValue, useSides } from './python'

import { applyContents, tryShape, setupMain, conditionShape, collectionShape, collectionCode, testCode, iteratorFields, iteratorShape, rangeShape } from './shapes'

export const components: Record<string, string> = {
  ...kit,
  led: 'LED · výstup', pwm: 'PWM · pulzní řízení', tm: 'Displej', wifi_station: 'Wi-Fi',
  button: 'Tlačítko', adc: 'ADC · analog', i2c: 'I²C',
  ...Object.fromEntries(Object.entries(sensors).map(([id, s]) => [id, s.model])),
}
// Kinds of parts that the student can hide in the menu.
const carParts: Record<string, string> = Object.fromEntries(Object.values(makes)
  .map(type => ['car_' + type, familyLabels[type][0].toUpperCase() + familyLabels[type].slice(1)]))
export const activeCategories = () => activeTree().flatMap(({ name, color, subs }) => [name, ...subs].map(path => [path, color]))
export const activeComponents = () => onCar() ? carParts : components
// Several blocks can create the same kind of part, for example a voice.
export const partOf = (id: string) => makes[id] ? 'car_' + makes[id] : id
function category(id: string) {
  if (['module', 'import'].includes(id)) return 'Importy knihoven'
  if (['read', 'analog'].includes(id)) return 'Čtení komponent'
  if (id === 'wifi_station') return 'Připojení komponent'
  const g = defs[id].group
  return ({ Komponenty: 'Připojení komponent', Ovládání: 'Ovládání komponent', Python: 'Další Python',
    Proměnné: 'Proměnné a seznamy', Seznamy: 'Proměnné a seznamy' })[g] || g
}

export const named = [
  ...Object.keys(makes),
  ...Object.keys(kit), 'keyRead', 'celsius','relative','readCm',
  'task', 'asyncLight', 'asyncClimate',
  'wifi_station', 'i2c', 'device', ...Object.keys(sensors).map(id => 'direct_' + id), ...Object.keys(sensors), ...Object.keys(methods).map(x => 'sense_' + x),
  'ledOnboard', 'chipADC', 'unpack',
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
  appendItem: [0, 'list'], insertItem:[0,'list'], removeItem:[0,'list'], sortList:[0,'list'], popItem:[0,'list'],
  popLast:[0,'list'], delItem:[0,'mutable'], setItem:[0,'mutable'], deinit:[0,'pwm'],
  read: [1, 'button'],
  analog: [1, 'adc'],
  freq: [0, 'pwm'],
  duty: [0, 'pwm'],
  percent: [0, 'pwm'],
}
Object.assign(targets, {
  turnSteps:[0,'stepper'],pixelRGB:[0,'strip'],keyRead:[1,'keypad'],oled:[1,'i2c'],drawText:[0,'oled'],drawPoint:[0,'oled'],eraseOLED:[0,'oled'],servoAngle:[0,'pwm'],
  level:[0,'bar'], bars:[0,'bar'], digit:[0,'seven'], segments:[0,'seven'], sendByte:[0,'shift'],
  lcd:[1,'i2c'], lcdLine:[0,'lcd'], backlight:[0,'lcd'], sampleDHT:[0,'climate'],
  celsius:[1,'climate'], relative:[1,'climate'], readCm:[1,'ranger'],
})
targets.device = [2, 'i2c']
for (const type of Object.keys(sensors)) targets[type] = [1, 'i2c']
for (const [method, info] of Object.entries(methods)) targets['sense_' + method] = [1, info.type]
const refs = (id: string): [number, string][] => {
  if (carById[id]) return carById[id].args.flatMap((arg, i): [number, string][] => familyOf(arg) ? [[i, arg as string]] : [])
  if (id.startsWith('tm_')) return [[0, 'tm']]
  if (id === 'on_press' || id === 'on_release') return [targets[id], [1, 'task']]
  return targets[id] ? [targets[id]] : []
}
const partColors: Record<string, string> = { car: carGroups['Jízda'], flow: carGroups['Jízda'], music: carGroups['Zvuk a hudba'], tts: carGroups['Řeč'], stt: carGroups['Řeč'],
  llm: carGroups['Umělá inteligence'], assistant: carGroups['Umělá inteligence'], remote: carGroups['Dálkové ovládání'], in: '#1165ab', adc: '#087c81', pwm: '#8a4c99', sonar: '#1165ab', accel: '#1165ab',
  gled: '#087759', gpwm: '#8a4c99', grgb: '#087759', gbtn: '#1165ab', gpir: '#1165ab', gout: '#267894', gbuzzer: '#a34c3b', gtone: '#a34c3b', gservo: '#267894', gadc: '#087c81', granger: '#1165ab', gdht: '#1165ab', gkey: '#1165ab', ...Object.fromEntries(['gbar', 'gseven', 'gshift', 'gtm', 'glcd', 'goled', 'gstep', 'gstrip'].map(id => [id, '#267894'])), ...Object.fromEntries(Object.entries(sensors).map(([id, s]) => ['g' + id, s.color])), out: '#267894', servo: '#267894', motor: '#267894', rgb: '#267894', buzzer: '#267894' }
const labels = {
  ...Object.fromEntries(Object.entries(makes).map(([id, type]) => [id, familyLabels[type]])),
  ...kit,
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
  ...Object.fromEntries(carCommands.map(c => [c.id, makes[c.id] ? partColors[makes[c.id]] : carGroups[c.group] || groups[c.group]])),
  ...Object.fromEntries(Object.keys(kit).map(id=>[id,'#267894'])),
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
  machine: ['Pin', 'ADC', 'PWM', 'I2C', 'SPI', 'UART', 'Timer'],
  time: ['sleep', 'sleep_ms', 'sleep_us', 'ticks_us', 'ticks_ms', 'ticks_diff'],
  network: ['WLAN'],
  wifi_config: ['SSID', 'PASSWORD'],
  random: ['randint', 'choice', 'random', 'uniform'],
  tm1637: ['TM1637'],
  asyncio: ['sleep_ms as async_sleep_ms', 'gather', 'create_task'],
  pie_events: ['schedule','every','on_press','on_release','run_events'],
  pie_kit: kitModules,
  pie_i2c: Object.values(sensors).map(s => s.model),
  math: ['sqrt', 'pi', 'sin', 'cos'],
  sys: ['version', 'platform'],
  os: ['listdir', 'remove'],
  json: ['loads', 'dumps'],
}
const activeModules = (): Record<string, string[]> => onCar() ? carModules : modules
const moduleMembers = (name: string): string[] => Object.hasOwn(activeModules(), name) ? activeModules()[name] : [...libraryFunctions(name)?.keys() ?? []].reverse()
const identifier = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, '_')
export const isName = (s: string) =>
  /^[a-zA-Z_]\w*$/.test(s) &&
  !/^(if|else|elif|for|in|while|def|try|except|finally|return|True|False|None|class|and|or|not|import|from|as|break|continue|pass|is|global|del|lambda|yield|raise|with|assert|async|await|nonlocal)$/.test(
    s,
  )
// The pin and the parts wired to it narrow the menu to commands for that part.
export type SymbolInfo = { pressed?: string; onboard?: boolean; pin?: number; parts?: string[]; name: string; id: string; args: string[]; color: string; label: string }
export type Index = Map<string, SymbolInfo>
const indices = new WeakMap<B.Workspace, Index>()
export function useExampleNames(workspace:B.Workspace,names:Index){
  indices.set(workspace,names)
}
function indexOf(b: B.Block): Index {
  return visibleNames(indices.get((b.workspace as B.WorkspaceSvg).targetWorkspace || b.workspace) || new Map(),b)
}
export const kind = (b: B.Block) => b.type.slice(3)
export function componentType(b: B.Block) {
  if(kind(b)==='ledOnboard')return 'led'
  if(kind(b)==='chipADC')return 'adc'
  if(kind(b)==='legacyWifi')return 'wifi_station'
  const id = kind(b)
  if (id === 'device') return Object.keys(sensors).find(key => sensors[key].model === b.getFieldValue('f1')) || 'bh1750'
  return id.replace(/^direct_/, '')
}
const localNames=new WeakMap<Index,Map<B.Block,Index>>()
function enclosing(b:B.Block){
  for(let parent=b.getSurroundParent();parent;parent=parent.getSurroundParent())
    if(['def','task'].includes(kind(parent)))return parent
}
// Names inside functions, they can stand for parts too.
export const innerNames = (index: Index) => [...localNames.get(index)?.values() || []]
export function visibleNames(index:Index,b?:B.Block|null):Index{
  if(!b)return index
  const scopes=localNames.get(index)
  const chain:Index[]=[]
  for(let scope=enclosing(b);scope;scope=enclosing(scope)){
    const names=scopes?.get(scope)
    if(names)chain.unshift(names)
  }
  if(!chain.length)return index
  const result=new Map(index)
  for(const scope of chain)for(const [name,item] of scope)result.set(name,item)
  return result
}
export function symbols(w: B.Workspace, active?: Set<string>) {
  const outer:Index=new Map()
  const scopes=new Map<B.Block,Index>()
  localNames.set(outer,scopes)
  const scopeFor=(owner:B.Block)=>{
    if(!scopes.has(owner))scopes.set(owner,new Map())
    return scopes.get(owner)!
  }
  const globals=new Map<B.Block,Set<string>>()
  for(const block of w.getBlocksByType('pi_global',false)){
    const owner=enclosing(block)
    if(!owner||active&&!active.has(block.id))continue
    if(!globals.has(owner))globals.set(owner,new Set())
    for(const n of String(block.getFieldValue('f0')).split(','))globals.get(owner)!.add(n.trim())
  }
  for (const b of w.getAllBlocks(false)) {
    const id = componentType(b)
    if (active && !active.has(b.id)) continue
    if(id==='import'&&b.getFieldValue('f0')==='wifi_config'){
      for(const name of importMembers(b))if(['SSID','PASSWORD'].includes(name))
        outer.set(name,{id:'set',name,label:'nastavení Wi-Fi',args:[],color:groups['Wi-Fi']})
    }
    if(id==='import'&&b.getFieldValue('f0')==='secret'){
      for(const name of importMembers(b))if(secretKeys.includes(name))
        outer.set(name,{id:'set',name,label:'klíč k AI',args:[],color:carGroups['Umělá inteligence']})
    }
    // Functions from a program in the library are called like own functions.
    const offered = id === 'import' ? libraryFunctions(b.getFieldValue('f0')) : undefined
    if (offered) for (const member of importMembers(b)) {
      const [name, as] = member.split(/\s+as\s+/), args = offered.get(name)
      if (args) outer.set(as || name, { id: 'def', name: as || name, args, label: 'z programu ' + b.getFieldValue('f0'), color: colors.def })
    }
    if (!named.includes(id) && !['range', 'rangeStep', 'pairs', 'for'].includes(id)) continue
    const fields = id === 'for' || id === 'pairs' ? iteratorFields(b)
      : ['asyncClimate','unpack'].includes(id) ? ['f0', 'f1'] : ['f0']
    for (const name of fields.map(key => b.getFieldValue(key)).join(',')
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
      const owner=enclosing(b)
      const idx=owner&&!globals.get(owner)?.has(name)?scopeFor(owner):outer
      for(const param of args)if(isName(param)&&!scopeFor(b).has(param))
        scopeFor(b).set(param,{id:'set',name:param,args:[],label:'parametr '+name,color:groups.Proměnné})
      if (!idx.has(name) || labels[id])
        idx.set(name, {
          id,
          name,
          args,
          onboard: kind(b) === 'ledOnboard',
          pin: Number(codeOf(b).match(/\((?:Pin\()?\s*(\d+)\b/)?.[1] ?? NaN),
          pressed: id === 'button' ? (b.getFieldValue('f2') === 'Pin.PULL_DOWN' ? '1' : '0') : undefined,
          label: labels[id] || 'proměnná',
          color: colors[id] || groups['Proměnné'],
        })
    }
  }
  if (!active) indices.set(w, outer)
  return outer
}
function matchingNames(idx: Index, type: string) {
  if (type.startsWith('#')) return [...idx.values()].filter(x => inFamily(x.id, type.slice(1))).map(x => x.name)
  return [...idx.values()].filter(x => type==='mutable' ? ['list','dict'].includes(x.id) : x.id === (type === 'buttonInput' ? 'button' : type)).map(x => x.name)
}
function choices(b: B.Block, type: string) {
  if (type === 'sda') return gpioPins.filter(pin => pin % 2 === 0).map(String)
  if (type === 'scl') return gpioPins.filter(pin => controller(Number(b.getFieldValue('f1')),pin) >= 0).map(String)
  if (type === 'controller') return ['0', '1']
  if (type === 'address') return sensors[componentType(b)].addresses.map(hex)
  if (type === 'module') return [...Object.keys(activeModules()), ...libraryModules()]
  if (type === 'member') return moduleMembers(b.getFieldValue('f0'))
  const own = matchingNames(indexOf(b), type)
  // A program or a function from the library is brought in as soon as it is chosen.
  return type === 'def' && !b.isInFlyout ? [...new Set([...own, ...readyNames().filter(name => !indexOf(b).has(name))])] : own
}
/** Fields of a block that hold the name of a function without calling it. */
export const functionFields = (b: B.Block) => {
  const command = kind(b) === 'value' && (b as any).shape?.op === 'car' ? (b as any).shape.name : kind(b)
  return (carById[command]?.args ?? []).flatMap((arg, i) => arg === 'Function' ? ['f' + i] : [])
}
const fixedChoices = new Set(['sda','scl','controller', 'address', 'module', 'member'])
const choiceHint: Record<string, string> = {
  bar:'vyber sloupec', seven:'vyber displej', shift:'vyber registr', lcd:'vyber LCD',
  task: 'vyber úlohu', i2c: 'vyber sběrnici', wifi_station: 'vyber stanici', pwm: 'vyber PWM',
  led: 'vyber výstup', button: 'vyber vstup', buttonInput: 'vyber vstup', adc: 'vyber ADC', tm: 'vyber displej',
  member: 'vyber název', mutable:'vyber seznam nebo slovník', list:'vyber seznam',
}
const singleImport = /^(?:\*|[_\p{ID_Start}][_\p{ID_Continue}]*(?:\s+as\s+[_\p{ID_Start}][_\p{ID_Continue}]*)?)$/u
function splitImport(source: string) {
  const members = source.split(',').map(name => name.trim())
  return members.every(name => singleImport.test(name)) ? members : null
}
class Choice extends B.FieldDropdown {
  constructor(block: B.Block, type: string, initial: string) {
    super(function (this: B.FieldDropdown) {
      const items = choices(block, type)
      const current = (this as Choice).pending ?? this.getValue() ?? initial
      const values = [...new Set([...(fixedChoices.has(type) ? [] : ['']), ...items, current])]
      if (type === 'sda' || type === 'scl') return (items.length ? items : [current]).map(pin => [pin,pin] as [string,string])
      const opts = values.map((name) => {
        const info = indexOf(block).get(name)
        return [
          info && ['button', 'led'].includes(info.id)
            ? name + ' · ' + info.label
            : type==='member' && block.getFieldValue('f0')==='machine' && ['SPI','UART','Timer'].includes(name) ? name+' · jen na desce'
            : type === 'def' && name && name !== current && !info && readyNames().includes(name) ? name + ' · z knihovny' : name || choiceHint[type] || (type.startsWith('#') || type === 'def' ? 'vyber jméno' : 'vyber čidlo'),
          name,
        ] as [string, string]
      })
      return [...opts, ['Vlastní…', '__custom__'] as [string, string]]
    })
    this.setValue(initial)
    this.setValidator((v) => {
      if (v !== '__custom__') return v
      const label = type === 'member' ? 'Napiš jeden název, případně název s aliasem (např. Pin as GPIO)'
        : 'Napiš vlastní název nebo výběr oddělený čárkou'
      const name = prompt(label, this.getValue() || '')?.trim()
      return name && (type !== 'member' || singleImport.test(name)) ? name : null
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
    return typeof v === 'string' ? v : null
  }
}
// Names of the tiles on the controller. The value is the text in Python, so the program and the controller always match.
class PadChoice extends B.FieldDropdown {
  private pending?: string
  constructor(initial: string, shows: boolean) {
    super(function (this: B.FieldDropdown) {
      const current = (this as PadChoice).pending ?? this.getValue() ?? initial
      const names = [...(shows ? padNames.shown : padNames.read).map(n => '"' + n + '"'), current, ...[...'ABCDEFGHIJKLMNOPQ'].map(n => '"' + n + '"')]
      return [...[...new Set(names)].map(v => [v.slice(1, -1), v] as [string, string]), ['Vlastní…', '__custom__'] as [string, string]]
    })
    this.setValue(initial)
    this.setValidator(v => {
      if (v !== '__custom__') return v
      const name = prompt('Jméno prvku, jak ho má Ovladač', String(this.getValue() || '').slice(1, -1))?.trim()
      return name && goodName(name) ? '"' + name + '"' : null
    })
  }
  protected doValueUpdate_(v: string) {
    this.pending = v
    this.getOptions(false)
    super.doValueUpdate_(v)
    this.pending = undefined
  }
  protected doClassValidation_(v: string) { return typeof v === 'string' ? v : null }
}
class ImportModuleChoice extends Choice {
  protected onItemSelected_(menu: B.Menu, item: B.MenuItem) {
    const block = this.getSourceBlock()!
    const old = this.getValue()
    const group = B.Events.getGroup()
    B.Events.setGroup(group || true)
    try {
      super.onItemSelected_(menu, item)
      const available = moduleMembers(this.getValue() || '')
      if (this.getValue() !== old && available.length) changeImportMembers(block, [available[0]])
    } finally { B.Events.setGroup(group) }
  }
}
class FirstImportChoice extends Choice {
  loadState(state: unknown) {
    // Starší projekty ukládaly celý seznam do jediného pole f1.
    const members = typeof state === 'string' ? splitImport(state) : null
    if (members && members.length > 1) setImportMembers(this.getSourceBlock()!, members)
    else super.loadState(state)
  }
}
const importDefaults = () => onCar() ? ['gpiozero', 'LED'] : defs.import.defaults
const importField = (index: number) => index ? 'member' + index : 'f1'
export function importMembers(b: B.Block): string[] {
  const result:string[]=[]
  while(b.getField(importField(result.length))) result.push(b.getFieldValue(importField(result.length)))
  return result
}
function setImportMembers(b: B.Block, members: string[]) {
  // A single row also keeps old layouts with inline=false horizontal.
  const row=b.getInput('imports')||b.appendDummyInput('imports')
  const count=importMembers(b).length
  if(count)row.removeField('addImport',true)
  else row.appendField(fieldLabels('import')[0]).appendField(new ImportModuleChoice(b,'module',importDefaults()[0]),'f0').appendField(fieldLabels('import')[1])
  for(let i=count-1;i>=members.length;i--){
    row.removeField(importField(i))
    if(i)row.removeField('and'+i)
  }
  members.forEach((name, i) => {
    const field = importField(i)
    if (b.getField(field)) {
      b.setFieldValue(name, field)
      return
    }
    if(i)row.appendField('a','and'+i)
    row.appendField(i === 0 ? new FirstImportChoice(b, 'member', name) : new Choice(b, 'member', name), field)
  })
  const label = 'Přidat položku importu'
  const icon = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 26 26"><circle cx="13" cy="13" r="12" fill="white"/><path d="M7 13h12m-6-6v12" fill="none" stroke="#822044" stroke-width="2"/></svg>')
  const add = new B.FieldImage(icon, 22, 22, label, () => {
    if ((b as B.BlockSvg).isInFlyout) return
    const current = importMembers(b)
    const available = choices(b, 'member')
    changeImportMembers(b, [...current, available.find(name => !current.includes(name)) ?? ''])
  })
  add.setTooltip(label)
  row.appendField(add, 'addImport')
}
export function changeImportMembers(b: B.Block, members: string[]) {
  const before = b.saveExtraState!()
  B.Events.disable()
  try { setImportMembers(b, members) } finally { B.Events.enable() }
  B.Events.fire(new B.Events.BlockChange(b, 'mutation', null, JSON.stringify(before), JSON.stringify({ members })))
}
export function importRemovalOptions(b: B.Block) {
  if (kind(b) !== 'import') return []
  const members = importMembers(b)
  return members.length > 1 ? members.map((name, index) => ({
    text: '− Odebrat položku importu ' + (index + 1) + (name ? ' · ' + name : ''),
    enabled: true,
    callback: () => changeImportMembers(b, members.filter((_, i) => i !== index)),
  })) : []
}
function orderedNames(idx: Index) {
  function rank(x: SymbolInfo) {
    if (x.label === 'proměnná') return 0
    return ({ list: 1, dict: 2, tuple: 3, task: 5, def: 6 })[x.id] ?? 4
  }
  return [...idx.values()].sort((a, b) => rank(a) - rank(b) || a.label.localeCompare(b.label, 'cs'))
}

class Suggest extends B.FieldTextInput {
  maxDisplayLength = Infinity
  protected updateSize_() {
    // The browser reserves space for the datalist arrow in the HTML editor.
    const margin = this.isBeingEdited_ && this.workspace_
      ? this.getConstants()!.FIELD_BORDER_RECT_X_PADDING + 8 / this.workspace_.getAbsoluteScale()
      : undefined
    super.updateSize_(margin)
  }
  protected getText_() {
    return (super.getText_() ?? this.getValue()) || '\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0'
  }
  protected showEditor_(e?: Event, quiet?: boolean, focus?: boolean) {
    super.showEditor_(e, quiet, focus)
    const el = this.htmlInput_,
      b = this.getSourceBlock()
    if (!el || !b) return
    el.style.paddingInline = '0.5em'
    const dl = document.createElement('datalist')
    dl.id = 'names-' + crypto.randomUUID()
    const input = b.outputConnection?.targetConnection?.getCheck()
    if (b.type === 'pi_slotAny' && (!input || input.includes('String'))) {
      const text = new Option('" "', '" "')
      text.label = 'Text · napiš ho mezi uvozovky'
      dl.appendChild(text)
      el.addEventListener('input', event => {
        if (el.value === text.value && event.inputType !== 'insertText')
          el.setSelectionRange(1, 2)
      })
    }
    for (const x of orderedNames(indexOf(b))) {
      const option = document.createElement('option')
      option.value = x.name
      option.label = x.label
      dl.appendChild(option)
    }
    el.parentNode?.appendChild(dl)
    el.setAttribute('list', dl.id)
    this.forceRerender()
  }
  protected widgetDispose_() {
    super.widgetDispose_()
    this.forceRerender()
  }
}
export function slot(id: string, i: number) {
  if (carById[id]) return socket(carById[id].args[i])
  if(id==='catchAs'||id==='catchType'||id==='unpack'&&i<2||['decrease','multiply'].includes(id)&&!i)return ''
  if (i === 0 && (named.includes(id)||id==='legacyWifi')) return ''
  if (
    ['import', 'module', 'def', 'comment', 'raw', 'global', 'increase', 'list', 'dict'].includes(id) &&
    !(id === 'increase' && i === 1)
  )
    return ''
  if (['on_press','on_release','asyncClimate'].includes(id)) return ''
  if (id === 'awaitMs' || (id === 'every' && i === 0)) return 'Number'
  if (id === 'device') return ''
  if (id.startsWith('direct_')) return ''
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
      'decrease', 'multiply', 'us',
    ].includes(id)
  )
    return 'Number'
  return 'Any'
}
const socket = (arg: Arg) => typeof arg !== 'string' || arg === '=' || arg === 'Function' || arg === 'Pad' || arg.startsWith('#') ? '' : arg === 'List' ? 'Any' : arg
// Older projects saved only the name of a special key, SPACE instead of key.SPACE.
class KeyChoice extends B.FieldDropdown {
  protected doClassValidation_(v?: string) {
    return super.doClassValidation_(v && /^[A-Z_]+$/.test(v) ? 'key.' + v : v)
  }
}
// Names that hold a pressed key. A text compared with them is a key, not a sentence.
let keyHolders = new Set<string>()
const pressed = String.raw`(?:readchar\.)?read(?:key|char)\(\)(?:\.lower\(\))?`
export const hasSides = (layout: any) => JSON.stringify(layout ?? '').includes('"pi_car_steerSide"')
/** What single lines cannot tell: which names hold a key and which steering block the program uses. */
export function readContext(code: string, layout?: any) {
  useSides(/\.set_dir_servo_angle\(\+/.test(code) || hasSides(layout))
  keyHolders = new Set(onCar() ? [...code.matchAll(new RegExp('^[ \\t]*(\\w+)[ \\t]*=[ \\t]*' + pressed + '[ \\t]*(?:#.*)?$', 'gm'))].map(m => m[1]) : [])
}
const holdsKey = (src: string) => onCar() && (keyHolders.has(src.replace(/\.lower\(\)$/, '')) || new RegExp('^' + pressed + '$').test(src))
const isKey = (src: string) => /^".+"$/.test(src) && (carById.car_keyName.args[0] as string[][]).some(([, v]) => v === src)
// Every fixed part of a car command, the same for a command and for a value.
function carField(b: B.Block, arg: Arg, initial: string): B.Field {
  if (b.type === 'pi_value' && (b as any).shape?.name === 'car_keyName') return new KeyChoice(arg as [string, string][])
  if (Array.isArray(arg)) return new B.FieldDropdown(arg)
  if (familyOf(arg)) return new Choice(b, arg, initial)
  if (arg === 'Function') return new Choice(b, 'def', initial)
  if (arg === 'Pad') return new PadChoice(initial, b.type === 'pi_car_remoteSet')
  return new Suggest(initial)
}
// Paths, models and sentences are hard to guess, so they come filled in. Numbers stay for the student.
const sampleValue = (id: string, i: number) => {
  const {args, defaults} = carById[id]
  if (id === 'car_keyName') return '"w"'
  // The first name of the open controller saves the student one choice.
  if (args[i] === 'Pad') return ((id === 'car_remoteSet' ? padNames.shown : padNames.read)[0] ?? defaults[i].slice(1, -1)).replace(/^|$/g, '"')
  return socket(args[i]) && !(typeof args[i] === 'string' && ['Any', 'List'].includes(args[i] as string) && /^["'[]/.test(defaults[i])) ? '' : defaults[i]
}
function carValue(id: string, args = carById[id].args.map((arg, i) => socket(arg) || arg === 'Function' || familyOf(arg) ? '' : carById[id].defaults[i]), depth = 0): any {
  const c = carById[id]
  return {
    type: 'pi_value', extraState: { op: 'car', name: id, args: [], check: c.output === 'Any' ? '' : c.output, color: colors[id] },
    fields: Object.fromEntries(c.args.flatMap((arg, i) => socket(arg) ? [] : [['f' + i, args[i]]])),
    inputs: Object.fromEntries(c.args.flatMap((arg, i) => socket(arg) ? [['a' + i, argument(args[i], socket(arg), depth + 1)]] : [])),
  }
}
function addInput(b: B.Block, name: string, check: string, label = '') {
  const i = b.appendValueInput(name)
  if (label.trim()) i.appendField(label.trim())
  if (check !== 'Any') i.setCheck(check === 'Boolean' ? ['Boolean', 'Number'] : check)
}
// These expressions have more than one argument or use non-call notation.
const expressions:Record<string,[string,string[],string,string,string]>={
  min2:['Matematika',['menší z','a'],'min(@, @)','','Vybere menší ze dvou hodnot.'],
  max2:['Matematika',['větší z','a'],'max(@, @)','','Vybere větší ze dvou hodnot.'],
  clamp:['Matematika',['omez','mezi','a'],'min(max(@, @), @)','Number','Dolní mez vlož před horní. Hodnoty uvnitř rozsahu zůstanou stejné.'],
  digits:['Matematika',['zaokrouhli','desetinných míst'],'round(@, @)','Number','Pro zaokrouhlení na desetiny nastav počet míst na 1.'],
  index:['Proměnné a seznamy',['v seznamu','pozice hodnoty'],'@.index(@)','Number','Vrátí index prvního výskytu hodnoty. Nejprve ověř, že v seznamu je.'],
  pop:['Proměnné a seznamy',['ze seznamu','vyjmi na indexu'],'@.pop(@)','','Odebere položku a vrátí její hodnotu. Pro poslední položku zadej −1.'],
  last:['Proměnné a seznamy',['vyjmi poslední ze seznamu'],'@.pop()','','Vrátí poslední hodnotu a zkrátí seznam. Předem ověř, že není prázdný.'],
  upper:['Výpis a text',['velká písmena'],'@.upper()','String','Vrátí kopii textu s velkými písmeny. Převod diakritiky závisí na verzi Pythonu.'],
  split:['Výpis a text',['rozděl text','podle'],'@.split(@)','List','Rozdělí text na seznam podle oddělovače, třeba čárky.'],
  words:['Výpis a text',['rozděl na slova'],'@.split()','List','Rozdělí text podle mezer a dalších bílých znaků.'],
  formatted:['Výpis a text',['text s hodnotami'],'f@','String','Vlož text v uvozovkách, jména proměnných dej do složených závorek.'],
  None:['Podmínky',[],'None','','Chybějící hodnota. Nula je také hodnota, proto je rozdíl mezi 0 a None.'],
  ticks_us:['Čas',[],'ticks_us()','Number','Časová značka v mikrosekundách. Porovnej dvě značky pomocí ticks_diff.'],
}
function expressionBlock(name:string,inputs:string[],depth=0){
  const [group,args,,check]=expressions[name]
  return value({op:'builtin', name, args, check, color:groups[group]||groups.Python},inputs,depth)
}
const singleArg = {
  sqrt:{label:'odmocnina',check:'Number',group:'Matematika',help:'Druhá odmocnina nezáporného čísla. Pro délku úhlopříčky odmocni součet čtverců stran.'},
  sorted:{label:'seřazená kopie',check:'List',group:'Proměnné a seznamy',help:'Vrátí nový seřazený seznam. Původní seznam zůstane beze změny.'},
  abs: {label:'abs · absolutní hodnota', check:'Number', group:'Matematika', help:'Vrátí vzdálenost čísla od nuly. Hodí se pro odchylku nebo měření náklonu.'},
  round: {label:'round · zaokrouhli', check:'Number', group:'Matematika', help:'Zaokrouhlí číslo na nejbližší celé číslo.'},
  sum: {label:'sum · součet položek', check:'Number', group:'Matematika', help:'Sečte čísla v seznamu. Pro prázdný seznam vrátí nulu.'},
  min: {label:'min · nejmenší položka', check:'', group:'Matematika', help:'Najde minimum v neprázdném seznamu srovnatelných hodnot.'},
  max: {label:'max · největší položka', check:'', group:'Matematika', help:'Najde maximum v neprázdném seznamu srovnatelných hodnot.'},
  len: {label:'len · počet položek', check:'Number', group:'Proměnné a seznamy', help:'Vrátí délku seznamu, počet klíčů slovníku nebo délku textu.'},
  int: { label: 'int · na celé číslo', check: 'Number', help: 'Převede text s celým číslem nebo číslo na celé číslo. Desetinnou část odřízne.' },
  float: { label: 'float · na desetinné číslo', check: 'Number', help: 'Převede hodnotu na desetinné číslo. V textu použij desetinnou tečku.' },
  str: { label: 'str · na text', check: 'String', help: 'Převede hodnotu na text, který lze spojit s dalším textem.' },
}
function oneArgBlock(name: string, arg: string, depth = 0) {
  const { label, check } = singleArg[name]
  return value({ op: 'builtin', name, args: [label], check, color: groups[singleArg[name].group || 'Výpis a text'] || groups.Proměnné }, [arg], depth)
}
const allTypes = ['Number', 'Boolean', 'String', 'List', 'Object']
type Shape = { gaps?:string[], keywords?:string[], op: string; name: string; args: string[]; color?: string; output?: boolean; check?: string }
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
  if (op === 'car') {
    const c = carById[name]
    const words = c.title.split('@')
    c.args.forEach((arg, i) => {
      if (socket(arg)) return addInput(b, 'a' + i, socket(arg), words[i])
      const input = b.appendDummyInput()
      if (words[i].trim()) input.appendField(words[i].trim())
      input.appendField(carField(b, arg, c.defaults[i]), 'f' + i)
    })
    if (words.at(-1)!.trim()) b.appendDummyInput().appendField(words.at(-1)!.trim())
    b.setTooltip(c.help + '\n' + render(c as any))
  }
  else if (op === 'builtin') {
    // Saved projects carry the labels of their time, the table has the current ones.
    const labels = blockNames[name] ? fieldLabels(name) : args
    args.forEach((_, i) => addInput(b, 'a' + i,
      name === 'not' ? 'Boolean' : ['randint', 'uniform', 'abs', 'round'].includes(name) ? 'Number' : 'Any', labels[i]))
    b.setTooltip(expressions[name]?.[4] || singleArg[name]?.help || {
      get: 'Přečte klíč ze slovníku. Když chybí, vrátí náhradní hodnotu.',
      minus: 'Obrátí znaménko. Z čísla 5 udělá −5.',
      not: 'Obrátí pravdu na nepravdu a naopak.',
      randint: 'Vybere celé číslo včetně obou mezí.',
      uniform: 'Vybere desetinné číslo mezi zadanými mezemi.',
      ticks_ms: 'Časovou značku porovnej pomocí ticks_diff.',
      ticks_diff: 'Uplynulý čas v milisekundách od uložené značky.',
    }[name] || name)
    if (!args.length) b.appendDummyInput().appendField(wordsOf(name))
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
    if (name === 'isconnected' || name === 'ifconfig') input.appendField(wordsOf(name))
    input
      .appendField(new Choice(b, methodTarget(name), args[0]), 'name')
    if (!methods[name]) input.appendField(name === 'ifconfig' ? '.ifconfig()[0]' : '.' + name + '()')
    if (name === 'isconnected')
      b.setTooltip('Vrátí True, jakmile se stanice připojí a dostane IP adresu. Předtím vrací False.')
    if (name === 'ifconfig')
      b.setTooltip('Vrátí IPv4 adresu stanice jako text. Čti ji po úspěšném připojení.')
  } else if (op === 'choice') {
    addInput(b, 'a0', 'Any', wordsOf(name))
    b.setTooltip(name === 'options'
      ? 'Vlož seznam možností, například ["levá", "pravá"]. Vybere náhodně jednu.'
      : 'Vlož neprázdný seznam nebo jeho název, například barvy. Vybere náhodně jeden prvek.')
  } else if (op === 'binary') {
    const bool = s.check === 'Boolean'
    const ops = bool ? ['==', '!=', '<', '>', '<=', '>=', 'in', 'not in', 'and', 'or'] : ['+', '-', '*', '/', '//', '%', '**']
    addInput(b, 'a0', 'Any')
    b.appendDummyInput().appendField(new B.FieldDropdown(ops.map((v) => [({in:'je v (in)','not in':'není v (not in)',and:wordsOf('and'),or:'nebo (or)'})[v] || v, v] as [string, string])), 'name')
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
  B.Blocks.pi_import = {
    init(this: B.Block) {
      const d = defs.import
      setImportMembers(this, [importDefaults()[1]])
      this.setInputsInline(true)
      this.setPreviousStatement(true)
      this.setNextStatement(true)
      this.setColour(groups[d.group])
      this.setTooltip(d.help + '\n' + render(d))
    },
    saveExtraState() { return { members: importMembers(this) } },
    loadExtraState({members}) { if (members?.length) setImportMembers(this, members) },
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
    if (id === 'import') continue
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
          if (id === 'range' && i === 1) {
            this.appendValueInput('f1').setCheck('Number').appendField(new B.FieldLabel(wordNames.range), 'endLabel')
          } else if (check) addInput(this, 'f' + i, check, txt)
          else {
            const input = this.appendDummyInput('field' + i)
            const label = id === 'pairs' ? ['pro', ',', 'v'][i] : txt.trim()
            if (label) input.appendField(label)
            let field: B.Field = new Suggest(def)
            if ((!i && (named.includes(id)||['range','rangeStep','for','pairs','increase','decrease','multiply'].includes(id))) || (['asyncClimate','unpack','pairs'].includes(id) && i === 1))
              field.setValidator((s) => {
                const x = identifier(String(s))
                if(this.rendered)this.setWarningText(
                  /[^\x00-\x7F]/.test(String(s)) ? 'V názvech bloků používej písmena bez diakritiky. Navržený název je '+x+'.' : null,
                  'identifier'+i)
                return !x || isName(x) ? x : null
              })
            if ((id === 'on_press' || id === 'on_release') && i === 2)
              field = new B.FieldDropdown([['0 · PULL_UP','0'],['1 · PULL_DOWN','1']])
            if (id.startsWith('direct_') && i) field = new Choice(this, i === 1 ? 'sda' : 'scl', def)
            if (id === 'i2c' && i === 1) field = new Choice(this, 'controller', def)
            if (id === 'device' && i === 1) field = new B.FieldDropdown(Object.values(sensors).map(({model}) => [model, model] as [string,string]))
            if ((id === 'device' && i === 3) || (sensors[id] && i === 2)) field = new Choice(this, 'address', def)
            if (ref?.[0] === i) field = new Choice(this, ref[1], def)
            if (id === 'button' && i === 2)
              field = new B.FieldDropdown([
                ['PULL_UP', 'Pin.PULL_UP'],
                ['PULL_DOWN', 'Pin.PULL_DOWN'],
              ])
            if (carById[id] && carById[id].args[i] !== '=') field = carField(this, carById[id].args[i], def)
            if (id === 'module') field = new Choice(this, 'module', def)
            input.appendField(field, 'f' + i)
          }
          txt = ''
        }
        if (txt.trim()) this.appendDummyInput('tail').appendField(txt.trim())
        if (!onCar() && (id === 'ms' || id === 'sec')) {
          this.removeInput('tail')
          this.appendDummyInput('unit').appendField(new B.FieldDropdown(
            id === 'ms' ? [['ms', 'ms'], ['s', 'sec']] : [['s', 'sec'], ['ms', 'ms']]
          ), 'unit')
        }
        if (d.body) this.appendStatementInput('body')
        if (id === 'try') tryShape(this, { op: 'try', except: false, finally: false })
        if (id === 'for' || id === 'pairs') iteratorShape(this, id === 'pairs' ? 2 : 1, () => new Suggest(''))
        if (id === 'range') rangeShape(this, 1)
        if (['if', 'while', 'elif'].includes(id)) conditionShape(this, { terms: [0], otherwise: false })
        this.setInputsInline(true)
        this.setPreviousStatement(true)
        this.setNextStatement(true)
        this.setColour(colors[id.replace(/^direct_/, '')] || groups[d.group])
        this.setTooltip(d.help + '\n' + render(d))
      },
      saveExtraState() { return this.form || this.shape || null },
      loadExtraState({contents, ...s}) {
        if (id === 'try' && s.op === 'try') tryShape(this, { op: 'try', except: !!s.except, finally: !!s.finally })
        if (s.terms && ['if', 'while', 'elif'].includes(id)) conditionShape(this, {terms: s.terms, otherwise: s.otherwise})
        if (s.op === 'iterator' && (id === 'for' || id === 'pairs')) iteratorShape(this, s.variables, () => new Suggest(''))
        if (s.op === 'range' && id === 'range') rangeShape(this, s.count)
        if (['while','forever','for','pairs','range','rangeStep'].includes(id)) {
          if (s.otherwise && !this.getInput('elseBody')) {
            this.appendDummyInput('elseTitle').appendField(wordNames.finished)
            this.appendStatementInput('elseBody')
          } else if (!s.otherwise && this.getInput('elseBody')) {
            this.removeInput('elseTitle')
            this.removeInput('elseBody')
          }
          if (!this.form && (s.otherwise || this.shape?.otherwise))
            this.shape={...this.shape,otherwise:!!s.otherwise}
        }
        if (s.op === 'collection' && id === 'print') {
          if (this.getInput('f0')) this.removeInput('f0')
          collectionShape(this, s as Shape)
        }
        if (s.op === 'collection' && ['list', 'dict','tuple'].includes(id)) {
          if (!this.getInput('open')) {
            for (const input of this.inputList.slice(1)) this.removeInput(input.name)
            this.getInput('field0').appendField('= '+wordNames[id as 'list'|'dict'|'tuple'],'collectionLabel')
          }
          if(id==='list')this.getField('collectionLabel')?.setValue('= '+(s.args.length?wordNames.list:wordNames.emptyList))
          collectionShape(this, s as Shape)
        }
        applyContents(this, contents)
      },
    }
  }
}
// Empty sockets are written as ___ in Python. Reading them back must leave them empty.
const shadow = (v: string, check = 'Any') => ({ type: 'pi_slot' + check, fields: { v: v === '___' ? '' : v } })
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
  if(src==='___')return null
  const n = parser.parse(src).topNode.firstChild?.firstChild
  if (!n || n.from !== 0 || n.to !== src.length) return null
  const text = (x) => src.slice(x.from, x.to)
  const own = matchCarValue(src)
  if (own) return carValue(own.id, own.fields, depth)
  if(src==='None')return expressionBlock(src,[],depth)
  if(n.name==='FormatString' && /^f['"]/.test(src))return expressionBlock('formatted',[src.slice(1)],depth)
  if (n.name === 'Boolean') return value({ op: 'boolean', name: src, args: [], check: 'Boolean', color: groups.Podmínky })
  if (n.name === 'ArrayExpression' || n.name === 'DictionaryExpression' || n.name==='TupleExpression'&&src.startsWith('(')) {
    const name = n.name === 'ArrayExpression' ? 'list' : n.name==='TupleExpression'?'tuple':'dict'
    const args: string[] = []
    if(inspect(src).errors.length)return null
    const gaps:string[]=[]
    let cursor=0
    for (let x = n.firstChild?.nextSibling; x?.nextSibling; x = x.nextSibling){
      if ([',', ':'].includes(x.name))continue
      if(x.type.isError||x.name==='Comment'||x.name==='VariableName'&&x.nextSibling.name==='for')return null
      gaps.push(src.slice(cursor,x.from))
      cursor=x.to
      args.push(text(x))
    }
    gaps.push(src.slice(cursor))
    if(name==='dict'&&args.length%2)return null
    const shape = { op: 'collection', name, gaps, args: args.map(() => ''), color: colors[name] }
    if (collectionCode(shape, key => args[+key.slice(1)]) === src && !args.some(x => x.startsWith('*')))
      return value(shape, args, depth)
  }
  if (n.name === 'VariableName' && isName(src)) return value({ op: 'symbol', name: src, args: [] })
  const ip = src.match(/^(\w+)\.ifconfig\(\)\[0\]$/)
  if (ip) return value({ op: 'method', name: 'ifconfig', args: [ip[1]], color: groups['Wi-Fi'], check: 'String' })
  if (n.name === 'CallExpression') {
    const name = text(n.firstChild!),
      args: string[] = []
    const method = name.match(/^(\w+)\.(\w+)$/)
    for (let x = n.lastChild?.firstChild?.nextSibling; x?.nextSibling; x = x.nextSibling)
      if (x.name !== ',') args.push(text(x))
    if(args.includes('=')||src.includes('\n')||isName(name)&&src!==name+'('+args.join(', ')+')'){
      if(!isName(name))return null
      if(inspect(src).errors.length)return null
      const keywords:string[]=[],values:string[]=[],gaps:string[]=[]
      let cursor=name.length
      for(let i=0;i<args.length;i++){
        const key=args[i+1]==='='?args[i]:''
        if(key&&!isName(key)||!key&&keywords.some(Boolean))return null
        const start=src.indexOf(args[i],cursor)
        const gap=src.slice(cursor,start)
        if(start<0||!/^[(,\s]*$/.test(gap))return null
        gaps.push(gap)
        cursor=start
        if(key){
          const prefix=src.slice(start+key.length).match(/^\s*=\s*/)?.[0]
          if(!prefix)return null
          gaps[gaps.length-1]+=key+prefix
          cursor+=key.length+prefix.length
          i+=2
        }
        if(!args[i])return null
        keywords.push(key)
        if(!src.startsWith(args[i],cursor))return null
        cursor+=args[i].length
        values.push(args[i])
      }
      if(!/^[,\s]*\)$/.test(src.slice(cursor)))return null
      gaps.push(src.slice(cursor))
      return value({op:'call',name,args:keywords,keywords,gaps,color:colors.def},values,depth)
    }
    if(name==='ticks_us'&&!args.length)return expressionBlock(name,[],depth)
    if((name==='round'||name==='min'||name==='max')&&args.length===2){
      if(name==='min'&&args[0].startsWith('max(')){
        const inner=parser.parse(args[0]).topNode.firstChild?.firstChild?.getChild('ArgList')
        const a=inner?.firstChild?.nextSibling,b=inner?.lastChild?.prevSibling
        if(a&&b&&a.nextSibling?.nextSibling?.from===b.from){
          const x=args[0].slice(a.from,a.to), y=args[0].slice(b.from,b.to)
          if(args[0]==='max('+x+', '+y+')')return expressionBlock('clamp',[x,y,args[1]],depth)
        }
      }
      return expressionBlock(name==='round'?'digits':name+'2',args,depth)
    }
    const parts=name.match(/^(.+)\.(index|pop|split|upper)$/)
    if(parts&&src===name+'('+args.join(', ')+')'){
      const id=args.length?parts[2]:({split:'words',pop:'last'})[parts[2]]||parts[2]
      if(expressions[id][1].length===args.length+1)return expressionBlock(id,[parts[1],...args],depth)
    }
    if (method && !args.length && (Object.hasOwn(methods, method[2]) || ['value','read_u16','isconnected'].includes(method[2])))
      return value({
        op: 'method',
        name: method[2],
        args: [method[1]],
        color: colors[methods[method[2]]?.type] || groups[method[2] === 'isconnected' ? 'Wi-Fi' : 'Ovládání'],
        check: method[2] === 'scan' ? 'List' : method[2] === 'isconnected' ? 'Boolean' : 'Number',
      })
    if (Object.hasOwn(singleArg, name) && args.length === 1) return oneArgBlock(name, args[0], depth)
    if (name === 'choice' && args.length === 1) {
      const options = args[0].startsWith('[') && args[0].endsWith(']')
      return value({ op: 'choice', name: options ? 'options' : 'sequence', args: [''], color: groups['Matematika'] },
        args, depth)
    }
    if (!isName(name) || args.length > 8 || args.some((a) => a === '=')) return null
    return value({ op: 'call', name, args: args.map(() => ''), color: colors.def }, args, depth)
  }
  if (n.name === 'ParenthesizedExpression' && depth < 15) {
    const inner = expression(src.slice(1,-1), depth+1)
    if (inner) inner.extraState.parens = (inner.extraState.parens || 0) + 1
    return inner
  }
  const split = n.name === 'BinaryExpression' || n.name === 'UnaryExpression' ? logic(src) : undefined
  if (split) {
    const left = src.slice(0,split.from), right = src.slice(split.to)
    return value({
      op:'binary', name:split.name, args:['',''], check:'Boolean', color:groups['Podmínky'],
      gaps:[left.slice(left.trimEnd().length),right.slice(0,right.length-right.trimStart().length)],
    }, [left.trimEnd(),right.trimStart()], depth)
  }
  if (n.name === 'UnaryExpression' && n.firstChild && n.lastChild) {
    const operator = text(n.firstChild)
    if (operator === 'not' || operator === '-') {
      const logical = operator === 'not'
      return value({op:'builtin', name:logical?'not':'minus', args:[logical?'neplatí':'opačné číslo'],
        check:logical?'Boolean':'Number', color:groups[logical?'Podmínky':'Matematika']}, [text(n.lastChild)], depth)
    }
  }
  if (n.name === 'BinaryExpression') {
    const left = n.firstChild!,
      right = n.lastChild!,
      name = src.slice(left.to,right.from).trim().replace(/\s+/g,' ')
    // A chain evaluates its middle operand once. Never split it into two comparisons.
    if (comparison(name) && left.name === 'BinaryExpression' &&
        comparison(src.slice(left.firstChild!.to,left.lastChild!.from).trim().replace(/\s+/g,' '))) return null
    if (!['==', '!=', '<', '>', '<=', '>=', 'in', 'not in', 'and', 'or', '+', '-', '*', '/', '//', '%', '**'].includes(name))
      return null
    const bool = /^(==|!=|<|>|<=|>=|in|not in|and|or)$/.test(name)
    const sides = [text(left), text(right)]
    const result = value(
      {
        op: 'binary',
        name,
        gaps:[src.slice(left.to,left.nextSibling!.from),src.slice(right.prevSibling!.to,right.from)],
        args: ['', ''],
        check: bool ? 'Boolean' : 'Number',
        color: groups[bool ? 'Podmínky' : 'Matematika'],
      },
      sides,
      depth,
    )
    if (name === '==' || name === '!=') sides.forEach((side, i) => {
      if (isKey(side) && holdsKey(sides[1 - i])) result.inputs['a' + i] = { shadow: shadow(''), block: carValue('car_keyName', [side], depth + 1) }
    })
    return result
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
function printBlock(args: string[], separator?: string) {
  const inputs: Record<string, any> = Object.fromEntries(args.map((a, i) => ['a' + i, argument(a)]))
  if (args.length > 1) inputs.separator = argument(separator ?? '" "')
  return {
    type: 'pi_print', fields: {}, inputs,
    extraState: { op: 'collection', name: 'print', args: args.map(() => ''), explicitSep: separator !== undefined },
  }
}

// Only split top-level arguments when we can reproduce the exact original spelling.
function parsePrint(source: string) {
  const list = parser.parse(source).topNode.firstChild?.firstChild?.getChild('ArgList')
  if (!list) return
  const args: string[] = []
  let separator: string | undefined
  for (let node = list.firstChild?.nextSibling; node?.nextSibling; node = node.nextSibling) {
    if (node.name === ',') continue
    const arg = source.slice(node.from, node.to)
    if (arg === 'sep' && node.nextSibling.name === 'AssignOp') {
      const expr = node.nextSibling.nextSibling
      if (!expr || args.length < 2) return
      separator = source.slice(expr.from, expr.to)
      node = expr
    } else args.push(arg)
  }
  const parts = separator === undefined ? args : [...args, 'sep=' + separator]
  if ('print(' + parts.join(', ') + ')' === source) return printBlock(args, separator)
}

export function state(id: string, fields: string[]): {
  type: string
  inputs: Record<string, any>
  fields: Record<string, string>
  extraState?: unknown
} {
  if (Object.hasOwn(sensors,id) && fields.length===3 && isName(fields[1]) && sensors[id].addresses.some(n=>hex(n)===fields[2]))
    return state('device',[fields[0],sensors[id].model,fields[1],fields[2]])
  if (id === 'module') return state('raw',[render(defs.module,fields)])
  if (id === 'print') {
    const parsed = parsePrint(render(defs.print, fields))
    if (parsed) return parsed
    return state('raw', [render(defs.print, fields)])
  }
  if (id === 'import') {
    const members = splitImport(fields[1])
    return members ? { type: 'pi_import', inputs: {}, fields: { f0: fields[0] }, extraState: { members } }
      : state('raw', [render(defs.import, fields)])
  }
  if (id === 'pairs' || id === 'for') {
    const [target, src] = id === 'pairs' ? [fields.slice(0, 2).join(', '), fields[2]] : fields
    const names = target.split(', ')
    const variables = names.every(isName) ? names : [target]
    return {
      type: 'pi_for',
      extraState: { op: 'iterator', variables: variables.length },
      inputs: { f1: argument(src) },
      fields: Object.fromEntries(variables.map((name, i) => [i ? 'var' + i : 'f0', name])),
    }
  }
  if (id === 'rangeStep' || id === 'range') {
    const [name, first, second, third] = fields
    let args = id === 'rangeStep' ? [first, second, third] : [first]
    if (id === 'range') {
      const source = 'range(' + first + ')'
      const list = parser.parse(source).topNode.firstChild?.firstChild?.getChild('ArgList')
      const parsed: string[] = []
      for (let node = list?.firstChild?.nextSibling; node?.nextSibling; node = node.nextSibling)
        if (node.name !== ',') parsed.push(source.slice(node.from, node.to))
      if (parsed.length >= 2 && parsed.length <= 3 && parsed.join(', ') === first) args = parsed
    }
    const [start, end, step] = args
    const inputs: Record<string, any> = { f1: argument(args.length === 1 ? start : end, 'Number') }
    if (args.length > 1) inputs.f2 = argument(start, 'Number')
    if (args.length > 2) inputs.f3 = argument(step, 'Number')
    return { type: 'pi_range', extraState: { op: 'range', count: args.length }, inputs, fields: { f0: name } }
  }
  if (['list','dict','tuple','set'].includes(id)) {
    const src=id==='set'?fields[1]:render(defs[id],fields).slice(fields[0].length+3)
    const items = expression(src)
    if (items?.extraState.op === 'collection')
      return { ...items, type: 'pi_' + items.extraState.name, fields: { f0: fields[0] } }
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
  const count = (b as any).shape?.parens
  const result = renderBlock(b, missing)
  return Number.isInteger(count) && count>0 && count<=15 ? '('.repeat(count)+result+')'.repeat(count) : result
}
function renderBlock(b: B.Block, missing?: Set<string>): string {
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
  const field = (key: string) => {
    const v = b.getFieldValue(key)
    if (!v) missing?.add(b.id)
    return v || '___'
  }
  if (id === 'import')
    return render(defs.import, [field('f0'), importMembers(b).map((_, i) => field(importField(i))).join(', ')])
  if (shape?.op === 'iterator') {
    const names = iteratorFields(b).map(field).join(', ')
    return render(defs.for, [names, read(id === 'pairs' ? 'f2' : 'f1')])
  }
  if (shape?.op === 'range') {
    const keys = shape.count === 1 ? ['f1'] : shape.count === 2 ? ['f2', 'f1'] : ['f2', 'f1', 'f3']
    return render(defs.range, [field('f0'), keys.map(read).join(', ')])
  }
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
    if (shape.op === 'car') {
      const c = carById[shape.name]
      return render(c as any, c.args.map((arg, i) => !socket(arg) ? field('f' + i)
        : c.pattern.split('@')[i + 1].startsWith('.') ? operand(read('a' + i), 'item') : read('a' + i)))
    }
    const s: Shape = (b as any).shape,
      name = b.getFieldValue('name')
    if (s.op === 'method') return field('name') + '.' + s.name + '()' + (s.name === 'ifconfig' ? '[0]' : '')
    if (s.op === 'builtin') {
      if(Object.hasOwn(expressions,s.name)){
        let i=0
        return expressions[s.name][2].replace(/@/g,()=>{
          const arg=read('a'+i++)
          if(i===1&&expressions[s.name][2].startsWith('@.'))return operand(arg,'item')
          return arg
        })
      }
      if (s.name === 'get') return '(' + read('a0') + ').get(' + read('a1') + ', ' + read('a2') + ')'
      if (s.name === 'not') return 'not ' + operand(read('a0'), 'not')
      if (s.name === 'minus') return '-' + operand(read('a0'), 'unary')
      if (s.name === 'ticks_diff') return 'ticks_diff(ticks_ms(), ' + read('a0') + ')'
      return s.name + '(' + s.args.map((_, i) => read('a' + i)).join(', ') + ')'
    }
    if (s.op === 'choice') return 'choice(' + read('a0') + ')'
    if (s.op === 'symbol') return name
    if (s.op === 'item') return operand(read('a0'), 'item') + '[' + read('a1') + ']'
    if (s.op === 'binary') {
      const [a,c] = name===s.name && s.gaps?.length===2 ? s.gaps : [' ',' ']
      return operand(read('a0'),name) + a + name + c + operand(read('a1'),name,true)
    }
    if(s.op==='call'&&s.gaps?.length===s.args.length+1)
      return name+s.args.map((_,i)=>s.gaps![i]+read('a'+i)).join('')+s.gaps.at(-1)
    return name + '(' + s.args.map((_, i) => (s.keywords?.[i]?s.keywords[i]+'=':'')+read('a' + i)).join(', ') + ')'
  }
  if (id === 'map') return render(defs.map, [field('f0'), operand(read('f1'),'*'), operand(read('f2'),'*',true)])
  const d = defs[id === 'ms' || id === 'sec' ? b.getFieldValue('unit') || id : id]
  const result = render(
    d,
    d.defaults.map((_, i) => {
      const k = 'f' + i
      if (b.getInput(k)) return id === 'car_steerSide' ? operand(read(k), 'unary') : read(k)
      const v = b.getFieldValue(k)
      if ((!i && (named.includes(id) || ['increase', 'decrease', 'multiply', 'global', 'raw'].includes(id))) ||
          (['asyncClimate','unpack'].includes(id) && i === 1) || id==='catchAs' || id==='catchType' || refs(id).some(([pos]) => pos === i)) return field(k)
      return v || ''
    }),
  )
  if (id.startsWith('direct_')) {
    const bus = controller(Number(b.getFieldValue('f1')), Number(b.getFieldValue('f2')))
    return result.replace('I2C(0,', 'I2C(' + bus + ',')
  }
  return result
}
export const searchKeywords: Record<string, string> = {
  module: 'knihovna načti balíček modul',
  import: 'knihovna načti balíček modul z from',
  led: 'Grove relé čerpadlo LR7843 LED dioda žárovka světlo Pin.OUT digitální',
  button: 'PIR pohyb HW-416A tlačítko spínač vypínač dotyk Pin.IN digitální',
  adc: 'Grove Light Sound mikrofon ADC analog potenciometr světlo osvětlení jas fotorezistor mikrofon hlasitost zvuk',
  pwm: 'čerpadlo LR7843 MOSFET PWM RGB barva míchání barev zvuk tón hudba bzučák reproduktor piezo jas LED světlo stmívání',
  tm: 'hodiny TM1637 displej čas čísla teplota',
  i2c: 'sběrnice senzor čidlo teplota vlhkost tlak světlo osvětlení vzdálenost',
  bh1750: 'světlo jas lux čidlo senzor',
  sht31: 'teploměr pokoj čidlo senzor',
  bme280: 'barometr počasí teploměr čidlo senzor',
  lis3dh: 'akcelerometr náklon vodováha čidlo senzor',
  vl53l0x: 'dálkoměr překážka čidlo senzor',
  on: 'svítit svítí rozsviť rozsvítit zapni zapnout blikni blikat LED dioda světlo',
  off: 'zhasni zhasnout vypni vypnout LED dioda světlo',
  toggle: 'blikej bliká změň přepni přepnout blikni blikat blikání LED dioda světlo',
  write: 'zapiš výstup LED světlo digitální boolean',
  read: 'tlačítko spínač stav vstup digitální',
  analog: 'ADC potenciometr světlo osvětlení jas fotorezistor mikrofon zvuk hlasitost',
  value: 'stisknuto stisknuté stisk přečti tlačítko spínač vypínač digitální',
  read_u16: 'změř měření analog ADC potenciometr světlo osvětlení jas fotorezistor mikrofon zvuk hlasitost',
  lux: 'světlo osvětlení lux jas',
  temperature: 'teplota teploměr °C',
  air_temperature: 'teplota teploměr °C',
  pressure: 'tlak barometr počasí',
  distance: 'dálkoměr překážka vzdálenost',
  freq: 'PWM pípni pípat přehrát zvuk tón hudba bzučák reproduktor piezo',
  duty: 'PWM jas světlo LED zvuk hlasitost bzučák reproduktor piezo',
  percent: 'PWM jas světlo LED zvuk hlasitost bzučák procenta',
  asyncLight: 'světlo osvětlení jas lux',
  asyncClimate: 'teplota teploměr vlhkost',
  task: 'paralelní souběžná funkce asyncio',
  ms: 'čekej vteřina vteřiny vteřin sekunda milisekundy počkej počkat čekat čekání sekundy sekundách sleep sleep_ms zpoždění pauza',
  accel_x: 'pohyb náklon vodováha zrychlení akcelerometr',
  accel_y: 'pohyb náklon vodováha zrychlení akcelerometr',
  accel_z: 'pohyb náklon vodováha zrychlení akcelerometr',
  scan: 'adresa vyhledat čidla senzory',
  humidity: 'vlhkost vzduch vlhkoměr',
  air_humidity: 'vlhkost vzduch vlhkoměr',
  on_press: 'tlačítko stisk událost',
  on_release: 'tlačítko pustit uvolnit událost',
  schedule: 'spustit souběžně naplánovat',
  every: 'opakuj časovač pravidelně interval',
  runEvents: 'události start úlohy',
  awaitMs: 'čekání úloha pauza',
  wifi_station: 'síť internet připojení bezdrátové wifi',
  wifi_connect: 'síť internet přihlášení heslo wifi',
  try: 'chyba výjimka ošetřit zkus',
  except: 'chyba výjimka zachytit',
  finally: 'chyba výjimka nakonec vždy',
  ticks: 'hodiny časovač stopky časová značka',
  diff: 'časovač stopky doba délka uplynulý čas',
  forever: 'nekonečno nekonečně navždy pořád stále opakovat opakuj nekonečná smyčka cyklus',
  while: 'dokud opakovat opakuj podmínka smyčka cyklus',
  for: 'opakovat projdi opakuj smyčka cyklus iterace prvek dvojice trojice seznam rozbal proměnné',
  range: 'opakovat krát opakuj smyčka cyklus počet rozsah konec od do krok začátek',
  break: 'ukonči zastav přeruš smyčku',
  continue: 'přeskoč další opakování smyčky',
  set: 'počítadlo proměnná uložit nastav přiřaď ulož hodnota číslo text',
  increase: 'počítadlo přičti přičíst zvýšit přidej zvyš proměnnou',
  tuple: 'n-tice dvojice tuple',
  list: 'pole položka kolekce list',
  dict: 'mapa klíč hodnota dvojice kolekce dict',
  servoAngle: 'servo motor závora natoč',
  def: 'volej volat zavolej vlastní příkaz definice vytvoř funkci parametry',
  ret: 'návrat výsledek funkce return',
  print: 'výpis vypsat napiš terminál text zpráva hodnoty oddělovač sep',
  comment: 'poznámka komentář popis',
  raw: 'vlastní kód text volný řádek',
}
// Everyday words for a block, shared by the palette and the wiki.
export const everyday: Record<string, string[]> = {
  binary: ['násobit','vynásobit','krát','dělit','vydělit','děleno','odečíst','odečítat','odčítat','odčítání','sčítat','sčítání','sečíst','plus','mínus','násobení','dělení','mocnina','umocnit','spočítat'],
  compare: ['porovnat','porovnávat','větší než','menší než','rovná se','rovno','nerovná se','stejné'],
  sum: ['průměr','sečíst seznam'], len: ['kolik','počet','průměr'],
  sorted: ['seřadit','setřídit','řazení'], sortList: ['seřadit','setřídit','seřaď','řazení'],
  appendItem: ['přidat do seznamu','přidat','append'],
  print: ['napsat','tisk','tisknout','vytisknout','zobrazit text'],
  ret: ['vrátit hodnotu','vrátit','vrať hodnotu'],
  break: ['zastavit program','zastavit','ukončit','ukončit smyčku','skončit','stop'], retEmpty: ['ukončit','ukončit funkci'],
  value: ['zmáčknout','zmáčknuto','stisknout','je stisknuto'], button: ['zmáčknout'], on_press: ['zmáčknout'],
  freq: ['pípnout','pípnutí','zahrát'], pwm: ['pípnout'],
  round: ['zaokrouhlit','zaokrouhlení'], int: ['převést na číslo','převést','převod na číslo'], float: ['převést na číslo','převést'], str: ['převést na text','převést'],
  min: ['minimum','nejmenší'], max: ['maximum','největší'], if: ['jestli','jestliže','pokud','rozhodnout'],
  increase: ['přičíst','zvýšit'], decrease: ['odečíst','snížit'], multiply: ['vynásobit','násobit'],
  delItem: ['smazat položku'], removeItem: ['smazat ze seznamu','odebrat'], global: ['vnější proměnná'],
}
const spoken=(id:string)=>[searchKeywords[id]||'',...(everyday[id]||[])].join(' ')
export const plain=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase()
// A search matches beginnings of words, LED is not a part of posledni. Signs match anywhere.
export function finds(text:string,terms:string[]){
  return terms.every(term=>{
    if(!/^[a-z\d]/.test(term))return text.includes(term)
    for(let i=text.indexOf(term);i>=0;i=text.indexOf(term,i+1))if(i===0||!/[a-z\d]/.test(text[i-1]))return true
    return false
  })
}
// Without imports the category of parts offers the libraries for the first one.
const starterImports = () => onCar() ? ['gpiozero.LED', 'picarx.Picarx', 'pie_pi.SHT31'] : ['machine.Pin']
export const keyImport = 'readchar.readkey', keyGroup = pathOf('buttons')
// Imports that a search can offer with one click.
export const searchImports=['machine.Pin','machine.ADC','machine.PWM','machine.I2C','time.sleep_ms','time.sleep','time.ticks_ms',
  'time.ticks_diff','time.ticks_us','random.randint','random.choice','random.uniform','math.sqrt','tm1637.TM1637',
  ...Object.values(sensors).map(s=>'pie_i2c.'+s.model),'pie_events.schedule','pie_events.every','pie_events.on_press','pie_events.on_release',
  ...kitModules.map(name=>'pie_kit.'+name)]
const carSearch = Object.entries(carModules).filter(([name]) => !['json', 'os'].includes(name)).flatMap(([name, members]) => members.map(m => name + '.' + m))
// The import that a part needs, for example gpiozero.LED for a lamp.
function partImport(type: string) {
  const maker = carCommands.find(c => c.makes === type)!, call = render(defs[maker.id]).split(' = ')[1]
  const name = call.split('(')[0]
  return [call, (carModules.pie_pi.includes(name) ? 'pie_pi.' : 'gpiozero.') + name]
}
export const activeSearchImports = () => onCar() ? carSearch : searchImports
// „add to list“ or „wait 1 second“ look for the main words, small words and numbers count only alone.
const fillers = new Set('a an the to of from in on for with my set add get make jak na do ve v ze z ke k je za se si s o u pro bych chci'.split(' '))
export function searchTerms(query: string) {
  const all = plain(query).split(/\s+/).filter(Boolean)
  const main = all.filter(term => !fillers.has(term) && !/^\d+([.,]\d+)?$/.test(term))
  return main.length ? main : all
}
// The key of a block in the list of words for the search.
export function wordKey(item: Item): string {
  const shape = item.extraState
  if (item.type !== 'pi_value') return item.type.slice(3)
  return shape.op === 'item' ? 'item' : shape.op !== 'binary' || shape.name === 'and' ? shape.name : shape.check === 'Boolean' ? 'compare' : 'binary'
}
// How well each offered block matches the search.
const weights = new WeakMap<object,number>()
// Matches only by the beginning of a word, „not“ in „note“ or „rele“ in „release“.
const partial = new WeakSet<object>()
// Choices inside a block, for example nod among the gestures. Pins and numbers say nothing.
const choiceWords = (id: string) => (carById[id]?.args || []).flatMap(arg => Array.isArray(arg) ? arg.flat() : [])
  .filter(text => !/^["'\W]*(?:[a-z]{0,4}\d|[a-z]$)/i.test(text)).join(' ')
// The parts that a block of the menu commands, for example led or a car.
function partsOf(id: string) {
  return refs(id).flatMap(([, type]) => type.replace(/^#/, '').replace('buttonInput', 'button').split('|'))
}
const componentOf = (type: string) => onCar() ? 'car_' + type : type
type Item = { type: string, extraState?: any }
/** Where the menu offers a block. With names only places for parts of the program remain. */
export function placesOf(item: Item, raw: string, names?: Named[], hidden = new Set<string>()): Place[] {
  const hides = (type: string) => hidden.has(componentOf(type))
  const shape = item.type === 'pi_value' ? item.extraState : undefined, id = item.type.slice(3)
  if (shape?.op === 'symbol') return places('', [], 'Moje názvy')
  if (shape?.op === 'call') return places('', [], 'Moje funkce')
  if (raw === 'Připojení komponent' || raw === partsGroup) {
    const { title, order } = makerTitle(makes[id] || ({ ledOnboard: 'led', chipADC: 'adc' }[id] || id.replace(/^direct_/, '')))
    return [{ path: partsGroup, title, order }]
  }
  // The file with a network name is an import first, the station only makes it useful.
  if (id === 'import' && raw === 'Wi-Fi')
    return [{ path: pathOf('imports'), title: '', order: 0 }, ...places(id, ['wifi_station'], raw, names, hides).filter(place => place.order >= 0)]
  if (!shape) return places(id, partsOf(id), raw, names, hides)
  if (shape.op === 'car') return places(shape.name, partsOf(shape.name), raw, names, hides)
  if (shape.op === 'method') return places(shape.name, [methods[shape.name]?.type || ({ value: 'button', read_u16: 'adc' }[shape.name] || 'wifi_station')], raw, names, hides)
  const condition = shape.op === 'boolean' || shape.name === 'not' || shape.op === 'binary' && shape.check === 'Boolean'
  return places(condition ? 'condition' : shape.op, [], raw)
}
// The name that a command controls, for example the lamp in „zapni lampa“.
export function commandTarget(b: B.Block) {
  const shape = kind(b) === 'value' ? (b as any).shape : undefined
  const pos = shape?.op === 'method' ? 0 : refs(shape ? shape.name || '' : kind(b))[0]?.[0]
  return pos === undefined ? '' : b.getFieldValue('f' + pos) || ''
}
export const namedParts = (idx: Index): Named[] => [...idx.values()].map(item => ({ id: item.id, type: makes[item.id] || item.id, parts: item.parts }))
const commandOf = (item: Item) => item.type === 'pi_value' ? item.extraState?.name : item.type.slice(3)
// The blocks of a category under headings that name the part they belong to.
function arrange(items: any[], group: string, idx: Index, hidden: Set<string>, available?: string) {
  const names = available === undefined ? undefined : namedParts(idx).filter(item => !hidden.has(componentOf(item.type)))
  const paths = activeCategories().map(([path]) => path)
  const placed = items.flatMap((item, n) => placesOf(item, item.raw, names, hidden).filter(place => within(place.path, group))
    .map(place => ({ item, place, key: [paths.indexOf(place.path), place.order, rankIn(place.order, commandOf(item)), n] })))
  placed.sort((a, b) => a.key.map((v, i) => v - b.key[i]).find(Boolean) || 0)
  let last = ''
  return placed.flatMap(({ item, place }) => {
    const area = place.path === group ? '' : shortName(place.path)
    const heading = [place.title.startsWith(area) ? '' : area, place.title].filter(Boolean).join(' · ')
    const label = heading && heading !== last ? [{ kind: 'label', text: heading, 'web-class': 'partHeading' }] : []
    last = heading || last
    return [...label, { ...structuredClone(item), path: place.path }]
  })
}
function browse(group: string, idx: Index, hidden: Set<string>, available?: string) {
  if (available !== undefined) available = forPalette(available)
  const items = arrange(allBlocks(idx, hidden, available), group, idx, hidden, available)
  const absent = !items.length && available !== undefined && group === partsGroup
    ? starterImports().filter(key => imports(available + '\n' + key.split('.').at(-1) + '()').length) : []
  if (absent.length)
    items.push({kind:'label',text:'Bloky potřebují knihovnu.'},
      ...absent.map(key=>({kind:'button',text:'+ Přidat import '+key,callbackKey:'add-'+key})),
      {kind:'button',text:'Proč nic nevidím?',callbackKey:'explain-imports'})
  if (onCar() && group === textGroup && available !== undefined && !/\breadchar\b/.test(available))
    items.push({kind:'label',text:'Pro čtení kláves bez Enteru:'},{kind:'button',text:'+ Přidat import '+keyImport,callbackKey:'add-'+keyImport})
  if (!items.length)
    items.push({kind:'label',text:available !== undefined || hidden.size ? 'Zkontroluj importy, názvy a filtry.' : 'Pojmenuj proměnnou, součástku nebo funkci.'})
  return items
}
const everything = '*'
// The library stays the same until imports or names change, so categories share one copy.
let library: { key: string, items: any[] } | undefined
function allBlocks(idx: Index, hidden: Set<string>, available?: string) {
  const key = JSON.stringify([onCar(), available, [...hidden], [...idx.values()].map(({ parts, ...item }) => item)])
  if (library?.key !== key) library = { key, items: palette(everything, '', idx, hidden, available) }
  return library.items
}
export function palette(group: string, query: string, idx: Index,
  hidden = new Set<string>(), available?: string): any[] {
  if (group !== everything && !query.trim()) return browse(group, idx, hidden, available)
  if(available!==undefined)available=forPalette(available)
  const items: any[] = []
  const norm = plain
  let raw = '', direct = '', loose = ''
  const terms = searchTerms(query)
  // The last text only mentions the word, for example a help sentence.
  function include(g: string, s: string, type?: string, mention = '') {
    raw = g
    if (type && hidden.has(type)) return false
    if (!terms.length) return true
    direct = norm(s)
    loose = norm(mention)
    return true
  }
  // The file with keys for AI waits on the car, the block may be used before its import.
  const lacks = (sample: string) => imports(available + '\n' + sample).filter(line => !line.startsWith('from secret '))
  function push(x: any) {
    if (available !== undefined) {
      const sample = sampleOf(x)
      if (sample && lacks(sample).length) return
    }
    const item = { kind: 'block', ...x, gap: 16, raw }
    if (terms.length) {
      // Its own words first, then other words for the same thing, the category with the part and a mention in the help last.
      const texts = [direct, norm([blockWords[wordKey(item)] || '', sampleOf(item), choiceWords(wordKey(item))].join(' ')),
        norm([raw, ...placesOf(item, raw).map(place => place.path + ' ' + place.title.split(' · ')[0])].join(' ')), loose]
      const level = texts.findIndex((_, i) => finds(texts.slice(0, i + 1).join(' '), terms))
      if (level < 0) return
      // One more letter is only another case of a longer word, soubor and souboru.
      const near = texts.slice(0, level + 1).join(' ').split(/[^a-z\d]+/).flatMap(word => word.length > 5 ? [word, word.slice(0, -1)] : [word]), exact = new Set(near)
      weights.set(item, 2 + level)
      if (!terms.every(term => exact.has(term))) partial.add(item)
    }
    items.push(item)
  }
  function sampleOf(x:any):string {
    const shape = x.extraState
    const def = defs[x.type.slice(3)]
    // The block of a key is useful as soon as the program can read keys.
    if (shape?.name === 'car_keyName') return 'readkey()'
    if (shape?.op === 'car') return render(carById[shape.name] as any)
    if (carById[x.type.slice(3)]) return render(def, def.defaults.map((v, i) => x.fields['f' + i] || v))
    return x.type==='pi_device' ? x.fields.f1+'()' : def ? render(def) :
      (['builtin', 'choice'].includes(shape?.op) ? (shape.op === 'choice' ? 'choice' : shape.name) + '()' : '')
  }
  for (const x of orderedNames(idx)) {
    if (hidden.has(partOf(x.id))) continue
    if (x.id === 'def') {
      for (const output of [true, false])
        if (include('Moje názvy', x.name + ' funkce volání volat volej zavolej spusť vlastní'))
          push(
            value(
              { op: 'call', name: x.name, args: x.args, color: x.color, output },
              x.args.map(() => ''),
            ),
          )
    } else if (include('Moje názvy', x.name + ' ' + x.label))
      push(value({ op: 'symbol', name: x.name, args: [], color: x.color }))
  }
  for (const literal of ['True', 'False'])
    if (include('Podmínky', literal + (literal === 'True' ? ' pravda 1' : ' nepravda 0'))) push(expression(literal))
  for (const [src, g, words] of [
    ['x and y','Podmínky','a zároveň nebo and or spoj podmínky'],
    ['x == 0', 'Podmínky', 'porovnej porovnání rovná se nerovná větší menší je v není v in not in == != < > spojka a nebo and or'],
    ['x + 1', 'Matematika', 'plus mínus krát děleno sečti odečti vynásob vyděl počítej počet aritmetika součet rozdíl násob dělení mocnina zbytek modulo + - * / // % **'],
    ['seznam[i]', 'Proměnné a seznamy', 'položka prvek klíč index čtení slovník'],
  ]) {
    if (include(g, words + ' ' + (everyday[src === 'x == 0' ? 'compare' : src === 'x + 1' ? 'binary' : ''] || []).join(' '))) push(value(expression(src).extraState, ['', '']))
  }
  function initialName(type: string) {
    const names = matchingNames(idx, type)
    return names.length === 1 ? names[0] : ''
  }
  function methodBlock(method: string, type: string, g: string, check: string, label: string) {
    const names = matchingNames(idx, type)
    if (available !== undefined && !names.length) return
    if (!include(g, [label, method, ...names, spoken(method)].join(' '), type)) return
    push(value({ op: 'method', name: method, args: [initialName(type)], check, color: colors[type] || groups[g] }))
  }
  if (!onCar()) {
  methodBlock('value', 'button', sensorGroup, 'Number', 'Přečti stav vstupu')
  methodBlock('read_u16', 'adc', sensorGroup, 'Number', 'Přečti analogové měření')
  for (const [method, info] of Object.entries(methods))
    methodBlock(method, info.type, sensorGroup, method === 'scan' ? 'List' : 'Number',
      info.label + ' I²C ' + (sensors[info.type]?.model || 'sběrnice scan'))
  if (include('Wi-Fi', 'wifi_config nastavení samostatný soubor SSID PASSWORD', 'wifi_station'))
    push(state('import', ['wifi_config', 'SSID, PASSWORD']))
  methodBlock('isconnected', 'wifi_station', 'Wi-Fi', 'Boolean', 'stav připojení je připojena')
  methodBlock('ifconfig', 'wifi_station', 'Wi-Fi', 'String', 'IP adresa')
  } else for (const c of carValues) {
    if (c.alt || !engineReady(c, available)) continue
    const wanted = refs(c.id).map(([, type]) => matchingNames(idx, type))
    if (available !== undefined && wanted.some(names => !names.length)) continue
    const part = c.args.map(familyOf).find(Boolean)?.split('|')[0]
    if (!include(c.group, [c.title, c.pattern, c.words, ...wanted.flat()].join(' '), part && 'car_' + part, c.help)) continue
    push(carValue(c.id, c.args.map((arg, i) => familyOf(arg) ? initialName(arg as string) : arg === 'Function' ? initialName('def') : sampleValue(c.id, i))))
  }
  if (include('Matematika', 'náhodný výběr random vyber ze seznamu choice'))
    push(value({ op: 'choice', name: 'sequence', args: [''], color: groups.Matematika }, ['']))
  if (include('Matematika', 'náhodný výběr random vyber z možností choice')) {
    const choice = value({ op: 'choice', name: 'options', args: [''], color: groups['Matematika'] })
    choice.inputs.a0 = {
      shadow: shadow(''),
      block: value({ op: 'collection', name: 'list', args: ['', ''] }, ['', '']),
    }
    push(choice)
  }
  for (const [id, d] of Object.entries(defs)) {
    if (sensors[id] || id === 'module'||id==='legacyWifi' || !usable(id) || carById[id]?.alt || !engineReady(carById[id], available)) continue
    const car = carById[id]
    const model = car ? partOf(id) : id==='ledOnboard' ? 'led' : id==='chipADC' ? 'adc' : id.replace(/^direct_/, '')
    const families = partsOf(id).map(componentOf)
    const component = activeComponents()[model] ? model : families.find(family => activeComponents()[family] && !hidden.has(family))
    if (families.length && families.every(family => hidden.has(family)) || hidden.has(model) || (available !== undefined && refs(id).some(([, t]) => !matchingNames(idx, t).length))) continue
    const targetNames = refs(id).flatMap(([, type]) => matchingNames(idx, type))
    const methodKeywords = id.startsWith('sense_') ? searchKeywords[id.slice(6)] || '' : ''
    const words = [d.title, d.pattern, spoken(model), methodKeywords, car?.words || '', ...targetNames]
    if (id === 'device') words.push(...Object.values(sensors).map(s => s.model), 'externí čidlo senzor')
    if (id === 'try') words.push('except finally výjimka chyba')
    if (id === 'if') words.push('když jestliže jinak elif else podmínka rozhodnutí')
    if (id === 'sec' && !onCar() && (available === undefined || !imports(available + '\nsleep_ms()').length)) continue
    if (['pairs', 'rangeStep', 'print', 'call', 'elif', 'else', 'except', 'finally', 'tm_numbers', 'tm_scroll', 'tm_write'].includes(id) ||
      !include(category(id), words.join(' '), component, d.help)) continue
    const a = id === 'import' ? [...importDefaults()] : d.defaults.map((v, i) => car ? sampleValue(id, i) : slot(id, i) ? '' : v)
    for (const [pos, type] of refs(id))
      a[pos] = initialName(type)
    if (id === 'on_press' || id === 'on_release') a[2] = idx.get(a[0])?.pressed ?? '0'
    if (id === 'every' || id === 'awaitMs') a[0] = d.defaults[0]
    if (named.includes(id)) a[0] = ''
    car?.args.forEach((arg, i) => {
      if (arg === 'Function') a[i] = initialName('def')
      // Offer the library that the program has already loaded.
      if (available !== undefined && Array.isArray(arg) && !secretKeys.includes(a[i]) && /^[A-Za-z]\w*$/.test(a[i]))
        a[i] = arg.find(([, v]) => !lacks(v + '()').length)?.[1] ?? a[i]
    })
    if (['range', 'for', 'increase', 'decrease', 'multiply', 'global', 'raw', 'comment'].includes(id)) a[0] = ''
    if (id === 'asyncClimate'||id==='unpack') a[1] = ''
    if (id.startsWith('direct_')) a.splice(1, 2, '4', '5')
    if (id === 'device' && available !== undefined) {
      const model = Object.values(sensors).find(s => !imports(available + '\n' + s.model + '()').length)
      if (!model) continue
      a[1] = model.model
      a[3] = hex(model.addresses[0])
    }
    if (['bar','seven','shift','climate','ranger','stepper','strip','keypad'].includes(id)) a.splice(1,a.length-1,...d.defaults.slice(1))
    if (id === 'i2c') a.splice(1, 3, '0', '4', '5')
    if (id === 'def') a[1] = ''
    if (id === 'wifi_active') a[1] = 'True'
    if (['list','dict','tuple'].includes(id)) {
      const args = id === 'list' ? [''] : ['', '']
      push({ ...value({ op: 'collection', name: id, args }, args), type: 'pi_' + id, fields: { f0: '' } })
    } else push(state(id, a))
  }
  if(include('Proměnné a seznamy','prázdný seznam []'))push(state('list',['','']))
  if (include('Výpis a text', 'vypiš více ' + spoken('print') + ' print')) {
    push(printBlock(['']))
  }
  for(const [name,[groupName,args,pattern,,help]] of Object.entries(expressions).filter(([name])=>!onCar()||name!=='ticks_us'))
    if(include(groupName,[name,...args,pattern,spoken(name)].join(' '),undefined,help))push(expressionBlock(name,args.map(()=>'')))
  for (const [name, info] of Object.entries(singleArg)) {
    const group = 'group' in info ? info.group : 'Výpis a text'
    const keywords = group === 'Výpis a text' ? ' převod převést typ ' : name === 'len' ? ' délka velikost ' : name === 'round' ? ' zaokrouhlit ' : ' '
    if (include(group, info.label + keywords + spoken(name), undefined, info.help))
      push(oneArgBlock(name, ''))
  }
  for (const [name, groupName, args, check] of [
    ['get', 'Proměnné a seznamy', ['slovník', 'klíč', 'jinak'], ''],
    ['minus','Matematika',['opačné číslo'],'Number'],
    ['not', 'Podmínky', ['neplatí'], 'Boolean'],
    ['randint', 'Matematika', ['náhodně celé od', 'do'], 'Number'],
    ['uniform', 'Matematika', ['náhodně desetinné od', 'do'], 'Number'],
    ['ticks_ms', 'Čas', [], 'Number'],
    ['ticks_diff', 'Čas', ['uplynulo v ms od'], 'Number'],
  ] as [string, string, string[], string][]) {
    if (onCar() && name.startsWith('ticks')) continue
    if (include(groupName, name + ' ' + args.join(' ') + ({
      get: ' čtení hodnota klíč výchozí náhradní', not: ' negace opak logika',
      randint: ' kostka číslo random náhoda celé losuj', uniform: ' číslo random náhoda desetinné losuj',
      ticks_ms: ' čas v ms časovač stopky značka', ticks_diff: ' časovač stopky rozdíl časových značek',
    }[name] || '')))
      push(value({ op: 'builtin', name, args, check, color: groups[groupName] || colors.dict }, args.map(() => '')))
  }
  for (const id of ['list', 'dict','tuple']) {
    if (include('Proměnné a seznamy', id === 'list' ? 'hodnota seznam' : id==='tuple'?'hodnota n-tice dvojice':'hodnota slovník')) {
      const args = id === 'list' ? [''] : ['', '']
      push(value({ op: 'collection', name: id, args, color: colors[id] }, args))
    }
  }
  const rank = item => {
      const d = defs[item.type.slice(3)]
      const shape = item.extraState
      const title = norm((d?.title || (shape?.op === 'car' && carById[shape.name].title) || [shape?.name, ...(shape?.args || [])].join(' ')).replace(/@/g,' '))
      if ([title, norm(shape?.name || ''), norm(wordKey(item)).replace(/^car_g?/, '')].includes(terms.join(' '))) return 0
      // Names of pins inside a title describe the wiring, not the command.
      if (finds(title.split(/ gp\b/)[0], terms)) return 1
      return weights.get(item) ?? 2
  }
  const order = ['pi_ledOnboard','pi_led', 'pi_button', 'pi_adc', 'pi_pwm', 'pi_tm', 'pi_wifi_station', ...Object.keys(sensors).map(s => 'pi_direct_' + s), 'pi_i2c', 'pi_device', 'pi_print', 'pi_printEnd', 'pi_printEmpty', 'pi_endOnly', 'pi_set', 'pi_increase', 'pi_decrease', 'pi_multiply', 'pi_list', 'pi_dict', 'pi_tuple', 'pi_def', 'pi_ret', 'pi_global', 'pi_if', 'pi_ms', 'pi_sec', 'pi_range']
  if (terms.length) {
    // A word in help text should never bury the block that bears that name.
    // The same thing under another whole word is as good as its own word, a mere beginning is weaker.
    const sorting = item => { const n = rank(item); return (n > 2 ? n - (order.includes(item.type) ? 1 : .9) : n) + (n && partial.has(item) ? 1.4 : 0) }
    // Among equal results own functions and calculations go first, then the everyday blocks, plain values last.
    const common = item => ['call','binary'].includes(item.extraState?.op) ? -1 : order.includes(item.type) ? order.indexOf(item.type) : order.length + (item.type === 'pi_value' ? 1 : 0)
    items.sort((a,b) => sorting(a)-sorting(b) || common(a)-common(b))
  } else {
    const rank = item => order.includes(item.type) ? order.indexOf(item.type) : order.length
    items.sort((a, b) => rank(a) - rank(b))
    return items
  }
  // The searched block may exist and only wait for an import or a named part.
  // The part itself first, ADC before the Pin that it takes.
  const missing = item => {
    const sample = sampleOf(item), all = lacks(sample).flatMap(line => { const [, module, names] = line.match(/^from ([\w.]+) import (.+)/) || []; return names ? names.split(', ').map(name => module + '.' + name) : [] })
    const main = sample.match(/ = (\w+)\(/)?.[1]
    return all.find(key => key.endsWith('.' + main)) || all[0] || ''
  }
  const unnamed = item => refs(item.extraState?.op === 'car' ? item.extraState.name : item.type.slice(3)).map(([,type])=>type).filter(type=>!matchingNames(idx,type).length)
  const lacking = item => !!unnamed(item).length || item.extraState?.op==='method' && !item.extraState.args[0]
  const waiting = terms.length && available!==undefined && !hidden.size ? palette('',query,idx).filter(item=>item.type &&
    (activeSearchImports().includes(missing(item)) || !missing(item) && lacking(item))) : []
  // A block that also needs a named part must not hide one that is ready after an import.
  const offer = item => Math.max(rank(item), lacking(item) ? 2 : 0)
  const best = Math.min(5,...waiting.map(offer))
  if (waiting.length && (!items.length || best < 4 && items.every(item=>rank(item) > 2 && Math.floor(rank(item)) > Math.floor(best)))){
    waiting.splice(0,waiting.length,...waiting.filter(item=>Math.floor(offer(item))===Math.floor(best)))
    const keys=[...new Set(waiting.map(missing).filter(Boolean))].sort((a,b)=>+a.startsWith('pie_')-+b.startsWith('pie_'))
    const part=waiting.every(lacking)
    const collection=part&&waiting.every(item=>unnamed(item).length&&unnamed(item).every(type=>/^(list|dict|tuple)$/.test(type)))
    if(part||keys.length){
      const kinds=waiting.flatMap(unnamed).filter(type=>type.startsWith('#g')).map(type=>type.slice(1).split('|')[0])
      const first=onCar()&&kinds.length?partImport(kinds[0]):onCar()?['Picarx()','picarx.Picarx']:['Pin()','machine.Pin']
      const pin=part&&!collection&&!keys.length&&imports(available+'\n'+first[0]).length?[first[1]]:keys
      items.unshift({kind:'label',text:collection?withNames('Nejdřív vytvoř seznam v nabídce {{menu:variables}}.'):part?withNames('Nejdřív pojmenuj součástku v nabídce {{menu:parts}}.'):'Blok potřebuje knihovnu.'},
        ...pin.slice(0,3).map(key=>({kind:'button',text:'+ Přidat import '+key,callbackKey:'add-'+key})),
        {kind:'button',text:'Proč nic nevidím?',callbackKey:'explain-imports'})
    }
  }
  if (!items.length)
    items.push({
      kind: 'label',
      text: query && available!==undefined && !palette('',query,idx).some(item=>item.type) ? 'Žádná shoda' : available !== undefined || hidden.size ? 'Zkontroluj importy, názvy a filtry.' : query
        ? 'Žádná shoda'
        : 'Pojmenuj proměnnou, součástku nebo funkci.',
    })
  return items
}
// Categories worth opening with the current imports and names, together with the categories above them.
export function filledCategories(idx: Index, hidden: Set<string>, available?: string) {
  if (available !== undefined) available = forPalette(available)
  const names = available === undefined ? undefined : namedParts(idx).filter(item => !hidden.has(componentOf(item.type)))
  const gone = hiddenPaths(hidden)
  const paths = allBlocks(idx, hidden, available).filter(item => !hidden.has('b:' + wordKey(item))).flatMap(item => placesOf(item, item.raw, names, hidden)).map(place => place.path)
  return new Set([partsGroup, libraryGroup, ...activeCategories().map(([path]) => path).filter(path => paths.some(p => within(p, path) && !gone.some(g => within(p, g))))]
    .filter(path => !gone.some(g => within(path, g))))
}
/** Leaves out what the student hid in this project, together with headings that would stay empty. */
export function onlyVisible(blocks: any[], hidden: Set<string>) {
  const gone = hiddenPaths(hidden)
  const kept = blocks.filter(item => {
    if (!item.type) return true
    if (hidden.has('b:' + wordKey(item))) return false
    const paths = item.path ? [item.path] : placesOf(item, item.raw).map(place => place.path)
    return !paths.length || paths.some(path => !gone.some(g => within(path, g)))
  })
  const shown = kept.filter((item, i) => item['web-class'] !== 'partHeading' || kept[i + 1]?.type)
  return shown.length || !blocks.length ? shown : [{ kind: 'label', text: 'Bloky jsou v tomto projektu skryté. Zobrazíš je pod ikonou filtru.' }]
}
/** Every category with its blocks, for choosing what the project shows. */
export function commandTree() {
  const items = allBlocks(new Map(), new Set())
  return activeIds().map(([id, parent]) => {
    const path = pathOf(id), commands = new Map<string, string>()
    for (const item of items) if (placesOf(item, item.raw).some(place => place.path === path)) {
      const key = wordKey(item)
      commands.set(key, wordsOf(key) || key)
    }
    return { id, parent, name: shortName(path), commands: [...commands].map(([key, name]) => ({ key, name })) }
  })
}
export function adjustField(b: B.Block, e: any, w: B.WorkspaceSvg) {
  const id = kind(b)
  if (id.startsWith('direct_') && e.name === 'f1' && e.newValue === b.getFieldValue('f1')) {
    const valid = choices(b, 'scl')
    const adjacent = String(Number(e.newValue)+1)
    if (valid.length && !valid.includes(b.getFieldValue('f2'))) b.setFieldValue(valid.includes(adjacent) ? adjacent : valid[0], 'f2')
  }
  if (id === 'device' && e.name === 'f1' && e.newValue === b.getFieldValue('f1'))
    b.setFieldValue(hex(sensors[componentType(b)].addresses[0]), 'f3')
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
    const command = key === 'value' && (x as any).shape?.op === 'car' ? (x as any).shape.name : key
    const spots: number[] = [...refs(command).map(([pos]) => pos), ...(carById[command]?.args.flatMap((arg, i) => arg === 'Function' ? [i] : []) || [])]
    for (const pos of spots)
      if (x.getFieldValue('f' + pos) === old) x.setFieldValue(e.newValue, 'f' + pos)
  }
}
