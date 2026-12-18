import { useEffect, useRef, useState } from 'react'
import type { Account, Change, Cloud, Entry } from './cloud'
import { example, type Project } from './model'
import './cloud.css'

const enabled = Boolean(import.meta.env.VITE_FIREBASE_CONFIG ||
  (import.meta.env.DEV && import.meta.env.VITE_FIREBASE_EMULATORS==='1') ||
  /\.(web\.app|firebaseapp\.com)$/.test(location.hostname))
const tokenFromUrl = ()=>location.hash.match(/^#projekt=([a-f0-9]{32})$/)?.[1]
const blank = ()=>({id:String(crypto.randomUUID()),revision:0,share:'',description:'',tags:'',edits:0,detailsChanged:false})
const tagsOf = (s:string)=>s.split(',').map(t=>t.trim()).filter(Boolean)
const format = new Intl.DateTimeFormat('cs',{dateStyle:'short',timeStyle:'short'})
function explain(e:any) {
  if (!navigator.onLine) return 'Jsi offline. Změny si stáhni disketou.'
  if (e.code==='auth/popup-blocked') return 'Povol v prohlížeči vyskakovací okna pro přihlášení.'
  if (e.code==='auth/popup-closed-by-user') return 'Přihlášení bylo zrušeno.'
  if (e.code==='auth/unauthorized-domain') return 'Správce musí povolit doménu webu ve Firebase.'
  return e.code ? 'Firebase hlásí chybu ('+e.code+'). Zkus to znovu nebo stáhni projekt disketou.' : e.message
}

export function useCloud(p:Project, serialize:()=>string, parse:(source:string)=>Project,
  replace:(next:Project)=>boolean, dirty:React.RefObject<boolean>, show:()=>void) {
  const [api,setApi] = useState<Cloud>()
  const [account,setAccount] = useState<Account|null>(null)
  const [failure,error] = useState('')
  const [status,message] = useState('')
  const [pending,setPending] = useState(0)
  const [link,setLink] = useState(tokenFromUrl)
  const [refresh,bump] = useState(0)
  const [initial] = useState(()=>enabled ? blank() : null)
  const current = useRef(initial)
  const file = current.current
  const queue = useRef(Promise.resolve())
  const [,bumpForm] = useState(0)
  function reset(entry?:Entry) {
    if (!enabled) return
    current.current=entry ? {...blank(),...entry} : blank()
    error('')
    message('')
    bump(n=>n+1)
  }
  function edited() {
    if (current.current) current.current.edits++
    if (status) message('')
  }
  useEffect(()=>{
    if (!enabled) return
    const handle = ()=>{
      setLink(tokenFromUrl())
      if (tokenFromUrl()) show()
    }
    handle()
    window.addEventListener('hashchange',handle)
    let off:(()=>void)|undefined
    import('./cloud').then(m=>m.connect()).then(service=>{
      setApi(service)
      off=service.observe(user=>{setAccount(user); reset()})
    }).catch(()=>error('Firebase se nepodařilo připojit. Pokračuj bez účtu nebo obnov stránku.'))
    return ()=>{off?.(); window.removeEventListener('hashchange',handle)}
  },[])
  function dismiss() {
    history.replaceState(null,'',location.pathname+location.search)
    setLink(undefined)
  }
  async function perform(task:()=>Promise<unknown>) {
    error('')
    setPending(n=>n+1)
    try { await task() } catch(e) { error(explain(e)) }
    finally { setPending(n=>n-1) }
  }
  function save(action:Change='save',copy=false) {
    if (!api || !account || !file || file!==current.current) return
    const target = copy ? {...blank(),description:file.description,tags:file.tags} : file
    const {description,tags} = target
    const before = file.edits
    const source = serialize()
    const info = {name:p.name,description,tags}
    message('')
    setPending(n=>n+1)
    queue.current=queue.current.then(async()=>{
      const result = await api.change(account.uid,target.id,target.revision,action,info,source)
      Object.assign(target,result)
      if (current.current!==file) return
      error('')
      if (action==='delete') {
        reset()
        dirty.current=true
        message('Smazáno online. V editoru zůstala místní kopie.')
      } else {
        if (copy) current.current=target
        if (action!=='revoke' && file.edits===before) {
          target.detailsChanged=false
          dirty.current=false
          message('Uloženo')
        }
        bump(n=>n+1)
      }
    }).catch(e=>{if (file===current.current) error(explain(e))})
      .finally(()=>setPending(n=>n-1))
  }
  function change(field:'description'|'tags',value:string) {
    if (!file) return
    file[field]=value
    file.detailsChanged=true
    edited()
    dirty.current=true
    bumpForm(n=>n+1)
  }
  function load(source:string,entry?:Entry) {
    if (file!==current.current) return
    const next = parse(source)
    if (!entry) next.name=('Kopie · '+next.name).slice(0,150)
    if (replace(next)) {
      reset(entry)
      if (!entry) {dismiss(); dirty.current=true}
    }
  }
  return {enabled,api,account,failure,status,pending,link,file,refresh,reset,edited,save,
    change,perform,load,dismiss,logout:async()=>{
      if (replace(example(0))) await api?.logout()
    }}
}

type State = ReturnType<typeof useCloud>
export function CloudButton({state:s,show}:{state:State,show:()=>void}) {
  if (!s.enabled) return null
  return <button className={'cloudButton'+(s.failure?' cloudError':'')} onClick={show}
    title={s.failure || s.account?.email || 'Přihlášení přes Google'}>
    {s.account?'Moje projekty':'Přihlásit se'}
    <small aria-live="polite">{s.failure?'⚠ Chyba online':s.pending?'Probíhá přenos…':s.status==='Uloženo'?s.status:(s.account?'Online':'')}</small>
  </button>
}

export function CloudPanel({state:s,name,rename}:{state:State,name:string,rename:(v:string)=>void}) {
  const {account,api,file,link,pending} = s
  const [entries,setEntries] = useState<Entry[]>()
  const [query,search] = useState('')
  const [tag,filter] = useState('')
  const [sort,order] = useState('updated')
  const [listError,failed] = useState('')
  const [copied,mark] = useState('')
  const [retry,again] = useState(0)
  useEffect(()=>{
    if (!api || !account) return
    let stale=false
    failed('')
    api.list(account.uid).then(data=>{if(!stale) setEntries(data)})
      .catch(e=>{if(!stale) failed(explain(e))})
    return ()=>{stale=true}
  },[api,account,s.refresh,retry])
  const tags = [...new Set(entries?.flatMap(e=>tagsOf(e.tags)))].sort((a,b)=>a.localeCompare(b,'cs'))
  const results = entries?.filter(e=>(!tag || tagsOf(e.tags).includes(tag)) &&
    [e.name,e.description,e.tags].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a,b)=>sort==='name'?a.name.localeCompare(b.name,'cs'):sort==='created'?
      b.created.toMillis()-a.created.toMillis():b.updated.toMillis()-a.updated.toMillis())
  const url = location.origin+location.pathname+'#projekt='+file?.share
  return <div className="cloud">
    {s.failure && <p role="alert">{s.failure}</p>}
    {link && <aside>
      <strong>Sdílený projekt</strong>
      <p>Otevřeš vlastní kopii. Spouštěj jen kód od lidí, kterým důvěřuješ. Před spuštěním zkontroluj Python i zapojení.</p>
      {account && api && <button className="primary" disabled={!!pending}
        onClick={()=>s.perform(async()=>s.load(await api.shared(link)))}>Otevřít kopii</button>}
      <button onClick={s.dismiss}>Zahodit odkaz</button>
    </aside>}
    {!account || !api || !file ? <>
      <p>Po přihlášení se celý projekt automaticky uloží při spuštění simulace nebo přenosu na Pico. Do programu nepiš hesla.</p>
      <button className="primary" disabled={!api || !!pending} onClick={()=>s.perform(()=>api!.login())}>Přihlásit přes Google</button>
      <p>Bez účtu stačí zavřít toto okno. Práci si stáhni disketou.</p>
    </> : <>
      <div className="account">{account.email}<button disabled={!!pending} onClick={()=>s.perform(s.logout)}>Odhlásit se</button></div>
      <fieldset disabled={!!pending}>
        <label>Název projektu<input value={name} maxLength={150} onChange={e=>rename(e.target.value)}/></label>
        <label>Popis<textarea rows={2} maxLength={1500} value={file.description} onChange={e=>s.change('description',e.target.value)}/></label>
        <label>Štítky a klíčová slova oddělené čárkou<input placeholder="LED, 1. ročník, smyčky" maxLength={500}
          value={file.tags} onChange={e=>s.change('tags',e.target.value)}/></label>
        <p>Automaticky ukládáme při simulaci a přenosu na Pico. Úpravy mezi spuštěními ulož ručně.</p>
        <button className="primary" onClick={()=>s.save()}>Uložit online</button>
        {!!file.revision && <button onClick={()=>s.save('save',true)}>Uložit jako kopii</button>}
        <button onClick={()=>{
          if(confirm('Každý přihlášený s odkazem získá kopii včetně kódu a odložených bloků. Zkontroluj, že neobsahuje hesla ani osobní údaje. Vytvořit odkaz a zrušit případný předchozí?')) s.save('publish')
        }}>{file.share?'Nahradit odkaz':'Sdílet odkazem'}</button>
        {!!file.revision && <button className="danger" onClick={()=>{
          if(confirm('Smazat otevřený projekt z účtu včetně odkazu? V editoru zůstane místní kopie.')) s.save('delete')
        }}>Smazat</button>}
        {file.share && <aside>Odkaz předává verzi z okamžiku sdílení.
          <input readOnly aria-label="Odkaz na kopii" value={url} onFocus={e=>e.target.select()}/>
          <button onClick={()=>s.perform(async()=>{await navigator.clipboard.writeText(url); mark(url)})}>{copied===url?'Zkopírováno':'Kopírovat odkaz'}</button>
          <button onClick={()=>s.save('revoke')}>Zrušit odkaz</button>
        </aside>}
        <output>{pending?'Probíhá přenos…':s.status}</output>
      </fieldset>
      <div className="account"><strong>Knihovna projektů</strong><button onClick={()=>again(n=>n+1)}>Obnovit</button></div>
      <div className="filters">
        <input type="search" aria-label="Hledat projekty" placeholder="Hledat…" value={query} onChange={e=>search(e.target.value)}/>
        <select aria-label="Štítek" value={tag} onChange={e=>filter(e.target.value)}><option value="">Všechny štítky</option>
          {tags.map(t=><option key={t}>{t}</option>)}</select>
        <select aria-label="Řazení" value={sort} onChange={e=>order(e.target.value)}>
          <option value="updated">Naposledy změněné</option><option value="created">Nejnovější</option><option value="name">Název A–Ž</option>
        </select>
      </div>
      {listError ? <p role="alert">{listError}</p> : !results ? 'Načítám…' : !results.length ?
        entries?.length?'Nic neodpovídá výběru.':'Zatím nemáš uložený žádný projekt.' :
        results.map(e=><article key={e.id}>
          <button disabled={!!pending} onClick={()=>s.perform(async()=>{
            const data=await api.read(account.uid,e.id)
            s.load(data.source,data.entry)
          })}>Otevřít</button>
          <strong>{e.name}</strong> {file.id===e.id && '· otevřený'} {e.share && '· sdílený'}
          {e.description && <div>{e.description}</div>}
          {tagsOf(e.tags).map((t,i)=><span key={i}>{t}</span>)}
          <small>Vytvořeno {format.format(e.created.toDate())} · Změněno {format.format(e.updated.toDate())}</small>
        </article>)}
    </>}
  </div>
}
