import { wordsOf } from './names'
import {codeWarnings, continued} from './diagnostics'
import { parser } from '@lezer/python'
import { route, rounded, type Box, type Line } from './routes'
import { kit } from './kit'
import * as B from 'blockly/core'
import { carById, familyLabels, familyOf, inFamily, makes } from './picar'
import { defs, imports, matchLine, inspect, spaced } from './python'
import { codeOf, componentType, kind, state, symbols, visibleNames, expression, readContext, importMembers, changeImportMembers } from './values'
import { controller, hex, methods, sensors } from './sensors'
import { importedModules, libraryFunctions, type Piece } from './library'
import { sections, setupMain, testCode } from './shapes'
export function sectionFor(id: string) {
  if (id === 'device' || id.startsWith('direct_') || makes[id]) return 1
  return ['import', 'module'].includes(id) ? 0
      : [...Object.keys(kit), 'ledOnboard', 'chipADC', 'led', 'button', 'adc', 'tm', 'pwm', 'wifi_station','legacyWifi', 'i2c', ...Object.keys(sensors)].includes(id) ? 1
      : (['set', 'dict', 'list', 'tuple'].includes(id) || id.startsWith('sense_')) ? 2 : ['def','task'].includes(id) ? 3 : 4
}
export type Port = 'next' | 'yes' | 'no' | 'functions'
type Edge = { from: B.BlockSvg; to: B.BlockSvg; port: Port }
export const captions = { next: 'Pokračovat', yes: 'Ano', no: 'Ne', functions: 'Začátek funkcí' }
const ports: Port[] = ['next', 'yes', 'no', 'functions']
type BlockData = Partial<Record<Port, string>> & { library?: string, area?: number, indentUnit?:string, prefix?:string, formatting?:Record<string, {before?:string[], comment?:string, compact?:'if'|'set', original?:[string,string]}> }
function readData(b: B.Block): BlockData {
  try {
    const data = JSON.parse(b.data || '{}')
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {}
  } catch {
    return {}
  }
}
export function links(b: B.Block): Partial<Record<Port, string>> {
  const { area: _, formatting: __, indentUnit: ___, prefix: ____, library: _____, ...targets } = readData(b)
  return targets
}
function writeData(b: B.Block, data: BlockData) {
  const old = b.data
  b.data = JSON.stringify(data)
  if (old !== b.data) B.Events.fire(new B.Events.BlockChange(b, 'data', null, old, b.data))
}
export const areaOf = (b: B.Block) => readData(b).area
/** A call from the library remembers its item until the program gets the definition. */
export const libraryOf = (b: B.Block) => readData(b).library
export function rememberLibrary(b: B.Block, library: string) {
  writeData(b, { ...readData(b), library })
}
export function forgetLibrary(b: B.Block) {
  const { library: _, ...data } = readData(b)
  writeData(b, data)
}
export function setArea(b: B.Block, area?: number) {
  const data = readData(b)
  if (area === data.area) return
  if (area === undefined) delete data.area
  else data.area = area
  writeData(b, data)
}
export function edges(w: B.WorkspaceSvg) {
  const result: Edge[] = []
  for (const from of w.getAllBlocks(false)) {
    if (from.outputConnection) continue
    const targets = links(from)
    for (const port of ports) {
      if (port === 'functions' && kind(from) !== 'main') continue
      const id = targets[port],
        to = id && w.getBlockById(id)
      if (to && to.previousConnection && !to.getParent() && !branch(from, port))
        result.push({ from, to, port })
    }
  }
  return result
}
function branch(b: B.Block, port: Port) {
  if (port === 'functions') return b.getInputTargetBlock('part3')
  if (port === 'next') return b.getNextBlock()
  if (port === 'yes') return b.getInputTargetBlock('body')
  if (b.getInput('elseBody')) return b
  return ['else', 'elif'].includes(b.getNextBlock()?.type.slice(3) || '') ? b.getNextBlock() : null
}
export function restrictedSection(b: B.Block) {
  const section = sectionFor(kind(b))
  return section === 0 || section === 1 || section === 3 ? section : null
}
// A body always accepts ordinary statements. A main input or an arrow
// inherits its section from the point at which the chain starts.
export function outletSection(from: B.Block, port: Port, graph: Edge[], seen = new Set<B.Block>()): number | null {
  if (kind(from) === 'main') return port === 'functions' ? 3 : 4
  if (port === 'yes' || port === 'no') return 4
  if (seen.has(from)) return null
  seen.add(from)
  const parent = from.getParent()
  if (parent) {
    if (kind(parent) === 'main') {
      const input = parent.inputList.find(item => item.connection?.targetBlock() === from)
      return input?.name.startsWith('part') ? Number(input.name.slice(4)) : 4
    }
    return parent.getNextBlock() === from ? outletSection(parent, 'next', graph, seen) : 4
  }
  const incoming = graph.find(e => e.to === from)
  return incoming ? outletSection(incoming.from, incoming.port, graph, seen) : restrictedSection(from)
}
function sectionError(b: B.Block, section: number | null): string {
  const target = restrictedSection(b)
  if (target !== null && target !== section) return 'Tento blok patří do části „' + sections[target] + '“.'
  if (target !== null) return ''
  // Python refuses global under the assignment of the same name, and above it the line does nothing.
  if (section === 2 && kind(b) === 'global')
    return 'Proměnné v této části už společné jsou. Blok „globální“ vlož na začátek funkce, která proměnnou mění.'
  if (section === 0 || section === 1 || section === 3 || (section === 2 && sectionFor(kind(b)) !== 2 && kind(b) !== 'raw'))
    return 'Tento příkaz do části „' + sections[section] + '“ nepatří.'
  return ''
}
export function groupError(first: B.Block, section: number | null, graph: Edge[]) {
  const seen = new Set<B.Block>()
  function check(b: B.Block, scope: number | null): string {
    if (seen.has(b)) return ''
    seen.add(b)
    return sectionError(b, scope) || b.inputList.reduce((issue, input) => {
      const child = input.connection?.targetBlock()
      return issue || (child?.previousConnection ? check(child, 4) : '')
    }, '') || (b.getNextBlock() ? check(b.getNextBlock()!, scope) : '') || graph.reduce((issue, edge) =>
      issue || (edge.from === b ? check(edge.to, edge.port === 'next' ? scope : 4) : ''), '')
  }
  return check(first, section)
}
export function join(w: B.WorkspaceSvg, from: B.BlockSvg, port: Port, to: B.BlockSvg | null) {
  const data = readData(from)
  if (to) {
    if (!to.previousConnection || to.getParent()) return 'Vyber první příkaz samostatné skupiny.'
    if (branch(from, port)) return 'Tady už je připojený blok. Nejdřív ho odpoj.'
    const graph = edges(w).filter((e) => e.from !== from || e.port !== port)
    if (graph.some((e) => e.to === to)) return 'Do této skupiny už jedna šipka vede.'
    if (port === 'functions' && kind(from) !== 'main') return 'Začátek funkcí nastav v části Funkce.'
    const section = outletSection(from, port, graph)
    const problem = groupError(to, section, graph)
    if (problem) return problem
    if (w.rendered && section !== null && section < 4 && restrictedSection(to) !== null && areaOf(to) !== section)
      return 'Nejdřív přetáhni skupinu do části „' + sections[section] + '“.'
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
  writeData(from, data)
  return ''
}
// Blank lines and comments between branches belong to the branch below them.
const quiet=(line:string)=>/^\s*(#[^\r\n]*)?$/.test(line)
// A hand-written header such as while(x): stays as text but still starts a branch.
const header=(b:B.Block)=>kind(b)==='raw'
  ? codeOf(b).match(/^\s*(?:async\s+)?(if|elif|else|while|for|try|except|finally)\b[^]*:\s*(?:#.*)?$/)?.[1] || 'raw'
  : ({catchAs:'except',catchType:'except',pairs:'for',range:'for',rangeStep:'for',forever:'while'} as Record<string,string>)[kind(b)] || kind(b)
function following(b:B.Block, target:(b:B.Block)=>B.Block|undefined) {
  let next=b.getNextBlock() || target(b)
  for(let i=0;next && kind(next)==='comment' && i<1000;i++)next=next.getNextBlock() || target(next)
  return next
}
export function compile(w: B.WorkspaceSvg, main: B.BlockSvg) {
  const all = edges(w),
    visited = new Set<string>(),
    missing = new Set<string>()
  const lines: string[] = [],
    ids: Record<number, string> = {},
    issues: string[] = [],
    diagnostics:{block:string,text:string}[]=[]
  function issue(block:string,text:string){
    issues.push(text)
    diagnostics.push({block,text})
  }
  const target = (b: B.Block, port: Port) => all.find((e) => e.from === b && e.port === port)?.to
  const indents = ['']
  function emit(text: string, level: number, b: B.Block, part = '') {
    const format = part && readData(b).formatting?.[part]
    if(format) {
      if(Array.isArray(format.before))for(const blank of format.before)if(typeof blank==='string' && quiet(blank))lines.push(blank)
      if(format.original?.[0]===text && spaced(String(format.original[1]))===spaced(text))text=format.original[1]
      if(format.compact==='set')text=text.replace(/^(\w+) = /,'$1=')
      if(format.compact==='if')text=text.replace(/^if \(/,'if(')
      if(format.comment && /^[ \t]*#[^\r\n]*$/.test(format.comment))text+=format.comment
    }
    const indent=indents[level] ?? indents[level-1]+'    '
    const from=readData(b).prefix
    // Text over several rows follows the block into a deeper or shallower body.
    if(from!==undefined && from!==indent && part==='statement' && text.includes('\n')){
      const quoted=continued(from+text).text
      text=text.split('\n').map((row,i)=>i&&row.trim()&&!quoted.has(i)&&row.startsWith(from)?indent+row.slice(from.length):row).join('\n')
    }
    for(const line of (indent+text).split('\n')){
      lines.push(line)
      ids[lines.length]=b.id
    }
  }
  const tasks = new Set<string>()
  const buttons = new Map<string,string>()
  let scheduled = 0, started = false
  const buses = new Map<string,string>()
  const automatic = new Map<string,string>()
  const reserved = new Set(w.getAllBlocks(false).map(b => b.getFieldValue('f0')))
  function walk(first: B.Block | null, level = 0, inTask = false) {
    if(level>0) {
      const unit=first && readData(first).indentUnit
      indents[level]=indents[level-1]+(unit && /^[ \t]+$/.test(unit)?unit:'    ')
    }
    indents.length=level+1
    let previous = ''
    for (let b: B.Block | null = first; b; b = b.getNextBlock() || target(b, 'next') || null) {
      if (visited.has(b.id)) {
        issue(b.id, 'Opakovaný odkaz. Zkontroluj šipky.')
        break
      }
      visited.add(b.id)
      const key = kind(b)
      if (key === 'main') {
        sections.forEach((_, i) => walk(b!.getInputTargetBlock('part' + i) || (i === 3 ? target(b!, 'functions') || null : null)))
        continue
      }
      const role=header(b)
      if(key==='elif' && !['if','elif'].includes(previous))issue(b.id, 'Blok ' + wordsOf('elif') + ' musí následovat hned po bloku ' + wordsOf('if') + '.')
      if(key==='else' && !['if','elif','for','while','except'].includes(previous))issue(b.id, 'Blok ' + wordsOf('else') + ' patří za podmínku, smyčku nebo větev except.')
      if(role==='except' && key!=='raw' && !['try','except'].includes(previous))issue(b.id, 'Blok except musí následovat po bloku try.')
      // Indented text is the body of the hand-written header above it.
      if(key!=='comment' && !(key==='raw' && /^\s/.test(b.getFieldValue('f0'))))previous=role
      if (key === 'task') {
        const name = b.getFieldValue('f0')
        if (tasks.has(name)) issue(b.id, 'Úloha ' + name + ' má více definic.')
        tasks.add(name)
      }
      if (key === 'button') buttons.set(b.getFieldValue('f0'), b.getFieldValue('f2'))
      if (['awaitMs','asyncLight','asyncClimate'].includes(key) && !inTask)
        issue(b.id, 'Čekání s await patří dovnitř bloku úloha.')
      if (['on_press','on_release','every','schedule'].includes(key)) {
        const task = b.getFieldValue(key === 'schedule' ? 'f0' : 'f1')
        if (!tasks.has(task)) issue(b.id, 'Nejdřív definuj úlohu ' + task + '.')
        if (level || started) issue(b.id, 'Události plánuj v hlavním programu před spuštěním úloh.')
        if (key.startsWith('on_')) {
          const pin = b.getFieldValue('f0')
          if (!buttons.has(pin)) issue(b.id, 'Nejdřív vytvoř vstup pro tlačítko ' + pin + '.')
          else if ((buttons.get(pin) === 'Pin.PULL_UP' ? '0' : '1') !== b.getFieldValue('f2'))
            issue(b.id, 'Zkontroluj hodnotu stisku tlačítka ' + pin + ' podle PULL_UP nebo PULL_DOWN.')
        }
        scheduled++
      }
      if (key === 'runEvents') {
        if (!scheduled) issue(b.id, 'Před spuštěním přidej událost nebo naplánuj úlohu.')
        if (started || level || b.getNextBlock() || target(b,'next'))
          issue(b.id, 'Spusť události a úlohy jen jednou na konci hlavního programu.')
        started = true
      }
      if (inTask && ['ms','sec'].includes(key)) issue(b.id, 'V úloze použij „v úloze počkej“, aby ostatní mohli pokračovat.')
      if (['every','awaitMs'].includes(key)) {
        const delay = Number(codeOf(b.getInputTargetBlock('f0')))
        if (Number.isFinite(delay) && (!Number.isInteger(delay) || delay < (key === 'every' ? 1 : 0)))
          issue(b.id, 'Čas v ms musí být celé číslo, pro opakování alespoň 1.')
      }
      const statement = codeOf(b, missing)
      if (key === 'i2c') {
        const pair = [2,3].map(n => Number(codeOf(b!.getInputTargetBlock('f' + n)))).join()
        buses.set(pair, b.getFieldValue('f0'))
      }
      if (key.startsWith('direct_')) {
        const sda = Number(b.getFieldValue('f1')), scl = Number(b.getFieldValue('f2'))
        const channel = controller(sda, scl)
        if (channel < 0) issue(b.id, 'Neplatné piny I²C. Zadej čísla GPIO, například SDA GP4 a SCL GP5.')
        const pair = [sda,scl].join()
        let bus = buses.get(pair)
        if (!bus) {
          bus = '_i2c' + Math.max(0,channel)
          while (reserved.has(bus)) bus += '_'
          reserved.add(bus)
          buses.set(pair, bus)
          automatic.set(bus, String(channel))
          emit(bus + ' = I2C(' + channel + ', sda=Pin(' + sda + '), scl=Pin(' + scl + '), freq=100000)', level, b)
        }
        const spec = sensors[componentType(b)]
        emit((b.getFieldValue('f0') || '___') + ' = ' + spec.model + '(' + bus + ', ' + hex(spec.addresses[0]) + ')', level, b)
      } else emit(statement, level, b, 'statement')
      if (defs[key]?.body) {
        const body = b.getInputTargetBlock('body') || target(b, 'yes')
        const start = lines.length
        if (body) walk(body, level + 1, key === 'task' || (inTask && key !== 'def'))
        else emit('pass', level + 1, b)
        if (inTask && key === 'forever' && !lines.slice(start).some(s => /\b(await|break|return)\b/.test(s)))
          issue(b.id, 'V nekonečné smyčce úlohy použij čekání s await.')
        if (key === 'try') {
          const next=following(b,x=>target(x,'next'))
          if (!b.getInput('exceptBody') && !b.getInput('finallyBody') &&
              !/^(?:except|finally)\b/.test(codeOf(next || null).trim()))
            issue(b.id, 'K try přidej větev except nebo finally.')
          for (const name of ['except', 'finally']) {
            if (!b.getInput(name + 'Body')) continue
            emit(name + ':', level, b, name)
            const branch = b.getInputTargetBlock(name + 'Body')
            if (branch) walk(branch, level + 1, inTask)
            else emit('pass', level + 1, b)
          }
        }
        const terms = (b as any).form?.terms
        for (let i = 1; i < terms?.length; i++) {
          const condition = testCode(b, i, k => codeOf(b!.getInputTargetBlock(k), missing))
          emit('elif ' + condition + ':', level, b, 'elif'+i)
          const branch = b.getInputTargetBlock('elifBody' + i)
          if (branch) walk(branch, level + 1, inTask)
          else emit('pass', level + 1, b)
        }
        const no = b.getInputTargetBlock('elseBody') || target(b, 'no')
        if (!no && b.getInput('elseBody')) {
          emit('else:', level, b, 'else')
          emit('pass', level + 1, b)
        }
        if (no) {
          emit('else:', level, b, 'else')
          walk(no, level + 1, inTask)
        }
      }
    }
  }
  walk(main)
  const trailing=readData(main).formatting?.end?.before
  if(Array.isArray(trailing))for(const blank of trailing)if(typeof blank==='string' && quiet(blank))lines.push(blank)
  if (scheduled && !started) issue(main.id, 'Na konec přidej blok „spusť události a úlohy“.')
  const pre = imports(lines.join('\n'))
  const pins = new Map<string, string>()
  const emptyLists = new Set<string>()
  const i2cNames = new Map<string,string>()
  // Objects made by hand-written code have a type the blocks cannot verify.
  const custom = new Set<string>()
  const controllers = new Set<string>()
  for (const [bus, channel] of automatic) {
    if (controllers.has(channel)) issue(main.id, 'Pro I²C ' + channel + ' použij stejnou dvojici pinů.')
    controllers.add(channel)
    i2cNames.set(bus, 'i2c')
  }
  const addresses = new Set<string>()
  for (const id of visited) {
    const b = w.getBlockById(id)!
    const k = componentType(b)
    const input = (i: number) => codeOf(b.getInputTargetBlock('f' + i))
    if (k === 'set' || k === 'raw') {
      const made = codeOf(b).match(/^\s*(\w+)\s*=\s*[\w.]+\(/)
      if (made) custom.add(made[1])
    }
    if (k === 'i2c' || sensors[k]) {
      const name = b.getFieldValue('f0')
      if (name && i2cNames.has(name)) issue(b.id, 'Zvol odlišná jména pro sběrnice a senzory.')
      if (k === 'i2c') {
        const bus = b.getFieldValue('f1')
        const sda = Number(input(2)), scl = Number(input(3))
        if (Number.isFinite(sda) && Number.isFinite(scl) &&
          (controller(sda,scl) < 0 || controller(sda,scl) !== Number(bus)))
          issue(b.id, 'Nesprávné GPIO pro I²C. Pro 0 zkus SDA GP4 a SCL GP5, pro 1 GP2 a GP3.')
        if (controllers.has(bus)) issue(b.id, 'Pro více čidel sdílej jednu definici I²C ' + bus + '.')
        controllers.add(bus)
      } else {
        const direct = kind(b).startsWith('direct_')
        const offset = kind(b) === 'device' ? 1 : 0
        const bus = direct ? buses.get([b.getFieldValue('f1'),b.getFieldValue('f2')].join())! : b.getFieldValue('f' + (1 + offset))
        const addr = direct ? sensors[k].addresses[0] : Number(b.getFieldValue('f' + (2 + offset)))
        if (i2cNames.get(bus) !== 'i2c' && !custom.has(bus)) issue(b.id, 'Nejdřív vytvoř sběrnici I²C s názvem ' + bus + '.')
        if (!sensors[k].addresses.includes(addr)) issue(b.id, 'Zkontroluj adresu čidla ' + sensors[k].model + '.')
        const key = bus + ':' + addr
        if (addresses.has(key)) issue(b.id, 'Adresa čidla na sběrnici ' + bus + ' je už použitá.')
        addresses.add(key)
      }
      i2cNames.set(name, k)
    }
    if (k === 'asyncLight' || k === 'asyncClimate') {
      const name = b.getFieldValue(k === 'asyncLight' ? 'f1' : 'f2')
      const type = k === 'asyncLight' ? 'bh1750' : 'sht31'
      if (i2cNames.get(name) !== type && !custom.has(name)) issue(b.id, 'Nejdřív vytvoř ' + sensors[type].model + ' s názvem ' + name + '.')
    }
    if ((k === 'rangeStep' || (k === 'range' && b.getInput('f3'))) && Number(input(3)) === 0)
      issue(b.id, 'Krok rozsahu nesmí být nula.')
    if(k==='servoAngle'&&(Number(input(1))<0||Number(input(1))>180))issue(b.id, 'Úhel modelu serva je od 0 do 180°.')
    if(k==='turnSteps'&&Number(input(2))<2)issue(b.id, 'Mezi půlkroky nech alespoň 2 ms.')
    if(k==='pixelRGB'&&[1,2,3,4].some(i=>Number(input(i))<0||Number(input(i))>(i===1?7:255)))
      issue(b.id, 'Číslo LED je 0 až 7 a barevné složky jsou 0 až 255.')
    if (k === 'percent' && (Number(input(1)) < 0 || Number(input(1)) > 100))
      issue(b.id, 'Střída v procentech musí být od 0 do 100.')
    if (k === 'rand' && Number(input(1)) > Number(input(2)))
      issue(b.id, 'Dolní mez náhodného čísla je větší než horní.')
    if (k === 'list' && codeOf(b).endsWith(' = []')) emptyLists.add(b.getFieldValue('f0'))
    else if (['set', 'list'].includes(k)) emptyLists.delete(b.getFieldValue('f0'))
    if (k === 'raw') emptyLists.clear()
    if (k === 'wifi_station') pins.set(b.getFieldValue('f0'), k)
    if (k.startsWith('wifi_') && k !== 'wifi_station' && pins.get(b.getFieldValue('f0')) !== 'wifi_station' && !custom.has(b.getFieldValue('f0')))
      issue(b.id, 'Nejdřív vytvoř stanici Wi-Fi s názvem ' + b.getFieldValue('f0') + '.')
    const validate = (node: B.Block) => {
      const shape = (node as any).shape
      const method = shape?.op === 'method' ? shape.name : kind(node).slice(6)
      const info = methods[method]
      if (info && (shape?.op === 'method' || kind(node).startsWith('sense_'))) {
        const name = node.getFieldValue(shape?.op === 'method' ? 'name' : 'f1')
        if (i2cNames.get(name) !== info.type && !custom.has(name)) issue(b.id, 'Nejdřív vytvoř ' + (sensors[info.type]?.model || 'I²C') + ' s názvem ' + name + '.')
      }
      const arg = (i: number) => codeOf(node.getInputTargetBlock('a' + i))
      if (shape?.op === 'choice' && (['[]', '()', '""', "''"].includes(arg(0)) || emptyLists.has(arg(0))))
        issue(b.id, 'Pro náhodný výběr potřebuješ alespoň jednu možnost.')
      if (shape?.op === 'builtin' && shape.name === 'randint' && Number(arg(0)) > Number(arg(1)))
        issue(b.id, 'Dolní mez náhodného čísla je větší než horní.')
      if (shape?.op === 'collection' && shape.name === 'dict') {
        const keys = new Set<string>()
        for (let i = 0; i < shape.args.length; i += 2) {
          const key = arg(i)
          if (!/^(?:".*"|'.*'|-?\d+)$/.test(key)) continue
          if (keys.has(key)) issue(b.id, 'Slovník obsahuje stejný klíč dvakrát: ' + key)
          keys.add(key)
        }
      }
      for (const child of node.getChildren(false)) if (child.outputConnection) validate(child)
    }
    validate(b)
  }
  for (const b of w.getAllBlocks(false)) {
    if (!visited.has(b.id)) continue
    if ([...Object.keys(makes), ...Object.keys(kit), 'ledOnboard', 'chipADC', 'button', 'led', 'adc', 'tm', 'pwm'].includes(kind(b))) {
      const name = b.getFieldValue('f0')
      if (name && pins.has(name)) issue(b.id, 'Název ' + name + ' patří více součástkám. Zvol odlišná jména.')
      pins.set(name, kind(b))
    }
  }
  // A car command must work with a part of the right kind.
  const owner = (b: B.Block): B.Block => b.outputConnection && b.getParent() ? owner(b.getParent()!) : b
  for (const b of w.getAllBlocks(false)) {
    const shape = (b as any).shape
    const command = carById[shape?.op === 'car' ? shape.name : kind(b)]
    if (!command || !visited.has(owner(b).id)) continue
    command.args.forEach((arg, i) => {
      const family = familyOf(arg), name = family && b.getFieldValue('f' + i)
      if (!name) return
      const made = pins.get(name)
      if (made && !inFamily(made, family)) issue(owner(b).id, name + ' je ' + familyLabels[makes[made]] + ', tento blok potřebuje ' + family.split('|').map(x => familyLabels[x]).join(' nebo ') + '.')
      else if (!made && !new RegExp('^\\s*(?:def\\s+\\w+\\([^)]*\\b' + name + '\\b|(?:for|with)\\b.*\\b' + name + '\\b|(?:\\w+\\s*,\\s*)*' + name + '\\s*(?:,\\s*\\w+\\s*)*=(?!=))', 'm').test(lines.join('\n')))
        issue(owner(b).id, 'Nejdřív připoj součástku s názvem ' + name + '.')
    })
  }
  for (const b of w.getAllBlocks(false)) {
    if (!visited.has(b.id) || !['on', 'off', 'toggle', 'write'].includes(kind(b))) continue
    const name = b.getFieldValue('f0')
    if (pins.get(name) === 'button') issue(b.id, name + ' je vstup. Použij ' + name + '.value() pro čtení.')
  }
  const mapping = Object.fromEntries(Object.entries(ids).map(([k, v]) => [Number(k) + pre.length, v]))
  const code = pre.concat(lines).join('\n')
  for (const id of missing) issue(id, 'Doplň bílá políčka v aktivních blocích (' + missing.size + ').')
  const disconnected = w.getTopBlocks(false).filter((b) => !visited.has(b.id)).length
  const spatial = all.length > 0 || disconnected > 0
  for(const {line,text} of codeWarnings(code))diagnostics.push({block:mapping[line]||main.id,text})
  return { code, mapping, visited, missing, diagnostics, issues: [...new Set(issues)], disconnected, spatial, pre }
}

export function syncImports(w: B.WorkspaceSvg, main: B.BlockSvg, requested?: string) {
  const result = compile(w, main)
  const blocks = w.getBlocksByType('pi_import', false).filter(b=>result.visited.has(b.id))
  const pending = new Map<string,string[]>()
  for (const line of requested ? [...result.pre,requested] : result.pre) {
    const m = /^from ([\w.]+) import (.+)$/.exec(line)
    if (m) pending.set(m[1], [...(pending.get(m[1]) || []), ...m[2].split(', ')])
  }
  const machine = blocks.filter(b=>b.getFieldValue('f0')==='machine')
  const names = machine.flatMap(importMembers)
  if (names.some(n=>n==='ADC'||n==='PWM') && !names.includes('Pin'))
    pending.set('machine',['Pin',...(pending.get('machine')||[])])
  if (!pending.size) return result
  for (const [module, extra] of [...pending].reverse()) {
    const block = blocks.find(b=>b.getFieldValue('f0')===module)
    if (block) {
      const current = importMembers(block)
      const members = [...new Set([...current,...extra])]
      if (extra.includes('Pin')) members.unshift(...members.splice(members.indexOf('Pin'),1))
      changeImportMembers(block,members)
    } else {
      const entry = state('import',[module,[...new Set(extra)].join(', ')])
      const fresh = B.serialization.blocks.append(entry,w)
      const head = main.getInput('part0')!.connection!
      const previous = head.targetConnection
      if (previous) head.disconnect()
      head.connect(fresh.previousConnection!)
      if (previous) fresh.nextConnection!.connect(previous)
    }
  }
  return compile(w,main)
}
/** Adds imports, parts, variables and functions to the ends of their sections. */
/** The last block of a section, also behind arrows to stacks that lie beside. */
export function lastIn(w: B.WorkspaceSvg, main: B.BlockSvg, section: number) {
  const graph = edges(w), seen = new Set<B.Block>()
  const after = (from: B.Block, port: Port) => graph.find(e => e.from === from && e.port === port)?.to
  let last: B.BlockSvg | undefined
  for (let b = main.getInputTargetBlock('part' + section) || (section === 3 ? after(main, 'functions') : section === 4 ? after(main, 'next') : undefined);
    b && !seen.has(b); b = b.getNextBlock() || after(b, 'next')) {
    seen.add(b)
    last = b as B.BlockSvg
  }
  return last
}
export function addPieces(w: B.WorkspaceSvg, main: B.BlockSvg, pieces: Piece[]) {
  const variables = new Set<string>()
  for (const piece of pieces) {
    if (piece.kind === 'import' && piece.code.startsWith('from ')) { syncImports(w, main, piece.code); continue }
    const scratch = new B.Workspace() as B.WorkspaceSvg
    let entry: any
    try {
      const first = restore(scratch, { code: piece.code }).main
      const part = [0, 1, 2, 3, 4].map(i => first.getInputTargetBlock('part' + i)).find(Boolean)
      entry = part && B.serialization.blocks.save(part)
    } finally { scratch.dispose() }
    if (!entry) continue
    let section = piece.kind === 'import' ? 0 : piece.kind === 'function' ? 3 : sectionFor(entry.type.slice(3)) === 1 ? 1 : 2
    // A part that needs a variable must stay below it.
    if (section === 1 && [...variables].some(name => new RegExp('\\b' + name + '\\b').test(piece.code))) {
      section = 2
      entry = state('raw', [piece.code])
    }
    if (section === 2) piece.names.forEach(name => variables.add(name))
    const place = lastIn(w, main, section)?.nextConnection ?? main.getInput('part' + section)!.connection!
    place.connect(B.serialization.blocks.append(entry, w).previousConnection!)
  }
}
// One line of Python as a block. Its spelling is kept beside the block so that
// an untouched line always returns exactly as the student wrote it.
export function readLine(source:string) {
  let text=source.trim(), comment='', compact:'set'|'if'|undefined
  if(text.includes('#') && !text.startsWith('#')) {
    const original=text
    parser.parse(text).iterate({enter(n){
      if(n.name==='Comment') {
        text=original.slice(0,n.from).trimEnd()
        comment=original.slice(text.length)
      }
    }})
  }
  if(/^if\(/.test(text)) { text='if '+text.slice(2);compact='if' }
  if(/^\w+=[^=\s]/.test(text)) { text=text.replace('=', ' = ');compact='set' }
  let match=matchLine(text), original:[string,string]|undefined
  const tidy=spaced(text)
  if(tidy!==text) {
    const found=matchLine(tidy)
    const plain=(m:typeof match)=>m.id==='raw' || state(m.id,m.fields).type==='pi_raw'
    const better=found.id!==match.id || ['range','import'].includes(match.id) || plain(match) || match.fields.some(f=>f!==f.trim())
    // Otherwise the expression blocks keep the original gaps on their own.
    if(better && !plain(found)) {
      original=[tidy,text]
      text=tidy
      match=found
    }
  }
  return {text,comment,compact,original,...match}
}
// A statement written over several rows stays in one piece. When only its header
// is broken, the whole statement with its branches does.
function pieces(code:string){
  const tree=parser.parse(code),rows=code.split('\n'),found=new Map<number,number>()
  const {joined}=continued(code,tree)
  if(!joined.size)return found
  const offsets=[0]
  rows.forEach(s=>offsets.push(offsets.at(-1)!+s.length+1))
  const at=(pos:number)=>{
    let lo=0,hi=rows.length
    while(lo+1<hi){const mid=(lo+hi)>>1;if(offsets[mid]<=pos)lo=mid;else hi=mid}
    return lo
  }
  const whole:[number,number][]=[]
  tree.iterate({enter(n){
    if(!n.name.endsWith('Statement')&&!['FunctionDefinition','ClassDefinition'].includes(n.name))return
    const start=at(n.from)
    if(offsets[start]+rows[start].search(/\S/)!==n.from)return
    whole.push([start,at(n.from+code.slice(n.from,n.to).trimEnd().length)])
  }})
  for(const row of [...joined].sort((a,b)=>a-b)){
    if([...found].some(([from,to])=>from<row&&row<=to))continue
    let start=row
    while(joined.has(start))start--
    const header=/^\s*(@|(async\s+)?(if|elif|else|for|while|def|class|try|except|finally|with|match|case)\b)/.test(rows[start])
    const owner=header&&whole.filter(([from,to])=>from<=start&&row<=to).sort((a,b)=>b[0]-a[0])[0]
    if(owner)found.set(owner[0],owner[1])
    else{
      let last=row
      while(joined.has(last+1))last++
      found.set(start,last)
    }
  }
  return found
}
// The statement at the left margin that contains the row.
function outermost(code:string,row:number):[number,number]|undefined{
  const rows=code.split('\n')
  const at=(pos:number)=>code.slice(0,pos).split('\n').length-1
  for(let node=parser.parse(code).topNode.firstChild;node;node=node.nextSibling){
    const from=at(node.from),to=at(node.from+code.slice(node.from,node.to).trimEnd().length)
    if(from<=row&&row<=to&&/^\S/.test(rows[from]))return [from,to]
  }
}
export function restore(w: B.WorkspaceSvg, project: any, kept=new Map<number,number>()): {main:B.BlockSvg,mapping:Record<number,string>,lost?:boolean} {
  let lost = false
  let mapping: Record<number, string> = {}
  readContext(String(project.code ?? ''), project.layout ?? project.similar)
  if (project.layout?.version === 2) {
    try {
      B.serialization.workspaces.load(project.layout, w)
      const roots = w.getBlocksByType('pi_main', false) as B.BlockSvg[]
      if (roots.length === 1) {
        roots[0].setDeletable(false)
        splitMain(roots[0])
        return { main: roots[0], mapping: project.layout.lines || {} }
      }
    } catch {
      /* Older projects can always be rebuilt from their Python. */
    }
    lost = true
    w.clear()
  }
  const main = w.newBlock('pi_main')
  if (w.rendered) {
    main.initSvg()
    main.render()
    main.moveBy(36, 28)
  }
  let prev = main,
    indent = 0
  const prefixes=new Map<number,string>([[0,'']])
  let bodyInput = 'body'
  const stack: { indent: number; last: B.BlockSvg }[] = []
  const { starts } = inspect(project.code)
  const funcs = new Set([...String(project.code).matchAll(/^\s*def\s+(\w+)/gm)].map((m) => m[1]))
  for (const module of importedModules(project.code)) for (const name of libraryFunctions(module)?.keys() ?? []) funcs.add(name)
  const source:string[]=project.code.split('\n')
  // Only fold complete assignments whose separators can be preserved in the block.
  const multiline=new Map<number,{entry:any,last:number}>()
  parser.parse(project.code).iterate({enter(node){
    if(!['AssignStatement','ExpressionStatement'].includes(node.name))return
    const text=project.code.slice(node.from,node.to)
    if(!text.includes('\n')||inspect(text).errors.length)return
    const match=text.match(/^(\w+) = ([\s\S]+)$/)
    const start=project.code.slice(0,node.from).split('\n').length-1
    const last=start+text.split('\n').length-1
    if(source.slice(start,last+1).join('\n').trim()!==text)return
    multiline.set(start,{entry:state('raw',[text]),last})
    if(!match || node.node.getChildren('AssignOp').length!==1)return
    const entry=state('set',match.slice(1))
    const nested=(entry.inputs as any)?.f1?.block?.extraState
    if(['pi_list','pi_dict','pi_tuple'].includes(entry.type)||nested?.op==='call'&&nested.gaps)multiline.set(start,{entry,last})
  }})
  const usable=!inspect(project.code).errors.length
  for(const [start,last] of usable?[...pieces(project.code),...kept]:[]){
    const known=multiline.get(start)
    if(known&&known.last===last&&!kept.has(start))continue
    const text=source.slice(start,last+1).join('\n').trimStart()
    multiline.set(start,{entry:state('raw',[text]),last})
  }
  let before:string[]=[]
  function decorate(block:B.Block, part:string, comment='',compact?:'set'|'if',original?:[string,string]) {
    if(!comment&&!before.length&&!compact&&!original)return
    const data=readData(block)
    data.formatting ??= {}
    data.formatting[part]={before,comment,compact,original}
    block.data=JSON.stringify(data)
    before=[]
  }
  let consumed=-1
  source.forEach((s: string, i: number) => {
    if(i<=consumed)return
    const multi=multiline.get(i)
    if (!s.trim()) { before.push(s); return }
    const width=(line:string)=>line.match(/^\s*/)![0].replace(/\t/g, '    ').length
    const leading = width(s)
    if(/^\s*#/.test(s)) {
      const next=source.slice(i+1).find(line=>!quiet(line))
      // Python ignores the indentation of comments, the block nesting must too.
      if(next && (leading<width(next) || leading===width(next) && /^\s*(elif|else|except|finally)\b/.test(next))) { before.push(s); return }
    }
    while (stack.length && leading < indent) {
      const frame = stack.pop()!
      prev = frame.last
      indent = frame.indent
    }
    let {text,comment,compact,original,id,fields}=multi
      ? {text:s.trim(),comment:'',compact:undefined,original:undefined,...matchLine(s.trim())} : readLine(s)
    if(!multi && leading===indent && kind(prev)==='if' && id==='elif' && !prev.getInput('elseBody')) {
      const form=prev.saveExtraState!()
      const index=form.terms.length
      prev.loadExtraState!({...form, terms:[...form.terms,0]})
      const input=state('if',fields).inputs.f0
      const socket=prev.getInput('elif'+index)!.connection!
      socket.setShadowState(input.shadow)
      if(input.block)socket.connect(B.serialization.blocks.append(input.block,w).outputConnection!)
      // The same safeguard as for whole statements, the condition must not change.
      if(codeOf(socket.targetBlock())!==fields[0]){
        const plain=socket.targetBlock()
        if(plain&&!plain.isShadow())plain.dispose(false)
        socket.setShadowState({...input.shadow,fields:{v:fields[0]}})
      }
      mapping[i+1]=prev.id
      decorate(prev,'elif'+index,comment,undefined,original)
      bodyInput='elifBody'+index
      return
    }
    if (leading === indent && ['if','while','forever','for','pairs','range','rangeStep'].includes(kind(prev)) && text==='else:' && !prev.getInput('elseBody')) {
      prev.loadExtraState!({ ...prev.saveExtraState!(), otherwise:true })
      mapping[i+1]=prev.id
      decorate(prev,'else',comment,undefined,original)
      bodyInput='elseBody'
      return
    }
    if (leading === indent && kind(prev) === 'try' && (text === 'except:' || text === 'finally:')) {
      const key = text.slice(0, -1)
      if (!prev.getInput('finallyBody') && !prev.getInput(key + 'Body')) {
        prev.loadExtraState!({ ...prev.saveExtraState!(), [key]: true })
        mapping[i + 1] = prev.id
        decorate(prev,key,comment,undefined,original)
        bodyInput = key + 'Body'
        return
      }
    }
    const supported =
      (starts.has(i + 1) || /^(else:|elif |except|finally:|#)/.test(text)) &&
      (!defs[id].body || text.endsWith(':'))
    let entry: any = multi?.entry ?? (supported ? state(id, fields) : state('raw', [text]))
    if (!multi && id === 'raw' && funcs.has(text.split('(')[0])) {
      const call = expression(text)
      if (call?.extraState.op === 'call') {
        call.extraState.output = false
        entry = call
      }
    }
    const rawChild = leading > indent && !prev.getInput('body')
    if (rawChild) {
      // Preserve the entire statement inside a container unknown to Blockly.
      const prefix=prefixes.get(indent) || ''
      entry=state('raw',[source.slice(i,(multi?.last??i)+1).join('\n').slice(prefix.length)])
      comment=''
      compact=undefined
      original=undefined
    }
    let b = B.serialization.blocks.append(entry, w) as B.BlockSvg
    // A pattern that cannot show the line exactly must not replace it.
    if(!multi && !rawChild && entry.type!=='pi_raw' && codeOf(b)!==text) {
      b.dispose(false)
      b = B.serialization.blocks.append(state('raw',[original?.[1] ?? text]), w) as B.BlockSvg
      original=undefined
    }
    decorate(b,'statement',comment,compact,original)
    if (codeOf(b).includes('\n')) b.data=JSON.stringify({...readData(b),prefix:rawChild?prefixes.get(indent)||'':s.match(/^\s*/)![0]})
    if (leading > indent && prev.getInput('body')) {
      const prefix=s.match(/^\s*/)![0]
      const unit=prefix.slice(prefixes.get(indent)?.length || 0)
      prefixes.set(leading,prefix)
      if(unit && unit!=='    ')b.data=JSON.stringify({...readData(b),indentUnit:unit})
      stack.push({ indent, last: prev })
      indent = leading
      prev.getInput(bodyInput)!.connection!.connect(b.previousConnection!)
    } else {
      prev.nextConnection!.connect(b.previousConnection!)
    }
    bodyInput = 'body'
    consumed=multi&&(rawChild||entry===multi.entry)?multi.last:i
    for(let n=i;n<=consumed;n++)mapping[n+1]=b.id
    prev = b
  })
  if(project.code)decorate(main,'end')
  splitMain(main)
  // The blocks must describe the very same program. Whatever they cannot show
  // stays as text, so that a later edit elsewhere never rewrites it.
  if(usable && kept.size<20){
    const result=compile(w,main)
    const now=result.code.split('\n').slice(result.pre.length)
    const row=source.findIndex((s,i)=>s.trimEnd()!==(now[i]??'').trimEnd())
    const problem=row>=0?row:now.slice(source.length).some(s=>s.trim())?source.length-1:-1
    if(problem>=0){
      const range=outermost(project.code,problem)
      const next=range&&!kept.has(range[0])?new Map(kept).set(...range):new Map([[0,source.length-1]])
      if(!(kept.size===1&&kept.get(0)===source.length-1)){
        w.clear()
        return restore(w,{code:project.code},next)
      }
    }
  }
  return { main, mapping, lost }
}
function splitMain(main: B.BlockSvg) {
  if (main.getInput('part0')) return
  // Rozděluj pouze souvislý úvod. Nikdy nepřesouvej příkazy před dřívější řádky.
  const parts: B.BlockSvg[] = []
  let section = -1
  for (let b = main.getNextBlock(); b; b = b.getNextBlock()) {
    const id = kind(b)
    const index = sectionFor(id)
    const next = index < section ? 4 : index
    if (section !== next) parts[next] = b
    section = next
  }
  parts.forEach(b => b.previousConnection!.disconnect())
  setupMain(main)
  parts.forEach((b, i) => main.getInput('part' + i)!.connection!.connect(b.previousConnection!))
  if (main.workspace.rendered) main.queueRender()
}
const routes=new WeakMap<B.Workspace,{scene:string,paths:Map<string,ReturnType<typeof route>>}>()
export function paint(
  w: B.WorkspaceSvg,
  root: SVGGElement,
  connect: (b: B.BlockSvg, port: Port) => void,
) {
  root.replaceChildren()
  const svg = (tag: string, attrs: Record<string, string>) => {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag)
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v)
    root.append(n)
    return n
  }
  const graph = new Map<B.BlockSvg, Partial<Record<Port, B.BlockSvg>>>()
  for (const { from, to, port } of edges(w)) {
    const targets = graph.get(from) || {}
    targets[port] = to
    graph.set(from, targets)
  }
  const visible = (b: B.BlockSvg) => {
    if (b.getRootBlock().getSvgRoot().style.display === 'none') return false
    for (let parent = b.getSurroundParent(); parent; parent = parent.getSurroundParent()) {
      if (parent.isCollapsed()) return false
      if (kind(parent) === 'main') {
        let first = b
        while (first.getPreviousBlock()) first = first.getPreviousBlock()!
        if (parent.inputList.some(input => !input.isVisible() && input.connection?.targetBlock() === first)) return false
      }
      b = parent
    }
    return true
  }
  // Návraty vnějších smyček vedou až za nejširším vnořeným blokem.
  const statements = w.getAllBlocks(false).filter(b => !b.outputConnection && visible(b))
  const clearance = new Map<B.BlockSvg, number>()
  for (const child of statements) {
    let edge = child.getBoundingRectangleWithoutChildren().right
    for (let parent = child.getSurroundParent(); parent; parent = parent.getSurroundParent()) {
      clearance.set(parent, Math.max(clearance.get(parent) || 0, edge))
      edge += 26
    }
  }
  const obstacles:Box[]=[]
  for(const block of w.getAllBlocks(false)){
    if(kind(block)==='main'||!visible(block)||(block.outputConnection&&block.getParent()))continue
    const {left,right,top,bottom}=block.getBoundingRectangleWithoutChildren()
    const bodies=block.inputList.filter(input=>input.type===B.inputs.inputTypes.STATEMENT && input.isVisible())
      .map(input=>input.connection?.targetBlock() as B.BlockSvg|null).filter((child):child is B.BlockSvg=>!!child)
    // Keep the open side of a C-shaped block available for its children's ports.
    let y=top
    for(const child of bodies){
      const bounds=child.getBoundingRectangle()
      obstacles.push({left,right,top:y,bottom:bounds.top})
      obstacles.push({left,right:bounds.left,top:bounds.top,bottom:bounds.bottom})
      y=bounds.bottom
    }
    if(y<bottom)obstacles.push({left,right,top:y,bottom})
  }
  const colors = { next: '#a11348', yes: '#06745a', no: '#be5713', functions: '#704894' }
  // Scrolling repaints the arrows too. Paths are searched again only after a change.
  const scene=JSON.stringify([obstacles,[...graph].map(([from,targets])=>[from.id,Object.entries(targets).map(([port,to])=>[port,to.id])])])
  if(routes.get(w)?.scene!==scene)routes.set(w,{scene,paths:new Map()})
  const {paths}=routes.get(w)!
  const used:Line[]=[]
  let trail=''
  const returns:{length:number,draw:()=>void}[]=[]
  const arrow = (x: number, y: number, u: number, v: number, color: string, returning = false, clearance = 0, section?: string, small = false) => {
    ;[x,y,u,v]=[x,y,u,v].map(Math.round)
    const lane = Math.max(x, u, clearance) + 35
    const fromRight = returning || !!section
    // The result depends on the arrows drawn before this one.
    trail+=[x,y,u,v,fromRight,lane].join()+';'
    const points=paths.get(trail)??route([x,y],[u,v],fromRight,lane,obstacles,used)
    paths.set(trail,points)
    for(let i=1;i<points.length;i++)used.push([points[i-1],points[i]])
    const shaft = svg('path', {
      d: rounded(points),
      fill: 'none',
      stroke: color,
      'stroke-width': '2',
      'stroke-dasharray': '5 4',
      ...(returning ? { class: 'flowReturn' } : {}),
      ...(section ? { class: 'sectionFlow' } : {}),
    })
    const tip = document.createElementNS('http://www.w3.org/2000/svg','title')
    tip.textContent = section ?? (returning
      ? (color === colors.yes ? 'Zpět na začátek smyčky' : 'Po větvi pokračuj za podmínkou')
      : (color === colors.functions ? captions.functions : color === colors.next ? 'Pokračuj další skupinou' : color === colors.yes ? 'Podmínka platí' : 'Podmínka neplatí'))
    if (!section) shaft.setAttribute('pointer-events','stroke')
    shaft.append(tip)
    svg('path', { d: small ? `M${u} ${v} l8 -3.5 v7z` : `M${u} ${v} l${fromRight ? 10 : -12} -6 v12z`, fill: color })
  }
  const next = (b: B.BlockSvg) => b.getNextBlock() || graph.get(b)?.next
  const heading = (b: B.BlockSvg, i: number) => {
    const label = b.getInput('title' + i)!.fieldRow[1].getSvgRoot()!.getBoundingClientRect()
    const origin = b.getSvgRoot().getBoundingClientRect()
    const { x, y } = b.getRelativeToSurfaceXY()
    return { x: x + (label.right - origin.left) / w.scale + 15,
      y: y + (label.top + label.height / 2 - origin.top) / w.scale }
  }
  const plus = (x: number, y: number, color: string, action: () => void, label: string, markText = '+') => {
    const button = svg('g', {
      class: 'flowConnect', role: 'button', 'aria-label': label,
      style: 'pointer-events: all; cursor: pointer', transform: `translate(${x} ${y})`,
    })
    const badge = svg('circle', { r: '9', fill: color, stroke: '#fff', 'stroke-width': '1.5' })
    const mark = svg('text', {
      y: '4.5', 'text-anchor': 'middle', fill: '#fff', 'font-size': '14',
      'font-weight': 'bold', 'pointer-events': 'none',
    })
    mark.textContent = markText
    button.append(badge, mark)
    button.addEventListener('pointerdown', (event) => {
      event.stopPropagation()
      if (event.button === 0) action()
    })
    button.addEventListener('click', (event) => {
      event.stopPropagation()
      if (!event.detail) action()
    })
  }
  for (const b of statements) {
    const main = kind(b) === 'main'
    const box = b.getBoundingRectangleWithoutChildren()
    const endY = box.bottom - 9
    const targets = graph.get(b)
    if (main) {
      let end: { x: number; y: number } | undefined
      sections.forEach((title, i) => {
        const first = (b.getInputTargetBlock('part' + i) as B.BlockSvg | null) ??
          (i === 3 ? targets?.functions : i === 4 ? targets?.next : undefined)
        if (!first) return
        const { x, y } = heading(b, i)
        if (end) arrow(end.x, end.y, x, y - 7, colors.next, false, 0, 'Pokračuj do části ' + title)
        end = { x, y: y + 7 }
        if (!b.getInput('part' + i)!.isVisible() || !visible(first)) return
        const entry = first.getBoundingRectangleWithoutChildren()
        arrow(x, y + 7, entry.right + 3, entry.top + 11, i === 3 && targets?.functions ? colors.functions : colors.next,
          false, 0, 'Začátek části ' + title)
        const seen = new Set([first])
        let last = first
        for (let following = next(last); following && !seen.has(following) && visible(following); following = next(last)) {
          seen.add(following)
          last = following
        }
        const exit = last.getBoundingRectangleWithoutChildren()
        end = { x: exit.right + 18, y: exit.bottom - 9 }
      })
    }
    if (main && b.getInput('part3')?.isVisible() && !b.getInputTargetBlock('part3')) {
      const {x, y} = heading(b, 3)
      const first = targets?.functions
      if (first && visible(first)) {
        plus(x, y + 7, colors.functions, () => connect(b, 'functions'), 'Odpojit začátek funkcí', '−')
      } else if (w.getTopBlocks(false).some(b => areaOf(b) === 3))
        plus(x, y, colors.functions, () => connect(b, 'functions'), captions.functions)
    }
    if (main && b.getInput('part4')?.isVisible() === false) continue
    for (const port of ports) {
      if (port === 'functions' || (main && port === 'next')) continue
      const target = targets?.[port]
      if (!target || !visible(target) || (port !== 'next' && b.isCollapsed())) continue
      const dest = target.getBoundingRectangleWithoutChildren()
      const y = port === 'next' ? endY : Math.min(endY, box.top + (port === 'no' ? 42 : 19))
      arrow(box.right, y, dest.left, dest.top + 22, colors[port])
      svg('circle', { cx: String(box.right), cy: String(y), r: '5', fill: colors[port] })
      if (port !== 'next') {
        svg('text', {
          x: String(box.right + 7),
          y: String(y - 6),
          fill: colors[port],
          'font-size': '14',
          'font-weight': 'bold',
        }).textContent = captions[port]
      }
    }
    if ((b.nextConnection || (main && !b.getInputTargetBlock('part4'))) && !next(b))
      plus(box.right + 7, endY, colors.next, () => connect(b, 'next'), captions.next)
    if (b.isCollapsed()) continue
    const key = kind(b)
    const loop = ['forever', 'while', 'range', 'rangeStep', 'pairs', 'for'].includes(key)
    if (!loop && !['if', 'elif', 'else'].includes(key)) continue
    const bodies = b.inputList
      .filter(({ name }) => name === 'body' || name === 'elseBody' || /^elifBody\d+$/.test(name))
      .map(({ name }) => b.getInputTargetBlock(name) as B.BlockSvg | null)
    const ends: B.BlockSvg[] = []
    for (let last of [...bodies, targets?.yes, targets?.no]) {
      if (!last) continue
      const seen = new Set<B.BlockSvg>()
      for (let following = next(last); following && !seen.has(last); following = next(last)) {
        seen.add(last)
        last = following
      }
      if (seen.has(last) || !visible(last) || ['ret', 'retEmpty', 'break', 'continue'].includes(kind(last)))
        continue
      ends.push(last)
    }
    // Every branch has its own tip. The first one takes the outer lane and the lowest tip.
    const step = 7
    for (const [i, last] of ends.entries()) {
      const end = last.getBoundingRectangleWithoutChildren()
      // Keep the incoming tip above the outgoing line and its + button.
      const point = loop ? box.top + 28 + i * step : endY - (ends.length > 1 ? 13 : 19) - i * step
      returns.push({length:Math.abs(end.bottom - 9 - point), draw:()=>arrow(end.right + 15, end.bottom - 9, box.right + 3, point,
        loop ? colors.yes : colors.next, true, Math.max(box.right,clearance.get(b) || 0) + (loop ? 44 : 0), undefined, ends.length > 1)})
    }
  }
  // Short returns take the inner lanes, longer ones go around them.
  returns.sort((a,b)=>a.length-b.length)
  for(const {draw} of returns)draw()
}
export function refreshNames(w: B.WorkspaceSvg) {
  const idx = symbols(w)
  for (const b of w.getBlocksByType('pi_value', false)) {
    const shape = (b as any).shape
    const item = visibleNames(idx,b).get(b.getFieldValue('name'))
    if (shape?.op === 'symbol' && item && b.getColour().toLowerCase() !== item.color.toLowerCase())
      b.setColour(item.color)
  }
  return idx
}
