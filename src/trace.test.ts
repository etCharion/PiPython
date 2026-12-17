import { describe, expect, it } from 'vitest'
import { emptyTrace, entries, errorHelp, pathAt, recordTrace } from './trace'
import { inspect, traced } from './python'

describe('Sledování programu',()=>{
  it('převádí pouze řádky výjimky a opakuje krok před kontrolou podmínky',()=>{
    const result = traced('i = 0\nwhile i < 2:\n    i += 1\nprint(i)')
    expect(result.code).toContain('while _step(2,locals()) or (i < 2):')
    expect(result.map).toEqual([1,1,2,3,3,4,4])
    expect(inspect(result.code).errors).toEqual([])
    expect(traced('while (x\n       and y):\n    break').code).toContain('while (x\n       and y):')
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
    expect(errorHelp('OSError')).toBe('')
  })
})
