import {Fragment} from 'react'
import {imports} from './python'
import {sections as areas} from './shapes'
import {sectionFor} from './flow'
import {glossary,principles} from './wikiBasics'
import {basics as shownBasics,generalUse,inBlocks} from './carWiki'
import {Answer,Mark,WikiLink,WikiSearch,WikiText,blockTopic} from './wikiLinks'
import {passiveMistakes} from './wikiParts'
import {choices} from './ProjectChoices'
import {carChoices} from './carProjects'
import {entryRank,normalize as norm,relevance,searchBlocks,type WikiEntry} from './wikiBlocks'
import { EditorState, Prec, StateEffect, StateField } from '@codemirror/state'
import { gutter, GutterMarker, keymap, lineNumbers, Decoration, type DecorationSet } from '@codemirror/view'
import { useEffect, useMemo, useRef, useState } from 'react'
import { EditorView, basicSetup } from 'codemirror'
import { python } from '@codemirror/lang-python'
import { indentUnit, syntaxTree } from '@codemirror/language'
import { indentWithTab } from '@codemirror/commands'
import { acceptCompletion, autocompletion, completionStatus, selectedCompletionIndex, setSelectedCompletion } from '@codemirror/autocomplete'
import { linter } from '@codemirror/lint'
import {syntaxHints} from './diagnostics'
import { defs, inspect, render, usable } from './python'
import { onCar } from './platform'
import {wikiBlocks} from './wikiBlocks'
import {wikiText} from './wikiText'
import {WikiPreview} from './WikiPreview'
import {shownGuides} from './guides'
import { PartArt } from './PartArt'
import { partInfo, partList, partPrograms, partPurpose } from './piRegistry'
import { WiringGuide } from './WiringGuide'
import {useOf} from './wikiUse'
import {BlockPicture,CodeBlocks} from './LessonBlocks'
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
// A click on the number or left of it sets a breakpoint.
const stopHandlers=(toggle:(line:number)=>void)=>({
  mousedown(v:EditorView,line:{from:number},e:Event) {
    if((e as MouseEvent).button!==0)return false
    const n = v.state.doc.lineAt(line.from).number
    if(inspect(v.state.doc.toString()).starts.has(n))toggle(n)
    return true
  },
})
// Tab takes the first offered word. Enter always ends the row unless the arrows picked one.
const takeOffer=(v:EditorView)=>{
  if(completionStatus(v.state)!=='active')return false
  if((selectedCompletionIndex(v.state)??-1)<0)v.dispatch({effects:setSelectedCompletion(0)})
  return acceptCompletion(v)
}
// A closing bracket typed on its own row uses the one that the editor has added below.
const closeBelow=(v:EditorView,from:number,to:number,text:string)=>{
  if(from!==to||!/^[)\]}]$/.test(text))return false
  const doc=v.state.doc.toString(),row=v.state.doc.lineAt(from)
  const gap=doc.slice(from).match(/^\s*\n\s*/)?.[0].length
  if(row.text.trim()||!gap||doc[from+gap]!==text)return false
  const open={')':'(',']':'[','}':'{'}[text]!
  const rest=doc.replace(/"[^"\n]*"|'[^'\n]*'|#.*/g,'')
  if(rest.split(open).length!==rest.split(text).length)return false
  const start=v.state.doc.lineAt(from+gap).from
  v.dispatch({changes:{from:row.from,to:start},selection:{anchor:from+gap+1-(start-row.from)},userEvent:'input.type'})
  return true
}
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
          domEventHandlers:stopHandlers(n=>stopAction.current(n)),
        }),
        lineNumbers({domEventHandlers:stopHandlers(n=>stopAction.current(n))}),
        // Three quotes would close twice, only single ones are paired.
        Prec.highest(EditorState.languageData.of(()=>[{closeBrackets:{brackets:['(','[','{',"'",'"']}}])),
        Prec.highest(EditorView.inputHandler.of(closeBelow)),
        basicSetup, executionLine,
        python(), indentUnit.of('    '), keymap.of([indentWithTab]),
        EditorView.lineWrapping,
        EditorView.updateListener.of((u) => {
          if (u.docChanged && !external.current) latest.current(u.state.doc.toString())
        }),
        linter((v) =>
          syntaxHints(v.state.doc.toString()).slice(0,10).map(({from,to,message})=>({
            from,to,message,severity:message.startsWith('Pro ')?'warning':'error'
          })),
        ),
        Prec.highest(keymap.of([{key:'Tab',run:takeOffer}])),
        autocompletion({
          selectOnOpen: false,
          override: [
            (ctx) => {
              const word = ctx.matchBefore(/[\w.]*/)
              if (!word || (!ctx.explicit && !word.text)) return null
              // A text or a comment is the student's own, there is nothing to offer.
              if (/String|Comment/.test(syntaxTree(ctx.state).resolveInner(ctx.pos,-1).name)) return null
              const row = ctx.state.doc.lineAt(ctx.pos)
              const starting = !row.text.slice(0,word.from-row.from).trim()
              const s = ctx.state.doc.toString(),
                labels = starting ? Object.entries(defs).filter(([id])=>usable(id)).map(([,d]) => render(d)) : []
              for (const m of s.matchAll(/^\s*(\w+)\s*=\s*(\w+)?/gm)) {
                const n = m[1]
                labels.push(n)
                const methods = (onCar() ? {
                  LED: 'on() off() toggle() blink() value', PWMLED: 'on() off() pulse() value', RGBLED: 'on() off() color', Button: 'is_pressed wait_for_press() when_pressed when_released',
                  MotionSensor: 'motion_detected wait_for_motion() when_motion', DigitalOutputDevice: 'on() off() toggle()', PWMOutputDevice: 'on() off() value', Buzzer: 'on() off() beep()',
                  TonalBuzzer: 'play(440) stop()', AngularServo: 'angle', Picarx: 'forward(30) backward(30) stop() set_dir_servo_angle(0) get_distance() get_grayscale_data()',
                  Pin: 'on() off() value()', ADC: 'read() read_voltage()', PWM: 'freq(50) pulse_width_percent(50)', Servo: 'angle(0)',
                } : {
                  Pin: 'on() off() value() toggle()',
                  PWM: 'freq(440) duty_u16(32768) deinit()',
                  ADC: 'read_u16()',
                  TM1637: 'number(0) show("") brightness(5)',
                } as Record<string, string>)[m[2]]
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
      // Only the part that differs, so that Undo leaves the cursor at the change.
      const old = v.state.doc.toString()
      let from = 0, end = old.length, stop = code.length
      while (from < end && from < stop && old[from] === code[from]) from++
      while (end > from && stop > from && old[end - 1] === code[stop - 1]) { end--; stop-- }
      v.dispatch({
        changes: { from, to: end, insert: code.slice(from, stop) },
        ...(v.hasFocus ? { selection: { anchor: stop }, scrollIntoView: true } : {}),
      })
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
const shownParts=()=>Object.values(partList()).sort((a,b)=>a.title.localeCompare(b.title,'cs'))
const allSections=['Vše','Návody','Principy','Pojmy','Součástky','Bloky a příkazy']

function Topic({id,title,children}:{id:string,title:React.ReactNode,children:React.ReactNode}){
  const [shown,toggle]=useState(false)
  return <details data-topic={id} onToggle={e=>toggle(e.currentTarget.open)}>
    <summary>{title}</summary>
    {shown&&children}
  </details>
}
// Blocks first, most students read them before Python.
function Example({code}:{code:string}){
  return <><h4 className="example">Bloky</h4><CodeBlocks code={code}/><h4 className="example">Python</h4><pre>{code}</pre></>
}
const printed=(text:string)=>[...text.matchAll(/`(print\([^`]+\))`/g)].map(m=>m[1])
const pictures=new WeakMap<WikiEntry,Parameters<typeof BlockPicture>[0]['items']>()
function picture(entry:WikiEntry){
  if(!pictures.has(entry))pictures.set(entry,[{label:'',state:entry.data}])
  return pictures.get(entry)!
}
function relatedPrinciple(entry:WikiEntry){
  const group=entry.group
  if(group==='Vstup a výpis textu')return 'p:vypis'
  if(group==='Proměnné a seznamy')return ['set','increase','decrease','multiply'].includes(entry.id)?'p:promenna':'p:kolekce'
  if(group==='Matematika')return 'p:typy'
  if(group==='Podmínky')return 'p:podminka'
  if(group==='Smyčky')return 'p:smycky'
  if(group==='Čas')return 'p:cas'
  if(group==='Funkce'||group.startsWith('Funkce › ')||group==='Proměnné a seznamy › Moje názvy')return 'p:funkce'
  if(group==='Ovládání › Wi-Fi')return 'p:wifi'
  if(group==='Importy knihoven')return 'p:knihovny'
  if(['try','catchAs','catchType'].includes(entry.id))return 'p:chyby'
  return 'p:bloky'
}
function Related({ids}:{ids:string[]}){
  return <div className="wikiRelated">{ids.map(id=><WikiLink key={id} id={id}/>)}</div>
}
function ComponentGuide({id,showGuide}:{id:string,showGuide:(id:string)=>void}){
  const p=partInfo(id), program=partPrograms()[id]
  const examples=(onCar()?carChoices:choices).filter(c=>id==='board'?c.parts.length:c.parts.includes(id))
  return <>
    <h4>K čemu slouží</h4>
    <WikiText text={partPurpose(id)}/>
    <h4>Zapojení v kostce</h4>
    <WikiText text={p.pins.map((label,i)=>label+' → '+p.ends[i]).join(' · ')}/>
    <button onClick={()=>showGuide(id)}>Zapojení a importy</button>
    <h4>V programu</h4>
    {program?<><WikiLink id={'b:'+program.make}/><Related ids={program.use.map(b=>'b:'+b)}/><Example code={program.example}/></>
      :<p>V programu se neobjeví. Je součástí fyzického zapojení.</p>}
    <h4>Typická chyba</h4>
    <WikiText text={program?.mistake||passiveMistakes[id]}/>
    <h4>Vyzkoušej ve Výuce</h4>
    {examples.length?<Related ids={examples.map(c=>'u:'+c.index)}/>:<p>Tento díl zatím nemá vlastní ukázku.</p>}
  </>
}
type Request={id:string,from:string}
export function Help({insert,source,request,back}:{insert:(s:string)=>void,source:string,request?:Request,back:()=>void}) {
  const entries=useMemo(()=>wikiBlocks(),[])
  const prerequisites=useMemo(()=>new Map(entries.map(e=>{
    const d=defs[e.id]
    const code=d?render(d):(e.id==='choice'?'choice':e.id)+'()'
    return [e.key,imports(code)]
  })),[entries])
  const sections=allSections
  const [selected,select]=useState('')
  const [category,filter]=useState('')
  const [q,set]=useState('')
  const [section,choose]=useState('Vše')
  const [guide,showGuide]=useState('')
  const [mentioned,mention]=useState('')
  const host=useRef<HTMLDivElement>(null)
  const [history,remember]=useState<{section:string,q:string,category:string,id:string,scroll:number}[]>([])
  const [target,focus]=useState<{id:string,scroll?:number}>()
  const previous=useRef<Request|undefined>(undefined)
  useEffect(()=>{
    if(!request||request===previous.current)return
    const owner=document.activeElement?.closest<HTMLDetailsElement>('details[data-topic]')
    const location={section,q,category,id:owner?.dataset.topic||target?.id||'',scroll:host.current?.scrollTop||0}
    if(previous.current||!request.from)remember(h=>[...h,location])
    previous.current=request
    choose('Vše');filter('');set('');showGuide('')
    const block=request.id.startsWith('b:')&&entries.find(e=>blockTopic(e)===request.id||e.related.includes(request.id.slice(2)))
    const first=block&&block.textKey.startsWith('sense_')?entries.find(e=>e.textKey===block.textKey):block
    focus({id:first?blockTopic(first):request.id})
  },[request])
  useEffect(()=>{
    if(!target||!host.current)return
    const node=[...host.current.querySelectorAll<HTMLDetailsElement>('details[data-topic]')].find(n=>n.dataset.topic===target.id)
    if(node){
      node.open=true
      node.querySelector('summary')?.focus({preventScroll:true})
      node.scrollIntoView({block:'start'})
    }
    if(target.scroll!==undefined)host.current.scrollTop=target.scroll
  },[target])
  function goBack(){
    const h=history.at(-1)
    if(!h){back();return}
    remember(history.slice(0,-1));choose(h.section);set(h.q);filter(h.category);focus(h)
  }
  const query=norm(q)
  // Topics about the searched word come first, mere mentions wait behind a button.
  function pick<T>(name:string,list:T[],score:(e:T)=>number){
    if(section!=='Vše'&&section!==name)return []
    return query?list.map(e=>({e,rank:score(e)})).filter(x=>x.rank<9).sort((a,b)=>a.rank-b.rank):list.map(e=>({e,rank:0}))
  }
  const foundBasics=pick('Principy',shownBasics(principles),e=>relevance(query,e.title,e.group,[generalUse(e.id),inBlocks(e.id),e.text,e.code,e.question].join(' ')))
  const foundGuides=pick('Návody',shownGuides(),g=>relevance(query,g.title,'návod příprava '+g.id,[g.intro,...g.steps.map(s=>s.text+' '+(s.code||'')),g.check,...g.trouble.flat()].join(' ')))
  const foundTerms=pick('Pojmy',[...shownBasics(glossary)].sort((a,b)=>a.title.localeCompare(b.title,'cs')),g=>relevance(query,g.title,g.aliases.join(' '),g.text))
  const foundParts=pick('Součástky',shownParts(),p=>relevance(query,p.title,p.desc+' '+p.category,[partPurpose(p.id),p.imports,...p.pins].join(' ')))
  const foundBlocks=pick('Bloky a příkazy',searchBlocks(entries.filter(e=>!category||category===e.group),q),e=>entryRank(e,query))
  const everything=[...foundGuides,...foundBasics,...foundTerms,...foundParts,...foundBlocks]
  const mentions=everything.filter(x=>x.rank>=4).length
  const limit=mentions&&mentions<everything.length&&mentioned!==query?4:9
  const chosen=<T,>(list:{e:T,rank:number}[])=>list.filter(x=>x.rank<limit).map(x=>x.e)
  const howTo=chosen(foundGuides),basics=chosen(foundBasics),glossaryEntries=chosen(foundTerms),components=chosen(foundParts),commands=chosen(foundBlocks)
  const grouped=new Map<string,WikiEntry[]>()
  for(const entry of commands){
    const key=entry.textKey.startsWith('sense_')?entry.textKey:entry.key
    if(!grouped.has(key))grouped.set(key,[])
    grouped.get(key)!.push(entry)
  }
  const groups=[...grouped.values()]
  const glossaryList=glossaryEntries.length?<><h3>Pojmy · {glossaryEntries.length}</h3>
    {glossaryEntries.map(g=><Topic key={g.id} id={'g:'+g.id} title={<Mark text={g.title}/>}>
      <WikiText text={g.text} skip={'g:'+g.id}/>
    </Topic>)}</>:null
  return <WikiSearch.Provider value={q}><div className="help wiki" ref={host}>
    <h2>Projektová wiki</h2>
    {(history.length>0||request?.from)&&<button className="wikiBack" onClick={goBack}>‹ Zpět</button>}
    <input type="search" aria-label="Hledat ve wiki" placeholder={onCar()?'Hledej třeba LED, jízda, kamera…':'Hledej třeba LED, pauza, PWM…'} value={q} onChange={e=>set(e.target.value)}/>
    <div className="wikiFilters">
      {sections.map(label=><button key={label} aria-pressed={section===label} onClick={()=>{choose(label);filter('')}}>{label}</button>)}
    </div>
    {section==='Bloky a příkazy'&&<select aria-label="Skupina bloků ve wiki" value={category} onChange={e=>filter(e.target.value)}>
      <option value="">Všechny skupiny bloků</option>
      {[...new Set(entries.map(e=>e.group))].map(group=><option key={group}>{group}</option>)}
    </select>}
    {!howTo.length&&!basics.length&&!components.length&&!groups.length&&!glossaryList&&<p role="status">Nic jsme nenašli. Zkus kratší výraz nebo vyber Vše.</p>}
    {!!howTo.length&&<h3>Návody · {howTo.length}</h3>}
    {howTo.map(g=><Topic key={g.id} id={'n:'+g.id} title={<Mark text={g.title}/>}>
      <WikiText skip='*' text={g.intro}/>
      <ol className="guideSteps">{g.steps.map((s,i)=><li key={i}><WikiText inline skip='*' text={s.text}/>
        {s.code&&<pre>{s.code}</pre>}
        {s.link&&<div><a href={s.link[1]} target="_blank" rel="noreferrer">{s.link[0]}</a></div>}</li>)}</ol>
      <WikiText skip='*' text={'**Jak poznáš, že je hotovo** · '+g.check}/>
      <h4>Když to nejde</h4>
      {g.trouble.map(([problem,help])=><WikiText key={problem} skip='*' text={'**'+problem+'** · '+help}/>)}
    </Topic>)}
    {query&&glossaryList}
    {basics.map((e,i)=><Fragment key={e.id}>
      {(query?!i:basics[i-1]?.group!==e.group)&&<h3>Principy · {query?basics.length:e.group}</h3>}
      <Topic id={'p:'+e.id} title={<Mark text={e.title}/>}>
        <WikiText text={'**K čemu to je** · '+generalUse(e.id)}/>
        {e.code&&<><Example code={e.code}/><button onClick={()=>insert(e.code)}>Vložit ukázku</button></>}
        {e.text.split('\n\n').map((line,i)=><Fragment key={i}><WikiText text={line}/>
          {line.startsWith('**Co se stane**')&&inBlocks(e.id)&&<WikiText text={'**V blocích** · '+inBlocks(e.id)}/>}
        </Fragment>)}
        <p><strong>Zkus si</strong> · <WikiText inline text={e.question}/></p>
        {printed(e.question).map(code=><CodeBlocks key={code} code={code}/>)}
        <Answer text={e.answer}>{printed(e.answer).map(code=><CodeBlocks key={code} code={code}/>)}</Answer>
      </Topic>
    </Fragment>)}
    {!query&&glossaryList}
    {!!components.length&&<h3>Součástky · {components.length}</h3>}
    {components.map(p=><Topic key={p.id} id={'c:'+p.id} title={<span className="wikiPart">
      {p.id!=='board'&&<PartArt type={p.id}/>}
      <span><Mark text={p.title}/><small><Mark text={p.desc}/></small></span>
    </span>}><ComponentGuide id={p.id} showGuide={showGuide}/></Topic>)}
    {guide&&<WiringGuide type={guide} close={()=>showGuide('')}/>}
    {!!groups.length&&<>
      <h3>Bloky a příkazy · {groups.length}</h3>
      <div className="legend">{Object.entries(roleNames).map(([k,v])=><span className={'role-'+k} key={k}>{v}</span>)}</div>
      {groups.map((variants,index)=>{
        const entry=variants[0]
        const related=Object.entries(partPrograms()).filter(([,p])=>variants.some(e=>p.make===e.id||p.use.includes(e.id))).map(([id])=>'c:'+id)
        const subtitle=defs[entry.id]?.title.replaceAll('@','…')
        const required=prerequisites.get(entry.key)||[]
        return <Fragment key={entry.key}>
          {!query&&groups[index-1]?.[0].group!==entry.group&&<h3>{entry.group}</h3>}
          <article data-wiki={entry.id}>
            <Topic id={blockTopic(entry)} title={<Mark text={entry.title.replace(' · hodnota',variants.length>1?'':' · hodnota')}/>}>
              {subtitle&&<small>{subtitle}</small>}
              <WikiText text={'**K čemu to je** · '+useOf(entry)}/>
              <p><strong>Nabídka</strong> › {entry.group} · {entry.output&&variants.length===1?'Hodnota do políčka':areas[sectionFor(entry.id)]}</p>
              {!!required.length&&<p>Potřebuješ <code>{required.join(', ')}</code></p>}
              {entry.help&&entry.id!=='tuple'&&<WikiText text={entry.help}/>}
              <WikiText text={wikiText(entry.textKey)}/>
              {variants.map(e=><Fragment key={e.key}>
                {variants.length>1&&<p>{e.output?'Vlož hodnotu přímo do výpisu nebo výpočtu.':'Ulož výsledek měření do proměnné pro další použití.'}</p>}
                {selected!==e.key&&<BlockPicture items={picture(e)} scale={.8}/>}
                {selected!==e.key&&!e.output&&defs[e.id]&&e.textKey!=='wifi_config'&&e.id!=='wifi_connect'&&<ExampleCode id={e.id} d={defs[e.id]}/>}
                <button className="tryBlock" aria-expanded={selected===e.key} onClick={()=>select(selected===e.key?'':e.key)}>
                  {selected===e.key?'Skrýt blok':variants.length>1?(e.output?'Vyzkoušet hodnotu':'Vyzkoušet příkaz'):'Vyzkoušet blok'}
                </button>
                {selected===e.key&&<>
                  <p className="wikiTip">Změny v ukázce jsou oddělené od projektu. {e.output?'Pro ukázku je hodnota ve výpisu.':''}
                    {['tuple','list','dict','print','range','for','if','try','while','import'].includes(e.id)&&' Tlačítkem + blok rozšíříš. Pravým kliknutím otevřeš nabídku pro odebrání.'}
                  </p>
                  <WikiPreview entry={e} source={source} insert={insert}/>
                  {e.related.map(id=><WikiText key={id} text={wikiText(id)}/>)}
                </>}
              </Fragment>)}
              <h4>Související</h4><Related ids={related.length?related:[relatedPrinciple(entry)]}/>
            </Topic>
          </article>
        </Fragment>
      })}
    </>}
    {limit===4&&<button className="wikiMore" onClick={()=>mention(query)}>Ukázat i zmínky v textech · {mentions}</button>}
  </div></WikiSearch.Provider>
}
