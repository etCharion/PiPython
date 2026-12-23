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
  it('držená klávesa se označí jako opakovaná', () => {
    const sent: any[] = []
    vi.stubGlobal('window', { addEventListener: () => {}, removeEventListener: () => {} })
    carSession.listen({ key: text => sent.push(text), remote: () => {} })
    carSession.key('w'); carSession.key('w', true)
    expect(sent).toEqual(['w', 'w'])
    carSession.listen(null)
  })
})
