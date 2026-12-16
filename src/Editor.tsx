import {useEffect,useRef,useState} from 'react'
import {EditorView,basicSetup} from 'codemirror'
import {python} from '@codemirror/lang-python'
import {autocompletion} from '@codemirror/autocomplete'
import {linter} from '@codemirror/lint'
import {defs,inspect,render} from './python'
export function Editor({code,change,focus}){
 const host=useRef<HTMLDivElement>(null),view=useRef<EditorView|null>(null),external=useRef(false),latest=useRef(change)
 latest.current=change
 useEffect(()=>{
 const v=view.current=new EditorView({doc:code,parent:host.current!,extensions:[basicSetup,python(),EditorView.lineWrapping,
 EditorView.updateListener.of(u=>{if(u.docChanged&&!external.current)latest.current(u.state.doc.toString())}),
 linter(v=>inspect(v.state.doc.toString()).errors.slice(0,10).map(i=>{const l=v.state.doc.line(i);return {from:l.from,to:l.to,severity:'error',message:'Zkontroluj syntaxi a odsazení.'}})),
 autocompletion({override:[ctx=>{
 const word=ctx.matchBefore(/[\w.]*/)
 if(!word||!ctx.explicit&&!word.text)return null
 const s=ctx.state.doc.toString(),labels=Object.values(defs).map(d=>render(d))
 for(const m of s.matchAll(/^\s*(\w+)\s*=\s*(\w+)?/gm)){
 const n=m[1];labels.push(n)
 const methods={Pin:'on() off() value() toggle()',PWM:'freq(440) duty_u16(32768) deinit()',ADC:'read_u16()',TM1637:'number(0) show("") brightness(5)'}[m[2]]
 if(methods)labels.push(...methods.split(' ').map(x=>n+'.'+x))
 }
 return {from:word.from,options:[...new Set(labels)].map(label=>({label}))}
 }]})]})
 return ()=>v.destroy()
 },[])
 useEffect(()=>{const v=view.current!;if(v.state.doc.toString()!==code){external.current=true;v.dispatch({changes:{from:0,to:v.state.doc.length,insert:code}});external.current=false}},[code])
 useEffect(()=>{const v=view.current!;if(focus?.line&&focus.line<=v.state.doc.lines){const l=v.state.doc.line(focus.line);v.dispatch({selection:{anchor:l.from,head:l.to},scrollIntoView:true})}},[focus])
 return <div className="editor" ref={host}/>
}
export function Help({insert}){
 const [q,set]=useState('')
 const norm=(x:string)=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 return <div className="help"><input placeholder="Hledej příkaz, např. pauza" value={q} onChange={e=>set(e.target.value)}/>
 {Object.entries(defs).filter(([id,d])=>norm(d.title+d.group+d.pattern+d.help).includes(norm(q))).map(([id,d])=><article key={id}><small>{d.group}</small><pre>{render(d)}</pre>{d.help}<p/><button onClick={()=>insert(render(d)+(d.body?'\n    pass':''))}>＋ Vložit do programu</button></article>)}</div>
}
