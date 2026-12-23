import {useState} from 'react'
import {LedResistor} from './Electronics'
import {boardText,piHeader,piTooltip} from './piBoard'
// The header as it lies on the board, odd numbers on the left when the USB ports point down.
export function PiPinout({ends}:{ends:string[]}){
  const example=ends.join(' ').match(/\bGPIO(\d+)\b/)?.[1]
  const [selected,select]=useState(piHeader.indexOf('GP'+(example||17)))
  const name=(i:number)=>piHeader[i]==='VBUS'?'5V':boardText(piHeader[i])
  return <section className="electronics">
    <details><summary>Mapa vývodů Raspberry Pi 4</summary>
      <p>Porty USB míří dolů. Vyber vývod podle fyzického čísla. Malinově je označený tvůj výběr.</p>
      <div className="pinMap">{piHeader.map((pin,i)=>
        <button key={i} aria-pressed={i===selected} onClick={()=>select(i)} data-ground={pin==='GND'}>
          {i%2?name(i)+' · '+(i+1):(i+1)+' · '+name(i)}
        </button>)}</div>
      <p aria-live="polite"><b>{piTooltip('P'+(selected+1))}</b>{piHeader[selected].startsWith('GP')?'. V Pythonu použij číslo '+piHeader[selected].slice(2)+', například LED('+piHeader[selected].slice(2)+').':'.'}</p>
    </details>
    <LedResistor/>
  </section>
}
