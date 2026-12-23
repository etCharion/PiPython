import {it,expect} from 'vitest'
import * as B from 'blockly/core'
import {defs,render} from './python'
import {initBlocks,codeOf} from './values'
import {previewCode,wikiBlocks} from './wikiBlocks'
import {wikiText} from './wikiText'
import {removalOptions} from './shapes'

initBlocks()
const entries=wikiBlocks()
it('wiki zahrnuje i hodnoty, sdružené bloky a obě podoby n-tice',()=>{
  expect(entries.filter(e=>e.id==='tuple').map(e=>e.output)).toEqual([false,true])
  for(const id of ['else','elif','pairs','rangeStep','finally','except'])
    expect(entries.some(e=>e.related.includes(id))).toBe(true)
  expect(entries.some(e=>e.id==='compare')).toBe(true)
})
it.each(entries)('$title · $key',entry=>{
  const w=new B.Workspace()
  try{
    const b=B.serialization.blocks.append(entry.data,w)
    expect(!!b.outputConnection).toBe(entry.output)
    expect(wikiText(entry.textKey).length,entry.textKey).toBeGreaterThan(45)
    expect(previewCode(b)).not.toContain('___')
    if(!entry.output&&defs[entry.id]&&!['call','wifi_connect','def'].includes(entry.id)&&entry.textKey!=='wifi_config')
      expect(codeOf(b)).toBe(render(defs[entry.id]))
    if(entry.id==='tuple'){
      expect(codeOf(b)).toContain('(440, 500)')
      removalOptions(b)[1].callback()
      expect(codeOf(b)).toContain('(440,)')
    }
  }finally{w.dispose()}
})

import {registry} from './registry'
import {partBlocks,passiveMistakes} from './wikiParts'
import {searchBlocks} from './wikiBlocks'
import {blockTopic,topicNames} from './wikiLinks'
import {checks,inspect} from './python'
import {compile,restore} from './flow'
import {forms} from './wikiForms'
import {principles,glossary} from './wikiBasics'
import {purpose} from './partPurpose'

it('odkazuje pouze na existující témata a má odlišné názvy bloků',()=>{
  const names=topicNames()
  const ids=entries.map(blockTopic)
  expect(ids.filter((id,i)=>ids.indexOf(id)!==i)).toEqual([])
  expect(entries.filter(e=>e.title.startsWith('…'))).toEqual([])
  for(const text of [...principles,...glossary].map(p=>p.text).concat(Object.values(purpose),entries.map(e=>wikiText(e.textKey)))){
    for(const [,id] of text.matchAll(/\[\[([^|\]]+)/g))expect(names.has(id),id).toBe(true)
  }
})
it.each(Object.values(registry))('$title · příklad a typická chyba',p=>{
  const program=partBlocks[p.id]
  if(!p.needs.length){expect(passiveMistakes[p.id]?.length).toBeGreaterThan(15);return}
  expect(program?.mistake.length).toBeGreaterThan(15)
  expect(inspect(program.example).errors,program.example).toEqual([])
  for(const key of [program.make,...program.use]){
    expect(defs[key],key).toBeTruthy()
    expect(topicNames().has('b:'+key),key).toBe(true)
  }
})
it.each([
  ['pauza','ms'],['počkej','ms'],['zpoždění','ms'],['delay','ms'],['sleep_ms','ms'],
  ['dvojice','tuple'],['cyklus','range'],['rozsviTit','led'],['změření','adc'],
  ['proměnná','set'],['napiš','print'],['jas','pwm'],['náhoda','randint'],
  ['když','if'],['zhasnout','off'],['stisk','button'],['nekonečná smyčka','forever']
])('hledání %s nabízí %s', (q,id)=>{
  expect(searchBlocks(entries,q).slice(0,3).map(e=>e.id)).toContain(id)
})
it.each(Object.entries(partBlocks))('ukázka dílu %s projde i jako bloky',(_,{example})=>{
  const w=new B.Workspace() as B.WorkspaceSvg
  try{
    const result=compile(w,restore(w,{code:example}).main)
    expect(result.code).toBe(example)
    expect(result.issues).toEqual([])
    expect(checks(example)).toEqual([])
  }finally{w.dispose()}
})
it('skloňované pojmy vedou na existující heslo a žádný tvar nepatří dvěma pojmům',()=>{
  const seen=new Map<string,string>()
  for(const [id,list] of Object.entries(forms)){
    expect(glossary.some(g=>g.id===id),id).toBe(true)
    for(const form of list.split(', ')){
      expect(seen.get(form),form).toBeUndefined()
      seen.set(form,id)
    }
  }
})
it('nabídne základní ovládání LED jako první',()=>{
  expect(searchBlocks(entries,'led').slice(0,4).map(e=>e.id)).toEqual(['led','on','off','toggle'])
})

import {describeBlock} from './BlockHelp'
it('nápověda u každého bloku vede na odpovídající text ve wiki',()=>{
  const w=new B.Workspace()
  try{
    for(const entry of entries){
      const b=B.serialization.blocks.append(entry.data,w)
      const info=describeBlock(b)
      expect(info.topic,entry.key).toBe(blockTopic(entry))
      expect(info.text,entry.key).toBe(wikiText(entry.textKey))
    }
  }finally{w.dispose()}
})
it('různá hesla mají odlišné vysvětlení',()=>{
  const seen=new Map<string,string>()
  for(const entry of entries){
    const text=wikiText(entry.textKey)
    expect(seen.get(text)??entry.textKey,entry.key).toBe(entry.textKey)
    seen.set(text,entry.textKey)
  }
})

import {principleBlocks,principleUse,useOf} from './wikiUse'
import {programBlocks} from './LessonBlocks'
import {setPlatform} from './platform'
it('každý princip vysvětlí obecné využití a jeho ukázka má bloky',()=>{
  expect(Object.keys(principleUse).sort()).toEqual(principles.map(p=>p.id).sort())
  for(const p of principles){
    expect(principleUse[p.id].length,p.id).toBeGreaterThan(100)
    if(p.code)expect(programBlocks(p.code).length,p.id).toBeGreaterThan(0)
  }
  for(const id of Object.keys(principleBlocks))expect(principles.some(p=>p.id===id),id).toBe(true)
  for(const [id,part] of Object.entries(partBlocks))expect(programBlocks(part.example).length,id).toBeGreaterThan(0)
})
it('nápověda ke každému bloku má obecné využití i ukázku z bloků, u auta bez zmínek o Picu',()=>{
  try{
    for(const platform of ['pico','picar'] as const){
      setPlatform(platform)
      const w=new B.Workspace()
      for(const entry of wikiBlocks()){
        expect(useOf(entry),entry.key).toMatch(/.{60}/)
        const info=describeBlock(B.serialization.blocks.append(entry.data,w))
        expect(info.use,entry.key).toMatch(/.{60}/)
        expect(programBlocks(info.example).length,entry.key).toBeGreaterThan(0)
        if(platform==='picar')expect(info.use).not.toMatch(/\bPic[aou]\b|GP\d|MicroPython/)
      }
      w.dispose()
    }
  }finally{setPlatform('pico')}
})
