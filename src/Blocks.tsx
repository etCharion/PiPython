import { regions } from './regions'
import * as B from 'blockly/core'
import * as cs from 'blockly/msg/cs'
import { useEffect, useRef, useState } from 'react'
import { methods, sensors } from './sensors'
import { defs, imports, matchLine } from './python'
import { state, categories, initBlocks, palette, codeOf, kind, adjustField } from './values'
import { compile, join, links, captions, paint, refreshNames, restore, type Port } from './flow'
import { removalOptions, restoreSlots, updateArguments } from './shapes'
B.setLocale(cs as any)
initBlocks()
type Tools = { open: (s: string, q: string) => void; connect: (p: Port) => void; cancel: () => void }
export function Blocks({ project, change, select, line, version, visible }) {
  const host = useRef<HTMLDivElement>(null),
    workspace = useRef<B.WorkspaceSvg | null>(null)
  const [group, setGroup] = useState(''),
    [query, setQuery] = useState('')
  const [hint, setHint] = useState('')
  const [issues, setIssues] = useState<string[]>([])
  const [notice, report] = useState(''),
    [detached, count] = useState(0),
    [chosen, pick] = useState<B.BlockSvg | null>(null)
  const [pending, waiting] = useState(false),
    tools = useRef<Tools | null>(null)
  const mapping = useRef<Record<number, string>>({})
  const latest = useRef({ change, select })
  latest.current = { change, select }
  useEffect(() => {
    if (!visible || !host.current) return
    const w = B.inject(host.current, {
      renderer: 'zelos',
      sounds: false,
      trashcan: true,
      media: './media/',
      toolbox: { kind: 'categoryToolbox', contents: [{ kind: 'category', name: 'Bloky', contents: [] }] },
      move: { drag: true, wheel: true, scrollbars: true },
      zoom: { controls: false, wheel: false, startScale: 0.74, minScale: 0.32, maxScale: 1.55 },
      grid: { spacing: 22, length: 2, colour: '#d9c9b8', snap: false },
    })
    workspace.current = w
    const fly = w.getFlyout()!
    fly.autoClose = true
    w.getCanvas().classList.add('pieCanvas')
    const resize = new ResizeObserver(() => { B.svgResize(w); draw() })
    resize.observe(host.current)
    const { main, mapping: initial } = (() => {
      B.Events.disable()
      try {
        return restore(w, project)
      } finally {
        B.Events.enable()
      }
    })()
    const areas = regions(w,main)
    mapping.current = initial
    const layer = document.createElementNS('http://www.w3.org/2000/svg', 'g')
    layer.style.pointerEvents = 'none'
    layer.classList.add('flowLinks')
    w.getCanvas().append(layer)
    let current: B.BlockSvg | null = null,
      source: { from: B.BlockSvg; port: Port } | null = null
    let frame = 0,
      live = true
    let available = ''
    let needsHelp: B.Block | null = null
    const required = (b: B.Block) => {
      const id = kind(b)
      const sample = defs[b.getFieldValue('unit') || id]?.pattern || codeOf(b)
      const deps = imports(available + '\n' + sample)
      const method = (b as any).shape?.op === 'method' && (b as any).shape.name
      const sensor = methods[method || (id.startsWith('sense_') ? id.slice(6) : '')]
      if (sensor) deps.push(...imports(available + '\n' + (sensors[sensor.type]?.model || 'I2C') + '('))
      if (['on','off','toggle','write','read','analog','freq','duty','percent'].includes(id) || ['read_u16','value'].includes(method)) {
        const member = id === 'analog' || method === 'read_u16' ? 'ADC' : ['freq','duty','percent'].includes(id) ? 'PWM' : 'Pin'
        deps.push(...imports(available + '\n' + member + '('))
      }
      if ((id.startsWith('wifi_') && id !== 'wifi_station') || ['isconnected','ifconfig'].includes(method))
        deps.push(...imports(available + '\nnetwork.WLAN()'))
      if (id.startsWith('tm_') && !/from tm1637 import .*TM1637/.test(available)) deps.push('from tm1637 import TM1637')
      return deps.join(' · ')
    }
    function draw() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (live) {
          w.getCanvas().append(layer)
          areas.draw()
          paint(w, layer, connect)
        }
      })
    }
    function clear() {
      source = null
      waiting(false)
      report('')
    }
    function close() {
      fly.hide()
      setGroup('')
      setQuery('')
    }
    function mark(b: B.BlockSvg | null) {
      current = b
      pick(b)
      if (!b) {
        latest.current.select(undefined)
        return
      }
      const top = b.outputConnection ? b.getSurroundParent() || b : b
      const n = Number(Object.keys(mapping.current).find((k) => mapping.current[k] === top.id))
      latest.current.select({ id: kind(b), code: codeOf(b), line: n })
    }
    function generate(save = true) {
      if (save)
        for (const b of w.getAllBlocks(false)) {
          if (!b.data) continue
          const targets = links(b)
          for (const k of Object.keys(targets) as Port[]) {
            const dest = w.getBlockById(targets[k]!)
            const occupied =
              k === 'next'
                ? b.getNextBlock()
                : k === 'yes'
                  ? b.getInputTargetBlock('body')
                  : ['else', 'elif'].includes(b.getNextBlock()?.type.slice(3) || '')
            if (!dest || dest.getParent() || occupied) join(w, b, k, null)
          }
        }
      const result = compile(w, main)
      available = result.code.split('\n').filter(line => /^(from |import )/.test(line)).join('\n')
      if (needsHelp && (needsHelp.isDisposed() || result.visited.has(needsHelp.id) || !required(needsHelp))) {
        needsHelp = null
        if (!source) report('')
      }
      setHint(result.pre.length ? 'Doplněno automaticky · ' + result.pre.join(' · ') : '')
      if (save) mapping.current = result.mapping
      setIssues(result.issues)
      count(result.disconnected)
      for (const b of w.getAllBlocks(false)) {
        if (!b.outputConnection) b.getSvgRoot().classList.toggle('outside', !result.visited.has(b.id))
      }
      refreshNames(w)
      if (save) {
        latest.current.change(result.code, {
          ...B.serialization.workspaces.save(w),
          version: 2,
          lines: result.mapping,
          spatial: result.spatial,
          issues: result.issues,
        })
        if (current && !current.isDisposed()) mark(current)
      }
      draw()
    }
    function connect(from: B.BlockSvg, port: Port) {
      close()
      if (port === 'next' && kind(from) === 'main' && !links(from).next) from = (from.getInputTargetBlock('part4') as B.BlockSvg) || from
      if (port === 'next') {
        while (from.getNextBlock()) from = from.getNextBlock()!
      }
      if (links(from)[port]) {
        join(w, from, port, null)
        clear()
        generate()
        return
      }
      if (port === 'no' && from.getInput('elseBody')) {
        report('Větev Jinak už máš v bloku. Přetáhni do ní příkazy.')
        return
      }
      if (port === 'yes' && from.getInputTargetBlock('body')) {
        report('Větev Ano má vložené příkazy. Nejprve je odpoj.')
        return
      }
      needsHelp = null
      source = { from, port }
      waiting(true)
      report('Vyber začátek volné skupiny · ' + captions[port])
    }
    function configure(b: B.BlockSvg) {
      b.customContextMenu = (opts) => {
        const help = defs[kind(b)]?.help || b.getTooltip()?.toString() || 'Přetáhni do odpovídajícího pole.'
        opts.unshift({ text: 'ⓘ  ' + help, enabled: true, callback: () => { mark(b); report(help) } })
        if (!b.isInFlyout) opts.splice(1, 0, ...removalOptions(b))
        const shape = (b as any).shape
        if (!b.isInFlyout && shape?.op === 'call') {
          const fn = refreshNames(w).get(b.getFieldValue('name'))
          if (fn?.id === 'def' && JSON.stringify(fn.args) !== JSON.stringify(shape.args)) {
            opts.splice(1, 0, {
              text: 'Aktualizovat parametry · ' + fn.name + '(' + fn.args.join(', ') + ')',
              enabled: true, callback: () => updateArguments(b, fn.args),
            })
          }
        }
        if (b.outputConnection || b.isInFlyout) return
        const list: Port[] = kind(b) === 'if' ? ['next', 'yes', 'no'] : ['next']
        for (const port of list)
          opts.push({
            text: (links(b)[port] ? 'Odpojit ' : 'Propojit → ') + captions[port],
            enabled: true,
            callback: () => connect(b, port),
          })
      }
    }
    tools.current = {
      open: (g, q) => {
        if (!g && !q) {
          close()
          return
        }
        const blocks = palette(g, q, refreshNames(w))
        if (g === 'Importy knihoven') {
          for (const line of compile(w, main).pre.reverse()) {
            const { id, fields } = matchLine(line)
            blocks.unshift({kind: 'block', ...state(id, fields), gap: 12})
          }
        }
        fly.show(blocks)
        for (const b of fly.getWorkspace().getTopBlocks(false)) {
          configure(b)
          const need = required(b)
          b.getSvgRoot().classList.toggle('needsImport', !!need)
          if (need) b.setTooltip('Potřebuješ ' + need + '. ' + (defs[kind(b)]?.help || b.getTooltip() || ''))
        }
        setGroup(g)
        setQuery(q)
      },
      connect: (p) => connect(current || main, p),
      cancel: clear,
    }
    function receive(b: B.BlockSvg) {
      if (!source) return
      const msg = join(w, source.from, source.port, b)
      if (msg) {
        report(msg)
        return
      }
      clear()
      generate()
    }
    function pointer(e: PointerEvent) {
      const el = (e.target as Element).closest('.blocklyDraggable[data-id]')
      if (!el) return
      const b = w.getBlockById(el.getAttribute('data-id')!)
      if (b && source) {
        e.preventDefault()
        e.stopPropagation()
        receive(b)
      }
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        clear()
        close()
      }
    }
    const el = host.current
    el.addEventListener('pointerdown', pointer, true)
    window.addEventListener('keydown', esc)
    w.getAllBlocks(false).forEach(configure)
    w.clearUndo()
    clear()
    mark(null)
    setGroup('')
    setQuery('')
    generate(false)
    const handle = (e: any) => {
      if (!live) return
      if (e.type === B.Events.VIEWPORT_CHANGE || e.element === 'section') {
        draw()
        return
      }
      if (e.type === B.Events.SELECTED) {
        const b = w.getBlockById(e.newElementId)
        if (b && source) {
          receive(b)
          return
        }
        mark(b)
        return
      }
      if (e.type === B.Events.BLOCK_DRAG) {
        if (e.isStart) {
          close()
        } else {
          close()
          areas.drop(w.getBlockById(e.blockId))
          generate()
        }
        return
      }
      if (e.type === B.Events.CLICK && e.targetType === 'workspace') {
        close()
        return
      }
      if (
        e.isUiEvent ||
        ![B.Events.BLOCK_CHANGE, B.Events.BLOCK_MOVE, B.Events.BLOCK_CREATE, B.Events.BLOCK_DELETE].includes(
          e.type,
        )
      )
        return
      if (e.type === B.Events.BLOCK_CREATE) {
        for (const id of e.ids || []) {
          const b = w.getBlockById(id)
          if (!b) continue
          if (kind(b) === 'main' && b !== main) {
            b.setDeletable(true)
            b.dispose(false)
            continue
          }
          configure(b)
        }
      }
      if (e.type === B.Events.BLOCK_CREATE) {
        const b = w.getBlockById(e.blockId)
        const need = b && required(b)
        if (need && b) {
          needsHelp = b
          report('Potřebuješ ' + need + '. Import se doplní po zapojení příkazu nebo definice součástky.')
        }
      }
      if (w.isDragging()) {
        draw()
        return
      }
      const b = w.getBlockById(e.blockId)
      if (b && e.type === B.Events.BLOCK_CHANGE && e.element === 'mutation') restoreSlots(b)
      if (e.type === B.Events.BLOCK_CHANGE && e.element === 'field' && b && !e.isUiEvent) adjustField(b, e, w)
      if (current?.isDisposed()) mark(null)
      if (source?.from.isDisposed()) clear()
      generate()
    }
    const timer = setTimeout(() => {
      if (live) w.addChangeListener(handle)
    }, 0)
    return () => {
      live = false
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      resize.disconnect()
      el.removeEventListener('pointerdown', pointer, true)
      window.removeEventListener('keydown', esc)
      workspace.current = null
      tools.current = null
      w.dispose()
    }
  }, [visible, version])
  useEffect(() => {
    workspace.current?.highlightBlock(mapping.current[line] || null)
  }, [line])
  if (!visible) return null
  const ports: Port[] = chosen && kind(chosen) === 'if' ? ['next', 'yes', 'no'] : ['next']
  function attached(port: Port) {
    let b = chosen || workspace.current?.getBlocksByType('pi_main', false)[0]
    if (!b || b.isDisposed()) return false
    if (port === 'next' && kind(b) === 'main' && !links(b).next) b = b.getInputTargetBlock('part4') || b
    if (port === 'next') while (b.getNextBlock()) b = b.getNextBlock()!
    return !!links(b)[port]
  }
  return (
    <div className="blockPanel">
      <div className="palette">
        <input
          aria-label="Hledat blok"
          placeholder="⌕  Hledat blok"
          value={query}
          onChange={(e) => tools.current?.open('', e.target.value)}
        />
        {categories.map(([g, color]) => (
          <button
            key={g}
            className={(['Moje názvy', 'Vlastní', 'Wi-Fi', 'Displej'].includes(g) ? 'subgroup ' : '') + (group === g ? 'chosen' : '')}
            onClick={() => tools.current?.open(group === g ? '' : g, '')}
          >
            <i style={{ background: color }} />
            {g}
          </button>
        ))}
      </div>
      <div className="blockStage">
        <div className="flowBar">
          {pending ? (
            <>
              <span>{notice}</span>
              <button onClick={() => tools.current?.cancel()}>Zrušit</button>
            </>
          ) : (
            <>
              {!chosen?.outputConnection &&
                ports.map((port) => (
                  <button
                    key={port}
                    title="Spojit šipkou se samostatnou skupinou"
                    onClick={() => tools.current?.connect(port)}
                  >
                    {attached(port) ? '× Odpojit · ' : '↗ '}
                    {port === 'next' ? (chosen ? 'Pokračovat' : 'Z main') : captions[port]}
                  </button>
                ))}
              <small title={issues.join(' ')}>
                {issues.length
                  ? 'Zkontroluj bloky'
                  : detached
                    ? 'Mimo main · ' + detached
                    : 'Přetáhni blok do části programu'}
              </small>
            </>
          )}
        </div>
        {(hint || (!pending && notice)) && <div className="importHint" role="status">
          {(!pending && notice) || hint}
          {notice && !pending && <button onClick={() => report('')} aria-label="Zavřít radu">×</button>}
        </div>}
        <div className={'canvas' + (pending ? ' linking' : '')} ref={host} />
        <div className="zoom">
        {[
          ['↶', 'Zpět', () => workspace.current?.undo(false)],
          ['↷', 'Znovu', () => workspace.current?.undo(true)],
          ['−', 'Oddálit', () => workspace.current?.zoomCenter(-1)],
          ['+', 'Přiblížit', () => workspace.current?.zoomCenter(1)],
          ['⛶', 'Zobrazit vše', () => workspace.current?.zoomToFit()],
          ['☷', 'Uspořádat', () => workspace.current?.cleanUp()],
        ].map(([label, title, action]: any) => (
          <button key={label} title={title} onClick={action}>
            {label}
          </button>
        ))}
        </div>
      </div>
    </div>
  )
}
