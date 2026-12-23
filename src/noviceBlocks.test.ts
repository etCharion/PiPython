import {it,expect} from 'vitest'
import * as B from 'blockly/core'
import {compile, restore, syncImports} from './flow'
import {imports,matchLine} from './python'
import {codeOf,expression,initBlocks,palette,state,symbols} from './values'

initBlocks()
it.each([
  ['body[0] = body[0] + 1','setItem'],['d["k"] = 2','setItem'],['zbyva -= 1','decrease'],
  ['text += str(x)','increase'],['led = Pin("LED", Pin.OUT)','ledOnboard'],['cip = ADC(4)','chipADC'],
  ['body.insert(0, 5)','insertItem'],['body.remove(5)','removeItem'],['body.sort()','sortList'],
  ['body.pop()','popLast'],['print(end=".")','endOnly'],['body.pop(0)','popItem'],['del body[0]','delItem'],['x, y = bod','unpack'],['return','retEmpty'],
  ['except ValueError as e:','catchAs'],['print(x, end="")','printEnd'],['vystup.deinit()','deinit'],['sleep_us(10)','us'],['pass','pass'],['print()','printEmpty'],['x *= 2','multiply'],['except ValueError:','catchType'],
])('%s je příkaz %s',(source,id)=>{
  const w=new B.Workspace()
  try{
    const parsed=matchLine(source)
    expect(parsed.id).toBe(id)
    const b=B.serialization.blocks.append(state(parsed.id,parsed.fields),w)
    expect(codeOf(b)).toBe(source)
  }finally{w.dispose()}
})
it.each(['min(a, b)','max(a, b)','min(max(jas, 0), 100)','round(3.14, 1)','sqrt(25)','sorted(body)',
  'body.index(2)','body.pop(0)','body.pop()','f"Body {body}"','text.split(",")','text.split()','text.upper()',
  '-x','None','ticks_us()','x in body','x not in body'])('%s se obnoví jako výraz',source=>{
  const w=new B.Workspace()
  try{
    const e=expression(source)
    expect(e.extraState.op).not.toBe('call')
    expect(codeOf(B.serialization.blocks.append(e,w))).toBe(source)
  }finally{w.dispose()}
})
it('prázdná paleta nabízí vložení konkrétního importu a zpřístupní bloky',()=>{
  const w=new B.Workspace() as B.WorkspaceSvg
  try{
    const {main}=restore(w,{code:''})
    // The category of time is hidden without its import, the search still offers it.
    for(const [group,query,member,first] of [['Připojení komponent','','machine.Pin','pi_ledOnboard'],['Čas','čekej','time.sleep_ms','pi_ms']]){
      const entries=()=>palette(query?'':group,query,symbols(w),new Set(),compile(w,main).code)
      expect(entries().some(b=>b.callbackKey==='add-'+member),group+JSON.stringify(entries().map(b=>b.type))).toBe(true)
      syncImports(w,main,'from '+member.replace('.',' import '))
      expect(entries().find(x=>x.type).type).toBe(first)
    }
    expect(w.getBlocksByType('pi_import',false)).toHaveLength(2)
    const empty=palette('','prázdný seznam',symbols(w)).find(x=>x.type==='pi_list'&&x.extraState.args.length===0)
    const list=B.serialization.blocks.append(empty,w)
    list.setFieldValue('melodie','f0')
    expect(codeOf(list)).toBe('melodie = []')
    expect(imports('sqrt(2)')).toEqual(['from math import sqrt'])
  }finally{w.dispose()}
})

it('vestavěná LED funguje jako digitální výstup a ADC čipu jako analogový vstup',()=>{
  const w=new B.Workspace() as B.WorkspaceSvg
  try{
    const code='from machine import Pin, ADC\nled = Pin("LED", Pin.OUT)\ncip = ADC(4)\nled.toggle()\nprint(cip.read_u16())'
    const {main}=restore(w,{code})
    const result=compile(w,main)
    expect(result.code).toBe(code)
    expect(result.issues).toEqual([])
    const names=symbols(w,result.visited)
    expect(names.get('led')?.id).toBe('led')
    expect(names.get('cip')?.id).toBe('adc')
    expect(palette('Ovládání › LED','',names,new Set(),code).some(x=>x.type==='pi_toggle'&&x.fields.f0==='led')).toBe(true)
  }finally{w.dispose()}
})
