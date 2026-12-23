import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type PointerEvent, type KeyboardEvent } from 'react'
import { itemKinds, lineWidth, look, paint, room, shade, sonar, startPose, trackPoints, type Item, type ItemType, type Pose, type Seen, type Track, type World } from './carWorld'
import { regions, usedRegions, widgetNames, widgetOf, type CarSetup, type Widget } from './carSetup'
import { carSession, type CarState, type Part } from './carSession'

const useCar = () => useSyncExternalStore(carSession.subscribe, carSession.read)
const signs: Record<string, string> = { stop: 'STOP', left: '←', right: '→', forward: '↑' }
const things: Record<string, string> = { bottle: '🍾', cup: '☕', cat: '🐈', dog: '🐕', chair: '🪑', book: '📕', 'potted plant': '🪴', 'teddy bear': '🧸' }
const nameOf = (type: ItemType, value?: string) => itemKinds[type].label + (value && type !== 'wall' ? ' · ' + (itemKinds[type].values?.find(([v]) => v === value)?.[1] || value) : '')

// One picture of a thing, the same on the plan and in the camera. The box has 100 × 100 points.
function Thing({ type, value = '' }: { type: ItemType, value?: string }) {
  if (type === 'wall') return <rect width="100" height="100" fill="#9a7b5f" stroke="#64482f" strokeWidth="3" />
  if (type === 'color') return <rect width="100" height="100" rx="6" fill={paint[value]} stroke="#3335" strokeWidth="3" />
  if (type === 'face') return <><ellipse cx="50" cy="50" rx="42" ry="50" fill="#f0c49c" /><path d="M8 42Q12 0 50 0T92 42Q70 20 8 42" fill="#6a412a" /><circle cx="34" cy="50" r="5" /><circle cx="66" cy="50" r="5" /><path d="M32 72Q50 88 68 72" fill="none" stroke="#8a3b2e" strokeWidth="5" /></>
  if (type === 'sign') return <><circle cx="50" cy="50" r="49" fill={value === 'stop' ? '#c8202f' : '#1762b8'} stroke="white" strokeWidth="5" /><text x="50" y="52" fill="white" fontSize={value === 'stop' ? 30 : 74} fontWeight="700" textAnchor="middle" dominantBaseline="middle">{signs[value]}</text></>
  if (type === 'qr') return <><rect width="100" height="100" fill="white" stroke="#222" strokeWidth="3" />{[[10, 10], [66, 10], [10, 66]].map(([x, y]) => <g key={x + '-' + y}><rect x={x} y={y} width="24" height="24" /><rect x={x + 4} y={y + 4} width="16" height="16" fill="white" /><rect x={x + 8} y={y + 8} width="8" height="8" /></g>)}{[...Array(26).keys()].map(i => <rect key={i} x={40 + (i * 37 % 52)} y={12 + (i * 23 % 78)} width="7" height="7" />)}</>
  if (type === 'hand') return <text x="50" y="58" fontSize="100" textAnchor="middle" dominantBaseline="middle">✋</text>
  if (type === 'body') return <><circle cx="50" cy="12" r="11" fill="#f0c49c" /><rect x="30" y="25" width="40" height="36" rx="9" fill="#28678a" /><path d="M31 30L15 55M69 30L85 55M41 60L36 98M59 60L64 98" stroke="#28475a" strokeWidth="11" strokeLinecap="round" /></>
  return <text x="50" y="58" fontSize="92" textAnchor="middle" dominantBaseline="middle">{things[value]}</text>
}
export function Scene({ seen, detectors = {}, vflip = false, hflip = false, tilt = 0 }: { seen: Seen[], detectors?: Record<string, any>, vflip?: boolean, hflip?: boolean, tilt?: number }) {
  const horizon = Math.max(0, Math.min(480, 210 + tilt * 9))
  const found = (s: Seen) => s.type === 'color' ? detectors.color === s.value : s.type === 'face' ? detectors.face || detectors.objects : s.type === 'sign' ? detectors.traffic : s.type === 'qr' ? detectors.qr && s.w >= 40 : s.type === 'hand' ? detectors.hands : s.type === 'body' ? detectors.pose || detectors.objects : s.type === 'object' && detectors.objects
  return <svg className="carScene" viewBox="0 0 640 480" role="img" aria-label={'Obraz kamery. ' + (seen.length ? 'Vidí: ' + seen.map(s => nameOf(s.type, s.value)).join(', ') : 'Nic zvláštního nevidí.')}>
    <rect width="640" height="480" fill="#dfeaf0" />
    <rect y={vflip ? 0 : horizon} width="640" height={vflip ? 480 - horizon : 480 - horizon} fill="#cdb797" />
    {[...seen].sort((a, b) => b.distance - a.distance).map((s, i) => <g key={i}>
      <g transform={`translate(${s.x - s.w / 2} ${s.y - s.h / 2}) scale(${s.w / 100} ${s.h / 100})` + (hflip || vflip ? ` translate(50 50) scale(${hflip ? -1 : 1} ${vflip ? -1 : 1}) translate(-50 -50)` : '')}><Thing type={s.type} value={s.value} /></g>
      {found(s) && <><rect x={s.x - s.w / 2} y={s.y - s.h / 2} width={s.w} height={s.h} fill="none" stroke="#e8112d" strokeWidth="5" /><text x={s.x - s.w / 2 + 4} y={Math.max(24, s.y - s.h / 2 - 8)} fontSize="22" fontWeight="700" fill="#b00c22" stroke="white" strokeWidth="4" paintOrder="stroke">{nameOf(s.type, s.value)}</text></>}
    </g>)}
  </svg>
}
function CarShape({ pose }: { pose: Pose }) {
  const wheel = (x: number, y: number, turn = 0) => <rect x="-2.6" y="-1.3" width="5.2" height="2.6" rx=".8" fill="#26242c" transform={`translate(${x} ${y}) rotate(${turn})`} />
  return <>
    {wheel(6.5, -7, pose.steer)}{wheel(6.5, 7, pose.steer)}{wheel(-6, -7.4)}{wheel(-6, 7.4)}
    <rect x="-10" y="-5.6" width="20" height="11.2" rx="2.5" fill="#a40d38" stroke="#5f0820" strokeWidth=".6" />
    <path d="M10 -3.4h1.4v2.8H10zM10 .6h1.4v2.8H10z" fill="#334" />
    <g transform={`translate(6 0) rotate(${pose.pan})`}><path d="M2 0L26 -13V13Z" fill="#ffd23c55" /><rect x="-2.4" y="-2.6" width="5" height="5.2" rx="1" fill="#1d2b3b" /></g>
  </>
}
const at = (svg: SVGSVGElement, e: PointerEvent) => {
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse())
  return { x: Math.round(Math.max(0, Math.min(room.w, p.x))), y: Math.round(Math.max(0, Math.min(room.h, p.y))) }
}
function Plan({ world, pose, chosen, choose, change }: { world: World, pose: Pose, chosen: string, choose: (id: string) => void, change: (w: World) => void }) {
  const svg = useRef<SVGSVGElement>(null), grab = useRef({ dx: 0, dy: 0 })
  const [draft, drag] = useState<{ id: string, x: number, y: number } | null>(null)
  const put = (id: string, x: number, y: number) => change(id === 'car' ? { ...world, start: { ...world.start, x, y } } : { ...world, items: world.items.map(i => i.id === id ? { ...i, x, y } : i) })
  const handlers = (id: string, x: number, y: number) => ({
    tabIndex: 0, role: 'button', 'aria-pressed': chosen === id,
    onFocus: () => choose(id),
    onPointerDown: (e: PointerEvent<SVGGElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId)
      const p = at(svg.current!, e)
      grab.current = { dx: x - p.x, dy: y - p.y }
      choose(id)
      drag({ id, x, y })
    },
    onPointerMove: (e: PointerEvent<SVGGElement>) => {
      if (!draft || draft.id !== id) return
      const p = at(svg.current!, e), limit = (v: number, top: number) => Math.round(Math.max(0, Math.min(top, v)))
      drag({ id, x: limit(p.x + grab.current.dx, room.w), y: limit(p.y + grab.current.dy, room.h) })
    },
    onPointerUp: () => { if (draft && (draft.x !== x || draft.y !== y)) put(id, draft.x, draft.y); drag(null) },
    onPointerCancel: () => drag(null),
    onKeyDown: (e: KeyboardEvent) => {
      const d = ({ ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] } as Record<string, number[]>)[e.key]
      if (d) { e.preventDefault(); put(id, Math.max(0, Math.min(room.w, x + d[0])), Math.max(0, Math.min(room.h, y + d[1]))) }
      if (e.key === 'Delete' && id !== 'car') { e.preventDefault(); change({ ...world, items: world.items.filter(i => i.id !== id) }); choose('car'); svg.current?.querySelector<SVGElement>('[role=button]')?.focus() }
    },
  })
  const place = (id: string, x: number, y: number) => draft?.id === id ? [draft.x, draft.y] : [x, y]
  const points = trackPoints(world.track)
  const [cx, cy] = place('car', pose.x, pose.y)
  return <svg ref={svg} className="carPlan" viewBox={`-6 -6 ${room.w + 12} ${room.h + 12}`} aria-label="Plán místnosti s autem">
    <rect x="-6" y="-6" width={room.w + 12} height={room.h + 12} fill={world.edge === 'table' ? '#8e98a5' : '#5c4937'} />
    <rect width={room.w} height={room.h} fill="#fdf6e8" />
    <path d={[...Array(14).keys()].map(i => `M${(i + 1) * 20} 0V200`).join('') + [...Array(9).keys()].map(i => `M0 ${(i + 1) * 20}H300`).join('')} stroke="#ead9bf" strokeWidth=".4" />
    {points.length > 0 && <polyline points={points.map(p => p.join()).join(' ')} fill="none" stroke="#1c1a22" strokeWidth={lineWidth} strokeLinejoin="round" />}
    {world.items.map(i => {
      const s = itemKinds[i.type].size, w = i.w ?? s, h = i.h ?? s, [x, y] = place(i.id, i.x, i.y)
      return <g key={i.id} className={'carItem' + (chosen === i.id ? ' chosen' : '')} aria-label={nameOf(i.type, i.value)} transform={`translate(${x - w / 2} ${y - h / 2})`} {...handlers(i.id, i.x, i.y)}>
        <g transform={`scale(${w / 100} ${h / 100})`}><Thing type={i.type} value={i.value} /></g>
        <rect className="focusRing" x="-2" y="-2" width={w + 4} height={h + 4} rx="2" fill="none" />
      </g>
    })}
    <g className={'carItem' + (chosen === 'car' ? ' chosen' : '')} aria-label="Auto" transform={`translate(${cx} ${cy}) rotate(${pose.angle})`} {...handlers('car', pose.x, pose.y)}>
      <circle r="13" fill="transparent" /><CarShape pose={pose} />
      <circle className="focusRing" r="15" fill="none" />
    </g>
    {pose.fallen && <text x="150" y="20" textAnchor="middle" fontSize="11" fontWeight="700" fill="#b00c22">Auto spadlo. Přetáhni ho zpátky.</text>}
  </svg>
}
function Joystick({ value, change, label }: { value: [number, number], change: (v: [number, number]) => void, label: string }) {
  const [held, hold] = useState(false)
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), limit = (v: number) => Math.round(Math.max(-1, Math.min(1, v)) * 100)
    change([limit((e.clientX - r.left - r.width / 2) / (r.width * .38)), limit(-(e.clientY - r.top - r.height / 2) / (r.height * .38))])
  }
  return <div className="joystick" tabIndex={0} role="slider" aria-label={label} aria-valuenow={value[1]} aria-valuetext={'x ' + value[0] + ', y ' + value[1]}
    onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); hold(true); move(e) }} onPointerMove={e => held && move(e)}
    onPointerUp={() => { hold(false); change([0, 0]) }} onPointerCancel={() => { hold(false); change([0, 0]) }}
    onKeyDown={e => { const d = ({ ArrowUp: [0, 100], ArrowDown: [0, -100], ArrowLeft: [-100, 0], ArrowRight: [100, 0] } as Record<string, [number, number]>)[e.key]; if (d) { e.preventDefault(); change(d) } }}
    onKeyUp={() => change([0, 0])} onBlur={() => change([0, 0])}>
    <i style={{ transform: `translate(${value[0] * .38}px,${-value[1] * .38}px)` }} />
  </div>
}
function Control({ type, region, value }: { type: Widget, region: string, value: any }) {
  const set = (v: any) => carSession.control(region, v)
  const label = 'Pole ' + region + ', ' + widgetNames[type]
  const press = (on: any, off: any) => ({ onPointerDown: () => set(on), onPointerUp: () => set(off), onPointerLeave: () => { if (value === on) set(off) },
    onKeyDown: (e: KeyboardEvent) => { if ([' ', 'Enter'].includes(e.key) && !e.repeat) set(on) }, onKeyUp: () => set(off) })
  if (type === 'joystick') return <Joystick label={label} value={Array.isArray(value) ? value as [number, number] : [0, 0]} change={set} />
  if (type === 'slider' || type === 'throttle') return <label className="slide"><input type="range" aria-label={label} min={type === 'slider' ? 0 : -100} max="100" value={+value || 0} onChange={e => set(+e.target.value)} onPointerUp={() => type === 'throttle' && set(0)} /> {+value || 0}</label>
  if (type === 'switch') return <button aria-pressed={!!value} aria-label={label} onClick={() => set(!value)}>{value ? 'Zapnuto' : 'Vypnuto'}</button>
  if (type === 'dpad') return <div className="dpad">{[['forward', '↑'], ['left', '←'], ['right', '→'], ['backward', '↓']].map(([v, sign]) => <button key={v} aria-label={label + ', ' + v} className={v} aria-pressed={value === v} {...press(v, 'stop')}>{sign}</button>)}</div>
  if (type === 'speech') return <input aria-label={label} placeholder="Řekni telefonu…" onKeyDown={e => { if (e.key === 'Enter') { set(e.currentTarget.value); e.currentTarget.value = '' } }} />
  return <button aria-label={label} aria-pressed={!!value} {...press(true, false)}>Podrž</button>
}
const show = (v: unknown) => typeof v === 'number' ? String(Math.round(v * 100) / 100) : typeof v === 'string' ? v : v == null ? '–' : JSON.stringify(v)
function Hardware({ pin, part, value }: { pin: string, part: Part, value: any }) {
  const set = (v: any) => carSession.input(pin, v)
  const names: Record<string, string> = { out: 'Výstup', in: 'Digitální vstup', adc: 'Analogový vstup', pwm: 'PWM', servo: 'Servo', sonar: 'Dálkoměr', rgb: 'RGB LED', buzzer: 'Bzučák', accel: 'Akcelerometr' }
  return <div className="hatPart"><b>{pin}</b> <span>{names[part.kind] || part.kind}</span>
    {part.kind === 'out' && <><i style={{ background: part.value ? '#f3b61b' : '#cfd3d8' }} /> {part.value ? 'zapnuto' : 'vypnuto'}</>}
    {part.kind === 'in' && <button aria-label={'Vstup ' + pin} aria-pressed={!!value} onClick={() => set(value ? 0 : 1)}>{value ? 1 : 0}</button>}
    {part.kind === 'adc' && <label><input type="range" aria-label={'Vstup ' + pin} min="0" max="4095" value={value} onChange={e => set(+e.target.value)} /> {value}</label>}
    {part.kind === 'sonar' && <label><input type="range" aria-label={'Vzdálenost ' + pin} min="2" max="400" value={value} onChange={e => set(+e.target.value)} /> {value} cm</label>}
    {part.kind === 'pwm' && <><meter min="0" max="100" value={part.value} /> {show(part.value)} % · {show(part.extra)} Hz</>}
    {part.kind === 'servo' && <><svg width="30" height="22" viewBox="-15 -16 30 20"><path d="M0 0V-14" stroke="#a40d38" strokeWidth="4" strokeLinecap="round" transform={`rotate(${part.value})`} /></svg> {show(part.value)}°</>}
    {part.kind === 'rgb' && <><i style={{ background: part.value }} /> {part.value}</>}
    {part.kind === 'buzzer' && (part.value ? part.value + ' Hz' : 'ticho')}
    {part.kind === 'accel' && ['x', 'y', 'z'].map((axis, i) => <label key={axis}>{axis} <input type="number" aria-label={'Zrychlení ' + axis} step="0.1" min="-2" max="2" value={value?.[i] ?? 0} onChange={e => set([0, 1, 2].map(k => k === i ? +e.target.value : value?.[k] ?? 0))} /></label>)}
  </div>
}
const keypad: [string, string][] = [['w', 'W'], ['a', 'A'], ['s', 'S'], ['d', 'D'], ['i', 'I'], ['j', 'J'], ['k', 'K'], ['l', 'L'], ['\x1b[A', '↑'], ['\x1b[D', '←'], ['\x1b[B', '↓'], ['\x1b[C', '→'], [' ', 'Mezerník'], ['\x1b', 'Esc'], ['\x03', 'Ctrl+C']]
export function CarPanel({ setup, change, code, active }: { setup: CarSetup, change: (next: CarSetup) => void, code: string, active: boolean }) {
  const { state, keys, photos, videos, controls, inputs, muted } = useCar()
  const [chosen, choose] = useState('car')
  const [adding, add] = useState<ItemType>('wall')
  const world = setup.world
  const pose = state?.pose || startPose(world)
  const edit = (next: World) => change({ ...setup, world: next })
  const item = world.items.find(i => i.id === chosen)
  const update = (data: Partial<Item>) => edit({ ...world, items: world.items.map(i => i.id === chosen ? { ...i, ...data } : i) })
  const camera = state?.camera
  const seen = useMemo(() => look(world, pose).map(s => ({ ...s, x: camera?.hflip ? 640 - s.x : s.x, y: camera?.vflip ? 480 - s.y : s.y })), [world, pose.x, pose.y, pose.angle, pose.pan, pose.tilt, camera?.hflip, camera?.vflip])
  const used = usedRegions(code)
  const shown = Object.entries(state?.remote.shown || {}).filter(([k]) => regions.includes(k.replace('_region', '')))
  const readsKeys = /\breadkey\s*\(|\breadchar\s*\(/.test(code), asksAI = /\.prompt\s*\(|\bVoiceAssistant\s*\(/.test(code)
  const [photo, open] = useState('')
  const parts = Object.entries(state?.parts || {})
  const kindOf = (d: Partial<Item>) => itemKinds[d.type!]
  return <div className="carPanel">
    <section aria-label="Místnost">
      <Plan world={world} pose={pose} chosen={chosen} choose={choose} change={edit} />
      <div className="carTools">
        <select aria-label="Co přidat do místnosti" value={adding} onChange={e => add(e.target.value as ItemType)}>{Object.entries(itemKinds).map(([id, k]) => <option key={id} value={id}>{k.label}</option>)}</select>
        <button onClick={() => {
          const id = Math.random().toString(36).slice(2, 9), k = itemKinds[adding]
          edit({ ...world, items: [...world.items, { id, type: adding, x: 150, y: 40 + world.items.length * 27 % 120, ...(k.value ? { value: k.value } : {}), ...(adding === 'wall' ? { w: k.size, h: k.size } : {}) }] })
          choose(id)
        }}>＋ Přidat</button>
        {item ? <span className="carEdit"><b>{kindOf(item).label}</b>
          {kindOf(item).values && <select aria-label="Druh" value={item.value} onChange={e => update({ value: e.target.value })}>{kindOf(item).values!.map(([v, label]) => <option key={v} value={v}>{label}</option>)}</select>}
          {item.type === 'qr' && <input aria-label="Text QR kódu" value={item.value} maxLength={200} onChange={e => update({ value: e.target.value })} />}
          {item.type === 'wall' && (['w', 'h'] as const).map(k => <label key={k}>{k === 'w' ? 'šířka' : 'výška'} <input type="number" min="4" max="200" value={item[k]} onChange={e => update({ [k]: Math.max(4, Math.min(200, +e.target.value || 4)) })} /></label>)}
          <button aria-label={'Odebrat ' + nameOf(item.type, item.value)} onClick={() => { edit({ ...world, items: world.items.filter(i => i.id !== chosen) }); choose('car') }}>Odebrat</button>
        </span> : <span className="carEdit"><b>Auto</b>
          <button aria-label="Otočit auto vlevo" onClick={() => edit({ ...world, start: { ...world.start, angle: world.start.angle - 15 } })}>↺</button>
          <button aria-label="Otočit auto vpravo" onClick={() => edit({ ...world, start: { ...world.start, angle: world.start.angle + 15 } })}>↻</button>
        </span>}
      </div>
      <div className="carTools">
        <label>Čára <select value={world.track} onChange={e => edit({ ...world, track: e.target.value as Track })}><option value="none">žádná</option><option value="straight">rovná</option><option value="oval">ovál</option><option value="zigzag">zatáčky</option></select></label>
        <label>Okraj <select value={world.edge} onChange={e => edit({ ...world, edge: e.target.value as World['edge'] })}><option value="wall">stěny místnosti</option><option value="table">hrana stolu</option></select></label>
        <label>Baterie <input type="range" min="5" max="8.6" step="0.1" value={world.battery} onChange={e => edit({ ...world, battery: +e.target.value })} /> {world.battery.toFixed(1)} V</label>
      </div>
      <dl className="carValues">
        <div><dt>Vzdálenost</dt><dd>{sonar(world, pose)} cm</dd></div>
        <div><dt>Čidla čáry</dt><dd>{shade(world, pose).join(' · ')}</dd></div>
        <div><dt>Kola L · P</dt><dd>{Math.round(pose.left)} · {Math.round(pose.right)} %</dd></div>
        <div><dt>Zatočení</dt><dd>{Math.round(pose.steer)}°</dd></div>
        <div><dt>Kamera</dt><dd>{Math.round(pose.pan)}° · {Math.round(pose.tilt)}°</dd></div>
      </dl>
    </section>
    <section aria-label="Kamera"><h4>Kamera {camera?.on ? (camera.display ? '· vysílá na portu 9000' : '· zapnutá') : active ? '· vypnutá' : '· náhled'}{state?.record && <em> {state.record.on ? '● nahrává' : '❚❚ nahrávání stojí'}</em>}</h4>
      {active && !camera?.on ? <p className="carOff">Program kameru nezapnul.</p> : <Scene seen={seen} detectors={camera?.detectors} vflip={camera?.vflip} hflip={camera?.hflip} tilt={pose.tilt} />}
      {camera?.qr && <p>Program ukazuje QR kód s textem <code>{camera.qr}</code></p>}
      {!!(photos.length + videos.length) && <div className="carPhotos">{photos.map(p => <button key={p.path} aria-pressed={photo === p.path} onClick={() => open(photo === p.path ? '' : p.path)}>📷 {p.path.split('/').at(-1)}</button>)}{videos.map(v => <span key={v}>🎞 {v.split('/').at(-1)}</span>)}</div>}
      {photos.filter(p => p.path === photo).map(p => <Scene key={p.path} seen={p.seen} />)}
    </section>
    {readsKeys && <section className="early" aria-label="Klávesnice auta"><h4>Klávesnice {keys ? '· program poslouchá' : ''}</h4>
      <p>Po spuštění piš na klávesnici nebo klikej tady.</p>
      <div className="carKeys">{keypad.map(([k, label]) => <button key={label} disabled={!keys} onClick={() => carSession.key(k)}>{label}</button>)}</div></section>}
    {!!(used.read.length || shown.length) && <section className="early" aria-label="Ovládání z telefonu"><h4>Telefon s ovladačem {active ? state?.remote.on ? '· připojený' : '· čeká na spuštění' : ''}</h4>
      <div className="remote">{used.read.map(r => <div key={r}><span><b>{r}</b><select aria-label={'Prvek v poli ' + r} disabled={active} value={widgetOf(setup, r)} onChange={e => change({ ...setup, widgets: { ...setup.widgets, [r]: e.target.value as Widget } })}>{Object.entries(widgetNames).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></span>
        <fieldset disabled={!active}><Control type={widgetOf(setup, r)} region={r} value={controls[r]} /></fieldset></div>)}
        {shown.map(([k, v]) => <div key={k}><span><b>{k.replace('_region', '')}</b> ukazuje</span><output>{show(v)}</output></div>)}</div></section>}
    {asksAI && <section aria-label="Umělá inteligence"><h4>Umělá inteligence</h4>
      <p>Simulace žádnou službu nevolá a nepotřebuje klíč. Odpovídá podle jednoduchých pravidel nebo podle tebe.</p>
      <label><input type="checkbox" checked={setup.manual} onChange={e => change({ ...setup, manual: e.target.checked })} /> Odpovědi píšu sám</label>
      {!setup.manual && <>{setup.replies.map((r, i) => <div className="replyRow" key={i}>
        <input aria-label="Když otázka obsahuje" placeholder="když otázka obsahuje…" value={r.when} onChange={e => change({ ...setup, replies: setup.replies.map((x, n) => n === i ? { ...x, when: e.target.value } : x) })} />
        <textarea aria-label="Odpověz" placeholder="odpověz…" rows={1} value={r.say} onChange={e => change({ ...setup, replies: setup.replies.map((x, n) => n === i ? { ...x, say: e.target.value } : x) })} />
        <button aria-label="Odebrat odpověď" onClick={() => change({ ...setup, replies: setup.replies.filter((_, n) => n !== i) })}>×</button></div>)}
        <button onClick={() => change({ ...setup, replies: [...setup.replies, { when: '', say: '' }] })}>＋ Vlastní odpověď</button></>}
    </section>}
    {!!parts.length && <section aria-label="Robot HAT"><h4>Robot HAT</h4>{parts.map(([pin, part]) => <Hardware key={pin} pin={pin} part={part} value={inputs[pin] ?? part.value} />)}</section>}
    {!!Object.keys(carSession.config).length && <p>Auto si pamatuje kalibraci z předchozích spuštění. <button onClick={() => carSession.forget()}>Vynulovat kalibraci</button></p>}
    <label className="carMute"><input type="checkbox" checked={muted} onChange={e => carSession.mute(e.target.checked)} /> Ztlumit zvuk a řeč auta</label>
  </div>
}
// The question of a running program stands under the terminal: input(), speech for the car, or an answer of the AI.
export function CarAsk() {
  const { ask, hearing } = useCar()
  const [text, type] = useState(''), [listening, listen] = useState(false)
  const field = useRef<HTMLInputElement>(null), recognition = useRef<any>(null)
  useEffect(() => { type(''); if (ask) field.current?.focus() }, [ask?.id])
  useEffect(() => () => recognition.current?.abort(), [])
  if (!ask && !hearing) return null
  const Recognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
  const kind = ask?.kind || 'hearing'
  const label = kind === 'input' ? ask!.prompt || 'Program čeká na text' : kind === 'llm' ? 'Odpověz za umělou inteligenci' : kind === 'listen' ? 'Auto poslouchá, co řekneš?' : 'Auto čeká na oslovení'
  const question = kind === 'llm' ? ask!.messages?.at(-1)?.content : ''
  function speak() {
    if (listening) return recognition.current?.stop()
    if (!sessionStorage.getItem('pie-mic') && !confirm('Prohlížeč může poslat nahrávku hlasu výrobci k převodu na text. Zapnout mikrofon?')) return
    sessionStorage.setItem('pie-mic', '1')
    const r = recognition.current = new Recognition()
    r.lang = ask?.lang?.startsWith('en') ? 'en-US' : ask?.lang?.startsWith('de') ? 'de-DE' : 'cs-CZ'
    r.onresult = (e: any) => { listen(false); carSession.answer(e.results[0][0].transcript) }
    r.onerror = r.onend = () => listen(false)
    listen(true)
    r.start()
  }
  return <form className="carAsk" onSubmit={e => { e.preventDefault(); carSession.answer(text); type('') }}>
    <label>{label}{question && <small>{question}</small>}
      <input ref={field} value={text} autoComplete="off" onChange={e => type(e.target.value)} /></label>
    {(kind === 'listen' || kind === 'hearing') && Recognition && <button type="button" aria-pressed={listening} onClick={speak}>{listening ? '● Poslouchám' : '🎤 Mluvit'}</button>}
    <button>Odeslat</button>
  </form>
}
export type { CarState }
