import {useLayoutEffect,useRef,useState} from 'react'
import * as B from 'blockly/core'
import {adjustField,importRemovalOptions,symbols,useExampleNames} from './values'
import {removalOptions,restoreSlots} from './shapes'
import {previewCode,type WikiEntry} from './wikiBlocks'
import {restore} from './flow'

// The sandbox owns its blocks, undo stack and dropdowns. Never attach it to the student's graph.
export function WikiPreview({entry,source,insert}:{entry:WikiEntry,source:string,insert:(s:string)=>void}){
  const host=useRef<HTMLDivElement>(null)
  const [code,setCode]=useState('')
  const [version,reset]=useState(0)
  useLayoutEffect(()=>{
    const previous=B.common.getMainWorkspace()
    const sandbox=B.inject(host.current!,{
      renderer:'zelos',sounds:false,trashcan:false,scrollbars:false,media:'./media/',
      zoom:{startScale:.78},move:{wheel:false,drag:false}
    })
    B.common.setMainWorkspace(previous)
    const temp=new B.Workspace()
    B.Events.disable()
    let root:B.BlockSvg
    try{
      restore(temp as B.WorkspaceSvg,{code:source})
      useExampleNames(sandbox,symbols(temp))
      root=B.serialization.blocks.append(entry.data,sandbox) as B.BlockSvg
      root.moveBy(10,12)
      root.render()
    }finally{
      temp.dispose()
      B.Events.enable()
    }
    const box=host.current!
    function update(){
      for(const b of sandbox.getAllBlocks(false)){
        b.setMovable(false)
        b.setDeletable(false)
        b.customContextMenu=options=>{
          options.splice(0,options.length,...removalOptions(b),...importRemovalOptions(b))
        }
      }
      const {width,height}=root.getHeightWidth()
      box.style.width=Math.ceil(width*sandbox.scale+30)+'px'
      box.style.height=Math.ceil(height*sandbox.scale+26)+'px'
      B.svgResize(sandbox)
      setCode(previewCode(root))
    }
    let frame=0
    sandbox.addChangeListener((e:any)=>{
      if(e.isUiEvent||root.isDisposed())return
      const block=e.blockId&&sandbox.getBlockById(e.blockId)
      if(block&&e.type===B.Events.BLOCK_CHANGE){
        if(e.element==='field')adjustField(block,e,sandbox)
        if(e.element==='mutation')restoreSlots(block)
      }
      cancelAnimationFrame(frame)
      frame=requestAnimationFrame(update)
    })
    update()
    return ()=>{cancelAnimationFrame(frame);sandbox.dispose();box.replaceChildren()}
  },[entry,version,source])
  const context={
    break:'Příkaz break vlož dovnitř smyčky.',continue:'Příkaz continue vlož dovnitř smyčky.',
    ret:'Návratovou hodnotu vlož dovnitř funkce.',global:'Deklaraci vlož do funkce před prvním použitím jména.',
    awaitMs:'Čekání s await patří dovnitř úlohy.',asyncLight:'Měření s await patří dovnitř úlohy.',
    asyncClimate:'Měření s await patří dovnitř úlohy.'
  }[entry.id]
  const incomplete=code.includes('___')||entry.id==='try'&&!/\n(except|finally):/.test(code)
  return <div className="wikiDemo">
    <div className="wikiCanvas"><div ref={host}/></div>
    <pre aria-live="polite">{code}</pre>
    {incomplete&&<small>{entry.id==='try'?'Přidej větev except nebo finally.':'Doplň prázdná políčka.'}</small>}
    <p>{context||'Vložením přidáš ukázku na konec programu. Uprav vzorová jména podle svého projektu.'}</p>
    {!context&&/^while True:/m.test(source)&&<p className="wikiTip">Za nekonečnou smyčku se program dostane až po jejím ukončení. Pokud se má příkaz opakovat, přesuň ho dovnitř.</p>}
    <div><button onClick={()=>reset(x=>x+1)}>Vrátit vzor</button>
    {!context&&<button disabled={incomplete} onClick={()=>insert(code)}>＋ Vložit do programu</button>}</div>
  </div>
}
