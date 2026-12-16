import { useState, useEffect, useLayoutEffect, useRef } from 'react'
import { kinds, rows, physical, type Circuit } from './model'
import { busPins, hex, sensorAddress, sensors } from './sensors'
import './board-zoom.css'
export function point(id: string): number[] {
  if (id.startsWith('P')) {
    const n = Number(id.slice(1))
    return [60 + 20 * (n <= 20 ? n - 1 : 40 - n), n <= 20 ? 117 : 29]
  }
  const row = id.split(':')[0],
    r = rows.indexOf(row.startsWith('+') || row.startsWith('−') ? row : id[0])
  return [
    20 + Number(id.split(':')[1] || id.slice(1)) * 15,
    178 + 15 * r + (r >= 2 ? 11 : 0) + (r >= 7 ? 18 : 0) + (r >= 12 ? 11 : 0),
  ]
}
const holes = rows.flatMap((r) =>
  Array.from({ length: 30 }, (_, i) => r + ('+-−'.includes(r[0]) ? ':' : '') + (i + 1)),
)
const pins = physical.map((_, i) => 'P' + (i + 1))
const zoomLevels = [60, 75, 90, 100, 125, 150, 175, 200, 250]
export function Board({
  circuit,
  change,
  analysis,
  out,
  active,
}: {
  circuit: Circuit
  change: any
  analysis: any
  out: any
  active: boolean
}) {
  const { parts, wires } = circuit
  const [tool, t] = useState('wire'),
    [picked, pick] = useState<string[]>([]),
    [color, paint] = useState('#2683d5'),
    [zoomIndex, setZoomIndex] = useState(3),
    [hover, show] = useState(''),
    [moving, move] = useState('')
  const schematic = useRef<HTMLDivElement>(null)
  const drawing = useRef<SVGSVGElement>(null)
  const zoomAnchor = useRef<{ x: number; y: number; offsetX: number; offsetY: number } | null>(null)
  const zoom = zoomLevels[zoomIndex]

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
    t(k)
    pick([])
    move('')
  }
  function hit(id: string) {
    if (tool === 'erase') {
      change({
        parts: parts.filter((p) => !p.pins.includes(id)),
        wires: wires.filter((w) => w.a !== id && w.b !== id),
      })
      return
    }
    const a = [...picked, id]
    if (picked.includes(id)) {
      pick([])
      return
    }
    if (a.length < (kinds[tool]?.[1].length || 2)) {
      pick(a)
      return
    }
    if (tool === 'wire') change({ parts, wires: [...wires, { a: a[0], b: a[1], color }] })
    else
      change({
        wires,
        parts: [
          ...parts.filter((p) => p.id !== moving),
          {
            ...parts.find(p => p.id === moving),
            type: tool,
            pins: a,
            id: moving || String(1 + Math.max(0, ...parts.map((p) => Number(p.id)))),
            value: parts.find((p) => p.id === moving)?.value ?? kinds[tool][2],
          },
        ],
      })
    choose('wire')
  }
  function tweak(id: string, value: number) {
    change({ wires, parts: parts.map((p) => (p.id === id ? { ...p, value } : p)) }, true)
  }
  const dot = (id: string) => {
    const [x, y] = point(id),
      pin = id.startsWith('P'),
      sel = picked.includes(id),
      lit = hover && analysis.root(hover) === analysis.root(id)
    return (
      <g
        key={id}
        onClick={() => hit(id)}
        onPointerEnter={() => show(id)}
        onPointerLeave={() => show('')}
        style={{ cursor: 'crosshair' }}
      >
        <circle
          cx={x}
          cy={y}
          r={pin ? 5 : 3.3}
          fill={sel ? '#ff8b20' : lit ? '#18c8b3' : '#687885'}
          stroke={pin ? '#e7c56e' : '#c3cad0'}
          strokeWidth={pin ? 2 : 1.5}
        />
        <circle cx={x} cy={y} r="7" fill="transparent">
          <title>{pin ? id + ' · ' + physical[Number(id.slice(1)) - 1] : id}</title>
        </circle>
      </g>
    )
  }
  const [menu, popup] = useState<{ id: string; x: number; y: number } | null>(null)
  const selected = analysis.links.find((l) => l.p.id === menu?.id)
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') popup(null)
    }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [])
  function setSensor(id: string, patch: Partial<Circuit['parts'][number]>) {
    change({ wires, parts: parts.map(p => p.id === id ? {...p, ...patch} : p) })
  }
  const controls = ({ p, pin, valid, gpio }) => (
    <div className={sensors[p.type] ? 'sensorPanel' : ''} key={p.id}>
    <div className="part">
      <i
        style={{ background: !valid ? '#e89437' : p.type === 'led' && out[pin]?.led ? '#ff423a' : '#0e9384' }}
      />
      <span>
        {p.label || sensors[p.type]?.model || kinds[p.type][0]} <small>{sensors[p.type]
          ? valid ? 'SDA ' + gpio[2] + ' · SCL ' + gpio[3] : 'Zkontroluj zapojení'
          : pin >= 0 ? 'GP' + pin : p.pins.join('–')}</small>
      </span>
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
      {['pot', 'ldr'].includes(p.type) && (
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
      {p.type === 'button' && (
        <button
          onPointerDown={(e) => {
            if (e.button !== 0) return
            e.currentTarget.setPointerCapture(e.pointerId)
            tweak(p.id, 1)
          }}
          onLostPointerCapture={() => tweak(p.id, 0)}
          onKeyDown={() => tweak(p.id, 1)}
          onKeyUp={() => tweak(p.id, 0)}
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
    {sensors[p.type]?.channels.map((channel, i) => {
      const reading = (i ? p.humidity : p.value) ?? channel.initial
      return <label className="sensorReading" key={channel.method}>
        {channel.label}
        <input type="range" min={channel.min} max={channel.max} step={channel.step} value={reading}
          aria-label={channel.label + ' ' + (p.label || sensors[p.type].model) + ' ' + p.id}
          onChange={e => setSensor(p.id, i ? {humidity: +e.target.value} : {value: +e.target.value})} />
        <output>{reading.toLocaleString('cs-CZ')} {channel.unit}</output>
      </label>
    })}
    </div>
  )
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
          <option value="erase">Odebrat spoj</option>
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
        {tool === 'erase'
          ? 'Vyber vývod k odpojení'
          : tool === 'wire'
            ? picked.length
              ? 'Vyber konec vodiče'
              : 'Propoj dva vývody kliknutím'
            : kinds[tool][0] + ' · vyber vývod ' + kinds[tool][1][picked.length]}{' '}
        <b>{hover?.startsWith('P') ? hover + ' ' + physical[Number(hover.slice(1)) - 1] : hover}</b>
        {!!picked.length && <button onClick={() => pick([])}>Zrušit</button>}
      </div>
      <div className="schematic" ref={schematic}>
        <svg ref={drawing} viewBox="0 0 505 435" width={zoom + '%'} aria-label="Pico W a nepájivé pole">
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
          {[...holes, ...pins].map(dot)}
          <g pointerEvents="none">
            {wires.map(({ a, b, color }, i) => {
              const [x, y] = point(a),
                [u, v] = point(b)
              return (
                <path
                  key={i}
                  d={
                    'M' +
                    x +
                    ' ' +
                    y +
                    ' C' +
                    x +
                    ' ' +
                    (y + 65) +
                    ' ' +
                    u +
                    ' ' +
                    (v - 65) +
                    ' ' +
                    u +
                    ' ' +
                    v
                  }
                  fill="none"
                  stroke={color}
                  strokeWidth="3.6"
                  strokeLinecap="round"
                  opacity=".92"
                />
              )
            })}
            {analysis.links.map(({ p, pin, names, valid }) => {
              const [x, y] = point(p.pins[0]),
                [u, v] = point(p.pins[1]),
                spec = sensors[p.type],
                a = spec ? Math.min(458, Math.max(47, p.pins.reduce((sum,id) => sum + point(id)[0], 0) / 4)) : (x + u) / 2,
                b = spec ? Math.min(408, Math.max(30, y + 31)) : (y + v) / 2
              const lit = valid && (names[0] === '3V3' ? !out[pin]?.led : out[pin]?.led)
              return (
                <g
                  key={p.id}
                  data-part={p.type}
                  pointerEvents="visiblePainted"
                  style={{ cursor: 'context-menu' }}
                  onContextMenu={(e) => {
                    e.preventDefault()
                    popup({
                      id: p.id,
                      x: Math.min(innerWidth - 360, e.clientX),
                      y: Math.max(0, Math.min(innerHeight - (spec ? 290 : 190), e.clientY)),
                    })
                  }}
                >
                  <title>{kinds[p.type][0]} · pravým tlačítkem upravíš součástku</title>
                  {p.pins.map((id, i) => {
                    const [px, py] = point(id)
                    return spec ? <line key={i} x1={px} y1={py} x2={a - 30 + i * 20} y2={b - 14}
                      stroke={['#cd3b45','#33465f','#137768','#6251aa'][i]} strokeWidth="2.5">
                      <title>{busPins[i]} · {id}</title></line>
                      : <line key={i} x1={px} y1={py} x2={a} y2={b} stroke="#65707e" strokeWidth="3" />
                  })}
                  <g transform={'translate(' + a + ' ' + b + ')'}>
                    {p.type === 'res' ? (
                      <g transform={'rotate(' + (Math.atan2(v - y, u - x) * 180) / Math.PI + ')'}>
                        <rect x="-12" y="-5" width="24" height="10" fill="#edc693" stroke="#9e7042" rx="3" />
                        {bands(p.value).map((c, i) => (
                          <rect key={i} x={-8 + i * 5} y="-5" width="2.8" height="10" fill={c} />
                        ))}
                      </g>
                    ) : spec ? (
                      <g textAnchor="middle" fill="white" fontWeight="bold">
                        <rect x="-43" y="-19" width="86" height="38" rx="5" fill={spec.color}
                          stroke={valid ? '#fff' : '#f24b40'} strokeWidth="2"/>
                        {busPins.map((label, i) => <g key={label} transform={'translate(' + (i*20-30) + ',0)'}>
                          <circle cy="-16" r="2.5" fill="#ffd27b"/>
                          <text y="-5" fontSize="7">{label}</text>
                        </g>)}
                        <rect x="-37" y="0" width="13" height="13" rx="2" fill="#243044"/>
                        <circle cx="-30.5" cy="6.5" r="3" fill={p.type === 'bh1750' ? '#fff1be' : '#a9bec3'}/>
                        <text x="8" y="11" fontSize="11">{spec.model}</text>
                      </g>
                    ) : p.type === 'tm' ? (
                      <g>
                        <rect x="-35" y="-14" width="70" height="28" rx="4" fill="#1e303b" />
                        <text
                          textAnchor="middle"
                          y="7"
                          fontSize="19"
                          fontFamily="monospace"
                          fill="#ff5959"
                          opacity={0.25 + (out[pin]?.brightness ?? 7) / 10}
                        >
                          {out[pin]?.text || '····'}
                        </text>
                      </g>
                    ) : p.type === 'button' ? (
                      <g
                        pointerEvents="all"
                        style={{ cursor: 'pointer' }}
                        onPointerDown={(e) => {
                          e.currentTarget.setPointerCapture(e.pointerId)
                          tweak(p.id, 1)
                        }}
                        onLostPointerCapture={() => tweak(p.id, 0)}
                      >
                        <rect x="-12" y="-12" width="24" height="24" rx="3" fill="#78818a" />
                        <circle r={p.value ? 6 : 9} fill="#172337" />
                      </g>
                    ) : (
                      <>
                        <circle
                          r={p.type === 'buzz' ? 15 : 11}
                          stroke="#fff"
                          strokeWidth="2"
                          fill={
                            p.type === 'led'
                              ? lit
                                ? '#ff372d'
                                : '#912f38'
                              : p.type === 'buzz'
                                ? '#192738'
                                : '#db963e'
                          }
                        />
                        {p.type === 'led' && lit && <circle r="19" fill="#ff462f" opacity=".3" />}
                        <circle cx="-3" cy="-3" r="3" fill="white" opacity=".65" />
                      </>
                    )}
                  </g>
                </g>
              )
            })}
          </g>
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
          <details>
            <summary>Vodiče ({wires.length})</summary>
            {wires.map((w, i) => (
              <button key={i} onClick={() => change({ parts, wires: wires.filter((x) => x !== w) })}>
                {w.a} → {w.b} ×
              </button>
            ))}
          </details>
        )}
      </div>
    </div>
  )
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
