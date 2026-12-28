import {kinds,net,type Circuit} from './model'
import {picoPinName} from './wiring'
import {boardText,cameraPort} from './piBoard'
import {boardIndex,localHole} from './placement'

export function rowLabel(id:string){
  const hole=localHole(id)
  const row=net(hole)
  if(picoPinName(id))return boardText('Pico · '+picoPinName(id))
  if(id===cameraPort)return 'Konektor CAMERA'
  const label=/^[LR]\d+$/.test(row)?(row[0]==='L'?'A–E ':'F–J ')+row.slice(1):'lišta '+row
  return 'Pole '+(boardIndex(id)+1)+' · '+label
}

export function connections(circuit:Circuit,root:(hole:string)=>string){
  const nets=new Map<string,{
    id:string, wires:number[], pins:Set<string>, contacts:Map<string,Set<string>>,
    ends:{part:string,pin:string,hole:string}[]
  }>()
  function add(hole:string){
    const id=root(hole)
    if(!nets.has(id))nets.set(id,{id,wires:[],pins:new Set(),contacts:new Map(),ends:[]})
    const node=nets.get(id)!
    if(picoPinName(hole))node.pins.add(hole)
    else{
      const row=net(hole)
      if(!node.contacts.has(row))node.contacts.set(row,new Set())
      node.contacts.get(row)!.add(hole)
    }
    return node
  }
  circuit.wires.forEach(({a,b},i)=>{
    add(a).wires.push(i)
    add(b)
  })
  for(const p of circuit.parts)p.pins.forEach((hole,i)=>add(hole).ends.push({
    part:(p.label||kinds[p.type][0])+' '+p.id,pin:kinds[p.type][1][i],hole
  }))
  const source=circuit.parts.find(p=>p.type==='supply')
  return [...nets.values()].map((node,i)=>{
    const pins=[...node.pins]
    const names=[...new Set(pins.map(net))]
    const short=names.length>1
    const free=node.id!==cameraPort&&!node.wires.length&&node.ends.length===1
    const external=source?.pins.findIndex(id=>root(id)===node.id)
    const title=short?'Kolize':node.id===cameraPort?'CSI':names[0]||(external===0?'+5 V':external===1?'0 V':'N'+(i+1))
    const color=short?'#ba1745':free?'#976124':['GND','0 V'].includes(title)?'#344459':
      ['3V3','VBUS','VSYS','+5 V'].includes(title)?'#bc3a32':['#087568','#2a65ad','#7546ab','#a05222','#13798f'][i%5]
    return {...node,pins,title,short,free,color}
  })
}
