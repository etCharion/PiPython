import {useState} from 'react'
import {physical} from './model'
import {gpioPins} from './sensors'

const colors=['#21222b','#85472f','#cc2a37','#f78e28','#f8da40','#118758','#2761bf','#843cac','#838995','#fff']
const names=['černá','hnědá','červená','oranžová','žlutá','zelená','modrá','fialová','šedá','bílá']
export function resistor(vf:number,ma:number){
  if(!(vf>0&&vf<3.3&&ma>=1&&ma<=4))return
  const minimum=(3.3-vf)*1000/ma
  const ohms=[100,1000,10000].flatMap(n=>[10,12,15,18,22,27,33,39,47,56,68,82].map(v=>n*v/10))
    .find(v=>v*.95>=minimum)!
  const digits=String(ohms)
  return {minimum,ohms,bands:[+digits[0],+digits[1],digits.length-2]}
}
export function Electronics({ends}:{ends:string[]}){
  return <section className="electronics"><PicoPinout ends={ends}/><LedResistor/></section>
}
function PicoPinout({ends}:{ends:string[]}){
  const example=ends.join(' ').match(/\bGP\d+\b/)?.[0]
  const [selected,select]=useState(physical.indexOf(example||'GP4'))
  const pin=physical[selected],gp=Number(pin.slice(2))
  const digital=pin.startsWith('GP')&&gpioPins.includes(gp)
  return <details><summary>Mapa vývodů Pico W / WH</summary>
      <p>USB nahoře. Vyber vývod podle fyzického čísla. Malinově je označený tvůj výběr.</p>
      <div className="pinMap">{Array.from({length:20},(_,i)=>[i,39-i]).flat().map(i=>
        <button key={i} aria-pressed={i===selected} onClick={()=>select(i)} data-ground={physical[i].includes('GND')}>
          {i<20?(i+1)+' · '+physical[i]:physical[i]+' · '+(i+1)}
        </button>)}</div>
      <p aria-live="polite"><b>{selected+1} · {pin}</b> {digital?'Digitální vstup, výstup a PWM. I²C '+Math.floor(gp%4/2)+' '+(gp%2?'SCL':'SDA')+'. '+(gp>=26?'Analogový vstup ADC'+(gp-26)+'. ':'')+'V Pythonu použij Pin('+gp+').':pin.includes('GND')?'Zem obvodu.':pin==='3V3'?'Napájecí výstup 3,3 V.':'Speciální vývod. Nepoužívej jako GPIO.'}</p>
    </details>
}
export function LedResistor(){
  const [vf,voltage]=useState('2')
  const [ma,current]=useState('3')
  const result=resistor(Number(vf),Number(ma))
  return <details><summary>Rezistor pro LED a barevné proužky</summary>
      <p>Jedna LED na 3,3 V. Úbytek napětí zjisti z dokumentace LED.</p>
      <label>Úbytek LED (V)<input type="number" step="0.1" min="0.1" max="3.2" value={vf} onChange={e=>voltage(e.target.value)}/></label>
      <label>Cílový proud (1–4 mA)<input type="number" min="1" max="4" value={ma} onChange={e=>current(e.target.value)}/></label>
      {result?<div aria-live="polite"><p>R = (3,3 − {vf}) × 1000 / {ma} ≈ {Math.round(result.minimum)} Ω. S rezervou pro toleranci ±5 % zvol <b>{result.ohms} Ω</b>.</p>
        <svg viewBox="0 0 240 42" width="100%" height="42" aria-hidden="true">
          <path d="M0 21H240" stroke="#82929e" strokeWidth="5"/>
          <rect x="44" y="5" width="152" height="32" fill="#edcf99" rx="11"/>
          {[...result.bands,10].map((n,i)=><rect key={i} x={[63,86,109,166][i]} y="5" width="10" height="32" fill={colors[n]||'#b38a27'}/>)}
        </svg><p>{result.bands.map(n=>names[n]).join(' · ')} · zlatá</p>
        <small>První dvě barvy tvoří číslo, třetí určuje počet nul a zlatá toleranci.</small></div>:<p>Zadej napětí mezi 0 a 3,3 V a proud 1 až 4 mA.</p>}
    </details>
}
