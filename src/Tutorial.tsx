import {withNames} from './names'
import {Answer,GuideLinks,WikiText,WikiLink} from './wikiLinks'
import {codeStatus,importKey} from './checkLesson'
import {useState,useMemo} from 'react'
import {analyze,net,type Circuit,type Project} from './model'
import {Diagram} from './Diagram'
import {PartArt} from './PartArt'
import {partInfo,partPrograms,partPurpose} from './piRegistry'
import {boardText} from './piBoard'
import {Logic} from './Logic'
import {LessonBlocks} from './LessonBlocks'
import {resets,carResets,remaining,activeTarget,stepStatus,type Reset,type Lesson} from './lesson'
import {Difficulty} from './ProjectChoices'
import {onCar} from './platform'
import './tutorial.css'

type Props={addImports:(source:string)=>void,student:Project,lesson:Lesson,step:number,go:(n:number)=>void,board:()=>void,restart:(action:Reset)=>void,busy:boolean}

export function Pinned({lesson,step,go,circuit}:Pick<Props,'lesson'|'step'|'go'>&{circuit:Circuit}){
  const group=lesson.hardware[step]
  const item=activeTarget(group,circuit)!
  const count=group.targets.length
  return <div className="pinned">
    <button aria-label="Předchozí spoj nebo díl" disabled={!step} onClick={()=>go(step-1)}>‹</button>
    <div><b>{step+1}. {item.title}</b><br/>{item.body}
      <div role="status">{count>1&&(count-remaining(group,circuit).length)+' / '+count+' · '}{stepStatus(item,circuit)}</div>
    </div>
    <button aria-label="Další krok výuky" onClick={()=>go(step+1)}>{step===lesson.hardware.length-1?'Kód ›':'›'}</button>
  </div>
}

// The key of an AI service is not the key of a dictionary, its texts must not link there.
const otherKey=(code:string)=>/API_KEY/.test(code)?'g:klic':''
function Instructions({steps,code,why,tryIt,answer}:Lesson['program'][number]){
  const notes=code.matchAll(/\.append\(\((\w+), (\d+)\)\)/g)
  const melody=Array.from(notes)
  const skip=otherKey(code)
  return <>
    <h4>Postup</h4>
    <ol>{steps.map((s,i)=><li key={i}><WikiText inline skip={skip} text={s}/></li>)}</ol>
    <GuideLinks code={code}/>
    {melody.length>1&&<table><thead><tr><th>Pořadí</th><th>Tón</th><th>Délka v ms</th></tr></thead>
      <tbody>{melody.map(([,tone,ms],i)=><tr key={i}><td>{i+1}</td><td>{tone}</td><td>{ms}</td></tr>)}</tbody></table>}
    {why&&<><h4>Proč to funguje</h4><WikiText skip={skip} text={why}/></>}
    {tryIt&&<><h4>Vyzkoušej</h4><WikiText text={tryIt}/></>}
    {answer&&<Answer text={answer}/>}
  </>
}

function connection(a:string,b:string){
  const pin=net(a)
  if(pin==='GND')return 'GND je společný bod, vůči kterému '+(onCar()?'Raspberry Pi':'Pico')+' měří napětí. Zemní vývody GND jsou uvnitř desky propojené.'
  if(pin==='3V3')return 'Tudy přivádíš napájení 3,3 V. Zkontroluj, že řada není přímo spojená se zemí.'
  if(pin==='VBUS')return (onCar()?'Vývod 5V vede napájení ze zdroje desky':'VBUS vede napájení z USB')+'. Na datové vývody GPIO smí přijít nejvýše 3,3 V.'
  if(pin.startsWith('GP')&&onCar())return 'V programu píšeš jen číslo '+pin.slice(2)+' z názvu '+boardText(pin)+'. Číslo vývodu v závorce určuje polohu na desce.'
  if(pin.startsWith('GP'))return 'Číslo za GP je číslo GPIO. U třídy Pin píšeš Pin('+pin.slice(2)+'), některé ovladače přijímají přímo číslo '+pin.slice(2)+'. Fyzický pin určuje polohu na desce.'
  return 'Propoj otvory '+a+' a '+b+'. Vodič spojí obě skupiny kontaktů do jednoho elektrického uzlu.'
}

export function Tutorial({addImports,student,lesson,step,go,board,restart,busy}:Props){
  const [diagram,show]=useState(false)
  const {hardware,program,choice,project}=lesson
  const {circuit,code}=project
  const imports=lesson.lines.filter(l=>l.startsWith('from '))
  const present=new Set(student.code.split('\n').map(importKey))
  const missing=imports.filter(l=>!present.has(importKey(l)))
  const offset=hardware.length
  // On a Raspberry Pi a project either drives the car, or has its own wiring.
  const pi=onCar(),car=pi&&!offset,pad=car&&/\bSunFounderController\s*\(/.test(lesson.project.code),actions=car?carResets:resets
  const last=offset+program.length
  const group=hardware[step],item=activeTarget(group,student.circuit),part=item?.part,wire=item?.wire
  const checks=useMemo(()=>codeStatus(lesson,student.code),[lesson,student.code])
  const complete=(i:number)=>checks[i].startsWith('✓')?'✓ ':''
  const done=hardware.filter(h=>!remaining(h,student.circuit).length).length
  const count=circuit.wires.length
  const analysis=diagram?analyze(circuit,code):undefined
  const pin=wire?.a??part?.pins[0]
  const [previous,remember]=useState(-1)
  function start(action:Reset){
    if(confirm(actions[action]+'? Nejdřív si ulož vlastní řešení.'))restart(action)
  }
  const chapter=program[step-offset]
  const first=step===-1
  const logic=step===-2
  return <div className="tutorial">
    <div className="courseHead">
      <Difficulty program={choice.program} wiring={choice.wiring}/>
      <h2>{choice.name}</h2>
      <div>
        <button aria-pressed={first} onClick={()=>go(-1)}>Úvod</button>
        {!!offset&&<button aria-pressed={!!item} onClick={()=>go(0)}>Obvod</button>}
        <button aria-pressed={!!chapter} onClick={()=>go(offset)}>Kód</button>
        <button aria-pressed={logic} onClick={()=>{if(!logic)remember(step-offset);go(-2)}}>Diagram</button>
      </div>
      <details>
        <summary>Restart výukového projektu</summary>
        <p>Nejdřív si ulož vlastní řešení. Změnu můžeš v tomto okně vrátit pomocí Ctrl+Z nebo ⌘Z.</p>
        {Object.entries(actions).map(([key,title])=>
          <button key={key} disabled={busy} onClick={e=>{
            if(!confirm(title+'? Vybrané části se nahradí včetně tvých úprav.'))return
            e.currentTarget.closest('details')!.open=false
            restart(key as Reset)
          }}>{title}</button>)}
        {busy&&<p>Počkej na konec přenosu a zastav běh {car?'v autě':pi?'na Raspberry Pi':'na Pico'}. Restart mění jen projekt v editoru.</p>}
      </details>
    </div>
    <div className="courseBody" key={step}>
      {first?<><h3>{choice.goal}</h3>
        <p>Spusť simulaci a prohlédni si výsledek{car?pad?' v záložce Ovladač. Auto řídíš odtud':' v panelu Auto':''}. Před vymazáním si ulož vlastní úpravy.</p>
        {car&&<button onClick={board}>{pad?'Otevřít ovladač':'Ukázat auto'}</button>}
        {!!offset&&<button disabled={busy} onClick={()=>start('both')}>Postavím vše sám</button>}
        <button disabled={busy} onClick={()=>start('code')}>{car?'Sestavím program sám':'Jen program'}</button>
        <button onClick={()=>go(0)}>Prohlédnu si vzor</button>
        {offset?<><h4>Co budeš potřebovat</h4>
          <div className="materials">{[...new Set(circuit.parts.map(p=>p.type))].map(type=>{
            const i=hardware.findIndex(h=>h.targets.some(t=>t.part?.type===type))
            return <button key={type} onClick={()=>go(i)}>
              <PartArt type={type}/>{circuit.parts.filter(p=>p.type===type).length}× {partInfo(type).name}
            </button>
          })}</div>
          <p>{pi?'Raspberry Pi 4':'Pico W nebo WH'}, nepájivé pole a {count} {count===1?'propojovací vodič':count<5?'propojovací vodiče':'propojovacích vodičů'}. Začni v simulaci. Při stavbě odpoj napájení a ověř vývody konkrétního modulu. Silové spoje motorů veď mimo pole a {pi?'Raspberry Pi':'Pico'}.</p>
          <p>Na poli jsou v každé řadě propojené otvory A–E a zvlášť F–J. Přes mezeru mezi E a F proud sám neprojde.</p>
          <button onClick={()=>show(true)}>Schéma vzoru</button>
        </>:car?<p>Místnost je připravená. Překážky, karty i auto v ní můžeš přetahovat, přes restart ji vrátíš do původní podoby.</p>:
          <p>Nepotřebuješ další součástky ani vodiče. Začni rovnou programem.</p>}
        <GuideLinks code={code} whole/>
        <h4>Nové pojmy v tomto projektu</h4>
        <div className="terms">{lesson.terms.map(id=><WikiLink key={id} id={'g:'+id}/>)}</div>
        <h4>Program krok za krokem</h4>
        {program.map((ch,i)=><button className="chapter" key={i} onClick={()=>go(offset+i)}>{complete(i)}{i+1}. {ch.title}</button>)}
      </>:logic?<Logic current={previous} lesson={lesson} go={i=>go(offset+i)}/>:step===last?
        <><h3>Ověř své řešení</h3>
        {!!offset&&<p>Zapojení podle vzoru · {done} / {offset}</p>}
        <p>Kód podle vzoru · {checks.filter(c=>c.startsWith('✓')).length} / {checks.length}</p>
        {checks.map((c,i)=>!complete(i)&&<button key={i} className="chapter" onClick={()=>go(offset+i)}>{i+1}. {c}</button>)}
        <small>Jiné řešení může být také správné.</small><p>Spusť simulaci. Odpovídá výsledek cíli „{choice.goal}“? V režimu Vedle sebe použij Krok. Před každým příkazem zkus říct, co se změní, a porovnej odhad s terminálem a {car?'pohybem auta':'zapojením'}.</p>
        <p>Pokud se výsledek liší, projdi diagram a porovnej {car?'čísla':'čísla GPIO'}, názvy a odsazení s ukázkou.</p>
        {pi&&<><h4>Na skutečném {car?'autě':'Raspberry Pi'}</h4><WikiText skip={otherKey(code)} text={lesson.real}/><WikiLink id={car?'p:zkouska':'p:bezpecnost'}/></>}<GuideLinks code={code} whole/></>:
        <>
          <select aria-label="Krok výuky" value={step} onChange={e=>go(Number(e.target.value))}>
            <optgroup label="Zapojení">{hardware.map((h,i)=><option value={i} key={i}>{i+1}. {h.title}</option>)}</optgroup>
            <optgroup label="Program">{program.map((ch,i)=><option value={offset+i} key={i}>{complete(i)}{i+1}. {ch.title}</option>)}</optgroup>
          </select>
          {item?<><h3>{group.title}</h3>
            {group.targets.length>1&&<p>Začni červeně označeným cílem. Po každém správném kroku se zvýrazní další.</p>}
            {part&&<><div className="lessonArt"><PartArt type={part.type} value={part.value}/></div>
              {!hardware.slice(0,step).some(h=>h.targets.some(t=>t.part?.type===part.type))&&<><WikiText text={partPurpose(part.type)}/><WikiLink id={'c:'+part.type} label={partPrograms()[part.type]?'Jak díl použít v programu':'Více o dílu'}/></>}
              <p>Klikni na <b>Sestavit na poli</b>. Přes <b>＋ Součástka</b> vyber {partInfo(part.type).name} a klikni na označený otvor <b>{part.pins[0]}</b>. Pokud díl chybí, vymaž hledání a vypni „Jen podle importů“.</p>
              {step===0&&<p>Šipkou › nad polem přejdi k dalšímu kroku. U vodičů klikni na oba označené otvory. Barva na funkci nemá vliv.</p>}
              {part.type==='res'&&<p>V seznamu součástek nastav odpor na {part.value} Ω.</p>}</>}
            {wire&&<><p>Klikni postupně na oba konce vodiče.</p><div className="wireSample" style={{background:wire.color}}/></>}
            <div className="pinList">{group.targets.map((t,i)=><div key={i}>{stepStatus(t,student.circuit).startsWith('✓')?'✓ ':''}{t.wire&&<b>{t.title} · </b>}{t.body}</div>)}</div>
            {circuit.parts.filter(p=>p===part&&!hardware.slice(0,step).some(h=>h.targets.some(t=>t.part?.type===p.type))).map(p=>{
              const {guide,extra,title}=partInfo(p.type)
              const hint=guide||(!['led','res','rgb','button'].includes(p.type)&&extra)
              return hint&&<p key={p.id}><b>{title} na skutečné desce</b><br/>
                {p.type==='sound'&&'Nepřipojuj výstup 5 V přímo na '+(onCar()?'převodník ani na GPIO. ':'GP27. ')}
                {hint}
              </p>
            })}
            {group.targets.map(({wire:w},i)=>w&&hardware.flatMap(h=>h.targets).find(t=>t.wire&&net(t.wire.a).replace(/^GP\d+$/,'GP')===net(w.a).replace(/^GP\d+$/,'GP'))?.wire===w&&<p key={i}>{connection(w.a,w.b)}</p>)}
            <button onClick={board}>Sestavit na poli</button> <button onClick={()=>show(true)}>Schéma vzoru</button>
          </>:<><h3>{chapter.title}</h3>
            {step===offset&&<div className="pinList">
              <b>Jak začít</b>
              <p>Vlevo zvol Bloky. Přetahuj příkazy z nabídky pod nadpis uvedený u vzoru. Pusť je, až do sebe zapadnou. {code.startsWith('from ')&&'Nejprve připoj importy, aby se další bloky objevily v nabídce.'}</p>
              <p>Pokud některý blok chybí, vymaž hledání a v nabídce <b>Viditelnost komponent</b> vyber <b>Vše</b>. Zkontroluj také importy a názvy.</p>
              Do bílého pole napiš hodnotu nebo přetáhni výraz. {withNames('Pojmenované objekty hledej {{in:ownNames}}.')} Zasunutí dovnitř smyčky nebo větve odpovídá odsazení v Pythonu.
              <p>Pokud píšeš v Pythonu, přidávej postupně ukázky pod sebe. Zachovej mezery na začátku řádků. Neúplný blok může dočasně hlásit chybu.</p>
            </div>}
            {step===offset&&!!imports.length&&<>
              <h4>Importy podle vzoru</h4>
              {imports.map(line=><div key={line}>{missing.includes(line)?'○':'✓'} <code>{line}</code></div>)}
              {!student.code.trim()&&<button disabled={busy} onClick={()=>addImports(imports.join('\n')+'\n')}>Doplnit importy podle vzoru</button>}
            </>}
            <Instructions {...chapter}/>
            <div className="pinList">{checks[step-offset]}</div>
            {!complete(step-offset)&&<small>Jiné řešení může být také správné.</small>}
            {chapter.code.trimStart().startsWith('finally:')&&<p>Doplň větev finally do stejného bloku try z předchozího kroku.</p>}
            {chapter.code.trimStart().startsWith('else:')&&<p>Doplň větev Jinak do stejné podmínky z předchozího kroku.</p>}
            <LessonBlocks code={code} circuit={circuit} start={chapter.start} end={chapter.end}/>
            <h4>Python · od řádku {chapter.start}</h4>
            <pre>{chapter.code}</pre>
          </>}
        </>}
    </div>
    {!logic&&<div className="courseFoot">
      {!first&&<button onClick={()=>go(step-1)}>‹ Zpět</button>}
      <small>{!first&&step<last&&(item?'Obvod '+(step+1)+' / '+offset:'Kód '+(step-offset+1)+' / '+program.length)}</small>
      <button className="primary" onClick={()=>go(step===last?-1:step+1)}>{first?'Začít ›':step===last?'Na úvod':'Další ›'}</button>
    </div>}
    {analysis&&<Diagram tutorial circuit={circuit} analysis={analysis} initial={pin?analysis.root(pin):undefined}
      close={i=>{
        show(false)
        if(i!==undefined)go(hardware.findIndex(h=>h.targets.some(t=>t.wire===circuit.wires[i])))
      }}/>}
  </div>
}
