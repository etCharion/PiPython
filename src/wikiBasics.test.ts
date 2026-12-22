import {it,expect} from 'vitest'
import {glossary,principles} from './wikiBasics'
import {warningTopic} from './diagnostics'
import {inspect} from './python'
import {wikiText} from './wikiText'

it('vede od prvního programu k typům a teprve poté ke kolekcím',()=>{
  expect(principles.map(p=>p.id).slice(0,10)).toEqual([
    'program','bloky','typy','promenna','vypis','komentare','odsazeni','podminka','smycky','kolekce'
  ])
  expect([...new Set(principles.map(p=>p.group))]).toEqual(['Programování','Elektronika','Pokročilé'])
  expect(glossary.length).toBeGreaterThanOrEqual(100)
  for(const key of ['strida','nsleep','oe','vbus','maska','i2c','delic','adc','pull','pretoceni','ntice'])
    expect(glossary.find(g=>g.id===key)?.text,key).toBeTruthy()
})
it('všechny principy mají platnou ukázku nebo fyzické cvičení, otázku a obousměrné odkazy',()=>{
  const keys=new Set(principles.map(p=>'p:'+p.id).concat(glossary.map(g=>'g:'+g.id)))
  expect(keys.size).toBe(principles.length+glossary.length)
  function links(text:string){
    const ids=[...text.matchAll(/\[\[([^|\]]+)/g)].map(m=>m[1])
    for(const id of ids)expect(keys.has(id),id).toBe(true)
    return ids
  }
  for(const p of principles){
    expect(links(p.text).length,p.id).toBeGreaterThanOrEqual(2)
    expect(p.question,p.id).toMatch(/\?$/)
    expect(p.answer?.length,p.id).toBeGreaterThan(8)
    if(p.code)expect(inspect(p.code).errors,p.id).toEqual([])
    else expect(p.group).toBe('Elektronika')
  }
  for(const term of glossary)expect(links(term.text),term.id).toHaveLength(1)
})
it('nabídne správné téma k chybě',()=>{
  for(const [text,topic] of Object.entries({SDA:'i2c',PWM:'pwm',GP28:'gpio',ADC:'adc',rezistor:'ohm',zkrat:'bezpecnost',diakritiky:'promenna',chyba:'chyby'})){
    expect(warningTopic(text)).toBe('p:'+topic)
    expect(principles.some(p=>p.id===topic)).toBe(true)
  }
})
it('uvádí zaokrouhlení sudých sousedů a rozlišuje měření od spotřeby',()=>{
  for(const id of ['round','tm_temperature'])expect(wikiText(id)).toContain('round(2.5)')
  for(const id of ['sampleDHT','celsius'])expect(wikiText(id)).not.toContain('odběr')
})
