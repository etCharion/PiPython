import { useState } from 'react'
import { carService, type CarLink } from './carLink'
import { PartsCheck } from './PartsCheck'
import { GuideLinks } from './wikiLinks'
const kept = () => { try { return localStorage.getItem('pipython:car') || '' } catch { return '' } }
const prepare = 'curl -fsSL https://etcharion.github.io/PiPython/priprav-auto.sh | bash'
const libraries: Record<string, string> = { ezblock: 'Knihovna auta: EzBlock', sunfounder: 'Knihovna auta: SunFounder' }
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
    {connected && link.version < carService && <p role="alert">⚠ V Raspberry Pi je starší služba. Nezná auto s EzBlockem a nemusí vypnout motory. Aktualizuj ji podle postupu níže a připoj se znovu.</p>}
    {connected && !link.simulated && link.library && <p>{libraries[link.library]}</p>}
    {connected ? <>
      <button className="primary" onClick={run}>Spustit na Raspberry Pi</button> <button onClick={save}>Uložit do Raspberry Pi</button> <button onClick={() => link.close()}>Odpojit</button>
      {/\bVilib\b/.test(code) && link.address && <p>Obraz kamery za běhu programu <a href={'http://' + link.address + ':9000/mjpg'} target="_blank" rel="noreferrer">otevři v nové kartě</a>.</p>}
    </> : <form onSubmit={e => { e.preventDefault(); void connect() }}>
      <div className="wikiFilters">{([['wifi', 'Wi-Fi'], ['bluetooth', 'Bluetooth']] as const).map(([id, label]) => <button type="button" key={id} aria-pressed={way === id} onClick={() => choose(id)}>{label}</button>)}</div>
      {way === 'wifi' ? <label>Adresa Raspberry Pi<input required value={address} placeholder="192.168.1.50" autoComplete="off" spellCheck={false} onChange={e => setAddress(e.target.value)} /></label>
        : <div><p>Bluetooth je jen záloha pro síť, která spojení blokuje. Na skutečném autě zatím nefungoval, spolehlivější je Wi-Fi.</p>
          <p>Na Raspberry Pi spusť <code>python3 picar_service.py --bluetooth</code> a teprve potom ho spáruj v nastavení počítače. Bylo-li spárované dřív, nejdřív ho odeber.</p></div>}
      <label>Kód z terminálu<input required value={secret} inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="off" placeholder="6 číslic" onChange={e => setSecret(e.target.value)} /></label>
      <button className="primary" disabled={busy}>{busy ? 'Připojuji…' : 'Připojit'}</button> {busy && <button type="button" onClick={() => link.close()}>Zrušit</button>}
      {failure && <p role="alert">⚠ {failure}</p>}
    </form>}
    {connected && <PartsCheck link={link} code={code} />}
    <GuideLinks code={code} whole />
    <h4>Příprava Raspberry Pi</h4>
    <p><b>Z počítače s Windows</b> stáhni <a href="./priprav-auto.cmd" download>pomocníka pro Windows</a> a spusť ho dvojklikem. Zeptá se na adresu a jméno, heslo zadáš přímo programu ssh. Potom službu nainstaluje nebo aktualizuje a spustí. Používej ho i příště, místo kroků v terminálu.</p>
    <p>Windows mohou před staženým souborem varovat. Zvol <b>Další informace</b> a <b>Přesto spustit</b>.</p>
    <p><b>Odjinud</b> se k Raspberry Pi přihlas přes ssh nebo monitor a v jeho terminálu spusť:</p>
    <pre><code>{prepare}</code></pre>
    <ol>
      <li>Vypíše se adresa a kód. Opiš je sem nahoru, prohlížeč se zeptá na přístup k místní síti a ty ho povol.</li>
      <li>Auto PiCar-X potřebuje knihovny. Stačí připravené přes <b>EzBlock</b>, jinak je nainstaluj podle <a href="https://docs.sunfounder.com/projects/picar-x-v20/en/latest/python/install_all_modules.html" target="_blank" rel="noreferrer">návodu SunFounder</a>. Samotné vývody GPIO nic dalšího nepotřebují.</li>
      <li>Projekty s umělou inteligencí potřebují klíč a knihovny SunFounder. Klíč nahraješ jednou v Nastavení v části Klíče pro AI.</li>
    </ol>
    <p>Auto před prvním spuštěním podlož. Po výpadku spojení služba program do několika sekund zastaví a vypne motory. Kdo zná kód, může v Raspberry Pi spustit cokoli, službu proto po práci ukonči.</p>
  </div>
}
