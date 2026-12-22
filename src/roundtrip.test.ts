import {describe,expect,it} from 'vitest'
import * as B from 'blockly/core'
import {compile,restore} from './flow'
import {blockIssues,reconcile} from './reconcile'
import {checks,imports,matchLine,spaced} from './python'
import {codeOf,initBlocks,state} from './values'

initBlocks()
function open(code:string){
  const w=new B.Workspace() as B.WorkspaceSvg
  const {main}=restore(w,{code})
  return {w,main,result:compile(w,main)}
}
function saved(code:string){
  const {w,result}=open(code)
  const layout=JSON.parse(JSON.stringify({...B.serialization.workspaces.save(w),version:2,
    lines:result.mapping,issues:result.issues,spatial:result.spatial}))
  w.dispose()
  return layout
}
const raws=(w:B.Workspace)=>w.getBlocksByType('pi_raw',false).map(b=>codeOf(b))

describe('Bloky nesmějí přepsat ručně psaný řádek',()=>{
  it.each(['s[0] += 1','s[0] -= 1','d["a"] += 1','self.x += 1','body[i] += 5','a.b = 5','x[0][1] = 3',
    'x = int(a + b * 100 / 65535)','y = int(a * b * 100 / 65535)','x = int((a) * (100) / 65535)','x = int(m * 100 / 65535)'])('%s',code=>{
    const {w,result}=open(code)
    expect(result.code).toBe(code)
    w.dispose()
  })
  it('zvyš a sniž přijmou jen jméno proměnné',()=>{
    expect(matchLine('x += 1').id).toBe('increase')
    expect(matchLine('s[0] += 1').id).toBe('raw')
    expect(matchLine('self.x -= 1').id).toBe('raw')
  })
  it('přepočet závorkuje jen součet',()=>{
    const w=new B.Workspace()
    const read=(args:string[])=>codeOf(B.serialization.blocks.append(state('map',args),w))
    expect(read(['v','x','100'])).toBe('v = int(x * 100 / 65535)')
    expect(read(['v','a + b','c + 1'])).toBe('v = int((a + b) * (c + 1) / 65535)')
    w.dispose()
  })
  it('nedoplněné políčko zůstane po návratu z Pythonu prázdné',()=>{
    const {w,result}=open('print(___)')
    expect(result.missing.size).toBe(1)
    expect(result.code).toBe('print(___)')
    w.dispose()
  })
})

describe('Správný program nehlásí chybu bloků',()=>{
  it.each([
    'if x == 1:\n    print(1)\n# druhá možnost\nelif x == 2:\n    print(2)',
    'if x == 1:\n    print(1)\n\n# jinak\n\nelse:\n    print(2)',
    'try:\n    print(1)\n# chyba\nexcept:\n    print(2)',
    'try:\n    print(1)\n# chyba\nexcept ValueError:\n    print(2)',
    'try:\n    print(1)\nexcept ValueError:\n    print(2)\nexcept OSError as e:\n    print(e)',
    'try:\n    print(1)\nexcept ValueError:\n    print(2)\nexcept:\n    print(3)',
    'try:\n    print(1)\nexcept ValueError:\n    print(2)\nelse:\n    print(3)',
    'try:\n    print(1)\nexcept (ValueError, OSError) as e:\n    print(2)\nexcept KeyError:\n    print(3)\nfinally:\n    print(4)',
    'while(x):\n    print(1)\nelse:\n    print(2)',
    'if x:\n# poznámka bez odsazení\n    print(1)\n# a ještě jedna\n    print(2)\nprint(3)',
  ])('%s',code=>{
    const {w,result}=open(code)
    expect(result.code).toBe(code)
    expect(result.issues).toEqual([])
    const layout=saved(code)
    w.clear()
    const again=compile(w,restore(w,{code,layout}).main)
    expect(again.code).toBe(code)
    expect(again.issues).toEqual([])
    w.dispose()
  })
  it('except ValueError má vlastní blok',()=>{
    const {w}=open('try:\n    x = int(a)\nexcept ValueError:\n    print(1)')
    expect(raws(w)).toEqual([])
    expect(w.getBlocksByType('pi_catchType',false)).toHaveLength(1)
    w.dispose()
  })
  it('odtržená větev se dál hlásí',()=>{
    const {w,main}=open('print(1)')
    const elif=B.serialization.blocks.append(state('elif',['x']),w)
    w.getBlocksByType('pi_print',false)[0].nextConnection!.connect(elif.previousConnection!)
    expect(compile(w,main).issues.join()).toContain('Blok jinak pokud')
    w.dispose()
  })
})

describe('Zápis bez mezer',()=>{
  it.each([
    ['while(x):\n    print(1)','while'],['if x:\n    print(1)\nelif(x==2):\n    print(2)','if'],
    ['if x:\n    print(1)\nelse :\n    print(2)','if'],['x-=1','decrease'],['x+=1','increase'],['y =3','set'],
    ['print ("a")','print'],['print(i,end="")','printEnd'],['for i in range(0,5):\n    print(i)','range'],
    ['from machine import Pin,PWM','import'],['x=5','set'],['sleep_ms( 5 )','ms'],['while True :\n    sleep_ms(5)','forever'],
    ['led=Pin(15,Pin.OUT)','led'],['x=-1  # pozn','set'],
  ])('%s',(code,type)=>{
    const {w,result}=open(code)
    expect(result.code.split('\n').slice(result.pre.length).join('\n')).toBe(code)
    expect(raws(w)).toEqual([])
    expect(w.getBlocksByType('pi_'+type,false).length).toBeGreaterThan(0)
    w.dispose()
  })
  it('mění jen mezery mezi slovy, nikdy text ani znaménka',()=>{
    expect(spaced('x=-1')).toBe('x = -1')
    expect(spaced('print("a ,b",-x,y[1:2],{"a":1})')).toBe('print("a ,b", -x, y[1:2], {"a": 1})')
    expect(spaced('a=b*-c**2')).toBe('a = b * -c ** 2')
    expect(spaced('print(i,end="")')).toBe('print(i, end="")')
    expect(spaced('if not(x)and y :')).toBe('if not (x) and y:')
  })
  it('parametr stejného jména nepotřebuje import',()=>{
    expect(imports('def f(sleep):\n    sleep(1)')).toEqual([])
    expect(imports('sleep(1)')).toEqual(['from time import sleep'])
  })
})

describe('Úprava Pythonu nezamkne bloky',()=>{
  const code='x = 1\nif x == 2:\n    print(1)\nelif x == 3:\n    print(2)\nelse:\n    print(3)\nprint(4)'
  const changes:[string,string][]=[
    ['podmínka if',code.replace('== 2','== 7')],['podmínka elif',code.replace('== 3','> 9')],
    ['nový elif',code.replace('else:','elif x == 8:\n    print(8)\nelse:')],
    ['bez else',code.replace('else:\n    print(3)\n','')],
    ['nová funkce','def f():\n    print(0)\n'+code],['nový if na konci',code+'\nif x:\n    print(5)'],
    ['bez celého if','x = 1\nprint(4)'],['mezera na konci',code.replace('x = 1','x = 1   ')],
    ['while',code.replace('if x == 2:','while x == 2:').replace('elif x == 3:\n    print(2)\n','')],
    ['víceřádkový seznam',code+'\ns = [\n    1,\n    2\n]'],['chybí import',code+'\nsleep(1)'],
  ]
  it.each(changes)('%s',(_,next)=>{
    const layout=reconcile(saved(code),code,next)
    expect(layout?.draftBase).toBeUndefined()
    const w=new B.Workspace() as B.WorkspaceSvg
    const {main}=restore(w,{code:next,layout})
    const result=compile(w,main)
    expect(result.code.split('\n').slice(result.pre.length).join('\n').replace(/ +$/gm,'')).toBe(next.replace(/ +$/gm,''))
    w.dispose()
  })
  it.each([changes[0],changes[1]])('se šipkou zachová %s větve i odložený blok',(_,next)=>{
    const {w}=open(code)
    const parked=B.serialization.blocks.append(state('print',['999']),w)
    const {mapping}=compile(w,w.getBlocksByType('pi_main',false)[0] as B.BlockSvg)
    const layout={...B.serialization.workspaces.save(w),version:2,lines:mapping,spatial:true}
    const result=reconcile(layout,code,next)
    expect(result.draftBase).toBeUndefined()
    w.clear()
    expect(compile(w,restore(w,{code:next,layout:result}).main).code).toBe(next)
    expect(w.getBlockById(parked.id)).not.toBeNull()
    w.dispose()
  })
  it('stará chyba bloků neplatí pro nový Python',()=>{
    const layout={version:2,issues:['Blok jinak pokud musí následovat hned po bloku pokud.']}
    expect(blockIssues(layout)).toHaveLength(1)
    expect(blockIssues({...layout,draftBase:''})).toEqual([])
    expect(blockIssues(undefined)).toEqual([])
  })
})
it('pojistka: běžné programy se vrátí beze změny a bez falešných kontrol',()=>{
  const code='from machine import Pin\nfrom time import sleep\nled = Pin(15, Pin.OUT)\nbody = [0, 0]\nwhile True:\n    body[0] += 1\n    led.toggle()\n    sleep(0.5)'
  const {w,result}=open(code)
  expect(result.code).toBe(code)
  expect(result.issues).toEqual([])
  expect(checks(code)).toEqual([])
  w.dispose()
})
