import { useEffect, useRef, useState } from 'react'
import type { Account, Change, Cloud, Entry } from './cloud'
import { example, kinds, type Project } from './model'
import {onCar,platform,platformNames,platformOf} from './platform'
import {carChoices,carExample} from './carProjects'
import {isSample} from './lesson'
import {partFits} from './piBoard'
import { choices, Difficulty, partTypes, byName, partIds, partLabels } from './ProjectChoices'
import './cloud.css'

const enabled = Boolean(import.meta.env.VITE_FIREBASE_CONFIG ||
  (import.meta.env.DEV && import.meta.env.VITE_FIREBASE_EMULATORS==='1') ||
  /\.(web\.app|firebaseapp\.com)$/.test(location.hostname))
const tokenFromUrl = ()=>location.hash.match(/^#projekt=([a-f0-9]{32})$/)?.[1]
const blank = ()=>({id:String(crypto.randomUUID()),revision:0,share:'',description:'',tags:'',edits:0,detailsChanged:false,ask:false,declined:false})
const emptyProject = ()=>onCar()?carExample():example(6)
const tagsOf = (s:string)=>s.split(',').map(t=>t.trim()).filter(Boolean)
const format = new Intl.DateTimeFormat('cs',{dateStyle:'short',timeStyle:'short'})
// Older records do not name their part. It is read from the project once per visit.
const indexed=new Map<string,Pick<Entry,'parts'|'platform'>>()
const unchanged='Účet zůstal beze změny.'
// The chosen tags stay in the browser, separately for each part of the app.
const tagsKey='pipython:tags'
function keptTags():Record<string,string[]> {
  try{
    const kept=JSON.parse(localStorage.getItem(tagsKey)||'{}')
    return Object.fromEntries(Object.entries(kept||{}).filter(([,v])=>Array.isArray(v))) as Record<string,string[]>
  }catch{return {}}
}
function TagPicker({tags,picked,pick}:{tags:string[],picked:string[],pick:(v:string[])=>void}){
  const [open,show]=useState(false)
  const box=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(!open)return
    // The list opens low in the window, the window scrolls so that it is seen.
    box.current?.lastElementChild?.scrollIntoView({block:'nearest'})
    const outside=(e:PointerEvent)=>{if(!box.current?.contains(e.target as Node))show(false)}
    document.addEventListener('pointerdown',outside)
    return ()=>document.removeEventListener('pointerdown',outside)
  },[open])
  return <div className="tagPicker" ref={box} onKeyDown={e=>{
    if(e.key!=='Escape'||!open)return
    e.stopPropagation()
    show(false)
    box.current?.querySelector('button')?.focus()
  }}>
    <span id="tagPickerName">Štítky</span>
    <button id="tagPickerButton" aria-labelledby="tagPickerName tagPickerButton" aria-expanded={open}
      title={picked.join(', ')} onClick={()=>show(!open)}>{picked.join(', ')||'Všechny'}</button>
    {open && <div role="group" aria-label="Výběr štítků">
      <small>Zobrazí projekty s kterýmkoli zaškrtnutým štítkem.</small>
      <button disabled={!picked.length} onClick={()=>pick([])}>Zrušit výběr</button>
      {tags.map(t=><label key={t}><input type="checkbox" checked={picked.includes(t)}
        onChange={e=>pick(e.target.checked?[...picked,t]:picked.filter(v=>v!==t))}/>{t}</label>)}
    </div>}
  </div>
}
function askName(message:string,value:string,taken?:string) {
  for(;;){
    const name=prompt(message,value)?.trim()
    if(!name) return ''
    if(name.length>150) alert('Název může mít nejvýše 150 znaků.')
    else if(name===taken) alert('Takhle se jmenuje výukový projekt. Zvol jiný název.')
    else return name
    value=name
  }
}
function explain(e:any) {
  if (!navigator.onLine) return 'Jsi offline. Změny si stáhni přes nabídku Projekt.'
  if (e.code==='auth/popup-blocked') return 'Povol v prohlížeči vyskakovací okna pro přihlášení.'
  if (e.code==='auth/popup-closed-by-user') return 'Přihlášení bylo zrušeno.'
  if (e.code==='auth/unauthorized-domain') return 'Správce musí povolit doménu webu ve Firebase.'
  return e.code ? 'Firebase hlásí chybu ('+e.code+'). Zkus to znovu nebo stáhni projekt přes nabídku Projekt.' : e.message
}

export function useCloud(p:Project, serialize:(name?:string)=>string, parse:(source:string)=>Project,
  replace:(next:Project)=>boolean, dirty:React.RefObject<boolean>, show:(title?:string)=>void, rename:(name:string)=>void) {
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
      off=service.observe(user=>{setAccount(user); reset()
        if (user && current.current) {
          current.current.ask=true
          show('Jak chceš pokračovat?')
        }})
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
  // A sample is never saved under its own name, the work continues in a new project.
  function claim() {
    if (file?.revision || !isSample(p)) return p.name
    const name=askName('Výukový projekt zůstane beze změny. Tvoje práce se uloží do nového projektu.\n\nNázev nového projektu:',
      ('Můj projekt · '+p.name).slice(0,150),p.name)
    if(name) rename(name)
    return name
  }
  // Running a sample must not depend on saving it. The offer comes once, only for changed work.
  function autosave() {
    if (!account || !file || file.revision || !isSample(p)) return save()
    // A browser dialog would end the full screen.
    if (dirty.current && !file.declined && !document.fullscreenElement) file.declined=!save()
    return true
  }
  function save(action:Change='save',copy=false,title=p.name,color=p.color) {
    if (!account) return true
    if (!api || !file || file!==current.current) return false
    let name=title
    const sample=!file.revision && isSample(p)
    if ((file.ask || sample) && (action==='save'||action==='publish')) {
      const answer=sample ? claim() : askName('Název projektu pro uložení online',name)
      if (!answer) return false
      name=answer
      if (!sample) rename(name)
      file.ask=false
    }
    const target = copy ? {...blank(),description:file.description,tags:file.tags} : file
    const {description,tags} = target
    const before = file.edits
    const source = color===p.color?serialize(name):JSON.stringify({...JSON.parse(serialize(name)),color})
    const info = {name,description,tags,...(color?{color}:{})}
    message('')
    setPending(n=>n+1)
    queue.current=queue.current.then(async()=>{
      const result = await api.change(account.uid,target.id,target.revision,action,info,source)
      const first=!target.revision
      Object.assign(target,result)
      if (current.current!==file) return
      error('')
      if (action==='delete') {
        reset()
        dirty.current=true
        message('Smazáno online. V editoru zůstala místní kopie.')
      } else {
        if (copy) current.current=target
        if (first) void perform(()=>api.remember(account.uid,target.id))
        if (action!=='revoke' && file.edits===before) {
          target.detailsChanged=false
          dirty.current=false
          message('Uloženo')
        }
        bump(n=>n+1)
      }
    }).catch(e=>{if (file===current.current) error(explain(e))})
      .finally(()=>setPending(n=>n-1))
    return name || true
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
      if (entry && account && api) void perform(()=>api.remember(account.uid,entry.id))
      if (!entry) {dismiss(); dirty.current=true}
    }
  }
  const newFile=useRef<typeof file>(null)
  useEffect(()=>{
    if(file && file===newFile.current) {
      newFile.current=null
      save()
    }
  },[file])
  function create(){if(account)show("Nový projekt");else start()}
  function start(title?:string,color?:string) {
    const next=emptyProject()
    if(account) {
      const name=title?.trim()
      if (!name) return
      if(name.length>150) return alert('Název může mít nejvýše 150 znaků.')
      next.name=name
      next.color=color
    }
    if(replace(next) && account) {
      dirty.current=true
      newFile.current=current.current
    }
  }
  async function copyShared(token:string) {
    if(!api || !account) return
    const project=parse(await api.shared(token))
    project.name=('Kopie · '+project.name).slice(0,150)
    await api.change(account.uid,crypto.randomUUID(),0,'save',{name:project.name,description:'',tags:'',...(project.color?{color:project.color}:{})},JSON.stringify(project))
    bump(n=>n+1)
  }
  // The previous account stays signed in until the new sign-in succeeds. Unsaved work stays in the editor.
  async function switchAccount() {
    if (!api || !account) return
    message('')
    let uid=account.uid
    try { uid=(await api.login()).user.uid }
    catch(e:any) {
      if (!['auth/popup-closed-by-user','auth/cancelled-popup-request'].includes(e.code)) throw e
    }
    if (uid===account.uid) return message(unchanged)
    if (!dirty.current) replace(emptyProject())
    if (current.current) current.current.ask=true
    show('Jak chceš pokračovat?')
  }
  // An empty desk has nothing to keep after signing in.
  const work=dirty.current || !!p.code.trim() || !!p.circuit.parts.length || !!p.circuit.wires.length
  return {work,message,create,start,copyShared,switchAccount,show,refreshList:()=>bump(n=>n+1),enabled,api,account,failure,status,pending,link,file,refresh,reset,edited,save,claim,autosave,
    change,perform,load,dismiss,logout:async()=>{
      if (replace(emptyProject())) await api?.logout()
    }}
}

type State = ReturnType<typeof useCloud>
export type CloudState = State

export function CloudButton({state:s}:{state:State}) {
  if (!s.enabled) return null
  return <button className={'cloudButton'+(s.failure?' cloudError':'')} disabled={!s.api || (!s.account && !!s.pending)}
    onClick={()=>s.account?s.show('Účet'):s.perform(()=>s.api!.login())}
    title={s.failure || s.account?.email || 'Přihlášení přes Google'}>
    {s.account?<span>{s.account.name}</span>:<>
      <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24">
        <path fill="#4285F4" d="M22.6 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.94a5.08 5.08 0 0 1-2.2 3.34v2.76h3.56c2.09-1.92 3.3-4.75 3.3-8.11"/>
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.3-2.64l-3.56-2.76c-.99.66-2.25 1.05-3.74 1.05-2.86 0-5.29-1.93-6.16-4.53H2.16v2.84A11 11 0 0 0 12 23"/>
        <path fill="#FBBC05" d="M5.84 14.12a6.6 6.6 0 0 1 0-4.24V7.04H2.16a11 11 0 0 0 0 9.92z"/>
        <path fill="#EA4335" d="M12 5.35c1.62 0 3.07.56 4.21 1.65l3.15-3.15A11 11 0 0 0 2.16 7.04l3.68 2.84A6.52 6.52 0 0 1 12 5.35"/>
      </svg>Přihlásit se</>}
    <small aria-live="polite">{s.failure?'⚠ Chyba online':s.pending?'Probíhá přenos…':s.status==='Uloženo'?s.status:''}</small>
  </button>
}

export const projectColors=['#ffffff','#fce5ea','#e2f5ee','#e3efff','#efe7fc','#f9e6d9','#e8edf1']
function Colors({color,recolor}:{color?:string,recolor:(v:string)=>void}){
  return (<div className="projectColors" role="group" aria-label="Barva projektu">
          Barva projektu
          {projectColors.map((v,i)=><button key={v} title={['Bílá','Růžová','Zelená','Modrá','Fialová','Broskvová','Šedá'][i]}
            aria-pressed={(color||projectColors[0])===v} style={{background:v}} onClick={()=>recolor(v)}/>)}
        </div>)
}
type Props={color?:string,recolor:(color:string)=>void,state:State,name:string,rename:(v:string)=>void,dialog:string,
  downloadProject:()=>void,python:()=>void,library:()=>void,upload:()=>void,onOpen:(p:Project)=>void}
type Bookmark=Awaited<ReturnType<Cloud['inbox']>>[number]
export function CloudPanel({color,recolor,state:s,name,rename,dialog,downloadProject,python,library,upload,onOpen}:Props) {
  const {account,api,file,link,pending}=s
  const [title,setTitle]=useState(''), [tint,setTint]=useState(projectColors[0])
  const [entries,setEntries]=useState<Entry[]>()
  const [inbox,setInbox]=useState<Bookmark[]>([])
  const [last,setLast]=useState<string>()
  const [listError,failed]=useState('')
  const [tab,select]=useState('Vše')
  const [query,search]=useState('')
  const [kept,keep]=useState(keptTags)
  function filter(chosen:string[]) {
    const next={...kept,[platform()]:chosen}
    keep(next)
    try{localStorage.setItem(tagsKey,JSON.stringify(next))}catch{}
  }
  const [part,setPart]=useState('')
  const [sort,order]=useState(account?'updated':'difficulty')
  const [editing,edit]=useState<Entry>()
  const [copied,mark]=useState('')
  const welcome=dialog==='Jak chceš pokračovat?'
  useEffect(()=>{
    if (!api || !account || dialog==='Účet'||dialog==='Nový projekt') return
    let stale=false
    failed('')
    const fail=(e:unknown)=>{if(!stale) failed(explain(e))}
    api.list(account.uid).then(async data=>{
      if(stale)return
      const known=data.map(e=>({...e,...indexed.get(e.id+e.revision)}))
      setEntries(known)
      // Older project headers have no part index and no platform until their next save.
      for(const entry of known){
        if(stale)return
        if(entry.parts&&entry.platform)continue
        try{
          const project=JSON.parse((await api.read(account.uid,entry.id)).source)
          const found={parts:partIds(project),platform:platformOf(project)}
          indexed.set(entry.id+entry.revision,found)
          if(!stale)setEntries(list=>list?.map(e=>e.id===entry.id?{...e,...found}:e))
        }catch(e){fail(e)}
      }
    }).catch(fail)
    if(welcome) api.last(account.uid).then(id=>{if(!stale)setLast(id||'')}).catch(e=>{if(!stale)setLast('');fail(e)})
    else api.inbox(account.uid).then(async data=>{
      if(stale)return
      const known=data.map(e=>({...e,...indexed.get(e.id)}))
      setInbox(known)
      for(const entry of known){
        if(stale)return
        if(entry.platform)continue
        // A revoked link stays in both parts, so it can be removed from either.
        try{
          const found={platform:platformOf(JSON.parse(await api.shared(entry.id)))}
          indexed.set(entry.id,found)
          if(!stale)setInbox(list=>list.map(e=>e.id===entry.id?{...e,...found}:e))
        }catch{}
      }
    }).catch(fail)
    return ()=>{stale=true}
  },[api,account,s.refresh,dialog,welcome])
  function open(id:string) {
    if(api && account) void s.perform(async()=>{
      const data=await api.read(account.uid,id)
      s.load(data.source,data.entry)
    })
  }
  function receive(token:string,copy:boolean) {
    if(api && account) void s.perform(async()=>{
      const source=await api.shared(token)
      if(token===link) {
        const project=JSON.parse(source), home=platformOf(project)
        await api.bookmark(account.uid,token,String(project.name).slice(0,150),home)
        s.dismiss()
        s.refreshList()
        if(!copy) s.message(home===platform()?'':'Projekt je mezi sdílenými v části '+platformNames[home]+'. Přepneš ji v Nastavení.')
      }
      if(copy) s.load(source)
      else {s.show();select('Sdílené')}
    })
  }
  function manage(e:Entry,action:'edit'|'delete'|'copy') {
    if(!api || !account || !file) return
    if(action==='delete' && !confirm('Smazat projekt „'+e.name+'“ včetně odkazu?')) return
    if(e.id===file.id && action==='delete') {s.save('delete');return}
    if(e.id===file.id && action==='edit') {
      rename(e.name)
      recolor(e.color||projectColors[0])
      s.change('description',e.description)
      s.change('tags',e.tags)
      edit(undefined)
      s.save('save',false,e.name,e.color)
      return
    }
    void s.perform(async()=>{
      if(action==='delete') await api.change(account.uid,e.id,e.revision,'delete',e,'')
      else {
        const copy=action==='copy'
        const {source}=await api.read(account.uid,e.id)
        const title=copy?('Kopie · '+e.name).slice(0,150):e.name
        await api.change(account.uid,copy?crypto.randomUUID():e.id,copy?0:e.revision,'save',
          {name:title,description:e.description,tags:e.tags,...(e.color?{color:e.color}:{})},JSON.stringify({...JSON.parse(source),name:title,color:e.color}))
      }
      edit(undefined)
      s.refreshList()
    })
  }
  const alert=s.failure || listError
  const warning=alert && <p role="alert">{alert}</p>
  if(dialog==='Nový projekt')return <div className="cloud">
    <label>Název nového projektu<input autoFocus maxLength={150} value={title} onChange={e=>setTitle(e.target.value)}/></label>
    <Colors color={tint} recolor={setTint}/>
    <button className="primary" disabled={!title.trim()} onClick={()=>s.start(title,tint)}>Vytvořit projekt</button>
  </div>
  if(dialog==='Účet') return <div className="cloud">{warning}<p>{account?.email}</p>
    <button disabled={!!pending} onClick={()=>s.perform(s.switchAccount)}>Přepnout účet</button>{' '}
    <button disabled={!!pending} onClick={()=>s.perform(s.logout)}>Odhlásit se</button>
    <p>Při přepnutí vybereš jiný účet Google. Neuložená práce zůstane v editoru.</p>
    {s.status===unchanged&&<output>{s.status}</output>}</div>
  // The last opened project comes first, the others in the order in which they were worked on.
  const byWork=[...(entries||[])].sort((a,b)=>b.updated.toMillis()-a.updated.toMillis())
  const recent=last===undefined?undefined:byWork.find(e=>e.id===last)||byWork[0]
  const older=recent?byWork.filter(e=>e!==recent):[]
  const about=(e:Entry)=>(platformOf(e)===platform()?'':platformNames[platformOf(e)]+' · ')+format.format(e.updated.toDate())
  const shared=link && <aside>
    <strong>Sdílený projekt</strong>
    <p>Spouštěj jen důvěryhodný kód. Před spuštěním zkontroluj Python i zapojení.</p>
    {account?<><button className="primary" disabled={!!pending} onClick={()=>receive(link,true)}>Otevřít kopii</button>
      <button disabled={!!pending} onClick={()=>receive(link,false)}>Přidat do sdílených</button></>:
      <CloudButton state={s}/>}
    <button onClick={s.dismiss}>Zahodit odkaz</button>
  </aside>
  if(welcome) return <div className="cloud welcome">{warning}{shared}
    {recent?<button className="primary" disabled={!!pending} onClick={()=>open(recent.id)}>Pokračovat v projektu {recent.name}<small>{about(recent)}</small></button>:
      !alert && (!entries||last===undefined) && <button className="primary" disabled>Hledám poslední projekt…</button>}
    {s.work && <><button onClick={()=>s.show('')}>Ponechat rozdělanou práci</button>
      <p>Na ploše zůstane {name}. Název potvrdíš při prvním uložení nebo spuštění.</p></>}
    <button onClick={s.create}>Nový projekt</button>
    {!!older.length && <section aria-labelledby="olderProjects"><h3 id="olderProjects">Starší projekty</h3>
      <div className="olderProjects">{older.map(e=><button key={e.id} disabled={!!pending} style={{background:e.color}} onClick={()=>open(e.id)}>{e.name}<small>{about(e)}</small></button>)}</div>
    </section>}
  </div>
  // Each part of the app has its own library.
  const mine=(entries||[]).filter(e=>platformOf(e)===platform())
  const links=inbox.filter(e=>!e.platform||e.platform===platform())
  const url=location.origin+location.pathname+'#projekt='+file?.share
  const matches=(...fields:string[])=>fields.join(' ').toLowerCase().includes(query.trim().toLowerCase())
  const manual=(tags:string)=>tagsOf(tags).filter(t=>!partTypes.some(id=>byName(kinds[id][0],t)===0))
  const samples=onCar()?carChoices:choices
  const tags=[...new Set([...samples.flatMap(c=>c.tags),...mine.flatMap(e=>manual(e.tags))])].sort(byName)
  // A remembered tag which is not offered now must not hide everything.
  const picked=(kept[platform()]||[]).filter(t=>tags.includes(t))
  const tagged=(list:string[])=>!picked.length||picked.some(t=>list.includes(t))
  const own=account && (tab==='Vše'||tab==='Vlastní')
  // Received links have no tags, their own tab shows them whatever is chosen.
  const received=account && (tab==='Sdílené'||(tab==='Vše' && !part && !picked.length))
  const examples=tab==='Vše'||tab==='Ukázkové'
  // The form takes the place of the card, so it is clear which project it belongs to.
  const form=(e:Entry)=><fieldset key={e.id} className="cardForm" disabled={!!pending} style={{background:e.color||'#e3efff'}}>
    <label>Upravit název<input autoFocus value={e.name} maxLength={150} onChange={v=>edit({...e,name:v.target.value})}/></label>
    <Colors color={e.color} recolor={v=>edit({...e,color:v})}/>
    <label>Upravit popis<textarea rows={2} value={e.description} maxLength={1500} onChange={v=>edit({...e,description:v.target.value})}/></label>
    <label>Upravit štítky<input value={e.tags} maxLength={500} onChange={v=>edit({...e,tags:v.target.value})}/></label>
    <div><button className="primary" disabled={!e.name.trim()} onClick={()=>manage(e,'edit')}>Uložit změny</button>
      <button onClick={()=>edit(undefined)}>Zrušit</button></div>
  </fieldset>
  const cards=[
    ...(own?mine:[]).filter(e=>tagged(manual(e.tags))&&
      (!part||(part==='none'?e.parts?.length===0:e.parts?.includes(part)))&&
      matches(e.name,e.description,e.tags,...partLabels(e.parts||[]))).map(e=>({
      name:e.name,updated:e.updated.toMillis(),created:e.created.toMillis(),tags:manual(e.tags),
      view:editing?.id===e.id?form(editing):<article className="ownProject" key={e.id} style={{background:e.color||"#e3efff"}}>
        <button className="tile" disabled={!!pending} onClick={()=>open(e.id)}>
          <strong className="exampleTitle">{e.name}</strong>{e.description && <small>{e.description}</small>}<small className="updated">{file?.id===e.id?'Otevřený · ':''}{e.share?'Sdílíš · ':''}{format.format(e.updated.toDate())}</small>
          <div>{[...manual(e.tags),...partLabels(e.parts||[])].map((t,i)=><span key={i}>{t}</span>)}</div>
        </button>
        <div className="actions">
          <button aria-label={'Upravit '+e.name} title="Upravit název, popis a štítky" onClick={()=>edit(file?.id===e.id?{...e,name,color,tags:file.tags,description:file.description}:e)}>✎</button>
          <button disabled={!!pending} onClick={()=>manage(e,'copy')}>Duplikovat</button>
          <button disabled={!!pending} className="danger" onClick={()=>manage(e,'delete')}>Smazat</button>
        </div>
      </article>
    })),
    ...(received?links:[]).filter(e=>matches(e.name)).map(e=>({
      name:e.name,updated:e.updated.toMillis(),created:e.updated.toMillis(),tags:[] as string[],
      view:<article key={e.id} className="received">
        <button className="tile" disabled={!!pending} onClick={()=>receive(e.id,true)}><strong>{e.name}</strong><small>Sdíleno se mnou</small></button>
        <div className="actions"><button disabled={!!pending} onClick={()=>s.perform(async()=>{
          await s.copyShared(e.id)
          select('Vlastní')
          // The copy has no tags, a chosen one would hide it.
          filter([])
          search('')
          order('updated')
        })}>Kopírovat do vlastních</button>
        <button disabled={!!pending} onClick={()=>s.perform(async()=>{await api!.remove(account!.uid,e.id);s.refreshList()})}>Odebrat</button></div>
      </article>
    })),
    ...(examples?samples:[]).filter(c=>tagged(c.tags) && matches(c.name,c.goal,...c.tags,...partLabels(c.parts)) &&
      (part==='none'?!c.parts.length:!part||c.parts.includes(part))).map(c=>({
      name:c.name,updated:0,created:0,tags:c.tags,
      view:<button className="tile lesson" key={c.index} aria-label={c.name} onClick={()=>onOpen((onCar()?carExample:example)(c.index))}>
        <strong className="exampleTitle">{c.name}</strong><Difficulty program={c.program} wiring={c.wiring}/><small>{c.goal}</small>
        <div>{[...c.tags.slice(1),...partLabels(c.parts)].map(t=><span key={t}>{t}</span>)}</div>
      </button>
    }))
  ].sort((a,b)=>sort==='name'?byName(a.name,b.name):sort==='tags'?byName(a.tags.join(),b.tags.join()):
    sort==='created'?b.created-a.created:sort==='updated'?b.updated-a.updated:0)
  return <section className="cloud">
    {warning}{shared}
    <section className="openProject" aria-label="Otevřený projekt" style={{background:color&&color!==projectColors[0]?color:undefined}}>
      <img className="photo" src="./pie.jpg" width={1408} height={768} alt="Malinový koláč s deskou Raspberry Pi Pico uprostřed"/>
      <div className="currentTitle"><small>Otevřený projekt</small><strong>{name}</strong>
        <output>{pending?'Probíhá přenos…':s.status||(account?'Při spuštění se projekt uloží online. Do kódu nepiš hesla.':'Bez účtu si před zavřením stáhni celý projekt včetně zapojení.')}</output>
        <details><summary>Upravit název{account?', barvu, popis a štítky':' a barvu'}</summary>
          <label>Název projektu<input value={name} maxLength={150} onChange={e=>rename(e.target.value)}/></label>
          <Colors color={color} recolor={recolor}/>
          {account && file && <>
            <label>Popis<textarea rows={2} maxLength={1500} value={file.description} onChange={e=>s.change('description',e.target.value)}/></label>
            <label>Štítky oddělené čárkou · součástky se doplní automaticky<input placeholder="1. ročník, smyčky" maxLength={500} value={file.tags} onChange={e=>s.change('tags',e.target.value)}/></label>
          </>}
        </details>
      </div>
      <div className="openActions">
        {account && file && <>
          <button className="primary" disabled={!!pending} onClick={()=>s.save()}>Uložit online</button>
          {!!file.revision && <button disabled={!!pending} onClick={()=>s.save('save',true)}>Uložit jako kopii</button>}
          <button disabled={!!pending} onClick={()=>{
            if(confirm('Každý přihlášený s odkazem získá kopii včetně odložených bloků. Zkontroluj hesla a osobní údaje. Vytvořit odkaz a zrušit případný předchozí?')) s.save('publish')
          }}>{file.share?'Nahradit odkaz':'Sdílet odkazem'}</button>
        </>}
        <button className={account?'':'primary'} onClick={downloadProject}>Stáhnout projekt</button>
        <button onClick={python}>Stáhnout .py</button>
      </div>
      {account && file?.share && <aside>Odkaz předává verzi z okamžiku sdílení.
        <input readOnly aria-label="Odkaz na kopii" value={url} onFocus={e=>e.target.select()}/>
        <button onClick={()=>s.perform(async()=>{await navigator.clipboard.writeText(url);mark(url)})}>{copied===url?'Zkopírováno':'Kopírovat odkaz'}</button>
        <button disabled={!!pending} onClick={()=>s.save('revoke')}>Zrušit odkaz</button>
      </aside>}
    </section>
    <div className="libraryBar">
    <div className="tabs">
      {account?['Vše','Vlastní','Ukázkové','Sdílené'].map(t=><button key={t} aria-pressed={tab===t}
        onClick={()=>{select(t);setPart('');search('');order(t==='Ukázkové'?'difficulty':'updated')}}>{t}</button>):<h3>Ukázkové projekty</h3>}
    </div>
    <div className="libraryTools">
      {account && <button aria-label="Obnovit" title="Obnovit seznam projektů" onClick={s.refreshList}>↻</button>}
      <button title="Uložené programy a funkce, které vložíš do kteréhokoli projektu" onClick={library}>Moje knihovna</button>
    </div>
    <div className="projectFilters">
      <label>Hledat<input type="search" placeholder="Název, popis…" value={query} onChange={e=>search(e.target.value)}/></label>
      {tab!=='Sdílené' && <TagPicker tags={tags} picked={picked} pick={filter}/>}
      {tab!=='Sdílené' && <label>Součástka<select aria-label="Součástka" value={part} onChange={e=>setPart(e.target.value)}>
        <option value="">Všechny součástky</option><option value="none">Bez součástek</option>
        {partTypes.filter(partFits).map(t=><option key={t} value={t}>{kinds[t][0]}</option>)}</select></label>}
      <label>Řadit<select aria-label="Řadit" value={sort} onChange={e=>order(e.target.value)}>
        {examples && <option value="difficulty">Od nejjednodušších</option>}
        {account && <><option value="updated">Poslední úprava</option><option value="created">Nejnovější</option></>}
        <option value="name">Podle názvu (A–Ž)</option>{tab!=='Sdílené' && <option value="tags">Podle štítků</option>}
      </select></label>
    </div>
    </div>
    <div className="projectChoices">
      <div className="startTile">
        <button className="blankProject" aria-label={account?'Nový projekt':'Prázdný projekt'} onClick={s.create}>
          <b>+ {account?'Nový projekt':'Prázdný projekt'}</b><small>Začni s prázdnou plochou</small></button>
        <button onClick={upload}>Otevřít z PC</button>
      </div>
      {cards.map(c=>c.view)}
    </div>
    {!cards.length && <p>{tab==='Vlastní' && !mine.length?(entries?.length?'V této části zatím nemáš uložený žádný projekt.':'Zatím nemáš uložený žádný projekt.'):tab==='Sdílené' && !links.length?'Tady najdeš odkazy, které ti někdo poslal.':'Nic neodpovídá výběru.'}</p>}
  </section>
}
