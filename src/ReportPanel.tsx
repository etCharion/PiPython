import { useEffect, useState } from 'react'
import type { CloudState } from './CloudPanel'
import { checkReport, emptyDraft, explainReport, reportLimits, reportNames, type Draft, type Report, type ReportKind } from './reports'
import './report.css'

const format = new Intl.DateTimeFormat('cs',{dateStyle:'short',timeStyle:'short'})
type Props = {cloud:CloudState,draft:Draft,change:(v:Draft)=>void,info:string,source:()=>string,download:(name:string,data:string)=>void}

export function ReportPanel({cloud,draft,change,info,source,download}:Props) {
  const {api,account}=cloud
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [note,setNote]=useState('')
  const [admin,setAdmin]=useState(false)
  const [overview,setOverview]=useState(false)
  useEffect(()=>{
    let live=true
    setAdmin(false)
    setOverview(false)
    if (api && account) api.reports.admin(account.uid).then(v=>{if(live)setAdmin(v)}).catch(()=>{})
    return ()=>{live=false}
  },[api,account?.uid])
  const edit=(part:Partial<Draft>)=>{setNote('');setError('');change({...draft,...part})}
  async function send() {
    if (!api || busy) return
    const attached=draft.project?source():''
    const wrong=checkReport(draft.text,attached)
    if (wrong) return setError(wrong)
    setBusy(true)
    setError('')
    try {
      await api.reports.send(!!account,{kind:draft.kind,text:draft.text.trim(),info,source:attached})
      change(emptyDraft)
      setNote('Díky! Hlášení je odeslané.')
    } catch(e) { setError(explainReport(e)) }
    finally { setBusy(false) }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(reportNames[draft.kind]+'\n'+draft.text.trim()+'\n\n'+info)
      setNote('Text je ve schránce.')
    } catch { setError('Prohlížeč kopírování nepovolil. Označ text a zkopíruj ho ručně.') }
  }
  if (overview && admin) return <Overview cloud={cloud} back={()=>setOverview(false)} download={download}/>
  return <div className="report">
    {admin && <button onClick={()=>setOverview(true)}>Přehled hlášení</button>}
    <div className="reportKinds" role="group" aria-label="Druh hlášení">
      {(Object.keys(reportNames) as ReportKind[]).map(k=>
        <button key={k} aria-pressed={draft.kind===k} disabled={busy} onClick={()=>edit({kind:k})}>{reportNames[k]}</button>)}
    </div>
    <label>{draft.kind==='problem'?'Co nefunguje a co jsi předtím dělal/a?':'Co by se dalo zlepšit?'}
      <textarea rows={6} maxLength={reportLimits.text} disabled={busy} value={draft.text} onChange={e=>edit({text:e.target.value})}/>
    </label>
    <label className="reportCheck"><input type="checkbox" checked={draft.project} disabled={busy} onChange={e=>edit({project:e.target.checked})}/>
      Přiložit otevřený projekt</label>
    <details><summary>Co se odešle s textem</summary><pre>{info}</pre></details>
    <p>Jméno ani e-mail se neposílají, proto nemůžeme odpovědět. Nepiš sem hesla ani osobní údaje.
      {!account && ' Bez přihlášení jde poslat jedno hlášení za půl hodiny.'}</p>
    {!api && <p>{cloud.failure?'Odeslání teď není dostupné. Text můžeš zkopírovat.':'Připojuji se…'}</p>}
    <button className="primary" disabled={!api||busy} onClick={()=>void send()}>{busy?'Odesílám…':'Odeslat'}</button>
    <button disabled={busy||!draft.text.trim()} onClick={()=>void copy()}>Zkopírovat text</button>
    {error && <p role="alert">{error}</p>}
    <output aria-live="polite">{note}</output>
  </div>
}

function Overview({cloud,back,download}:{cloud:CloudState,back:()=>void,download:Props['download']}) {
  const api=cloud.api!.reports
  const [list,setList]=useState<Report[]>()
  const [solved,setSolved]=useState(false)
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  async function perform(task:()=>Promise<unknown>) {
    setBusy(true)
    setError('')
    try { await task() } catch(e:any) { setError('Nepodařilo se to'+(e?.code?' ('+e.code+')':'')+'. Zkus to znovu.') }
    finally { setBusy(false) }
  }
  const load=()=>perform(async()=>setList(await api.list()))
  useEffect(()=>{void load()},[])
  const shown=list?.filter(r=>r.solved===solved)||[]
  return <div className="report reportOverview">
    <button onClick={back}>← Nové hlášení</button>
    <button disabled={busy} onClick={()=>void load()}>Obnovit</button>
    <button disabled={!list?.length} onClick={()=>download('hlaseni.json',JSON.stringify(list!.map(r=>({...r,created:r.created.toDate().toISOString()})),null,2))}>Stáhnout seznam</button>
    <div className="reportKinds" role="group" aria-label="Stav hlášení">
      {[false,true].map(v=><button key={String(v)} aria-pressed={solved===v} onClick={()=>setSolved(v)}>
        {v?'Vyřešená':'Nová'} ({list?.filter(r=>r.solved===v).length ?? '…'})</button>)}
    </div>
    {error && <p role="alert">{error}</p>}
    {list && !shown.length && <p>Žádná hlášení.</p>}
    {shown.map(r=><article key={r.id}>
      <strong>{reportNames[r.kind]}</strong> <small>{format.format(r.created.toDate())} · {r.signed?'přihlášený':'anonymně'}</small>
      <p className="reportText">{r.text}</p>
      <details><summary>Technické údaje</summary><pre>{r.info}</pre></details>
      <button disabled={busy} onClick={()=>void perform(async()=>{
        await api.solve(r.id,!r.solved)
        setList(all=>all?.map(v=>v.id===r.id?{...v,solved:!r.solved}:v))
      })}>{r.solved?'Vrátit mezi nová':'Vyřešeno'}</button>
      {r.project && <button disabled={busy} onClick={()=>void perform(async()=>download('hlaseni-'+r.id+'.pipython',await api.source(r.id)))}>Stáhnout projekt</button>}
      <button className="danger" disabled={busy} onClick={()=>{
        if (confirm('Smazat hlášení natrvalo?')) void perform(async()=>{
          await api.remove(r.id)
          setList(all=>all?.filter(v=>v.id!==r.id))
        })
      }}>Smazat</button>
    </article>)}
  </div>
}
