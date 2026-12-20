import type { Circuit, Part } from './model'
import { sensors } from './sensors'

export const modes = {fixed:'Stálá hodnota',gradual:'Postupné změny',random:'Zcela náhodné změny'}
export type Mode = keyof typeof modes
export function adjustable(type:string) {
  return !!sensors[type] || ['stick','keypad','pot','ldr','light','sound','button','pir','climate','ranger'].includes(type)
}
export type Readings = Pick<Part,'value'|'humidity'|'readings'>
export type Live = Record<string,Readings>
export function tick(c:Circuit, live:Live, random=Math.random):Live {
  const next={...live}
  for(const p of c.parts) {
    if(!adjustable(p.type)||!p.mode||p.mode==='fixed')continue
    const old=live[p.id]||p
    const sample=(value:number,min:number,max:number,step=1)=>{
      const count=Math.round((max-min)/step)
      const delta=Math.max(1,Math.round(count/40))
      const n=p.mode==='random'?Math.floor(random()*(count+1)):
        Math.round((value-min)/step)+Math.floor(random()*(delta*2+1))-delta
      return Number((min+Math.max(0,Math.min(count,n))*step).toFixed(4))
    }
    const result:Readings={value:old.value}
    if(sensors[p.type]) {
      sensors[p.type].channels.forEach(({method,min,max,step,initial},i)=>{
        if(!i)result.value=sample(old.value,min,max,step)
        else if(p.type==='sht31') result.humidity=sample(old.humidity??initial,min,max,step)
        else (result.readings??={})[method]=sample(old.readings?.[method]??initial,min,max,step)
      })
    } else if(p.type==='stick'){
      result.value=sample(old.value,0,100)
      result.readings={y:sample(old.readings?.y??50,0,100),pressed:sample(old.readings?.pressed??0,0,1)}
    } else if(p.type==='keypad'){
      result.value=sample(old.value,0,16)
    } else if(p.type==='climate') {
      result.value=sample(old.value,0,50)
      result.humidity=sample(old.humidity??55,0,100)
    } else if(['button','pir'].includes(p.type)) {
      result.value=p.mode==='gradual' && random()<0.8 ? old.value : Number(random()>=0.5)
    } else result.value=sample(old.value,0,p.type==='ranger'?350:100)
    next[p.id]=result
  }
  return next
}
