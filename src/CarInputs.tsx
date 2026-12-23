import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent } from 'react'
import { carSession } from './carSession'
import type { CarSetup } from './carSetup'
import { distanceOf, grayOf, itemKinds, shades, startPose, type ItemType, type Pose, type Senses, type Side, type World } from './carWorld'
import { keyLabel, phrases, usedKeys } from './carControls'
import './carInputs.css'

const useCar = () => useSyncExternalStore(carSession.subscribe, carSession.read)
const crosses: string[][] = [['w', 'a', 's', 'd'], ['i', 'j', 'k', 'l'], ['\x1b[A', '\x1b[D', '\x1b[B', '\x1b[C']]
const places = ['forward', 'left', 'backward', 'right']
// The keyboard as a picture. It lights the held keys and marks the keys that the program compares.
export function KeyPicture({ code }: { code: string }) {
  const { keys, held } = useCar()
  const used = useMemo(() => usedKeys(code), [code])
  const common = [...crosses.flat(), ' ', '\x1b', '\r', '\x03']
  const more = [...used].filter(k => !common.includes(k))
  const cap = (k: string, place = '') => <button key={k} disabled={!keys} aria-pressed={held.includes(k)} className={place + (used.has(k) ? ' used' : '')}
    title={used.has(k) ? 'Program tuto klávesu porovnává' : undefined} onClick={() => carSession.key(k)}>{keyLabel(k)}</button>
  return <>
    <div className="keyPicture">
      {crosses.map((c, i) => <div className="keyCross" key={i}>{c.map((k, n) => cap(k, places[n]))}</div>)}
      <div className="keyRow">{['\x1b', ' ', '\r', ...more, '\x03'].map(k => cap(k))}</div>
    </div>
    {used.size > 0 && <p className="inputHint">Tučně orámované klávesy program porovnává.</p>}
  </>
}
const near = 122, far = 288
const toX = (d: number) => near + Math.sqrt(Math.min(400, Math.max(0, d)) / 400) * (far - near)
const toDistance = (x: number) => Math.round(Math.max(2, Math.min(400, ((x - near) / (far - near)) ** 2 * 400)))
function SensorMap({ distance, gray, pose, camera, reads, move }: { distance: number, gray: number[], pose: Pose, camera: boolean, reads: { distance?: boolean, gray?: boolean }, move: (d: number) => void }) {
  const svg = useRef<SVGSVGElement>(null), [held, hold] = useState(false)
  const drag = (e: PointerEvent) => move(toDistance(new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse()).x))
  const x = distance < 0 ? 0 : toX(distance)
  const wheel = (cx: number, cy: number, power: number, turn = 0) => <g transform={`translate(${cx} ${cy}) rotate(${turn})`}><rect x="-13" y="-6" width="26" height="12" rx="3" className={power ? 'wheelOn' : 'wheel'} />{!!power && <path d={power > 0 ? 'M-4 -3L4 0L-4 3Z' : 'M4 -3L-4 0L4 3Z'} fill="white" />}</g>
  return <svg ref={svg} className="sensorMap" viewBox="0 0 300 150" role="group" aria-label="Auto shora a jeho čidla">
    <path d={`M${near - 6} 70L${far} 22V118Z`} className={reads.distance ? 'beam on' : 'beam'} />
    {wheel(28, 34, pose.left)}{wheel(28, 106, pose.right)}{wheel(88, 34, pose.left, pose.steer)}{wheel(88, 106, pose.right, pose.steer)}
    <rect x="12" y="42" width="98" height="56" rx="10" className="chassis" />
    <g transform={`translate(66 70) rotate(${pose.pan})`}><path d="M6 0L30 -15V15Z" className={camera ? 'lens on' : 'lens'} /><rect x="-10" y="-9" width="19" height="18" rx="4" fill="#1d2b3b" /></g>
    <path d="M108 58h8v9h-8zM108 73h8v9h-8z" fill="#334" />
    {gray.map((v, i) => <circle key={i} cx="98" cy={52 + i * 18} r="6" fill={`hsl(35 12% ${Math.round(Math.max(6, Math.min(96, v / 15)))}%)`} className={reads.gray ? 'shade on' : 'shade'} />)}
    <text x="24" y="74" className="onCar">{pose.steer ? Math.round(pose.steer) + '°' : ''}</text>
    {distance < 0 ? <text x={(near + far) / 2 + 12} y="74" textAnchor="middle">bez ozvěny</text>
      : <g className="obstacle" tabIndex={0} role="slider" aria-label="Překážka před ultrazvukem" aria-valuemin={2} aria-valuemax={400} aria-valuenow={Math.round(distance)} aria-valuetext={Math.round(distance) + ' cm'}
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); hold(true) }} onPointerMove={e => held && drag(e)} onPointerUp={() => hold(false)} onPointerCancel={() => hold(false)}
        onKeyDown={(e: KeyboardEvent) => { const d = ({ ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 } as Record<string, number>)[e.key]; if (d) { e.preventDefault(); move(Math.max(2, Math.min(400, Math.round(distance) + d))) } }}>
        <rect x={x} y="42" width="12" height="56" rx="4" /><text x={Math.min(270, Math.max(140, x + 6))} y="136" textAnchor="middle">{Math.round(distance)} cm</text>
      </g>}
  </svg>
}
const floors: [string, number[]][] = [['podlaha', [shades.floor, shades.floor, shades.floor]], ['čára vlevo', [shades.line, shades.floor, shades.floor]], ['čára uprostřed', [shades.floor, shades.line, shades.floor]], ['čára vpravo', [shades.floor, shades.floor, shades.line]], ['okraj nebo zvednuté auto', [shades.cliff, shades.cliff, shades.cliff]]]
const cards = (Object.keys(itemKinds) as ItemType[]).filter(t => t !== 'wall').flatMap(t => (itemKinds[t].values || [[itemKinds[t].value, '']]).map(([v, name]) => [t + '|' + (t === 'qr' ? '' : v), itemKinds[t].label + (name ? ' · ' + name : '')]))
// Everything the car can feel, changed by hand instead of by the room.
export function SensorDesk({ setup, change, code, active }: { setup: CarSetup, change: (next: CarSetup) => void, code: string, active: boolean }) {
  const { state, ask, hearing, inputs } = useCar()
  const [words, say] = useState('')
  const world = setup.world, senses = world.senses || {}, pose = state?.pose || startPose(world)
  const live = active && state?.sensed
  const distance = live ? state.sensed.distance : distanceOf(world, pose), gray = live ? state.sensed.gray : grayOf(world, pose)
  const reads = active && state?.read || {}, listening = hearing || ask?.kind === 'listen'
  const set = (part: Partial<Senses>) => {
    const next = Object.fromEntries(Object.entries({ ...senses, ...part }).filter(([, v]) => v)) as Senses
    const { senses: _, ...rest } = world
    change({ ...setup, world: { ...rest, ...(Object.keys(next).length ? { senses: next } : {}) } })
  }
  const mark = (on?: boolean) => on && <em>program čte</em>
  const user = state?.parts.USER, down = (inputs.USER ?? 1) === 0
  const tap = (v: number) => carSession.input('USER', v)
  const speak = (text: string) => { if (listening && text.trim()) { carSession.answer(text); say('') } }
  return <section className="sensorDesk" aria-label="Senzory" data-jump="Senzory">
    <h4>Senzory</h4>
    <p>Bez zásahu čidla měří místnost. Tady jim můžeš podstrčit vlastní podnět, i za jízdy.</p>
    <SensorMap distance={distance} gray={gray} pose={pose} camera={!!state?.camera.on && active} reads={reads} move={d => set({ distance: { mode: 'set', value: d } })} />
    <div className="sense"><b>Ultrazvuk</b>{mark(reads.distance)}
      <select aria-label="Co měří ultrazvuk" value={senses.distance?.mode || 'room'} onChange={e => set({ distance: e.target.value === 'room' ? undefined : { mode: e.target.value as 'set', value: Math.max(2, Math.round(distance)) } })}>
        <option value="room">místnost</option><option value="set">překážku podle mě</option><option value="wave">ruku, která se blíží a vzdaluje</option><option value="none">nic, ozvěna se nevrátí</option></select>
      {senses.distance?.mode === 'set' && <label><input type="range" aria-label="Vzdálenost překážky" min="2" max="400" value={senses.distance.value} onChange={e => set({ distance: { mode: 'set', value: +e.target.value } })} /> {senses.distance.value} cm</label>}
    </div>
    <div className="sense"><b>Čidla čáry</b>{mark(reads.gray)}
      <select aria-label="Co vidí čidla čáry" value={!senses.gray ? 'room' : String(floors.findIndex(([, v]) => String(v) === String(senses.gray)))} onChange={e => set({ gray: e.target.value === 'room' ? undefined : floors[+e.target.value]?.[1] || [...gray] })}>
        <option value="room">místnost</option>{floors.map(([name], i) => <option key={name} value={i}>{name}</option>)}<option value="-1">vlastní hodnoty</option></select>
      {senses.gray && <div className="grays">{['levé', 'střední', 'pravé'].map((name, i) => <label key={name}>{name}<input type="range" aria-label={'Čidlo čáry ' + name} min="0" max="4095" value={senses.gray![i]} onChange={e => set({ gray: senses.gray!.map((v, n) => n === i ? +e.target.value : v) })} /> {senses.gray![i]}</label>)}</div>}
    </div>
    <div className="sense"><b>Kamera</b>{active && state && !state.camera.on && <small>vypnutá</small>}
      <select aria-label="Co ukázat kameře" value={senses.shown ? senses.shown.type + '|' + (senses.shown.type === 'qr' ? '' : senses.shown.value) : ''} onChange={e => {
        const [type, value] = e.target.value.split('|')
        set({ shown: type ? { type: type as ItemType, value: value || itemKinds[type as ItemType].value, side: senses.shown?.side || 'middle' } : undefined })
      }}><option value="">nic neukazovat</option>{cards.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
      {senses.shown && <select aria-label="Kde v obraze" value={senses.shown.side} onChange={e => set({ shown: { ...senses.shown!, side: e.target.value as Side } })}><option value="left">vlevo</option><option value="middle">uprostřed</option><option value="right">vpravo</option></select>}
      {senses.shown?.type === 'qr' && <input aria-label="Text ukázaného QR kódu" maxLength={200} value={senses.shown.value} onChange={e => set({ shown: { ...senses.shown!, value: e.target.value } })} />}
    </div>
    <div className="sense"><b>Mikrofon</b>{listening ? <em>program poslouchá</em> : <small>program teď neposlouchá</small>}
      <form onSubmit={e => { e.preventDefault(); speak(words) }}><input aria-label="Řekni autu" placeholder="Řekni autu…" disabled={!listening} value={words} onChange={e => say(e.target.value)} /><button disabled={!listening}>Říct</button></form>
      {phrases(code).map(t => <button key={t} disabled={!listening} onClick={() => speak(t)}>{t}</button>)}
    </div>
    <div className="sense"><b>Tlačítko USER</b>{mark(!!user && active)}
      <button disabled={!active} aria-pressed={down} aria-label="Tlačítko USER na Robot HAT" onPointerDown={() => tap(0)} onPointerUp={() => tap(1)} onPointerLeave={() => down && tap(1)}
        onKeyDown={e => { if ([' ', 'Enter'].includes(e.key) && !e.repeat) tap(0) }} onKeyUp={() => tap(1)}>{down ? 'Stisknuto' : 'Podrž'}</button>
      <small>Pin("USER") dává v klidu 1, při stisku 0.</small>
    </div>
    <div className="sense"><b>Baterie</b>{mark(reads.battery)}
      <label><input type="range" aria-label="Napětí baterie" min="5" max="8.6" step="0.1" value={world.battery} onChange={e => change({ ...setup, world: { ...world, battery: +e.target.value } })} /> {world.battery.toFixed(1)} V</label>{world.battery < 7 && <small>slabá, skutečné auto nabij</small>}
    </div>
    {world.senses && <button onClick={() => set({ distance: undefined, gray: undefined, shown: undefined })}>Vrátit čidla do místnosti</button>}
  </section>
}
// Ready positions of the accelerometer, each as the pull of the Earth in g.
export function Tilt({ set }: { set: (v: number[]) => void }) {
  const timer = useRef(0)
  useEffect(() => () => window.clearInterval(timer.current), [])
  const shake = () => {
    let left = 14
    window.clearInterval(timer.current)
    timer.current = window.setInterval(() => {
      if (left--) return set([0, 1, 2].map(i => Math.round((Math.random() * 3 - 1.5 + +(i === 2)) * 100) / 100))
      window.clearInterval(timer.current)
      set([0, 0, 1])
    }, 70)
  }
  return <span className="tilts">{([['rovně', [0, 0, 1]], ['osa x dolů', [1, 0, 0]], ['osa y dolů', [0, 1, 0]], ['vzhůru nohama', [0, 0, -1]]] as [string, number[]][]).map(([name, v]) => <button key={name} onClick={() => { window.clearInterval(timer.current); set(v) }}>{name}</button>)}<button onClick={shake}>zatřes</button></span>
}
