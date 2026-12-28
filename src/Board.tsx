import { Diagram } from './Diagram'
import { WiringGuide } from './WiringGuide'
import { Catalog } from './Catalog'
import { PartArt } from './PartArt'
import { adjustable, modes, type Mode } from './simulation'
import {keys} from './extensions'
import { KitPart } from './KitPart'
import { adapters, dip, guides } from './kit'
import { useState, useEffect, useLayoutEffect, useRef, useId, type PointerEvent, type ReactNode } from 'react'
import { kinds, rows, header, type Circuit, type Part, type Wire } from './model'
import { PiArt } from './PiArt'
import { boardName, boardText, cameraPort } from './piBoard'
import { partGuide } from './piRegistry'
import { onCar } from './platform'
import { holes, pitch, onBoard, localHole, boardIndex, nearestHole, placementAt, point, wirePath } from './placement'
import { busPins, hex, sensorAddress, sensors } from './sensors'
import { componentPinLabel, ledIntensity, picoPinName, pinTooltip, wireEndpoint } from './wiring'
import './board-zoom.css'

const endRadius = (id: string) => id.startsWith('P') ? 7 : 5
const pins = Array.from({length:40}, (_, i) => 'P' + (i + 1))

const pinGuide:Record<string,string> = {
  ...guides,
  rgb: 'R, G a B každý přes vlastní rezistor na jiný GPIO · společná katoda na GND · jas nastav třemi PWM',
  led: '+ přes rezistor na GPIO (PWM pro stmívání) · − na GND',
  pot: '+ na 3V3 · prostřední vývod na GP26, GP27 nebo GP28 (ADC) · − na GND',
  ldr: 'Bez polarity · s rezistorem vytvoř dělič mezi 3V3 a GND · střed na ADC',
  button: 'A a B do různých řad · pro PULL_UP propoj GPIO a GND',
  buzz: '+ na GPIO s PWM · − na GND',
  res: 'Bez polarity · vývody vlož do různých řad',
  tm: 'VCC na 3V3 · GND na zem · CLK a DIO na dva různé GPIO',
}
// The same advice for the Raspberry Pi, where the library sets the inner resistors.
const piGuide:Record<string,string> = {
  led: '+ přes rezistor na GPIO · − na GND · pro stmívání použij PWMLED',
  rgb: 'R, G a B každý přes vlastní rezistor na jiný GPIO · společná katoda na GND',
  button: 'A a B do různých řad · propoj GPIO a GND',
  buzz: '+ na GPIO · − na GND · pro tóny použij TonalBuzzer',
}
const partHint=(type:string)=>onCar()&&(piGuide[type]||partGuide(type))||pinGuide[type]
const zoomLevels = [60, 75, 90, 100, 125, 150, 175, 200, 250]
const wireColors = ['#2683d5', '#000000', '#ff0000', '#14a66f', '#eb9330', '#f4cc00', '#803bc1', '#ed54ac', '#84909b', '#80bf16', '#884819']
type Drag = {
  id: number
  type: string
  part?: Part
  startX: number
  startY: number
  offsetX: number
  offsetY: number
  started: boolean
}

export function wireColor(start:string,color:string){
  const pin=header()[Number(start.slice(1))-1]
  return !start.startsWith('P')?color:pin==='GND'||pin==='AGND'?'#000000':pin==='3V3'?'#ff0000':color
}

export function Board({
  model,guideWire,guideTargets,camera,
  code, automatic, toggleAuto, circuit,
  change,
  analysis,
  out,
  active,
}: {
  guideTargets?:string[]
  camera?: ReactNode
  model?: Part
  guideWire?: Circuit['wires'][number]
  code:string
  automatic:boolean
  toggleAuto: (value:boolean)=>void
  circuit: Circuit
  change: (circuit: Circuit, interactive?: boolean) => void
  analysis: ReturnType<typeof import('./model').analyze>
  out: any
  active: boolean
}) {
  const { parts, wires, boards=1 } = circuit
  // Keep the SVG scroll range, but only build contacts near the viewport.
  const [windowRange,setWindowRange]=useState([0,5])
  const first=boards<=5?0:Math.min(windowRange[0],boards-1)
  const end=boards<=5?boards:Math.min(windowRange[1],boards)
  const indices=Array.from({length:Math.max(0,end-first)},(_,i)=>i+first)
  const groups = new Map<number,typeof analysis.links>()
  for(const link of analysis.links){
    const index=boardIndex(link.p.pins[0])
    if(!groups.has(index))groups.set(index,[])
    groups.get(index)!.push(link)
  }
  // Imported projects can have very large stretches of empty boards.
  const listedBoards=boards<=100?Array.from({length:boards},(_,i)=>i)
    :[...new Set([0,...indices,...groups.keys(),boards-1])].sort((a,b)=>a-b)
  const contacts=[...pins,...indices.flatMap(i=>holes.map(h=>onBoard(i,h)))]
  const [turns,rotate]=useState(0)
  const turning=useRef<{id:string,x:number,y:number,value:number}|null>(null)
  function turn(){
    if(dip.includes(tool)||tool==='button'||moving)setReversed(v=>!v)
    else rotate(n=>(n+1)%4)
  }
  useEffect(()=>{if(active)choose('wire');popup(null);show('')},[active])

  const [diagram,showDiagram]=useState(false)
  const wirePaletteId = useId()
  const [help,guide]=useState(''), [selectedId,selectPart]=useState('')
  const [tool, t] = useState('wire'),
    [picked, pick] = useState<string[]>([]),
    [color, paint] = useState('#2683d5'),
    [zoomIndex, setZoomIndex] = useState(3),
    [hover, show] = useState(''),
    [moving, move] = useState(''),
    [anchor, setAnchor] = useState(''),
    [reversed, setReversed] = useState(false),
    [notice, setNotice] = useState(''),
    [highlightedWire, highlightWire] = useState<Wire | null>(null),
    [hoveredPart, hoverPart] = useState('')
  const schematic = useRef<HTMLDivElement>(null)
  const drawing = useRef<SVGSVGElement>(null)
  const wireList = useRef<HTMLDetailsElement>(null)
  const zoomAnchor = useRef<{ x: number; y: number; offsetX: number; offsetY: number } | null>(null)
  const drag = useRef<Drag | null>(null)
  const skipPlacementClick = useRef(false)
  const zoom = zoomLevels[zoomIndex]
  useLayoutEffect(()=>{
    const box=schematic.current, svg=drawing.current
    if(!box||!svg||boards<=5)return
    function update(){
      const scale=svg!.getBoundingClientRect().width/505
      if(!scale)return
      const start=Math.max(0,Math.floor((box!.scrollTop/scale-156)/pitch)-1)
      const stop=Math.ceil((box!.scrollTop+box!.clientHeight)/scale/pitch)+1
      setWindowRange(prev=>prev[0]===start&&prev[1]===stop?prev:[start,stop])
    }
    const observer=new ResizeObserver(update)
    observer.observe(box)
    box.addEventListener('scroll',update)
    update()
    return ()=>{observer.disconnect();box.removeEventListener('scroll',update)}
  },[boards,zoomIndex])
  const movingPart = parts.find(p => p.id === moving)
  const placing = Object.hasOwn(kinds, tool)
  const targets=guideWire&&tool==='wire'&&!active?[guideWire.a,guideWire.b]:[]
  const preview = placing && anchor ? placementAt(tool, anchor, circuit, analysis.root, movingPart, reversed, turns, model) : null
  const selectedWire = highlightedWire && wires.includes(highlightedWire) ? highlightedWire : null
  const labelledPart = active || placing ? undefined : analysis.links.find(link => link.p.id === hoveredPart)

  function changeZoom(next: number, cursor?: { clientX: number; clientY: number }) {
    const viewport = schematic.current
    const svg = drawing.current
    if (!viewport || !svg || next === zoomIndex || next < 0 || next >= zoomLevels.length) return
    const windowRect = viewport.getBoundingClientRect()
    const bounds = svg.getBoundingClientRect()
    const x = cursor?.clientX ?? windowRect.left + viewport.clientWidth / 2
    const y = cursor?.clientY ?? windowRect.top + viewport.clientHeight / 2
    zoomAnchor.current = {
      x: (x - bounds.left) / bounds.width,
      y: (y - bounds.top) / bounds.height,
      offsetX: x - windowRect.left,
      offsetY: y - windowRect.top,
    }
    setZoomIndex(next)
  }

  useLayoutEffect(() => {
    const viewport = schematic.current
    const svg = drawing.current
    const anchor = zoomAnchor.current
    if (!viewport || !svg || !anchor) return
    const bounds = svg.getBoundingClientRect()
    const windowRect = viewport.getBoundingClientRect()
    viewport.scrollBy({
      left: bounds.left + anchor.x * bounds.width - windowRect.left - anchor.offsetX,
      top: bounds.top + anchor.y * bounds.height - windowRect.top - anchor.offsetY,
      behavior: 'instant',
    })
    zoomAnchor.current = null
  }, [zoomIndex])

  useEffect(() => {
    const viewport = schematic.current
    if (!viewport) return
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey || !event.deltaY) return
      event.preventDefault()
      changeZoom(zoomIndex + (event.deltaY < 0 ? 1 : -1), event)
    }
    viewport.addEventListener('wheel', onWheel, { passive: false })
    return () => viewport.removeEventListener('wheel', onWheel)
  }, [zoomIndex])
  function choose(k: string) {
    skipPlacementClick.current = false
    t(k)
    pick([])
    move('')
    setAnchor('')
    rotate(0)
    setReversed(false)
    setNotice('')
    highlightWire(null); selectPart('')
    hoverPart('')
  }

  // The camera goes straight to its connector, there is no place to choose.
  function plugCamera() {
    choose('wire')
    const plugged = parts.find(p => p.type === 'camera')
    if (plugged) return selectPart(plugged.id)
    const id = String(1 + Math.max(0, ...parts.map(p => Number(p.id) || 0)))
    change({ ...circuit, wires, parts: [...parts, { id, type: 'camera', pins: [cameraPort], value: 0 }] })
    selectPart(id)
  }

  function hit(id: string) {
    if (active || placing) return
    if (tool === 'erase') {
      const remaining = parts.filter(p => !p.pins.includes(id))
      if (remaining.length !== parts.length) change({ ...circuit, parts: remaining, wires })
      return
    }
    highlightWire(null); selectPart('')
    if (!picked.length) {
      pick([id])
      return
    }
    if (picked[0] !== id) change({ ...circuit, parts, wires: [...wires, { a: picked[0], b: id, color: wireColor(picked[0],color) }] })
    choose('wire')
  }

  function selectWire(wire: Wire) {
    if(placing)return
    if(tool==='erase'&&!active)return change({...circuit,wires:wires.filter(w=>w!==wire)})
    pick([])
    selectPart('')
    highlightWire(wire)
    if (wireList.current) wireList.current.open = true
  }

  function place(type: string, target: string, part: Part | undefined, flip: boolean) {
    if (!target) {
      setAnchor('')
      setNotice('Vyber otvor na nepájivém poli.')
      return
    }
    const result = placementAt(type, target, circuit, analysis.root, part, flip, part?0:turns, model)
    setAnchor(target)
    if (result.error) {
      setNotice(result.error)
      return
    }
    if (part) {
      if (result.pins.some((pin, i) => pin !== part.pins[i]))
        change({ ...circuit, wires, parts: parts.map(p => p.id === part.id ? { ...p, rotation:((p.rotation||0)+(flip?180:0))%360, pins: result.pins } : p) })
    } else {
      const id = String(1 + Math.max(0, ...parts.map(p => Number(p.id) || 0)))
      change({ ...circuit, wires, parts: [...parts, { id, type, rotation:flip?180:turns*90, pins: result.pins, value: kinds[type][2] }] })
    }
    choose('wire')
  }

  function boardPoint(clientX: number, clientY: number) {
    const matrix = drawing.current?.getScreenCTM()
    return matrix && new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse())
  }

  function targetAt(event: { clientX: number; clientY: number }, offsetX = 0, offsetY = 0) {
    const viewport = schematic.current?.getBoundingClientRect()
    if (!viewport || event.clientX < viewport.left || event.clientX > viewport.right ||
      event.clientY < viewport.top || event.clientY > viewport.bottom) return ''
    const position = boardPoint(event.clientX, event.clientY)
    return position ? nearestHole(position.x - offsetX, position.y - offsetY, boards) || '' : ''
  }

  function beginDrag(event: PointerEvent, type: string, part?: Part) {
    if (!event.isPrimary || event.button !== 0 || drag.current || (part && placing)) return
    const position = boardPoint(event.clientX, event.clientY)
    if (!position) return
    const [x, y] = part && holes.includes(localHole(part.pins[0])) ? point(part.pins[0]) : [position.x, position.y]
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = {
      id: event.pointerId, type, part,
      startX: event.clientX, startY: event.clientY,
      offsetX: position.x - x, offsetY: position.y - y, started: false,
    }
  }

  function dragOver(event: PointerEvent) {
    const gesture = drag.current
    if (!gesture || event.pointerId !== gesture.id) return
    if (!gesture.started) {
      if (Math.hypot(event.clientX - gesture.startX, event.clientY - gesture.startY) < 5) return
      gesture.started = true
      if (gesture.part) {
        choose(gesture.type)
        move(gesture.part.id)
      }
    }
    setAnchor(targetAt(event, gesture.offsetX, gesture.offsetY))
    setNotice('')
  }

  function endDrag(event: PointerEvent) {
    const gesture = drag.current
    if (!gesture || event.pointerId !== gesture.id) return
    drag.current = null
    if (!gesture.started) return
    place(gesture.type, targetAt(event, gesture.offsetX, gesture.offsetY), gesture.part || movingPart, gesture.part ? false : reversed)
    skipPlacementClick.current = Boolean(gesture.part)
    if (gesture.part) setTimeout(() => { skipPlacementClick.current = false }, 0)
  }

  function cancelDrag(event: PointerEvent) {
    if (drag.current?.id !== event.pointerId) return
    if (drag.current.started) choose('wire')
    drag.current = null
  }

  const dragHandlers = {
    onPointerMove: dragOver,
    onPointerUp: endDrag,
    onPointerCancel: cancelDrag,
    onLostPointerCapture: cancelDrag,
  }

  function tweak(id: string, value: number) {
    change({ ...circuit, wires, parts: parts.map((p) => (p.id === id ? { ...p, value } : p)) }, true)
  }
  // A trackpad tap can begin and end between two simulation samples.
  const presses = useRef(new Map<string,{start:number,timer?:number}>())
  const latest = useRef(tweak)
  latest.current = tweak
  useEffect(() => {
    const pending = presses.current
    return () => { for (const press of pending.values()) clearTimeout(press.timer) }
  }, [])
  function press(id: string) {
    clearTimeout(presses.current.get(id)?.timer)
    presses.current.set(id,{start:performance.now()})
    tweak(id,1)
  }
  function release(id: string) {
    const state = presses.current.get(id)
    if (!state) return
    clearTimeout(state.timer)
    state.timer = window.setTimeout(() => {
      presses.current.delete(id)
      latest.current(id,0)
    },Math.max(0,100 - (performance.now()-state.start)))
  }
  const dot = (id: string) => {
    const [x, y] = point(id),
      pin = id.startsWith('P'),
      sel = picked.includes(id),
      endpoint = selectedWire?.a === id || selectedWire?.b === id,
      lit = !active && hover && analysis.root(hover) === analysis.root(id)
    const marker = {
      'data-dot': id,
      pointerEvents: 'none',
      fill: sel ? '#ff8b20' : endpoint ? selectedWire?.color : lit ? '#18c8b3' : '#687885',
      stroke: endpoint ? '#fff' : pin ? '#e7c56e' : '#c3cad0',
      strokeWidth: endpoint ? 2.5 : pin ? 2 : 1.5,
    }
    return pin && ['GND', 'AGND'].includes(header()[Number(id.slice(1)) - 1])
      ? <rect key={id} {...marker} x={x - 5} y={y - 5} width="10" height="10" />
      : <circle key={id} {...marker} cx={x} cy={y} r={pin ? 5 : 3.3} />
  }
  const ends = new Map<string,string>(), wireMask = useId()+'wire'
  for (const wire of wires) {
    ends.set(wire.a, wire.color)
    ends.set(wire.b, wire.color)
  }
  const hitArea = (id: string) => {
    const [x,y] = point(id)
    return (
      <g
        key={id}
        data-hole={id}
        onClick={() => hit(id)}
        onPointerEnter={() => !active && show(id)}
        onPointerLeave={() => show('')}
        pointerEvents={active ? "none" : undefined} style={{ cursor: 'crosshair' }}
      >
        <title>{pinTooltip(id)}</title>
        <circle cx={x} cy={y} r="7" fill="transparent" />
      </g>
    )
  }
  const [menu, popup] = useState<{ id: string; x: number; y: number } | null>(null)
  const selected = analysis.links.find((l) => l.p.id === menu?.id)
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if(e.key==='Delete' && !active && !placing && !help && (selectedWire || selectedId) &&
        !(e.target as Element)?.closest?.('input,textarea,select,[contenteditable],dialog') && !document.querySelector('dialog[open],.modal')) {
        e.preventDefault()
        e.stopImmediatePropagation()
        if(selectedWire)change({...circuit,wires:wires.filter(w=>w!==selectedWire)})
        else if(parts.some(p=>p.id===selectedId))change({...circuit,parts:parts.filter(p=>p.id!==selectedId)})
        choose('wire')
        popup(null)
      }
      if (e.key === 'Escape' && !help && !diagram) {
        popup(null)
        highlightWire(null); selectPart('')
        pick([])
        if (placing) {
          drag.current = null
          choose('wire')
        }
      }
    }
    window.addEventListener('keydown', esc,true)
    function outside(e:Event){
      if(!(e.target as Element).closest('.board :is([data-part],.schematicWire,.part,.partMenu,.wireList,.tools)')){
        selectPart('')
        highlightWire(null)
      }
    }
    window.addEventListener('pointerdown',outside,true)
    return () => {window.removeEventListener('keydown', esc,true);window.removeEventListener('pointerdown',outside,true)}
  })
  function setSensor(id: string, patch: Partial<Circuit['parts'][number]>) {
    change({ ...circuit, wires, parts: parts.map(p => p.id === id ? {...p, ...patch} : p) })
  }
  const rgb = (gpio:number[]) => [0,2,3].map(i => Math.round(255*ledIntensity(out[gpio[i]],false))).join(',')
  function setMode(mode:Mode,id?:string) {
    change({...circuit,parts:parts.map(p=>adjustable(p.type)&&(!id||p.id===id)?{...p,mode}:p)})
  }
  const options=Object.entries(modes).map(([v,label])=><option key={v} value={v}>{label}</option>)
  const controls = ({ p, pin, valid, gpio, names, transistor, reverse }: typeof analysis.links[number]) => {
    const level = p.type === 'led' && valid ? ledIntensity(out[pin], !transistor && names[0] === '3V3') : 0
    return (
    <div className={sensors[p.type] ? 'sensorPanel' : ''} key={p.id}
      onPointerEnter={() => hoverPart(p.id)} onPointerLeave={() => hoverPart('')}>
    <div className="part" data-picked={selectedId===p.id} onPointerDown={e=>{if(!active&&!placing&&!(e.target as Element).closest("button,input,select")){highlightWire(null);selectPart(p.id)}}}>
      <i
        style={{ background: !valid ? '#e89437' : p.type === 'rgb' ? 'rgb('+rgb(gpio)+')' : p.type === 'led' ? ledColor(level) : '#0e9384' }}
      />
      <span>
        {p.label || sensors[p.type]?.model || kinds[p.type][0]} <small>{sensors[p.type]
          ? valid ? 'SDA ' + gpio[2] + ' · SCL ' + gpio[3] : 'Zkontroluj zapojení'
          : p.type==='motor' ? !valid?'Zkontroluj zapojení':Math.round(100*(ledIntensity(out[pin],false)-ledIntensity(out[reverse],false)))+' %' : p.type==='pump' ? !valid?'Zkontroluj zapojení':ledIntensity(out[pin],false)?'Čerpá':'Stojí' : p.type==='camera' ? valid ? 'konektor CAMERA' : 'Zkontroluj zapojení' : dip.includes(p.type) ? valid ? 'zapojeno' : 'zkontroluj' : pin >= 0 ? boardText('GP' + pin) : p.pins.join('–')}</small>
      </span>
      {p.type === 'led' && valid && <output className="ledPercent" aria-label="Jas LED" title="Jas LED" aria-live="off">
        {Math.round(level * 100)} %
      </output>}
      {!active && sensors[p.type] && (
        <select aria-label={'Adresa ' + sensors[p.type].model + ' ' + p.id} value={sensorAddress(p)}
          onChange={e => setSensor(p.id, {address: Number(e.target.value)})}>
          {sensors[p.type].addresses.map(addr => <option key={addr} value={addr}>{hex(addr)}</option>)}
        </select>
      )}
      {p.type === 'res' && (
        <>
          <input
            aria-label="Odpor"
            type="number"
            min="1"
            value={p.value}
            onChange={(e) => tweak(p.id, Math.max(1, +e.target.value))}
          />{' '}
          Ω
        </>
      )}
      {['pot', 'ldr','light','sound'].includes(p.type) && (
        <>
          <input
            aria-label={kinds[p.type][0]}
            type="range"
            value={p.value}
            onChange={(e) => tweak(p.id, +e.target.value)}
          />
          {p.value}%
        </>
      )}
      {p.type==='pir'&&<button aria-pressed={!!p.value} onClick={()=>tweak(p.id,1-p.value)}>{p.value?'Ukončit pohyb':'Pohyb'}</button>}
      {p.type === 'button' && (
        <button
          onPointerDown={(e) => {
            if (e.button !== 0) return
            e.currentTarget.setPointerCapture(e.pointerId)
            press(p.id)
          }}
          onLostPointerCapture={() => release(p.id)}
          onKeyDown={e => { if (!e.repeat && ['Enter',' '].includes(e.key)) press(p.id) }}
          onKeyUp={() => release(p.id)} onBlur={() => release(p.id)}
        >
          {p.value ? 'Stisknuto' : 'Podržet'}
        </button>
      )}
      {valid&&['relay','switchDC'].includes(p.type)&&<small>{ledIntensity(out[pin],false)?'sepnuto':'rozepnuto'}</small>}
      {p.type === 'buzz' && <small>{out[pin]?.duty ? out[pin].hz + ' Hz' : 'Ticho'}</small>}
      {!active && <> {p.type!=='camera'&&<><button
        title="Přepojit"
        onClick={() => {
          popup(null)
          choose(p.type)
          move(p.id)
        }}
      >
        {menu?.id === p.id ? 'Přepojit' : '↗'}
      </button>
      <button
        title="Otočit"
        onClick={() =>
          change({ ...circuit, wires, parts: parts.map((x) => (x === p ? { ...p, rotation:((p.rotation||0)+180)%360,pins: [...p.pins].reverse() } : x)) })
        }
      >
        {menu?.id === p.id ? 'Otočit' : '↻'}
      </button></>}
      <button title="Odebrat" onClick={() => change({ ...circuit, wires, parts: parts.filter((x) => x !== p) })}>
        {menu?.id === p.id ? 'Odebrat' : '×'}
      </button>
      </>}
    </div>
    {adjustable(p.type)&&<label className="simMode">Změny hodnot<select aria-label={'Režim '+(p.label||kinds[p.type][0])+' '+p.id} value={p.mode||'fixed'} onChange={e=>setMode(e.target.value as Mode,p.id)}>{options}</select></label>}
    {p.type==='camera'&&valid&&<div className="cameraView">{camera}</div>}
    {p.type==='stick'&&<>
      {['X','Y'].map((axis,i)=><label className="sensorReading" key={axis}>Osa {axis}
        <input type="range" min="0" max="100" value={i?p.readings?.y??50:p.value} onChange={e=>i?setSensor(p.id,{readings:{...p.readings,y:+e.target.value}}):tweak(p.id,+e.target.value)}/>
      </label>)}
      <label><input type="checkbox" checked={!!p.readings?.pressed} onChange={e=>setSensor(p.id,{readings:{...p.readings,pressed:Number(e.target.checked)}})}/>Stisk páčky</label>
    </>}
    {p.type==='keypad'&&<div className="keyMatrix">{[...keys].map((k,i)=><button key={k} aria-pressed={p.value===i+1} onClick={()=>tweak(p.id,p.value===i+1?0:i+1)}>{k}</button>)}</div>}
    {(p.type==='ranger'||p.type==='climate')&&<label className="sensorReading">
      {p.type==='climate'?'Teplota':'Vzdálenost'}
      <input type="range" min="0" max={p.type==='climate'?50:350} value={p.value} onChange={e=>tweak(p.id,+e.target.value)}/>
      <output>{p.value} {p.type==='climate'?'°C':'cm'}</output>
    </label>}
    {p.type==='climate'&&<label className="sensorReading">Vlhkost
      <input type="range" value={p.humidity??55} onChange={e=>setSensor(p.id,{humidity:+e.target.value})}/>
      <output>{p.humidity??55} %</output>
    </label>}
    {sensors[p.type]?.channels.map((channel, i) => {
      const reading = (!i ? p.value : p.type === 'sht31' ? p.humidity : p.readings?.[channel.method]) ?? channel.initial
      return <label className="sensorReading" key={channel.method}>
        {channel.label}
        <input type="range" min={channel.min} max={channel.max} step={channel.step} value={reading}
          aria-label={channel.label + ' ' + (p.label || sensors[p.type].model) + ' ' + p.id}
          onChange={e => setSensor(p.id,  !i ? {value: +e.target.value} : p.type === 'sht31' ? {humidity: +e.target.value} : {readings:{...p.readings,[channel.method]:+e.target.value}})} />
        <output>{reading.toLocaleString('cs-CZ')} {channel.unit}</output>
      </label>
    })}
    </div>
    )
  }
  const currentWireColor = selectedWire?.color ?? color
  const colorButtons = wireColors.map(c => (
    <button
      key={c}
      className="wireSwatch"
      aria-label={'Barva ' + c}
      aria-pressed={currentWireColor === c}
      style={{backgroundColor:c}}
      onClick={event => {
        event.currentTarget.closest<HTMLElement>('[popover]')?.hidePopover()
        if (!selectedWire) return paint(c)
        const updated = {...selectedWire,color:c}
        change({...circuit,wires:wires.map(w=>w===selectedWire?updated:w)})
        highlightWire(updated)
      }}
    />
  ))
  return (
    <div className="board">
      {diagram&&<Diagram circuit={circuit} analysis={analysis} initial={selectedWire?analysis.root(selectedWire.a):undefined}
        close={i=>{
          showDiagram(false)
          if(i===undefined)return
          const wire=wires[i]
          choose('wire')
          highlightWire(wire)
          requestAnimationFrame(()=>drawing.current?.querySelector('[data-wire="'+i+'"]')?.scrollIntoView({block:'center',inline:'center'}))
        }}/>}
      <div className="tools">
        {!active&&<>
        <Catalog code={code} choose={id=>{
          if(id==='board'){
            choose('wire')
            change({...circuit,boards:boards+1})
            requestAnimationFrame(()=>schematic.current?.scrollTo({top:schematic.current.scrollHeight}))
          }else if(id==='camera')plugCamera()
          else choose(id)
        }}/>
        <button className="boardButton wireTool" aria-pressed={tool==='wire'} onClick={()=>choose('wire')}>Vodič</button>
        <div className="wirePaletteInline" role="group" aria-label="Barvy vodiče">{colorButtons}</div>
        <button className="boardButton wirePaletteToggle" aria-label="Barvy vodiče" title="Barvy vodiče" popoverTarget={wirePaletteId}>
          <span className="wireSwatch" style={{backgroundColor:currentWireColor}} aria-hidden="true"/>
          <span aria-hidden="true">▾</span>
        </button>
        <div id={wirePaletteId} className="wirePalettePopover" popover="auto" role="group" aria-label="Barvy vodiče">{colorButtons}</div>
        <button title="Odebrat součástku nebo vodič (Del)" aria-pressed={tool==='erase'} className="boardButton eraseTool" onClick={()=>choose(tool==='erase'?'wire':'erase')}><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/></svg></button>
        </>}

        <div className="boardZoom" role="group" aria-label="Měřítko zapojení">
          <button
            className="boardButton"
            type="button"
            aria-label="Oddálit zapojení"
            disabled={zoomIndex === 0}
            onClick={() => changeZoom(zoomIndex - 1)}
          >
            −
          </button>
          <button
            className="boardButton"
            type="button"
            aria-label={`Měřítko ${zoom} %, obnovit výchozí měřítko`}
            title="Obnovit měřítko"
            onClick={() => changeZoom(3)}
          >
            {zoom} %
          </button>
          <button
            className="boardButton"
            type="button"
            aria-label="Přiblížit zapojení"
            disabled={zoomIndex === zoomLevels.length - 1}
            onClick={() => changeZoom(zoomIndex + 1)}
          >
            +
          </button>
        </div>
      </div>
      <div className="hint">
        {active ? "Ovládej vstupy přímo na součástkách." : placing ? <>
          <button className="dragPart" onContextMenu={e=>{e.preventDefault();turn()}} onPointerDown={e => beginDrag(e, tool)} {...dragHandlers}>
            ⠿ {sensors[tool]?.model || kinds[tool][0]}
          </button>
          <span role="status" style={{color: preview?.error || notice ? '#a31c43' : '#116650'}}>
            {preview?.error || notice || (preview ? preview.pins.join(' · ') : 'Přetáhni nebo klikni do pole')}
          </span>
          <button title="Otočit pravým tlačítkem" onClick={turn}>↻ {reversed?180:turns*90}°</button>
          <button onClick={() => choose('wire')}>Zrušit</button>
        </> : labelledPart ? partHint(labelledPart.p.type) || 'VCC na 3V3 · GND na zem · SDA a SCL na stejnou sběrnici I²C'
          : picoPinName(hover) ? pinTooltip(hover)
          : selectedWire
          ? 'Změň barvu nahoře nebo smaž vodič klávesou Del.'
          : tool === 'erase'
          ? 'Klikni na součástku nebo vodič k odebrání.'
          : picked.length ? 'Vyber konec vodiče' : parts.some(p=>p.type==='pump') ? boardText('Motor napájej mimo pole z vlastního zdroje, nikdy z Pica. Před spuštěním ho ponoř.') : 'Propoj dva vývody kliknutím'}{' '}
        <b>{placing ? '' : picoPinName(hover) || labelledPart ? '' : hover}</b>
        {!!picked.length && <button onClick={() => pick([])}>Zrušit</button>}
      </div>
      <div className="schematic" ref={schematic}>
        <svg ref={drawing}
          onContextMenu={e=>{if(placing){e.preventDefault();turn()}}}
          onPointerMove={e => { if (placing && !drag.current) { setAnchor(targetAt(e)); setNotice('') } }}
          onPointerLeave={() => { if (!drag.current) setAnchor('') }}
          onClick={e => {
            if (skipPlacementClick.current) {skipPlacementClick.current = false; return}
            if (placing) place(tool, targetAt(e), movingPart, reversed)
          }} viewBox={"0 0 505 "+(435+pitch*(boards-1))} width={zoom + '%'} aria-label={boardName()+' a nepájivé pole'}>
          {onCar() ? <PiArt/> : <>
          <rect
            x="44"
            y="16"
            width="414"
            height="114"
            rx="8"
            fill="#08745e"
            stroke="#085a49"
            strokeWidth="2"
          />
          <rect x="28" y="53" width="53" height="40" rx="3" fill="#bbc9cf" stroke="#687985" />
          <rect x="26" y="59" width="8" height="28" fill="#56636d" />
          <rect x="104" y="59" width="26" height="26" fill="#ddd" rx="3" />
          <circle cx="117" cy="72" r="8" fill="#fafafa" />
          <rect x="178" y="51" width="44" height="44" fill="#123131" rx="3" />
          <text x="200" y="75" fill="white" fontSize="9" textAnchor="middle">
            RP2040
          </text>
          <text x="245" y="77" fill="#fff" fontSize="15" fontWeight="bold">
            Pico W
          </text>
          <rect x="321" y="47" width="65" height="52" rx="3" fill="#c6d4d7" />
          <path d="M398 55h32v10h-23v10h23v10h-23v10h30" fill="none" stroke="#d7bb75" strokeWidth="3" />
          <g aria-label={out.LED?.led ? 'Vestavěná LED svítí' : 'Vestavěná LED nesvítí'}>
            {out.LED?.led && <circle cx="149" cy="62" r="13" fill="#b7ff52" opacity=".55" />}
            <rect x="144" y="59" width="10" height="7" fill={out.LED?.led ? '#b7ff52' : '#bfd9be'} />
            <text x="149" y="81" fontSize="9" textAnchor="middle" fill="white">LED</text>
          </g>
          </>}
          {header().map((n, i) => {
            const [x, y] = point(pins[i])
            return (
              <text
                key={i}
                fontSize={n.length > 4 ? 5.8 : 8.5}
                fontWeight={onCar() && n.startsWith('GP') ? 'bold' : undefined}
                x={x}
                y={y + (onCar() ? i % 2 ? -9 : 16 : i < 20 ? -9 : 15)}
                textAnchor="middle"
                fill="#fff"
              >
                {onCar() ? n.replace(/^GP|^ID_/, '').replace('VBUS', '5V') : n.replace('GP', '')}
              </text>
            )
          })}
          {indices.map(i=><g key={i} transform={'translate(0 '+i*pitch+')'}>
          {boards>1&&<text x="12" y="150" fontSize="12" fill="#435065">Pole {i+1}</text>}
          <rect
            x="6"
            y="156"
            width="493"
            height="269"
            rx="9"
            fill="#f3f5f7"
            stroke="#cbd3de"
            strokeWidth="2"
          />
          <rect x="13" y="289" width="478" height="11" fill="#dde2e8" rx="4" />
          {[169, 202, 396, 422].map((y, i) => (
            <path key={y} d={'M30 ' + y + 'h450'} stroke={i % 2 ? '#2984cc' : '#e15454'} strokeWidth="1.6" />
          ))}
          {rows.map((r, i) => (
            <text
              key={r}
              x="16"
              y={point(r + ([0, 1, 12, 13].includes(i) ? ':1' : '1'))[1] + 4}
              fontSize="11"
              fill="#536176"
            >
              {r[0]}
            </text>
          ))}
          {Array.from({ length: 30 }, (_, i) => (
            <text key={i} x={35 + 15 * i} y="165" textAnchor="middle" fontSize="9" fill="#596577">
              {i + 1}
            </text>
          ))}
          </g>)}
          {contacts.filter(id => !ends.has(id)).map(dot)}
          {Array.from(ends, ([id, color]) => {
            const [x,y] = point(id)
            return <g key={id} pointerEvents="none">
              <circle cx={x} cy={y} r={endRadius(id)} fill={color}/>
              {dot(id)}
            </g>
          })}
          {/* A wire runs above the board, it covers every hole on its way except its own two ends. */}
          {wires.map((wire, i) => {
            const path = wirePath(wire.a, wire.b), mask = wireMask + i
            return <g key={i} data-wire={i} data-selected={wire === selectedWire}
              className="schematicWire" onClick={() => selectWire(wire)}>
              {!active&&<title>{wireLabel(wire)}</title>}
              <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="505" height={435+pitch*(boards-1)}>
                <rect width="505" height={435+pitch*(boards-1)} fill="white"/>
                {[wire.a,wire.b].map(id => { const [x,y] = point(id); return <circle key={id} cx={x} cy={y} r={endRadius(id)} fill="black"/> })}
              </mask>
              <g mask={`url(#${mask})`} pointerEvents="none">
                <path d={path} className="wireBorder" />
                <path d={path} className="wireLine" stroke={wire.color} />
              </g>
              <path d={path} className="wireHit" pointerEvents={placing||active ? 'none' : 'stroke'} />
            </g>
          })}
          {/* Keep every contact clickable, including those beneath a wire. */}
          {contacts.filter(id=>!targets.includes(id)).map(hitArea)}
          <g pointerEvents="none">
            {analysis.links.map(({ p, pin, names, valid, gpio, reverse, transistor }) => {
              const [x, y] = point(p.pins[0]),
                [u, v] = point(p.pins[1] || p.pins[0]),
                spec = sensors[p.type]
              const offset=boardIndex(p.pins[0])*pitch
              let a = (x + u) / 2
              let b = (y + v) / 2
              if (p.type === 'camera') {
                a = 424
                b = 100
              } else if (dip.includes(p.type)) {
                a = (x + point(p.pins[p.pins.length/2])[0])/2
                b = (y + point(p.pins[p.pins.length/2])[1])/2
              } else if (adapters[p.type]) {
                a = Math.min(431,Math.max(61,(x+point(p.pins[p.pins.length-1])[0])/2))
                b += y-offset>380 || (y-offset<290 && ['switchDC','supply'].includes(p.type))?-28:28
              } else if (spec) {
                a = Math.min(458, Math.max(47, p.pins.reduce((sum,id) => sum + point(id)[0], 0) / 4))
                b = Math.min(offset+408, Math.max(offset+30, y + 31))
              } else if (p.type === 'rgb') {
                a = (x + point(p.pins[3])[0])/2
                b += localHole(p.pins[0])[0] === 'F' ? -16 : 16
              } else if (p.type === 'pot') {
                const [w, z] = point(p.pins[2])
                a = (x + u + w) / 3
                b = (y + v + z) / 3
                if (y === v && y === z) {
                  const row = localHole(p.pins[0])[0]
                  // At the center of the breadboard the body fits between E and F.
                  b += row === 'E' ? 16 : row === 'F' ? -16 : row === 'I' || row === 'J' ? -12 : 12
                }
              }
              const level = p.type === 'led' && valid ? ledIntensity(out[pin], !transistor && names[0] === '3V3') : 0
              const pinAngle = Math.atan2(v - y, u - x) * 180 / Math.PI
              return (
                <g
                  key={p.id}
                  data-part={p.type} data-picked={p.id===selectedId} aria-label={"V poli · "+kinds[p.type][0]}
                  data-led-brightness={p.type === 'led' ? Math.round(level * 100) : undefined}
                  pointerEvents={placing ? 'none' : 'visiblePainted'}
                  style={{ cursor: active ? adjustable(p.type)?'pointer':'default' : tool === 'erase' ? 'pointer' : p.type === 'camera' ? 'default' : 'grab', touchAction:'none' }}
                  {...dragHandlers}
                  onPointerEnter={() => hoverPart(p.id)}
                  onPointerLeave={() => hoverPart('')}
                  onPointerDown={e=>{
                    if(!active){highlightWire(null);selectPart(p.id);if(!['button','camera'].includes(p.type)&&tool!=='erase')beginDrag(e,p.type,p);return}
                    if(e.button!==0||!adjustable(p.type)||p.type==='button')return
                    if(['pot','ldr','light','sound'].includes(p.type)){
                      turning.current={id:p.id,x:e.clientX,y:e.clientY,value:p.value}
                      e.currentTarget.setPointerCapture(e.pointerId)
                    }else if(p.type==='pir')tweak(p.id,1-p.value)
                    else popup({id:p.id,x:Math.max(4,Math.min(innerWidth-355,e.clientX)),y:Math.max(4,Math.min(innerHeight-320,e.clientY))})
                  }}
                  onPointerMove={e=>{
                    if(!active)return dragOver(e)
                    const start=turning.current
                    if(start?.id===p.id)tweak(p.id,Math.max(0,Math.min(100,Math.round(start.value+e.clientX-start.x+start.y-e.clientY))))
                  }}
                  onLostPointerCapture={e=>{turning.current=null;cancelDrag(e)}}
                  onClick={() => {
                    if(active)return
                    if (tool === 'erase') {
                      hoverPart('')
                      change({ ...circuit, wires, parts: parts.filter(part => part !== p) })
                    }
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault()
                    if(placing)return
                    popup({
                      id: p.id,
                      x: Math.min(innerWidth - 360, e.clientX),
                      y: Math.max(0, Math.min(innerHeight - (guides[p.type] ? 375 : spec ? 290 : 190), e.clientY)),
                    })
                  }}
                >
                  {!active&&<title>{kinds[p.type][0]} · pravým tlačítkem upravíš součástku</title>}
                  {p.type === 'camera' ? <path d={`M${x} ${y - 14}V82H${a}`} fill="none" stroke="#e9eef0" strokeWidth="9" strokeLinejoin="round"/> : p.pins.map((id, i) => {
                    const [px, py] = point(id)
                    return spec ? <line key={i} x1={px} y1={py} x2={a - 30 + i * 20} y2={b - 14}
                      stroke={['#cd3b45','#33465f','#137768','#6251aa'][i]} strokeWidth="2.5">
                      {!active&&<title>{busPins[i]} · {id}</title>}</line>
                      : <line key={i} x1={px} y1={py}
                        x2={adapters[p.type] ? dip.includes(p.type)?px:a+(i-(p.pins.length-1)/2)*10 : p.type === 'pot' ? a + Math.min(7, Math.max(-7, px - a)) : a}
                        y2={b} stroke="#65707e" strokeWidth="3">
                        {!active&&<title>{componentPinLabel(p.type, i, names[i])} · {id}</title>}
                      </line>
                  })}
                  <g transform={'translate(' + a + ' ' + b + ') rotate(' + (['res','led'].includes(p.type)?0:p.rotation||0) + ')'}>
                    {adapters[p.type] ? <KitPart reverse={reverse} {...{p,gpio,pin,valid,out}} /> : p.type === 'res' ? (
                      <g transform={'rotate(' + pinAngle + ')'}>
                        <path data-part-body=""
                          d="M-12 -2V2Q-12 5 -9 5H9Q12 5 12 2V-2Q12 -5 9 -5H-9Q-12 -5 -12 -2Z"
                          fill="#edc693" stroke="#9e7042" />
                        {bands(p.value).map((c, i) => (
                          <rect key={i} x={-8 + i * 5} y="-4.5" width="2.8" height="9" fill={c} pointerEvents="none" />
                        ))}
                        <path d="M-9 -3h18" stroke="#fff" opacity=".3" pointerEvents="none" />
                      </g>
                    ) : spec ? (
                      <g textAnchor="middle" fill="white" fontWeight="bold" pointerEvents="none">
                        <rect data-part-body="" x="-32" y="-21" width="64" height="42" rx="4" fill="transparent" stroke={valid?"none":"#ef922c"} pointerEvents={placing?'none':'all'}/>
                        <svg x="-39" y="-25" width="78" height="50"><PartArt type={p.type}/></svg>
                      </g>
                    ) : p.type === 'tm' ? (
                      <g>
                        <rect data-part-body="" x="-35" y="-14" width="70" height="28" rx="4" fill="#08745e" stroke="#085a49" />
                        <rect x="-28" y="-11" width="56" height="22" rx="2" fill="#1e303b" pointerEvents="none" />
                        <path d="M-31 -5v10M31 -5v10" stroke="#dbc68d" strokeWidth="2" strokeLinecap="round" pointerEvents="none" />
                        <text
                          textAnchor="middle"
                          y="6"
                          fontSize="17"
                          fontFamily="monospace"
                          fill="#ff5959"
                          opacity={0.25 + (out[pin]?.brightness ?? 7) / 10}
                          pointerEvents="none"
                        >
                          {out[pin]?.text || '····'}
                        </text>
                      </g>
                    ) : p.type === 'button' ? (
                      <g
                        pointerEvents={placing ? 'none' : 'all'}
                        style={{ cursor: 'pointer' }}
                        onPointerDown={(e) => {
                          if (e.button !== 0 || tool === 'erase') return
                          e.currentTarget.setPointerCapture(e.pointerId)
                          press(p.id)
                        }}
                        onLostPointerCapture={() => release(p.id)}
                      >
                        <rect data-part-body="" x="-12" y="-12" width="24" height="24" rx="3" fill="#78818a" stroke="#56636d" />
                        <path d="M-8 -8h2M6 -8h2M-8 8h2M6 8h2"
                          stroke="#dce4e8" strokeLinecap="round" pointerEvents="none" />
                        <circle cy={p.value ? 1 : 0} r={p.value ? 6 : 7.5}
                          fill={p.value ? '#101a29' : '#172337'} stroke="#a9b5c3" pointerEvents="none" />
                      </g>
                    ) : p.type === 'pot' ? (
                      <>
                        <rect data-part-body="" x="-11" y="-11" width="22" height="22" rx="4"
                          fill="#34768f" stroke="#fff" strokeWidth="2" />
                        <circle r="8" fill="#dbe4e9" stroke="#3d5868" pointerEvents="none" />
                        <g data-pot-knob="" transform={`rotate(${Math.min(100, Math.max(0, p.value)) * 2.7 - 135})`}
                          pointerEvents="none">
                          <path d="M0 -5v8" stroke="#435969" strokeWidth="2" strokeLinecap="round" />
                          <circle cy="-5" r="1.5" fill="#172337" />
                        </g>
                      </>
                    ) : p.type === 'ldr' ? (
                      <>
                        <circle data-part-body="" r="11" fill="#edc693" stroke="#fff" strokeWidth="2" />
                        <path d="M-7 4h3V-4q0-2 2-2t2 2v8q0 2 2 2t2-2v-8h3"
                          fill="none" stroke="#923e28" strokeWidth="1.7" strokeLinecap="round" pointerEvents="none" />
                      </>
                    ) : p.type === 'buzz' ? (
                      <>
                        <circle data-part-body="" r="15" fill="#192738" stroke="#fff" strokeWidth="2" />
                        <circle r="11" fill="#344459" stroke="#576678" pointerEvents="none" />
                        {active&&valid&&out[pin]?.duty>0&&<circle r="17" fill="none" stroke="#08745e" strokeWidth="2"><animate attributeName="r" values="15;23" dur=".45s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur=".45s" repeatCount="indefinite"/></circle>}
                        <circle r="3.5" fill="#111a24" stroke="#a0aebb" pointerEvents="none" />
                      </>
                    ) : p.type === 'rgb' ? (
                      <>
                        <circle data-part-body="" r="12" stroke="white" strokeWidth="2"
                          data-rgb={valid ? rgb(gpio) : undefined} fill={valid ? 'rgb('+rgb(gpio)+')' : '#e89437'} />
                        <circle cx="-4" cy="-4" r="3" fill="white" opacity=".55" pointerEvents="none" />
                      </>
                    ) : p.type === 'led' ? (
                      <>
                        {level > 0 &&
                          <circle r={11 + 8 * level} fill="#ff462f" opacity={0.3 * level} pointerEvents="none" />}
                        <path data-part-body="" d="M8 -7A10.5 10.5 0 1 0 8 7Z"
                          transform={'rotate(' + pinAngle + ')'} stroke="#fff" strokeWidth="2" fill={ledColor(level)} />
                        <circle cx="-2.5" cy="-2.5" r="2.6" fill="white" pointerEvents="none" opacity=".65" />
                      </>
                    ) : null}
                  </g>
                </g>
              )
            })}
          </g>
          {labelledPart && <g className="componentPinLabels" pointerEvents="none">
            {labelledPart.p.pins.map((id, i) => (
              <PinLabel key={i} id={id} index={i} chip={dip.includes(labelledPart.p.type)}
                label={boardText(componentPinLabel(labelledPart.p.type, i, labelledPart.names[i]))} />
            ))}
          </g>}
          {preview && <g pointerEvents="none" data-preview={preview.error ? 'invalid' : 'valid'}
            fill={preview.error ? '#ba2244' : '#07755f'}>
            <polyline points={preview.pins.filter(Boolean).map(id => point(id).join(',')).join(' ')}
              stroke={preview.error ? '#ba2244' : '#07755f'} opacity=".55" fill="none" strokeWidth="8"/>
            {!preview.error&&<g opacity=".65" transform={'translate('+point(preview.pins[0]).join(' ')+') rotate('+(reversed?180:turns*90)+')'}>
              <svg x="-24" y="-52" width="48" height="32"><PartArt type={tool}/></svg>
            </g>}
            {preview.pins.map((id,i) => {
              if (!id) return null
              return <PinLabel key={i} id={id} index={i} chip={dip.includes(tool)} label={componentPinLabel(tool, i)} />
            })}
          </g>}
          {!active&&tool!=='erase'&&guideTargets&&guideTargets.length>2&&[...new Set(guideTargets)].map(id=>{
            const [x,y]=point(id)
            return <circle key={id} pointerEvents="none" cx={x} cy={y} r={7} stroke="#12665a" strokeWidth="2" fill="none"/>
          })}
          {!active&&tool!=='erase'&&(model?[model.pins[0]]:guideWire&&!placing?[guideWire.a,guideWire.b]:[]).map(id=>{
            const [x,y]=point(id)
            return <g key={id} pointerEvents="none">
              <circle cx={x} cy={y} r={8} stroke="white" strokeWidth="5" fill="none"/>
              <circle cx={x} cy={y} r={8} stroke={picked.includes(id)?'#087759':'#b41449'} strokeWidth="3" fill="none"/>
            </g>
          })}
          {targets.map(hitArea)}
        </svg>
      </div>
      <div className="components">
        <div className="componentsHeading">
          <h4>Součástky <small>{parts.length}</small></h4>
          <button className="boardButton" title="Technické schéma zapojení" aria-label="Technické schéma" onClick={()=>showDiagram(true)}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 5h6m8 0h5v14H3V5M12 5v14"/><rect x="8" y="2" width="8" height="6" fill="white"/><circle cx="12" cy="19" r="2" fill="currentColor"/>
            </svg>
            Schéma
          </button>
        </div>
        {parts.some(p=>adjustable(p.type))&&<div className="simAll">
          <button aria-label={automatic?"Pozastavit změny":"Spustit změny"} disabled={!active} aria-pressed={automatic} onClick={()=>toggleAuto(!automatic)}>{automatic?'Ⅱ Pozastavit změny':'▶ Spustit změny'}</button>
          <select aria-label="Nastavit všem vstupům" value="" onChange={e=>setMode(e.target.value as Mode)}><option value="" disabled>Nastavit všem…</option>{options}</select>
        </div>}
        {listedBoards.map(i=><section className="boardGroup" key={i}>
          <div className="boardHeading">Nepájivé pole {i+1}
            {!active&&boards>1&&i===boards-1&&<button className="removeBoard" title="Odebrat poslední prázdné pole"
              disabled={parts.some(p=>p.pins.some(id=>boardIndex(id)===i))||wires.some(w=>[w.a,w.b].some(id=>boardIndex(id)===i))}
              onClick={()=>{choose('wire');change({...circuit,boards:boards-1})}}>− Pole {boards}</button>}
          </div>
          {groups.get(i)?.map(controls)}
        </section>)}
        {help&&<WiringGuide type={help} close={()=>guide('')}/>}
        {menu && selected && (
          <div
            className="contextShade"
            onPointerDown={() => popup(null)}
            onContextMenu={(e) => {
              e.preventDefault()
              popup(null)
            }}
          >
            <section
              className="partMenu"
              style={{ left: menu.x, top: menu.y }}
              onPointerDown={(e) => e.stopPropagation()}
              onContextMenu={(e) => e.preventDefault()}
            >
              <button style={{ float: 'right' }} onClick={() => popup(null)}>
                ×
              </button>
              <b>
                {kinds[selected.p.type][0]} {!active&&selected.p.pins.join(' → ')}
              </b>
              {!active&&partGuide(selected.p.type) && <p>{partGuide(selected.p.type)}</p>}
              <button className="guideLink" onClick={()=>guide(selected.p.type)}>Jak zapojit součástku</button>
              {controls(selected)}
              {!active&&<label>
                Popisek{' '}
                <input
                  value={selected.p.label || ''}
                  onChange={(e) =>
                    change({ ...circuit,
                      wires,
                      parts: parts.map((x) => (x === selected.p ? { ...x, label: e.target.value } : x)),
                    })
                  }
                />
              </label>}
            </section>
          </div>
        )}
        {!!wires.length && (
          <details ref={wireList} className="wireList">
            <summary>Vodiče ({wires.length})</summary>
            <ul>
              {wires.map((wire, i) => (
                <li key={JSON.stringify([wire.a, wire.b, wire.color, i])}>
                  <button type="button" className="wireSelect" aria-pressed={wire === selectedWire}
                    onClick={() => selectWire(wire)}>
                    <span className="wireColor" style={{ backgroundColor: wire.color }} />
                    {wireLabel(wire)}
                  </button>
                  <button disabled={active} type="button" className="wireRemove" aria-label={'Odebrat vodič ' + wireLabel(wire)}
                    onClick={() => {
                      if (wire === selectedWire) highlightWire(null)
                      change({ ...circuit, parts, wires: wires.filter((_, index) => index !== i) })
                    }}>×</button>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </div>
  )
}
function PinLabel({ id, index, label, chip }: { id: string; index: number; label: string; chip?: boolean }) {
  const [x, y] = point(id)
  const width = Math.max(14, 6 * label.length + 6)
  // Both rows of a chip have their labels outside of its body, neighbours in two levels.
  const top = chip ? localHole(id).startsWith('F') ? index % 2 ? 24 : 8 : index % 2 ? -38 : -22
    : index % 2 && y-boardIndex(id)*pitch < 407 ? 8 : -22
  return <g transform={`translate(${x} ${y})`}>
    <circle r="6" stroke="white" strokeWidth="1.5" />
    <rect x={-width / 2} width={width} y={top} height="15" rx="4" />
    <text y={top + 11} textAnchor="middle" fill="white" fontSize="10">{label}</text>
  </g>
}

function wireLabel({ a, b }: Wire) {
  return `${wireEndpoint(a)} → ${wireEndpoint(b)}`
}

function ledColor(level: number) {
  return `color-mix(in srgb, #ff372d ${level * 100}%, #912f38)`
}

function bands(v: number) {
  const colors = [
    'black',
    '#803612',
    '#db352d',
    'orange',
    '#fdd733',
    'green',
    'blue',
    'violet',
    'gray',
    'white',
  ]
  const exponent = Math.floor(Math.log10(v)) - 1,
    n = Math.floor(v / 10 ** exponent)
  return [colors[Math.floor(n / 10)], colors[n % 10], colors[exponent] || '#e3aa2e', '#d6ae42']
}
