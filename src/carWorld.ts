// The room of the simulated PiCar-X. Lengths are centimetres, angles are degrees clockwise, 0 points right.
export type Item = { id: string, type: ItemType, x: number, y: number, w?: number, h?: number, value?: string }
export type ItemType = 'wall' | 'color' | 'face' | 'sign' | 'qr' | 'hand' | 'body' | 'object'
export type Track = 'none' | 'straight' | 'oval' | 'zigzag'
export type World = { items: Item[], track: Track, edge: 'wall' | 'table', start: { x: number, y: number, angle: number }, battery: number, senses?: Senses }
// What the student does to a sensor by hand. A missing value means that the sensor measures the room.
export type Senses = { distance?: { mode: 'set' | 'wave' | 'none', value: number }, gray?: number[], shown?: { type: ItemType, value: string, side: Side } }
export type Side = 'left' | 'middle' | 'right'
export type Pose = { x: number, y: number, angle: number, left: number, right: number, steer: number, pan: number, tilt: number, bumped: boolean, fallen: boolean }
export const room = { w: 300, h: 200 }
export const itemKinds: Record<ItemType, { label: string, size: number, tall: number, centre: number, value: string, values?: [string, string][] }> = {
  wall: { label: 'Překážka', size: 20, tall: 20, centre: 10, value: '' },
  color: { label: 'Barevná karta', size: 12, tall: 12, centre: 10, value: 'red', values: [['red', 'červená'], ['orange', 'oranžová'], ['yellow', 'žlutá'], ['green', 'zelená'], ['blue', 'modrá'], ['purple', 'fialová'], ['magenta', 'purpurová']] },
  face: { label: 'Tvář', size: 16, tall: 20, centre: 14, value: '' },
  sign: { label: 'Dopravní značka', size: 12, tall: 12, centre: 10, value: 'stop', values: [['stop', 'stop'], ['left', 'vlevo'], ['right', 'vpravo'], ['forward', 'vpřed']] },
  qr: { label: 'QR kód', size: 12, tall: 12, centre: 10, value: 'Ahoj' },
  hand: { label: 'Ruka', size: 10, tall: 16, centre: 12, value: '' },
  body: { label: 'Postava', size: 40, tall: 90, centre: 45, value: '' },
  object: { label: 'Předmět', size: 10, tall: 14, centre: 8, value: 'bottle', values: [['bottle', 'láhev'], ['cup', 'hrnek'], ['cat', 'kočka'], ['dog', 'pes'], ['chair', 'židle'], ['book', 'kniha'], ['potted plant', 'květina'], ['teddy bear', 'medvídek']] },
}
export const paint: Record<string, string> = { red: '#d92b3a', orange: '#f28c1d', yellow: '#f4d02c', green: '#2f9e55', blue: '#2467c9', purple: '#7c45ad', magenta: '#d43c98' }
export const emptyWorld = (): World => ({
  items: [{ id: 'a', type: 'wall', x: 235, y: 100, w: 14, h: 60 }, { id: 'b', type: 'color', x: 200, y: 40, value: 'red' }, { id: 'c', type: 'face', x: 200, y: 165 }],
  track: 'none', edge: 'wall', start: { x: 60, y: 100, angle: 0 }, battery: 7.9,
})
export const startPose = (w: World): Pose => ({ ...w.start, left: 0, right: 0, steer: 0, pan: 0, tilt: 0, bumped: false, fallen: false })
const tracks: Record<Track, [number, number][]> = {
  none: [], straight: [[30, 100], [270, 100]],
  oval: [...Array(49).keys()].map(i => { const a = i * Math.PI / 24; return [150 + 105 * Math.cos(a), 100 + 65 * Math.sin(a)] }),
  zigzag: [[25, 150], [80, 150], [120, 90], [165, 60], [205, 75], [235, 120], [275, 130]],
}
export const trackPoints = (track: Track) => tracks[track] || []
export const lineWidth = 3
const num = (v: unknown, low: number, high: number, otherwise: number) => typeof v === 'number' && Number.isFinite(v) ? Math.min(high, Math.max(low, v)) : otherwise
// A project file may come from anybody, so every value of the room is checked.
export function readWorld(data: any): World {
  const base = emptyWorld()
  if (!data || typeof data !== 'object') return base
  const items = Array.isArray(data.items) ? data.items.slice(0, 40).flatMap((x: any, i: number): Item[] => {
    if (!x || !Object.hasOwn(itemKinds, x.type)) return []
    const type = x.type as ItemType, spec = itemKinds[type]
    const value = typeof x.value === 'string' ? x.value.slice(0, 200) : spec.value
    return [{
      id: 'i' + i, type, x: num(x.x, 0, room.w, 150), y: num(x.y, 0, room.h, 100),
      ...(type === 'wall' ? { w: num(x.w, 4, 200, spec.size), h: num(x.h, 4, 200, spec.size) } : {}),
      ...(spec.value ? { value: spec.values && !spec.values.some(([v]) => v === value) ? spec.value : value } : {}),
    }]
  }) : base.items
  return {
    items, track: Object.hasOwn(tracks, data.track) ? data.track : 'none', edge: data.edge === 'table' ? 'table' : 'wall',
    start: { x: num(data.start?.x, 0, room.w, 60), y: num(data.start?.y, 0, room.h, 100), angle: num(data.start?.angle, -360, 360, 0) },
    battery: num(data.battery, 5, 8.6, 7.9), ...readSenses(data.senses),
  }
}
function readSenses(data: any): { senses?: Senses } {
  if (!data || typeof data !== 'object') return {}
  const senses: Senses = {}, { distance, gray, shown } = data
  if (['set', 'wave', 'none'].includes(distance?.mode)) senses.distance = { mode: distance.mode, value: num(distance.value, 2, 400, 30) }
  if (Array.isArray(gray)) senses.gray = [0, 1, 2].map(i => Math.round(num(gray[i], 0, 4095, shades.floor)))
  if (Object.hasOwn(itemKinds, shown?.type) && shown.type !== 'wall') {
    const spec = itemKinds[shown.type as ItemType], value = typeof shown.value === 'string' ? shown.value.slice(0, 200) : spec.value
    senses.shown = { type: shown.type, value: spec.values && !spec.values.some(([v]) => v === value) ? spec.value : value, side: ['left', 'right'].includes(shown.side) ? shown.side : 'middle' }
  }
  return Object.keys(senses).length ? { senses } : {}
}
const rad = (a: number) => a * Math.PI / 180
const box = (i: Item) => {
  const s = itemKinds[i.type].size
  return i.type === 'wall' ? [i.w ?? s, i.h ?? s] : [s * .8, s * .8]
}
export const inside = (x: number, y: number) => x >= 0 && y >= 0 && x <= room.w && y <= room.h
const radius = 9
function hits(w: World, x: number, y: number) {
  if (w.edge === 'wall' && (x < radius || y < radius || x > room.w - radius || y > room.h - radius)) return true
  return w.items.some(i => {
    const [bw, bh] = box(i)
    const dx = Math.max(Math.abs(x - i.x) - bw / 2, 0), dy = Math.max(Math.abs(y - i.y) - bh / 2, 0)
    return Math.hypot(dx, dy) < radius
  })
}
// Every speed except zero starts at half of the power, exactly as in the library of the car.
const topSpeed = 45
const wheel = (v: number) => v ? Math.sign(v) * topSpeed * (Math.floor(Math.min(100, Math.abs(v)) / 2) + 50) / 100 : 0
export function move(w: World, p: Pose, ms: number): Pose {
  // left and right are wheel speeds, positive drives forward.
  const l = wheel(p.left), r = wheel(p.right)
  if (!l && !r || p.fallen || ms <= 0) return p
  let { x, y, angle } = p, bumped = false, fallen = false
  for (let rest = Math.min(ms, 60000); rest > 0; rest -= 10) {
    const s = Math.min(10, rest) / 1000
    const v = (l + r) / 2
    const spin = l * r < 0 ? (l - r) / 26 : v / 9.4 * Math.tan(rad(p.steer)) + (p.steer ? 0 : (l - r) / 60)
    angle += spin * s * 180 / Math.PI
    const nx = x + Math.cos(rad(angle)) * v * s, ny = y + Math.sin(rad(angle)) * v * s
    const blocked = (a: number, b: number) => hits(w, a, b) && !(hits(w, x, y) && further(w, x, y, a, b))
    if (blocked(nx, ny)) {
      bumped = true
      // A slanting contact slides along the obstacle instead of holding the car for ever.
      const way = Math.atan2(ny - y, nx - x), length = Math.hypot(nx - x, ny - y) / 2
      for (const turn of [30, -30, 60, -60, 80, -80]) {
        const a = x + Math.cos(way + rad(turn)) * length, b = y + Math.sin(way + rad(turn)) * length
        if (!blocked(a, b)) { x = a; y = b; break }
      }
      continue
    }
    x = nx
    y = ny
    if (w.edge === 'table' && !inside(x, y)) { fallen = true; break }
  }
  return { ...p, x, y, angle: ((angle + 180) % 360 + 360) % 360 - 180, bumped, fallen }
}
// A car placed into an obstacle can still drive away from it.
function further(w: World, x: number, y: number, nx: number, ny: number) {
  const near = (px: number, py: number) => Math.min(...w.items.map(i => Math.hypot(px - i.x, py - i.y)), px, py, room.w - px, room.h - py)
  return near(nx, ny) > near(x, y)
}
function ray(w: World, x: number, y: number, a: number, skip?: Item) {
  const dx = Math.cos(a), dy = Math.sin(a)
  let best = Infinity
  const side = (x0: number, y0: number, x1: number, y1: number) => {
    const t1 = (x0 - x) / (dx || 1e-9), t2 = (x1 - x) / (dx || 1e-9), t3 = (y0 - y) / (dy || 1e-9), t4 = (y1 - y) / (dy || 1e-9)
    const enter = Math.max(Math.min(t1, t2), Math.min(t3, t4)), leave = Math.min(Math.max(t1, t2), Math.max(t3, t4))
    return leave < 0 || enter > leave ? null : [Math.max(0, enter), leave]
  }
  for (const i of w.items) {
    if (i === skip) continue
    const [bw, bh] = box(i)
    const found = side(i.x - bw / 2, i.y - bh / 2, i.x + bw / 2, i.y + bh / 2)
    if (found) best = Math.min(best, found[0])
  }
  const outer = w.edge === 'wall' && inside(x, y) && side(0, 0, room.w, room.h)
  return outer ? Math.min(best, outer[1]) : best
}
const front = (p: Pose, ahead: number, aside = 0): [number, number] => {
  const a = rad(p.angle)
  return [p.x + Math.cos(a) * ahead - Math.sin(a) * aside, p.y + Math.sin(a) * ahead + Math.cos(a) * aside]
}
export function sonar(w: World, p: Pose) {
  const [x, y] = front(p, 11)
  const d = Math.min(...[-14, -9, -4.5, 0, 4.5, 9, 14].map(a => ray(w, x, y, rad(p.angle + a))))
  return d > 340 ? -1 : Math.max(2, Math.round(d * 100) / 100)
}
function toTrack(track: Track, x: number, y: number) {
  const pts = trackPoints(track)
  let best = Infinity
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i]
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)))
    best = Math.min(best, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)))
  }
  return best
}
export const shades = { floor: 1400, line: 650, cliff: 90 }
export const shade = (w: World, p: Pose) => [-2, 0, 2].map(aside => {
  const [x, y] = front(p, 9, aside)
  if (p.fallen || w.edge === 'table' && !inside(x, y)) return shades.cliff
  return toTrack(w.track, x, y) <= lineWidth / 2 ? shades.line : shades.floor
})
// The value that the program gets. A hand in front of the car comes and goes once in six seconds.
export function distanceOf(w: World, p: Pose, time = 0) {
  const s = w.senses?.distance
  if (!s) return sonar(w, p)
  return s.mode === 'none' ? -1 : s.mode === 'set' ? s.value : Math.round(55 + 45 * Math.cos(time / 6000 * 2 * Math.PI))
}
export const grayOf = (w: World, p: Pose) => w.senses?.gray || shade(w, p)
export type Seen = { type: ItemType, value: string, x: number, y: number, w: number, h: number, distance: number }
const focal = 320 / Math.tan(rad(31))
const lens = 9
// Where the camera sees each thing in a picture of 640 × 480 points, the biggest one first.
export function look(w: World, p: Pose): Seen[] {
  const held = w.senses?.shown
  if (!held) return lookAround(w, p)
  // A thing held in front of the lens stays in the picture wherever the car turns.
  const spec = itemKinds[held.type], h = Math.min(400, 170 * spec.tall / spec.size), w2 = h * spec.size / spec.tall
  return [{ type: held.type, value: held.value, x: { left: 130, middle: 320, right: 510 }[held.side], y: 240, w: Math.round(w2), h: Math.round(h), distance: 25 }, ...lookAround(w, p)]
}
function lookAround(w: World, p: Pose): Seen[] {
  const [cx, cy] = front(p, 7)
  const view = p.angle + p.pan
  return w.items.flatMap((i): Seen[] => {
    const d = Math.hypot(i.x - cx, i.y - cy)
    if (d < 4 || d > 280) return []
    const bearing = Math.atan2(i.y - cy, i.x - cx) - rad(view)
    const off = Math.atan2(Math.sin(bearing), Math.cos(bearing))
    if (Math.abs(off) > rad(50)) return []
    if (ray(w, cx, cy, off + rad(view), i) < d - itemKinds[i.type].size / 2) return []
    const spec = itemKinds[i.type], depth = d * Math.cos(off)
    const wide = (i.type === 'wall' ? Math.max(box(i)[0] * Math.abs(Math.sin(rad(view))), box(i)[1] * Math.abs(Math.cos(rad(view)))) : spec.size) * focal / depth
    const high = spec.tall * focal / depth
    const x = 320 + Math.tan(off) * focal, y = 240 - Math.tan(Math.atan2(spec.centre - lens, depth) - rad(p.tilt)) * focal
    const left = Math.max(0, x - wide / 2), right = Math.min(640, x + wide / 2), top = Math.max(0, y - high / 2), bottom = Math.min(480, y + high / 2)
    // The picture must show at least a third of the thing.
    if (right - left < Math.min(wide, 640) / 3 || bottom - top < Math.min(high, 480) / 3) return []
    return [{ type: i.type, value: i.value || '', x: Math.round((left + right) / 2), y: Math.round((top + bottom) / 2), w: Math.round(right - left), h: Math.round(bottom - top), distance: d }]
  }).sort((a, b) => b.w * b.h - a.w * a.h)
}
export type Detectors = { color?: string, face?: boolean, traffic?: boolean, qr?: boolean, hands?: boolean, pose?: boolean, objects?: boolean, classify?: boolean }
const biggest = (seen: Seen[], type: ItemType, value?: string) => seen.filter(s => s.type === type && (!value || s.value === value) && s.w >= 8 && s.h >= 8)
// Joints spread inside the frame of the hand or body, in parts of the picture like in the library.
const joints = (s: Seen | undefined, count: number) => s ? [...Array(count).keys()].map(i => [
  (s.x + s.w * (((i * 7) % count) / count - .5) * .8) / 640, (s.y + s.h * (.5 - i / count) * .8) / 480, 0].map(v => Math.round(v * 1000) / 1000)) : []
export function detect(seen: Seen[], on: Detectors) {
  const middle = { x: 320, y: 240, w: 0, h: 0 }, none = { x: 0, y: 0, w: 0, h: 0 }
  const result: Record<string, any> = {}
  const put = (prefix: string, s: { x: number, y: number, w: number, h: number }) => { for (const k of ['x', 'y', 'w', 'h'] as const) result[prefix + '_' + k] = s[k] }
  if (on.color) { const all = biggest(seen, 'color', on.color); put('color', all[0] || middle); result.color_n = all.length }
  if (on.face) { const all = biggest(seen, 'face'); put('human', all[0] || middle); result.human_n = all.length }
  if (on.traffic) { const s = biggest(seen, 'sign')[0]; put('traffic_sign', s || none); result.traffic_sign_t = s?.value || 'none'; result.traffic_sign_acc = s ? .96 : 0 }
  if (on.qr) {
    const all = biggest(seen, 'qr').filter(s => s.w >= 40), s = all.at(-1)
    // The library returns the corner of the code, not its middle.
    const corner = (q: Seen) => ({ x: Math.round(q.x - q.w / 2), y: Math.round(q.y - q.h / 2), w: q.w, h: q.h })
    put('qr', s ? corner(s) : none)
    result.qr_data = s?.value || 'None'
    result.qr_list = all.map(q => ({ text: q.value, ...corner(q) }))
  }
  if (on.hands) result.hands_joints = biggest(seen, 'hand').slice(0, 1).map(s => joints(s, 21))
  if (on.pose) result.body_joints = joints(biggest(seen, 'body')[0], 33)
  const things = biggest(seen, 'object').concat(biggest(seen, 'body').map(s => ({ ...s, value: 'person' })), biggest(seen, 'face').map(s => ({ ...s, value: 'person' })))
  if (on.objects) result.objects = things.map((s, i) => ({ class_id: i, class_name: s.value, score: .87, bounding_box: [(s.y - s.h / 2) / 480, (s.x - s.w / 2) / 640, (s.y + s.h / 2) / 480, (s.x + s.w / 2) / 640].map(v => Math.round(v * 1000) / 1000) }))
  if (on.classify) result.classify = { name: things[0]?.value || 'background', acc: things[0] ? .81 : .35 }
  return result
}
// A short description for the simulated AI that gets a photo.
export const describe = (seen: Seen[]) => seen.slice(0, 5).map(s => {
  const spec = itemKinds[s.type], name = spec.values?.find(([v]) => v === s.value)?.[1] || s.value
  return spec.label.toLowerCase() + (name && s.type !== 'wall' ? ' (' + name + ')' : '') + (s.x < 213 ? ' vlevo' : s.x > 427 ? ' vpravo' : ' uprostřed')
})
