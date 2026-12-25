import { afterEach, describe, expect, it, vi } from 'vitest'
import { CarLink, carService, type Events } from './carLink'
import { missingFor } from './carParts'
import { carSession } from './carSession'

class Socket {
  static last: Socket
  sent: any[] = []
  onopen = () => {}; onmessage = (_: { data: string }) => {}; onclose = () => {}
  constructor() { Socket.last = this }
  send(text: string) { this.sent.push(JSON.parse(text)) }
  close() {}
}
const connect = async (ready: object, more: Partial<Events> = {}) => {
  vi.stubGlobal('WebSocket', Socket)
  vi.stubGlobal('Worker', class { terminate() {} })
  vi.stubGlobal('window', { setTimeout })
  vi.stubGlobal('location', { protocol: 'http:' })
  const link = new CarLink({ status: () => {}, running: () => {}, out: () => {}, exit: () => {}, ...more }), wait = link.wifi('192.168.1.5', '123456')
  await Promise.resolve()
  Socket.last.onopen()
  Socket.last.onmessage({ data: JSON.stringify({ type: 'ready', ...ready }) })
  await wait
  return { link, types: () => Socket.last.sent.map(m => m.type).filter(Boolean) }
}
describe('Spojení s autem', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('starší službě neposílá příkazy, které nezná', async () => {
    const { link, types } = await connect({})
    link.pad({}, {}); link.remote({ jizda: [0, 0] })
    expect([link.controllable, types()]).toEqual([false, []])
  })
  it('nové službě i z telefonu hodnoty posílá', async () => {
    const main = await connect({ remote: '654321' })
    main.link.pad({}, {}); main.link.remote({ jizda: [0, 0] })
    expect(main.types()).toEqual(['pad', 'remote'])
    const phone = await connect({ role: 'remote', pad: {} }, { pad: () => {} })
    phone.link.remote({ jizda: [0, 0] })
    expect([phone.link.controllable, phone.types()]).toEqual([true, ['remote']])
  })
  it('pozná starší službu, knihovnu auta a zprávu o motorech', async () => {
    const ends: unknown[][] = [], old = await connect({})
    expect([old.link.version < carService, old.link.library]).toEqual([true, ''])
    const { link } = await connect({ version: carService, library: 'ezblock' }, { exit: (...all) => ends.push(all) })
    expect([link.version, link.library]).toEqual([carService, 'ezblock'])
    for (const wheels of [true, null]) Socket.last.onmessage({ data: JSON.stringify({ type: 'exit', status: 0, stopped: true, wheels }) })
    expect(ends).toEqual([[0, true, true], [0, true, undefined]])
  })
  it('zkontroluje knihovny a najde ty, které projektu chybí', async () => {
    const { link, types } = await connect({ version: carService, parts: { car: true, llm: false, readchar: true, vilib: 'x' } })
    expect(link.found).toEqual({ car: true, llm: false, readchar: true })
    const code = 'from picarx.llm import LLM\nfrom readchar import readkey'
    expect(missingFor(code, link.found).map(p => p.id)).toEqual(['llm'])
    expect(missingFor('# from picarx.llm import LLM', link.found)).toEqual([])
    const done = link.check()
    Socket.last.onmessage({ data: JSON.stringify({ type: 'parts', parts: { llm: true } }) })
    await done
    expect([types(), missingFor(code, link.found)]).toEqual([['parts'], []])
    const lost = link.check()
    link.close()
    await expect(lost).rejects.toThrow('vypadlo')
    expect((await connect({})).link.found).toBeNull()
  })
  it('kód pro telefon v počítači odmítne a po odpojení nic nevyhodí', async () => {
    await expect(connect({ role: 'remote' })).rejects.toThrow('jen pro ovladač v telefonu')
    const { link } = await connect({ remote: '654321' })
    link.close()
    expect(() => { link.pad({}, {}); link.remote({ a: 1 }) }).not.toThrow()
  })
  describe('obnova spojení', () => {
    const say = (data: object) => Socket.last.onmessage({ data: JSON.stringify(data) })
    const start = async () => {
      const seen: string[] = [], out: string[] = [], timers: { onmessage: () => void }[] = []
      const { wait, link } = open({ status: s => seen.push(s), out: s => out.push(s) }, timers)
      Socket.last.onopen(); say({ type: 'ready' }); await wait
      return { link, seen, out, tick: () => timers.at(-1)!.onmessage(), first: Socket.last }
    }
    const open = (events: Partial<Events>, timers: unknown[]) => {
      vi.useFakeTimers()
      vi.stubGlobal('WebSocket', Socket)
      vi.stubGlobal('Worker', class { constructor() { timers.push(this) } terminate() {} })
      const link = new CarLink({ status: () => {}, running: () => {}, out: () => {}, exit: () => {}, ...events }, true)
      return { link, wait: link.wifi('192.168.1.5', '123456') }
    }
    afterEach(() => vi.useRealTimers())
    it('po výpadku se připojí stejným kódem a program sama nespustí', async () => {
      const { link, seen, out, first } = await start()
      first.onclose()
      expect([seen.at(-1), link.ready]).toEqual(['Obnovuji spojení…', false])
      vi.advanceTimersByTime(500)
      expect(Socket.last).not.toBe(first)
      Socket.last.onclose()
      vi.advanceTimersByTime(2000)
      Socket.last.onopen(); say({ type: 'ready' })
      expect([Socket.last.sent, seen.at(-1), link.ready]).toEqual([[{ code: '123456' }], 'Připojeno', true])
      expect(out.join('')).toMatch(/vypadlo[^]*obnovené/)
      const last = Socket.last
      vi.advanceTimersByTime(60000)
      expect(Socket.last).toBe(last)
    })
    it('odpojení uživatelem ani změněný kód neobnovuje', async () => {
      const one = await start(), used = Socket.last
      one.link.close()
      vi.advanceTimersByTime(60000); one.link.wake()
      expect([Socket.last === used, one.seen.at(-1)]).toEqual([true, 'Odpojeno'])
      const two = await start()
      two.first.onclose(); two.link.wake()
      Socket.last.onopen(); say({ type: 'denied', text: 'Kód nesouhlasí.' })
      const refused = Socket.last
      vi.advanceTimersByTime(60000)
      expect([Socket.last === refused, two.seen.at(-1)]).toEqual([true, 'Odpojeno'])
      expect(two.out.at(-1)).toContain('nepodařilo obnovit. Kód nesouhlasí')
    })
    it('počká, než služba pustí staré spojení, ale cizímu autu se nevnucuje', async () => {
      const { link, seen, first } = await start()
      first.onclose()
      vi.advanceTimersByTime(500)
      for (let i = 0; i < 7; i++) { say({ type: 'denied', text: 'Auto už ovládá někdo jiný.' }); expect(seen.at(-1)).toBe('Obnovuji spojení…'); vi.advanceTimersByTime(2000) }
      say({ type: 'denied', text: 'Auto už ovládá někdo jiný.' })
      expect([seen.at(-1), link.ready]).toEqual(['Odpojeno', false])
    })
    it('pozná mrtvé spojení, ale otevřený dialog za něj nepovažuje', async () => {
      const { link, seen, tick } = await start()
      tick(); say({ type: 'pong' }); tick()
      vi.advanceTimersByTime(30000)
      for (let i = 0; i < 100; i++) tick()
      expect(link.ready).toBe(true)
      say({ type: 'pong' })
      for (let i = 0; i < 40; i++) { vi.advanceTimersByTime(300); tick() }
      expect(seen.at(-1)).toBe('Obnovuji spojení…')
    })
  })
  it('držená klávesa se označí jako opakovaná', () => {
    const sent: any[] = []
    vi.stubGlobal('window', { addEventListener: () => {}, removeEventListener: () => {} })
    carSession.listen({ key: text => sent.push(text), remote: () => {} })
    carSession.key('w'); carSession.key('w', true)
    expect(sent).toEqual(['w', 'w'])
    carSession.listen(null)
  })
})
