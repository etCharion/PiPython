import { itemKinds, paint, type ItemType, type Seen } from './carWorld'
// Pictures of the things that the car can meet, for the plan and for the camera.
const signs: Record<string, string> = { stop: 'STOP', left: '←', right: '→', forward: '↑' }
const things: Record<string, string> = { bottle: '🍾', cup: '☕', cat: '🐈', dog: '🐕', chair: '🪑', book: '📕', 'potted plant': '🪴', 'teddy bear': '🧸' }
export const nameOf = (type: ItemType, value?: string) => itemKinds[type].label + (value && type !== 'wall' ? ' · ' + (itemKinds[type].values?.find(([v]) => v === value)?.[1] || value) : '')

// One picture of a thing, the same on the plan and in the camera. The box has 100 × 100 points.
export function Thing({ type, value = '' }: { type: ItemType, value?: string }) {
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
