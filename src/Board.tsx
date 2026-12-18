import { KitPart } from './KitPart'
import { adapters, dip, guides } from './kit'
import { useState, useEffect, useLayoutEffect, useRef, type PointerEvent } from 'react'
import { kinds, rows, physical, type Circuit, type Part, type Wire } from './model'
import { holes, nearestHole, placementAt, point } from './placement'
import { busPins, hex, sensorAddress, sensors } from './sensors'
import { componentPinLabel, ledIntensity, picoPinName, pinTooltip, wireEndpoint } from './wiring'
import './board-zoom.css'

const pins = physical.map((_, i) => 'P' + (i + 1))
const contacts = [...holes, ...pins]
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
const pinTitles = new Map(pins.map(id => [id, pinTooltip(id)]))
const zoomLevels = [60, 75, 90, 100, 125, 150, 175, 200, 250]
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

export function Board({
  circuit,
  change,
  analysis,
  out,
  active,
}: {
  circuit: Circuit
  change: (circuit: Circuit, interactive?: boolean) => void
  analysis: ReturnType<typeof import('./model').analyze>
  out: any
  active: boolean
}) {
  const { parts, wires } = circuit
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
  const movingPart = parts.find(p => p.id === moving)
  const placing = Object.hasOwn(kinds, tool)
  const preview = placing && anchor ? placementAt(tool, anchor, circuit, analysis.root, movingPart, reversed) : null
  const selectedWire = highlightedWire && wires.includes(highlightedWire) ? highlightedWire : null
  const labelledPart = placing ? undefined : analysis.links.find(link => link.p.id === hoveredPart)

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
    setReversed(false)
    setNotice('')
    highlightWire(null)
    hoverPart('')
  }

  function hit(id: string) {
    if (placing) return
    if (tool === 'erase') {
      const remaining = parts.filter(p => !p.pins.includes(id))
      if (remaining.length !== parts.length) change({ parts: remaining, wires })
      return
    }
    highlightWire(null)
    if (!picked.length) {
      pick([id])
      return
    }
    if (picked[0] !== id) change({ parts, wires: [...wires, { a: picked[0], b: id, color }] })
    choose('wire')
  }

  function selectWire(wire: Wire) {
    pick([])
    highlightWire(wire)
    if (wireList.current) wireList.current.open = true
  }

  function place(type: string, target: string, part: Part | undefined, flip: boolean) {
    if (!target) {
      setAnchor('')
      setNotice('Vyber otvor na nepájivém poli.')
      return
    }
    const result = placementAt(type, target, circuit, analysis.root, part, flip)
    setAnchor(target)
    if (result.error) {
      setNotice(result.error)
      return
    }
    if (part) {
      if (result.pins.some((pin, i) => pin !== part.pins[i]))
        change({ wires, parts: parts.map(p => p.id === part.id ? { ...p, pins: result.pins } : p) })
    } else {
      const id = String(1 + Math.max(0, ...parts.map(p => Number(p.id) || 0)))
      change({ wires, parts: [...parts, { id, type, pins: result.pins, value: kinds[type][2] }] })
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
    return position ? nearestHole(position.x - offsetX, position.y - offsetY) || '' : ''
  }

  function beginDrag(event: PointerEvent, type: string, part?: Part) {
    if (!event.isPrimary || event.button !== 0 || drag.current || (part && placing)) return
    const position = boardPoint(event.clientX, event.clientY)
    if (!position) return
    const [x, y] = part && holes.includes(part.pins[0]) ? point(part.pins[0]) : [position.x, position.y]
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
    change({ wires, parts: parts.map((p) => (p.id === id ? { ...p, value } : p)) }, true)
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
      lit = hover && analysis.root(hover) === analysis.root(id)
    const marker = {
      'data-dot': id,
      pointerEvents: 'none',
      fill: sel ? '#ff8b20' : endpoint ? selectedWire?.color : lit ? '#18c8b3' : '#687885',
      stroke: endpoint ? '#fff' : pin ? '#e7c56e' : '#c3cad0',
      strokeWidth: endpoint ? 2.5 : pin ? 2 : 1.5,
    }
    return pin && ['GND', 'AGND'].includes(physical[Number(id.slice(1)) - 1])
      ? <rect key={id} {...marker} x={x - 5} y={y - 5} width="10" height="10" />
      : <circle key={id} {...marker} cx={x} cy={y} r={pin ? 5 : 3.3} />
  }
  const ends = new Map<string,string>()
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
        onPointerEnter={() => show(id)}
        onPointerLeave={() => show('')}
        style={{ cursor: 'crosshair' }}
      >
        <title>{pinTitles.get(id) ?? id}</title>
        <circle cx={x} cy={y} r="7" fill="transparent" />
      </g>
    )
  }
  const [menu, popup] = useState<{ id: string; x: number; y: number } | null>(null)
  const selected = analysis.links.find((l) => l.p.id === menu?.id)
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        popup(null)
        highlightWire(null)
        pick([])
        if (placing) {
          drag.current = null
          choose('wire')
        }
      }
    }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [placing])
  function setSensor(id: string, patch: Partial<Circuit['parts'][number]>) {
    change({ wires, parts: parts.map(p => p.id === id ? {...p, ...patch} : p) })
  }
  const rgb = (gpio:number[]) => [0,2,3].map(i => Math.round(255*ledIntensity(out[gpio[i]],false))).join(',')
  const controls = ({ p, pin, valid, gpio, names }: typeof analysis.links[number]) => {
    const level = p.type === 'led' && valid ? ledIntensity(out[pin], names[0] === '3V3') : 0
    return (
    <div className={sensors[p.type] ? 'sensorPanel' : ''} key={p.id}
      onPointerEnter={() => hoverPart(p.id)} onPointerLeave={() => hoverPart('')}>
    <div className="part">
      <i
        style={{ background: !valid ? '#e89437' : p.type === 'rgb' ? 'rgb('+rgb(gpio)+')' : p.type === 'led' ? ledColor(level) : '#0e9384' }}
      />
      <span>
        {p.label || sensors[p.type]?.model || kinds[p.type][0]} <small>{sensors[p.type]
          ? valid ? 'SDA ' + gpio[2] + ' · SCL ' + gpio[3] : 'Zkontroluj zapojení'
          : p.type==='pump' ? 'přes MOSFET' : dip.includes(p.type) ? valid ? 'zapojeno' : 'zkontroluj' : pin >= 0 ? 'GP' + pin : p.pins.join('–')}</small>
      </span>
      {p.type === 'led' && valid && <output className="ledPercent" aria-label="Jas LED" title="Jas LED" aria-live="off">
        {Math.round(level * 100)} %
      </output>}
      {sensors[p.type] && (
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
      {p.type === 'buzz' && <small>{out[pin]?.duty ? out[pin].hz + ' Hz' : 'Ticho'}</small>}
      <button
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
          change({ wires, parts: parts.map((x) => (x === p ? { ...p, pins: [...p.pins].reverse() } : x)) })
        }
      >
        {menu?.id === p.id ? 'Otočit' : '↻'}
      </button>
      <button title="Odebrat" onClick={() => change({ wires, parts: parts.filter((x) => x !== p) })}>
        {menu?.id === p.id ? 'Odebrat' : '×'}
      </button>
    </div>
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
  return (
    <div className="board">
      <div className="tools">
        <select aria-label="Součástka" value={tool} onChange={(e) => choose(e.target.value)}>
          <option value="wire">╱ Vodič</option>
          {Object.entries(kinds).map(([id, k]) => (
            <option key={id} value={id}>
              + {k[0]}
            </option>
          ))}
          <option value="erase">Odebrat součástku</option>
        </select>
        {['#2683d5', '#e34d50', '#344459', '#14a66f', '#eb9330'].map((c) => (
          <button
            key={c}
            aria-label={'Barva ' + c}
            onClick={() => paint(c)}
            style={{ background: c, outline: color === c ? '2px solid #8795ae' : '' }}
          />
        ))}
        <div className="boardZoom" role="group" aria-label="Měřítko zapojení">
          <button
            type="button"
            aria-label="Oddálit zapojení"
            disabled={zoomIndex === 0}
            onClick={() => changeZoom(zoomIndex - 1)}
          >
            −
          </button>
          <button
            type="button"
            aria-label={`Měřítko ${zoom} %, obnovit výchozí měřítko`}
            title="Obnovit měřítko"
            onClick={() => changeZoom(3)}
          >
            {zoom} %
          </button>
          <button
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
        {placing ? <>
          <button className="dragPart" onPointerDown={e => beginDrag(e, tool)} {...dragHandlers}>
            ⠿ {sensors[tool]?.model || kinds[tool][0]}
          </button>
          <span role="status" style={{color: preview?.error || notice ? '#a31c43' : '#116650'}}>
            {preview?.error || notice || (preview ? preview.pins.join(' · ') : 'Přetáhni nebo klikni do pole')}
          </span>
          <button title="Obrátit pořadí pinů" onClick={() => setReversed(!reversed)}>↻</button>
          <button onClick={() => choose('wire')}>Zrušit</button>
        </> : labelledPart ? pinGuide[labelledPart.p.type] || 'VCC na 3V3 · GND na zem · SDA a SCL na stejnou sběrnici I²C'
          : picoPinName(hover) ? pinTooltip(hover)
          : selectedWire
          ? 'Vybraný vodič odebereš tlačítkem × v seznamu.'
          : tool === 'erase'
          ? 'Klikni na součástku k odebrání'
          : picked.length ? 'Vyber konec vodiče' : parts.some(p=>p.type==='pump') ? 'Motor napájej mimo pole z vlastního zdroje, nikdy z Pica. Před spuštěním ho ponoř.' : 'Propoj dva vývody kliknutím'}{' '}
        <b>{placing ? '' : picoPinName(hover) || labelledPart ? '' : hover}</b>
        {!!picked.length && <button onClick={() => pick([])}>Zrušit</button>}
      </div>
      <div className="schematic" ref={schematic}>
        <svg ref={drawing}
          onPointerMove={e => { if (placing && !drag.current) { setAnchor(targetAt(e)); setNotice('') } }}
          onPointerLeave={() => { if (!drag.current) setAnchor('') }}
          onClick={e => {
            if (skipPlacementClick.current) {skipPlacementClick.current = false; return}
            if (placing) place(tool, targetAt(e), movingPart, reversed)
          }} viewBox="0 0 505 435" width={zoom + '%'} aria-label="Pico W a nepájivé pole">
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
          <rect x="144" y="59" width="10" height="7" fill={out.LED?.led ? '#b7ff52' : '#bfd9be'} />
          {physical.map((n, i) => {
            const [x, y] = point(pins[i])
            return (
              <text
                key={i}
                fontSize={n.length > 4 ? 5.8 : 8.5}
                x={x}
                y={y + (i < 20 ? -9 : 15)}
                textAnchor="middle"
                fill="#fff"
              >
                {n.replace('GP', '')}
              </text>
            )
          })}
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
          {contacts.filter(id => !ends.has(id)).map(dot)}
          {wires.map((wire, i) => {
            const [x, y] = point(wire.a)
            const [u, v] = point(wire.b)
            const bend = Math.sign(v - y) * Math.min(65, Math.abs(v - y) / 2)
            const path = `M${x} ${y} C${x} ${y + bend} ${u} ${v - bend} ${u} ${v}`
            return <g key={i} data-wire={i} data-selected={wire === selectedWire}
              className="schematicWire" onClick={() => selectWire(wire)}>
              <title>{wireLabel(wire)}</title>
              <path d={path} className="wireBorder" pointerEvents="none" />
              <path d={path} className="wireLine" stroke={wire.color} pointerEvents="none" />
              <path d={path} className="wireHit" pointerEvents={placing ? 'none' : 'stroke'} />
            </g>
          })}
          {Array.from(ends, ([id, color]) => {
            const [x,y] = point(id)
            return <g key={id} pointerEvents="none">
              <circle cx={x} cy={y} r={id.startsWith('P') ? 7 : 5} fill={color}/>
              {dot(id)}
            </g>
          })}
          {/* Keep every contact clickable, including those beneath a wire. */}
          {contacts.map(hitArea)}
          <g pointerEvents="none">
            {analysis.links.map(({ p, pin, names, valid, gpio }) => {
              const [x, y] = point(p.pins[0]),
                [u, v] = point(p.pins[1]),
                spec = sensors[p.type]
              let a = (x + u) / 2
              let b = (y + v) / 2
              if (dip.includes(p.type)) {
                a = (x + point(p.pins[p.pins.length/2])[0])/2
                b = (y + point(p.pins[p.pins.length/2])[1])/2
              } else if (adapters[p.type]) {
                a = Math.min(431,Math.max(61,(x+point(p.pins[p.pins.length-1])[0])/2))
                b += y>380 || (y<290 && ['switchDC','supply'].includes(p.type))?-28:28
              } else if (spec) {
                a = Math.min(458, Math.max(47, p.pins.reduce((sum,id) => sum + point(id)[0], 0) / 4))
                b = Math.min(408, Math.max(30, y + 31))
              } else if (p.type === 'rgb') {
                a = (x + point(p.pins[3])[0])/2
                b += p.pins[0][0] === 'F' ? -16 : 16
              } else if (p.type === 'pot') {
                const [w, z] = point(p.pins[2])
                a = (x + u + w) / 3
                b = (y + v + z) / 3
                if (y === v && y === z) {
                  const row = p.pins[0][0]
                  // At the center of the breadboard the body fits between E and F.
                  b += row === 'E' ? 16 : row === 'F' ? -16 : row === 'I' || row === 'J' ? -12 : 12
                }
              }
              const level = p.type === 'led' && valid ? ledIntensity(out[pin], names[0] === '3V3') : 0
              const pinAngle = Math.atan2(v - y, u - x) * 180 / Math.PI
              return (
                <g
                  key={p.id}
                  data-part={p.type}
                  data-led-brightness={p.type === 'led' ? Math.round(level * 100) : undefined}
                  pointerEvents={placing ? 'none' : 'visiblePainted'}
                  style={{ cursor: tool === 'erase' ? 'pointer' : 'grab', touchAction:'none' }}
                  {...dragHandlers}
                  onPointerEnter={() => hoverPart(p.id)}
                  onPointerLeave={() => hoverPart('')}
                  onPointerDown={e => { if (p.type !== 'button' && tool !== 'erase') beginDrag(e, p.type, p) }}
                  onClick={() => {
                    if (tool === 'erase') {
                      hoverPart('')
                      change({ wires, parts: parts.filter(part => part !== p) })
                    }
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault()
                    popup({
                      id: p.id,
                      x: Math.min(innerWidth - 360, e.clientX),
                      y: Math.max(0, Math.min(innerHeight - (guides[p.type] ? 375 : spec ? 290 : 190), e.clientY)),
                    })
                  }}
                >
                  <title>{kinds[p.type][0]} · pravým tlačítkem upravíš součástku</title>
                  {p.pins.map((id, i) => {
                    const [px, py] = point(id)
                    return spec ? <line key={i} x1={px} y1={py} x2={a - 30 + i * 20} y2={b - 14}
                      stroke={['#cd3b45','#33465f','#137768','#6251aa'][i]} strokeWidth="2.5">
                      <title>{busPins[i]} · {id}</title></line>
                      : <line key={i} x1={px} y1={py}
                        x2={adapters[p.type] ? px : p.type === 'pot' ? a + Math.min(7, Math.max(-7, px - a)) : a}
                        y2={b} stroke="#65707e" strokeWidth="3">
                        <title>{componentPinLabel(p.type, i, names[i])} · {id}</title>
                      </line>
                  })}
                  <g transform={'translate(' + a + ' ' + b + ')'}>
                    {adapters[p.type] ? <KitPart {...{p,gpio,pin,valid,out}} /> : p.type === 'res' ? (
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
                        <path data-part-body="" pointerEvents={placing ? 'none' : 'visiblePainted'}
                          d={sensorOutlines[p.type]} fill={spec.color}
                          stroke={valid ? '#fff' : '#f24b40'} strokeWidth="2"/>
                        {busPins.map((label, i) => <g key={label} transform={'translate(' + (i * 20 - 30) + ',0)'}>
                          <circle cy="-16" r="2.5" fill="#ffd27b"/>
                          <text y="-5" fontSize="7">{label}</text>
                        </g>)}
                        <g transform="translate(-29 7)"><SensorMark type={p.type} /></g>
                        <text x="9" y="11" fontSize="11">{spec.model}</text>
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
              <PinLabel key={i} id={id} index={i}
                label={componentPinLabel(labelledPart.p.type, i, labelledPart.names[i])} />
            ))}
          </g>}
          {preview && <g pointerEvents="none" data-preview={preview.error ? 'invalid' : 'valid'}
            fill={preview.error ? '#ba2244' : '#07755f'}>
            <polyline points={preview.pins.filter(Boolean).map(id => point(id).join(',')).join(' ')}
              stroke={preview.error ? '#ba2244' : '#07755f'} opacity=".55" fill="none" strokeWidth="8"/>
            {preview.pins.map((id,i) => {
              if (!id) return null
              return <PinLabel key={i} id={id} index={i} label={componentPinLabel(tool, i)} />
            })}
          </g>}
        </svg>
      </div>
      <div className="components">
        <h4>
          Součástky <small>{parts.length}</small>
        </h4>
        {analysis.links.map(controls)}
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
                {kinds[selected.p.type][0]} · {selected.p.pins.join(' → ')}
              </b>
              {guides[selected.p.type] && <p>{guides[selected.p.type]}</p>}
              {controls(selected)}
              <label>
                Popisek{' '}
                <input
                  value={selected.p.label || ''}
                  onChange={(e) =>
                    change({
                      wires,
                      parts: parts.map((x) => (x === selected.p ? { ...x, label: e.target.value } : x)),
                    })
                  }
                />
              </label>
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
                  <button type="button" className="wireRemove" aria-label={'Odebrat vodič ' + wireLabel(wire)}
                    onClick={() => {
                      if (wire === selectedWire) highlightWire(null)
                      change({ parts, wires: wires.filter((_, index) => index !== i) })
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
function PinLabel({ id, index, label }: { id: string; index: number; label: string }) {
  const [x, y] = point(id)
  const width = Math.max(14, 6 * label.length + 6)
  const top = index % 2 && y < 407 ? 8 : -22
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

const sensorOutlines: Record<string, string> = {
  sht31: 'M-39 -19H39Q43 -19 43 -15V12L36 19H-36L-43 12V-15Q-43 -19 -39 -19Z',
  bh1750: 'M-40 -19H40L43 -16V16L40 19H-40L-43 16V-16Z',
  bme280: 'M-39 -19H39Q43 -19 43 -15V11Q43 19 35 19H-35Q-43 19 -43 11V-15Q-43 -19 -39 -19Z',
  lis3dh: 'M-43 -15Q-43 -19 -39 -19H39Q43 -19 43 -15V8H38V16L35 19H-35L-38 16V8H-43Z',
  vl53l0x: 'M-40 -19H40L43 -16V9L32 19H-32L-43 9V-16Z'
}

function SensorMark({ type }: {type: string}) {
  switch (type) {
    case 'sht31':
      return <>
        <rect x="-6" y="-6" width="12" height="12" rx="1.5" fill="#243044" />
        <path d="M-8 -3h2m-2 6h2m12-6h2m-2 6h2" stroke="#dac6a0" />
        <circle cx="2.5" cy="-2.5" r="1.5" fill="#a9bec3" />
      </>
    case 'bh1750':
      return <>
        <rect x="-4" y="-6" width="8" height="12" rx="2" fill="#243044" />
        <rect x="-2" y="-3" width="4" height="6" rx="1" fill="#fff1be" />
        <circle cx="-10" cy="3" r="2" fill="#526078" stroke="#e0be82" />
        <circle cx="66" cy="3" r="2" fill="#526078" stroke="#e0be82" />
      </>
    case 'bme280':
      return <>
        <rect x="-6" y="-5" width="12" height="10" rx="2" fill="#c6d4d7" stroke="#687985" />
        <circle cx="-2.5" cy="-1.5" r="1.4" fill="#243044" />
        <path d="M8 -3h2m-2 6h2" stroke="#dac6a0" />
      </>
    case 'lis3dh':
      return <>
        <rect x="-8" y="-5" width="9" height="10" rx="1" fill="#243044" />
        <circle cx="-5.5" cy="-2.5" r="1" fill="#a9bec3" />
        <path d="M4 -5v10h7M2 -3l2-2 2 2m3 6 2 2-2 2" fill="none" stroke="#f4eaf8" />
      </>
    case 'vl53l0x':
      return <>
        <rect x="-8" y="-5.5" width="16" height="11" rx="2" fill="#243044" stroke="#bbc9cf" />
        <circle cx="-3.5" r="2.4" fill="#9abbc8" />
        <circle cx="3.5" r="2.4" fill="#657f9a" />
      </>
    default:
      return null
  }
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
