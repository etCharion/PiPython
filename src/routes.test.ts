import {expect,it} from 'vitest'
import {route} from './routes'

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
