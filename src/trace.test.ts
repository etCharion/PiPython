import { remapStops, stoppable } from './debugView'
import { describe, expect, it } from 'vitest'
import { emptyTrace, entries, errorHelp, pathAt, recordTrace } from './trace'
import { inspect, traced } from './python'

describe('Sledování programu',()=>{
  it('převádí pouze řádky výjimky a opakuje krok před kontrolou podmínky',()=>{
    const result = traced('i = 0\nwhile i < 2:\n    i += 1\nprint(i)')
    expect(result.code).toContain('while _step(2,locals()) or _pie_test(2, (i < 2)):')
    expect(result.map).toEqual([1,1,2,3,3,4,4])
    expect(inspect(result.code).errors).toEqual([])
    expect(traced('while (x\n       and y):\n    break').code).toContain('while (x\n       and y):')
  })
  it('přesune zastavení podle ID a odstraní ho při odebrání bloku',()=>{
    expect(remapStops([1,3],{1:'a',3:'b'},{2:'a',5:'c'})).toEqual([2])
    expect(stoppable('if x:\n    a()\nelse:\n    b()\n# konec')).toEqual([1,2,4])
  })
  it('zachová krátké vyhodnocení a volání ve větvích právě jednou',()=>{
    const result = traced('if x and a():\n    pass\nelif b():\n    pass')
    expect(result.code).toContain('_pie_test(1, (x and a()))')
    expect(result.code).toContain('elif _step(3,locals()) or _pie_test(3, (b())):')
    expect(result.code.match(/b\(\)/g)).toHaveLength(1)
    expect(inspect(result.code).errors).toEqual([])
  })
  it('rozlišuje větev a funkci podle odsazení',()=>{
    const code = 'def f():\n    while True:\n        if a:\n            print(a)\n        else:\n            break\nf()'
    expect(pathAt(code,4)).toBe('Funkce f › Smyčka › Pokud · ano')
    expect(pathAt(code,6)).toBe('Funkce f › Smyčka › Jinak')
    expect(pathAt(code,7)).toBe('')
  })
  it('oddělí místní čísla, seznamy a text obsahující rovnítko',()=>{
    const a=recordTrace(emptyTrace,{line:5,local:false,vars:'x = 0\nt = "a = b"\ns = [1, 2]'})
    expect(entries(a.vars)[1]).toEqual(['t','"a = b"'])
    const b=recordTrace(a,{line:8,local:true,vars:'x = -2.25'})
    expect(b.history).toEqual({x:[0],'x · místní':[-2.25]})
    expect(b.previous).toBe('')
    expect(a.history).toEqual({x:[0]})
  })
  it('omezuje velikost grafu i u nekonečné smyčky',()=>{
    let trace=emptyTrace
    for(let i=0;i<200;i++) trace=recordTrace(trace,{line:3,local:false,vars:'i = '+i})
    expect(trace.history.i).toHaveLength(90)
    expect(trace.history.i[0]).toBe(110)
    expect(trace.history.i.at(-1)).toBe(199)
  })
  it('připojí českou radu pouze k rozpoznané výjimce',()=>{
    expect(errorHelp('IndexError')).toContain('seznamu')
    expect(errorHelp('NameError', '    print(Ahoj)')).toContain('"Ahoj"')
    expect(errorHelp('NameError', 'x = body')).not.toContain('uvozovek')
    expect(errorHelp('OSError')).toBe('')
  })
})
