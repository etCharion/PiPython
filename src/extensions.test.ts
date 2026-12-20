import {resistor} from './Electronics'
import {registry} from './registry'
import {it,expect} from 'vitest'
import {analyze,example,inputs,kinds,titles} from './model'
import {importedParts} from './Catalog'
import {extensions} from './extensions'
import {choices} from './ProjectChoices'
import {initBlocks} from './values'
import * as B from 'blockly/core'
import {restore,compile} from './flow'
initBlocks()

for(const [type,d] of Object.entries(extensions))it(d.title,()=>{
  const index=25+Object.keys(extensions).indexOf(type)
  const project=JSON.parse(JSON.stringify(example(index)))
  const {circuit,code}=project
  expect(choices.find(x=>x.index===index)?.name).toBe(titles[index])
  expect(kinds[type][1]).toHaveLength(d.example.length)
  expect(importedParts(code)(type)).toBe(true)
  for(const name of d.imports)expect(importedParts('from machine import '+name)(type)).toBe(true)
  const result=analyze(circuit,code)
  expect(result.errors).toEqual([])
  if(type==='stick')expect(inputs(result.links)).toMatchObject({26:32768,27:32768,2:1})
  const w=new B.Workspace() as B.WorkspaceSvg
  const {main}=restore(w,{code})
  const actions={motor:'duty',servo:'servoAngle',bridgeDC:'on',stepper:'turnSteps',npn:'toggle',stick:'adc',strip:'pixelRGB',keypad:'keyRead',oled:'drawText'}
  expect(w.getBlocksByType('pi_'+actions[type],false).length).toBeGreaterThan(0)
  const layout={...B.serialization.workspaces.save(w),version:2}
  const generated=compile(w,main).code
  w.clear()
  expect(compile(w,restore(w,{code,layout}).main).code).toBe(generated)
  expect(generated.replaceAll('\n\n','\n')).toBe(code.replaceAll('\n\n','\n'))
  w.dispose()
  const part=circuit.parts.find(p=>p.type===type)
  part.pins[1]=part.pins[0]
  expect(analyze(circuit,code).errors.length).toBeGreaterThan(0)
})

it('ověří barvy, toleranci a meze výpočtu',()=>{
  expect(resistor(2.1,3)).toMatchObject({ohms:470,bands:[4,7,1]})
  expect(resistor(3.3,1)).toBeUndefined()
  expect(resistor(2,0)).toBeUndefined()
})
it('katalog pokrývá všechny díly',()=>{
  for(const [id,[title,pins]] of Object.entries(kinds)){
    expect(registry[id].title).toBe(title)
    expect(registry[id].ends).toHaveLength(pins.length)
    expect(registry[id].needs).toBeDefined()
  }
})
