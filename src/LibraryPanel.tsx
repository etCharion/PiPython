import { useRef, useState } from 'react'
import { fits, libraryText, makeItem, nameProblem, ownFunctions, parseLibrary, placeInCode, put, pythonName, renamed, rival, type Library, type LibraryItem, type Modules } from './library'
import { platformNames } from './platform'
import type { Project } from './model'

type Props = { library: Library, change: (next: Library) => boolean, project: Project, modules: Modules, keeping?: string, broken: boolean, download: (text: string) => void, insert?: (code: string) => void }
export function LibraryPanel({ library, change, project, modules, keeping, broken, download, insert }: Props) {
  const functions = broken ? [] : ownFunctions(project.code)
  const [source, choose] = useState(functions.some(f => f.name === keeping) ? keeping! : 'program')
  const suggested = (from: string) => from === 'program' ? pythonName(project.name) : from
  const [name, setName] = useState(() => suggested(source)), [category, setCategory] = useState('')
  const [message, tell] = useState<{ text: string, bad?: boolean }>()
  const file = useRef<HTMLInputElement>(null)
  const attempt = (fn: () => string | void) => {
    try { const text = fn(); tell(text ? { text } : undefined) } catch (e: any) { tell({ text: e.message, bad: true }) }
  }
  const store = (next: Library) => { if (!change(next)) throw Error('Změna se neuložila.') }
  const save = () => attempt(() => {
    if (broken) throw Error('Nejdřív oprav chyby v programu.')
    const item = makeItem(project.code, modules, source === 'program' ? 'program' : 'function', source, pythonName(name), category.trim())
    if (rival(library, item) && !confirm('V knihovně už je ' + item.name + '. Nahradit ho novou podobou?')) return
    store(put(library, item))
    const parts = item.needs.filter(n => n.kind !== 'import').flatMap(n => n.names)
    return 'Uloženo · ' + item.name + (parts.length ? '. Funkce si s sebou nese: ' + parts.join(', ') + '.' : '.')
  })
  const rename = (item: LibraryItem) => attempt(() => {
    const typed = prompt('Nový název', item.name)
    const next = typed == null ? '' : pythonName(typed)
    if (typed == null || next === item.name) return
    const problem = nameProblem(next, item.kind)
    if (problem) throw Error(problem)
    const changed = renamed(item, next)
    if (rival(library, changed)) throw Error('V knihovně už je ' + next + '. Zvol jiný název.')
    store(put(library, changed))
    return 'Přejmenováno na ' + next + '. Projekty, které položku už používají, si nechávají původní název.'
  })
  const move = (item: LibraryItem, to: string) => attempt(() => store({ ...library, items: library.items.map(x => x === item ? { ...x, category: to } : x) }))
  const remove = (item: LibraryItem) => {
    if (confirm('Smazat ' + item.name + ' z knihovny? Projekty, které ji už používají, fungují dál.')) attempt(() => store({ ...library, items: library.items.filter(x => x !== item) }))
  }
  const freeCategory = (text: string | null, old = '') => {
    const next = text?.trim().replace(/\s+/g, ' ').slice(0, 40)
    if (!next || next === old) return
    if (library.categories.includes(next)) throw Error('Kategorie ' + next + ' už existuje.')
    return next
  }
  const addCategory = () => attempt(() => {
    const next = freeCategory(prompt('Název kategorie'))
    if (next) { store({ ...library, categories: [...library.categories, next] }); setCategory(next) }
  })
  const renameCategory = (old: string) => attempt(() => {
    const next = freeCategory(prompt('Nový název kategorie', old), old)
    if (next) {
      store({ categories: library.categories.map(x => x === old ? next : x), items: library.items.map(x => x.category === old ? { ...x, category: next } : x) })
      if (category === old) setCategory(next)
    }
  })
  const removeCategory = (old: string) => attempt(() => {
    const inside = library.items.filter(x => x.category === old).length
    if (inside && !confirm('Smazat kategorii ' + old + '? Její položky zůstanou v knihovně bez kategorie.')) return
    store({ categories: library.categories.filter(x => x !== old), items: library.items.map(x => x.category === old ? { ...x, category: '' } : x) })
    if (category === old) setCategory('')
  })
  const read = async (chosen: File) => {
    try {
      const added = parseLibrary(await chosen.text())
      const same = added.items.filter(item => rival(library, item)).map(item => item.name)
      if (same.length && !confirm('Knihovna už obsahuje: ' + same.join(', ') + '. Nahradit je položkami ze souboru?')) return
      // Identifiers from a file could belong to another item here.
      const next = added.items.reduce((all, item) => put(all, { ...item, id: crypto.randomUUID() }), { ...library, categories: [...new Set([...library.categories, ...added.categories])] })
      attempt(() => { store(next); return 'Načteno položek: ' + added.items.length + '.' })
    } catch (e: any) { tell({ text: e instanceof SyntaxError ? 'Tohle není soubor s Mojí knihovnou.' : e.message, bad: true }) }
  }
  return <div className="libraryPanel">
    <p>Ulož si funkci nebo celý program a použij je v jiném projektu. V blocích je najdeš v nabídce Moje knihovna.</p>
    <form onSubmit={e => { e.preventDefault(); save() }}>
      <label>Co uložit<select aria-label="Co uložit" value={source} onChange={e => { choose(e.target.value); setName(suggested(e.target.value)) }}>
        <option value="program">Celý program</option>
        {functions.map(f => <option key={f.name} value={f.name}>Funkce {f.name}({f.args.join(', ')})</option>)}
      </select></label>
      <label>Název<input value={name} onChange={e => setName(e.target.value)} onBlur={() => setName(pythonName(name))} maxLength={60} required/></label>
      <label>Kategorie<select aria-label="Kategorie" value={category} onChange={e => setCategory(e.target.value)}>
        <option value="">Bez kategorie</option>
        {library.categories.map(c => <option key={c}>{c}</option>)}
      </select></label>
      <button className="primary">Uložit do knihovny</button>
    </form>
    <p>{source === 'program' ? 'Program se v jiném projektu naimportuje a spustí příkazem ' + (pythonName(name) || 'nazev') + '(). Když ho přetáhneš mezi funkce, vloží se jako funkce, kterou můžeš upravit.' : 'Funkce se do programu zkopíruje i se součástkami a proměnnými, které používá. Tam ji můžeš upravit.'}</p>
    {message && <p role="status" className={message.bad ? 'bad' : 'good'}>{message.text}</p>}
    <h3>Uložené položky</h3>
    {!library.items.length && <p>Knihovna je zatím prázdná.</p>}
    {['', ...library.categories].map(group => {
      const items = library.items.filter(x => x.category === group)
      if (!group && !items.length) return null
      return <section key={group} aria-label={group || 'Bez kategorie'}>
        <h4>{group || 'Bez kategorie'}{group && <span>
          <button onClick={() => renameCategory(group)} aria-label={'Přejmenovat kategorii ' + group}>Přejmenovat</button>
          <button onClick={() => removeCategory(group)} aria-label={'Smazat kategorii ' + group}>Smazat</button></span>}</h4>
        {items.map(item => <div key={item.id} className="libraryItem">
          <strong>{item.name}({item.args.join(', ')})</strong>
          <small>{item.kind === 'program' ? 'Program' : 'Funkce'} · {item.platform ? platformNames[item.platform] : 'obě desky'}</small>
          <select aria-label={'Kategorie položky ' + item.name} value={item.category} onChange={e => move(item, e.target.value)}>
            <option value="">Bez kategorie</option>
            {library.categories.map(c => <option key={c}>{c}</option>)}
          </select>
          {insert && fits(item) && !broken && <button aria-label={'Vložit ' + item.name} onClick={() => attempt(() => insert(placeInCode(item, project.code).code))}>Vložit</button>}
          <button aria-label={'Přejmenovat ' + item.name} onClick={() => rename(item)}>Přejmenovat</button>
          <button aria-label={'Smazat ' + item.name} onClick={() => remove(item)}>Smazat</button>
        </div>)}
        {!items.length && <p>Kategorie je prázdná.</p>}
      </section>
    })}
    <button onClick={addCategory}>+ Nová kategorie</button>
    <h3>Záloha</h3>
    <p>Knihovna je uložená jen v tomto prohlížeči. Na jiný počítač ji přeneseš souborem.</p>
    <button disabled={!library.items.length} onClick={() => download(libraryText(library))}>Stáhnout knihovnu</button>
    <button onClick={() => file.current?.click()}>Načíst ze souboru</button>
    <input hidden ref={file} type="file" accept=".json" aria-label="Soubor s knihovnou" onChange={e => { const chosen = e.target.files?.[0]; if (chosen) void read(chosen); e.target.value = '' }}/>
  </div>
}
