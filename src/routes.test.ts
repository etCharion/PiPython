import {expect,it} from 'vitest'
import {route,type Line} from './routes'

const boxes=[
  {left:15,right:135,top:73,bottom:242},
  {left:27,right:280,top:108,bottom:181},
  {left:431,right:1057,top:54,bottom:91},
  {left:431,right:790,top:91,bottom:163},
  {left:431,right:837,top:163,bottom:320},
  {left:304,right:368,top:112,bottom:202},
]
for(const back of [false,true])it('obejde bloky '+(back?'při návratu ke smyčce':'na cestě do samostatné skupiny'),()=>{
  const path=back?route([852,319],[138,94],true,900,boxes):route([155,217],[431,70],false,465,boxes)
  for(let i=1;i<path.length;i++){
    const [x,y]=path[i-1],[u,v]=path[i]
    expect(x===u||y===v).toBe(true)
    for(const b of boxes)expect(Math.max(x,u)<=b.left||Math.min(x,u)>=b.right||
      Math.max(y,v)<=b.top||Math.min(y,v)>=b.bottom,JSON.stringify(path)).toBe(true)
  }
})

// Two branches ending at one condition, a loop around them and an arrow through the same gap.
it('vede souběžné šipky vedle sebe',()=>{
  const used:Line[]=[], all:Line[][]=[]
  const blocks=[{left:0,right:200,top:0,bottom:300},{left:320,right:500,top:0,bottom:300}]
  for(const [start,end,right] of [[[215,200],[203,280],true],[[215,100],[203,287],true],[[215,40],[203,294],true],[[200,250],[320,20],false]] as const){
    const path=route([...start],[...end],right,235,blocks,used)
    const lines=path.slice(1).map((p,i):Line=>[path[i],p])
    used.push(...lines)
    all.push(lines)
  }
  all.forEach((a,i)=>all.slice(i+1).forEach(b=>{
    for(const [p,q] of a)for(const [r,s] of b)for(const k of [0,1]){
      if(p[k]!==q[k]||r[k]!==s[k]||Math.abs(p[k]-r[k])>=7)continue
      const o=1-k
      expect(Math.min(Math.max(p[o],q[o]),Math.max(r[o],s[o]))-Math.max(Math.min(p[o],q[o]),Math.min(r[o],s[o])),JSON.stringify(all)).toBeLessThanOrEqual(0)
    }
  }))
})
