import {afterAll, describe, expect, it} from 'vitest'
import * as B from 'blockly/core'
import {setPlatform, type Platform} from './platform'
import {describeBlock} from './BlockHelp'
import {activeCategories, codeOf, initBlocks, palette, type Index} from './values'
import {importRemovalOptions} from './values'
import {removalOptions} from './shapes'
import {checks, imports, inspect} from './python'

initBlocks()
afterAll(()=>setPlatform('pico'))
const names:Index=new Map([['x','set'],['f','def'],['s','list'],['d','dict']].map(([name,id])=>[name,{name,id,args:id==='def'?['a']:[],label:id,color:'#824da5'}]))
// The right button describes a block. An exception there used to glue the block to the pointer.
describe.each(['pico','picar'] as Platform[])('Nabídka bloku · %s',mode=>{
  it('popíše každý blok palety a jeho políčka',()=>{
    setPlatform(mode)
    const broken:string[]=[]
    let count=0
    for(const [group] of activeCategories())for(const item of palette(group,'',names)){
      if(!item.type)continue
      const w=new B.Workspace()
      try{
        const top=B.serialization.blocks.append(item,w)
        for(const b of top.getDescendants(false)){
          count++
          const label=group+' · '+b.type+' · '+codeOf(b)
          try{
            const info=describeBlock(b)
            removalOptions(b)
            importRemovalOptions(b)
            if(!info.title||!info.help||/undefined|\bNaN\b|@/.test(info.title+info.example))broken.push(label+' → '+info.title+' / '+info.example)
            else if(inspect(info.example).errors.length)broken.push(label+' → neplatný příklad '+info.example)
            else if(imports(info.example).length)broken.push(label+' → chybí import '+imports(info.example))
            else if(checks(info.example).some(s=>/Nápověda|patří k Raspberry Pi Pico/.test(s)))broken.push(label+' → '+checks(info.example))
          }catch(e){broken.push(label+' → '+e)}
        }
      }finally{w.dispose()}
    }
    expect(broken).toEqual([])
    expect(count).toBeGreaterThan(150)
  })
  it('popíše i blok main a importy',()=>{
    setPlatform(mode)
    const w=new B.Workspace()
    for(const type of ['pi_main','pi_import'])expect(describeBlock(w.newBlock(type)).example).toBeTruthy()
    w.dispose()
  })
})
