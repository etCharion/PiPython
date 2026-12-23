import { afterEach, describe, expect, it, vi } from 'vitest'
import { CarLink, type Events } from './carLink'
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
