import * as B from 'blockly/core'
import {afterEach, expect, it} from 'vitest'
import {fragments} from './LessonBlocks'
import {choices} from './ProjectChoices'
import {carChoices} from './carProjects'
import {lesson} from './lesson'
import {compile, restore} from './flow'
import {commandTree, onlyVisible, activeCategories, activeComponents, filledCategories, initBlocks, namedParts, palette, placesOf, symbols, type Index} from './values'
import {setPlatform} from './platform'
import {carById, familyOf} from './picar'
import {activeSections, activeTree, hiddenParts, libraryGroup, places} from './shelves'
import {wireParts} from './wiredParts'

initBlocks()
afterEach(()=>setPlatform('pico'))
const names=(...items:[string,string,string[]?][]):Index=>new Map(items.map(([name,id,parts])=>[name,{name,id,parts,args:[],label:id,color:'#824da5'}]))
const none=new Set<string>()
const commands=(group:string,idx:Index=new Map(),available?:string)=>palette(group,'',idx,none,available).filter(item=>item.type).map(item=>item.extraState?.name||item.type.slice(3))
const headings=(group:string,idx:Index,available?:string)=>palette(group,'',idx,none,available).filter(item=>item.kind==='label').map(item=>item.text)

it.each(['pico','picar'] as const)('prázdný projekt %s nabídne jen kategorie s bloky a připojení komponent',mode=>{
  setPlatform(mode)
  const filled=filledCategories(names(),none,'')
  for(const [group] of activeCategories())
    expect(filled.has(group),group).toBe(['Připojení komponent',libraryGroup].includes(group)||palette(group,'',names(),none,'').some(item=>item.type))
  for(const group of ['Importy knihoven','Připojení komponent','Smyčky','Podmínky'])expect(filled.has(group),group).toBe(true)
  for(const group of ['Proměnné a seznamy › Moje názvy','Čas','Čtení','Ovládání','Kamera'])expect(filled.has(group),group).toBe(false)
})
it('kategorie se objeví s importem a pojmenovanou součástkou',()=>{
  setPlatform('picar')
  const library='from picarx import Picarx'
  expect(filledCategories(names(),none,library).has('Ovládání')).toBe(false)
  const ready=filledCategories(names(['auto','car_picarx']),none,library)
  for(const group of ['Ovládání','Ovládání › Jízda','Čtení › Čidla auta','Kamera › Natočení kamery','Proměnné a seznamy › Moje názvy'])expect(ready.has(group),group).toBe(true)
  for(const group of ['Ovládání › LED a výstupy','Ovládání › Bzučák','Zvuk a řeč','Kamera › Rozpoznávání'])expect(ready.has(group),group).toBe(false)
})
it('připojení komponent bez importů nabídne knihovny s tlačítkem',()=>{
  setPlatform('picar')
  expect(palette('Připojení komponent','',names(),none,'').map(item=>item.callbackKey).filter(Boolean))
    .toEqual(['add-gpiozero.LED','add-picarx.Picarx','add-pie_pi.SHT31','explain-imports'])
})
it.each(['pico','picar'] as const)('%s · každý blok má místo ve stromu a u každé součástky, která mu rozumí',mode=>{
  setPlatform(mode)
  const paths=new Set(activeCategories().map(([path])=>path)),lost:string[]=[]
  for(const item of palette('*','',names())){
    if(!item.type)continue
    const label=item.type+' '+(item.extraState?.name||'')
    for(const place of placesOf(item,item.raw))if(!paths.has(place.path))lost.push(label+' → '+place.path)
    const command=carById[item.extraState?.name||item.type.slice(3)]
    if(!command||command.makes)continue
    for(const family of command.args.map(familyOf).filter(Boolean).flatMap(all=>all.split('|')))
      if(!placesOf(item,item.raw,[{type:family}]).some(place=>place.order>=0))lost.push(label+' · '+family)
  }
  expect(lost).toEqual([])
  for(const {path} of activeSections())expect(paths.has(path),path).toBe(true)
})
it.each(['pico','picar'] as const)('%s · hlavní kategorie obsahuje vše z podkategorií a žádná není prázdná',mode=>{
  setPlatform(mode)
  for(const {name,subs} of activeTree()){
    // The student fills this one, its blocks come from the library.
    if(name===libraryGroup)continue
    const all=new Set(commands(name))
    expect(all.size,name).toBeGreaterThan(0)
    for(const sub of subs){
      if(/Moje/.test(sub))continue
      const inner=commands(sub)
      expect(inner.length,sub).toBeGreaterThan(0)
      for(const command of inner)expect(all.has(command),sub+' · '+command).toBe(true)
    }
  }
})
it('společné příkazy pro PWM a výstup jsou u každé součástky na Picu',()=>{
  const power=['percent','duty','freq','deinit'],digital=['on','off','toggle','write']
  for(const group of ['LED','Výstupy','Serva a motory','Bzučák'])
    expect(commands('Ovládání › '+group),group).toEqual(expect.arrayContaining([...power,...digital]))
  expect(commands('Ovládání › Serva a motory')).toEqual(expect.arrayContaining(['servoAngle','turnSteps']))
  expect(headings('Ovládání › Displeje',names())).toHaveLength(4)
})
it('zapojení zúží nabídku na připojenou součástku, neznámé nechá všude',()=>{
  const code='from machine import Pin, PWM'
  const shown=(...parts:string[])=>[...filledCategories(names(['x','pwm',parts]),none,code)].filter(path=>path.startsWith('Ovládání › ')).map(path=>path.slice(11))
  expect(shown('servo')).toEqual(['Serva a motory'])
  expect(shown('buzz')).toEqual(['Bzučák'])
  expect(shown('led','npn')).toEqual(['LED'])
  expect(shown()).toEqual(['LED','Výstupy','Serva a motory','Bzučák'])
  expect(shown('res')).toEqual(shown())
  expect(headings('Ovládání › Serva a motory',names(['x','pwm',['servo']]),code)).toEqual(['Servo'])
})
it.each(['pico','picar'] as const)('%s · globální je u funkcí i u proměnných',mode=>{
  setPlatform(mode)
  expect(places('global',[],'Funkce').map(p=>p.path)).toEqual(['Funkce','Proměnné a seznamy'])
})
it('zastav patří tam, kde má program součástku',()=>{
  setPlatform('picar')
  const both='from gpiozero import LED\nfrom picarx import Picarx\nfrom robot_hat import LED'
  const stop=(part:string)=>activeCategories().map(([path])=>path).filter(path=>path.includes('›')&&commands(path,names(['x',part]),both).includes('car_stop'))
  expect(stop('car_picarx')).toEqual(['Ovládání › Jízda'])
  expect(stop('car_gtone')).toEqual(['Ovládání › Bzučák','Zvuk a řeč › Bzučák'])
})
const lessons=[...choices.map(c=>({...c,mode:'pico' as const})),...carChoices.map(c=>({...c,mode:'picar' as const}))]
it.each(lessons)('$mode · $name · návod posílá do kategorie, kterou nabídka v projektu ukazuje',({index,mode})=>{
  setPlatform(mode)
  const {project}=lesson(index)!,w=new B.Workspace() as B.WorkspaceSvg
  try{
    const {main}=restore(w,{code:project.code}),result=compile(w,main),idx=symbols(w,result.visited)
    wireParts(idx,project.circuit)
    const filled=filledCategories(idx,none,result.code.split('\n').filter(l=>/^(from |import )/.test(l)).join('\n'))
    for(const {steps} of fragments(project.code,1,project.code.split('\n').length,project.circuit))for(const step of steps)
      for(const {group,title} of [step,...step.values])
        if(!/Moje/.test(group))expect(filled.has(group),group+' · '+title).toBe(true)
  }finally{w.dispose()}
})
it.each(['pico','picar'] as const)('%s · skrytá součástka nezanechá prázdnou kategorii ani při vypnutém oku',mode=>{
  setPlatform(mode)
  for(const type of Object.keys(activeComponents())){
    const hidden=new Set([type]),filled=filledCategories(names(),hidden)
    for(const path of filled)if(path!==libraryGroup)expect(palette(path,'',names(),hidden).some(item=>item.type),type+' · '+path).toBe(true)
  }
  const part=mode==='pico'?'wifi_station':'car_gbuzzer'
  if(mode==='pico')expect(filledCategories(names(),new Set([part])).has('Ovládání › Wi-Fi')).toBe(false)
  else expect(palette('Ovládání › Bzučák','',names(),new Set([part])).some(item=>/Aktivní/.test(item.text||''))).toBe(false)
})
it('skrytý druh součástky zmizí ze všech kategorií',()=>{
  const code='from machine import Pin, PWM',idx=names(['x','pwm'],['y','led'])
  expect([...filledCategories(idx,new Set(['pwm','led']),code)].some(path=>path.startsWith('Ovládání'))).toBe(false)
  expect(namedParts(idx).map(item=>item.type)).toEqual(['pwm','led'])
  expect(activeComponents().pwm).toBeTruthy()
})
it.each(['pico','picar'] as const)('%s · projekt může skrýt kategorii i jednotlivý příkaz',mode=>{
  setPlatform(mode)
  const shown=(group:string,query:string,keys:string[])=>onlyVisible(palette(group,query,names(),none),new Set(keys)).filter(item=>item.type).map(item=>item.type)
  expect(shown('Smyčky','',['b:range'])).not.toContain('pi_range')
  expect(shown('Smyčky','',['b:range']).length).toBe(shown('Smyčky','',[]).length-1)
  expect(shown('','opakuj',['c:loops'])).not.toContain('pi_range')
  const filled=filledCategories(names(),new Set(['c:control','c:parts','c:library','b:item']))
  for(const path of ['Ovládání','Ovládání › Displeje','Připojení komponent',libraryGroup])expect(filled.has(path),path).toBe(false)
  expect(filled.has('Smyčky')).toBe(true)
  expect(onlyVisible(palette('Smyčky','',names(),none),new Set(['c:loops']))[0].text).toContain('skryté')
  expect([...hiddenParts(new Set(['led','c:loops','b:on','l:Hry','i:x']))]).toEqual(['led'])
  // Every block of the menu can be found in the list and has a name to read.
  const tree=commandTree()
  expect(tree.at(-1)!.id).toBe('library')
  for(const {id,commands} of tree)for(const {name,key} of commands)expect(name,id+' '+key).toMatch(/\S/)
  expect(tree.find(x=>x.id==='loops')!.commands.map(c=>c.key)).toContain('range')
})
