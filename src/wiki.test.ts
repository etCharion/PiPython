import {it,expect} from 'vitest'
import * as B from 'blockly/core'
import {defs,render} from './python'
import {initBlocks,codeOf} from './values'
import {previewCode,wikiBlocks} from './wikiBlocks'
import {wikiText} from './wikiText'
import {removalOptions} from './shapes'

initBlocks()
const entries=wikiBlocks()
it('wiki zahrnuje i hodnoty, sdružené bloky a obě podoby n-tice',()=>{
  expect(entries.filter(e=>e.id==='tuple').map(e=>e.output)).toEqual([false,true])
  for(const id of ['else','elif','pairs','rangeStep','finally','except'])
    expect(entries.some(e=>e.related.includes(id))).toBe(true)
  expect(entries.some(e=>e.id==='compare')).toBe(true)
})
it.each(entries)('$title · $key',entry=>{
  const w=new B.Workspace()
  try{
    const b=B.serialization.blocks.append(entry.data,w)
    expect(!!b.outputConnection).toBe(entry.output)
    expect(wikiText(entry.textKey).length,entry.textKey).toBeGreaterThan(45)
    expect(previewCode(b)).not.toContain('___')
    if(!entry.output&&defs[entry.id]&&!['call','wifi_connect','def'].includes(entry.id)&&entry.textKey!=='wifi_config')
      expect(codeOf(b)).toBe(render(defs[entry.id]))
    if(entry.id==='tuple'){
      expect(codeOf(b)).toContain('(440, 500)')
      removalOptions(b)[1].callback()
      expect(codeOf(b)).toContain('(440,)')
    }
  }finally{w.dispose()}
})
