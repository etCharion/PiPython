import * as B from 'blockly/core'
import {useLayoutEffect,useRef,useMemo} from 'react'
import {restore} from './flow'
import {sections} from './shapes'
import {wikiBlocks} from './wikiBlocks'
import {platform} from './platform'
import {commandTarget,namedParts,placesOf,symbols,visibleNames,type Index} from './values'
import {wireParts} from './wiredParts'
import type {Circuit} from './model'
import './tutorial.css'

const catalogs:Record<string,ReturnType<typeof wikiBlocks>>={}
function menu(block:B.Block,names:Index){
  const shape=block.saveExtraState?.() as any
  if(block.type==='pi_value'&&['symbol','call'].includes(shape.op))return placesOf({type:block.type,extraState:shape},'')[0].path
  const catalog=catalogs[platform()]??=wikiBlocks()
  const item=catalog.find(e=>{
    if(e.data.type!==block.type)return false
    if(block.type!=='pi_value')return true
    const sample=e.data.extraState as any
    return shape.op===sample.op&&(shape.op==='binary'?shape.check===sample.check:shape.name===sample.name)
  })
  if(!item)throw Error('Chybí nabídka pro '+block.type)
  // The same command serves more parts, the named one decides.
  const target=visibleNames(names,block).get(commandTarget(block))
  if(!target)return item.group
  return placesOf(item.data,item.group,namedParts(new Map([[target.name,target]])))[0].path
}

function describe(block:B.Block):string{
  return block.inputList.flatMap(input=>{
    if(!input.isVisible()||['branch','elseTitle','finally','except'].includes(input.name))return []
    const fields=input.fieldRow.filter(f=>!(f instanceof B.FieldImage)).map(f=>f.getText())
    const child=input.type===B.inputs.inputTypes.VALUE&&block.getInputTargetBlock(input.name)
    if(child)fields.push(describe(child))
    return fields
  }).filter(Boolean).join(' ')
}

function ingredients(block:B.Block,names:Index,depth=0):{group:string,title:string,depth:number}[]{
  return block.inputList.flatMap(input=>{
    const child=input.type===B.inputs.inputTypes.VALUE&&block.getInputTargetBlock(input.name)
    if(!child||child.isShadow())return []
    return [{group:menu(child,names),title:describe(child),depth},...ingredients(child,names,depth+1)]
  })
}

// Parse the complete example so local names and calls retain their real block types.
export function fragments(code:string,start:number,end:number,circuit?:Circuit){
  const w=new B.Workspace() as B.WorkspaceSvg
  try{
    const {main,mapping}=restore(w,{code})
    const names=symbols(w)
    wireParts(names,circuit)
    const ids=new Set(Object.entries<string>(mapping).filter(([n])=>+n>=start&&+n<=end).map(([,id])=>id))
    const order=[...new Set(Object.values<string>(mapping))]
    const earlier=new Set(Object.entries(mapping).filter(([n])=>+n<start).map(([,id])=>id))
    const roots:{block:B.Block,label:string}[]=[]
    const guide=[...ids].map(id=>{
      const b=w.getBlockById(id)!
      const number=order.indexOf(id)+1
      const link=b.previousConnection!.targetConnection!
      const parent=link.getSourceBlock()
      const socket=link.getParentInput()?.name
      const target=order.indexOf(parent.id)+1
      const nth=socket?.match(/^elifBody(\d+)/)?.[1]
      const branch=nth?nth+'. větve Jinak pokud':socket==='elseBody'?'větve Jinak':socket==='finallyBody'?'větve vždy nakonec (finally)':
        socket==='body'&&parent.type==='pi_if'?'větve Ano':'těla'
      const option=b.type==='pi_try'?'vždy nakonec (finally)':'Jinak'
      const where=earlier.has(id)?'Doplň větev na bloku č. '+number+' přes + větev → '+option+'. Nový blok nepřidávej.':
        parent===main?'Začni v části '+sections[Number(socket!.slice(4))]:
        socket?'Vlož do '+branch+' příkazu č. '+target:'Připoj pod příkaz č. '+target
      return {id,number,where,group:menu(b,names),title:describe(b),values:earlier.has(id)?[]:ingredients(b,names)}
    })
    for(const id of ids){
      const block=w.getBlockById(id as string)!
      const parent=block.getParent()
      if(parent&&ids.has(parent.id))continue
      let top=block
      while(top.getParent()&&top.getParent()!==main)top=top.getParent()!
      const section=sections.findIndex((_,i)=>main.getInputTargetBlock('part'+i)===top)
      roots.push({block,label:sections[section]+(block.getSurroundParent()!==main?' · uvnitř bloku':'')})
    }
    for(const block of w.getAllBlocks(false)){
      const parent=block.getParent()
      if(block.previousConnection&&parent&&ids.has(block.id)!==ids.has(parent.id))block.unplug(false)
    }
    // A later chapter will add this branch to the same block.
    for(const id of ids){
      const b=w.getBlockById(id)!
      for(const [input,key] of [['elseBody','otherwise'],['finallyBody','finally']]){
        if(b.getInput(input)&&!b.getInputTargetBlock(input))
          b.loadExtraState!({...b.saveExtraState!(),[key]:false})
      }
    }
    return roots.map(({block,label})=>{
      const tree=new Set(block.getDescendants(false).map(b=>b.id))
      return {label,state:B.serialization.blocks.save(block,{saveIds:false})!,steps:guide.filter(s=>tree.has(s.id))}
    })
  }finally{w.dispose()}
}

type Piece={label:string,state:B.serialization.blocks.State}
// Every section of a complete example as connected blocks.
export function programBlocks(code:string):Piece[]{
  const w=new B.Workspace() as B.WorkspaceSvg
  B.Events.disable()
  try{
    const {main}=restore(w,{code})
    return sections.flatMap((label,i)=>{
      const block=main.getInputTargetBlock('part'+i)
      return block?[{label,state:B.serialization.blocks.save(block,{saveIds:false})!}]:[]
    })
  }finally{w.dispose();B.Events.enable()}
}
export function CodeBlocks({code}:{code:string}){
  const items=useMemo(()=>programBlocks(code),[code])
  return <BlockPicture items={items} scale={.8}/>
}

export function BlockPicture({items,scale=1}:{items:Piece[],scale?:number}){
  const host=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    const root=host.current!
    const previous=B.common.getMainWorkspace()
    const preview=document.createElement('div')
    root.append(preview)
    const w=B.inject(preview,{readOnly:true,renderer:'zelos',sounds:false,media:'./media/',scrollbars:false,zoom:{startScale:scale}})
    B.common.setMainWorkspace(previous)
    B.Events.disable()
    try{
      let y=0,width=0
      for(const {label,state} of items){
        const top=label?26:8
        if(label){
          const caption=document.createElement('strong')
          caption.textContent=label
          caption.style.top=y+'px'
          root.append(caption)
        }
        const block=B.serialization.blocks.append(state,w) as B.BlockSvg
        block.render()
        block.moveBy(6/scale,(y+top)/scale)
        const size=block.getHeightWidth()
        y+=size.height*scale+top+16
        width=Math.max(width,size.width*scale+20)
      }
      preview.style.width=width+'px'
      preview.style.height=y+'px'
      B.svgResize(w)
    }finally{B.Events.enable()}
    return ()=>{w.dispose();root.replaceChildren()}
  },[items,scale])
  return <div className="lessonBlocks" ref={host} role="img" aria-label="Vzorové bloky"/>
}

export function LessonBlocks({code,start,end,circuit}:{code:string,start:number,end:number,circuit?:Circuit}){
  const items=useMemo(()=>fragments(code,start,end,circuit),[code,start,end,circuit])
  return <>
    <details className="lessonGuide">
      <summary>Kde najdu bloky a kam je připojím?</summary>
      <p>Čísla počítají příkazy od začátku projektu. Odsazené bloky patří do políček bloku nad nimi. Pokud už je hodnota předvyplněná, jen ji zkontroluj.</p>
      <ol>{items.flatMap(item=>item.steps).map(s=><li key={s.number} value={s.number}>
        <strong>{s.where}</strong>
        <div><b>{s.group}</b> → {s.title}</div>
        {!!s.values.length&&<ul>{s.values.map((v,i)=><li key={i} style={{marginLeft:v.depth*12}}><b>{v.group}</b> → {v.title}</li>)}</ul>}
      </li>)}</ol>
    </details>
    <BlockPicture items={items}/>
  </>
}
