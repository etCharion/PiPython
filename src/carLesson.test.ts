import {afterAll,beforeAll,describe,expect,it} from 'vitest'
import {setPlatform} from './platform'
import {carChoices,carExample,carSamples,firstCar} from './carProjects'
import {piSamples} from './piProjects'
import {piPowerSamples} from './piPowerProjects'
import {carForms,carGlossary,carPrincipleBlocks,carPrinciples,carPrincipleUse} from './carBasics'
import {carNotes,padNotes} from './carNotes'
import {basics} from './carWiki'
import {glossary,principles} from './wikiBasics'
import {topicNames} from './wikiLinks'
import {checks,imports,inspect} from './python'
import {lesson,remaining,restart} from './lesson'
import {codeStatus} from './checkLesson'
import {fragments,programBlocks} from './LessonBlocks'
import {initBlocks} from './values'
import {carById} from './picar'

initBlocks()
beforeAll(()=>setPlatform('picar'))
afterAll(()=>setPlatform('pico'))
// The course speaks about the car or the Raspberry Pi, never about the board of the other mode.
const pico=/(?<!-)\bPic[aou]\b|\bGP\d|USB|VBUS|sleep_ms|\bmachine\b|MicroPython/
const wiring=/3V3|nepájiv|GPIO/
const quoted=(text:string)=>[...text.matchAll(/„([^“]+)“/g)].map(m=>m[1])

describe('Výuka pro PiCar-X',()=>{
  it('nabízí každou ukázku právě jednou a od lehčích k těžším tématům',()=>{
    expect(carChoices.map(c=>c.index).sort((a,b)=>a-b)).toEqual(carSamples.map((_,i)=>i))
    // Projects with their own wiring keep the notes next to the circuit.
    const wired=[...piSamples.map((_,i)=>firstCar+i),...piPowerSamples.map(s=>carSamples.indexOf(s))]
    // Published projects remember their position.
    expect(carSamples.slice(56,59).map(s=>s.name)).toEqual(['Dvě páčky','Plyn a kříž pro kameru',piPowerSamples[0].name])
    expect(Object.keys(carNotes).map(Number)).toEqual(carSamples.map((_,i)=>i).filter(i=>i<firstCar))
    expect(Object.keys(padNotes)).toEqual(carSamples.slice(firstCar+piSamples.length).filter(s=>!s.circuit).map(s=>s.name))
    expect(carChoices.filter(c=>c.wiring).map(c=>c.index).sort((a,b)=>a-b)).toEqual(wired)
    // The label tells the projects with the car from those with a circuit.
    expect(carChoices.filter(c=>c.tags.includes('PiCar-X')).map(c=>c.index).sort((a,b)=>a-b)).toEqual(carSamples.map((_,i)=>i).filter(i=>!wired.includes(i)))
    expect(new Set(carSamples.map(s=>s.name)).size).toBe(carSamples.length)
    for(const list of [carChoices.filter(c=>c.wiring),carChoices.filter(c=>!c.wiring)]){
      expect(list.slice(0,3).every(c=>c.program===1)).toBe(true)
      expect(list.at(-1)!.program).toBeGreaterThan(2)
    }
  })
  it.each(carChoices)('$name · úplný návod, bloky a kontrola kódu',({index,name})=>{
    const course=lesson(index)!,{program,project,hardware}=course
    expect(project).toMatchObject({platform:'picar',lesson:index,name})
    expect(course.real.length).toBeGreaterThan(40)
    expect(course.terms.length).toBeGreaterThanOrEqual(3)
    expect(hardware.length>0).toBe(!!carSamples[index].circuit)
    expect(hardware.every(h=>remaining(h,project.circuit).length===0)).toBe(true)
    if(hardware.length)expect(hardware.some(h=>remaining(h,{parts:[],wires:[]}).length)).toBe(true)
    expect(JSON.stringify(hardware)).not.toMatch(/\(pin |\bGP\d|VBUS/)
    for(const id of course.terms)expect(topicNames().has('g:'+id),id).toBe(true)
    expect(checks(project.code)).toEqual([])
    expect(imports(project.code)).toEqual([])
    expect(program[0].start).toBe(1)
    expect(program.length).toBeGreaterThan(1)
    expect(program.map(c=>c.code).join('\n')).toBe(project.code)
    let last=0
    for(const chapter of program){
      const {start,end,steps,why,tryIt,answer}=chapter
      const text=[...steps,why,tryIt,answer].join(' ')
      expect(text.length).toBeGreaterThan(55)
      expect(text).not.toMatch(pico)
      if(!hardware.length)expect(text).not.toMatch(wiring)
      expect(steps.length).toBeGreaterThan(0)
      expect(steps.length).toBeLessThanOrEqual(5)
      for(const step of steps)expect(step.split(/\s+/).length,step).toBeLessThanOrEqual(25)
      if(tryIt?.includes('?'))expect(answer?.length,chapter.title).toBeGreaterThan(10)
      for(const entry of fragments(project.code,start,end))for(const row of entry.steps){
        if(row.where.startsWith('Doplň větev'))expect(row.number).toBeLessThanOrEqual(last)
        else expect(row.number,row.title).toBe(++last)
        expect(row.where).not.toMatch(/undefined|č\. 0$/)
      }
    }
    expect(program.some(c=>c.tryIt)).toBe(true)
    // The guide can add only Jinak and finally to a block from an earlier step.
    expect(program.some(c=>/^(elif|except)/.test(c.code.trim()))).toBe(false)
    expect(codeStatus(course,project.code).every(s=>s.startsWith('✓'))).toBe(true)
    expect(codeStatus(course,'')[0]).toContain('Chybí')
    const own=project.code.match(/^(\w+) = /m)![1]
    expect(codeStatus(course,project.code.replace(new RegExp('\\b'+own+'\\b(?![ "/])','g'),own)).every(s=>s.startsWith('✓'))).toBe(true)
  })
  it('pokyny jmenují bloky tak, jak je student vidí',()=>{
    const titles=Object.values(carById).map(c=>c.title.replace(/@/g,'…').replace(/\s+/g,' ')).join(' | ')
    const shown=(phrase:string)=>phrase.split(/\s*…\s*/).filter(Boolean).every(part=>titles.includes(part))
    const general=/^(vypiš|čekej|pokud|opakuj stále|pro … v|dokud platí|jinak|\+ větev|zvyš|sniž|definuj|vrať|zkus \(try\)$|vždy nakonec \(finally\)$|ukonči|seznam|slovník|je v|nebo|a zároveň|omez|ze seznamu|rozděl na slova)/
    const results=/^(tvář|barva|značka|QR kód) · /
    const places=/^(hlas|zapni|vypni|výstup|spusť|ukaž obraz|spusť kameru|poslech v jazyce|model hlasu|při události|po odpovědi|AI … s klíčem|jeď prosím|ahoj auto|auto stop)/
    // Names in curly brackets come from the table, here only what is written by hand.
    const unknown=[...Object.values(carNotes),...Object.values(padNotes),...[...piSamples,...piPowerSamples].map(s=>s.notes)].flatMap(list=>list.flatMap(c=>c.steps.flatMap(quoted))).filter(q=>!q.includes('{{')&&!shown(q)&&!general.test(q)&&!results.test(q)&&!places.test(q))
    expect(unknown).toEqual([])
  })
  it('restart mění jen vybranou část a místnost vrátí do původní podoby',()=>{
    const project={...carExample(2),layout:{version:2},breakpoints:[1]}
    const moved={...project,car:{...project.car!,world:{...project.car!.world,track:'none' as const}}}
    expect({...moved,...restart(2,'circuit')}).toEqual(project)
    expect({...moved,...restart(2,'code')}).toEqual({...moved,code:'',layout:undefined,breakpoints:[]})
    expect({...moved,...restart(2,'both')}).toMatchObject({code:'',car:project.car})
    expect({...moved,code:'x',...restart(2,'restore')}).toMatchObject({code:project.code,car:project.car})
  })
  it('restart projektu s obvodem maže zapojení a místnosti si nevšímá',()=>{
    const project=carExample(firstCar),empty={parts:[],wires:[]}
    const changed={...project,car:{...project.car!,manual:true}}
    expect({...changed,...restart(firstCar,'circuit')}).toEqual({...changed,circuit:empty})
    expect({...changed,...restart(firstCar,'both')}).toMatchObject({code:'',circuit:empty,car:changed.car})
    expect({...changed,code:'',circuit:empty,...restart(firstCar,'restore')}).toMatchObject({code:project.code,circuit:project.circuit,car:project.car})
  })
  it('druhý režim má vlastní lekce',()=>{
    expect(lesson(99)).toBeUndefined()
    setPlatform('pico')
    expect(lesson(0)!.choice.name).toBe('Blikající LED')
    expect(topicNames().has('g:ultrazvuk')).toBe(false)
    setPlatform('picar')
    expect(lesson(0)!.choice.name).toBe('Rozjeď auto')
    expect(topicNames().get('u:0')).toBe('Rozjeď auto')
  })
  it('principy pro auto mají ukázku, otázku, využití a platné odkazy',()=>{
    const names=topicNames(),shown=basics(principles)
    expect(shown.map(p=>p.group).filter((g,i,a)=>g!==a[i-1])).toEqual(['Programování','Elektronika','Auto','Pokročilé'])
    // A principle and a term share some ids, each keeps its own kind of text.
    expect(basics(glossary).filter(g=>g.text.includes('**Co se stane**'))).toEqual([])
    expect(shown.filter(p=>!p.text.includes('**Co se stane**')).map(p=>p.id)).toEqual([])
    expect(basics(glossary).length).toBeGreaterThan(carGlossary.length)
    const ids=[...principles.map(p=>'p:'+p.id),...glossary.map(g=>'g:'+g.id),...carPrinciples.map(p=>'p:'+p.id),...carGlossary.map(g=>'g:'+g.id)]
    expect(new Set(ids).size).toBe(ids.length)
    for(const p of shown){
      expect(inspect(p.code).errors,p.id).toEqual([])
      expect(checks(p.code),p.id).toEqual([])
      expect(imports(p.code),p.id).toEqual([])
    }
    for(const p of carPrinciples){
      expect(inspect(p.code).errors,p.id).toEqual([])
      expect(checks(p.code),p.id).toEqual([])
      expect(imports(p.code),p.id).toEqual([])
      expect(programBlocks(p.code).length,p.id).toBeGreaterThan(0)
      expect(p.question,p.id).toMatch(/\?$/)
      expect(p.answer.length,p.id).toBeGreaterThan(8)
      expect(carPrincipleUse[p.id].length,p.id).toBeGreaterThan(100)
      expect(carPrincipleBlocks[p.id].length,p.id).toBeGreaterThan(40)
    }
    for(const e of [...carPrinciples,...carGlossary])for(const [,id] of e.text.matchAll(/\[\[([^|\]]+)/g))expect(names.has(id),id).toBe(true)
    for(const id of Object.keys(carForms))expect(carGlossary.some(g=>g.id===id),id).toBe(true)
  })
})
