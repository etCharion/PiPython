import * as B from 'blockly/core'
import {compile, readLine} from './flow'
import {defs, inspect} from './python'
import {state} from './values'

type Saved = B.serialization.blocks.State
type Slot = {block?:Saved}
type Location = {block:Saved, slot?:Slot}

// Walk a private copy. Only a verified round trip can replace the editor's graph.
function locations(layout:any){
  const found=new Map<string,Location>()
  function visit(block:Saved,slot?:Slot){
    if(block.id)found.set(block.id,{block,slot})
    for(const input of Object.values(block.inputs??{}))if(input.block)visit(input.block,input)
    if(block.next?.block)visit(block.next.block,block.next)
  }
  for(const block of layout.blocks.blocks)visit(block)
  return found
}

type Row = ReturnType<typeof readLine>
// The spelling of a line lives in the block data next to arrows and areas.
function remember(block:Saved, part:string, {comment,compact,original}:Row){
  const data=JSON.parse(block.data||'{}')
  const old=data.formatting?.[part]
  if(!old&&!comment&&!compact&&!original)return
  data.formatting={...data.formatting,[part]:{before:old?.before??[],comment,compact,original}}
  block.data=JSON.stringify(data)
}
function statement(line:string):Saved|undefined{
  if(!line.trim())return
  const row=readLine(line)
  if(defs[row.id].body)return
  const block:Saved=state(row.id,row.fields)
  remember(block,'statement',row)
  return block
}
// Keep the other branches when only one header changes.
function header(old:any, next:any, elif:number){
  const terms:number[]=old.extraState?.terms??[0]
  const inputs={...old.inputs}, fields={...old.fields}
  for(let i=1;i<=(terms[elif]||0);i++){
    delete inputs['term'+elif+'_'+i]
    delete fields['op'+elif+'_'+i]
  }
  inputs[elif?'elif'+elif:'f0']=next.inputs.f0
  return {inputs,fields,extraState:{...old.extraState,terms:terms.map((n,i)=>i===elif?0:n),otherwise:!!old.extraState?.otherwise}}
}

function patch(layout:any, before:string[], after:string[]){
  const nodes=locations(layout)
  const at=(i:number)=>nodes.get(layout.lines[i+1])
  let start=0, end=before.length, stop=after.length
  while(start<end&&before[start]===after[start])start++
  while(end>start&&stop>start&&before[end-1]===after[stop-1]){end--;stop--}
  if(before.slice(start,end).every(s=>!s.trim()) && after.slice(start,stop).every(s=>!s.trim())) {
    let first=start, last=end
    while(first && !before[first-1].trim())first--
    while(last<before.length && !before[last].trim())last++
    const tail=last===before.length
    const block=tail?[...nodes.values()].find(x=>x.block.type==='pi_main')?.block:at(last)?.block
    if(!block)return false
    const data=JSON.parse(block.data||'{}')
    const part=tail?'end':'statement'
    data.formatting??={}
    data.formatting[part]??={}
    data.formatting[part].before=after.slice(first,stop+last-end)
    block.data=JSON.stringify(data)
    return true
  }
  const common=Math.min(end,stop)
  for(let i=start;i<common;i++){
    if(before[i]===after[i])continue
    const old=at(i)?.block
    if(!old||!after[i].trim())return false
    const row=readLine(after[i])
    const {id,fields}=row
    const body=defs[old.type.slice(3)]?.body
    if(old.type==='pi_if'&&(id==='if'||id==='elif')){
      const branches=before.slice(0,i+1).filter((line,n)=>layout.lines[n+1]===old.id&&/^\s*elif\b/.test(line)).length
      if((id==='elif')!==/^\s*elif\b/.test(before[i]))return false
      const elif=id==='elif'?branches:0
      Object.assign(old,header(old,state('if',fields),elif))
      remember(old,elif?'elif'+elif:'statement',row)
      continue
    }
    const replacement=state(id,fields)
    if(body&&old.type!==replacement.type||!body&&defs[id].body)return false
    if(body){
      for(const [key,input] of Object.entries(old.inputs??{})){
        if(/body/i.test(key))replacement.inputs[key]=input
      }
      const otherwise=(old.extraState as any)?.otherwise
      if(otherwise)replacement.extraState={...replacement.extraState as any,otherwise}
    }
    remember(old,'statement',row)
    // Preserve root coordinates, ID, area, next chain and all arrow targets.
    Object.assign(old,{fields:undefined,inputs:undefined,extraState:undefined},replacement)
  }
  if(end>common){
    for(let i=common;i<end;i++){
      const target=at(i)
      if(!target?.slot||target.block.data||defs[target.block.type.slice(3)]?.body)return false
      if(i>common&&at(i-1)?.block.next?.block!==target.block)return false
    }
    const slot=at(common)!.slot!
    slot.block=at(end-1)!.block.next?.block
  }
  if(stop>common){
    let left=common-1,right=common
    while(left>=0&&!before[left].trim())left--
    while(right<before.length&&!before[right].trim())right++
    const previous=at(left)?.block
    const next=at(right)
    const indent=(line:string)=>line.length-line.trimStart().length
    const append=previous && left>=0 && indent(before[left])===indent(after[common]) &&
      (right===before.length || indent(before[right])<indent(after[common]))
    const slot=append ? (previous.next??={}) : next?.slot ?? (previous && (previous.next??={}))
    if(!slot)return false
    for(let i=stop-1;i>=common;i--){
      const added=statement(after[i])
      if(!added)return false
      if(slot.block)added.next={block:slot.block}
      slot.block=added
    }
  }
  return true
}

// Python ignores spaces at the end of a line. They must not lock the blocks.
const trimmed=(code:string)=>code.replace(/[ \t\r]+$/gm,'')
// Without parked blocks and arrows the text describes the whole graph.
function movable(layout:any){
  if((layout.blocks?.blocks?.length??0)!==1)return false
  return [...locations(layout).values()].every(({block})=>{
    const {area,formatting,indentUnit,...arrows}=JSON.parse(block.data||'{}')
    return !Object.values(arrows).some(Boolean)
  })
}
/** Chyby uložené s bloky platí jen tehdy, když bloky odpovídají Pythonu. */
export const blockIssues=(layout:any):string[]=>layout?.draftBase===undefined?layout?.issues??[]:[]

export function reconcile(layout:any, previous:string, code:string){
  if(layout?.version!==2)return
  const base=layout.draftBase??previous
  const {draftBase,...saved}=layout
  if(code===base)return saved
  const pending={...saved,draftBase:base}
  if(inspect(code).errors.length)return pending
  // A project without its own arrangement can always be read again from Python.
  let fallback:any=pending
  try{ if(movable(saved))fallback=undefined }catch{ /* Keep the draft of an unreadable layout. */ }
  const w=new B.Workspace() as B.WorkspaceSvg
  B.Events.disable()
  try{
    const copy=structuredClone(saved)
    if(!patch(copy,trimmed(base).split('\n'),trimmed(code).split('\n')))return fallback
    B.serialization.workspaces.load(copy,w)
    const roots=w.getBlocksByType('pi_main',false) as B.BlockSvg[]
    if(roots.length!==1)return fallback
    const result=compile(w,roots[0])
    if(trimmed(result.code)!==trimmed(code)||result.pre.length)return fallback
    return {...saved,...B.serialization.workspaces.save(w),lines:result.mapping,
      issues:result.issues,spatial:result.spatial}
  }catch{
    return fallback
  }finally{
    w.dispose()
    B.Events.enable()
  }
}
