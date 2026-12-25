import * as B from 'blockly/core'
import {afterEach,beforeEach,describe,expect,it} from 'vitest'
import {compile,restore} from './flow'
import {reconcile} from './reconcile'
import {initBlocks,palette} from './values'
import {pathOf} from './shelves'
import {setPlatform} from './platform'

initBlocks()
beforeEach(()=>setPlatform('picar'))
afterEach(()=>setPlatform('pico'))
const head='from readchar import readkey, key\n'
function keysOf(code:string,layout?:any){
  const w=new B.Workspace() as B.WorkspaceSvg
  try{
    const result=compile(w,restore(w,{code,layout}).main)
    expect(result.code).toBe(code)
    return w.getAllBlocks(false).filter(b=>(b as any).shape?.name==='car_keyName').map(b=>b.getFieldValue('f0'))
  }finally{w.dispose()}
}
const read='klavesa = readkey().lower()\n'
describe('Blok s výběrem klávesy',()=>{
  it('pozná znak porovnaný se stisknutou klávesou a Python nezmění',()=>{
    expect(keysOf(head+read+'if klavesa == "w":\n    print("w")\nelif "5" == klavesa or klavesa != "ř":\n    print("a")\nelif klavesa == key.UP:\n    print("b")').sort()).toEqual(['"5"','"w"','"ř"','key.UP'])
    expect(keysOf(head+'if readkey() == "k":\n    print("konec")')).toEqual(['"k"'])
    expect(keysOf('import readchar\nk = readchar.readkey()  # čekej\nif k == "+":\n    print(k)')).toEqual(['"+"'])
  })
  it('jiný text nechá textem',()=>{
    for(const test of ['jmeno == "w"','klavesa == "W"',"klavesa == 'w'",'klavesa == "ahoj"','klavesa in "ad"','klavesa + "w" == "aw"'])
      expect(keysOf(head+'jmeno = "w"\n'+read+'if '+test+':\n    print("a")'),test).toEqual([])
    setPlatform('pico')
    expect(keysOf('klavesa = readkey()\nif klavesa == "w":\n    print(klavesa)')).toEqual([])
  })
  it('blok zůstane po úpravě Pythonu',()=>{
    const code=head+read+'if klavesa == "w":\n    print("w")',next=code.replace('== "w"','== "s"')
    const w=new B.Workspace() as B.WorkspaceSvg
    let layout:any
    try{
      const result=compile(w,restore(w,{code}).main)
      layout={version:2,...B.serialization.workspaces.save(w),lines:result.mapping}
    }finally{w.dispose()}
    const saved=reconcile(layout,code,next)
    expect(saved?.draftBase).toBeUndefined()
    expect(keysOf(next,saved)).toEqual(['"s"'])
  })
  it('načte projekt uložený dřív, kdy blok uměl jen zvláštní klávesy',()=>{
    const w=new B.Workspace()
    try{
      const old=B.serialization.blocks.append({type:'pi_value',extraState:{op:'car',name:'car_keyName',args:[],check:'String'},fields:{f0:'UP'}},w)
      expect(old.getFieldValue('f0')).toBe('key.UP')
    }finally{w.dispose()}
  })
  it('nabídne se vedle čtení klávesy, jakmile program umí číst klávesy',()=>{
    const offered=(available:string)=>palette(pathOf('buttons'),'',new Map(),new Set(),available).filter(x=>x.extraState?.name==='car_keyName')
    expect(offered('from readchar import readkey')[0].fields.f0).toBe('"w"')
    expect(offered('import readchar')).toHaveLength(1)
    expect(offered('from time import sleep')).toEqual([])
  })
})
