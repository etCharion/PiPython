import type { Pose, Seen } from './carWorld'
import { reply } from './carReply'
import { readSetup, type CarSetup } from './carSetup'
import { keyOf } from './pad'

export type Part = { kind: string, value: any, extra?: any }
export type CarState = {
  pose: Pose, camera: { on: boolean, vflip: boolean, hflip: boolean, display: boolean, fps: boolean, detectors: Record<string, any>, qr: string }
  parts: Record<string, Part>, remote: { on: boolean, shown: Record<string, any> }, record: null | { path: string, on: boolean }, time: number
  read: { distance?: boolean, gray?: boolean, battery?: boolean }, sensed: { distance: number, gray: number[] }
}
export type Ask = { id: number, kind: 'input' | 'listen' | 'llm', prompt?: string, lang?: string, messages?: { role: string, content: string }[], view?: Seen[] | null }
type View = { state: CarState | null, ask: Ask | null, hearing: boolean, keys: boolean, photos: { path: string, seen: Seen[] }[], videos: string[], controls: Record<string, any>, inputs: Record<string, any>, muted: boolean, held: string[], sent: string[]
  // Where the program runs, and what it has sent to the controller.
  place: '' | 'sim' | 'car', shown: Record<string, any> }
const fresh = () => ({ state: null, ask: null, hearing: false, keys: false, held: [], sent: [], photos: [], videos: [], controls: {}, inputs: {}, place: '' as const, shown: {} })
const names = (values: Record<string, any>) => Object.fromEntries(Object.entries(values || {}).filter(([k]) => k !== 'name').map(([k, v]) => [keyOf(k), v]))
const special: Record<string, string> = { Enter: '\r', Backspace: '\x7f', Escape: '\x1b', ArrowUp: '\x1b[A', ArrowDown: '\x1b[B', ArrowRight: '\x1b[C', ArrowLeft: '\x1b[D' }

// Connects the running program with the panel, the keyboard and the sound of the computer.
export class CarSession {
  view: View = { ...fresh(), muted: false }
  // The real car keeps its calibration in a file, the simulation until the page closes.
  config: Record<string, any> = {}
  private listeners = new Set<() => void>()
  private post: (message: any) => void = () => {}
  private log: (text: string) => void = () => {}
  private setup: CarSetup = readSetup(null)
  private audio: AudioContext | null = null
  private master: GainNode | null = null
  private playing = new Set<AudioScheduledSourceNode>()
  private tone: OscillatorNode | null = null
  private music: { timer: number, gain: GainNode } | null = null
  private level = 1
  private speech = 0
  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f) } }
  read = () => this.view
  private set(next: Partial<View>) { this.view = { ...this.view, ...next }; this.listeners.forEach(f => f()) }
  start(setup: CarSetup, audio: AudioContext, post: (message: any) => void, log: (text: string) => void, first: { controls: Record<string, any>, inputs: Record<string, any> }) {
    this.silence()
    this.post = post
    this.log = log
    this.setup = setup
    this.audio = audio
    this.level = 1
    this.master = audio.createGain()
    this.master.connect(audio.destination)
    this.master.gain.value = this.view.muted ? 0 : .3
    this.set({ ...fresh(), ...first, place: 'sim' })
    window.addEventListener('keydown', this.press, true)
    this.watch(true)
  }
  // A program on the real car reads the keyboard and the controller of this computer in the same way.
  listen(link: { key?: (text: string) => void, remote: (values: Record<string, any>) => void } | null, controls: Record<string, any> = {}, quiet = false) {
    window.removeEventListener('keydown', this.press, true)
    this.watch(!!link?.key)
    this.post = link ? m => { if (m.key) link.key?.(m.key); if (m.remote) link.remote(m.remote) } : () => {}
    if (link?.key) window.addEventListener('keydown', this.press, true)
    this.set({ ...fresh(), keys: !!link?.key, controls, place: link ? 'car' : '' })
    if (link && !quiet) link.remote(controls)
  }
  // Values that the program on the real car sends to the controller.
  show(values: Record<string, any>) { this.set({ shown: names(values) }) }
  update(setup: CarSetup) { this.setup = setup; this.post({ world: setup.world }) }
  // The last position stays visible after the program ends, clear returns the car to the start.
  stop(clear: boolean) {
    this.silence()
    this.post = () => {}
    window.removeEventListener('keydown', this.press, true)
    this.watch(false)
    this.set(clear ? fresh() : { ask: null, hearing: false, keys: false, held: [], place: '' })
  }
  pause(on: boolean) {
    if (!this.audio || !this.master) return
    this.master.gain.value = on || this.view.muted ? 0 : .3
    if (on) window.speechSynthesis?.pause(); else window.speechSynthesis?.resume()
  }
  mute(muted: boolean) {
    this.set({ muted })
    if (this.master) this.master.gain.value = muted ? 0 : .3
    if (muted) window.speechSynthesis?.cancel()
  }
  forget() { this.config = {}; this.set({}) }
  key(text: string, repeat = false) {
    if (!this.view.keys) return
    this.set({ sent: [...this.view.sent, text].slice(-6) })
    this.post({ key: text, repeat })
  }
  hold(text: string, on: boolean) {
    const others = this.view.held.filter(k => k !== text)
    if (this.view.keys || !on) this.set({ held: on ? [...others, text] : others })
  }
  // The picture of the keyboard shows which keys the student holds.
  private watch(on: boolean) {
    for (const [name, f] of [['keyup', this.release], ['blur', this.leave]] as const) {
      window.removeEventListener(name, f as EventListener, true)
      if (on) window.addEventListener(name, f as EventListener, true)
    }
  }
  private release = (e: KeyboardEvent) => { if (this.view.held.length) this.set({ held: this.view.held.filter(k => k !== (special[e.key] || e.key.toLowerCase())) }) }
  private leave = (e: Event) => { if (e.target === window && this.view.held.length) this.set({ held: [] }) }
  // Chrome reports :focus-visible also for a button chosen with the mouse, so the way to it is remembered here.
  tabbed = false
  private press = (e: KeyboardEvent) => {
    const at = e.target as Element | null
    const stop = e.ctrlKey && e.key.toLowerCase() === 'c' && !String(window.getSelection() || '')
    if (!this.view.keys || this.view.ask || e.altKey || e.metaKey || e.ctrlKey && !stop || at?.closest?.('input,textarea,select,[contenteditable],dialog,.modal')) return
    // Whoever arranges tiles or walks over the buttons with the keyboard needs the keys for that.
    if (!stop && (at?.closest?.('.arranging') || this.tabbed && [' ', 'Enter'].includes(e.key) && at?.matches?.('button') && !at.closest('.keyPicture'))) return
    const text = stop ? '\x03' : special[e.key] || (e.key.length === 1 ? e.key : '')
    if (!text) return
    e.preventDefault()
    e.stopImmediatePropagation()
    const down = text.toLowerCase() === text || text.length > 1 ? text : text.toLowerCase()
    if (text !== '\x03' && !this.view.held.includes(down)) this.set({ held: [...this.view.held, down] })
    this.key(text, e.repeat)
  }
  control(region: string, value: any) {
    this.set({ controls: { ...this.view.controls, [region]: value } })
    this.post({ remote: { [region]: value } })
  }
  // Another screen has sent the value to the program, here it only shows.
  moved(region: string, value: any) { this.set({ controls: { ...this.view.controls, [region]: value } }) }
  input(pin: string, value: any) {
    this.set({ inputs: { ...this.view.inputs, [pin]: value } })
    this.post({ inputs: { [pin]: value } })
  }
  // What the student says or types to the car.
  answer(text: string) {
    const ask = this.view.ask
    if (!ask) {
      if (!this.view.hearing) return
      this.log('🎤 ' + text)
      this.post({ heard: text, typed: text })
      return
    }
    if (ask.kind !== 'input') this.log((ask.kind === 'listen' ? '🎤 ' : '✎ ') + text)
    this.set({ ask: null })
    this.post({ reply: { id: ask.id, answer: text } })
  }
  message(kind: string, data: any) {
    if (kind === 'car') this.set({ state: data, shown: names(data.remote.shown) })
    else if (kind === 'keys') {
      if (data && !this.view.keys) {
        (document.activeElement as HTMLElement | null)?.blur?.()
        this.set({ keys: true })
      }
    } else if (kind === 'hearing') this.set({ hearing: data })
    else if (kind === 'photo') { this.log('📷 ' + data.path); this.set({ photos: [...this.view.photos.filter(p => p.path !== data.path), { path: data.path, seen: data.seen }].slice(-12) }) }
    else if (kind === 'video') { this.log('🎞 ' + data.path); this.set({ videos: [...new Set([...this.view.videos, data.path])] }) }
    else if (kind === 'config') { this.config = { ...this.config, ...data }; this.set({}) }
    else if (kind === 'sound') this.sound(data)
    else if (kind === 'ask') {
      if (data.kind === 'say') void this.say(data).then(() => this.post({ reply: { id: data.id, answer: '' } }))
      else if (data.kind === 'llm' && !this.setup.manual) {
        const answer = reply(data.messages, data.view, this.setup)
        window.setTimeout(() => this.post({ reply: { id: data.id, answer } }), 500)
      } else this.set({ ask: data })
    } else return false
    return true
  }
  private say({ text, lang, amp, speed }: { text: string, lang: string, amp?: number, speed?: number }) {
    this.log('🔊 ' + text)
    const synth = window.speechSynthesis
    const id = ++this.speech
    const short = Math.min(2500, 300 + text.length * 35)
    return new Promise<void>(done => {
      if (!text.trim()) return done()
      if (this.view.muted || !synth) return void window.setTimeout(done, short)
      const line = new SpeechSynthesisUtterance(text)
      line.lang = lang
      const own = synth.getVoices().find(v => v.lang.replace('_', '-').toLowerCase().startsWith(lang.slice(0, 2).toLowerCase()))
      if (own) line.voice = own
      line.volume = Math.min(1, (amp ?? 100) / 100) * this.level
      line.rate = Math.min(2, Math.max(.5, (speed ?? 175) / 175))
      const end = () => { window.clearTimeout(timer); if (id === this.speech) done() }
      // Some computers never report the end of speech.
      const timer = window.setTimeout(end, 3000 + text.length * 130)
      line.onend = end
      line.onerror = () => { window.clearTimeout(timer); window.setTimeout(done, short) }
      synth.speak(line)
    })
  }
  private note(hz: number, from: number, length: number, volume: number, type: OscillatorType = 'triangle', out: AudioNode = this.master!, to = hz) {
    const ctx = this.audio!, osc = ctx.createOscillator(), gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(Math.min(18000, Math.max(1, hz)), from)
    if (to !== hz) osc.frequency.linearRampToValueAtTime(to, from + length)
    gain.gain.setValueAtTime(0, from)
    gain.gain.linearRampToValueAtTime(volume * this.level, from + .01)
    gain.gain.setValueAtTime(volume * this.level, from + Math.max(.01, length - .03))
    gain.gain.linearRampToValueAtTime(0, from + length)
    osc.connect(gain)
    gain.connect(out)
    osc.start(from)
    osc.stop(from + length)
    this.playing.add(osc)
    osc.onended = () => { this.playing.delete(osc); gain.disconnect() }
    return osc
  }
  private sound(d: any) {
    if (!this.audio || !this.master) return
    const at = this.audio.currentTime
    if (d.type === 'volume') this.level = d.value / 100
    if (d.type === 'effect') {
      this.log('♪ ' + d.name.split('/').at(-1))
      const v = d.volume / 100
      if (/engine/.test(d.name)) this.note(45, at, 2.6, v, 'sawtooth', this.master, 130)
      else if (/horn/.test(d.name)) for (const t of [0, .45]) for (const hz of [420, 525]) this.note(hz, at + t, .35, v * .5, 'square')
      else for (const [i, hz] of [660, 880].entries()) this.note(hz, at + i * .4, .35, v)
    }
    if (d.type === 'tone') {
      if (d.ms) this.note(d.hz, at, d.ms / 1000, .8)
      else {
        try { this.tone?.stop() } catch {}
        this.tone = d.hz ? this.note(d.hz, at, 600, .5, 'square') : null
      }
    }
    if (d.type === 'music') this.background(d)
  }
  // Music files stay on the car, the simulation plays its own short tune instead.
  private background(d: any) {
    const ctx = this.audio!
    const end = () => { if (this.music) { window.clearInterval(this.music.timer); this.music.gain.disconnect(); this.music = null } }
    if (d.action === 'stop') end()
    if (d.action === 'volume' && this.music) this.music.gain.gain.value = d.volume / 100
    if (d.action === 'pause' && this.music) this.music.gain.gain.value = 0
    if (d.action === 'resume' && this.music) this.music.gain.gain.value = .6
    if (d.action !== 'play') return
    end()
    this.log('♫ ' + String(d.name).split('/').at(-1) + ' (náhradní melodie)')
    const gain = ctx.createGain()
    gain.gain.value = (d.volume ?? 60) / 100
    gain.connect(this.master!)
    const tune = [262, 330, 392, 523, 392, 330, 294, 349, 440, 349, 294, 247]
    // The number says how many times the piece returns after the first playing, −1 never ends.
    const length = d.loops < 0 ? Infinity : (Math.floor(d.loops ?? 1) + 1) * 24
    let i = 0
    const beat = () => {
      if (i >= length) return end()
      this.note(tune[i++ % tune.length], ctx.currentTime, .4, .5, 'sine', gain)
    }
    beat()
    this.music = { gain, timer: window.setInterval(beat, 450) }
  }
  private silence() {
    this.speech++
    window.speechSynthesis?.cancel()
    window.speechSynthesis?.resume()
    if (this.music) window.clearInterval(this.music.timer)
    this.music = null
    this.tone = null
    for (const osc of this.playing) try { osc.stop() } catch {}
    this.playing.clear()
    this.master?.disconnect()
    this.master = null
  }
}
export const carSession = new CarSession()
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', e => { if (e.key === 'Tab') carSession.tabbed = true }, true)
  window.addEventListener('pointerdown', () => { carSession.tabbed = false }, true)
}
