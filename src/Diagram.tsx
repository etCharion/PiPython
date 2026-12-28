import {useEffect,useRef,useState} from 'react'
import {analyze,kinds,type Circuit} from './model'
import {connections,rowLabel} from './connections'
import {wireEndpoint} from './wiring'
import {boardText,cameraPort} from './piBoard'
import {onCar} from './platform'
import {branches} from './branches'
import './diagram.css'

const symbols:Record<string,string>={
  ldr:'M0 0V6M-5 6H5V28H-5ZM0 28V34M19 3l-10 10m0-5v5h5M19 13l-10 10m0-5v5h5',
  npn:'M0 0V14L-12 25M-12 20V48M-12 43L0 54V68M0 34H-12M-8 51L0 54L-3 46',
  pot:'M0 0V12M-5 12H5V56H-5ZM0 56V68M-18 34H-5L-11 28M-5 34L-11 40',
  res:'M0 0V6M-5 6H5V28H-5ZM0 28V34',
  led:'M0 0V9M-7 9H7L0 23ZM-7 23H7M0 23V34M10 12l8-8m-5 0h5v5M12 19l8-8m-5 0h5v5',
  diode:'M0 0V9M-7 9H7L0 23ZM-7 23H7M0 23V34',
  cap:'M0 0V13M-9 13H9M-9 21H9M0 21V34M9 5h6m-3-3v6',
  button:'M0 0V8L-10 24M0 26V34M-2 26h4M-2 8h4',
  buzz:'M0 0V7M0 27V34M0 7a10 10 0 1 1 0 20a10 10 0 1 1 0-20M13 11q5 6 0 12M17 8q8 9 0 18'
}
symbols.flyback=symbols.diode
type Props={tutorial?:boolean,circuit:Circuit,analysis:ReturnType<typeof analyze>,initial?:string,close:(wire?:number)=>void}

export function Diagram({tutorial,circuit,analysis,initial,close}:Props){
  const dialog=useRef<HTMLDialogElement>(null)
  const sheet=useRef<HTMLDivElement>(null)
  const [zoom,scale]=useState(1)
  const [full,expand]=useState(false)
  const all=connections(circuit,analysis.root)
  const same=branches(circuit,all,analysis.root,id=>!!analysis.links.find(l=>l.p.id===id)?.valid)
  const [picked,pick]=useState(initial&&!same.nets.has(initial)?initial:'')
  useEffect(()=>{dialog.current?.showModal();if(tutorial)fit()},[])
  useEffect(()=>{if(tutorial)fit()},[full])
  const compact=!full&&same.parts.size>0
  const nodes=compact?all.filter(n=>!same.nets.has(n.id)):all
  const selected=nodes.find(n=>n.id===picked)
  const index=new Map(nodes.map((n,i)=>[n.id,i]))
  const x=(i:number)=>36+i*64
  const body=Math.max(205,x(nodes.length)+30)
  const width=body+260
  let height=96
  const parts=analysis.links.filter(({p})=>!compact||!same.parts.has(p.id)).map(({p,valid})=>{
    const y=height
    let ends=p.pins.map((id,pin)=>({id,pin,j:index.get(analysis.root(id))!}))
    // Pins of the collapsed branches and repeated pins on one node say nothing new.
    if(compact)ends=ends.filter(({j},i)=>j!==undefined&&(ends.length<=6||ends.findIndex(e=>e.j===j)===i))
    const rows=ends.map((end,i)=>({...end,y:y+46+i*34}))
    const hidden=p.pins.length-rows.length
    height+=rows.length*34+58+(hidden?16:0)
    return {p,valid,y,rows,hidden}
  })
  const bottom=nodes.map(()=>74)
  for(const {rows} of parts)for(const row of rows)bottom[row.j]=row.y
  function fit(){
    const area=sheet.current!
    scale(Math.min(1,(area.clientWidth-24)/width,(area.clientHeight-24)/height))
  }
  function select(id:string){
    if(!index.has(id))expand(true)
    pick(id===picked?'':id)
    dialog.current!.querySelector('.netList')!.scrollTop=0
  }
  return <dialog ref={dialog} className="diagram" aria-label="Technické schéma" onCancel={()=>close()}
    onClick={e=>{if(e.target===dialog.current)close()}}>
    <div className="diagramPanel">
      <div className="diagramBar">
        <strong>Technické schéma</strong>
        <button onClick={()=>scale(Math.max(.5,zoom-.25))} disabled={zoom<=.5} aria-label="Oddálit schéma">−</button>
        <button onClick={()=>scale(1)}>{Math.round(zoom*100)} %</button>
        <button onClick={()=>scale(Math.min(2,zoom+.25))} disabled={zoom>=2} aria-label="Přiblížit schéma">+</button>
        <button onClick={fit}>Přizpůsobit</button>
        {same.parts.size>0&&<button aria-pressed={full} onClick={()=>expand(!full)}>{full?'Sbalit stejné větve':'Rozbalit stejné větve'}</button>}
        <button onClick={()=>close()}>{tutorial?'Zpět do Výuky':'Zpět na pole'} ×</button>
      </div>
      <div className="diagramSheet" ref={sheet}>
        {!nodes.length?<p>Přidej na pole součástku nebo vodič. Schéma se vytvoří podle zapojení.</p>:
        <svg width={width*zoom} height={height*zoom} viewBox={'0 0 '+width+' '+height} fontSize="13" fill="#24354c" aria-label="Propojení vývodů">
          {nodes.map((n,i)=><g key={n.id} data-net={n.id} onClick={()=>select(n.id)}
            opacity={selected && selected!==n ? 0.25:1} style={{cursor:'pointer'}}>
            <rect x={x(i)-29} y="14" width="58" height="48" rx="6" fill={n.color}/>
            <g fill="white" textAnchor="middle">
              <text x={x(i)} y="34" fontSize={n.title.length>6?9:13} fontWeight="bold">{boardText(n.title)}</text>
              <text x={x(i)} y="51" fontSize="11">{n.pins.length>1?n.pins.length+' pinů':n.pins.length?(onCar()?'vývod ':'Pico ')+n.pins[0].replace(onCar()?/^P/:/^$/,''):(n.free?'volný':'uzel')}</text>
            </g>
            <path d={'M'+x(i)+' 62V'+bottom[i]} stroke={n.color} strokeWidth={selected===n?4:2}/>
            <path d={'M'+x(i)+' 62V'+bottom[i]} stroke="transparent" strokeWidth="16"/>
            {!n.ends.length&&<circle cx={x(i)} cy={bottom[i]} r="4" fill="white" stroke={n.color} strokeWidth="2"/>}
          </g>)}
          {parts.map(({p,y,rows,valid,hidden})=><g key={p.id} data-device={p.id}>
            <rect x={body} y={y} width="242" height={rows.length*34+30+(hidden?16:0)} fill="white" rx="7" stroke={valid?'#91a6b0':'#cf5433'} strokeWidth="1.5"/>
            <text x={body+12} y={y+20} fontWeight="bold" fill={valid?'#28394a':'#ae361c'}>
              {(p.label||kinds[p.type][0]).slice(0,25)+(compact&&same.count.has(p.id)?' · '+same.count.get(p.id)+'× stejně':' · '+p.id)}
              <title>{(p.label||kinds[p.type][0])+' '+p.id}</title>
            </text>
            {hidden>0&&<text x={body+12} y={y+rows.length*34+36} fontSize="12" fill="#546679">Stejně zapojeno dalších {hidden} vývodů</text>}
            {rows.map(({j,id,pin,y},i)=>{
              const n=nodes[j]
              const path='M'+x(j)+' '+y+'H'+body
              return <g key={i} style={{cursor:'pointer'}} onClick={()=>select(n.id)} data-terminal={id}>
                <path d={path} stroke="white" strokeWidth="7"/>
                <g opacity={selected&&selected!==n ? 0.22:1}>
                  <path d={path} stroke={n.color} strokeWidth={selected===n?4:2} strokeDasharray={n.free?'4 4':''}/>
                  <circle cx={x(j)} cy={y} r="4" stroke={n.color} strokeWidth="2" fill={n.free?'white':n.color}/>
                </g>
                <path d={path} stroke="transparent" strokeWidth="18"/>
                <circle cx={body} cy={y} r="4" stroke={n.color} strokeWidth="2" fill="white"/>
                {symbols[p.type]&&<path d={'M'+body+' '+y+'h'+(p.type==='pot'&&pin===1?173:191)} stroke={n.color} strokeWidth="1.5"/>}
                {symbols[p.type]&&<rect x={body+9} y={y-10} width="154" height="20" fill="white"/>}
                <text x={body+12} y={y+5} fontWeight="bold">{kinds[p.type][1][pin]}</text>
                <text x={body+70} y={y+5}>{id}</text>
                <text x={body+157} y={y+5} textAnchor="end" fill={n.color}>{n.free?'volný':boardText(n.title)}</text>
              </g>
            })}
            {symbols[p.type]&&<g transform={'translate('+(body+191)+' '+rows[0].y+')'}>
              <path d={symbols[p.type]} stroke="#24354c" fill="none" strokeWidth="1.8"/>
              {p.type==='res'&&<text x="12" y="21" fontSize="11">{p.value>=1000?p.value/1000+'k':p.value} Ω</text>}
            </g>}
          </g>)}
        </svg>}
      </div>
      <div className="netList">
        <strong>{selected?'Uzel '+boardText(selected.title):'Elektrické uzly · '+all.length}</strong>
        {selected&&<button className="allNets" onClick={()=>pick('')}>Zobrazit vše</button>}
        {compact&&<p>Větve, které se liší jen číslem vývodu, jsou sbalené do první z nich.</p>}
        <p>Každý sloupec je jeden elektrický uzel. N1, N2 a další čísla rozlišují spoje bez názvu vývodu. Tečka značí spoj. Křížení bez tečky je bez kontaktu. Kliknutím na čáru zvýrazníš celý uzel.</p>
        {!!analysis.errors.length&&<details className="netWarnings"><summary>Ke kontrole ({analysis.errors.length})</summary>
          {analysis.errors.map((error,i)=><p key={i}>{error}</p>)}</details>}
        {(selected?[selected]:all).map(n=><div key={n.id} className="nodeInfo" style={{borderLeftColor:n.color}}>
          <button aria-pressed={selected===n} onClick={()=>select(n.id)} style={{color:n.color}}>
            {n.pins.length?n.pins.map(wireEndpoint).join(', '):n.title+' · '+(n.free?'Volný vývod':n.id===cameraPort?'Konektor na desce':boardText('Mimo Pico'))}
          </button>
          {n.ends.map(({part,pin,hole},i)=><div key={i}>{part} · <b>{pin}</b> ({hole})</div>)}
          {[...n.contacts.values()].map(holes=>{
            const ids=[...holes]
            return <small key={ids[0]}>{rowLabel(ids[0])} · {ids.map(id=>id.split('/').at(-1)).join(', ')}</small>
          })}
          {n.wires.map(i=>{
            const wire=circuit.wires[i]
            return <button key={i} className="diagramWire" title={tutorial?'Přejít na krok s vodičem':'Ukázat vodič na poli'} onClick={()=>close(i)}>
              <i style={{background:wire.color}}/>{wireEndpoint(wire.a)} ↔ {wireEndpoint(wire.b)} ↗
            </button>
          })}
        </div>)}
      </div>
    </div>
  </dialog>
}
