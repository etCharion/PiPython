import {expect,it} from 'vitest'
import {analyze,example,type Circuit} from './model'
import {connections} from './connections'

function diagram(c:Circuit){return connections(c,analyze(c,'').root)}
it('zachová každý drát i vývod všech ukázek',()=>{
  for(let i=0;i<=24;i++){
    const c=example(i).circuit
    const nodes=diagram(c)
    expect(nodes.flatMap(n=>n.wires).sort((a,b)=>a-b)).toEqual(c.wires.map((_,j)=>j))
    expect(nodes.flatMap(n=>n.ends.map(e=>e.hole)).sort()).toEqual(c.parts.flatMap(p=>p.pins).sort())
  }
})
it('nespojí vývody rezistoru, zobrazí volný vývod a rozliší samostatná pole',()=>{
  const c=example(0).circuit
  c.boards=2
  c.wires.push({a:'2/A10',b:'2/F10',color:'red'})
  const rows=diagram(c)
  expect(rows.find(n=>n.contacts.has('L10'))?.ends.map(e=>e.hole)).toEqual(['C10','E10'])
  expect(rows.find(n=>n.contacts.has('2/L10'))?.ends).toHaveLength(0)
  c.wires=[]
  expect(diagram(c).filter(n=>n.free)).toHaveLength(2)
})
it('zobrazí kolizi i při přímém propojení pinů bez součástky',()=>{
  expect(diagram({parts:[],wires:[{a:'P1',b:'P2',color:'green'}]})[0].short).toBe(true)
})
