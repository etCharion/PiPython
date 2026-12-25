import { readFound, type Found } from './carParts'
// Connection to picar_service.py on the car. Wi-Fi and Bluetooth carry the same messages.
type Channel = { send: (text: string) => void, close: () => void }
export type Events = { status: (text: string) => void, running: (on: boolean) => void, out: (text: string) => void, exit: (status: number, stopped: boolean, wheels?: boolean) => void
  // The controller: values that the program shows, phones that joined, and what a phone learns from the car.
  shown?: (values: Record<string, unknown>) => void, remotes?: (count: number) => void, rested?: () => void, pad?: (pad: unknown) => void, moved?: (values: Record<string, unknown>) => void }
// The version of picar_service.py that this application expects.
export const carService = 2
export const serialPort = '00001101-0000-1000-8000-00805f9b34fb'
// Only addresses of a local network, so that a typing mistake sends no program elsewhere.
export function carAddress(text: string) {
  let [, host = '', port = '8767'] = text.trim().toLowerCase().match(/^([^:/]*)(?::(\d{1,5}))?$/) || []
  if (/^[a-z0-9-]+$/.test(host) && host !== 'localhost') host += '.local'
  const local = host === 'localhost' || /^[a-z0-9-]+\.local$/.test(host)
  const ip = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)?.slice(1).map(Number)
  const inside = ip && ip.every(n => n < 256) && (ip[0] === 10 || ip[0] === 127 || ip[0] === 192 && ip[1] === 168 || ip[0] === 172 && ip[1] >= 16 && ip[1] < 32 || ip[0] === 169 && ip[1] === 254)
  if (!local && !inside || +port > 65535) throw Error('Zadej adresu z místní sítě, kterou vypsal terminál Raspberry Pi, například 192.168.1.50.')
  return host + ':' + port
}
// The link that the service prints in the terminal of the Raspberry Pi. It only fills in the form.
export function carInvite(hash: string) {
  const [, address = '', code = ''] = hash.match(/^#auto=([\w.-]+:\d{1,5})\/(\d{6})$/) || []
  if (!code) return null
  try { carAddress(address) } catch { return null }
  return { address: address.replace(/:8767$/, ''), code }
}
export function libraryNames(code: string) {
  if (!/^\s*(from|import)\s+pie_pi\b/m.test(code)) return []
  return ['pie_pi.py', 'pie_i2c.py', ...(/\bVL53L0X\b/.test(code) ? ['pie_vl53.py'] : [])]
}
async function libraries(code: string) {
  const names = libraryNames(code)
  if (!names.length) return {}
  const files = await Promise.all(names.map(async name => {
    const response = await fetch(new URL(name, document.baseURI))
    if (!response.ok) throw Error('Knihovnu ' + name + ' se nepodařilo načíst. Obnov stránku a zkus to znovu.')
    return [name, await response.text()]
  }))
  return { files: Object.fromEntries(files) }
}
export class CarLink {
  running = false
  ready = false
  simulated = false
  address = ''
  // The second code opens only the controller. An older service on the car does not have it.
  remoteCode = ''
  port = 8767
  // An older service sends neither. It does not know EzBlock and may fail to stop the car.
  version = 0
  library = ''
  // Which libraries the Raspberry Pi has. An older service does not say.
  found: Found | null = null
  private checking: { done: () => void, fail: (e: Error) => void } | null = null
  // The code was refused, another try with it makes no sense.
  refused = false
  private channel: Channel | null = null
  private timer: Worker | null = null
  // A short helper of the app, its output does not belong to the terminal of the student.
  private job: { text: string, wait: string, input: string, done: (text: string) => void, fail: (e: Error) => void } | null = null
  private settle: { done: () => void, fail: (e: Error) => void } | null = null
  // A lost Wi-Fi connection renews itself with the same address and code. The code stays only in memory.
  private dial: (() => void) | null = null
  private renewing = false
  private retry: ReturnType<typeof setTimeout> | undefined
  private occupied = 0
  // Since when the service owes an answer to a ping. The phone gets no answers.
  private asked = 0
  private ticked = 0
  private answers = false
  constructor(private events: Events, private renew = false) {}
  private open(channel: Channel, code: string) {
    this.channel = channel
    channel.send(JSON.stringify({ code }))
  }
  private begin() {
    this.close()
    this.refused = false
    this.events.status('Připojuji…')
    return new Promise<void>((done, fail) => { this.settle = { done, fail } })
  }
  async wifi(address: string, code: string) {
    const url = 'ws://' + carAddress(address), wait = this.begin()
    this.dial = () => this.reach(url, code)
    this.dial()
    return wait
  }
  private reach(url: string, code: string) {
    const socket = new WebSocket(url)
    const channel = { send: (s: string) => socket.send(s), close: () => socket.close() }
    this.channel = channel
    socket.onopen = () => { if (this.channel === channel) this.open(channel, code) }
    socket.onmessage = e => { if (this.channel === channel) this.receive(e.data) }
    socket.onclose = () => { if (this.channel === channel) this.lost('Raspberry Pi neodpovídá. Zkontroluj adresu, běžící službu, stejnou Wi-Fi a povolení přístupu k místní síti vlevo od adresy webu. Školní síť může spojení mezi zařízeními blokovat.') }
  }
  async bluetooth(code: string) {
    if (!navigator.serial) throw Error('Bluetooth vyžaduje počítačový Chrome nebo Edge.')
    const port = await navigator.serial.requestPort({ filters: [{ bluetoothServiceClassId: serialPort }] } as SerialPortRequestOptions)
    const wait = this.begin()
    try { await port.open({ baudRate: 115200 }) } catch (e: any) {
      this.settle = null
      this.events.status('Odpojeno')
      throw Error('Bluetooth se nepodařilo otevřít. Spáruj počítač s Raspberry Pi a spusť službu s přepínačem --bluetooth. ' + e.message)
    }
    const writer = port.writable!.getWriter(), reader = port.readable!.getReader()
    let queue = Promise.resolve()
    const fail = () => { if (this.channel === channel) this.lost('Bluetooth se odpojil.') }
    const channel = {
      send: (s: string) => { queue = queue.then(() => writer.write(new TextEncoder().encode(s + '\n'))).catch(fail) },
      close: () => { void queue.then(() => reader.cancel()).catch(() => {}) },
    }
    this.open(channel, code)
    void (async () => {
      const decoder = new TextDecoder()
      let text = ''
      try {
        for (;;) {
          const { value, done } = await reader.read()
          if (done) break
          text += decoder.decode(value, { stream: true })
          const lines = text.split('\n')
          text = lines.pop()!
          for (const line of lines) if (this.channel === channel && line) this.receive(line)
        }
      } catch {}
      reader.releaseLock()
      writer.releaseLock()
      await port.close().catch(() => {})
      fail()
    })()
    return wait
  }
  private receive(text: string) {
    let d: any
    try { d = JSON.parse(text) } catch { return }
    if (d.type === 'ready') {
      // The second code from the terminal opens only the controller, the application would look connected and do nothing.
      if (d.role === 'remote' && !this.events.pad) return this.lost('Tohle je kód jen pro ovladač v telefonu. Opiš z terminálu první kód, řádek Kód.')
      this.ready = true
      clearTimeout(this.retry)
      this.asked = this.ticked = this.occupied = 0
      this.answers = false
      this.simulated = !!d.simulated
      this.address = d.address || ''
      this.remoteCode = typeof d.remote === 'string' ? d.remote : ''
      this.version = +d.version || 1
      this.library = typeof d.library === 'string' ? d.library : ''
      this.found = readFound(d.parts)
      this.phone = d.role === 'remote'
      if (d.port) this.port = d.port
      this.events.status('Připojeno')
      if (this.renewing) { this.renewing = false; this.events.out('✓ Spojení s Raspberry Pi je obnovené.\n') }
      // The service stops the program when the browser goes silent.
      // Chrome slows the timers of a hidden tab down, but not those of a worker.
      const url = URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),300)'], { type: 'text/javascript' }))
      this.timer = new Worker(url)
      URL.revokeObjectURL(url)
      this.timer.onmessage = () => this.tick()
      this.settle?.done()
      this.settle = null
      if (d.role === 'remote') { this.events.pad?.(d.pad); this.events.moved?.(d.values || {}); this.turn(!!d.running) }
    } else if (d.type === 'denied') {
      this.refused = true
      // The service may still hold the lost connection for a few seconds.
      if (this.renewing && !/Kód/.test(d.text) && ++this.occupied < 8) this.again(2000)
      else this.lost(d.text)
    } else if (d.type === 'pong') { this.answers = true; this.asked = 0 }
    else if (this.job && ['started', 'out', 'exit', 'error'].includes(d.type)) this.work(d)
    else if (d.type === 'started') { this.running = true; this.events.running(true) }
    else if (d.type === 'out') this.events.out(d.text)
    else if (d.type === 'exit') { this.running = false; this.events.running(false); this.events.exit(d.status, d.stopped, d.wheels ?? undefined) }
    else if (d.type === 'running') this.turn(!!d.on)
    else if (d.type === 'shown') this.events.shown?.(d.values || {})
    else if (d.type === 'remotes') this.events.remotes?.(+d.count || 0)
    else if (d.type === 'rested') this.events.rested?.()
    else if (d.type === 'moved') this.events.moved?.(d.values || {})
    else if (d.type === 'pad') this.events.pad?.(d.pad)
    else if (d.type === 'parts') { this.found = readFound(d.parts); this.checking?.done(); this.checking = null }
    else if (d.type === 'saved') this.events.out('✓ Uloženo do ' + d.path + '\n')
    else if (d.type === 'error') this.events.out('⚠ ' + d.text + '\n')
  }
  private turn(on: boolean) { this.running = on; this.events.running(on) }
  private work(d: any) {
    const job = this.job!
    if (d.type === 'out') {
      job.text += d.text
      if (job.wait && job.text.includes(job.wait)) { job.wait = ''; this.input(job.input + '\n'); job.input = '' }
    } else if (d.type === 'exit') { this.job = null; job.done(job.text) }
    else if (d.type === 'error') { this.job = null; job.fail(Error(d.text)) }
  }
  // Runs a helper program, gives it one line once it asks and returns everything it printed.
  task(code: string, wait: string, input: string) {
    return new Promise<string>((done, fail) => {
      if (this.running) throw Error('Na Raspberry Pi běží program. Nejdřív ho zastav.')
      if (this.job) throw Error('Počkej na dokončení předchozí úpravy.')
      this.send({ type: 'run', code })
      const job = this.job = { text: '', wait, input, done, fail }
      // The job stays until the service reports its end, a late message must not reach the terminal.
      setTimeout(() => { if (this.job === job) { fail(Error('Raspberry Pi neodpovědělo včas. Zkus to znovu.')); this.stop() } }, 15000)
    })
  }
  // Looks at the libraries again, for example after an installation.
  check() {
    return new Promise<void>((done, fail) => {
      this.send({ type: 'parts' })
      const mine = this.checking = { done, fail }
      setTimeout(() => { if (this.checking === mine) { this.checking = null; fail(Error('Raspberry Pi neodpovědělo včas. Zkus to znovu.')) } }, 8000)
    })
  }
  private tick() {
    if (!this.ready) return
    const now = Date.now()
    // After a sleep or an open dialog the answer may still wait in the queue.
    if (now - this.ticked > 2000) this.asked = 0
    this.ticked = now
    if (this.answers && this.asked && now - this.asked > 10000) return this.lost('Raspberry Pi přestalo odpovídat.')
    this.asked ||= now
    this.send({ type: 'ping' })
  }
  private again(ms: number) {
    this.drop()
    this.renewing = true
    this.events.status('Obnovuji spojení…')
    this.retry = setTimeout(() => this.redial(), ms)
  }
  private redial() {
    if (!this.renewing || !this.dial) return
    this.drop()
    this.refused = false
    // A sleeping network may keep an attempt open for a long time.
    this.retry = setTimeout(() => this.redial(), 8000)
    this.dial()
  }
  // The computer woke up or the network is back, there is no reason to wait for the next attempt.
  wake() { if (this.renewing) this.redial() }
  private lost(reason: string) {
    const settle = this.settle, was = this.ready, renewing = this.renewing
    if (this.renew && this.dial && !this.refused && (was || renewing)) {
      this.again(was ? 500 : 2000)
      if (was) this.events.out('⚠ Spojení s Raspberry Pi vypadlo, obnovuji ho. Běžící program má služba do několika sekund zastavit, odsud to ale ověřit nejde. K autu přistupuj, jako by se mohlo rozjet.\n')
      return
    }
    this.settle = null
    this.close()
    if (settle) settle.fail(Error(reason))
    else if (renewing) this.events.out('⚠ Spojení s Raspberry Pi se nepodařilo obnovit. ' + reason + '\n')
    else if (was) this.events.out('⚠ Spojení s Raspberry Pi vypadlo. Služba na něm má program do několika sekund zastavit, odsud to ale ověřit nejde. K autu přistupuj, jako by se mohlo rozjet.\n')
  }
  close() {
    this.dial = null
    this.renewing = false
    this.occupied = 0
    if (this.settle) { this.settle.fail(Error('Připojování bylo zrušeno.')); this.settle = null }
    this.drop()
    this.events.status('Odpojeno')
  }
  private drop() {
    const channel = this.channel
    this.channel = null
    clearTimeout(this.retry)
    this.timer?.terminate()
    this.timer = null
    this.ready = false
    this.job?.fail(Error('Spojení s Raspberry Pi vypadlo.'))
    this.checking?.fail(Error('Spojení s Raspberry Pi vypadlo.'))
    this.checking = null
    this.job = null
    if (this.running) { this.running = false; this.events.running(false) }
    try { channel?.close() } catch {}
  }
  private send(data: any) {
    if (!this.channel || !this.ready) throw Error('Nejprve připoj Raspberry Pi.')
    this.channel.send(JSON.stringify(data))
  }
  // Programs with parts that gpiozero does not know take their library along.
  async run(code: string, whole = code) {
    if (this.job) throw Error('Počkej, až se dokončí úprava klíčů.')
    this.send({ type: 'run', code, ...await libraries(whole) })
  }
  async save(name: string, code: string, whole = code) { this.send({ type: 'save', name, code, ...await libraries(whole) }) }
  input(text: string) { this.send({ type: 'input', text }) }
  stop() { this.send({ type: 'stop' }) }
  private phone = false
  // An older service knows neither tiles nor phones.
  get controllable() { return this.phone || !!this.remoteCode }
  // The layout travels ahead, the service needs the resting values when the connection drops.
  pad(pad: unknown, idle: Record<string, unknown>) { if (this.ready && this.remoteCode) this.send({ type: 'pad', pad, idle }) }
  private waiting: Record<string, unknown> | null = null
  private flush = 0
  // Quick moves of a stick are joined, at most 30 messages per second.
  remote(values: Record<string, unknown>) {
    if (!this.controllable) return
    this.waiting = { ...this.waiting, ...values }
    if (this.flush) return
    const go = () => { const next = this.waiting; this.waiting = null; if (next && this.ready) this.send({ type: 'remote', values: next }) }
    go()
    this.flush = window.setTimeout(() => { this.flush = 0; go() }, 33)
  }
}
