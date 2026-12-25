import {example, kinds, net, titles, type Part, type Project, type Wire, type Circuit} from './model'
import {partInfo} from './piRegistry'
import {boardText} from './piBoard'
import {picoPinName} from './wiring'
import {choices} from './ProjectChoices'
import {carChoices,carExample,carSamples} from './carProjects'
import {withNamesAll} from './names'
import {carNotes,padNotes} from './carNotes'
import {piNotes} from './piProjects'
import {onCar,platformOf} from './platform'
import {notes} from './lessonNotes'
import {devices} from './lessonDevices'

// The name tells a sample from the student's own project, a saved project keeps its lesson for the Výuka panel.
export function isSample(p:Project){
  if(p.lesson===undefined)return false
  return p.name===(platformOf(p)==='picar'?carSamples[p.lesson]?.name:titles[p.lesson])
}

export type Chapter={start:string,title:string,steps:string[],why:string,tryIt?:string,answer?:string}

export const resets = {
  code:'Vymazat jen kód',
  circuit:'Vymazat jen zapojení',
  both:'Vymazat obojí',
  restore:'Obnovit hotový projekt',
}
// Projects that drive the car have a room instead of the wiring.
export const carResets:typeof resets = {
  code:'Vymazat jen kód',
  circuit:'Obnovit jen místnost',
  both:'Vymazat kód a obnovit místnost',
  restore:'Obnovit hotový projekt',
}
export type Reset = keyof typeof resets

export function restart(index:number, action:Reset):Partial<Project>{
  const model=(onCar()?carExample:example)(index)
  const room=model.car&&(action==='restore'||!model.circuit.parts.length)
  return {
    ...(action==='circuit'?{}:{code:action==='restore'?model.code:'',layout:undefined,breakpoints:[]}),
    ...(action==='code'?{}:{circuit:action==='restore'?model.circuit:{parts:[],wires:[]},...(room?{car:model.car}:{})}),
  }
}

export function endpoint(pin:string) {
  const name=picoPinName(pin)
  if(!name)return pin
  return onCar()?boardText(name)+' (vývod '+pin.slice(1)+')':name+' (pin '+pin.slice(1)+')'
}

type Target={title:string,body:string,part?:Part,wire?:Wire}

type HardwareStep={title:string,targets:Target[]}

const same=(a?:Target,b?:Target)=>!!a?.part&&!!b?.part&&a.part.type===b.part.type&&a.part.value===b.part.value
// A pair such as resistor + LED that repeats is one task done several times.
function repeated(items:Target[],start:number){
  const pair=items.slice(start,start+2)
  if(!pair[1]?.part||same(pair[0],pair[1]))return 0
  let count=1
  while(pair.every((item,i)=>same(item,items[start+2*count+i])))count++
  return count
}
function groupTargets(items:Target[],wireCount:number){
  const steps:HardwareStep[]=[]
  for(let i=0;i<items.length;i++){
    const count=repeated(items,i)
    if(count>1){
      steps.push({title:count+'× dvojice '+items[i].title+' a '+items[i+1].title,targets:items.slice(i,i+2*count)})
      i+=2*count-1
      continue
    }
    const item=items[i]
    const last=steps.at(-1),first=last?.targets[0]
    if(last&&(last.targets.every(t=>same(t,item))||item.wire&&first?.wire&&wireCount>6&&last.targets.length<10)){
      last.targets.push(item)
      last.title=item.part?last.targets.length+'× '+item.title:
        'Vodiče · '+first!.title+' a dalších '+(last.targets.length-1)
    }else steps.push({title:item.title,targets:[item]})
  }
  return steps
}

export function remaining(step:HardwareStep,c:Circuit){
  return step.targets.filter(t=>!stepStatus(t,c).startsWith('✓'))
}
export function activeTarget(step:HardwareStep|undefined,c:Circuit){
  if(step)return remaining(step,c)[0]??step.targets.at(-1)
}

export function stepStatus({part,wire}:Target,c:Circuit){
  if(part){
    const placed=c.parts.find(p=>p.type===part.type&&p.pins.join()===part.pins.join())
    if(!placed)return 'Vyber ＋ Součástka → '+partInfo(part.type).name+' a klikni na '+part.pins[0]+'.'
    if(part.type==='res'&&placed.value!==part.value)return 'V seznamu Součástky změň odpor z '+placed.value+' na '+part.value+' Ω.'
  }
  if(wire&&!c.wires.some(w=>w.a===wire.a&&w.b===wire.b||w.a===wire.b&&w.b===wire.a))
    return 'Propoj '+endpoint(wire.a)+' s '+endpoint(wire.b)+'.'
  return '✓ Shoda se vzorem'
}

// Stable example indices also identify the terms introduced in that lesson.
const terms=[
  'gpio dioda rezistor smycka','pull funkce parametr ms','porovnani vetev pull zakmity',
  'delic adc frekvence pwm','ntice seznam frekvence parametr','knihovna ovladac range','',
  'znacka pretoceni ms','wifi ssid heslo ip','i2c sda scl adresa','osvetleni i2c podminka',
  'uloha await planovac udalost','tlak teplota vlhkost','zrychleni logika porovnani','delka podminka vetev',
  'adc pwm strida','pwm strida barvy','gpio range pruchod','bit bajt vaha binarni','maska bit hex',
  'analog adc rozliseni','rele vstup uroven','impulz delka vetev','i2c teplota vlhkost text',
  'mosfet impulz try','pwm strida seznam try','perioda impulz ms','mustek budic spolecna',
  'budic poradi ms','tranzistor proud rezistor','analog adc pull','index poradi prevodnik',
  'text podminka vstup','i2c adresa index','program text terminal','promenna prirazeni int',
  'smycka pruchod range','podminka vetev porovnani','import dioda ms smycka',
]

export function lesson(index?:number){
  const car=onCar()
  const choice=(car?carChoices:choices).find(c=>c.index===index)
  if(!choice)return
  const project=(car?carExample:example)(choice.index)
  const {parts,wires}=project.circuit
  const lines=project.code.split('\n')
  const raw=car?carNotes[choice.index]||padNotes[choice.name]||piNotes(choice.name):notes[choice.index]||devices[choice.index]
  if(!raw)return
  const chapters=withNamesAll(raw)
  let cursor=-1
  const starts=chapters.map(({start:prefix})=>{
    cursor=lines.findIndex((line,i)=>i>cursor&&line.trim().startsWith(prefix))
    if(cursor<0)throw Error(choice.name+' · chybí '+prefix)
    return cursor
  })
  const program=chapters.map((chapter,i)=>({
    ...chapter,start:starts[i]+1,end:starts[i+1]??lines.length,
    code:lines.slice(starts[i],starts[i+1]).join('\n').trimEnd()
  }))
  const targets=parts.map((part):Target=>{
    const {name,pins:labels}=partInfo(part.type)
    const value=part.type==='res'?' · '+(part.value>=1000?part.value/1000+' kΩ':part.value+' Ω'):''
    return {title:name+value,part,body:part.pins.map((h,i)=>labels[i]+' → '+h).join(' · ')}
  })
  function contact(h:string){
    const labels=parts.flatMap(p=>p.pins.flatMap((pin,i)=>net(pin)===net(h)?
      [kinds[p.type][0]+' '+kinds[p.type][1][i]+' ('+pin+')']:[]))
    return labels.join(', ')||endpoint(h)
  }
  for(const wire of wires){
    const {a,b}=wire
    targets.push({wire,title:endpoint(a)+' → '+endpoint(b),body:contact(a)+' ↔ '+contact(b)})
  }
  return {choice,project,real:car?carSamples[choice.index].real:'',terms:(car?carSamples[choice.index].terms:terms[choice.index]).split(' '),hardware:groupTargets(targets,wires.length),program,lines}
}
export type Lesson=NonNullable<ReturnType<typeof lesson>>
