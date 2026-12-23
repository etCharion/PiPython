import {createContext,useContext,useState} from 'react'
import {glossary,principles} from './wikiBasics'
import {normalize,wikiBlocks,type WikiEntry} from './wikiBlocks'
import {titles} from './model'
import {registry} from './registry'
import {basics} from './carWiki'
import {carForms,carGlossary} from './carBasics'
import {carSamples} from './carProjects'
import {onCar,platform} from './platform'
import {ambiguous,forms} from './wikiForms'
import {guidesFor,shownGuides} from './guides'

export function openWiki(id:string){
  window.dispatchEvent(new CustomEvent('pipython:wiki',{detail:id}))
}
export const WikiSearch=createContext('')
export function Mark({text}:{text:string}){
  const q=normalize(useContext(WikiSearch))
  const source=normalize(text)
  let index=q?source.indexOf(q):-1
  while(index>0&&/[a-z\d]/.test(q[0])&&/[a-z\d]/.test(source[index-1]))index=source.indexOf(q,index+1)
  if(index<0)return <>{text}</>
  const start=index+text.length-text.trimStart().length
  return <>{text.slice(0,start)}<mark>{text.slice(start,start+q.length)}</mark>{text.slice(start+q.length)}</>
}

export function blockTopic(entry:WikiEntry) {
  if(entry.textKey==='wifi_config')return 'b:wifi_config'
  if(entry.id==='compare' && (entry.data.extraState as any)?.name==='and')return 'b:and'
  if(entry.id==='choice' && (entry.data.extraState as any)?.name==='options')return 'b:options'
  return 'b:'+entry.id+(entry.output&&['call','tuple','list','dict'].includes(entry.id)?'Value':'')
}
let cached:Map<string,string>,cachedFor=''
export function topicNames(){
  if(!cached||cachedFor!==platform()){
    cachedFor=platform()
    cached=new Map()
    for(const entry of wikiBlocks())cached.set(blockTopic(entry),entry.title)
    for(const p of basics(principles))cached.set('p:'+p.id,p.title)
    for(const g of basics(glossary))cached.set('g:'+g.id,g.title)
    for(const g of shownGuides())cached.set('n:'+g.id,g.title)
    for(const p of Object.values(registry))cached.set('c:'+p.id,p.title)
    for(const [i,name] of (onCar()?carSamples.map(s=>s.name):titles).entries())cached.set('u:'+i,name)
  }
  return cached
}
export function WikiLink({id,label}:{id:string,label?:string}){
  const text=label||topicNames().get(id)
  if(!text)return null
  return <button type="button" className="wikiLink" onClick={()=>openWiki(id)}><Mark text={text}/></button>
}

// Links to the preparation of the real board, for a whole program or for one step of a lesson.
export function GuideLinks({code,whole=false}:{code:string,whole?:boolean}){
  const list=guidesFor(code,whole)
  if(!list.length)return null
  return <div className="pinList guideLinks">
    <b>{whole?'Co připravit pro '+(onCar()?'skutečné Raspberry Pi':'skutečné Pico'):'Než to spustíš doopravdy'}</b>
    {list.map(g=><div key={g.id}><WikiLink id={'n:'+g.id}/></div>)}
    {whole&&<small>Pro simulaci nic z toho nepotřebuješ.</small>}
  </div>
}

// A plain button. A triangle would look like another topic of the wiki.
export function Answer({text,children}:{text:string,children?:React.ReactNode}){
  const [shown,toggle]=useState(false)
  return <div className="answer">
    <button type="button" aria-expanded={shown} onClick={()=>toggle(!shown)}>{shown?'Skrýt odpověď':'Ukázat odpověď'}</button>
    {shown&&<div><WikiText text={text}/>{children}</div>}
  </div>
}

export const terms=new Map<string,string>()
for(const item of [...glossary,...carGlossary])for(const term of [item.title,...(item.aliases??[])])
  if(term.trim().length>1&&!ambiguous.includes(term.toLowerCase()))terms.set(term.toLowerCase(),item.id)
for(const [id,list] of [...Object.entries(forms),...Object.entries(carForms)])for(const form of list.toLowerCase().split(', '))
  if(!terms.has(form))terms.set(form,id)
const words=[...terms.keys()].sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))
const matcher=new RegExp('(?<![\\p{L}\\d_])('+words.join('|')+')(?![\\p{L}\\d_])','giu')
// Skip one term, or all of them with *. Links written in the text always stay.
export function WikiText({text,inline=false,skip=''}:{text:string,inline?:boolean,skip?:string}){
  const linked=new Set([skip])
  function termsIn(s:string){
    if(skip==='*')return <Mark text={s}/>
    return s.split(matcher).map((part,i)=>{
      const key=i%2?terms.get(part.toLowerCase()):undefined
      if(!key||linked.has('g:'+key)||!topicNames().has('g:'+key))return <Mark key={i} text={part}/>
      linked.add('g:'+key)
      return <WikiLink key={i} id={'g:'+key} label={part}/>
    })
  }
  const content=text.split(/(\[\[[^\]]+\]\]|`[^`]+`|\*\*[^*]+\*\*)/g).map((s,i)=>{
    if(i%2===0)return <span key={i}>{termsIn(s)}</span>
    if(s.startsWith('[[')){
      const [id,label]=s.slice(2,-2).split('|')
      return <WikiLink key={i} id={id} label={label}/>
    }
    if(s.startsWith('**'))return <strong key={i}>{termsIn(s.slice(2,-2))}</strong>
    return <code key={i}><Mark text={s.slice(1,-1)}/></code>
  })
  return inline?<>{content}</>:<p>{content}</p>
}
