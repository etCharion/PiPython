import { StateEffect, StateField } from '@codemirror/state'
import { gutter, GutterMarker, Decoration, type DecorationSet } from '@codemirror/view'
import { useEffect, useMemo, useRef, useState } from 'react'
import { EditorView, basicSetup } from 'codemirror'
import { python } from '@codemirror/lang-python'
import { autocompletion } from '@codemirror/autocomplete'
import { linter } from '@codemirror/lint'
import { defs, inspect, render } from './python'
import {wikiBlocks} from './wikiBlocks'
import {wikiText} from './wikiText'
import {WikiPreview} from './WikiPreview'
import { PartArt } from './PartArt'
import { registry } from './registry'
import { purpose } from './partPurpose'
import { WiringGuide } from './WiringGuide'
import './wiki.css'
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
const principles = [
  ['Jak číst bloky a Python', 'Importy → Komponenty → Proměnné → Funkce → main',
    '**Import** zpřístupní příkaz z knihovny. Potom pojmenuj součástky a připrav hodnoty. Definici funkce si program zapamatuje a její tělo provede až při zavolání. V `main` postupuje po spojených blocích. Volné bloky vynechá. V režimu **Vedle sebe** klikni na blok a porovnej ho s řádkem Pythonu.'],
  ['Vstupy bloků a proměnné', 'pocet = 2\npocet = pocet + 1\nprint(pocet)',
    'Do bílého políčka vlož **hodnotu** nebo **výraz**, který ji spočítá. Při **přiřazení** se nejdřív vyhodnotí pravá strana. Z původní dvojky tak vznikne trojka a uloží se pod stejné jméno. Výpis najdeš v Terminálu.'],
  ['Podmínka a větve Ano a Ne', 'if teplota > 25:\n    print("Teplo")\nelse:\n    print("Chladněji")',
    'Předem nastav proměnnou `teplota`. Je větší než 25? Při 26 se provede první větev, při 25 druhá. Pro zahrnutí hranice použij `>=`. **Odsazení** v Pythonu odpovídá blokům uvnitř větve.'],
  ['Smyčky a krokování', 'for i in range(3):\n    print(i)\nprint("Hotovo")',
    'S jedním argumentem počítá `range` od nuly a končí před zadanou mezí. Vytisknou se čísla 0, 1, 2 a až potom jednou Hotovo. Použij **Krok** a sleduj panel Proměnné. Smyčka `while` zkouší podmínku před každým průchodem.'],
  ['N-tice, seznam a slovník', 'ton = (440, 500)\nmelodie = [ton]\nmelodie.append((660, 250))\nprint(melodie[0][1])\nbarvy = {"červená": (255, 0, 0)}\nprint(barvy["červená"])',
    'Pro jeden tón zvol **n-tici**. Frekvence a délka mají dané pořadí. V **seznamu** můžeš tóny přidávat, měnit i odebírat. Výraz `melodie[0][1]` vybere první tón a v něm druhou hodnotu, tedy 500. Ve **slovníku** vybíráš podle klíče, třeba podle názvu barvy.'],
  ['Funkce a návratová hodnota', 'def dvakrat(x):\n    return x * 2\nprint(dvakrat(4))',
    '**Definice** pojmenuje postup. Voláním předáš čtyřku do parametru x. Příkaz `return` vrátí osmičku volajícímu. Proto můžeš volání jako hodnotu zasunout do vstupu bloku pro výpis.'],
  ['GPIO, zem a napětí', 'GP4 → rezistor 330 Ω → LED → GND',
    'GP4 je programovatelné připojení Pica. V kódu použij 4, na desce najdi fyzický vývod 6. GND je společný bod pro měření napětí a návrat proudu. Před zapojováním odpoj napájení. Na GPIO Pica nepřiváděj 5 V.'],
  ['Digitální vstup a výstup', 'from machine import Pin\nt = Pin(2, Pin.IN, Pin.PULL_UP)\nled = Pin(4, Pin.OUT)\nled.value(1 - t.value())',
    '**Tlačítko** mezi GP2 a GND při stisku vrátí 0, protože vstup je přitažený k napájení jen přes odpor. Výraz `1 - 0` dá 1 a výstup rozsvítí LED zapojenou přes rezistor proti zemi. Pro průběžnou reakci opakuj poslední řádek ve smyčce.'],
  ['Analogové měření ADC a střída PWM', 'from machine import ADC, PWM, Pin\nknoflik = ADC(Pin(26))\nsvetlo = PWM(Pin(4), freq=1000)\nsvetlo.duty_u16(knoflik.read_u16())',
    'ADC převede napětí z potenciometru na číslo od 0 do 65535. PWM používá stejnou stupnici pro podíl času, kdy je výstup zapnutý. Při 32768 svítí LED asi polovinu každé periody. Pro živé řízení opakuj poslední řádek.'],
  ['Sběrnice I²C a adresy', 'from machine import I2C, Pin\nbus = I2C(0, sda=Pin(4), scl=Pin(5))\nprint(bus.scan())',
    '**SDA** přenáší data a **SCL** udává rytmus. Na stejných dvou vodičích může být více modulů s různými adresami. Metoda `scan()` vrátí seznam adres zařízení, která odpověděla. Výpis 60 odpovídá šestnáctkovému zápisu `0x3C`.'],
]

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const parts = Object.values(registry).sort((a,b) => a.title.localeCompare(b.title, 'cs'))
const sections = ['Vše', 'Principy', 'Součástky', 'Bloky a příkazy']

function WikiText({text}:{text:string}){
  return <p>{text.split(/(`[^`]+`|\*\*[^*]+\*\*|\b(?:LED|PWM|ADC|GPIO|GP\d+|GND|SDA|SCL|VCC|I²C|RGB|USB|PULL_UP|PULL_DOWN)\b|\b\w+\(\))/g)
    .map((s,i)=>i%2===0?s:s.startsWith('**')?<strong key={i}>{s.slice(2,-2)}</strong>
      :s.startsWith('`')||s.endsWith('()')?<code key={i}>{s.replaceAll('`','')}</code>
      :<strong key={i}>{s}</strong>)}</p>
}

export function Help({ insert,source }) {
  const entries=useMemo(()=>wikiBlocks(),[])
  const [selected,select]=useState('')
  const [category,filter]=useState('')
  const [q, set] = useState('')
  const [section, choose] = useState('Vše')
  const [guide, showGuide] = useState('')
  const words = norm(q.trim()).split(/\s+/)
  function matches(category: string, ...content: string[]) {
    if (section !== 'Vše' && section !== category) return false
    const text = norm(content.join(' '))
    return words.every(word => text.includes(word))
  }
  const basics = principles.filter(entry => matches('Principy', ...entry))
  const components = parts.filter(p => matches('Součástky', p.title, p.desc, p.category, purpose[p.id], p.imports, ...p.pins))
    .sort((a,b)=>Number(norm(b.title).includes(norm(q.trim())))-Number(norm(a.title).includes(norm(q.trim()))))
  const rank=(title:string)=>norm(title).startsWith(norm(q.trim()))?0:norm(title).includes(norm(q.trim()))?1:2
  const commands = entries.filter(e=>(!category||category===e.group)&&matches('Bloky a příkazy',e.title,e.group,e.search,wikiText(e.textKey)))
    .sort((a,b)=>rank(a.title)-rank(b.title))
  return (
    <div className="help wiki">
      <h2>Projektová wiki</h2>
      <input type="search" aria-label="Hledat ve wiki" placeholder="Hledej třeba LED, pauza, PWM…" value={q} onChange={(e) => set(e.target.value)} />
      <div className="wikiFilters">
        {sections.map(label => <button key={label} aria-pressed={section===label} onClick={()=>{choose(label);filter('')}}>{label}</button>)}
      </div>
      {section==='Bloky a příkazy'&&<select aria-label="Skupina bloků ve wiki" value={category} onChange={e=>filter(e.target.value)}>
        <option value="">Všechny skupiny bloků</option>
        {[...new Set(entries.map(e=>e.group))].map(group=><option key={group}>{group}</option>)}
      </select>}
      {!basics.length && !components.length && !commands.length && <p role="status">Nic jsme nenašli. Zkus kratší výraz nebo vyber Vše.</p>}
      {!!basics.length && <h3>Principy</h3>}
      {basics.map(([title, code, explanation]) => <details key={title}>
        <summary>{title}</summary>
        <WikiText text={explanation}/><pre>{code}</pre>
      </details>)}
      {!!components.length && <h3>Součástky · {components.length}</h3>}
      {components.map(p => <details key={p.id}>
        <summary><span className="wikiPart">
          {p.id!=='board' && <PartArt type={p.id}/>}
          <span>{p.title}<small>{p.desc}</small></span>
        </span></summary>
        <WikiText text={purpose[p.id]}/>
        <button onClick={()=>showGuide(p.id)}>Zapojení a importy</button>
      </details>)}
      {guide && <WiringGuide type={guide} close={()=>showGuide('')}/>}
      {!!commands.length && <>
      <h3>Bloky a příkazy · {commands.length}</h3>
      <div className="legend">
        {Object.entries(roleNames).map(([k, v]) => (
          <span className={'role-' + k} key={k}>
            {v}
          </span>
        ))}
      </div>
      {commands.map(entry => (
          <article key={entry.key} data-wiki={entry.id}>
            <small>{entry.group} · {entry.output?'Hodnota do políčka':'Příkaz'}</small>
            <h4>{entry.title}</h4>
            {entry.help&&entry.id!=='tuple'&&<WikiText text={entry.help}/>}
            <WikiText text={wikiText(entry.textKey)}/>
            {entry.textKey==='tuple'&&<WikiText text="**Při skládání** určíš tlačítkem + počet prvků. **Za běhu** přečteš první hodnotu přes `ton[0]` a druhou přes `ton[1]`. Číslování začíná nulou."/>}
            {selected!==entry.key&&!entry.output&&defs[entry.id]&&entry.textKey!=='wifi_config'&&entry.id!=='wifi_connect'&&<ExampleCode id={entry.id} d={defs[entry.id]}/>}
            <button className="tryBlock" aria-expanded={selected===entry.key} onClick={()=>select(selected===entry.key?'':entry.key)}>
              {selected===entry.key?'Skrýt blok':'Vyzkoušet blok'}
            </button>
            {selected===entry.key&&<>
              <p className="wikiTip">Změny v ukázce jsou oddělené od projektu. {entry.output?'Pro ukázku je hodnota ve výpisu.':''}
                {['tuple','list','dict','print','range','for','if','try','while','import'].includes(entry.id)&&' Tlačítkem + blok rozšíříš. Pravým kliknutím otevřeš nabídku pro odebrání.'}
              </p>
              <WikiPreview entry={entry} source={source} insert={insert}/>
              {entry.related.map(id=><WikiText key={id} text={wikiText(id)}/>)}
            </>}
          </article>
        ))}
      </>}
    </div>
  )
}
