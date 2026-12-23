import {afterEach,expect,it} from 'vitest'
import * as B from 'blockly/core'
import {choices} from './ProjectChoices'
import {carChoices} from './carProjects'
import {setPlatform,type Platform} from './platform'
import {lesson} from './lesson'
import {restore} from './flow'
import {setPadNames} from './pad'
import {activeCategories,activeComponents,adjustField,changeImportMembers,importMembers,initBlocks,palette,symbols,useExampleNames,visibleNames} from './values'

initBlocks()

// A restored Choice accepts its current value even if it is absent from the menu.
// Inspect a fresh palette block instead, before setting each requested option.
function choose(block:B.Block,field:string,value:string){
  const menu=block.getField(field)
  const context=block.type+' · '+field+' → '+value
  expect(menu,context).toBeInstanceOf(B.FieldDropdown)
  const options=(menu as B.FieldDropdown).getOptions(false).map(([,v])=>v)
  expect(options,context).toContain(value)
  const oldValue=menu!.getValue()
  block.setFieldValue(value,field)
  adjustField(block,{name:field,oldValue,newValue:value},block.workspace as B.WorkspaceSvg)
  expect(block.getFieldValue(field),context).toBe(value)
}

const lessons=[...choices.map(c=>({...c,mode:'pico' as Platform})),...carChoices.map(c=>({...c,mode:'picar' as Platform}))]
afterEach(()=>{setPlatform('pico');setPadNames()})
it.each(lessons)('$mode · $name · volby z rozbalovacích nabídek bez vlastních položek',({index,mode})=>{
  setPlatform(mode)
  const sample=new B.Workspace() as B.WorkspaceSvg
  const blank=new B.Workspace()
  try{
    const {project}=lesson(index)!
    // The lesson starts with the tiles on the board, so their names are in the menu.
    setPadNames(project.car?.pad)
    const {mapping}=restore(sample,project)
    const previous=new Set<string>()
    const imports:string[]=[]
    let previousContext=''
    let flyout:ReturnType<typeof palette>
    for(const id of Object.values<string>(mapping)){
      if(previous.has(id))continue
      const instruction=sample.getBlockById(id)!
      const outer=symbols(sample,previous)
      const active=new Set([...outer.values()].map(item=>item.id))
      const names=visibleNames(outer,instruction)
      useExampleNames(blank,names)
      const context=JSON.stringify([imports,[...active],[...names]])
      function check(block:B.Block){
        const menus=block.inputList.flatMap(input=>input.fieldRow)
          .filter(f=>f instanceof B.FieldDropdown)
        if(menus.length){
          if(previousContext!==context){
            previousContext=context
            flyout=activeCategories().flatMap(([group])=>{
              const type=Object.keys(activeComponents()).find(key=>activeComponents()[key]===group)
              return type&&!active.has(type)?[]:palette(group,'',names,new Set(),imports.join('\n'))
            })
          }
          const shape=block.saveExtraState?.()
          const option=flyout.find(item=>{
            if(item.type!==block.type)return false
            if(item.type!=='pi_value')return true
            const s=item.extraState
            return s.op===shape.op&&(s.op==='binary'?s.check===shape.check:s.name===shape.name)
          })
          expect(option,block.type+' · '+JSON.stringify(shape)).toBeDefined()
          const fresh=B.serialization.blocks.append(option,blank)
          for(const field of menus){
            if(block.type==='pi_import'&&!fresh.getField(field.name!))
              changeImportMembers(fresh,[...importMembers(fresh),''])
            choose(fresh,field.name!,String(field.getValue()))
          }
          if(block.type==='pi_import')imports.push('from '+fresh.getFieldValue('f0')+' import '+importMembers(fresh).join(', '))
          fresh.dispose()
        }
        for(const input of block.inputList){
          const value=input.connection?.targetBlock()
          if(value?.outputConnection&&!value.isShadow())check(value)
        }
      }
      check(instruction)
      previous.add(id)
    }
  }finally{sample.dispose();blank.dispose()}
})
