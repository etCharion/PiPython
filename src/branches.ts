import {kinds,type Circuit} from './model'
import type {connections} from './connections'

type Node=ReturnType<typeof connections>[number]

// Finds branches that differ only in the pin they use, such as ten resistors
// of an LED bar. The first one stays visible and stands for the others.
export function branches(circuit:Circuit,nodes:Node[],root:(hole:string)=>string,valid:(id:unknown)=>boolean){
  const nodeOf=new Map(nodes.map(n=>[n.id,n]))
  const at=(hole:string)=>nodeOf.get(root(hole))!
  const shared=(n:Node)=>n.ends.length>2||n.short||!/^(GP|N)\d+$/.test(n.title)
  const ends=new Map<string,{p:Circuit['parts'][number],pin:string}[]>()
  for(const p of circuit.parts)p.pins.forEach((hole,i)=>{
    const id=root(hole),label=kinds[p.type][1][i]
    // Numbered pins of a larger part (1+, 2+ …) play the same role.
    const pin=p.pins.length<3?label:/\d/.test(label)?label.replace(/\d+/,''):''
    ends.set(id,[...ends.get(id)||[],{p,pin}])
  })
  let colors=new Map(circuit.parts.map(p=>[p,JSON.stringify([p.type,p.value,p.label,valid(p.id)])]))
  for(let round=0;round<4;round++){
    const next=circuit.parts.map(p=>[p,JSON.stringify([colors.get(p),p.pins.map(hole=>{
      const n=at(hole)
      if(shared(n))return n.id
      return [n.title.replace(/\d+/,''),...ends.get(n.id)!.filter(e=>e.p!==p).map(e=>e.pin+colors.get(e.p)).sort()]
    })])] as const)
    const names=new Map<string,string>()
    for(const [,key] of next)if(!names.has(key))names.set(key,'#'+names.size)
    colors=new Map(next.map(([p,key])=>[p,names.get(key)!]))
  }
  const groups=new Map<string,Circuit['parts']>()
  for(const p of circuit.parts){
    const key=colors.get(p)!
    groups.set(key,[...groups.get(key)||[],p])
  }
  const count=new Map<unknown,number>()
  const chosen=new Set<string>()
  for(const p of circuit.parts){
    const queue=[p]
    for(const item of queue){
      const key=colors.get(item)!,size=groups.get(key)!.length
      if(size<3||chosen.has(key))continue
      chosen.add(key)
      count.set(item.id,size)
      for(const hole of item.pins)if(!shared(at(hole)))queue.push(...ends.get(root(hole))!.map(e=>e.p))
    }
  }
  const parts=new Set(circuit.parts.filter(p=>chosen.has(colors.get(p)!)&&!count.has(p.id)).map(p=>p.id as unknown))
  const nets=new Set(nodes.filter(n=>!shared(n)&&ends.get(n.id)?.some(e=>parts.has(e.p.id))).map(n=>n.id))
  // A representative must stay complete. Otherwise show the whole circuit.
  if(circuit.parts.some(p=>count.has(p.id)&&p.pins.some(hole=>nets.has(root(hole)))))
    return {parts:new Set<unknown>(),nets:new Set<string>(),count:new Map<unknown,number>()}
  return {parts,nets,count}
}
