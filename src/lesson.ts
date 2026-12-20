import {example, kinds, net, type Part, type Project, type Wire, type Circuit} from './model'
import {registry} from './registry'
import {picoPinName} from './wiring'
import {choices} from './ProjectChoices'
import {notes} from './lessonNotes'
import {devices} from './lessonDevices'

export const resets = {
  code:'Vymazat jen kód',
  circuit:'Vymazat jen zapojení',
  both:'Vymazat obojí',
  restore:'Obnovit hotový projekt',
}
export type Reset = keyof typeof resets

export function restart(index:number, action:Reset):Partial<Project>{
  const model=example(index)
  return {
    ...(action==='circuit'?{}:{code:action==='restore'?model.code:'',layout:undefined,breakpoints:[]}),
    ...(action==='code'?{}:{circuit:action==='restore'?model.circuit:{parts:[],wires:[]}}),
  }
}

export function endpoint(pin:string) {
  const name=picoPinName(pin)
  return name?name+' (pin '+pin.slice(1)+')':pin
}

type HardwareStep={title:string,body:string,part?:Part,wire?:Wire}

export function stepStatus({part,wire}:HardwareStep,c:Circuit){
  if(part){
    const placed=c.parts.find(p=>p.type===part.type&&p.pins.join()===part.pins.join())
    if(!placed)return 'Vyber ＋ Součástka → '+registry[part.type].name+' a klikni na '+part.pins[0]+'.'
    if(part.type==='res'&&placed.value!==part.value)return 'V seznamu Součástky změň odpor z '+placed.value+' na '+part.value+' Ω.'
  }
  if(wire&&!c.wires.some(w=>w.a===wire.a&&w.b===wire.b||w.a===wire.b&&w.b===wire.a))
    return 'Klikni na oba označené konce. Barvu si vyber sám.'
  return '✓ Shoda se vzorem'
}

export function lesson(index?:number){
  const choice=choices.find(c=>c.index===index)
  if(!choice)return
  const project=example(choice.index)
  const {parts,wires}=project.circuit
  const lines=project.code.split('\n')
  const chapters=(notes[choice.index]||devices[choice.index])
  let cursor=-1
  const starts=chapters.map(([prefix])=>{
    cursor=lines.findIndex((line,i)=>i>cursor&&line.trim().startsWith(prefix))
    if(cursor<0)throw Error(choice.name+' · chybí '+prefix)
    return cursor
  })
  const program=chapters.map(([,title,body],i)=>({
    title,body,start:starts[i]+1,end:starts[i+1]??lines.length,
    code:lines.slice(starts[i],starts[i+1]).join('\n').trimEnd()
  }))
  const hardware=parts.map((part):HardwareStep=>{
    const {name,pins:labels}=registry[part.type]
    const value=part.type==='res'?' · '+part.value+' Ω':''
    return {title:name+value,part,body:part.pins.map((h,i)=>labels[i]+' → '+h).join(' · ')}
  })
  function contact(h:string){
    const labels=parts.flatMap(p=>p.pins.flatMap((pin,i)=>net(pin)===net(h)?
      [kinds[p.type][0]+' '+kinds[p.type][1][i]+' ('+pin+')']:[]))
    return labels.join(', ')||endpoint(h)
  }
  for(const wire of wires){
    const {a,b}=wire
    hardware.push({wire,title:endpoint(a)+' → '+endpoint(b),body:contact(a)+' ↔ '+contact(b)})
  }
  return {choice,project,hardware,program,lines}
}
export type Lesson=NonNullable<ReturnType<typeof lesson>>
