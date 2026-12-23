import { useState } from 'react'
import type { CarLink } from './carLink'
import { carParts, missingFor, missingParts } from './carParts'
const names = (list: { name: string }[]) => list.map(p => p.name).join(', ')
export function PartsCheck({ link, code }: { link: CarLink, code: string }) {
  const [state, tell] = useState(''), [, refresh] = useState(0)
  const found = link.found
  if (!found) return null
  const missing = missingParts(found), needed = missingFor(code, found), here = carParts.filter(p => found[p.id])
  async function check() {
    tell('Kontroluji…')
    try { await link.check(); tell('✓ Zkontrolováno'); refresh(n => n + 1) } catch (e: any) { tell('⚠ ' + e.message) }
  }
  return <section className="carParts" aria-label="Knihovny v Raspberry Pi">
    <h4>Knihovny v Raspberry Pi</h4>
    {needed.length > 0 && <p role="alert">⚠ Otevřenému projektu chybí: {names(needed)}.</p>}
    {missing.length ? <ul>{missing.map(p => <li key={p.id}><b>✗ {p.name}</b> · {p.use}. {p.fix}{p.code && <> <code>{p.code}</code></>}</li>)}</ul> : <p>✓ Nic nechybí.</p>}
    {here.length > 0 && missing.length > 0 && <p>✓ V pořádku: {names(here)}</p>}
    {link.library === 'ezblock' && missing.length > 0 && <p>Auto je připravené přes EzBlock. Knihovny auta se doinstalují na stejnou kartu, služba EzBlocku se přitom vypne a aplikace EzBlock Studio se k autu nepřipojí.</p>}
    <button type="button" onClick={() => void check()}>Zkontrolovat znovu</button> <span role="status">{state}</span>
  </section>
}
