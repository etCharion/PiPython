import { expect, it } from 'vitest'
import * as B from 'blockly/core'
import { example, analyze, inputs } from './model'
import { initBlocks } from './values'
import { restore, compile } from './flow'
import { defs, matchLine, render, checks } from './python'
import { placementAt } from './placement'

initBlocks()
for(let n=17;n<=24;n++){
  const p=example(n)
  it(p.name,()=>{
    expect(analyze(p.circuit,p.code).errors).toEqual([])
    expect(checks(p.code)).toEqual([])
    const w=new B.Workspace() as B.WorkspaceSvg
    const {main}=restore(w,p)
    const result=compile(w,main)
    expect(result.issues).toEqual([])
    expect(result.code).toBe(p.code)
    w.dispose()
  })
}
it('Převod příkazů včetně masek',()=>{
  for(const id of ['bar','bars','level','shift','sendByte','seven','digit','segments','lcd','lcdLine','backlight','climate','sampleDHT','relative','celsius','ranger','readCm']){
    const source=render(defs[id])
    expect(matchLine(source)).toEqual({id,fields:defs[id].defaults})
  }
})
it('Samostatné rezistory a rozteč',()=>{
  for(const n of [17,19]){
    const {circuit,code}=example(n)
    const part=circuit.parts[0]
    expect(placementAt(part.type,'E14',example(6).circuit).pins).toEqual(part.pins)
    circuit.parts.pop()
    expect(analyze(circuit,code).errors.join()).toContain('rezistor')
  }
})
it('Bez napájení není LCD na sběrnici',()=>{
  const {circuit,code}=example(23)
  expect(inputs(analyze(circuit,code).links)['4:5:98']).toBe(1)
  circuit.wires.pop()
  expect(inputs(analyze(circuit,code).links)['4:5:98']).toBeUndefined()
})

it('Čerpadlo nesmí být připojené na GPIO ani bez ochrany',()=>{
  const {circuit,code}=example(24)
  circuit.parts.pop()
  expect(analyze(circuit,code).errors.join()).toContain('diodu')
  circuit.wires.push({a:'P1',b:'C22',color:'red'})
  expect(analyze(circuit,code).errors.join()).toContain('samostatný zdroj')
})
it('Obrácený kondenzátor a 1N5819',()=>{
  const {circuit,code}=example(24)
  circuit.parts.find(p=>p.type==='cap')!.pins.reverse()
  circuit.parts.push({type:'diode',id:'8',pins:['D22','D23'],value:0})
  const errors=analyze(circuit,code).errors.join()
  expect(errors).toContain('polaritu')
  expect(errors).toContain('katodu')
})
