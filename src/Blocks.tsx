import * as B from 'blockly/core'
import * as cs from 'blockly/msg/cs'
import { useEffect, useRef, useState } from 'react'
import { defs, groups } from './python'
import { initBlocks, palette, codeOf, kind, adjustField } from './values'
import { compile, join, links, captions, paint, refreshNames, restore, type Port } from './flow'
B.setLocale(cs as any)
initBlocks()
type Tools = { open: (s: string, q: string) => void; connect: (p: Port) => void; cancel: () => void }
export function Blocks({ project, change, select, line, version, visible }) {
  const host = useRef<HTMLDivElement>(null),
    workspace = useRef<B.WorkspaceSvg | null>(null)
  const [group, setGroup] = useState(''),
    [query, setQuery] = useState('')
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
    const resize = new ResizeObserver(() => B.svgResize(w))
    resize.observe(host.current)
    const { main, mapping: initial } = (() => {
      B.Events.disable()
      try {
        return restore(w, project)
      } finally {
        B.Events.enable()
      }
    })()
    mapping.current = initial
    const layer = document.createElementNS('http://www.w3.org/2000/svg', 'g')
    layer.style.pointerEvents = 'none'
    layer.classList.add('flowLinks')
    w.getCanvas().append(layer)
    let current: B.BlockSvg | null = null,
      source: { from: B.BlockSvg; port: Port } | null = null
    let frame = 0,
      live = true
    function draw() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (live) paint(w, layer)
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
      if (port === 'next') {
        while (from.getNextBlock()) from = from.getNextBlock()!
      }
      if (links(from)[port]) {
        join(w, from, port, null)
        clear()
        generate()
        return
      }
      if (port === 'yes' && from.getInputTargetBlock('body')) {
        report('Větev Ano má vložené příkazy. Nejprve je odpoj.')
        return
      }
      source = { from, port }
      waiting(true)
      report('Vyber začátek volné skupiny · ' + captions[port])
    }
    function configure(b: B.BlockSvg) {
      if (b.outputConnection) return
      b.customContextMenu = (opts) => {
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
        fly.show(blocks)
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
      if (w.isDragging()) {
        draw()
        return
      }
      const b = w.getBlockById(e.blockId)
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
        {Object.entries(groups).map(([g, color]) => (
          <button
            key={g}
            className={group === g ? 'chosen' : ''}
            onClick={() => tools.current?.open(group === g ? '' : g, '')}
          >
            <i style={{ background: color }} />
            {g}
          </button>
        ))}
      </div>
      <div className="blockStage">
        <div className="flowBar">
          {notice ? (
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
                  ? 'Doplň pole'
                  : detached
                    ? 'Mimo main · ' + detached
                    : 'Přetáhni blok pod main'}
              </small>
            </>
          )}
        </div>
        <div className={'canvas' + (pending ? ' linking' : '')} ref={host} />
      </div>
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
  )
}
