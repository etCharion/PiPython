// Connection to picar_service.py on the car. Wi-Fi and Bluetooth carry the same messages.
type Channel = { send: (text: string) => void, close: () => void }
export type Events = { status: (text: string) => void, running: (on: boolean) => void, out: (text: string) => void, exit: (status: number, stopped: boolean) => void }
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
export class CarLink {
  running = false
  ready = false
  simulated = false
  address = ''
  private channel: Channel | null = null
  private timer: Worker | null = null
  private settle: { done: () => void, fail: (e: Error) => void } | null = null
  constructor(private events: Events) {}
  private open(channel: Channel, code: string) {
    this.channel = channel
    channel.send(JSON.stringify({ code }))
  }
  private begin() {
    this.close()
    this.events.status('Připojuji…')
    return new Promise<void>((done, fail) => { this.settle = { done, fail } })
  }
  async wifi(address: string, code: string) {
    const url = 'ws://' + carAddress(address), wait = this.begin()
    const socket = new WebSocket(url)
    const channel = { send: (s: string) => socket.send(s), close: () => socket.close() }
    this.channel = channel
    socket.onopen = () => { if (this.channel === channel) this.open(channel, code) }
    socket.onmessage = e => { if (this.channel === channel) this.receive(e.data) }
    socket.onclose = () => { if (this.channel === channel) this.lost('Raspberry Pi neodpovídá. Zkontroluj adresu, běžící službu, stejnou Wi-Fi a povolení přístupu k místní síti vlevo od adresy webu. Školní síť může spojení mezi zařízeními blokovat.') }
    return wait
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
      this.ready = true
      this.simulated = !!d.simulated
      this.address = d.address || ''
      this.events.status('Připojeno')
      // The service stops the program when the browser goes silent.
      // Chrome slows the timers of a hidden tab down, but not those of a worker.
      const url = URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),1000)'], { type: 'text/javascript' }))
      this.timer = new Worker(url)
      URL.revokeObjectURL(url)
      this.timer.onmessage = () => { if (this.ready) this.send({ type: 'ping' }) }
      this.settle?.done()
      this.settle = null
    } else if (d.type === 'denied') this.lost(d.text)
    else if (d.type === 'started') { this.running = true; this.events.running(true) }
    else if (d.type === 'out') this.events.out(d.text)
    else if (d.type === 'exit') { this.running = false; this.events.running(false); this.events.exit(d.status, d.stopped) }
    else if (d.type === 'saved') this.events.out('✓ Uloženo do ' + d.path + '\n')
    else if (d.type === 'error') this.events.out('⚠ ' + d.text + '\n')
  }
  private lost(reason: string) {
    const settle = this.settle, was = this.ready
    this.settle = null
    this.close()
    if (settle) settle.fail(Error(reason))
    else if (was) this.events.out('⚠ Spojení s Raspberry Pi vypadlo. Služba na něm program sama zastaví.\n')
  }
  close() {
    const channel = this.channel
    this.channel = null
    this.timer?.terminate()
    this.timer = null
    if (this.settle) { this.settle.fail(Error('Připojování bylo zrušeno.')); this.settle = null }
    this.ready = false
    if (this.running) { this.running = false; this.events.running(false) }
    this.events.status('Odpojeno')
    try { channel?.close() } catch {}
  }
  private send(data: any) {
    if (!this.channel || !this.ready) throw Error('Nejprve připoj Raspberry Pi.')
    this.channel.send(JSON.stringify(data))
  }
  run(code: string) { this.send({ type: 'run', code }) }
  save(name: string, code: string) { this.send({ type: 'save', name, code }) }
  input(text: string) { this.send({ type: 'input', text }) }
  stop() { this.send({ type: 'stop' }) }
}
