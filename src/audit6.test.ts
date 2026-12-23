import {describe,expect,it} from 'vitest'
import * as B from 'blockly/core'
import {initBlocks,palette,symbols} from './values'
import {compile,restore} from './flow'
import {reconcile} from './reconcile'
import {checks} from './python'
import {errorHelp} from './trace'
import {searchBlocks,wikiBlocks} from './wikiBlocks'
initBlocks()
const project=(code:string,parked=false)=>{
  const w=new B.Workspace() as B.WorkspaceSvg
  const {main}=restore(w,{code})
  if(parked){w.newBlock('pi_forever','parked')}
  const result=compile(w,main)
  const layout={...B.serialization.workspaces.save(w),version:2,lines:result.mapping,issues:result.issues,spatial:result.spatial}
  w.dispose()
  return {layout,code:result.code}
}
const open=(layout:any)=>{
  const w=new B.Workspace() as B.WorkspaceSvg
  const {main}=restore(w,{code:'',layout})
  const code=compile(w,main).code, parked=w.getBlockById('parked')
  w.dispose()
  return {code,parked}
}
// Types like a student: Enter first, then one character after another.
function type(start:string,after:string,text:string,parked:boolean){
  let {layout,code}=project(start,parked) as {layout:any,code:string}
  const rows=code.split('\n'), n=rows.indexOf(after), indent=after.match(/^ */)![0]
  expect(n).toBeGreaterThanOrEqual(0)
  for(let i=0;i<=text.length;i++){
    const next=[...rows.slice(0,n+1),indent+text.slice(0,i),...rows.slice(n+1)].join('\n')
    layout=reconcile(layout,code,next)
    code=next
  }
  return {layout,code}
}
describe('Q2 a Q3 · nový řádek po znacích bloky nezamkne',()=>{
  const loop='x = 0\nwhile x < 3:\n    x += 1\n    print(x)'
  for(const [name,start,after,text] of [
    ['doprostřed smyčky',loop,'    x += 1','print(x)'],
    ['na konec smyčky',loop,'    print(x)','print("dal")'],
    ['na začátek',loop,'x = 0','y = 5'],
    ['za funkci','def ukaz(x):\n    print(x)\nukaz(1)\nprint(2)','ukaz(1)','print("dal")'],
  ])it(name+' s odloženým blokem',()=>{
    const {layout,code}=type(start,after,text,true)
    expect(layout.draftBase).toBeUndefined()
    const result=open(layout)
    expect(result.code.trim()).toBe(code.trim())
    expect(result.parked).toBeTruthy()
  })
  it('víceřádkový příkaz ve funkci',()=>{
    const {layout}=type('barvy = ["a", "b"]\ndef ukaz(x):\n    print("Hodnota",\n          x)\nukaz(1)\nprint(5)','ukaz(1)','print("dal")',false)
    expect(layout?.draftBase).toBeUndefined()
  })
  it('vlastní šipky zůstávají chráněné',()=>{
    const {layout,code}=project('print(1)\nprint(2)',true) as {layout:any,code:string}
    layout.blocks.blocks.find((b:any)=>b.id==='parked').data=JSON.stringify({next:'x'})
    expect((reconcile(layout,code,'while True:\n    print(1)') as any).draftBase).toBe(code)
  })
})
describe('Q5 a Q10 · hledání',()=>{
  const search=(query:string,code='')=>{
    const w=new B.Workspace() as B.WorkspaceSvg
    const {main}=restore(w,{code})
    const items=palette('',query,symbols(w),new Set(),compile(w,main).code) as any[]
    w.dispose()
    return items
  }
  for(const [query,key] of [['počkej','time.sleep_ms'],['čekej','time.sleep_ms'],['vteřina','time.sleep_ms'],['teplota','pie_kit.GroveDHT'],['hodiny','time.ticks_ms'],['svítit','machine.Pin'],['blikej','machine.Pin'],['stisknuto','machine.Pin']])
    it(query+' nabídne '+key,()=>expect(search(query).map(x=>x.callbackKey)).toContain('add-'+key))
  it('displej po přidání Pin',()=>expect(search('displej','from machine import Pin').map(x=>x.callbackKey)).toContain('add-tm1637.TM1637'))
  it('append neradí import Pin',()=>expect(search('append').map(x=>x.callbackKey)).not.toContain('add-machine.Pin'))
  it('nekonečno najde smyčku',()=>expect(search('nekonečno')[0].type).toBe('pi_forever'))
  for(const [query,title] of [['opakovat',/Opakuj|rozsah/],['sečíst',/Počítání/],['input',/vstup/],['čekat',/^Čekej · ms/],['vypsat',/^Vypiš/],['else',/jinak/],['f-string',/^Text s hodnotami/]] as [string,RegExp][])
    it('wiki '+query,()=>expect(searchBlocks(wikiBlocks(),query)[0].title).toMatch(title))
})
describe('Q4, Q7 a Q8 · rady',()=>{
  for(const code of ['x = 5.\nprint(x)','x = 5.\nif x > 1.:\n    print(x)','a = 1\nb = 2\nif a == b or 0:\n    print(1)','jmeno = "Eva"\ns = "Ahoj {jmeno}"\nprint(s.format(jmeno="Jan"))',
    'bezi = True\nwhile bezi:\n    print(1)','while True:\n    break\nprint(1)','d = dict(true=1)\nprint(d)','def f():\n    while True:\n        return 1\n    print(2)\nf()'])
    it('bez výtky '+JSON.stringify(code).slice(0,50),()=>expect(checks(code)).toEqual([]))
  for(const [code,advice] of [['while true:\n    print(1)','Napiš True'],['x = 3\ny = 2x','2 * x'],['x = 1\nif x == 1:\n    print(1)\nelse:\n    print(2)\nelif x == 2:\n    print(3)','elif patří před else'],
    ['x = 1\nif x =! 4:\n    print(1)','!='],['led,on()','led.on()'],['while True:\n    print(1)\nprint("konec")','nikdy neskončí']])
    it(advice,()=>{
      const found=checks(code)
      expect(found.join(' ')).toContain(advice)
      expect(found).toHaveLength(1)
    })
  it('while tru nemluví o neměnné hodnotě',()=>expect(checks('x = 1\nwhile tru:\n    print(1)').join(' ')).not.toContain('nemění'))
  it('volání nad definicí',()=>expect(errorHelp("NameError: name 'f' isn't defined",'f()','f()\ndef f():\n    pass',1)).toContain('nad první volání'))
  it('lenght',()=>expect(errorHelp("AttributeError: 'list' object has no attribute 'lenght'",'print(a.lenght)','a = []\nprint(a.lenght)',2)).toContain('len(a)'))
  it('datetime',()=>expect(errorHelp("AttributeError: module 'time' has no attribute 'gmtime'",'import datetime','import datetime',1)).toContain('knihovnu time'))
  it('freq',()=>expect(errorHelp("AttributeError: module 'machine' has no attribute 'freq'",'machine.freq()','import machine\nmachine.freq()',2)).toContain('Na Picu'))
})
