import { describe, expect, it } from 'vitest'
import { analyze, example, kinds } from './model'
import { holes, nearestHole, placementAt, point } from './placement'

describe('Přichycení součástek', () => {
  const empty = example(6).circuit
  it('umí vybrat každý otvor včetně napájecích lišt', () => {
    for (const id of holes) expect(nearestHole(...point(id))).toBe(id)
    expect(nearestHole(...point('P1'))).toBeUndefined()
  })
  it('zachovává rozteč a počet vývodů i při otočení', () => {
    for (const [type,[,labels]] of Object.entries(kinds)) {
      const result = placementAt(type,'E5',empty)
      expect(result.error).toBe('')
      expect(result.pins).toHaveLength(labels.length)
      expect(placementAt(type,'E5',empty,undefined,undefined,true).pins).toEqual([...result.pins].reverse())
    }
    expect(placementAt('res','B3',empty).pins).toEqual(['B3','B5'])
    expect(placementAt('button','F3',empty).pins).toEqual(['E3','F3'])
  })
  it('odmítne hranu, spojené vývody a obsazený otvor', () => {
    expect(placementAt('tm','C28',empty).error).toMatch(/mimo/)
    expect(placementAt('led','+:5',empty).error).toMatch(/vodivé/)
    const linked = {parts:[],wires:[{a:'A3',b:'A4',color:'blue'}]}
    expect(placementAt('pot','C3',linked,analyze(linked,'').root).error).toMatch(/vodivé/)
    expect(placementAt('led','A4',linked).error).toMatch(/obsazený/)
    const {circuit} = example(9)
    expect(placementAt('led','E9',circuit).error).toMatch(/obsazený/)
    expect(placementAt('sht31','E9',circuit,undefined,circuit.parts[0]).error).toBe('')
  })
})
