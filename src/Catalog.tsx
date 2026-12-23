import { WiringGuide } from './WiringGuide'
import { forPalette } from './python'
import { useState, useRef } from 'react'
import {partInfo,partList} from './piRegistry'
import { PartArt } from './PartArt'
export function importedParts(code:string) {
  const modules=new Set<string>()
  for(const [,module,names] of forPalette(code).matchAll(/^from\s+([\w.]+)\s+import\s+([^#\n]+)/gm))
    for(const n of names.split(',')) modules.add(module+'.'+n.trim().split(/\s/)[0])
  return (type:string)=>partInfo(type)?.needs.some(name=>{
    const full=name.includes('.')?name:'machine.'+name
    return modules.has(full)||modules.has(full.split('.')[0]+'.*')
  })||partInfo(type)?.needs.length===0
}
const normalize=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
export function Catalog({code,choose}:{code:string,choose:(key:string)=>void}) {
  const ref=useRef<HTMLDialogElement>(null)
  const [query,search]=useState(''),[group,filter]=useState(''),[only,limit]=useState(false),[sort,order]=useState('name')
  const [help,guide]=useState('')
  const available=importedParts(code)
  const list=Object.values(partList()).filter(item=>(!group||item.category===group)&&(!only||available(item.id))&&normalize(item.name+' '+item.desc).includes(normalize(query)))
  .sort((a,b)=>(sort==='name'?a.name:a.desc).localeCompare(sort==='name'?b.name:b.desc,'cs'))
  return <>
    <button className="boardButton pickPart" onClick={()=>ref.current?.showModal()}>＋ Součástka</button>
    <dialog className="catalog" ref={ref} aria-label="Výběr součástky" onClick={e=>{if(e.target===ref.current)ref.current.close()}}>
      <section>
        <div className="catalogTitle"><strong>Vyber součástku</strong><button aria-label="Zavřít výběr" onClick={()=>ref.current?.close()}>×</button></div>
        <div className="catalogFilters">
          <input type="search" placeholder="Hledat součástku" value={query} onChange={e=>search(e.target.value)}/>
          <select aria-label="Skupina součástek" value={group} onChange={e=>filter(e.target.value)}>
            <option value="">Všechny skupiny</option>{['Vstupy a čidla','Výstupy a moduly','Pasivní a napájení'].map(x=><option key={x}>{x}</option>)}
          </select>
          <select aria-label="Řadit součástky" value={sort} onChange={e=>order(e.target.value)}><option value="name">Podle názvu</option><option value="desc">Podle popisu</option></select>
          <label><input type="checkbox" checked={only} onChange={e=>limit(e.target.checked)}/> Jen podle importů</label>
        </div>
        <div className="partGrid">{list.map(({id,name,desc})=>
          <button key={id} data-kind={id} title="Pravým tlačítkem zobrazíš zapojení" onContextMenu={e=>{e.preventDefault();guide(id)}} onClick={()=>{ref.current?.close();choose(id)}}>
            <div>{id==='board'?<div className="miniBoard"/>:<PartArt type={id}/>}</div>
            <strong>{name}</strong><small>{desc}</small>
          </button>)}
          {!list.length&&<p>Žádná shoda. Zkus změnit filtr.</p>}
        </div>
      </section>
      {help&&<WiringGuide type={help} close={()=>guide('')}/>}
    </dialog>
  </>
}
