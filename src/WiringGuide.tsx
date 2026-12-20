import {Electronics} from './Electronics'
import { useEffect, useRef } from 'react'
import {registry} from './registry'
export {plans} from './registry'
import { PartArt } from './PartArt'

export function WiringGuide({type,close}:{type:string,close:()=>void}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{ref.current?.showModal()},[])
  const {title:name,pins,ends,imports,extra,guide,driver}=registry[type]
  return <dialog className="wiringGuide" ref={ref} aria-label={'Zapojení · '+name} onClose={close}
    onClick={e=>{e.stopPropagation();if(e.target===ref.current)close()}}>
    <div>
      <button aria-label="Zavřít zapojení" onClick={close}>×</button>
      {type!=='board'&&<div className="guideArt"><PartArt type={type}/></div>}
      <h3>{name}</h3>
      <b>Co potřebuješ</b>
      <p>{extra||'Stačí propojovací vodiče.'}</p>
      <b>Schéma zapojení · příklad</b>
      <dl>{pins.map((label,i)=><div key={i}><dt>{label}</dt><dd>{ends[i]}</dd></div>)}</dl>
      {guide&&guide!==extra&&<p>{guide}</p>}
      <Electronics ends={ends}/>
      <b>Importy</b><pre>{imports}</pre>
      {driver&&<small>Na Pico přenes soubor {driver}.</small>}
    </div>
  </dialog>
}
