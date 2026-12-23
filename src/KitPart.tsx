import { PartArt } from './PartArt'
import type { Part } from './model'
import { segmentPins, shiftPins } from './kit'
import { ledIntensity } from './wiring'

const strokes = ['M-5 -12H5','M7 -10V-2','M7 2V10','M5 12H-5','M-7 10V2','M-7 -2V-10','M-5 0H5','M13 11v1']
export function KitPart({p,gpio,pin,valid,out,reverse}:{reverse:number,p:Part,gpio:number[],pin:number,valid:boolean,out:any}){
  const shift=p.type==='shift', seven=p.type==='seven', lcd=p.type==='lcd', bar=p.type==='bar', chip=p.type==='mcp3008'
  const width=bar?148:shift||chip?118:seven?50:lcd?116:84
  const screen=valid?out['lcd:'+gpio[2]+':'+gpio[3]]:undefined
  const bits=valid?(shift?out['shift:'+shiftPins.map(i=>gpio[i]).join(':')]?.bits??0:
    (seven?segmentPins:gpio.slice(0,10).map((_,i)=>i)).reduce((acc,i,b)=>acc+(ledIntensity(out[gpio[i]],false)>0?1<<b:0),0)):0
  const signal=valid?out[pin]:undefined
  const level=p.type==='servo' ? signal?.hz===50&&signal.duty?Math.max(0,Math.min(180,(signal.duty-3277)/18.2)):90
    : p.type==='stepper'?signal?.steps??0
    : ledIntensity(signal,false)-(valid&&reverse>=0?ledIntensity(out[reverse],false):0)
  const data=valid&&p.type==='oled'?out['oled:'+gpio[2]+':'+gpio[3]]:signal
  if(!bar&&!shift&&!seven&&!lcd&&!chip){
    const size=['diode','flyback'].includes(p.type)?44:p.type==='cap'?47:72
    return <g data-part-body="" data-active={level!==0}>
      <svg x={-size/2} y={-size/3} width={size} height={size*2/3}>
        <PartArt type={p.type} value={p.value} level={level} data={data} axis={p.readings?.y}/>
      </svg>
      {!valid&&<circle cx={size*.34} cy={-size*.21} r="4" fill="#ef922c" stroke="white"/>}
    </g>
  }
  return <g textAnchor="middle" fontFamily="monospace" fontSize="10" fontWeight="bold" fill="white">
    <rect data-part-body="" x={-width/2} y="-16" width={width} height="32" rx="4"
      fill={bar||seven||shift||chip?'#212939':'#125580'} stroke={valid?'#718295':'#ef922c'} strokeWidth="1.5"/>
    <g pointerEvents="none" data-bits={bar||seven||shift?bits:undefined}>
      {chip ? <><path d="M-59 -6a6 6 0 0 1 0 12" stroke="#89929a" fill="none"/><text y="4" fontSize="12">MCP3008</text></> : seven ? strokes.map((d,i)=><path key={i} d={d} strokeWidth="3" strokeLinecap="round" stroke={bits&(1<<i)?'#ff594b':'#56353e'}/>)
        : bar||shift ? Array.from({length:shift?8:10},(_,i)=>{
          const on=bits&(1<<(shift?7-i:i))
          return <g key={i} transform={'translate('+((i-(shift?3.5:4.5))*15)+' 0)'}>
            <rect x="-5.5" y={shift?-12:-13} width="11" height={shift?12:26} rx="2"
              fill={on?(shift?'#72efd1':i<6?'#5ef593':i<8?'#ffd74b':'#ff594b'):'#455264'}/>
            {shift&&<text y="11">{'HGFEDCBA'[i]}</text>}
          </g>
        }) : <>
          <rect x="-54" y="-13" width="108" height="26" rx="2" fill={screen?'rgb('+[4,3,2].map(n=>screen['rgb'+n]??0).join(',')+')':'#9dafa7'}/>
          {[1,2].map(n=><text key={n} x="-49" y={n===1?-2:10} textAnchor="start" fill="#162435">{screen?.['row'+n]}</text>)}
        </>}
    </g>
  </g>
}
