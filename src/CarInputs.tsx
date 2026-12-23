import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent } from 'react'
import { carSession } from './carSession'
import { usedRegions, widgetOf, type CarSetup } from './carSetup'
import { distanceOf, grayOf, itemKinds, lineWidth, paint, room, shades, startPose, trackPoints, type ItemType, type Pose, type Senses, type Side, type World } from './carWorld'
import { buttonFields, fieldsFor, keyFor, keyLabel, keyText, phrases, readPad, readsKeys, usedKeys, vectorOf, wayOf, type PadState, type Vector, type Way } from './carControls'
import './carInputs.css'

const useCar = () => useSyncExternalStore(carSession.subscribe, carSession.read)
export function Joystick({ value, change, label, look = 'joystick' }: { value: Vector, change: (v: Vector) => void, label: string, look?: string }) {
  const [held, hold] = useState(false)
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), limit = (v: number) => Math.round(Math.max(-1, Math.min(1, v)) * 100)
    change([limit((e.clientX - r.left - r.width / 2) / (r.width * .38)), limit(-(e.clientY - r.top - r.height / 2) / (r.height * .38))])
  }
  return <div className={look} tabIndex={0} role="slider" aria-label={label} aria-valuenow={value[1]} aria-valuemin={-100} aria-valuemax={100} aria-valuetext={'x ' + value[0] + ', y ' + value[1]}
    onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); hold(true); move(e) }} onPointerMove={e => held && move(e)}
    onPointerUp={() => { hold(false); change([0, 0]) }} onPointerCancel={() => { hold(false); change([0, 0]) }}
    onKeyDown={e => { const d = ({ ArrowUp: [0, 100], ArrowDown: [0, -100], ArrowLeft: [-100, 0], ArrowRight: [100, 0] } as Record<string, Vector>)[e.key]; if (d) { e.preventDefault(); change(d) } }}
    onKeyUp={() => change([0, 0])} onBlur={() => change([0, 0])}>
    <i style={{ transform: `translate(${value[0] * .38}px,${-value[1] * .38}px)` }} />
  </div>
}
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
function Cross({ way, go }: { way: Way, go: (w: Way) => void }) {
  return <div className="dpad">{([['forward', '↑', 'vpřed'], ['left', '←', 'vlevo'], ['right', '→', 'vpravo'], ['backward', '↓', 'vzad']] as const).map(([id, sign, name]) =>
    <button key={id} className={id} aria-label={'Směr ' + name} aria-pressed={way === id}
      onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); go(id) }} onPointerUp={() => go('stop')} onPointerCancel={() => go('stop')}
      onKeyDown={e => { if ([' ', 'Enter'].includes(e.key) && !e.repeat) go(id) }} onKeyUp={() => go('stop')} onBlur={() => way !== 'stop' && go('stop')}>{sign}</button>)}</div>
}
function PadPicture({ pad }: { pad: PadState | null }) {
  const stick = (x: number, v: Vector) => <><circle cx={x} cy="42" r="15" className="hollow" /><circle cx={x + v[0] * .08} cy={42 - v[1] * .08} r="8" className={v[0] || v[1] ? 'lit' : 'knob'} /></>
  return <svg className="padPicture" viewBox="0 0 160 90" aria-hidden="true">
    <path d="M36 12H124Q148 14 154 62Q155 86 140 84Q130 82 118 64H42Q30 82 20 84Q5 86 6 62Q12 14 36 12Z" className="body" />
    {stick(42, pad?.left || [0, 0])}{stick(88, pad?.right || [0, 0])}
    {[[126, 50, 'A'], [137, 39, 'B'], [115, 39, 'X'], [126, 28, 'Y']].map(([x, y, name], i) => <g key={name}><circle cx={x} cy={y} r="6.5" className={pad?.buttons[i] ? 'lit' : 'knob'} /><text x={x} y={+y + 3} textAnchor="middle" fontSize="8">{name}</text></g>)}
  </svg>
}
// The room in small, so that the car stays in sight while the student steers.
function SmallRoom({ world, pose }: { world: World, pose: Pose }) {
  return <svg className="smallRoom" viewBox={`-4 -4 ${room.w + 8} ${room.h + 8}`} role="img" aria-label="Malý plán místnosti">
    <rect x="-4" y="-4" width={room.w + 8} height={room.h + 8} fill={world.edge === 'table' ? '#8e98a5' : '#5c4937'} /><rect width={room.w} height={room.h} fill="#fdf6e8" />
    <polyline points={trackPoints(world.track).map(p => p.join()).join(' ')} fill="none" stroke="#1c1a22" strokeWidth={lineWidth + 1} />
    {world.items.map(i => { const s = itemKinds[i.type].size, w = i.w ?? s, h = i.h ?? s; return <rect key={i.id} x={i.x - w / 2} y={i.y - h / 2} width={w} height={h} rx="3" fill={i.type === 'wall' ? '#9a7b5f' : paint[i.value || ''] || '#6d8aa8'} /> })}
    <g transform={`translate(${pose.x} ${pose.y}) rotate(${pose.angle})`}><rect x="-14" y="-10" width="28" height="20" rx="5" fill="#a40d38" /><path d="M2 -6L11 0L2 6Z" fill="white" /></g>
  </svg>
}
// One place for steering. It speaks the language of the program: letters, arrows or fields of the phone.
export function Drive({ code, setup, active }: { code: string, setup: CarSetup, active: boolean }) {
  const { keys, controls, sent, state } = useCar()
  const used = useMemo(() => usedKeys(code), [code]), read = useMemo(() => usedRegions(code).read, [code])
  const typed = readsKeys(code), remote = read.length > 0, live = keys || active && remote
  const [stick, setStick] = useState<Vector>([0, 0]), [pad, setPad] = useState<PadState | null>(null)
  const repeats = useRef<({ key: string, timer: number } | null)[]>([null, null])
  const release = (slot: number) => {
    const old = repeats.current[slot]
    if (!old) return
    window.clearInterval(old.timer)
    repeats.current[slot] = null
    carSession.hold(old.key, false)
  }
  // A held direction repeats its key like a real keyboard, only slower, so that the program keeps up.
  const type = (slot: number, key: string) => {
    if (repeats.current[slot]?.key === key) return
    release(slot)
    if (!key) return
    carSession.key(key)
    carSession.hold(key, true)
    repeats.current[slot] = { key, timer: window.setInterval(() => carSession.key(key), 180) }
  }
  const move = (v: Vector, second = false) => {
    if (!second) setStick(v)
    if (active) for (const [r, x] of Object.entries(fieldsFor(setup, read, v, second))) carSession.control(r, x)
    type(+second, keys ? keyFor(used, wayOf(v), second) : '')
  }
  const press = (i: number, on: boolean) => {
    const field = buttonFields(setup, read)[i]
    if (active && field) {
      if (widgetOf(setup, field) === 'button') carSession.control(field, on)
      else if (on) carSession.control(field, !carSession.view.controls[field])
    }
    const spare = [...used].filter(k => !['w', 'a', 's', 'd', 'i', 'j', 'k', 'l'].includes(k) && !k.startsWith('\x1b['))[i]
    if (keys && on && spare) carSession.key(spare)
  }
  useEffect(() => { if (!live) { release(0); release(1); setStick([0, 0]) } }, [live])
  useEffect(() => () => { release(0); release(1) }, [])
  const act = useRef({ move, press })
  act.current = { move, press }
  useEffect(() => {
    let last: PadState | null = null, timer = 0
    const poll = () => {
      const found = [...navigator.getGamepads?.() || []].find(Boolean)
      const next = found ? readPad(found) : null
      if (JSON.stringify(next) === JSON.stringify(last)) return
      const old = last || { left: [0, 0], right: [0, 0], buttons: [] }, now = next || { left: [0, 0] as Vector, right: [0, 0] as Vector, buttons: [] }
      if (String(old.left) !== String(now.left)) act.current.move(now.left)
      if (String(old.right) !== String(now.right)) act.current.move(now.right, true)
      for (const i of [0, 1, 2, 3]) if (!!old.buttons[i] !== !!now.buttons[i]) act.current.press(i, !!now.buttons[i])
      last = next
      setPad(next)
      if (!next) { window.clearInterval(timer); timer = 0 }
    }
    const begin = () => { if (!timer) timer = window.setInterval(poll, 40); poll() }
    window.addEventListener('gamepadconnected', begin)
    if ([...navigator.getGamepads?.() || []].some(Boolean)) begin()
    return () => { window.removeEventListener('gamepadconnected', begin); window.clearInterval(timer) }
  }, [])
  const widgets = read.map(r => widgetOf(setup, r)), way = wayOf(stick)
  const got = [...typed ? sent.slice(-4).map(k => 'readkey() → ' + keyText(k)) : [], ...remote && active ? read.map(r => 'get("' + r + '") → ' + (typeof controls[r] === 'boolean' ? controls[r] ? 'True' : 'False' : JSON.stringify(controls[r]))) : []]
  return <section className={typed || remote ? 'early' : ''} aria-label="Ovládání" data-jump="Ovládání">
    <h4>Ovládání {live ? '· program poslouchá ovládání' : ''}</h4>
    <p>{!typed && !remote ? <>Program zatím žádné ovládání nečte. Klávesy přečte blok <b>stisknutá klávesa</b> ze skupiny Klávesnice, joystick a tlačítka blok <b>stav prvku</b> ze skupiny Dálkové ovládání.</>
      : !live ? 'Spusť simulaci. Kříž, páčka i gamepad pak posílají programu ' + (typed ? 'stejné klávesy jako klávesnice.' : 'stejné hodnoty jako telefon s ovladačem.')
        : typed ? 'Podržený směr posílá ' + (['forward', 'left', 'backward', 'right'] as Way[]).map(w => keyLabel(keyFor(used, w))).join(', ') + ' stále dokola. Po puštění auto zastaví jen tehdy, když to program umí.' : 'Páčka mění pole telefonu, které program čte.'}</p>
    <div className={'drivePad' + (live ? '' : ' asleep')}>
      <figure><SmallRoom world={setup.world} pose={state?.pose || startPose(setup.world)} /><figcaption>Místnost</figcaption></figure>
      {!widgets.includes('dpad') && <figure><Cross way={way} go={w => live && move(vectorOf[w])} /><figcaption>Směrový kříž</figcaption></figure>}
      {!widgets.includes('joystick') && <figure><Joystick look="stick" label="Páčka řízení" value={stick} change={v => live && move(v)} /><figcaption>Páčka</figcaption></figure>}
      <figure><PadPicture pad={pad} /><figcaption>{pad ? 'Gamepad připojen' : 'Gamepad: připoj ho a stiskni na něm tlačítko'}</figcaption></figure>
    </div>
    {live && <output className="received" aria-label="Co program dostává">{got.length ? got.map((t, i) => <code key={i}>{t}</code>) : 'Program čeká na první vstup.'}{remote && state?.remote.on === false && ' Ovladač se ještě nespustil.'}</output>}
  </section>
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
