import {WikiText,WikiLink} from './wikiLinks'
import {Electronics} from './Electronics'
import { useEffect, useRef } from 'react'
import {partInfo} from './piRegistry'
import {onCar} from './platform'
import {PiPinout} from './PiPinout'
export {plans} from './registry'
import { PartArt } from './PartArt'

export function WiringGuide({type,close}:{type:string,close:()=>void}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    ref.current?.showModal()
    window.addEventListener('pipython:wiki',close)
    return ()=>window.removeEventListener('pipython:wiki',close)
  },[close])
  const {title:name,pins,ends,imports,extra,guide,driver}=partInfo(type)
  return <dialog className="wiringGuide" ref={ref} aria-label={'Zapojení · '+name} onClose={close}
    onClick={e=>{e.stopPropagation();if(e.target===ref.current)close()}}>
    <div>
      <button aria-label="Zavřít zapojení" onClick={close}>×</button>
      {type!=='board'&&<div className="guideArt"><PartArt type={type}/></div>}
      <h3>{name}</h3>
      <b>Co potřebuješ</b>
      <WikiText text={extra||'Stačí propojovací vodiče.'}/>
      <b>Schéma zapojení · příklad</b>
      <ol>{pins.map((label,i)=><li key={i}><b><WikiText inline text={label}/></b> → <WikiText inline text={ends[i]}/></li>)}</ol>
      {guide&&guide!==extra&&<WikiText text={guide}/>}
      {onCar()?<PiPinout ends={ends}/>:<Electronics ends={ends}/>}
      <p><WikiLink id={'c:'+type} label="Otevřít součástku ve wiki"/></p>
      <b>Importy</b><pre>{imports}</pre>
      {driver&&<small>{onCar()?'Knihovnu '+driver+' pošle aplikace do Raspberry Pi spolu s programem.':'Na Pico přenes soubor '+driver+'.'}</small>}
    </div>
  </dialog>
}
