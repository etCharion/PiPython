import { StateEffect, StateField } from '@codemirror/state'
import { gutter, GutterMarker, Decoration, type DecorationSet } from '@codemirror/view'
import { useEffect, useRef, useState } from 'react'
import { EditorView, basicSetup } from 'codemirror'
import { python } from '@codemirror/lang-python'
import { autocompletion } from '@codemirror/autocomplete'
import { linter } from '@codemirror/lint'
import { defs, inspect, render } from './python'
const markExecution = StateEffect.define<number>()
const executionLine = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(value,tr) {
    for (const effect of tr.effects) if (effect.is(markExecution)) {
      const n = effect.value
      return n > 0 && n <= tr.state.doc.lines
        ? Decoration.set([Decoration.line({class:'executingLine'}).range(tr.state.doc.line(n).from)])
        : Decoration.none
    }
    return tr.docChanged ? Decoration.none : value
  },
  provide: field => EditorView.decorations.from(field),
})
class StopMarker extends GutterMarker {
  toDOM() {
    const dot = document.createElement('span')
    dot.textContent = '●'
    dot.title = 'Odebrat bod zastavení'
    return dot
  }
}
const stopMarker = new StopMarker()
const updateStops = StateEffect.define<number[]>()
const stopLines = StateField.define<number[]>({
  create:()=>[],
  update(prev,tr) {
    for(const effect of tr.effects) if(effect.is(updateStops))return effect.value
    return tr.docChanged ? [] : prev
  },
})
export function Editor({ code, change, focus, execution, locate, follow, stops, toggleStop }) {
  const host = useRef<HTMLDivElement>(null),
    view = useRef<EditorView | null>(null),
    external = useRef(false),
    latest = useRef(change)
  latest.current = change
  const stopAction = useRef(toggleStop)
  stopAction.current = toggleStop
  useEffect(() => {
    const v = (view.current = new EditorView({
      doc: code,
      parent: host.current!,
      extensions: [
        stopLines,
        gutter({
          class: 'stopGutter',
          renderEmptyElements:true,
          lineMarker:(v,line)=>v.state.field(stopLines).includes(v.state.doc.lineAt(line.from).number) ? stopMarker : null,
          lineMarkerChange: u=>u.startState.field(stopLines)!==u.state.field(stopLines),
          domEventHandlers:{
            mousedown(v,line,e) {
              if((e as MouseEvent).button!==0)return false
              const n = v.state.doc.lineAt(line.from).number
              if(inspect(v.state.doc.toString()).starts.has(n))stopAction.current(n)
              return true
            },
          },
        }),
        basicSetup, executionLine,
        python(),
        EditorView.lineWrapping,
        EditorView.updateListener.of((u) => {
          if (u.docChanged && !external.current) latest.current(u.state.doc.toString())
        }),
        linter((v) =>
          inspect(v.state.doc.toString())
            .errors.slice(0, 10)
            .map((i) => {
              const l = v.state.doc.line(i)
              return { from: l.from, to: l.to, severity: 'error', message: 'Zkontroluj syntaxi a odsazení.' }
            }),
        ),
        autocompletion({
          override: [
            (ctx) => {
              const word = ctx.matchBefore(/[\w.]*/)
              if (!word || (!ctx.explicit && !word.text)) return null
              const s = ctx.state.doc.toString(),
                labels = Object.values(defs).map((d) => render(d))
              for (const m of s.matchAll(/^\s*(\w+)\s*=\s*(\w+)?/gm)) {
                const n = m[1]
                labels.push(n)
                const methods = {
                  Pin: 'on() off() value() toggle()',
                  PWM: 'freq(440) duty_u16(32768) deinit()',
                  ADC: 'read_u16()',
                  TM1637: 'number(0) show("") brightness(5)',
                }[m[2]]
                if (methods) labels.push(...methods.split(' ').map((x) => n + '.' + x))
              }
              return { from: word.from, options: [...new Set(labels)].map((label) => ({ label })) }
            },
          ],
        }),
      ],
    }))
    return () => v.destroy()
  }, [])
  useEffect(() => {
    const v = view.current!
    if (v.state.doc.toString() !== code) {
      external.current = true
      v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: code } })
      external.current = false
    }
  }, [code])
  useEffect(() => {
    const v = view.current!
    if (focus?.line && focus.line <= v.state.doc.lines) {
      const l = v.state.doc.line(focus.line)
      v.dispatch({ selection: { anchor: l.from, head: l.to }, scrollIntoView: true })
    }
  }, [focus])
  useEffect(()=>{view.current?.dispatch({effects:updateStops.of(stops || [])})},[stops])
  const lastJump = useRef(locate)
  useEffect(() => {
    const v = view.current!
    const effects: StateEffect<any>[] = [markExecution.of(execution)]
    if (execution && execution <= v.state.doc.lines && (follow || lastJump.current !== locate))
      effects.push(EditorView.scrollIntoView(v.state.doc.line(execution).from,{y:'nearest'}))
    lastJump.current = locate
    v.dispatch({effects})
  },[execution,locate,follow])
  return <div className="editor" ref={host} />
}
const roleNames = {
  literal: 'Přesný zápis',
  name: 'Vlastní název',
  value: 'Měnitelná hodnota',
  optional: 'Volitelná část',
}
function ExampleCode({ id, d }) {
  const bits = d.pattern.split('@')
  const tokens = (s: string, k: string, key: string) => (
    <span className={'role-' + k} key={key} title={roleNames[k]}>
      {s}
    </span>
  )
  const args = d.defaults.map((v: string, i: number) => {
    let role = 'value'
    if (
      (!i &&
        [
          'led',
          'button',
          'adc',
          'tm',
          'pwm',
          'on',
          'off',
          'toggle',
          'read',
          'write',
          'analog',
          'duty',
          'freq',
          'def',
          'set',
          'increase',
          'list',
          'dict',
          'tuple',
          'range',
          'for',
          'global',
          'ticks',
          'diff',
          'map',
          'rand',
          'call',
        ].includes(id)) ||
      (!i && id.startsWith('tm_')) ||
      (i === 1 && ['read', 'analog', 'diff'].includes(id))
    )
      role = 'name'
    if (['import', 'module'].includes(id)) role = 'literal'
    if (i === 1 && ['def', 'call'].includes(id)) {
      v = 'parametr'
      role = 'optional'
    }
    if (id === 'button' && i === 2) {
      bits[2] = bits[2].slice(0, -2)
      v = ', ' + v
      role = 'optional'
    }
    if (id === 'tm_scroll' && i === 1)
      return (
        <span key={i}>
          {tokens('"PICO"', 'value', 'str')}
          {tokens(', delay=250', 'optional', 'delay')}
        </span>
      )
    return tokens(v, role, 'a' + i)
  })
  return (
    <pre>
      {bits.map((s, i) => (
        <span key={i}>
          {tokens(s, 'literal', 's')}
          {args[i]}
        </span>
      ))}
    </pre>
  )
}
export function Help({ insert }) {
  const [q, set] = useState('')
  const norm = (x: string) =>
    x
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
  return (
    <div className="help">
      <input placeholder="Hledej příkaz, např. pauza" value={q} onChange={(e) => set(e.target.value)} />
      <div className="legend">
        {Object.entries(roleNames).map(([k, v]) => (
          <span className={'role-' + k} key={k}>
            {v}
          </span>
        ))}
      </div>
      {Object.entries(defs)
        .filter(([id, d]) => !['legacyWifi','module'].includes(id) && norm(d.title + d.group + d.pattern + d.help).includes(norm(q)))
        .map(([id, d]) => (
          <article key={id}>
            <small>{d.group}</small>
            <ExampleCode id={id} d={d} />
            {d.help}
            <p />
            <button onClick={() => insert(render(d) + (d.body ? '\n    pass' : ''))}>
              ＋ Vložit do programu
            </button>
          </article>
        ))}
    </div>
  )
}
