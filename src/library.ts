import { parser } from '@lezer/python'
import { scopes } from './diagnostics'
import { platform, type Platform } from './platform'

// The student's own library. A function is copied into the program with everything it needs,
// a program becomes a module that the project carries along and imports.
export type Piece = { kind: 'import' | 'value' | 'function', names: string[], code: string }
export type LibraryItem = {
  id: string, kind: 'function' | 'program', name: string, category: string, code: string
  // Without it the item works on both boards.
  platform?: Platform
  args: string[]
  // The function returns a value, so it also fits into a white field.
  value?: boolean
  needs: Piece[]
  modules?: Record<string, string>
}
export type Library = { categories: string[], items: LibraryItem[] }
export type Modules = Record<string, string>

const storageKey = 'pipython:library'
const keywords = /^(if|else|elif|for|in|while|def|try|except|finally|return|True|False|None|class|and|or|not|import|from|as|break|continue|pass|is|global|del|lambda|yield|raise|with|assert|async|await|nonlocal)$/
// Modules of Python, of the boards and of the application. A program must not hide them.
const reserved = new Set(('main boot code machine time utime network wifi_config secret secrets random math asyncio uasyncio sys os io re json struct select socket ssl gc array binascii ' +
  'hashlib collections errno platform micropython rp2 bluetooth threading queue subprocess signal string types typing copy enum functools itertools datetime calendar statistics ' +
  'inspect logging traceback test turtle tkinter http urllib email numpy cv2 flask requests serial smbus smbus2 spidev builtins abc ast ' +
  'tm1637 picarx robot_hat vilib readchar gpiozero RPi sunfounder_controller pie_kit pie_i2c pie_vl53 pie_events pie_pi pie_ezblock bridge jsffi projekt').split(' '))
const known = new Set(('print input range len int str float bool list dict tuple set min max sum abs round sorted open type repr chr ord any all enumerate zip map filter reversed isinstance ' +
  'id iter next bytes bytearray object super Exception ValueError TypeError OSError KeyboardInterrupt').split(' '))

/** Turns what the student typed into a name for Python. */
export const pythonName = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/[^\w]+/g, '_').replace(/^_+|_+$/g, '').replace(/^(\d)/, 'p$1').slice(0, 40)
export const goodModule = (name: string) => /^[A-Za-z]\w*$/.test(name) && name.length <= 60 && !keywords.test(name) && !reserved.has(name) && !/^_?pie_/.test(name)
export function nameProblem(name: string, kind: LibraryItem['kind']) {
  if (!/^[A-Za-z]\w*$/.test(name) || keywords.test(name)) return 'Název musí začínat písmenem a nesmí to být slovo Pythonu.'
  if (known.has(name) || kind === 'program' && !goodModule(name)) return 'Název ' + name + ' už v Pythonu něco znamená. Zvol jiný.'
  return ''
}

type Node = ReturnType<typeof parser.parse>['topNode']
type Statement = { node: Node, from: number, to: number, text: string, names: string[] }
const children = (node: Node) => { const found: Node[] = []; for (let n = node.firstChild; n; n = n.nextSibling) found.push(n); return found }
// Statements at the left margin with the names that they create.
function statements(code: string): Statement[] {
  return children(parser.parse(code).topNode).filter(n => n.name !== 'Comment').map(node => {
    const text = code.slice(node.from, node.to).trimEnd()
    let names: string[] = []
    if (node.name === 'ImportStatement') names = imported(node, code).map(item => item.as)
    else if (node.name === 'FunctionDefinition' || node.name === 'ClassDefinition') names = [definedName(node, code)]
    else if (node.name === 'AssignStatement') names = [...new Set(scopes(text).bound.map(b => b.name))]
    return { node, from: node.from, to: node.from + text.length, text, names }
  })
}
const definedName = (node: Node, code: string) => { const n = node.getChild('VariableName'); return n ? code.slice(n.from, n.to) : '' }
type Imported = { module: string, name: string, as: string }
function imported(node: Node, code: string): Imported[] {
  const text = code.slice(node.from, node.to).replace(/#.*$/gm, '').replace(/[()\\\n]/g, ' ').replace(/\s+/g, ' ').trim()
  const from = text.match(/^from (\S+) import (.+)$/), plain = text.match(/^import (.+)$/)
  return (from?.[2] || plain?.[1] || '').split(',').map(part => part.trim()).filter(Boolean).map(part => {
    const [name, as] = part.split(' as ')
    return from ? { module: from[1], name, as: as || name } : { module: name, name: '', as: as || name.split('.')[0] }
  })
}
/** Modules that a program imports anywhere, also inside functions. */
export function importedModules(code: string) {
  const found = new Set<string>()
  parser.parse(code).iterate({ enter(n) { if (n.name === 'ImportStatement') for (const item of imported(n.node, code)) found.add(item.module) } })
  return found
}
const isStatic = (node: Node, code: string) => {
  let made = false, called = false
  node.cursor().iterate(n => {
    if (n.name !== 'CallExpression') return
    const target = n.node.firstChild!, name = code.slice(target.from, target.to).split('.').at(-1)!
    if (/^[A-Z]/.test(name)) made = true
    else called = true
  })
  return { made, called }
}

/** Functions of a program that can go to the library on their own. */
export function ownFunctions(code: string) {
  return statements(code).filter(s => s.node.name === 'FunctionDefinition' && !/^async\b/.test(s.text)).map(s => ({ name: s.names[0], ...describe(s.text) }))
}
function describe(text: string) {
  const node = parser.parse(text).topNode.getChild('FunctionDefinition')!, list = node.getChild('ParamList')
  const args: string[] = []
  let value = false, given = false, star = false
  for (const n of list ? children(list) : []) {
    if (n.name === ',') given = star = false
    else if (n.name === 'AssignOp') given = true
    else if (/^\*/.test(n.name)) star = true
    else if (n.name === 'VariableName' && !given && !star) args.push(text.slice(n.from, n.to))
  }
  node.getChild('Body')?.cursor().iterate(n => {
    if (n.name === 'FunctionDefinition' || n.name === 'LambdaExpression') return false
    if (n.name === 'ReturnStatement' && children(n.node).length > 1) value = true
  })
  return { args, value }
}
// Names that a statement reads from the rest of the program.
function outside(text: string) {
  const local = new Set(scopes(text).found[0]?.names.keys() ?? []), names = new Set<string>()
  parser.parse(text).iterate({ enter(n) {
    if (n.name !== 'VariableName' || n.node.nextSibling?.name === 'AssignOp' && n.node.parent?.name === 'ArgList') return
    const name = text.slice(n.from, n.to)
    if (!local.has(name)) names.add(name)
  } })
  return names
}
const secret = /ssid|passw|heslo|token|api_?key/i

/** A function with the imports, parts, variables and other functions that it uses. */
export function takeFunction(code: string, name: string): Pick<LibraryItem, 'code' | 'needs' | 'args' | 'value'> {
  const all = statements(code), own = all.find(s => s.node.name === 'FunctionDefinition' && s.names[0] === name)
  if (!own) throw Error('Funkci ' + name + ' program nemá.')
  const picked = new Map<Statement, Set<string>>()
  const visit = (text: string) => {
    for (const wanted of outside(text)) {
      const source = all.find(s => s.names.includes(wanted) && s !== own)
      if (!source || !['ImportStatement', 'AssignStatement', 'FunctionDefinition', 'ClassDefinition'].includes(source.node.name)) continue
      const before = picked.get(source)
      if (before) { before.add(wanted); continue }
      picked.set(source, new Set([wanted]))
      if (source.node.name !== 'ImportStatement') visit(source.text)
    }
  }
  visit(own.text)
  const needs = all.flatMap((s): Piece[] => {
    if (s.node.name === 'ImportStatement') {
      const wanted = picked.get(s)
      return imported(s.node, code).filter(item => item.name === '*' || wanted?.has(item.as)).map(item => ({ kind: 'import', names: [item.as],
        code: (item.name ? 'from ' + item.module + ' import ' + item.name + (item.as !== item.name ? ' as ' + item.as : '') : 'import ' + item.module + (item.as !== item.module.split('.')[0] ? ' as ' + item.as : '')) }))
    }
    if (!picked.has(s)) return []
    if (s.node.name !== 'AssignStatement') return [{ kind: 'function', names: s.names, code: s.text }]
    // A password stays in the project where it was written.
    const hidden = s.names.length === 1 && secret.test(s.names[0]) && /=\s*["']/.test(s.text)
    return [{ kind: 'value', names: s.names, code: hidden ? s.names[0] + ' = ""' : s.text }]
  })
  return { code: own.text, needs, ...describe(own.text) }
}

/** A saved program as a module. Its commands run only after the function of the same name is called. */
export function asModule(code: string, name: string) {
  const rows = code.replace(/\r\n?/g, '\n').split('\n'), text = rows.join('\n')
  const rowAt = (pos: number) => text.slice(0, pos).split('\n').length - 1
  const top: string[] = [], body: string[] = [], inside = new Set<number>()
  // Rows inside a long text must keep their beginning.
  parser.parse(text).iterate({ enter(n) {
    if (/String$/.test(n.name)) for (let row = rowAt(n.from) + 1; row <= rowAt(n.to); row++) inside.add(row)
  } })
  const indent = (from: number, to: number) => { for (let i = from; i < to; i++) body.push(rows[i].trim() && !inside.has(i) ? '    ' + rows[i] : rows[i]) }
  let next = 0, leading = true
  const all = statements(text)
  for (const [i, s] of all.entries()) {
    const first = Math.max(next, rowAt(s.from)), last = rowAt(s.to) + 1
    if (last <= next) continue
    // More commands on one row stay together.
    const alone = !all[i + 1] || rowAt(all[i + 1].from) >= last
    const type = s.node.name
    if (alone && ['ImportStatement', 'FunctionDefinition', 'ClassDefinition', 'DecoratedStatement'].includes(type)) top.push(...rows.slice(next, last))
    else {
      const { made, called } = type === 'AssignStatement' ? isStatic(s.node, text) : { made: false, called: true }
      if (leading && alone && !called) {
        top.push(...rows.slice(next, last))
        // Every call starts with the same values as the program did.
        if (!made) indent(first, last)
      } else {
        leading = false
        indent(next, last)
      }
    }
    next = last
  }
  indent(next, rows.length)
  while (body.length && !body.at(-1)!.trim()) body.pop()
  const inner = body.join('\n').replace(/__name__\s*==\s*(["'])__main__\1/g, 'True')
  const header = 'def ' + name + '():\n', names = [...scopes(header + (inner.trim() ? inner : '    pass')).found[0]?.names.keys() ?? []]
  const start = top.join('\n').trimEnd()
  const lines = [...names.length ? ['    global ' + names.join(', ')] : [], inner.replace(/^\n+/, ''), '    pass'].filter(Boolean)
  return (start ? start + '\n\n' : '') + header + lines.join('\n') + '\n'
}
/** Why a program cannot be called by this name, for example because it already uses it inside. */
export function programProblem(code: string, name: string) {
  const { bound } = scopes(code)
  return statements(code).some(s => s.names.includes(name)) || bound.some(b => b.name === name)
    ? 'Uvnitř programu už se něco jmenuje ' + name + '. Zvol jiný název.' : ''
}

/** Renames an item together with the calls of a function to itself. */
export function renamed(item: LibraryItem, name: string): LibraryItem {
  if (item.kind === 'program') {
    const problem = programProblem(item.code, name)
    if (problem) throw Error(problem)
    return { ...item, name }
  }
  const taken = [item.code, ...item.needs.map(n => n.code)].some(code => new RegExp('\\b' + name + '\\b').test(code))
  if (taken) throw Error('Uvnitř funkce už se něco jmenuje ' + name + '. Zvol jiný název.')
  const change = (code: string) => {
    const spots: number[] = []
    parser.parse(code).iterate({ enter(n) {
      if (n.name === 'VariableName' && code.slice(n.from, n.to) === item.name && !(n.node.nextSibling?.name === 'AssignOp' && n.node.parent?.name === 'ArgList')) spots.push(n.from)
    } })
    return spots.reverse().reduce((text, at) => text.slice(0, at) + name + text.slice(at + item.name.length), code)
  }
  return { ...item, name, code: change(item.code), needs: item.needs.map(n => n.kind === 'import' ? n : { ...n, code: change(n.code) }) }
}

// Libraries that exist on both boards.
const common = /^from (?:random|math) import |^import (?:random|math)$|^from time import (?:sleep|time)$/
function boardOf(imports: string[], here: Platform) {
  return imports.every(line => common.test(line)) ? undefined : here
}
export function makeItem(code: string, modules: Modules, kind: LibraryItem['kind'], source: string, name: string, category: string, here = platform()): LibraryItem {
  const problem = nameProblem(name, kind) || (kind === 'program' ? programProblem(code, name) : '')
  if (problem) throw Error(problem)
  const base = { id: crypto.randomUUID(), kind, category }
  if (kind === 'program') {
    if (!code.trim()) throw Error('Program je prázdný.')
    const used = usedModules(code, modules)
    const lines = statements(code).filter(s => s.node.name === 'ImportStatement').flatMap(s => imported(s.node, code).map(i => i.name ? 'from ' + i.module + ' import ' + i.name : 'import ' + i.module))
    return { ...base, name, code, args: [], needs: [], platform: boardOf(lines, here), ...Object.keys(used).length ? { modules: used } : {} }
  }
  const taken = takeFunction(code, source)
  const used = usedModules([...taken.needs.map(n => n.code), taken.code].join('\n'), modules)
  const item: LibraryItem = { ...base, name: source, ...taken, platform: boardOf(taken.needs.filter(n => n.kind === 'import').map(n => n.code), here), ...Object.keys(used).length ? { modules: used } : {} }
  return name === source ? item : renamed(item, name)
}

/** Modules of a library that the program really imports, directly or through one another. */
export function usedModules(code: string, modules: Modules = {}): Modules {
  const found: Modules = {}
  const visit = (text: string) => {
    for (const name of importedModules(text)) if (Object.hasOwn(modules, name) && !Object.hasOwn(found, name)) { found[name] = modules[name]; visit(modules[name]) }
  }
  if (Object.keys(modules).length) visit(code)
  return found
}
export const fits = (item: LibraryItem, here = platform()) => !item.platform || item.platform === here
export const moduleOf = (item: LibraryItem): Modules => ({ ...item.modules, ...item.kind === 'program' ? { [item.name]: asModule(item.code, item.name) } : {} })
/** Adds the programs of the library that the code has just imported. The copy in the project stays as it is. */
export function attached(code: string, modules: Modules | undefined, library: Library, here = platform()): Modules | undefined {
  if (!/\bimport\b/.test(code) || !library.items.length) return modules
  let next = modules
  for (const name of importedModules(code)) {
    if (next && Object.hasOwn(next, name)) continue
    const item = library.items.find(x => x.kind === 'program' && x.name === name && fits(x, here))
    if (item) next = { ...moduleOf(item), ...next }
  }
  return next
}
export const withModules = (code: string, modules: Modules) => [...Object.values(modules), code].join('\n')
/** Modules from a project file, which may come from anybody. */
export function readModules(data: unknown): Modules | undefined {
  if (data == null) return
  const entries = typeof data === 'object' && !Array.isArray(data) ? Object.entries(data as object) : null
  if (!entries || entries.length > 60 || entries.some(([name, code]) => !goodModule(name) || typeof code !== 'string')) throw Error('Projekt obsahuje neplatný program z knihovny.')
  return entries.length ? Object.fromEntries(entries) : undefined
}

// What the blocks need to know about modules: which functions they offer.
type Offer = { functions: Map<string, string[]> }
let offered = new Map<string, Offer>(), last: unknown[] = []
const parsed = new Map<string, Offer>()
function offerOf(code: string): Offer {
  let offer = parsed.get(code)
  if (!offer) {
    if (parsed.size > 200) parsed.clear()
    parsed.set(code, offer = { functions: new Map(ownFunctions(code).map(f => [f.name, f.args])) })
  }
  return offer
}
/** The open project and the library together, the copy in the project first. */
export function setModules(modules: Modules | undefined, library: Library) {
  const now = [modules, library, platform()]
  if (now.every((x, i) => x === last[i])) return
  last = now
  const all: Modules = {}
  ready = library.items.filter(item => fits(item) && !item.args.length)
  for (const item of library.items) if (item.kind === 'program' && fits(item)) Object.assign(all, moduleOf(item))
  Object.assign(all, modules)
  offered = new Map(Object.entries(all).map(([name, code]) => [name, offerOf(code)]))
}
// Items that can be started by their name alone, without filling in any arguments.
let ready: LibraryItem[] = []
export const readyItem = (name: string) => ready.find(item => item.name === name)
export const readyNames = () => ready.map(item => item.name)
export const libraryModules = () => [...offered.keys()]
export const libraryFunctions = (module: string) => offered.get(module)?.functions

/** A saved program as an ordinary function, so that it can stand among the functions of another program. */
export function asFunction(item: LibraryItem): LibraryItem {
  if (item.kind === 'function') return item
  const taken = takeFunction(asModule(item.code, item.name), item.name), rows = taken.code.split('\n')
  // The closing pass only matters for a program without commands. Under an endless loop it could never run.
  if (rows.at(-1) === '    pass' && rows.slice(1, -1).some(row => row.trim() && !/^\s*(#|global\b)/.test(row))) rows.pop()
  return { ...item, kind: 'function', ...taken, code: rows.join('\n') }
}
// Pieces of a function that the program does not have yet.
export function missingPieces(item: LibraryItem, code: string) {
  const all = statements(code), have = new Set(all.flatMap(s => s.names))
  const fresh = item.needs.filter(piece => !piece.names.some(name => name !== '*' && have.has(name)) && !(piece.names[0] === '*' && code.includes(piece.code)))
  const shared = item.needs.filter(piece => piece.kind !== 'import' && !fresh.includes(piece)).flatMap(piece => piece.names)
  // The program already has a function of the same name that does something else.
  const clash = item.needs.filter(piece => piece.kind === 'function' && !fresh.includes(piece) &&
    !all.some(s => s.names.includes(piece.names[0]) && s.text === piece.code)).flatMap(piece => piece.names)
  const own = all.find(s => s.names.includes(item.name))
  return { fresh, shared, clash, own: own && { same: own.text === item.code, isFunction: own.node.name === 'FunctionDefinition' } }
}
/** What appeared in the program, so that the student checks the pins. */
export function addedText(item: LibraryItem, fresh: Piece[], shared: string[]) {
  const names = fresh.filter(p => p.kind !== 'import').flatMap(p => p.names)
  return 'Funkce ' + item.name + ' je vložená.' + (names.length ? ' S ní přibylo: ' + names.join(', ') + '.' : '')
    + (fresh.some(p => p.kind === 'value' && /\b[A-Z]\w*\(/.test(p.code)) ? ' Zkontroluj čísla vývodů.' : '')
    + (shared.length ? ' Z programu použije: ' + shared.join(', ') + '.' : '')
}
/** Puts an item into the text of a program, for work without blocks. */
export function placeInCode(item: LibraryItem, code: string) {
  const { fresh, shared, own } = item.kind === 'function' ? missingPieces(item, code) : { fresh: [], shared: [], own: statements(code).find(s => s.names.includes(item.name)) && { same: importedModules(code).has(item.name), isFunction: false } }
  if (own) throw Error(own.same ? item.name + ' už v programu je.' : 'Název ' + item.name + ' už v programu patří něčemu jinému.')
  const imports = item.kind === 'program' ? ['from ' + item.name + ' import ' + item.name] : fresh.filter(p => p.kind === 'import').map(p => p.code)
  const parts = item.kind === 'program' ? [] : [...fresh.filter(p => p.kind !== 'import').map(p => p.code), item.code]
  const all = statements(code), rows = code.split('\n')
  let row = 0
  for (const s of all) { if (s.node.name !== 'ImportStatement') break; row = code.slice(0, s.to).split('\n').length }
  const next = [...imports, ...rows.slice(0, row), ...parts, ...rows.slice(row)].join('\n').trim()
  return { code: next, text: item.kind === 'program' ? 'Program ' + item.name + ' je připravený. Spustíš ho příkazem ' + item.name + '().' : addedText(item, fresh, shared) }
}

export const emptyLibrary: Library = { categories: [], items: [] }
/** Checks a library from the browser or from a file. */
export function parseLibrary(text: string): Library {
  const data = JSON.parse(text)
  if (data?.format !== 1 || data.type !== 'library' || !Array.isArray(data.items) || !Array.isArray(data.categories)) throw Error('Tohle není soubor s Mojí knihovnou.')
  const strings = (x: unknown): x is string[] => Array.isArray(x) && x.every(v => typeof v === 'string')
  const items = data.items.map((x: any): LibraryItem => {
    if (!['function', 'program'].includes(x?.kind) || typeof x.name !== 'string' || typeof x.code !== 'string' || nameProblem(x.name, x.kind) ||
      x.platform != null && !['pico', 'picar'].includes(x.platform) || !strings(x.args ?? []) ||
      !Array.isArray(x.needs ?? []) || (x.needs ?? []).some((n: any) => !['import', 'value', 'function'].includes(n?.kind) || !strings(n.names) || typeof n.code !== 'string'))
      throw Error('Soubor s knihovnou je poškozený.')
    const modules = readModules(x.modules)
    return { id: typeof x.id === 'string' && x.id ? x.id : crypto.randomUUID(), kind: x.kind, name: x.name, category: typeof x.category === 'string' ? x.category.trim().slice(0, 40) : '', code: x.code,
      args: x.args ?? [], needs: x.needs ?? [], ...x.platform ? { platform: x.platform } : {}, ...x.value ? { value: true } : {}, ...modules ? { modules } : {} }
  })
  const categories = [...data.categories, ...items.map((x: LibraryItem) => x.category)].filter((x): x is string => typeof x === 'string').map(x => x.trim().slice(0, 40)).filter(Boolean)
  return { categories: [...new Set(categories)], items }
}
export const libraryText = (library: Library) => JSON.stringify({ format: 1, type: 'library', ...library }, null, 2)
export function readLibrary(): Library {
  try { return parseLibrary(localStorage.getItem(storageKey) || '') } catch { return emptyLibrary }
}
export function storeLibrary(library: Library) {
  try { localStorage.setItem(storageKey, libraryText(library)); return true } catch { return false }
}
export const libraryChanged = (event: StorageEvent) => event.key === storageKey || event.key === null
/** The same name on the same board can be there only once. */
export const rival = (library: Library, item: LibraryItem) => library.items.find(x => x.id !== item.id && x.name === item.name && (!x.platform || !item.platform || x.platform === item.platform))
export function put(library: Library, item: LibraryItem): Library {
  const old = rival(library, item)
  const items = old ? library.items.map(x => x === old ? { ...item, id: old.id } : x) : library.items.some(x => x.id === item.id) ? library.items.map(x => x.id === item.id ? item : x) : [...library.items, item]
  return { categories: item.category && !library.categories.includes(item.category) ? [...library.categories, item.category] : library.categories, items }
}

/** Endless loops in a module must let the simulation breathe. The numbers of lines stay the same. */
export function breathing(code: string) {
  const spots: [number, string][] = []
  parser.parse(code).iterate({ enter(n) {
    if (n.name !== 'WhileStatement') return
    const test = n.node.firstChild?.nextSibling, body = n.node.getChild('Body')
    if (test && body) spots.push([test.from, '_pie_tick() or ('], [body.from, ')'])
  } })
  return spots.sort((a, b) => b[0] - a[0]).reduce((text, [at, s]) => text.slice(0, at) + s + text.slice(at), code)
}
/** One file for a Raspberry Pi: modules travel in front of the first import, so that no line moves. */
export function bundled(code: string, modules: Modules) {
  const names = Object.keys(modules)
  if (!names.length) return code
  let at = -1
  parser.parse(code).iterate({ enter(n) {
    if (at < 0 && n.name === 'ImportStatement' && imported(n.node, code).some(item => names.includes(item.module))) at = n.from
  } })
  if (at < 0) return code
  const loader = `import sys, importlib.util
class Shelf:
    def find_spec(self, name, path=None, target=None):
        if name in files:
            return importlib.util.spec_from_loader(name, self)
    def create_module(self, spec):
        return None
    def get_source(self, name):
        return files[name]
    def exec_module(self, module):
        name = module.__name__
        exec(compile(files[name], name + '.py', 'exec'), module.__dict__)
sys.meta_path.insert(0, Shelf())`
  return code.slice(0, at) + 'exec(' + JSON.stringify(loader) + ', {"files": ' + JSON.stringify(modules) + '}); ' + code.slice(at)
}
