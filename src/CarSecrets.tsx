import { useState } from 'react'
import type { CarLink } from './carLink'
import { changeSecrets, checkSecret, secretLabels } from './secretFile'
import { secretKeys } from './picar'
import { WikiLink } from './wikiLinks'
// The keys are sent only on request. After one upload they stay on the Raspberry Pi.
export function CarSecrets({ link, connected, code, connect }: { link: CarLink, connected: boolean, code: string, connect: () => void }) {
  const [name, choose] = useState(() => secretKeys.find(key => new RegExp('\\b' + key + '\\b').test(code)) || secretKeys[0])
  const [key, type] = useState(''), [busy, work] = useState(false), [note, tell] = useState(''), [failure, fail] = useState('')
  const [stored, know] = useState<string[]>()
  async function change(put: Record<string, string>, drop: string[], done: string) {
    fail(''); tell(''); work(true)
    try {
      know(await changeSecrets(link, put, drop))
      tell(done)
      type('')
    } catch (e: any) { fail(e.message) } finally { work(false) }
  }
  function send() {
    try { void change({ [name]: checkSecret(key) }, [], '✓ Klíč je v Raspberry Pi. Zůstane tam i po vypnutí.') }
    catch (e: any) { tell(''); fail(e.message) }
  }
  return <section className="carConnect carSecrets" aria-label="Klíče pro AI">
    <h3>Klíče pro AI</h3>
    <p>Klíč nahraješ do Raspberry Pi jednou, potom ho používají všechny programy. Aplikace ho neukládá do projektu ani do účtu. Simulace ho nepotřebuje. <WikiLink id="n:klic" label="Kde klíč získat" /></p>
    {!connected ? <button className="primary" onClick={connect}>Připojit Raspberry Pi</button> : <form autoComplete="off" onSubmit={e => { e.preventDefault(); send() }}>
      <label>Služba<select value={name} disabled={busy} onChange={e => choose(e.target.value)}>{secretKeys.map(id => <option key={id} value={id}>{secretLabels[id]} · {id}</option>)}</select></label>
      {/* A plain field drawn with dots, so that the browser does not offer to remember a shared key. */}
      <label>Klíč<input className="secretField" type="text" value={key} disabled={busy} autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder="Vlož klíč ze stránky služby" onChange={e => type(e.target.value)} /></label>
      <fieldset><legend>Přenos klíče</legend>
        <label><input type="radio" name="transfer" defaultChecked /> Nešifrovaně <small>Funguje s každým Raspberry Pi. Klíč by mohl zachytit někdo ve stejné síti, použij proto důvěryhodnou Wi-Fi.</small></label>
        <label><input type="radio" name="transfer" disabled /> Šifrovaně <small>Připravujeme. Bude potřebovat úpravu Raspberry Pi.</small></label>
      </fieldset>
      <button className="primary" disabled={busy || !key.trim()}>{busy ? 'Pracuji…' : 'Uložit do Raspberry Pi'}</button> <button type="button" disabled={busy} onClick={() => void change({}, [], '')}>Zjistit uložené klíče</button>
    </form>}
    {note && <p role="status">{note}</p>}
    {failure && <p role="alert">⚠ {failure}</p>}
    {connected && stored && (stored.length ? <ul>{stored.map(id => <li key={id}>✓ {secretLabels[id]} <button type="button" disabled={busy} aria-label={'Smazat klíč ' + secretLabels[id]}
      onClick={() => { if (confirm('Smazat z Raspberry Pi klíč pro ' + secretLabels[id] + '? Programy, které ho používají, přestanou fungovat.')) void change({}, [id], 'Klíč je smazaný.') }}>Smazat</button></li>)}</ul>
      : <p>V Raspberry Pi zatím žádný klíč není.</p>)}
  </section>
}
