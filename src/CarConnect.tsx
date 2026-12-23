import { useState } from 'react'
import type { CarLink } from './carLink'
import { GuideLinks } from './wikiLinks'
const kept = () => { try { return localStorage.getItem('pipython:car') || '' } catch { return '' } }
export function CarConnect({ link, status, code, run, save }: { link: CarLink, status: string, code: string, run: () => void, save: () => void }) {
  const [address, setAddress] = useState(kept), [secret, setSecret] = useState(''), [failure, fail] = useState('')
  const [way, choose] = useState<'wifi' | 'bluetooth'>('wifi')
  const connected = status === 'Připojeno', busy = status === 'Připojuji…'
  async function connect() {
    fail('')
    try {
      if (way === 'wifi') await link.wifi(address, secret)
      else await link.bluetooth(secret)
      try { localStorage.setItem('pipython:car', address) } catch {}
    } catch (e: any) { if (e.name !== 'NotFoundError') fail(e.message) }
  }
  return <div className="carConnect">
    <p role="status">{status}{connected && link.simulated ? ' · zkušební režim bez součástek' : ''}</p>
    {connected ? <>
      <button className="primary" onClick={run}>Spustit na Raspberry Pi</button> <button onClick={save}>Uložit do Raspberry Pi</button> <button onClick={() => link.close()}>Odpojit</button>
      {/\bVilib\b/.test(code) && link.address && <p>Obraz kamery za běhu programu <a href={'http://' + link.address + ':9000/mjpg'} target="_blank" rel="noreferrer">otevři v nové kartě</a>.</p>}
    </> : <form onSubmit={e => { e.preventDefault(); void connect() }}>
      <div className="wikiFilters">{([['wifi', 'Wi-Fi'], ['bluetooth', 'Bluetooth']] as const).map(([id, label]) => <button type="button" key={id} aria-pressed={way === id} onClick={() => choose(id)}>{label}</button>)}</div>
      {way === 'wifi' ? <label>Adresa Raspberry Pi<input required value={address} placeholder="192.168.1.50" autoComplete="off" spellCheck={false} onChange={e => setAddress(e.target.value)} /></label>
        : <p>Nejdřív spáruj počítač s Raspberry Pi v nastavení Bluetooth.</p>}
      <label>Kód z terminálu<input required value={secret} inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="off" placeholder="6 číslic" onChange={e => setSecret(e.target.value)} /></label>
      <button className="primary" disabled={busy}>{busy ? 'Připojuji…' : 'Připojit'}</button> {busy && <button type="button" onClick={() => link.close()}>Zrušit</button>}
      {failure && <p role="alert">⚠ {failure}</p>}
    </form>}
    <GuideLinks code={code} whole />
    <h4>Příprava Raspberry Pi</h4>
    <ol>
      <li>Vývody GPIO ovládá knihovna gpiozero, v Raspberry Pi OS už je. Pro auto PiCar-X nainstaluj knihovny podle <a href="https://docs.sunfounder.com/projects/picar-x-v20/en/latest/python/install_all_modules.html" target="_blank" rel="noreferrer">návodu SunFounder</a>.</li>
      <li>V terminálu Raspberry Pi jednou spusť <code>sudo apt install python3-websockets python3-dbus python3-gi</code>.</li>
      <li>Stáhni <a href="./picar_service.py" download>picar_service.py</a> do Raspberry Pi a spusť <code>python3 picar_service.py{way === 'bluetooth' ? ' --bluetooth' : ''}</code>.</li>
      <li>Opiš sem adresu a kód. Prohlížeč se zeptá na přístup k místní síti, povol ho.</li>
      <li>Projekty s umělou inteligencí potřebují klíč. Nahraješ ho jednou v Nastavení v části Klíče pro AI.</li>
    </ol>
    <p>Auto před prvním spuštěním podlož. Po výpadku spojení se program sám zastaví. Kdo zná kód, může v Raspberry Pi spustit cokoli, službu proto po práci ukonči.</p>
  </div>
}
