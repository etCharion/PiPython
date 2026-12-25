import { useEffect, useState } from 'react'
import { carService, type CarLink } from './carLink'
import { PartsCheck } from './PartsCheck'
import { GuideLinks } from './wikiLinks'
const kept = () => { try { return localStorage.getItem('pipython:car') || '' } catch { return '' } }
const prepare = 'curl -fsSL https://etcharion.github.io/PiPython/priprav-auto.sh | bash'
const libraries: Record<string, string> = { ezblock: 'Knihovna auta: EzBlock', sunfounder: 'Knihovna auta: SunFounder' }
export function CarConnect({ link, status, code, run, save, invite }: { link: CarLink, status: string, code: string, run: () => void, save: () => void, invite?: { address: string, code: string } | null }) {
  const [address, setAddress] = useState(() => invite?.address || kept()), [secret, setSecret] = useState(invite?.code || ''), [failure, fail] = useState('')
  const [way, choose] = useState<'wifi' | 'bluetooth'>('wifi')
  useEffect(() => { if (invite) { setAddress(invite.address); setSecret(invite.code); choose('wifi'); fail('') } }, [invite])
  const connected = status === 'Připojeno', busy = status === 'Připojuji…', renewing = status === 'Obnovuji spojení…'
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
    </> : renewing ? <p>Spojení vypadlo a aplikace ho sama obnovuje, kód znovu psát nemusíš. Program se po výpadku v autě zastavuje, potom ho spusť znovu. <button onClick={() => link.close()}>Zrušit</button></p> : <form onSubmit={e => { e.preventDefault(); void connect() }}>
      <div className="wikiFilters">{([['wifi', 'Wi-Fi'], ['bluetooth', 'Bluetooth']] as const).map(([id, label]) => <button type="button" key={id} aria-pressed={way === id} onClick={() => choose(id)}>{label}</button>)}</div>
      {way === 'wifi' ? <label>Adresa Raspberry Pi<input required value={address} placeholder="192.168.1.50" autoComplete="off" spellCheck={false} onChange={e => setAddress(e.target.value)} /></label>
        : <div><p>Bluetooth je jen záloha pro síť, která spojení blokuje. Na skutečném autě zatím nefungoval, spolehlivější je Wi-Fi.</p>
          <p>Na Raspberry Pi spusť <code>python3 picar_service.py --bluetooth</code> a teprve potom ho spáruj v nastavení počítače. Bylo-li spárované dřív, nejdřív ho odeber.</p></div>}
      <label>Kód z terminálu<input required value={secret} inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="off" placeholder="6 číslic" onChange={e => setSecret(e.target.value)} /></label>
      <button className="primary" disabled={busy}>{busy ? 'Připojuji…' : 'Připojit'}</button> {busy && <button type="button" onClick={() => link.close()}>Zrušit</button>}
      {failure && <p role="alert">⚠ {failure}</p>}
    </form>}
    {invite && !connected && !busy && !renewing && <p>Adresa a kód jsou vyplněné z odkazu, stačí kliknout na <b>Připojit</b>.</p>}
    {connected && <PartsCheck link={link} code={code} />}
    <GuideLinks code={code} whole />
    <h4>Příprava Raspberry Pi</h4>
    <p><b>Z počítače s Windows</b> stáhni <a href="./priprav-auto.cmd" download>pomocníka pro Windows</a> a spusť ho dvojklikem. Zeptá se na adresu a jméno, heslo zadáš přímo programu ssh. Potom službu nainstaluje nebo aktualizuje a spustí. Používej ho i příště, místo kroků v terminálu.</p>
    <p>Windows mohou před staženým souborem varovat. Zvol <b>Další informace</b> a <b>Přesto spustit</b>.</p>
    <p><b>Odjinud</b> se k Raspberry Pi přihlas přes ssh nebo monitor a v jeho terminálu spusť:</p>
    <pre><code>{prepare}</code></pre>
    <p><b>Příště</b> stačí v terminálu Raspberry Pi napsat <code>auto</code>, třeba přes ssh nebo Pi Connect. Novou verzi stáhne <code>auto aktualizuj</code>.</p>
    <ol>
      <li>Vypíše se adresa, kód a odkaz. Na odkaz klikni, nebo údaje opiš sem nahoru. Kód se ve Windows Terminalu zkopíruje i do schránky, stačí ho vložit. Prohlížeč se zeptá na přístup k místní síti a ty ho povol.</li>
      <li>Auto PiCar-X potřebuje knihovny. Pomocník pro Windows se zeptá, jestli je má nainstalovat, stačí to jednou. V terminálu místo <code>bash</code> na konci příkazu napiš <code>PIE_KNIHOVNY=1 bash</code>. Trvá to desítky minut. Samotné vývody GPIO nic dalšího nepotřebují.</li>
      <li>Projekty s umělou inteligencí potřebují klíč. Klíč nahraješ jednou v Nastavení v části Klíče pro AI.</li>
    </ol>
    <p>Auto před prvním spuštěním podlož. Po výpadku spojení služba program do několika sekund zastaví a vypne motory. Wi-Fi se potom připojí sama, program ne. Kdo zná kód, může v Raspberry Pi spustit cokoli, službu proto po práci ukonči.</p>
  </div>
}
