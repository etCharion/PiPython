export type Box = {left:number,right:number,top:number,bottom:number}
type Point = [number,number]

function clear([x,y]:Point,[u,v]:Point,boxes:Box[]){
  return !boxes.some(b=>Math.min(x,u)<b.right && Math.max(x,u)>b.left &&
    Math.min(y,v)<b.bottom && Math.max(y,v)>b.top)
}

// Search only the horizontal and vertical lines through padded block edges.
// A turn costs extra so a small detour wins over a staircase of short segments.
function detour(start:Point,end:Point,right:boolean,boxes:Box[]):Point[] | undefined {
  const sorted=(values:number[])=>[...new Set(values.filter(Number.isFinite))].sort((a,b)=>a-b)
  const xs=sorted([start[0],end[0],...boxes.flatMap(b=>[b.left,b.right])])
  const ys=sorted([start[1],end[1],...boxes.flatMap(b=>[b.top,b.bottom])])
  type Step={i:number,j:number,vertical:boolean,cost:number,score:number,prev?:Step}
  const queue:Step[]=[]
  const costs=new Map<number,number>()
  function visit(i:number,j:number,vertical:boolean,prev?:Step){
    const x=xs[i],y=ys[j]
    if(x===undefined||y===undefined)return
    let cost=0
    if(prev){
      const a=xs[prev.i],b=ys[prev.j]
      cost=prev.cost+Math.abs(x-a)+Math.abs(y-b)+(prev.vertical===vertical?0:24)
      if(!clear([a,b],[x,y],boxes))return
    }
    const key=2*(i*ys.length+j)+Number(vertical)
    if((costs.get(key)??Infinity)<=cost)return
    costs.set(key,cost)
    const score=cost+Math.abs(x-end[0])+Math.abs(y-end[1])
    let lo=0,hi=queue.length
    while(lo<hi){
      const mid=(lo+hi)>>1
      if(queue[mid].score>=score)lo=mid+1
      else hi=mid
    }
    queue.splice(lo,0,{i,j,vertical,cost,score,prev})
  }
  visit(xs.indexOf(start[0]),ys.indexOf(start[1]),false)
  while(queue.length){
    const step=queue.pop()!
    const {i,j}=step
    if(step.cost>costs.get(2*(i*ys.length+j)+Number(step.vertical))!)continue
    if(xs[i]===end[0]&&ys[j]===end[1]){
      const points:Point[]=[]
      for(let node:Step|undefined=step;node;node=node.prev)
        points.push([xs[node.i],ys[node.j]])
      return points.reverse()
    }
    // Leave the source on the right and approach the target from its open side.
    if(step.prev&&(right||xs[i-1]!==end[0]||ys[j]!==end[1]))visit(i-1,j,false,step)
    if(!right||xs[i+1]!==end[0]||ys[j]!==end[1])visit(i+1,j,false,step)
    visit(i,j-1,true,step)
    visit(i,j+1,true,step)
  }
}

export function route(start:Point,end:Point,right:boolean,lane:number,obstacles:Box[],connections:Box[]=[]){
  const [x,y]=start,[u,v]=end
  const exit:Point=[x+14,y], entry:Point=[u+(right?17:-17),v]
  const boxes=obstacles.map(b=>({left:b.left-9,right:b.right+9,top:b.top-9,bottom:b.bottom+9}))
  const barriers=[...boxes,...connections]
  const turn=right?lane:(x+u)/2
  let path:Point[]=[exit,[turn,y],[turn,v],entry]
  if((!right&&u<x+31)||path.some((p,i)=>i&&!clear(path[i-1],p,barriers))){
    // The port can be very close to a second block. Reduce padding locally.
    const adjusted=boxes.map((b,i)=>[exit,entry].some(([a,c])=>a>b.left&&a<b.right&&c>b.top&&c<b.bottom)?obstacles[i]:b)
    const limit:Box={left:-Infinity,right:Math.min(exit[0],entry[0]),top:-Infinity,bottom:Infinity}
    const preferred=right?[...adjusted,...connections,limit]:adjusted
    path=detour(exit,entry,right,preferred)??(right?detour(exit,entry,right,adjusted):undefined)??path
  }
  const points:Point[]=[]
  for(const p of [start,...path,[u+(right?5:-5),v] as Point]){
    const a=points.at(-2),b=points.at(-1)
    if(b&&b[0]===p[0]&&b[1]===p[1])continue
    if(a&&b&&((a[0]===b[0]&&b[0]===p[0])||(a[1]===b[1]&&b[1]===p[1])))points.pop()
    points.push(p)
  }
  return points
}

export function rounded(points:Point[]){
  let d='M'+points[0].join(' ')
  for(let i=1;i<points.length-1;i++){
    const [x,y]=points[i],a=points[i-1],b=points[i+1]
    const r=Math.min(8,Math.hypot(a[0]-x,a[1]-y)/2,Math.hypot(b[0]-x,b[1]-y)/2)
    const near=([u,v]:Point)=>(x+Math.sign(u-x)*r)+' '+(y+Math.sign(v-y)*r)
    d+=' L'+near(a)+' Q'+x+' '+y+' '+near(b)
  }
  return d+' L'+points.at(-1)!.join(' ')
}
