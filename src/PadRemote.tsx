import { useEffect, useMemo, useRef, useState } from 'react'
import qrcode from 'qrcode-generator'
import { CarLink, carAddress } from './carLink'
import { carSession } from './carSession'
import { emptySetup } from './carSetup'
import { gamepads } from './gamepad'
import { GamepadNews, GamepadTest, useGamepad } from './PadPanel'
import { Board, PlainTile } from './PadTiles'
import { isControl, readPad, restValue, byName, type Pad } from './pad'
import { guardWindow, padDriver } from './padDriver'
import { useFullScreen } from './fullscreen'
import { Icon } from './ToolbarIcon'
import './pad.css'

// Everything that must return to the middle when the controller falls silent. Sliders and switches keep their place.
export const idleOf = (pad: Pad) => Object.fromEntries(pad.items.filter(i => byName(i) && !['slider', 'switch', 'speech'].includes(i.type)).map(i => [i.name, restValue(i.type)]))
const mark = /^#ovladac=([\w.-]+:\d{1,5})\/(\d{6})$/
export const remoteTarget = () => { const m = location.hash.match(mark); return m ? { address: m[1], code: m[2] } : null }
function Code({ text }: { text: string }) {
  const { path, size } = useMemo(() => {
    const qr = qrcode(0, 'M')
    qr.addData(text)
    qr.make()
    const n = qr.getModuleCount()
    let path = ''
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) path += `M${x} ${y}h1v1h-1z`
    return { path, size: n }
  }, [text])
  return <svg className="padQr" viewBox={`-4 -4 ${size + 8} ${size + 8}`} role="img" aria-label="QR kód s odkazem na ovladač"><rect x="-4" y="-4" width={size + 8} height={size + 8} fill="white" /><path d={path} fill="#1c1a22" /></svg>
}
// The computer shows the code, the phone opens only the controller.
export function PadPhone({ link, connected, count, connect }: { link: CarLink, connected: boolean, count: number, connect: () => void }) {
  const [copied, copy] = useState(false)
  if (!connected) return <div className="padPhone"><div><h4>Ovladač v telefonu</h4><p>Telefon řídí skutečné auto. Nejdřív k němu připoj tento počítač, potom se tady ukáže QR kód pro telefon.</p><button className="primary" onClick={connect}>Připojit Raspberry Pi</button>
    <p>Simulaci řídíš přímo tady na obrazovce. V telefonu běží jen tehdy, když v něm projekt otevřeš.</p></div></div>
  if (!link.remoteCode || !link.address) return <div className="padPhone"><div><h4>Ovladač v telefonu</h4><p>{link.remoteCode ? 'Adresu auta v síti se nepodařilo zjistit. Připoj auto k Wi-Fi.' : <>Služba v Raspberry Pi je starší a ovladač v telefonu nezná. Stáhni do něj nový soubor <a href="./picar_service.py" download>picar_service.py</a> a spusť ho znovu.</>}</p></div></div>
  const url = location.origin + location.pathname + '#ovladac=' + link.address + ':' + link.port + '/' + link.remoteCode
  return <div className="padPhone"><Code text={url} /><div><h4>Ovladač v telefonu</h4>
    <ol><li>Připoj telefon ke stejné Wi-Fi jako auto.</li><li>Naskenuj kód fotoaparátem a stránku otevři v Chromu.</li><li>Povol přístup k místní síti a spusť program na autě.</li></ol>
    <p role="status">{count ? <b>{count === 1 ? 'Telefon je připojený.' : 'Připojené ovladače: ' + count}</b> : 'Zatím se žádný telefon nepřipojil.'}</p>
    <p>Kdo má tento odkaz, může auto řídit, dokud služba běží. Program změnit nemůže. Na iPhonu spojení nejspíš zablokuje prohlížeč.</p>
    <button onClick={() => { void navigator.clipboard?.writeText(url).then(() => copy(true)).catch(() => {}) }}>{copied ? 'Odkaz je zkopírovaný' : 'Zkopírovat odkaz'}</button></div></div>
}
// The page behind the code: a controller and nothing else.
export function RemoteApp({ target }: { target: { address: string, code: string } }) {
  const [status, setStatus] = useState('Odpojeno'), [running, run] = useState(false), [pad, setPad] = useState<Pad>({ items: [] }), [failure, fail] = useState(''), [opened, open] = useState(false), [test, look] = useState(false)
  const [full, setFull] = useFullScreen(), { snap } = useGamepad(), current = useRef(pad)
  current.current = pad
  const link = useMemo(() => new CarLink({
    status: setStatus, out: () => {}, exit: () => {}, shown: values => carSession.show(values), rested: () => padDriver.rest(),
    // The driver has to know the tiles before the values that belong to them.
    pad: data => { const next = readPad(data) || { items: [] }; current.current = next; padDriver.use(next, ''); setPad(next) },
    moved: values => padDriver.adopt(values),
    // The computer has sent the first values, the phone sends only what somebody moves on it.
    // A phone types no keys, those go only from the computer that started the program.
    running: on => { run(on); carSession.listen(on ? { remote: values => { if (link.ready) link.remote(values) } } : null, padDriver.begin(current.current).controls, true) },
  }), [])
  const connect = async () => { fail(''); try { carAddress(target.address); await link.wifi(target.address, target.code) } catch (e: any) { fail(link.refused && /Kód/.test(e.message) ? 'Kód už neplatí. Naskenuj na počítači nový QR kód.' : e.message) } }
  useEffect(() => { void connect(); const stops = [gamepads.watch(), gamepads.subscribe(() => padDriver.feed(gamepads.view.snap)), guardWindow()]; return () => { stops.forEach(f => f()); link.close() } }, [])
  useEffect(() => padDriver.use(pad, ''), [pad])
  // A short loss of the network heals by itself as long as somebody looks at the phone.
  useEffect(() => {
    if (!opened || status !== 'Odpojeno' || link.refused) return
    const timer = window.setTimeout(() => { if (!document.hidden) void connect() }, 2000)
    return () => window.clearTimeout(timer)
  }, [opened, status])
  const ready = status === 'Připojeno', typing = pad.items.some(i => isControl(i.type) && i.via)
  if (!opened) return <main className="padWelcome"><img src="./pie.png" alt="" /><h1>Ovladač auta</h1>
    <p role="status">{ready ? running ? 'Připojeno, program běží.' : 'Připojeno. Program spusť z počítače.' : status}</p>
    {failure && <p role="alert">⚠ {failure}{/iPhone|iPad/.test(navigator.userAgent) && ' Na iPhonu takové spojení blokuje prohlížeč, použij telefon s Androidem nebo aplikaci SunFounder Controller.'}</p>}
    {ready ? <><button className="primary" onClick={() => { open(true); setFull(true) }}>Řídit auto</button>{running && <button onClick={() => link.stop()}>Zastavit program v autě</button>}</> : <button className="primary" disabled={status === 'Připojuji…'} onClick={() => void connect()}>Zkusit znovu</button>}</main>
  return <main className="padPhonePage"><div className="padPanel full">
    <div className="padBar" role="toolbar" aria-label="Ovladač">
      {running && <button className="tool stop" aria-label="Zastavit auto" title="Zastavit program v autě" onClick={() => { padDriver.rest(); link.stop() }}><Icon name="stop" /></button>}
      <span className={'padState' + (ready ? '' : ' bad')} role="status">{!ready ? link.refused ? failure || 'Kód už neplatí. Naskenuj na počítači nový QR kód.' : 'Spojení vypadlo, připojuji znovu…' : running ? 'Řídíš skutečné auto' : 'Program neběží, spusť ho z počítače'}</span><div className="spacer" />
      <button className={'padChip' + (snap ? ' on' : '')} aria-expanded={test} aria-label={snap ? 'Gamepad ' + snap.name + ' je připojený, vyzkoušet' : 'Gamepad není připojený, jak na to'} onClick={() => look(!test)}><i /><Icon name="gamepad" /></button>
      {!full && <button className="tool" aria-label="Ovladač na celou obrazovku" onClick={() => setFull(true)}><Icon name="expand" /></button>}
      <button className="tool" aria-label="Zavřít ovladač" onClick={() => { padDriver.rest(); setFull(false); open(false) }}><Icon name="close" /></button></div>
    {test && <div className="padDrawer"><button className="padClose" aria-label="Zavřít" onClick={() => look(false)}><Icon name="close" /></button><GamepadTest pad={pad} /></div>}
    {typing && <div className="padMessage warn"><span>Prvky, které píšou klávesy nebo zastupují vývod, fungují jen z počítače.</span></div>}
    <div className="padWork"><div className="padStage"><Board pad={pad} className={running ? 'live' : ''} tile={i => <PlainTile key={i.id} real item={i} world={room} address={link.address || target.address.split(':')[0]} />} /></div></div>
  </div><GamepadNews open={() => look(true)} /></main>
}
const room = emptySetup().world
