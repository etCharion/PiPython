import * as B from 'blockly/core'
import {afterEach, expect, it, vi} from 'vitest'
import {blockNames, blockText, categoryNames, lostNames, shortNames, withNames, wordNames, withNamesAll} from './names'
import {activeCategories, initBlocks, palette, wordKey} from './values'
import {carPrincipleBlocks, carPrinciples} from './carBasics'
import {guides} from './guides'
import {principles} from './wikiBasics'
import {principleBlocks} from './wikiUse'
import {wikiText} from './wikiText'
import {choices} from './ProjectChoices'
import {carChoices} from './carProjects'
import {setPlatform} from './platform'
import {defs} from './python'
import {lesson} from './lesson'
import readme from '../README.md?raw'

initBlocks()
afterEach(()=>{setPlatform('pico');vi.resetModules()})
const sources=import.meta.glob('./{lessonNotes,lessonDevices,carNotes,carBasics,piProjects,piKitProjects,piPowerProjects,wikiUse,guides}.ts',{query:'?raw',import:'default',eager:true}) as Record<string,string>

it('odkaz ukáže začátek názvu, celý blok, blok s hodnotami i tvar kategorie',()=>{
  expect(withNames('Vlož {{on}} a {{on:lampa}}.')).toBe('Vlož „zapni“ a „zapni lampa“.')
  expect(withNames('Pak {{ms:500}}, {{ms:*}} a {{range:*}}.')).toBe('Pak „čekej 500 ms“, „čekej … ms“ a „pro … v rozsahu …“.')
  expect(withNames('{{read:*}}, {{led}}, {{car_gpwmled:|GPIO18}}')).toBe('„… = přečti …“, „výstup GP“, „stmívaná LED na GPIO18“')
  expect(withNames('{{from:time}} vlož čekání. {{in:parts}} vyber LED, {{from:loops}} smyčku a z nabídky {{menu:displays}} text.'))
    .toBe('Z Času vlož čekání. V Připojení komponent vyber LED, ze Smyček smyčku a z nabídky Displeje text.')
  expect(withNamesAll({a:['{{area:main}}',1],b:{c:'{{word:branch}}'}})).toEqual({a:['Program · main',1],b:{c:'větev'}})
  // Curly brackets of Python stay.
  expect(withNames('f"Body {on}"')).toBe('f"Body {on}"')
  expect(lostNames.size).toBe(0)
})
it('každý blok bere název z tabulky a krátké názvy z něj vycházejí',()=>{
  const missing:string[]=[]
  for(const mode of ['pico','picar'] as const){setPlatform(mode)
    for(const item of palette('*','',new Map()))if(item.type&&!blockNames[wordKey(item)])missing.push(wordKey(item))}
  for(const [id,def] of Object.entries(defs))if(def.title!==blockNames[id])missing.push(id)
  expect(missing).toEqual([])
  expect(blockNames.for.split(' ')).toContain(wordNames.inside)
  for(const [id,short] of Object.entries(shortNames))expect(blockNames[id].replace(/^@ = |^@ /,'').startsWith(short),id).toBe(true)
})
it('žádný odkaz v návodech a wiki nevede do prázdna',()=>{
  lostNames.clear()
  const texts:unknown[]=[principles,carPrinciples,principleBlocks,carPrincipleBlocks,guides,Object.values(defs).map(d=>d.help)]
  for(const mode of ['pico','picar'] as const){setPlatform(mode)
    texts.push(...(mode==='pico'?choices:carChoices).map(c=>lesson(c.index)!.program),...Object.keys(blockNames).map(wikiText))}
  expect([...lostNames]).toEqual([])
  expect(JSON.stringify(texts)).not.toContain('{{')
})
it('návody necitují bloky ani nabídky ručně',()=>{
  const names=new Set(Object.keys(blockNames).flatMap(id=>[blockText(id),blockText(id,['*'])])),menus=Object.values(categoryNames).map(c=>c.name)
  const byHand=Object.entries(sources).flatMap(([file,text])=>[
    ...[...text.matchAll(/„([^“{]*)“/g)].filter(([,quote])=>names.has(quote)),
    ...[...text.matchAll(/nabíd(?:ky|ce) ([A-ZČŘŠŽÚ][^„.'"\n]*)/g)].filter(([,rest])=>menus.some(name=>rest.startsWith(name))),
  ].map(([all])=>file+' · '+all))
  expect(Object.keys(sources)).toHaveLength(9)
  expect(byHand).toEqual([])
})
it('README jmenuje jen existující podkategorie',()=>{
  const paths=(['pico','picar'] as const).flatMap(mode=>{setPlatform(mode);return activeCategories().map(([path])=>path)})
  const named=[...readme.matchAll(/\*\*([^*]+ › [^*]+)\*\*/g)].map(([,path])=>path)
  expect(named.length).toBeGreaterThan(1)
  const tops=new Set(paths.map(path=>path.split(' › ')[0]))
  expect(named.filter(path=>tops.has(path.split(' › ')[0])&&!paths.includes(path))).toEqual([])
})
it('přejmenování v tabulce se projeví v bloku, nabídce, návodu i nápovědě',async()=>{
  vi.resetModules()
  const names=await import('./names')
  names.blockNames.on='rozsviť @'
  names.categoryNames.displays.name='Obrazovky'
  names.categoryNames.time.from='z Hodin'
  names.categoryNames.time.name='Hodiny'
  const values=await import('./values'),{lesson}=await import('./lesson'),{fragments}=await import('./LessonBlocks'),{describeBlock}=await import('./BlockHelp')
  values.initBlocks()
  const blockly=await import('blockly/core')
  expect(values.activeCategories().map(([path])=>path)).toEqual(expect.arrayContaining(['Ovládání › Obrazovky','Hodiny']))
  const item=values.palette('Ovládání › LED','',new Map()).find(x=>x.type==='pi_on'),w=new blockly.Workspace()
  const block=blockly.serialization.blocks.append(item,w)
  expect(block.toString()).toContain('rozsviť')
  expect(describeBlock(block as B.Block).title).toContain('rozsviť')
  w.dispose()
  const {program,project}=lesson(0)!,steps=program.flatMap(chapter=>chapter.steps).join(' ')
  expect(steps).toContain('„rozsviť“')
  expect(steps).toContain('z Hodin')
  expect(steps).not.toContain('„zapni“')
  const guide=fragments(project.code,1,project.code.split('\n').length,project.circuit).flatMap(part=>part.steps)
  expect(guide.map(step=>step.group)).toContain('Hodiny')
  expect(guide.some(step=>step.title.includes('rozsviť'))).toBe(true)
  expect(values.palette('','rozsviť',new Map()).some(x=>x.type==='pi_on')).toBe(true)
})
