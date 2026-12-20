import {it,expect} from 'vitest'
import {choices} from './ProjectChoices'
import {lesson,restart} from './lesson'
import {initBlocks} from './values'
import {fragments} from './LessonBlocks'
import {placementAt} from './placement'
import {purpose} from './partPurpose'
import {example,kinds} from './model'

initBlocks()
it.each(choices)('$name · úplný návod, bloky a osazení',({index})=>{
  const {program,hardware,project}=lesson(index)!
  expect(program[0].start).toBe(1)
  expect(program.length).toBeGreaterThan(1)
  for(const {start,end,body} of program){
    expect(body.length).toBeGreaterThan(55)
    const blocks=fragments(project.code,start,end)
    expect(blocks.length).toBeGreaterThan(0)
    for(const entry of blocks)expect(entry.label).not.toContain('undefined')
  }
  const {parts,wires}=project.circuit
  expect(hardware.length).toBe(parts.length+wires.length)
  parts.forEach((p,i)=>{
    const at=placementAt(p.type,p.pins[0],{parts:parts.slice(0,i),wires:[]},undefined,undefined,false,0,p)
    expect(at).toEqual({error:'',pins:p.pins})
  })
})
it('wiki zahrnuje celý katalog',()=>{
  for(const id of Object.keys(kinds))expect(purpose[id],id).toBeTruthy()
})
it('restart nemění druhou část ani vzor',()=>{
  const project={...example(3),layout:{version:2},breakpoints:[1]}
  const empty={parts:[],wires:[]}
  expect({...project,...restart(3,'circuit')}).toEqual({...project,circuit:empty})
  expect({...project,...restart(3,'code')}).toEqual({...project,code:'',layout:undefined,breakpoints:[]})
  const cleared={...project,...restart(3,'both')}
  expect(cleared.circuit).toEqual(empty)
  expect(cleared.code).toBe('')
  const restored={...cleared,...restart(3,'restore')}
  expect(restored.circuit).toEqual(project.circuit)
  expect(restored.code).toBe(project.code)
  expect(restored.circuit).not.toBe(project.circuit)
  expect(lesson(6)).toBeUndefined()
})
