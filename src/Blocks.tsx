import * as B from 'blockly/core'
import * as cs from 'blockly/msg/cs'
import {useEffect,useRef,useState} from 'react'
import {defs,groups,render,matchLine,imports,inspect,add} from './python'
B.setLocale(cs as any)
const state=(id:string,fields:string[])=>({type:'pi_'+id,fields:Object.fromEntries(fields.map((f,i)=>['f'+i,f]))})
let names:Record<string,string[]>={}
const refs:Record<string,[number,string]>={on:[0,'led'],off:[0,'led'],toggle:[0,'led'],write:[0,'led'],read:[1,'button'],analog:[1,'adc'],freq:[0,'pwm'],duty:[0,'pwm']}
const named=['led','button','adc','tm','pwm','def','set','list','tuple','rand','map','read','analog','ticks','diff']
const identifier=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,'_')
function register(id:string){
 const d=defs[id]
 B.Blocks['pi_'+id]={init(this:B.Block){
 const input=this.appendDummyInput()
 let index=0
 for(const token of d.title.split(/(@)/)){
 if(token!=='@'){if(token.trim())input.appendField(token.trim());continue}
 const i=index++,ref=id.startsWith('tm_')?[0,'tm'] as [number,string]:refs[id]
 const def=d.defaults[i]
 let field:B.Field=new B.FieldTextInput(def)
 if(i===0&&named.includes(id))field.setValidator(s=>{const x=identifier(String(s));return /^[a-zA-Z_]\w*$/.test(x)&&!/^(if|else|elif|for|in|while|def|try|except|finally|return|True|False|None|class|and|or|not|import|from|as|break|continue|pass|is|global|del|lambda|yield|raise|with|assert|async|await|nonlocal)$/.test(x)?x:null})
 if(ref&&ref[0]===i){
 field=new B.FieldDropdown(function(this:B.FieldDropdown){
 const a=names[ref[1]]||[]
 const opts=[...new Set([...a,this.getValue()||def])]
 return opts.map(v=>[v,v] as [string,string])
 })
 }
 if(id==='button'&&i===2)field=new B.FieldDropdown([['PULL_UP','Pin.PULL_UP'],['PULL_DOWN','Pin.PULL_DOWN']])
 input.appendField(field,'f'+i)
 }
 if(d.body)this.appendStatementInput('body')
 this.setInputsInline(true);this.setPreviousStatement(true);this.setNextStatement(true)
 this.setColour(groups[d.group]);this.setTooltip(d.help+'\n'+render(d))
 }}
}
Object.keys(defs).forEach(register)
export function Blocks({project,change,select,line,version,visible}){
 const host=useRef<HTMLDivElement>(null), workspace=useRef<B.WorkspaceSvg|null>(null)
 const [group,setGroup]=useState('Komponenty'),[query,setQuery]=useState(''),[open,setOpen]=useState(false)
 const [revision,update]=useState(0)
 const mapping=useRef<Record<number,string>>({})
 const latest=useRef({change,select,project});latest.current={change,select,project}
 useEffect(()=>{
 if(!visible||!host.current)return
 const w=B.inject(host.current,{renderer:'zelos',sounds:false,trashcan:true,media:'./media/',move:{drag:true,wheel:true,scrollbars:true},zoom:{controls:false,wheel:false,startScale:.77,minScale:.35,maxScale:1.55},grid:{spacing:22,length:2,colour:'#d9c9b8',snap:false}})
 workspace.current=w
 const resize=new ResizeObserver(()=>B.svgResize(w));resize.observe(host.current)
 const code=project.code as string
 const ls=code.split('\n')
 names={}
 function refresh(c:string){
 names={}
 for(const s of c.split('\n')){
 const {id,fields}=matchLine(s.trim())
 if(named.includes(id))(names[id]??=[]).push(fields[0])
 }
 for(const m of c.matchAll(/^def (\w+)\(([^)]*)\):/gm)){
 const n=m[1],args=m[2].split(',').map(x=>x.trim()).filter(Boolean)
 const key='user_'+n
 add(key,'Vlastní',n+' ( '+args.map(x=>x+' @').join(' , ')+' )',n+'('+args.map(()=>'@').join(', ')+')',args,'Volání vlastní funkce '+n)
 register(key)
 }
 update(x=>x+1)
 }
 refresh(code)
 let busy=true
 mapping.current={}
 if(project.layout){
 try{B.serialization.workspaces.load(project.layout,w);mapping.current=project.layout.lines||{}}catch{w.clear()}
 }
 if(!w.getAllBlocks(false).length){
 const stack:{indent:number,last:B.BlockSvg}[]=[]
 let prev:B.BlockSvg|undefined,indent=0,y=28
 const {starts}=inspect(code)
 ls.forEach((s,i)=>{
 if(!s.trim())return
 const leading=s.match(/^\s*/)![0].replace(/\t/g,'    ').length
 const {id,fields}=matchLine(s.trim())
 const supported=(starts.has(i+1)||/^(else:|elif |except|finally:|#)/.test(s.trim()))&&(!defs[id].body||s.trim().endsWith(':'))
 const entry=supported&&(!refs[id]&&!id.startsWith('tm_')||/^\w+\./.test(s.trim())||['read','analog'].includes(id))?state(id,fields):state('raw',[s.trim()])
 const b=B.serialization.blocks.append(entry,w) as B.BlockSvg
 if(leading>indent&&prev?.getInput('body')){
 stack.push({indent,last:prev});indent=leading
 prev.getInput('body')!.connection!.connect(b.previousConnection!)
 }else{
 while(stack.length&&leading<indent){const frame=stack.pop()!;prev=frame.last;indent=frame.indent}
 if(leading>indent&&entry.type==='pi_raw')b.setFieldValue(' '.repeat(leading-indent)+s.trim(),'f0')
 if(prev)prev.nextConnection!.connect(b.previousConnection!)
 else b.moveBy(36,y)
 }
 mapping.current[i+1]=b.id;prev=b
 })
 }
 w.clearUndo()
 const timer=setTimeout(()=>busy=false,0)
 const generate=()=>{
 let lines:string[]=[],ids:Record<number,string>={}
 function walk(first:B.Block|null,depth=0){
 for(let b=first;b;b=b.getNextBlock()){
 const d=defs[b.type.slice(3)]
 const text=render(d,d.defaults.map((_,i)=>b!.getFieldValue('f'+i)))
 lines.push('    '.repeat(depth)+text);ids[lines.length]=b.id
 if(d.body){
 const body=b.getInputTargetBlock('body')
 if(body)walk(body,depth+1)
 else lines.push('    '.repeat(depth+1)+'pass')
 }
 }}
 w.getTopBlocks(true).forEach(b=>walk(b))
 const pre=imports(lines.join('\n'))
 mapping.current=Object.fromEntries(Object.entries(ids).map(([k,v])=>[Number(k)+pre.length,v]))
 const next=pre.concat(lines).join('\n')
 refresh(next)
 latest.current.change(next,{...B.serialization.workspaces.save(w),lines:mapping.current})
 }
 w.addChangeListener((e:any)=>{
 if(busy)return
 if(e.type===B.Events.SELECTED){
 const b=w.getBlockById(e.newElementId)
 if(b){const d=defs[b.type.slice(3)];latest.current.select({id:b.type.slice(3),code:render(d,d.defaults.map((_,i)=>b.getFieldValue('f'+i))),line:Number(Object.keys(mapping.current).find(k=>mapping.current[k]===b.id))})}
 }
 if(e.type===B.Events.BLOCK_DRAG&&!e.isStart){generate();return}
 if(e.isUiEvent||e.type===B.Events.FINISHED_LOADING||w.isDragging())return
 if(e.type===B.Events.BLOCK_CHANGE&&e.element==='field'&&e.name==='f0'&&e.oldValue&&named.includes(w.getBlockById(e.blockId)?.type.slice(3)||'')){
 const old=e.oldValue
 const re=new RegExp('\\b'+old+'\\b','g')
 for(const b of w.getAllBlocks(false)){
 const id=b.type.slice(3),d=defs[id]
 if(id==='comment'||id==='raw')continue
 d.defaults.forEach((_,i)=>{
 if(i===0&&named.includes(id))return
 const field=b.getField('f'+i)!
 const v=String(field.getValue())
 if(!v.includes(old)||/["']/.test(v))return
 if(field instanceof B.FieldDropdown){for(const a of Object.values(names))if(a.includes(old))a.push(e.newValue)}
 field.setValue(v.replace(re,()=>e.newValue))
 })
 }
 }
 generate()
 })
 return ()=>{clearTimeout(timer);resize.disconnect();workspace.current=null;w.dispose()}
 },[visible,version])
 useEffect(()=>{workspace.current?.highlightBlock(mapping.current[line]||null)},[line])
 function insert(id:string){
 const w=workspace.current!,d=defs[id]
 const a=[...d.defaults]
 const ref=id.startsWith('tm_')?[0,'tm'] as [number,string]:refs[id]
 if(ref)a[ref[0]]=names[ref[1]]?.[0]||a[ref[0]]
 if(named.includes(id)){let i=2;const all=Object.values(names).flat();while(all.includes(a[0]))a[0]=d.defaults[0]+'_'+i++}
 const sel=B.getSelected()
 const target=sel instanceof B.BlockSvg&&sel.workspace===w?sel:w.getTopBlocks(true).at(-1)?.lastConnectionInStack(true)?.getSourceBlock()
 B.Events.setGroup(true)
 const b=B.serialization.blocks.append(state(id,a),w) as B.BlockSvg
 const con=target?.getInput('body')?.connection||target?.nextConnection
 if(con)con.connect(b.previousConnection!)
 else b.moveBy(40,40)
 b.select();B.Events.setGroup(false);setOpen(false);setQuery('')
 }
 if(!visible)return null
 return <div className="blockPanel">
 <div className="palette">
 <input aria-label="Hledat blok" placeholder="⌕  Hledat blok" value={query} onChange={e=>{setQuery(e.target.value);setOpen(true)}}/>
 {Object.entries(groups).map(([g,color])=><button key={g} className={open&&group===g?'chosen':''} onClick={()=>{setOpen(group!==g||!open);setGroup(g);setQuery('')}}><i style={{background:color}}/>{g}</button>)}
 </div>
 {open&&<div className="fly"><b>{query?'Výsledky':group}</b><button onClick={()=>setOpen(false)}>×</button><p>Kliknutím vložíš blok za vybraný blok nebo dovnitř smyčky.</p>
 {Object.entries(defs).filter(([id,d])=>(!id.startsWith('user_')||names.def?.includes(id.slice(5)))&&(query?(d.title+d.help+d.pattern).toLowerCase().includes(query.toLowerCase()):d.group===group)).map(([id,d])=><button key={id} title={d.help} style={{background:groups[d.group]}} onClick={()=>insert(id)}>{d.title.replaceAll('@','▢')}</button>)}
 {group==='Vlastní'&&!names.def?.length&&<p>Vytvoř funkci v kategorii Funkce. Zde se objeví její volání.</p>}</div>}
 <div className="canvas" ref={host} onPointerDown={()=>setOpen(false)}/>
 <div className="zoom">{[['↶',()=>workspace.current?.undo(false)],['↷',()=>workspace.current?.undo(true)],['−',()=>workspace.current?.zoomCenter(-1)],['+',()=>workspace.current?.zoomCenter(1)],['⛶',()=>workspace.current?.zoomToFit()],['☷',()=>workspace.current?.cleanUp()]].map(([label,action]:any)=><button key={label} onClick={action}>{label}</button>)}</div>
 </div>
}
