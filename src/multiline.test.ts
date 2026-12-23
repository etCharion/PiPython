import {describe,expect,it} from 'vitest'
import * as B from 'blockly/core'
import {codeOf,initBlocks} from './values'
import {compile,restore} from './flow'
import {checks} from './python'

initBlocks()
// Open the program, change the first number in the blocks and read it back.
export function edited(code:string){
  const w=new B.Workspace() as B.WorkspaceSvg
  try{
    const {main}=restore(w,{code})
    const plain=compile(w,main)
    const number=w.getBlocksByType('pi_set',false).find(b=>codeOf(b)==='x = 5')!
    number.getInputTargetBlock('f1')!.setFieldValue('6','v')
    const next=compile(w,main)
    return {plain:plain.code,code:next.code,issues:next.issues}
  }finally{w.dispose()}
}
const programs=[
  'def body():\n    return [\n  1,\n  2,\n]\nprint(body(), x)',
  'def f():\n    return """a\n\n  b"""\nprint(f())',
  'def f():\n    return {\n  "a": 1,\n}\nprint(f())',
  'def f():\n    return (x +\n1)\nprint(f())',
  'def f():\n    raise ValueError(\n"a")\nprint(1)',
  'def f():\n    return [\n  1,\n]  # komentar\nprint(f())',
  's = [\n  1,\n]  # komentar\nprint(s)',
  'print("a",\n"b",\n      x)',
  'x += (1 +\n2)\nprint(x)',
  'from machine import (Pin,\nPWM)\nprint(1)',
  'y = 1; s = [\n1]\nprint(s)',
  'y = x + \\\n1\nprint(y)',
  'if (x > 3 and\n        x < 10):\n    print("ano")\nelse:\n    print("ne")',
  'if x > 3 and \\\n        x < 10:\n    print("ano")\nelse:\n    print("ne")',
  'while (x > 3 and\n        x < 10):\n    x += 1\nelse:\n    print("ne")',
  'if x == 1:\n    print(1)\nelif (x == 5 or\n    x == 6):\n    print(2)\nelse:\n    print(3)',
  'try:\n    print(1)\nexcept (ValueError,\n        TypeError):\n    print(2)\nelse:\n    print(3)',
  'def f(a,\n      b):\n    return a\nprint(f(1, 2))',
  'while True:\n    if (x > 3 and\n  x < 10):\n        print("ano")\n    else:\n        print("ne")\n    break',
  'for i in [1,\n2]:\n    print(i)\n    print("b")\nprint("c")',
  'if x: s = [\n1]\nprint(1)',
  's = """\nif x:\n  # text\nelse:\n"""\nprint(s)',
  'class A:\n    s = [\n1]\n    def f(self):\n        return (\n1)\nprint(A().f())',
]
describe('M1 a M2 · příkazy na více řádcích',()=>{
  it.each(programs)('%j přežije změnu jiného bloku',tail=>{
    const {plain,code,issues}=edited('x = 5\n'+tail)
    expect(plain).toBe('x = 5\n'+tail)
    expect(code).toBe('x = 6\n'+tail)
    expect(issues).toEqual([])
  })
  it('přesunutý příkaz si srovná odsazení, text v uvozovkách nemění',()=>{
    const w=new B.Workspace() as B.WorkspaceSvg
    try{
      const {main}=restore(w,{code:'while x:\n    pass\nif (x > 3 and\n        x < 10):\n    s = """a\nb"""\nelse:\n    print("ne")'})
      const loop=w.getBlocksByType('pi_while',false)[0],moved=w.getBlocksByType('pi_raw',false).find(b=>codeOf(b).startsWith('if'))!
      loop.getInputTargetBlock('body')?.dispose(false)
      moved.previousConnection!.disconnect()
      loop.getInput('body')!.connection!.connect(moved.previousConnection!)
      expect(compile(w,main).code).toBe('while x:\n    if (x > 3 and\n            x < 10):\n        s = """a\nb"""\n    else:\n        print("ne")')
      moved.previousConnection!.disconnect()
      loop.nextConnection!.connect(moved.previousConnection!)
      expect(compile(w,main).code).toContain('\nif (x > 3 and\n        x < 10):\n    s = ')
    }finally{w.dispose()}
  })
  it('víceřádková podmínka nemá výtku k zahozenému porovnání',()=>
    expect(checks('x = 5\nif x == 1:\n    print(1)\nelif (x == 5 or\n    x == 6):\n    print(2)')).toEqual([]))
})
