import { PartArt } from './PartArt'
import type { Part } from './model'
import { segmentPins, shiftPins } from './kit'
import { ledIntensity } from './wiring'

const strokes = ['M-5 -12H5','M7 -10V-2','M7 2V10','M5 12H-5','M-7 10V2','M-7 -2V-10','M-5 0H5','M13 11v1']
const short:Record<string,string> = {light:'SVĚTLO',sound:'ZVUK',pir:'PIR',climate:'DHT',ranger:'SONAR',relay:'RELÉ',pump:'ČERPADLO',switchDC:'LR7843',supply:'ZDROJ',cap:'470 µF',diode:'1N5819',flyback:'OCHRANA',usb:'XFW-USB4'}
export function KitPart({p,gpio,pin,valid,out}:{p:Part,gpio:number[],pin:number,valid:boolean,out:any}){
  const shift=p.type==='shift', seven=p.type==='seven', lcd=p.type==='lcd', bar=p.type==='bar'
  const width=bar?148:shift?118:seven?50:lcd?116:84
  const screen=valid?out['lcd:'+gpio[2]+':'+gpio[3]]:undefined
  const bits=valid?(shift?out['shift:'+shiftPins.map(i=>gpio[i]).join(':')]?.bits??0:
    (seven?segmentPins:gpio.slice(0,10).map((_,i)=>i)).reduce((acc,i,b)=>acc+(ledIntensity(out[gpio[i]],false)>0?1<<b:0),0)):0
  const active=valid && ledIntensity(out[pin],false)>0
  const reading=({supply:'+5 V',cap:'+   −',diode:'A →| K',flyback:'A →| K',usb:'5 V',switchDC:active?'ON':'OFF'} as Record<string,string>)[p.type]??(
    p.type==='relay'?(active?'sepnuto':'rozepnuto'):p.type==='pump'?(active?'čerpá':'stojí'):
    p.type==='pir'?(p.value?'pohyb':'klid'):p.type==='climate'?p.value+' °C '+(p.humidity??55)+' %':
    p.type==='ranger'?(p.value?p.value+' cm':'bez odezvy'):p.value+' %')
  return <g textAnchor="middle" fontFamily="monospace" fontSize="10" fontWeight="bold" fill="white">
    <rect data-part-body="" x={-width/2} y="-16" width={width} height="32" rx="4"
      fill={bar||seven||shift?'#212939':'#125580'} stroke={valid?'#718295':'#ef922c'} strokeWidth="1.5"/>
    <g pointerEvents="none" data-bits={bar||seven||shift?bits:undefined}>
      {seven ? strokes.map((d,i)=><path key={i} d={d} strokeWidth="3" strokeLinecap="round" stroke={bits&(1<<i)?'#ff594b':'#56353e'}/>)
        : bar||shift ? Array.from({length:shift?8:10},(_,i)=>{
          const on=bits&(1<<(shift?7-i:i))
          return <g key={i} transform={'translate('+((i-(shift?3.5:4.5))*15)+' 0)'}>
            <rect x="-5.5" y={shift?-12:-13} width="11" height={shift?12:26} rx="2"
              fill={on?(shift?'#72efd1':i<6?'#5ef593':i<8?'#ffd74b':'#ff594b'):'#455264'}/>
            {shift&&<text y="11">{'HGFEDCBA'[i]}</text>}
          </g>
        }) : lcd ? <>
          <rect x="-54" y="-13" width="108" height="26" rx="2" fill={screen?'rgb('+[4,3,2].map(n=>screen['rgb'+n]??0).join(',')+')':'#9dafa7'}/>
          {[1,2].map(n=><text key={n} x="-49" y={n===1?-2:10} textAnchor="start" fill="#162435">{screen?.['row'+n]}</text>)}
        </> : <>
          <svg x="-42" y="-13" width="38" height="26"><PartArt type={p.type} value={p.value} on={active}/></svg>
          <text x="17" y="-3" fontSize="7.5">{short[p.type]}</text>
          <text x="17" y="9" fontSize="7.5" fill={active?'#ffe882':'#adeaf7'}>{valid?reading:'zapojení?'}</text>
        </>}
    </g>
  </g>
}
