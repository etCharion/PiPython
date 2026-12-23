import {afterEach,describe,expect,it} from 'vitest'
import {setPlatform} from './platform'
import {guides,guidesFor,shownGuides} from './guides'
import {carExample,carSamples} from './carProjects'
import {example,titles} from './model'
import {topicNames} from './wikiLinks'
import {checks,inspect} from './python'
import {lesson} from './lesson'
import {initBlocks} from './values'

initBlocks()
afterEach(()=>setPlatform('pico'))
const ids=(code:string,whole=true)=>guidesFor(code,whole).map(g=>g.id)
const byName=(name:string)=>carSamples.findIndex(s=>s.name===name)
describe('Návody na přípravu',()=>{
  it.each(guides)('$title · úplný postup a platné odkazy',g=>{
    setPlatform(g.car?'picar':'pico')
    const texts=[g.intro,g.check,...g.steps.map(s=>s.text),...g.trouble.flat()]
    expect(g.steps.length).toBeGreaterThan(3)
    for(const [,id] of texts.join(' ').matchAll(/\[\[([^|\]]+)/g))expect(topicNames().has(id),id).toBe(true)
    for(const s of g.steps){
      if(s.link)expect(s.link[1]).toMatch(/^https:/)
      if(s.code&&/^from /.test(s.code)){expect(inspect(s.code).errors).toEqual([]);expect(checks(s.code)).toEqual([])}
    }
    expect(texts.join(' ')).not.toMatch(g.car?/\bPic[aou]\b/:/secret\.py|picarx/)
  })
  it('každý návod vede z aspoň jednoho výukového projektu',()=>{
    setPlatform('picar')
    const car=new Set(carSamples.flatMap((_,i)=>ids(carExample(i).code)))
    expect([...car].sort()).toEqual(shownGuides().map(g=>g.id).sort())
    setPlatform('pico')
    const pico=new Set(titles.flatMap((_,i)=>ids(example(i).code)))
    expect([...pico].sort()).toEqual(['pico','wifi'])
  })
  it('projekty s klíčem, zvukem a soubory mají svou přípravu',()=>{
    setPlatform('picar')
    const code=(name:string)=>carExample(byName(name)).code
    expect(ids(code('Povídej si s umělou inteligencí'))).toEqual(['raspberry','klic','zvuk'])
    expect(ids(code('Popiš, co vidíš'))).toEqual(['raspberry','klic','zvuk','soubory'])
    expect(ids(code('Poslechni značky'))).toContain('karty')
    expect(ids(code('Ovládej auto telefonem'))).toContain('telefon')
    expect(ids('from gpiozero import LED\nled = LED(17)')).toEqual(['raspberry'])
    expect(ids('# from secret import API_KEY')).toEqual(['raspberry'])
    for(const [i,s] of carSamples.entries())if(/ secret |\/home\/pi|SunFounderController/.test(s.code))expect(ids(carExample(i).code).length,s.name).toBeGreaterThan(1)
  })
  it('odkaz je přímo v kroku, který klíč používá',()=>{
    setPlatform('picar')
    const {program}=lesson(byName('Povídej si s umělou inteligencí'))!
    expect(ids(program[0].code,false)).toEqual(['klic','zvuk'])
    expect(ids(program[2].code,false)).toEqual([])
  })
})
