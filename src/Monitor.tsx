import { useState } from 'react'
import { entries, type Trace } from './trace'

export function Variables({trace}:{trace:Trace}) {
  const old = new Map(entries(trace.previous))
  const rows = entries(trace.vars)
  if (!rows.length) return <p className="monitorEmpty">Zatím žádné hodnoty. Zkus přiřadit číslo do proměnné a udělat další krok.</p>
  return <div className="variables">
    <strong>{trace.local ? 'Ve funkci' : 'V programu'}</strong>
    {rows.map(([name,value]) => <code key={name} className={old.get(name) !== value ? 'changed' : ''}>
      {name} = {old.has(name) && old.get(name) !== value && <span>{old.get(name)} → </span>}{value}
    </code>)}
  </div>
}

export function Graph({trace}:{trace:Trace}) {
  const [picked,pick] = useState('')
  const keys = Object.keys(trace.history)
  if (!keys.length) return <p className="monitorEmpty">Graf potřebuje číslo uložené v proměnné. Spusť třeba ukázku Barometr a změň tlak.</p>
  const name = keys.includes(picked) ? picked : keys[0]
  const data = trace.history[name]
  const low = Math.min(...data), high = Math.max(...data)
  const x = (i:number) => 4 + 492*i / Math.max(data.length-1,1)
  const y = (v:number) => high === low ? 41 : 75 - 68*(v-low)/(high-low)
  const value = data.at(-1)!
  return <div className="graph">
    <div><select aria-label="Proměnná v grafu" value={name} onChange={e=>pick(e.target.value)}>
      {keys.map(k=><option key={k}>{k}</option>)}
    </select><output>{value}</output>
    <small>Posledních {data.length} vzorků</small></div>
    <div className="limits"><span>{high}</span><span>{low}</span></div>
    <svg role="img" aria-label={name + ', minimum ' + low + ', maximum ' + high} viewBox="0 0 500 82" preserveAspectRatio="none">
      <path d="M0 7H500 M0 41H500 M0 75H500" stroke="#45526b" strokeDasharray="4 4"/>
      <polyline fill="none" stroke="#59e5c1" strokeWidth="2.5" vectorEffect="non-scaling-stroke" points={data.map((v,i)=>x(i)+','+y(v)).join(' ')}/>
      <circle cx={x(data.length-1)} cy={y(value)} r="4" fill="#ffd385"/>
    </svg>
  </div>
}
