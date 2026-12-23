import { detect, distanceOf, grayOf, itemKinds, look, move, readWorld, startPose } from './carWorld'
// Lengths of the sounds that the simulation can play, in milliseconds.
export const soundLength = name => /start-engine/.test(name) ? 2600 : /horn/.test(name) ? 900 : /\.mp3$/i.test(name) ? 30000 : 1000
// State of the car during one run. The worker calls it from Python, the panel gets its pictures.
export function carRuntime({ world: source, config = {}, remote, inputs: wired, now, send, running }) {
  let world = readWorld(source), pose = startPose(world), last = now(), begun = Date.now() - now(), sent = 0, shown = '', fell = false, hit = false, used = false, id = 0
  const camera = { on: false, vflip: false, hflip: false, display: false, fps: false, on_: {}, qr: '', qrShown: false }
  const parts = {}, inputs = { ...(wired || {}) }, keys = [], heard = [], typed = [], answers = new Map()
  const controls = { ...(remote || {}) }, shownRemote = {}
  let record = null, recordOn = false, mute = true, remoteOn = false
  // Sensors that the program has already read.
  const read = {}
  const advance = () => {
    const t = now()
    pose = move(world, pose, t - last)
    last = t
    if (pose.fallen && !fell) { fell = true; send('log', '⚠ Auto spadlo z okraje. Přidej hlídání okraje nebo ho v panelu postav zpátky.') }
    if (pose.bumped !== hit) hit = pose.bumped
    return pose
  }
  const publish = force => {
    const t = performance.now()
    if (!force && t - sent < 45) return
    advance()
    const state = { pose, camera: { on: camera.on, vflip: camera.vflip, hflip: camera.hflip, display: camera.display, fps: camera.fps, detectors: camera.on_, qr: camera.qrShown ? camera.qr : '' }, parts, remote: { on: remoteOn, shown: shownRemote }, record: record && { path: record, on: recordOn }, read, sensed: { distance: Math.round(distanceOf(world, pose, now())), gray: grayOf(world, pose) }, time: Math.round(now()) }
    const text = JSON.stringify({ ...state, time: 0 })
    if (text === shown && !force) return
    shown = text
    sent = t
    send('car', JSON.parse(JSON.stringify(state)))
  }
  const timer = setInterval(() => publish(), 50)
  const view = () => camera.on ? look(world, advance()).map(s => ({ ...s, x: camera.hflip ? 640 - s.x : s.x, y: camera.vflip ? 480 - s.y : s.y })) : []
  const asked = {}
  const ops = {
    begin() { used = true },
    config(name, value) { if (name) { config[name] = value; send('config', { [name]: value }) } else return config },
    wheel(i, v, trim = 0) {
      advance()
      if (v) v = Math.sign(v) * Math.max(0, Math.abs(v) - trim * 2)
      pose = { ...pose, [i ? 'right' : 'left']: v }
      publish()
    },
    servo(name, angle) { advance(); pose = { ...pose, [name]: angle }; publish() },
    sonar() { read.distance = true; return distanceOf(world, advance(), now()) },
    // Values set by hand come to the program exactly as they are.
    gray() { read.gray = true; const all = grayOf(world, advance()); return world.senses?.gray ? all : all.map(v => v + Math.round(Math.random() * 12 - 6)) },
    battery() { read.battery = true; return world.battery },
    camera(on, v, h) { camera.on = on; camera.vflip = v; camera.hflip = h; publish() },
    cameraOn: () => camera.on,
    display(on) { camera.display = on; publish() },
    fps(on) { camera.fps = on; publish() },
    detector(name, value) { asked[name] = true; camera.on_ = { ...camera.on_, [name]: value }; publish() },
    seen(what) {
      const active = Object.fromEntries(Object.keys(asked).map(k => [k, k === 'color' ? camera.on_.color || 'red' : true]))
      const seen = view()
      const result = detect(seen, active)
      // A detector that was switched off keeps an empty result, like when nothing is found.
      const empty = detect([], active)
      const groups = { color: 'color_', face: 'human_', traffic: 'traffic_', qr: 'qr_', hands: 'hands_', pose: 'body_', objects: 'objects', classify: 'classify' }
      for (const [k, prefix] of Object.entries(groups)) if (!camera.on_[k]) for (const key of Object.keys(result)) if (key.startsWith(prefix)) result[key] = empty[key]
      if (what === 'objects') return result.objects || []
      if (what === 'classify') return result.classify || { name: '', acc: 0 }
      delete result.objects
      delete result.classify
      return result
    },
    photo(path) { const p = advance(); send('photo', { path, pose: p, seen: view() }) },
    record(action, path) {
      if (action === 'ready') { record = path; recordOn = false }
      if (action === 'start' && record) recordOn = true
      if (action === 'pause') recordOn = false
      if (action === 'stop') { const old = record; record = null; recordOn = false; if (old) send('video', { path: old }); publish(true); return old }
      publish(true)
    },
    qrcode(text) { camera.qr = text; publish() },
    qrshow(on) { camera.qrShown = on; publish() },
    // The button on the Robot HAT gives 1 until somebody presses it.
    part(pin, kind, value) { if (pin === 'USER' && kind === 'in') value = 1; parts[pin] = { kind, value: inputs[pin] ?? value }; publish() },
    drop(pin) { delete parts[pin] },
    write(pin, value, extra) { parts[pin] = { ...parts[pin], value, extra }; publish() },
    read: pin => inputs[pin] ?? parts[pin]?.value ?? 0,
    speaker(on) { mute = !on },
    volume(v) { send('sound', { type: 'volume', value: v }) },
    sound(name, volume) { if (!mute) send('sound', { type: 'effect', name, volume: volume ?? 100 }); return soundLength(name) },
    length: soundLength,
    music(action, name, loops, volume) { send('sound', { type: 'music', action, ...(action === 'volume' ? { volume: name } : { name, loops, volume }) }) },
    tone(hz, ms) { send('sound', { type: 'tone', hz, ms }) },
    key: () => keys.shift() || '',
    listenKeys(on) { send('keys', on) },
    hearing(on) { heard.length = 0; send('hearing', on) },
    heard: () => heard.shift() || '',
    heardTyped: () => typed.shift() || '',
    remote(action, name, value) {
      if (action === 'start') remoteOn = true
      if (action === 'close') remoteOn = false
      if (action === 'name') shownRemote.name = name
      if (action === 'set') shownRemote[name] = value
      publish()
    },
    remoteGet: name => controls[name] ?? null,
    remoteAll: () => controls,
    epoch: () => begun + now(),
    clock(s) {
      const d = s === undefined ? new Date(begun + now()) : new Date(s * 1000)
      const first = new Date(d.getFullYear(), 0, 1)
      return [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds(), (d.getDay() + 6) % 7, Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - first) / 86400000) + 1]
    },
  }
  return {
    call(op, args) {
      if (!Object.hasOwn(ops, op)) throw Error('Simulace nezná příkaz ' + op)
      const result = ops[op](...JSON.parse(args))
      return result === undefined ? '' : JSON.stringify(result)
    },
    ask(kind, data) {
      publish(true)
      const n = ++id
      const info = JSON.parse(data)
      if (kind === 'llm') info.view = info.messages.at(-1)?.image ? view() : null
      send('ask', { id: n, kind, ...info })
      return n
    },
    answer(n) {
      const text = answers.get(n)
      answers.delete(n)
      return text || ''
    },
    // Messages from the panel.
    receive(m) {
      if (m.world) {
        advance()
        const old = world.start
        world = readWorld(m.world)
        // Moving the starting mark puts the car there at once.
        if (JSON.stringify(old) !== JSON.stringify(world.start)) { pose = { ...pose, ...world.start, bumped: false, fallen: false }; fell = false }
      }
      // A held key must not pile up in front of a slow program, the car would drive on after it is let go.
      if (m.key && !(m.repeat && keys.includes(m.key))) keys.push(m.key)
      if (m.inputs) for (const [pin, v] of Object.entries(m.inputs)) { inputs[pin] = v; if (parts[pin]) parts[pin].value = v }
      if (m.remote) Object.assign(controls, m.remote)
      if (m.heard) heard.push(m.heard)
      if (m.typed) typed.push(m.typed)
      if (m.reply) answers.set(m.reply.id, JSON.stringify(m.reply.answer ?? ''))
      publish()
    },
    finish() {
      advance()
      publish(true)
      clearInterval(timer)
      if (used && (pose.left || pose.right)) send('log', '⚠ Program skončil, ale skutečné auto by jelo dál. Na konec přidej blok zastav.')
    },
  }
}
export { itemKinds }
