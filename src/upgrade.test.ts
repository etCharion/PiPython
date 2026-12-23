import {expect,it} from 'vitest'
import * as B from 'blockly/core'
import {analyze, example, kinds, net, type Circuit} from './model'
import {placementAt, nearestHole, point} from './placement'
import {initBlocks,palette,codeOf,symbols} from './values'
import {compile,restore,syncImports} from './flow'
import {tick} from './simulation'
import {importedParts} from './Catalog'
import {partList} from './piRegistry'
import {plans} from './WiringGuide'
import {partIds,partLabels,choices} from './ProjectChoices'

initBlocks()
it('rozliší stejně označené otvory i lišty a přenese spoj mezi poli',()=>{
  const circuit={boards:3,wires:[{a:'E1',b:'3/A1',color:'red'}],parts:[]}
  const {root}=analyze(circuit,'')
  expect(root('A1')).toBe(root('3/D1'))
  expect(root('A1')).not.toBe(root('2/A1'))
  expect(net('2/+:1')).toBe(net('2/+:20'))
  expect(net('2/+:1')).not.toBe(net('+:1'))
  expect(nearestHole(...point('3/F9'),3)).toBe('3/F9')
  expect(nearestHole(...point('3/F9'),2)).toBeUndefined()
  expect(placementAt('led','2/E9',circuit,root,undefined,false,1)).toEqual({pins:['2/E9','2/F9'],error:''})
  expect(placementAt('res','3/A9',circuit,root,undefined,false,2).pins).toEqual(['3/A9','3/A7'])
})
it('vytvoří viditelný import, zachová ho i po odstranění čekání a obnoví mapu řádků',()=>{
  const w=new B.Workspace() as B.WorkspaceSvg
  const {main}=restore(w,{code:'from machine import ADC, PWM\nsleep_ms(20)'})
  const result=syncImports(w,main)
  expect(result.pre).toEqual([])
  expect(result.code).toContain('from machine import Pin, ADC, PWM')
  expect(codeOf(w.getBlockById(result.mapping[1])!)).toBe('from time import sleep_ms')
  expect(syncImports(w,main).code).toBe(result.code)
  w.getBlocksByType('pi_ms',false)[0].dispose(false)
  expect(compile(w,main).code).toContain('from time import sleep_ms')
  w.dispose()
})
it('zachová ručně zapsané volání s názvem modulu',()=>{
  const w=new B.Workspace() as B.WorkspaceSvg
  const code='import time\ntime.sleep_ms(20)'
  expect(compile(w,restore(w,{code}).main).code).toBe(code)
  w.dispose()
})
it('v nabídce jsou konkrétní importy a podporované jednotky času',()=>{
  const list=(group:string,code:string)=>palette(group,'',new Map(),new Set(),code).map(x=>x.type)
  expect(list('Importy knihoven','')).not.toContain('pi_module')
  expect(list('Čas','import time')).toContain('pi_ms')
  expect(list('Čas','from time import sleep')).toContain('pi_sec')
  expect(list('Čas','from time import sleep_ms')).toContain('pi_ms')
})
it('při zapnutém oku rozliší import ADC, definovaný vstup a odloženou definici',()=>{
  const w=new B.Workspace() as B.WorkspaceSvg
  const {main}=restore(w,{code:'from machine import Pin, ADC\nknoflik = ADC(Pin(26))'})
  const visible=(group:string)=>palette(group,'',symbols(w,compile(w,main).visited),new Set(),'from machine import Pin, ADC').map(b=>b.type)
  expect(visible('Čtení komponent')).toContain('pi_analog')
  main.getInput('part1')!.connection!.disconnect()
  expect(visible('Čtení komponent')).not.toContain('pi_analog')
  expect(visible('Připojení komponent')).toContain('pi_adc')
  w.dispose()
})
it('nabídne pasivní součástky a všechny díly s vhodným rozhraním',()=>{
  const visible=importedParts('from machine import Pin, PWM')
  expect(visible('res')).toBe(true)
  expect(visible('board')).toBe(true)
  expect(visible('pot')).toBe(false)
  expect(visible('pir')).toBe(true)
  expect(visible('buzz')).toBe(true)
  expect(importedParts('from machine import Pin, ADC')('pot')).toBe(true)
  expect(importedParts('from pie_i2c import BME280')('bme280')).toBe(true)
  expect(Object.keys(partList()).filter(k=>k!=='board'&&!importedParts('from machine import *\nfrom tm1637 import *\nfrom pie_kit import *\nfrom pie_i2c import *')(k))).toEqual([])
})
it('mění jen běžící hodnoty ve zvoleném rozsahu, zachová výchozí hodnoty',()=>{
  const circuit:Circuit={wires:[],parts:[
    {id:'1',type:'pot',pins:[],value:70,mode:'fixed'},
    {id:'2',type:'sht31',pins:[],value:22,humidity:50,mode:'gradual'},
    {id:'3',type:'bme280',pins:[],value:1013,mode:'random'},
  ]}
  const live=tick(circuit,{},()=>0)
  expect(live['1']).toBeUndefined()
  expect(live['2'].value).toBeGreaterThan(18)
  expect(live['2'].value).toBeLessThan(22)
  expect(live['3'].value).toBe(300)
  expect(live['3'].readings?.air_temperature).toBe(-20)
  expect(circuit.parts[1].value).toBe(22)
})

it('má schéma každého vývodu a informaci o importu pro celý katalog',()=>{
  for(const [id,[,pins]] of Object.entries(kinds)){
    expect(plans[id]?.[0],id).toHaveLength(pins.length)
    expect(plans[id][0].every(Boolean)).toBe(true)
    expect(plans[id][1]).toMatch(/^(from |Bez importu)/)
  }
  expect(plans.board).toBeDefined()
})
it('odděluje štítky a osazené součástky bez duplicit',()=>{
  const ids=partIds(example(2))
  expect(ids.filter(id=>id==='led')).toHaveLength(1)
  expect(choices.every(c=>!c.tags.some(t=>partLabels(c.parts).includes(t)))).toBe(true)
})

it('starší blok importu zobrazí všechny položky v jedné řadě',()=>{
  const w=new B.Workspace()
  const b=B.serialization.blocks.append({
    type:'pi_import',inline:false,extraState:{members:['Pin','ADC','PWM']},
    fields:{f0:'machine',f1:'Pin',member1:'ADC',member2:'PWM'}
  },w)
  expect(b.inputList).toHaveLength(1)
  expect(codeOf(b)).toBe('from machine import Pin, ADC, PWM')
  w.dispose()
})
