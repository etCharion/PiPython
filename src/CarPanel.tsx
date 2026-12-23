import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type PointerEvent, type KeyboardEvent } from 'react'
import { distanceOf, grayOf, itemKinds, lineWidth, room, startPose, trackPoints, type Item, type ItemType, type Pose, type Track, type World } from './carWorld'
import { usedRegions, type CarSetup } from './carSetup'
import { carSession, type CarState, type Part } from './carSession'
import { KeyPicture, SensorDesk, Tilt } from './CarInputs'
import { Scene, Thing, nameOf } from './CarScene'
import { seenBy } from './PadTiles'
import { readsKeys } from './carControls'
import { Icon } from './ToolbarIcon'

const useCar = () => useSyncExternalStore(carSession.subscribe, carSession.read)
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
    {part.kind === 'accel' && <Tilt set={set} />}
  </div>
}
// Keys for a program that reads the keyboard. Both views show them, a program without the car can read keys too.
export function CarKeys({ code }: { code: string }) {
  const { keys } = useCar()
  if (!readsKeys(code)) return null
  return <section className="early carKeyboard" aria-label="Klávesnice"><h4>Klávesnice {keys ? '· program poslouchá' : ''}</h4>
    <p>Po spuštění piš na klávesnici nebo klikej tady.</p>
    <KeyPicture code={code} />
  </section>
}
export function CarPanel({ setup, change, code, active, drive }: { setup: CarSetup, change: (next: CarSetup) => void, code: string, active: boolean, drive: () => void }) {
  const { state, photos, videos, inputs, muted } = useCar()
  const [chosen, choose] = useState('car')
  const [adding, add] = useState<ItemType>('wall')
  const world = setup.world
  const pose = state?.pose || startPose(world)
  const edit = (next: World) => change({ ...setup, world: next })
  const item = world.items.find(i => i.id === chosen)
  const update = (data: Partial<Item>) => edit({ ...world, items: world.items.map(i => i.id === chosen ? { ...i, ...data } : i) })
  const camera = state?.camera
  const seen = useMemo(() => seenBy(world, pose, camera), [world, pose.x, pose.y, pose.angle, pose.pan, pose.tilt, camera?.hflip, camera?.vflip])
  const used = usedRegions(code)
  const asksAI = /\.prompt\s*\(|\bVoiceAssistant\s*\(/.test(code)
  const [photo, open] = useState('')
  const parts = Object.entries(state?.parts || {})
  const kindOf = (d: Partial<Item>) => itemKinds[d.type!]
  const panel = useRef<HTMLDivElement>(null)
  const jump = (name: string) => panel.current?.querySelector('[data-jump="' + name + '"]')?.scrollIntoView({ behavior: 'smooth' })
  return <div className="carPanel" ref={panel}>
    <nav className="carJump" aria-label="Části panelu">{['Místnost', 'Kamera', 'Senzory'].map(name => <button key={name} onClick={() => jump(name)}>{name}</button>)}<div className="spacer" /><button className="toPad" onClick={drive}><Icon name="gamepad" /> Ovladač</button></nav>
    {(used.read.length > 0 || readsKeys(code)) && <p className="padInvite">{used.read.length > 0 ? 'Program čte ovladač.' : 'Program čte klávesy.'} Páčky, tlačítka i gamepad najdeš v záložce <button onClick={drive}>Ovladač</button></p>}
    <div className="carParts">
    <section aria-label="Místnost" data-jump="Místnost">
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
        <div><dt>Vzdálenost</dt><dd>{(d => d < 0 ? 'bez ozvěny' : d + ' cm')(active && state?.sensed ? state.sensed.distance : distanceOf(world, pose))}</dd></div>
        <div><dt>Čidla čáry</dt><dd>{grayOf(world, pose).join(' · ')}</dd></div>
        <div><dt>Kola L · P</dt><dd>{Math.round(pose.left)} · {Math.round(pose.right)} %</dd></div>
        <div><dt>Zatočení</dt><dd>{Math.round(pose.steer)}°</dd></div>
        <div><dt>Kamera</dt><dd>{Math.round(pose.pan)}° · {Math.round(pose.tilt)}°</dd></div>
      </dl>
    </section>
    <section aria-label="Kamera" data-jump="Kamera"><h4>Kamera {camera?.on ? (camera.display ? '· vysílá na portu 9000' : '· zapnutá') : active ? '· vypnutá' : '· náhled'}{state?.record && <em> {state.record.on ? '● nahrává' : '❚❚ nahrávání stojí'}</em>}</h4>
      {active && !camera?.on ? <p className="carOff">Program kameru nezapnul.</p> : <Scene seen={seen} detectors={camera?.detectors} vflip={camera?.vflip} hflip={camera?.hflip} tilt={pose.tilt} />}
      {camera?.qr && <p>Program ukazuje QR kód s textem <code>{camera.qr}</code></p>}
      {!!(photos.length + videos.length) && <div className="carPhotos">{photos.map(p => <button key={p.path} aria-pressed={photo === p.path} onClick={() => open(photo === p.path ? '' : p.path)}>📷 {p.path.split('/').at(-1)}</button>)}{videos.map(v => <span key={v}>🎞 {v.split('/').at(-1)}</span>)}</div>}
      {photos.filter(p => p.path === photo).map(p => <Scene key={p.path} seen={p.seen} />)}
    </section>
    <SensorDesk setup={setup} change={change} code={code} active={active} />
    <CarKeys code={code} />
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
