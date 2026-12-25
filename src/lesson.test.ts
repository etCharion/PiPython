import {it,expect} from 'vitest'
import {choices} from './ProjectChoices'
import {isSample,lesson,restart} from './lesson'
import {carExample,firstCar} from './carProjects'
import {initBlocks} from './values'
import {fragments} from './LessonBlocks'
import {placementAt} from './placement'
import {purpose} from './partPurpose'
import {analyze,example,kinds,type Circuit} from './model'
import {branches} from './branches'
import {connections} from './connections'

import {glossary} from './wikiBasics'
import {logicTree,question,similar} from './Logic'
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
  if(course.choice.program===1)expect(hardware.length).toBeLessThanOrEqual(10)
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
  let last=0
  for(const {start,end,steps,why,tryIt} of program){
    expect([...steps,why,tryIt].join(' ').length).toBeGreaterThan(55)
    expect(why.trim().length).toBeGreaterThan(10)
    expect(steps.length).toBeGreaterThan(0)
    expect(steps.length).toBeLessThanOrEqual(5)
    for(const instruction of steps)expect(instruction.split(/\s+/).length,instruction).toBeLessThanOrEqual(25)
    const blocks=fragments(project.code,start,end)
    expect(blocks.length).toBeGreaterThan(0)
    for(const entry of blocks){
      expect(entry.label).not.toContain('undefined')
      for(const row of entry.steps){
        if(row.where.startsWith('Doplň větev'))expect(row.number).toBeLessThanOrEqual(last)
        else expect(row.number).toBe(++last)
        expect(row.where).not.toMatch(/undefined|č\. 0$/)
        for(const part of [row,...row.values]){
          expect(part.title).not.toMatch(/Přidat prvek|undefined/)
          expect(part.title.trim()).not.toBe('')
          expect(part.group).toBeTruthy()
        }
      }
    }
  }
  const {parts,wires}=project.circuit
  expect(hardware.flatMap(h=>h.targets).length).toBe(parts.length+wires.length)
  parts.forEach((p,i)=>{
    const at=placementAt(p.type,p.pins[0],{parts:parts.slice(0,i),wires:[]},undefined,undefined,false,0,p)
    expect(at).toEqual({error:'',pins:p.pins})
  })
})
it('otázka ve Vyzkoušej má odpověď a krok ukazuje i příkaz, který má student vložit dovnitř',()=>{
  for(const {index,name} of choices)for(const step of lesson(index)!.program)
    if(step.tryIt?.includes('?'))expect(step.answer?.length,name+' · '+step.title).toBeGreaterThan(10)
  const first=lesson(36)!.program[0]
  expect(first.code).toBe('for i in range(10):\n    print(i)')
})
it('opakovaná dvojice dílů je jeden krok',()=>{
  const dice=lesson(2)!.hardware
  expect(dice.length).toBeLessThanOrEqual(4)
  expect(dice[0].title).toContain('6× dvojice')
  expect(dice[0].targets).toHaveLength(12)
  expect(lesson(3)!.hardware[1].targets).toHaveLength(4)
})
it('schéma sbalí jen skutečně stejné větve',()=>{
  const view=(index:number,change?:(c:Circuit)=>void)=>{
    const {circuit,code}=structuredClone(example(index))
    change?.(circuit)
    const analysis=analyze(circuit,code),nodes=connections(circuit,analysis.root)
    return {circuit,...branches(circuit,nodes,analysis.root,id=>!!analysis.links.find(l=>l.p.id===id)?.valid)}
  }
  const dice=view(2)
  expect([...dice.count.values()]).toEqual([6,6])
  expect(dice.parts.size).toBe(10)
  expect(dice.circuit.parts.filter(p=>!dice.parts.has(p.id)).map(p=>p.type)).toEqual(['res','led','button'])
  expect([...view(17).count.values()]).toEqual([10])
  // A different resistor must stay visible together with its LED.
  const odd=view(2,c=>{c.parts[4].value=1000})
  expect(odd.parts.has(odd.circuit.parts[4].id)).toBe(false)
  expect(odd.parts.has(odd.circuit.parts[5].id)).toBe(false)
  // So must a reversed LED.
  const turned=view(2,c=>{c.parts[3].pins.reverse()})
  expect(turned.parts.has(turned.circuit.parts[3].id)).toBe(false)
  for(const index of [0,1,3,15])expect(view(index).parts.size).toBe(0)
})
it('diagram čte jednoduché podmínky česky a sbalí opakování',()=>{
  const code='start = Pin(6, Pin.IN, Pin.PULL_UP)'
  expect(question('if start.value() == 0:',code)).toBe('Je start stisknuté?')
  expect(question('elif hod >= 2:','')).toBe('Je hod aspoň 2?')
  expect(question('while a and b:','')).toBe('Platí podmínka?')
  const dice=lesson(2)!
  const game=logicTree(dice.lines,dice.program).at(-1)!.children[0].children
  const first=game.findIndex(n=>n.text[0].startsWith('if hod'))
  expect(similar(game,first)).toBe(6)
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

it('recognizes a sample until the project gets its own name',()=>{
  for(const sample of [example(0),carExample(firstCar)]){
    expect(isSample({...sample,code:'print(1)'})).toBe(true)
    expect(isSample({...sample,name:'Můj projekt · '+sample.name})).toBe(false)
  }
  expect(isSample(example(6))).toBe(false)
  expect(isSample(carExample())).toBe(false)
})
