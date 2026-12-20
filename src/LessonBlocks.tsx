import * as B from 'blockly/core'
import {useLayoutEffect,useRef} from 'react'
import {restore} from './flow'
import {sections} from './shapes'
import type {Lesson} from './lesson'

// Parse the complete example so local names and calls retain their real block types.
export function fragments(code:string,start:number,end:number){
  const w=new B.Workspace() as B.WorkspaceSvg
  try{
    const {main,mapping}=restore(w,{code})
    const ids=new Set(Object.entries(mapping).filter(([n])=>+n>=start&&+n<=end).map(([,id])=>id))
    const roots:{block:B.Block,label:string}[]=[]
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
    return roots.map(({block,label})=>({label,state:B.serialization.blocks.save(block,{saveIds:false})!}))
  }finally{w.dispose()}
}

export function LessonBlocks({code,start,end}:{code:string,start:number,end:number}){
  const host=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    const root=host.current!
    const previous=B.common.getMainWorkspace()
    const preview=document.createElement('div')
    root.append(preview)
    const w=B.inject(preview,{readOnly:true,renderer:'zelos',sounds:false,media:'./media/',scrollbars:false})
    B.common.setMainWorkspace(previous)
    B.Events.disable()
    try{
      const items=fragments(code,start,end)
      let y=0,width=0
      for(const {label,state} of items){
        const caption=document.createElement('strong')
        caption.textContent=label
        caption.style.top=y+'px'
        root.append(caption)
        const block=B.serialization.blocks.append(state,w) as B.BlockSvg
        block.render()
        block.moveBy(6,y+26)
        const size=block.getHeightWidth()
        y+=size.height+42
        width=Math.max(width,size.width+20)
      }
      preview.style.width=width+'px'
      preview.style.height=y+'px'
      B.svgResize(w)
    }finally{B.Events.enable()}
    return ()=>{w.dispose();root.replaceChildren()}
  },[code,start,end])
  return <div className="lessonBlocks" ref={host} aria-label="Vzorové bloky"/>
}
