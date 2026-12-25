export type Box = {left:number,right:number,top:number,bottom:number}
type Point = [number,number]
export type Line = [Point,Point]
/** Two parallel arrows keep this distance. */
const gap=8

function clear([x,y]:Point,[u,v]:Point,boxes:Box[]){
  return !boxes.some(b=>Math.min(x,u)<b.right && Math.max(x,u)>b.left &&
    Math.min(y,v)<b.bottom && Math.max(y,v)>b.top)
}

// Running along another arrow costs far more than a detour, crossing it only a little.
function conflict([x,y]:Point,[u,v]:Point,used:Line[]){
  let cost=0
  for(const [[a,b],[c,d]] of used){
    if(x===u&&a===c){
      if(Math.abs(x-a)<gap-1)cost+=12*Math.max(0,Math.min(Math.max(y,v),Math.max(b,d))-Math.max(Math.min(y,v),Math.min(b,d)))
    }else if(y===v&&b===d){
      if(Math.abs(y-b)<gap-1)cost+=12*Math.max(0,Math.min(Math.max(x,u),Math.max(a,c))-Math.max(Math.min(x,u),Math.min(a,c)))
    }else if(a===c?a>=Math.min(x,u)&&a<Math.max(x,u)&&y>=Math.min(b,d)&&y<=Math.max(b,d)
      :b>=Math.min(y,v)&&b<Math.max(y,v)&&x>=Math.min(a,c)&&x<=Math.max(a,c))cost+=30
  }
  return cost
}

// Search only the horizontal and vertical lines through padded block edges.
// A turn costs extra so a small detour wins over a staircase of short segments.
function detour(start:Point,end:Point,right:boolean,boxes:Box[],used:Line[]):Point[] | undefined {
  const sorted=(values:number[])=>[...new Set(values.filter(Number.isFinite))].sort((a,b)=>a-b)
  const xs=sorted([start[0],end[0],...boxes.flatMap(b=>[b.left,b.right]),
    ...used.flatMap(([a,b])=>a[0]===b[0]?[a[0]-gap,a[0]+gap]:[])])
  const ys=sorted([start[1],end[1],...boxes.flatMap(b=>[b.top,b.bottom]),
    ...used.flatMap(([a,b])=>a[1]===b[1]?[a[1]-gap,a[1]+gap]:[])])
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
      if((costs.get(2*(i*ys.length+j)+Number(vertical))??Infinity)<=cost||!clear([a,b],[x,y],boxes))return
      cost+=conflict([a,b],[x,y],used)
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

export function route(start:Point,end:Point,right:boolean,lane:number,obstacles:Box[],used:Line[]=[]){
  const [x,y]=start,[u,v]=end
  const exit:Point=[x+14,y], entry:Point=[u+(right?17:-17),v]
  const boxes=obstacles.map(b=>({left:b.left-9,right:b.right+9,top:b.top-9,bottom:b.bottom+9}))
  const direct=(turn:number):Point[]=>[exit,[turn,y],[turn,v],entry]
  const free=(points:Point[])=>points.every((p,i)=>!i||clear(points[i-1],p,boxes)&&!conflict(points[i-1],p,used))
  // Turn close to the target, returns of loops need the space beside the source.
  const first=right?lane:Math.max((x+u)/2,u-34)
  let path=direct(first)
  if((!right&&u<x+31)||!free(path)){
    // The next free lane keeps the usual shape. Anything else needs a search.
    const lanes=[1,-1,2,-2,3,-3,4,5,6,7,8].map(n=>first+n*gap)
      .filter(turn=>right?turn>=lane:turn>=exit[0]&&turn<=entry[0])
    const beside=!right&&u<x+31?undefined:lanes.map(direct).find(free)
    // The port can be very close to a second block. Reduce padding locally.
    const adjusted=boxes.map((b,i)=>[exit,entry].some(([a,c])=>a>b.left&&a<b.right&&c>b.top&&c<b.bottom)?obstacles[i]:b)
    const limit:Box={left:-Infinity,right:Math.min(exit[0],entry[0]),top:-Infinity,bottom:Infinity}
    path=beside??(right?detour(exit,entry,right,[...adjusted,limit],used):undefined)??detour(exit,entry,right,adjusted,used)??path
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
