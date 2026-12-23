import {expect, it} from 'vitest'
import * as B from 'blockly/core'
import {initBlocks,codeOf,kind,symbols,visibleNames,palette,activeCategories,state} from './values'
import {compile,restore} from './flow'
import {choices} from './ProjectChoices'
import {example,titles} from './model'
import {matchLine} from './python'

initBlocks()

// A dropdown can change the operator or device without changing block type.
function variant(type:string, shape:any){
  if(type!=='pi_value')return type
  if(shape.op==='binary')return 'binary:'+shape.check
  if(shape.op==='call')return 'call:'+shape.name+':'+(shape.output!==false)
  return shape.op+':'+shape.name
}

it('knihovna obsahuje každou neprázdnou ukázku právě jednou',()=>{
  expect(choices.map(c=>c.index).sort((a,b)=>a-b)).toEqual(titles.map((_,i)=>i).filter(i=>example(i).code))
})

it.each(choices)('$name · lze sestavit z palety bez řádků Pythonu v políčkách',({index})=>{
  const w=new B.Workspace() as B.WorkspaceSvg
  try{
    const {code}=example(index)
    const {main}=restore(w,{code})
    const result=compile(w,main)
    expect(result.issues).toEqual([])
    expect(result.disconnected).toBe(0)
    expect(result.code).toBe(code)
    const names=symbols(w,result.visited)
    const imports=code.split('\n').filter(l=>l.startsWith('from ')).join('\n')
    const offered=new Set(activeCategories().flatMap(([group])=>palette(group,'',names,new Set(),imports))
      .filter(item=>item.type).map(item=>variant(item.type,item.extraState)))
    for(const block of w.getAllBlocks(false)){
      if(block===main)continue
      if(block.isShadow()){
        // Only literal text and numbers belong in the editable white slots.
        expect(block.getFieldValue('v'),codeOf(block.getParent())).toMatch(/^(?:-?\d+(?:\.\d+)?|0x[\da-fA-F]+|"[^"]*")$/)
        continue
      }
      const shape=block.saveExtraState?.() as any
      const tag=variant(block.type,shape)
      expect(kind(block)).not.toBe('raw')
      if(shape?.op==='symbol'){
        const local=visibleNames(names,block)
        const symbolsInPalette=palette('Proměnné a seznamy › Moje názvy','',local,new Set(),imports)
        expect(symbolsInPalette.some(item=>item.extraState?.op==='symbol'&&item.extraState.name===shape.name),codeOf(block)).toBe(true)
      }else expect(offered.has(tag),tag+' · '+codeOf(block)).toBe(true)
      if(['read','analog','write','on','off','toggle','appendItem','duty','servoAngle','freq'].includes(kind(block))){
        const id=kind(block)
        const target=block.getFieldValue(['read','analog'].includes(id)?'f1':'f0')
        const expected={read:'button',analog:'adc',appendItem:'list',freq:'pwm',duty:'pwm',servoAngle:'pwm'}[id]||'led'
        expect(visibleNames(names,block).get(target)?.id,codeOf(block)).toBe(expected)
      }
      for(const input of block.inputList)for(const field of input.fieldRow){
        if(!/^f\d+$/.test(field.name||''))continue
        const v=String(field.getValue())
        if(kind(block)==='import'&&field.name!=='f0'){
          expect(v).toMatch(/^\w+(?: as \w+)?$/)
          continue
        }
        expect(v,kind(block)).toMatch(/^(?:\w+(?:, \w+)*|Pin\.PULL_(?:UP|DOWN)|)$/)
      }
    }
    const layout={...B.serialization.workspaces.save(w),version:2,lines:result.mapping}
    w.clear()
    expect(compile(w,restore(w,{code,layout}).main).code).toBe(result.code)
  }finally{w.dispose()}
})

it('vnořené čtení joysticku zůstane výpisem se třemi bloky čtení',()=>{
  const text='print(osa_x.read_u16(), osa_y.read_u16(), stisk.value())'
  const {id,fields}=matchLine(text)
  expect(id).toBe('print')
  const w=new B.Workspace()
  try{
    const output=B.serialization.blocks.append(state(id,fields),w)
    expect(codeOf(output)).toBe(text)
    expect([0,1,2].map(n=>output.getInputTargetBlock('a'+n)?.getFieldValue('name')))
      .toEqual(['osa_x','osa_y','stisk'])
    expect(w.getBlocksByType('pi_write',false)).toHaveLength(0)
  }finally{w.dispose()}
})

it.each([
  ['print(tlacitko.value())','print'],
  ['print("a.value(1)")','print'],
  ['led.value(tlacitko.value())','write'],
  ['stav = tlacitko.value()','read'],
  ['led.value(1) + jine(2)','raw'],
  ['print(zvuk.freq())','print'],
  ['print(svetlo.read_u16())','print']
])('rozpozná vnější příkaz %s',(text,id)=>{
  const parsed=matchLine(text)
  expect(parsed.id).toBe(id)
  const w=new B.Workspace()
  try{expect(codeOf(B.serialization.blocks.append(state(id,parsed.fields),w))).toBe(text)}
  finally{w.dispose()}
})
