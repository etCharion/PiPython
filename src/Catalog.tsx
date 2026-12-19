import { WiringGuide } from './WiringGuide'
import { forPalette } from './python'
import { useState, useRef } from 'react'
import { kinds } from './model'
import { sensors } from './sensors'
import { kit,kitModules } from './kit'
import { PartArt } from './PartArt'
import { adjustable } from './simulation'

const descriptions:Record<string,string>={
  bar:'Ukazatel úrovně',seven:'Číslicový displej',shift:'Rozšíření digitálních výstupů',
  lcd:'Textový displej',pir:'Pohybový senzor',switchDC:'Spínač motoru',supply:'Napájení motoru',
  pump:'Vodní čerpadlo',cap:'Vyhlazení napětí',diode:'Usměrňovací dioda',flyback:'Ochrana při vypnutí motoru',
  usb:'Napájecí adaptér',light:'Světelný senzor',sound:'Zvukový senzor',relay:'Reléový spínač',ranger:'Ultrazvukový dálkoměr',
  climate:'Teploměr a vlhkoměr',rgb:'Tříbarevná dioda',led:'Světelná dioda',button:'Tlačítkový vstup',res:'Omezení proudu',
  ldr:'Snímač světla',pot:'Otočný ovladač',buzz:'Zvuková signalizace',tm:'Čtyřmístný displej',board:'Další nepájivé pole',
  sht31:'Teploměr a vlhkoměr',bme280:'Barometr, teploměr a vlhkoměr',lis3dh:'Senzor náklonu',bh1750:'Měřič osvětlení',vl53l0x:'Laserový dálkoměr'
}
const needs:Record<string,string[]> = {
  board:[],res:[],cap:[],diode:[],flyback:[],supply:[],usb:[],pump:['PWM','Pin'],
  led:['Pin','PWM'],rgb:['Pin','PWM'],button:['Pin'],pir:['Pin'],relay:['Pin'],switchDC:['Pin','PWM'],
  pot:['ADC'],ldr:['ADC'],light:['ADC'],sound:['ADC'],buzz:['PWM'],tm:['tm1637.TM1637'],
  ...Object.fromEntries(Object.keys(kit).map((id,i)=>[id,['pie_kit.'+kitModules[i]]])),
  ...Object.fromEntries(Object.entries(sensors).map(([id,s])=>[id,['pie_i2c.'+s.model]]))
}
export function importedParts(code:string) {
  const modules=new Set<string>()
  for(const [,module,names] of forPalette(code).matchAll(/^from\s+(\w+)\s+import\s+([^#\n]+)/gm))
    for(const n of names.split(',')) modules.add(module+'.'+n.trim().split(/\s/)[0])
  return (type:string)=>needs[type]?.some(name=>{
    const full=name.includes('.')?name:'machine.'+name
    return modules.has(full)||modules.has(full.split('.')[0]+'.*')
  })||needs[type]?.length===0
}
const normalize=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
export function Catalog({code,choose}:{code:string,choose:(key:string)=>void}) {
  const ref=useRef<HTMLDialogElement>(null)
  const [query,search]=useState(''),[group,filter]=useState(''),[only,limit]=useState(false),[sort,order]=useState('name')
  const [help,guide]=useState('')
  const available=importedParts(code)
  const list=['board',...Object.keys(kinds)].map(id=>({
    id,name:id==='board'?'Breadboard':sensors[id]?.model||kinds[id][0],desc:descriptions[id]||kinds[id][0],
    category:needs[id]?.length===0?'Pasivní a napájení':adjustable(id)?'Vstupy a čidla':'Výstupy a moduly'
  })).filter(item=>(!group||item.category===group)&&(!only||available(item.id))&&normalize(item.name+' '+item.desc).includes(normalize(query)))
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
