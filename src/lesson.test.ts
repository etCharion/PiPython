import {it,expect} from 'vitest'
import {choices} from './ProjectChoices'
import {lesson,restart} from './lesson'
import {initBlocks} from './values'
import {fragments} from './LessonBlocks'
import {placementAt} from './placement'
import {purpose} from './partPurpose'
import {example,kinds} from './model'

import {glossary} from './wikiBasics'
import {logicTree} from './Logic'
import {codeStatus} from './checkLesson'
import {remaining} from './lesson'

initBlocks()
it.each(choices)('$name · ověření kódu a zapojení',({index})=>{
  const course=lesson(index)!
  const {project,hardware}=course
  for(const term of course.terms)expect(glossary.some(g=>g.id===term),term).toBe(true)
  const rename=project.code.match(/^(\w+) = /m)?.[1]
  const code=rename?project.code.replace(new RegExp('\\b'+rename+'\\b','g'),'mojeJmeno'):project.code
  for(const sample of [code,project.code]){
    expect(codeStatus(course,sample).every(s=>s.startsWith('✓'))).toBe(true)
  }
  expect(codeStatus(course,'')[0]).toContain('Chybí')
  expect(hardware.every(step=>remaining(step,project.circuit).length===0)).toBe(true)
  if(course.choice.difficulty.startsWith('Programování 1'))expect(hardware.length).toBeLessThanOrEqual(10)
  const changed=code.replace(/Pin\(\d+/, 'Pin(99')
  if(changed!==code)expect(codeStatus(course,changed).join(' ')).toContain('Pin(99')
})

it('kontrola neignoruje odsazení, mezery v textu ani přebytečný výpis',()=>{
  const course=lesson(36)!
  const {code}=course.project
  for(const bad of [code.replace('    ','  '),code.replace('Hotovo','Ho tovo'),code+'\nprint(i)']){
    expect(codeStatus(course,bad).some(s=>!s.startsWith('✓'))).toBe(true)
  }
  expect(codeStatus(course,code.replace('print(i)','print( i ) # výpis')).every(s=>s.startsWith('✓'))).toBe(true)
})
it('Stmívač připouští jiné pořadí jmen importu',()=>{
  const course=lesson(15)!
  const code=course.project.code.replace(/^from machine import (.*)/m,(_,names)=>'from machine import '+names.split(', ').reverse().join(', '))
  expect(code).not.toBe(course.project.code)
  expect(codeStatus(course,code).every(s=>s.startsWith('✓'))).toBe(true)
})
it('diagram zachová každou větev právě jednou a skládá opakování',()=>{
  const lines=['def hra():','    try:','        for i in range(3):','            if i:','                break',
    '            elif x:','                return 0','            else:','                print(i)',
    '        else:','            return 1','    except ValueError:','        print(1)','    else:','        print(2)',
    '    finally:','        print(3)']
  function flatten(tree:ReturnType<typeof logicTree>):string[]{
    return tree.flatMap(n=>[...n.text,...flatten(n.children),...flatten(n.branches)])
  }
  expect(flatten(logicTree(lines,[{end:lines.length}]))).toEqual(lines.map(s=>s.trim()))
  const music=lesson(4)!
  function count(nodes:ReturnType<typeof logicTree>):number{
    return nodes.reduce((sum,n)=>sum+1+count(n.children)+count(n.branches),0)
  }
  expect(count(logicTree(music.lines,music.program))).toBeLessThanOrEqual(8)
  expect(lesson(17)!.hardware).toHaveLength(5)
})
it.each(choices)('$name · úplný návod, bloky a osazení',({index})=>{
  const {program,hardware,project}=lesson(index)!
  expect(program[0].start).toBe(1)
  expect(program.length).toBeGreaterThan(1)
  for(const {start,end,steps,why,tryIt} of program){
    expect([...steps,why,tryIt].join(' ').length).toBeGreaterThan(55)
    expect(why.trim().length).toBeGreaterThan(10)
    expect(steps.length).toBeGreaterThan(0)
    expect(steps.length).toBeLessThanOrEqual(5)
    for(const instruction of steps)expect(instruction.split(/\s+/).length,instruction).toBeLessThanOrEqual(25)
    const blocks=fragments(project.code,start,end)
    expect(blocks.length).toBeGreaterThan(0)
    for(const entry of blocks)expect(entry.label).not.toContain('undefined')
  }
  const {parts,wires}=project.circuit
  expect(hardware.flatMap(h=>h.targets).length).toBe(parts.length+wires.length)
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
