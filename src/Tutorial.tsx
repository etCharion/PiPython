import {useState} from 'react'
import {analyze,net,type Circuit} from './model'
import {Diagram} from './Diagram'
import {PartArt} from './PartArt'
import {purpose} from './partPurpose'
import {registry} from './registry'
import {Logic} from './Logic'
import {LessonBlocks} from './LessonBlocks'
import {resets,stepStatus,type Reset,type Lesson} from './lesson'
import './tutorial.css'

type Props={lesson:Lesson,step:number,go:(n:number)=>void,board:()=>void,restart:(action:Reset)=>void,busy:boolean}

export function Pinned({lesson,step,go,circuit}:Pick<Props,'lesson'|'step'|'go'>&{circuit:Circuit}){
  const item=lesson.hardware[step]
  return <div className="pinned">
    <button aria-label="Předchozí spoj nebo díl" disabled={!step} onClick={()=>go(step-1)}>‹</button>
    <div><b>{step+1}. {item.title}</b><br/>{item.body}
      <div role="status">{stepStatus(item,circuit)}</div>
    </div>
    <button aria-label="Další krok výuky" onClick={()=>go(step+1)}>{step===lesson.hardware.length-1?'Kód ›':'›'}</button>
  </div>
}

function connection(a:string,b:string){
  const pin=net(a)
  if(pin==='GND')return 'GND je společný bod, vůči kterému Pico měří napětí. Zemní vývody GND jsou uvnitř desky propojené.'
  if(pin==='3V3')return 'Tudy přivádíš napájení 3,3 V. Zkontroluj, že řada není přímo spojená se zemí.'
  if(pin==='VBUS')return 'VBUS vede napájení z USB. Na datové vývody GPIO smí přijít nejvýše 3,3 V.'
  if(pin.startsWith('GP'))return 'Číslo za GP je číslo GPIO. U třídy Pin píšeš Pin('+pin.slice(2)+'), některé ovladače přijímají přímo číslo '+pin.slice(2)+'. Fyzický pin určuje polohu na desce.'
  return 'Propoj otvory '+a+' a '+b+'. Vodič spojí obě skupiny kontaktů do jednoho elektrického uzlu.'
}

export function Tutorial({lesson,step,go,board,restart,busy}:Props){
  const [diagram,show]=useState(false)
  const {hardware,program,choice,project}=lesson
  const {circuit,code}=project
  const offset=hardware.length
  const last=offset+program.length
  const item=hardware[step],part=item?.part
  const wire=circuit.wires[step-circuit.parts.length]
  const chapter=program[step-offset]
  const first=step===-1
  const logic=step===-2
  return <div className="tutorial">
    <div className="courseHead">
      <small>{choice.level}</small>
      <h2>{choice.name}</h2>
      <div>
        <button aria-pressed={first} onClick={()=>go(-1)}>Úvod</button>
        {!!offset&&<button aria-pressed={!!item} onClick={()=>go(0)}>Obvod</button>}
        <button aria-pressed={!!chapter} onClick={()=>go(offset)}>Kód</button>
        <button aria-pressed={logic} onClick={()=>go(-2)}>Diagram</button>
      </div>
      <details>
        <summary>Restart výukového projektu</summary>
        <p>Nejdřív si ulož vlastní řešení. Změnu můžeš v tomto okně vrátit pomocí Ctrl+Z nebo ⌘Z.</p>
        {Object.entries(resets).map(([key,title])=>
          <button key={key} disabled={busy} onClick={e=>{
            if(!confirm(title+'? Vybrané části se nahradí včetně tvých úprav.'))return
            e.currentTarget.closest('details')!.open=false
            restart(key as Reset)
          }}>{title}</button>)}
        {busy&&<p>Počkej na konec přenosu a zastav běh na Pico. Restart mění jen projekt v editoru.</p>}
      </details>
    </div>
    <div className="courseBody" key={step}>
      {first?<><h3>{choice.goal}</h3>
        <p>Prohlédni si hotový vzor a spusť simulaci. Pak v nabídce restartu vyber, co si chceš sestavit sám. Návod zůstane celý dostupný.</p>
        {offset?<><h4>Co budeš potřebovat</h4>
          <div className="materials">{[...new Set(circuit.parts.map(p=>p.type))].map(type=>{
            const i=circuit.parts.findIndex(p=>p.type===type)
            return <button key={type} onClick={()=>go(i)}>
              <PartArt type={type}/>{circuit.parts.filter(p=>p.type===type).length}× {hardware[i].title}
            </button>
          })}</div>
          <p>Pico W nebo WH, nepájivé pole a {circuit.wires.length} propojovacích vodičů. Začni v simulaci. Při stavbě odpoj napájení a ověř vývody konkrétního modulu. Silové spoje motorů veď mimo pole a Pico.</p>
          <button onClick={()=>show(true)}>Schéma vzoru</button>
        </>:<p>Wi-Fi má Pico W přímo na desce. Nepotřebuješ další součástky ani vodiče.</p>}
        <h4>Program krok za krokem</h4>
        {program.map((ch,i)=><button className="chapter" key={i} onClick={()=>go(offset+i)}>{i+1}. {ch.title}</button>)}
      </>:logic?<Logic lesson={lesson} go={i=>go(offset+i)}/>:step===last?
        <><h3>Ověř své řešení</h3><p>Spusť simulaci. Odpovídá výsledek cíli „{choice.goal}“? V režimu Vedle sebe použij Krok. Před každým příkazem zkus říct, co se změní, a porovnej odhad s terminálem a zapojením.</p>
        <p>Pokud se výsledek liší, projdi diagram a porovnej čísla GPIO, názvy a odsazení s ukázkou.</p></>:
        <>
          <select aria-label="Krok výuky" value={step} onChange={e=>go(Number(e.target.value))}>
            <optgroup label="Zapojení">{hardware.map((h,i)=><option value={i} key={i}>{i+1}. {h.title}</option>)}</optgroup>
            <optgroup label="Program">{program.map((ch,i)=><option value={offset+i} key={i}>{i+1}. {ch.title}</option>)}</optgroup>
          </select>
          {item?<><h3>{item.title}</h3>
            {part&&<><div className="lessonArt"><PartArt type={part.type} value={part.value}/></div>
              <p>{purpose[part.type]}</p>
              <p>Klikni na <b>Sestavit na poli</b>. Přes <b>＋ Součástka</b> vyber {registry[part.type].name} a klikni na označený otvor <b>{part.pins[0]}</b>. Pokud díl chybí, vymaž hledání a vypni „Jen podle importů“.</p>
              <p>Šipkou › nad polem přejdi k dalšímu kroku. Po osazení dílů klikni u každého vodiče na oba označené otvory. Barva na funkci nemá vliv.</p>
              {part.type==='res'&&<p>V seznamu součástek nastav odpor na {part.value} Ω.</p>}</>}
            {wire&&<><p>Klikni postupně na oba konce vodiče.</p><div className="wireSample" style={{background:wire.color}}/></>}
            <div className="pinList">V modelu · {item.body}</div>
            {circuit.parts.filter(p=>p===part||wire&&p.pins.some(h=>[net(wire.a),net(wire.b)].includes(net(h)))).map(p=>{
              const {guide,extra,title}=registry[p.type]
              const hint=guide||(!['led','res','rgb','button'].includes(p.type)&&extra)
              return hint&&<p key={p.id}><b>{title} na skutečné desce</b><br/>
                {p.type==='sound'&&'Nepřipojuj výstup 5 V přímo na GP27. '}
                {hint}
              </p>
            })}
            {wire&&<p>{connection(wire.a,wire.b)}</p>}
            <p>Stejné číslo spojuje otvory A–E a zvlášť F–J. Přes mezeru mezi E a F proud sám neprojde.</p>
            <button onClick={board}>Sestavit na poli</button> <button onClick={()=>show(true)}>Schéma vzoru</button>
          </>:<><h3>{chapter.title}</h3>
            {step===offset&&<div className="pinList">
              <b>Jak začít</b>
              <p>Vlevo zvol Bloky. Přetahuj příkazy z nabídky pod nadpis uvedený u vzoru. Pusť je, až do sebe zapadnou. Nejprve připoj importy, aby se další bloky objevily v nabídce.</p>
              Do bílého pole napiš hodnotu nebo přetáhni výraz. Pojmenované objekty hledej v Moje názvy. Zasunutí dovnitř smyčky nebo větve odpovídá odsazení v Pythonu.
              <p>Pokud píšeš v Pythonu, přidávej postupně ukázky pod sebe. Zachovej mezery na začátku řádků. Neúplný blok může dočasně hlásit chybu.</p>
            </div>}
            <p>{chapter.body}</p>
            {chapter.code.trimStart().startsWith('finally:')&&<p>Doplň větev finally do stejného bloku try z předchozího kroku.</p>}
            {chapter.code.trimStart().startsWith('else:')&&<p>Doplň větev Jinak do stejné podmínky z předchozího kroku.</p>}
            <LessonBlocks code={code} start={chapter.start} end={chapter.end}/>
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
    {diagram&&<Diagram circuit={circuit} analysis={analyze(circuit,code)} close={()=>show(false)}/>}
  </div>
}
