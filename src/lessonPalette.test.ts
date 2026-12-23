import {afterEach,it,expect} from 'vitest'
import * as B from 'blockly/core'
import {choices} from './ProjectChoices'
import {carChoices} from './carProjects'
import {setPlatform,type Platform} from './platform'
import {carCommands} from './picar'
import {lesson,restart} from './lesson'
import {compile,restore} from './flow'
import {activeCategories,initBlocks,palette,symbols,visibleNames} from './values'

initBlocks()

// A block with a dropdown can represent several operators or devices.
function variant(type:string,shape:any){
  if(type!=='pi_value')return type
  if(shape.op==='binary')return shape.op+':'+shape.check
  if(shape.op==='call')return shape.op+':'+shape.name+':'+(shape.output!==false)
  return shape.op+':'+shape.name
}

// Words of a menu that are not names of the student.
const fixed=new Set(['ms','sec','and','or','in',...carCommands.flatMap(c=>c.args.flatMap(a=>Array.isArray(a)?a.map(o=>o[1]):[]))])
const lessons=[...choices.map(c=>({...c,mode:'pico' as Platform})),...carChoices.map(c=>({...c,mode:'picar' as Platform}))]
afterEach(()=>setPlatform('pico'))
it.each(lessons)('$mode · $name · každý krok je dostupný jen s dosavadními importy a názvy',({index,mode})=>{
  setPlatform(mode)
  const {program}=lesson(index)!
  const code=program.map(ch=>ch.code).join('\n')
  const template=new B.Workspace() as B.WorkspaceSvg
  const w=new B.Workspace() as B.WorkspaceSvg
  try{
    // Use the tutorial as a list of instructions. Never read names from the template.
    const expected=restore(template,{code})
    const {main}=restore(w,restart(index,'both'))
    const built=new Map<string,B.Block>([[expected.main.id,main]])
    let signature=''
    let offered=new Set<string>()
    for(const [line,id] of Object.entries<string>(expected.mapping)){
      if(built.has(id))continue // else and finally belong to their container
      const reference=template.getBlockById(id)!
      const target=reference.previousConnection!.targetConnection!
      const parent=built.get(target.getSourceBlock().id)!
      const input=target.getParentInput()
      const socket=input?parent.getInput(input.name)!.connection!:parent.nextConnection!
      const context=code.split('\n')[Number(line)-1].trim()
      const current=compile(w,main)
      const names=symbols(w,current.visited)
      const available=current.code.split('\n').filter(l=>/^(from |import )/.test(l)).join('\n')
      const inputs=JSON.stringify([available,[...names]])
      if(inputs!==signature){
        signature=inputs
        offered=new Set(activeCategories().flatMap(([group])=>palette(group,'',names,new Set(),available))
          .filter(item=>item.type).map(item=>variant(item.type,item.extraState)))
      }
      expect(offered.has(variant(reference.type,reference.saveExtraState?.())),context).toBe(true)

      // Fill one statement, leaving its body and following commands for later.
      const state=B.serialization.blocks.save(reference,{addNextBlocks:false,saveIds:false})!
      for(const field of reference.inputList)
        if(field.type===B.inputs.inputTypes.STATEMENT&&state.inputs)delete state.inputs[field.name]
      const block=B.serialization.blocks.append(state,w)
      socket.connect(block.previousConnection!)
      built.set(id,block)
      // Select the inserted statement to expose parameters of its enclosing function.
      const local=visibleNames(names,block)
      const symbolsHere=[...palette('Proměnné a seznamy › Moje názvy','',local,new Set(),available),...palette('Funkce › Moje funkce','',local,new Set(),available)]
      for(const child of block.getDescendants(false)){
        // A prefilled dropdown retains its value even if that name is not yet available.
        for(const row of child.inputList)for(const field of row.fieldRow){
          if(!(field instanceof B.FieldDropdown)||child.type==='pi_import')continue
          const value=String(field.getValue())
          if(/^[a-z_]\w*$/.test(value)&&!fixed.has(value))
            expect(local.has(value),context+' · '+value).toBe(true)
        }
        if(child===block||child.isShadow())continue
        const shape=child.saveExtraState?.() as any
        const key=variant(child.type,shape)
        if(['symbol','call'].includes(shape?.op))
          expect(symbolsHere.some(x=>x.type&&variant(x.type,x.extraState)===key),context+' · '+key).toBe(true)
        else expect(offered.has(key),context+' · '+key).toBe(true)
      }
    }
    const result=compile(w,main)
    expect(result.issues).toEqual([])
    expect(result.code).toBe(code.replaceAll('\n\n','\n'))
  }finally{w.dispose();template.dispose()}
})
