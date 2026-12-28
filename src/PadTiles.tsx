import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { carSession, type CarState } from './carSession'
import { distanceOf, grayOf, itemKinds, lineWidth, look, paint, room, startPose, trackPoints, type Pose, type World } from './carWorld'
import { keyLabel, keyText, wayOf, type Way } from './carControls'
import { Scene } from './CarScene'
import { padDriver } from './padDriver'
import { grid, isControl, padKinds, viaOf, type Pad, type PadItem, type Rect, type Vector } from './pad'

export const useCar = () => useSyncExternalStore(carSession.subscribe, carSession.read)
export const useDriver = () => useSyncExternalStore(padDriver.subscribe, padDriver.read)
const limit = (v: number) => Math.round(Math.max(-1, Math.min(1, v)) * 100)
// Every tile follows its own finger, so two sticks work at the same time.
function useHold(move: (e: PointerEvent<HTMLElement>) => void, end: () => void) {
  const finger = useRef<number | null>(null), last = useRef(end)
  last.current = end
  // The tab may close under the finger.
  useEffect(() => () => { if (finger.current !== null) { finger.current = null; last.current() } }, [])
  const over = (e: PointerEvent<HTMLElement>) => { if (finger.current === e.pointerId) { finger.current = null; end() } }
  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => { if (finger.current !== null || e.button) return; finger.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); move(e) },
    onPointerMove: (e: PointerEvent<HTMLElement>) => { if (finger.current === e.pointerId) move(e) },
    onPointerUp: over, onPointerCancel: over, onLostPointerCapture: over,
    onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
  }
}
const from = (e: PointerEvent<HTMLElement>): [number, number] => {
  const r = e.currentTarget.getBoundingClientRect()
  return [(e.clientX - r.left - r.width / 2) / (r.width / 2), -(e.clientY - r.top - r.height / 2) / (r.height / 2)]
}
const arrowsOf: Record<string, Vector> = { ArrowUp: [0, 100], ArrowDown: [0, -100], ArrowLeft: [-100, 0], ArrowRight: [100, 0] }
type Part = { item: PadItem, value: any, set: (v: unknown) => void }
// A stick that pulls the arrow keys away from the page only while somebody drives with it.
const arrowKeys = (act: (d: Vector) => void, end: () => void) => ({
  onKeyDown: (e: KeyboardEvent) => { const d = arrowsOf[e.key]; if (d) { e.preventDefault(); act(d) } },
  onKeyUp: (e: KeyboardEvent) => { if (arrowsOf[e.key]) end() }, onBlur: end,
})
function Stick({ item, value, set }: Part) {
  const [x, y] = value as Vector, end = () => set([0, 0])
  return <div className="padStick" tabIndex={0} role="slider" aria-label={item.name} aria-valuenow={y} aria-valuemin={-100} aria-valuemax={100} aria-valuetext={'x ' + x + ', y ' + y}
    {...useHold(e => { const [a, b] = from(e), far = Math.hypot(a, b) / .7, k = far < .12 ? 0 : Math.min(1, (far - .12) / .88) / far / .7; set([limit(a * k), limit(b * k)]) }, end)} {...arrowKeys(set, end)}>
    <i style={{ left: 50 + x * .33 + '%', top: 50 - y * .33 + '%' }} /></div>
}
const crossWays: [Way, string, string][] = [['forward', '↑', 'nahoru'], ['left', '←', 'vlevo'], ['right', '→', 'vpravo'], ['backward', '↓', 'dolů']]
// The thumb may slide from one arrow to another without leaving the glass.
function Cross({ item, value, set }: Part) {
  const end = () => set('stop')
  return <div className="padCross" role="group" aria-label={item.name} {...useHold(e => { const [a, b] = from(e); set(Math.max(Math.abs(a), Math.abs(b)) < .22 ? 'stop' : wayOf([a * 1000, b * 1000])) }, end)}>
    {crossWays.map(([way, sign, name]) => <button key={way} className={'way ' + way + 'Way'} aria-label={item.name + ' ' + name} aria-pressed={value === way}
      onKeyDown={e => { if ([' ', 'Enter'].includes(e.key) && !e.repeat) { e.preventDefault(); set(way) } }} onKeyUp={end} onBlur={() => value === way && end()}>{sign}</button>)}</div>
}
// Throttle, steering wheel and slider share one track. The first two spring back to zero.
function Track({ item, value, set }: Part) {
  const slider = item.type === 'slider', wide = item.type === 'throttle' ? item.w > item.h * 1.2 : item.type === 'wheel' || item.w * 1.6 >= item.h
  const v = +value || 0, stays = slider || !!item.hold, share = slider ? v : (v + 100) / 2
  const put = (n: number) => set(slider ? Math.round(Math.max(0, Math.min(100, n))) : Math.abs(n) < 6 ? 0 : Math.round(Math.max(-100, Math.min(100, n))))
  const end = () => { if (!stays) set(0) }
  return <div className={'padTrack ' + (wide ? 'across' : 'up') + (slider ? ' fromZero' : '')} tabIndex={0} role="slider" aria-label={item.name} aria-orientation={wide ? 'horizontal' : 'vertical'}
    aria-valuemin={slider ? 0 : -100} aria-valuemax={100} aria-valuenow={v}
    {...useHold(e => { const [a, b] = from(e), n = (wide ? a : b) / .84; put(slider ? (n + 1) * 50 : n * 100) }, end)}
    onKeyDown={e => { const d = arrowsOf[e.key], step = d && (d[0] || d[1]) > 0 ? 10 : -10; if (d) { e.preventDefault(); put(v + step) } if (e.key === 'Home') { e.preventDefault(); set(0) } }}
    onKeyUp={e => { if (arrowsOf[e.key]) end() }} onBlur={end}>
    <span className="padGroove"><b style={wide ? { left: Math.min(share, slider ? 0 : 50) + '%', right: 100 - Math.max(share, slider ? 0 : 50) + '%' } : { bottom: Math.min(share, slider ? 0 : 50) + '%', top: 100 - Math.max(share, slider ? 0 : 50) + '%' }} />
      <i style={wide ? { left: share + '%' } : { bottom: share + '%' }} /></span><output>{v}</output></div>
}
function Push({ item, value, set }: Part) {
  const end = () => set(false)
  return <button className="padPush" aria-label={item.name} aria-pressed={!!value} {...useHold(() => set(true), end)}
    onKeyDown={e => { if ([' ', 'Enter'].includes(e.key)) { e.preventDefault(); if (!e.repeat) set(true) } }} onKeyUp={end} onBlur={end}><span>{item.name}</span></button>
}
function Toggle({ item, value, set }: Part) {
  return <button className="padSwitch" role="switch" aria-label={item.name} aria-checked={!!value} onClick={() => set(!value)}><i /><span>{value ? 'zapnuto' : 'vypnuto'}</span></button>
}
function Speech({ item, set }: Part) {
  const [text, type] = useState('')
  // A program sees the same sentence twice only when it reads an empty text in between.
  const say = (next: string) => { set(''); window.setTimeout(() => set(next), 250) }
  return <form className="padSpeech" onSubmit={e => { e.preventDefault(); if (text.trim()) { say(text.trim()); type('') } }}>
    <input aria-label={item.name} placeholder="Napiš větu…" maxLength={200} value={text} onChange={e => type(e.target.value)} /><button>Poslat</button></form>
}
export function SmallRoom({ world, pose }: { world: World, pose: Pose }) {
  return <svg className="smallRoom" viewBox={`-4 -4 ${room.w + 8} ${room.h + 8}`} role="img" aria-label="Plán místnosti s autem">
    <rect x="-4" y="-4" width={room.w + 8} height={room.h + 8} rx="4" fill={world.edge === 'table' ? '#8e98a5' : '#5c4937'} /><rect width={room.w} height={room.h} fill="#fdf6e8" />
    <polyline points={trackPoints(world.track).map(p => p.join()).join(' ')} fill="none" stroke="#1c1a22" strokeWidth={lineWidth + 1} />
    {world.items.map(i => { const s = itemKinds[i.type].size, w = i.w ?? s, h = i.h ?? s; return <rect key={i.id} x={i.x - w / 2} y={i.y - h / 2} width={w} height={h} rx="3" fill={i.type === 'wall' ? '#9a7b5f' : paint[i.value || ''] || '#6d8aa8'} /> })}
    <g className="smallCar" data-pan={Math.round(pose.pan)} transform={`translate(${pose.x} ${pose.y}) rotate(${pose.angle})`}><path d="M6 0L44 -20V20Z" fill="#ffd23c77" transform={`rotate(${pose.pan} 6 0)`} /><rect x="-14" y="-10" width="28" height="20" rx="5" fill="#a40d38" /><path d="M2 -6L11 0L2 6Z" fill="white" /></g>
  </svg>
}
// What the camera of the simulated car sees, including the way it is turned.
export const seenBy = (world: World, pose: Pose, camera?: CarState['camera']) => look(world, pose).map(s => ({ ...s, x: camera?.hflip ? 640 - s.x : s.x, y: camera?.vflip ? 480 - s.y : s.y }))
function RealCamera({ address, name }: { address: string, name: string }) {
  const [failed, fail] = useState(false), [turn, retry] = useState(1), url = 'http://' + address + ':9000/mjpg'
  // The program turns the camera on a few seconds after its start.
  useEffect(() => { if (!failed || turn % 12 === 0) return; const t = window.setTimeout(() => { fail(false); retry(turn + 1) }, 1500); return () => window.clearTimeout(t) }, [failed, turn])
  return failed && turn % 12 ? <p className="padNote" role="status">Čekám na obraz z kamery…</p> : failed ? <p className="padNote">Obraz z auta se nenačetl. Program musí kameru spustit a ukázat ji na webu. <button onClick={() => { fail(false); retry(turn + 1) }}>Zkusit znovu</button> <a href={url} target="_blank" rel="noreferrer">Otevřít zvlášť</a></p>
    : <img key={turn} className="padVideo" src={url} alt={'Obraz kamery ' + name} onError={() => fail(true)} />
}
function View({ item, world, address, code, real }: { item: PadItem, world: World, address: string, code: string, real?: boolean }) {
  const { state, place: at } = useCar(), place = real ? 'car' : at, pose = state?.pose || startPose(world), camera = state?.camera
  if (item.type === 'room') return place === 'car' ? <p className="padNote">Plán ukazuje jen simulaci, polohu skutečného auta nikdo neměří.</p> : <SmallRoom world={world} pose={pose} />
  if (real && !at) return <p className="padNote">Obraz se ukáže, až poběží program.</p>
  if (place === 'car') return address ? <RealCamera address={address} name={item.name} /> : <p className="padNote">Obraz z auta potřebuje spojení přes Wi-Fi.</p>
  if (place && !camera?.on) return <p className="padNote">{/camera_start/.test(code) ? 'Kamera je teď vypnutá.' : <>Program kameru nezapnul. Použij blok <b>spusť kameru</b>.</>}</p>
  return <Scene seen={seenBy(world, pose, camera)} detectors={camera?.detectors} vflip={camera?.vflip} hflip={camera?.hflip} tilt={pose.tilt} />
}
export const CameraView = (props: { world: World, address: string, code: string }) => <View item={{ type: 'camera', name: 'Kamera' } as PadItem} {...props} />
const show = (v: unknown): string => typeof v === 'number' ? String(Math.round(v * 100) / 100) : typeof v === 'string' ? v : typeof v === 'boolean' ? v ? 'ano' : 'ne' : v == null ? '–' : Array.isArray(v) ? v.map(show).join(' · ') : JSON.stringify(v)
const Bar = ({ share, tone = '' }: { share: number, tone?: string }) => <span className={'padMeter ' + tone}><i style={{ width: Math.max(0, Math.min(100, share)) + '%' }} /></span>
function Data({ item, world, real }: { item: PadItem, world: World, real?: boolean }) {
  const { state, place: at, shown } = useCar(), place = real ? 'car' : at, pose = state?.pose || startPose(world)
  // The program has the last word. The simulation otherwise measures by itself, the real car cannot.
  const sent = Object.hasOwn(shown, item.name) ? shown[item.name] : undefined, sim = place !== 'car', { type } = item
  const live = place === 'sim' && state?.sensed
  const v: any = sent ?? (!sim ? undefined : type === 'distance' ? live ? state.sensed.distance : distanceOf(world, pose) : type === 'line' ? live ? state.sensed.gray : grayOf(world, pose) : type === 'battery' ? world.battery : type === 'wheels' ? [pose.left, pose.right, pose.steer] : undefined)
  if (v === undefined || v === null) return <span className="padEmpty" title={'Program sem pošle hodnotu blokem ukaž v prvku ' + item.name}>– <small>čeká na program</small></span>
  if (type === 'distance' && typeof v === 'number') return <><strong>{v < 0 ? 'bez ozvěny' : <>{show(Math.round(v * 10) / 10)} <small>cm</small></>}</strong><Bar share={v < 0 ? 100 : v / 1.5} tone={v >= 0 && v < 20 ? 'bad' : v >= 0 && v < 40 ? 'warn' : 'good'} /></>
  if (type === 'line' && Array.isArray(v)) return <span className="padDots">{v.slice(0, 3).map((n, i) => <i key={i} title={['levé', 'střední', 'pravé'][i] + ' čidlo ' + show(n)} style={{ background: `hsl(35 12% ${Math.max(6, Math.min(96, +n <= 1 ? +n ? 12 : 90 : +n / 15))}%)` }} />)}<small>{show(v)}</small></span>
  if (type === 'battery' && typeof v === 'number') return <><strong>{show(v)} <small>V</small></strong><Bar share={(v - 6) / 2.4 * 100} tone={v < 7 ? 'bad' : v < 7.4 ? 'warn' : 'good'} /></>
  if (type === 'wheels' && Array.isArray(v)) return <span className="padWheels"><span>L <b>{show(Math.round(+v[0]))}</b></span><svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M0 9V-8M-5 -3L0 -9L5 -3" transform={`rotate(${+v[2] || 0})`} /></svg><span>P <b>{show(Math.round(+v[1]))}</b></span><small>{show(Math.round(+v[2] || 0))}°</small></span>
  if (type === 'gauge' && typeof v === 'number') {
    const low = item.min ?? 0, high = item.max ?? 100
    return <><strong>{show(v)}</strong><Bar share={(v - low) / (high - low) * 100} /><span className="padScale"><small>{low}</small><small>{high}</small></span></>
  }
  return <strong className="padText">{show(v)}</strong>
}
const parts = { joystick: Stick, dpad: Cross, throttle: Track, wheel: Track, slider: Track, button: Push, switch: Toggle, speech: Speech } as const
// On the page for a phone everything is real, nothing may come from the simulation.
export function Tile({ item, world, address = '', code = '', real }: { item: PadItem, world: World, address?: string, code?: string, real?: boolean }) {
  useDriver()
  if (isControl(item.type)) {
    const Part = parts[item.type as keyof typeof parts]
    return <Part item={item} value={padDriver.value(item)} set={v => padDriver.set(item, v)} />
  }
  return padKinds[item.type].group === 'Obraz' ? <View item={item} world={world} address={address} code={code} real={real} /> : <div className="padData"><Data item={item} world={world} real={real} /></div>
}
// A picture has no name in the program, so it is called by its kind.
export const titleOf = (i: PadItem) => padKinds[i.type].group === 'Obraz' ? padKinds[i.type].label : i.name
// What stands under a tile: its name, and the key or pin when it does not speak by name.
export function Caption({ item }: { item: PadItem }) {
  const via = viaOf(item)
  return <span className="padName"><b>{titleOf(item)}</b>{isControl(item.type) && via === 'keys' && <small>{item.keys?.map(keyLabel).join(' ')}</small>}{isControl(item.type) && via === 'pin' && <small>{item.pin}</small>}</span>
}
export const areaOf = (r: Rect) => ({ gridArea: `${r.y + 1} / ${r.x + 1} / span ${r.h} / span ${r.w}` })
export function Board({ pad, children, className = '', tile }: { pad: Pad, className?: string, children?: ReactNode, tile: (item: PadItem) => ReactNode }) {
  return <div className={'padBoard ' + className} style={{ '--cols': grid.w, '--rows': grid.h } as React.CSSProperties}>{pad.items.map(tile)}{children}</div>
}
export function PlainTile({ item, ...rest }: { item: PadItem, world: World, address?: string, code?: string, real?: boolean }) {
  return <div className={'padTile ' + item.type} style={areaOf(item)} data-tile={item.name}><div className="padFace"><Tile item={item} {...rest} /></div>{item.type !== 'button' && <Caption item={item} />}</div>
}
// Last inputs of the program, so that the student sees what the block returns.
export function Received({ pad, code }: { pad: Pad, code: string }) {
  const { controls, sent, keys, place } = useCar(), reads = pad.items.filter(i => isControl(i.type) && viaOf(i) === 'name' && i.name in controls && new RegExp('get\\(\\s*["\']' + i.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(_region)?["\']').test(code))
  if (!place) return null
  const python = (v: unknown) => typeof v === 'boolean' ? v ? 'True' : 'False' : JSON.stringify(v)
  const rows = [...keys ? sent.slice(-3).map(k => ['readkey()', keyText(k)]) : [], ...reads.map(i => [i.name, python(controls[i.name])])]
  return <output className="padReceived" aria-live="off" aria-label="Co program dostává">{rows.length ? rows.map(([k, v], i) => <code key={i}>{k} → {v}</code>) : 'Program zatím z ovladače nic nečte.'}</output>
}
