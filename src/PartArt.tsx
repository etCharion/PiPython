import { keys } from './extensions'
import { useLayoutEffect, useRef, type ReactNode } from 'react'

const metal = '#afb9c2'
const ink = '#202830'
const paper = '#edf4f0'
const gold = '#c9ab61'

function Mark({x, y, children, size = 8, fill = paper}: {
  x: number, y: number, children: ReactNode, size?: number, fill?: string
}) {
  return <text x={x} y={y} textAnchor="middle" fill={fill} fontFamily="monospace" fontWeight="bold" fontSize={size}>{children}</text>
}

function Pcb({title, color = '#187f61', children, grove = false}: {
  title: string, color?: string, children: ReactNode, grove?: boolean
}) {
  return <>
    <rect x="12" y="7" width="96" height="65" rx="4" fill={color} stroke={ink} strokeWidth="2"/>
    <path d="M25 25h10l10 10h10m40-10H79L67 37M25 53h15l14-10m42 10H80L67 43" fill="none" stroke="#fff" opacity=".21"/>
    {[19, 101].map(x => <g key={x}>
      <circle cx={x} cy="15" r="3" fill={ink} stroke={gold}/>
      <circle cx={x} cy="63" r="3" fill={ink} stroke={gold}/>
    </g>)}
    <Mark x={60} y={18}>{title}</Mark>
    {children}
    {grove ? <g>
      <rect x="42" y="54" width="36" height="18" rx="2" fill="#eee8d7" stroke="#ada38e"/>
      <path d="M46 69V58h28v11" fill="#9e988b" stroke="#fffcf0" strokeWidth="2"/>
      <path d="M50 61v7m7-7v7m6-7v7m7-7v7" stroke="#5b594f" strokeWidth="2"/>
    </g> : null}
  </>
}

function Chip({x = 47, y = 26, width = 26, height = 22}: {
  x?: number, y?: number, width?: number, height?: number
}) {
  return <>
    {[.14, .38, .62, .86].map(f => <path key={f} d={`M${x + f * width} ${y - 4}v${height + 8}`} stroke={metal} strokeWidth="2.5"/>)}
    <rect x={x} y={y} width={width} height={height} rx="2" fill={ink} stroke="#5b6670"/>
    <circle cx={x + 4} cy={y + 4} r="1.5" fill="#858d94"/>
  </>
}

function Barrel({x, y, radius = 16, mesh = false}: {x: number, y: number, radius?: number, mesh?: boolean}) {
  return <>
    <circle cx={x} cy={y} r={radius} fill="#a2adb3" stroke="#5b6468" strokeWidth="1.4"/>
    <circle cx={x} cy={y} r={radius - 2} fill="#dbe1e3" stroke="#f6fafb"/>
    <circle cx={x} cy={y} r={radius - 5} fill={mesh ? '#464c50' : '#2c3238'} stroke="#6b767d"/>
    <circle cx={x} cy={y} r={radius - 7} fill="none" stroke="#a9b5b9" strokeDasharray={mesh ? '1 1.3' : undefined}/>
    {mesh && <path d={`M${x - 5} ${y}h10m-9-3h8m-8 6h8m-7-8v10m3-11v12m3-11v10`} stroke="#b5bdc0" strokeWidth=".55"/>}
  </>
}

function Terminal({x, y, count = 2}: {x: number, y: number, count?: number}) {
  return <g transform={`translate(${x} ${y})`}>
    <rect width={count * 12} height="20" rx="2" fill="#287c9d" stroke="#143d51"/>
    {Array.from({length: count}, (_, i) => <g key={i} transform={`translate(${6 + i * 12} 0)`}>
      <circle cy="7" r="4" fill={metal} stroke="#25434d"/>
      <path d="m-2 9 4-4" stroke="#48545f"/>
      <rect x="-4" y="13" width="8" height="5" rx="1" fill="#17303b"/>
    </g>)}
  </g>
}

const segments = ['M4 3h10l-2 2H6z','M15 4l-1 9-2-2 1-5z','M14 15l-1 9-2-2 1-5z',
  'M2 25h10l-2-2H4z','M2 24l1-9 2 2-1 5z','M3 13l1-9 2 2-1 5z','M4 14l2-1h6l1 1-2 1H5z']

function Digit({x, y, lit}: {x: number, y: number, lit: boolean}) {
  return <g transform={`translate(${x} ${y})`}>
    {segments.map(d => <path key={d} d={d} fill={lit ? '#ff4c53' : '#713f43'}/>)}
    <circle cx="16" cy="24" r="1.25" fill={lit ? '#ff4c53' : '#713f43'}/>
  </g>
}

function Led({rgb, on}: {rgb: boolean, on: boolean}) {
  return <>
    <path d={rgb ? 'M44 51v19m11-19v24m10-24v20m11-20v17' : 'M53 51v23m14-23v18'} stroke={metal} strokeWidth="3"/>
    <path d="M41 49V27a19 19 0 0 1 38 0v22h3v7H38v-7z" fill={rgb ? (on ? '#d2b1ff' : '#c7d4da') : (on ? '#ff5868' : '#b82645')} stroke={rgb ? '#83969d' : '#7b1930'} strokeWidth="2"/>
    <path d="M47 29c0-8 4-14 11-16" fill="none" stroke="#fff" strokeWidth="4" opacity=".53" strokeLinecap="round"/>
    {rgb && ['#f64e61','#3fac78','#4c8fee'].map((color, i) => <rect key={color} x={48 + i*9} y="39" width="6" height="7" rx="1" fill={color}/>)}
    <path d="M42 50h35" stroke="#fff" opacity=".3"/>
  </>
}

function PhotoCell({x, y, radius = 16}: {x: number, y: number, radius?: number}) {
  return <g transform={`translate(${x} ${y}) scale(${radius / 16})`}>
    <circle r="16" fill="#806252"/>
    <circle r="13.8" fill="#f2bf88" stroke="#ffe0ad"/>
    <path d="M-9-7h14v3H-6v3H8v3H-8v3H5v3H-3" stroke="#a63b34" strokeWidth="1.7" fill="none"/>
  </g>
}

function Rotor({x, y, speed, children}: {x: number, y: number, speed: number, children: ReactNode}) {
  const group = useRef<SVGGElement>(null)
  const rotation = useRef<Animation>(null)

  useLayoutEffect(() => {
    const effect = new KeyframeEffect(group.current, [
      {transform: 'rotate(0turn)'}, {transform: 'rotate(1turn)'},
    ], {duration: 650, iterations: Infinity})
    const animation = new Animation(effect, document.timeline)
    rotation.current = animation
    return () => animation.cancel()
  }, [])

  useLayoutEffect(() => {
    const animation = rotation.current!
    if (speed === 0) {
      animation.pause()
    } else {
      // Changing the playback rate preserves the current angle.
      if(speed<0 && Number(animation.currentTime)<65000000)animation.currentTime=Number(animation.currentTime)+65000000
      animation.updatePlaybackRate(speed)
      animation.play()
    }
  }, [speed])

  return <g ref={group} data-rotor={speed!==0} style={{transformOrigin: `${x}px ${y}px`}}>{children}</g>
}

function Artwork({type, value, level, data, axis=50}: {type: string, value: number, level: number, data?:Record<string,any>,axis?:number}) {
  const on = level > 0
  switch (type) {
    case 'led': case 'rgb': return <Led rgb={type === 'rgb'} on={on}/>
    case 'res': {
      const colors = ['#463531','#86452c','#cf333c','#d37523','#d9af37','#41905c','#3973a3','#885297','#677279','#eee4ce']
      const digits = Math.max(10, Math.round(value)).toExponential(1).match(/^(\d)\.(\d)e\+(\d+)$/)
      const stripes = digits ? [colors[+digits[1]], colors[+digits[2]], colors[Math.max(0, Math.min(9, +digits[3] - 1))], gold] : ['#d37523','#d37523','#86452c',gold]
      return <>
        <path d="M8 39h104" stroke={metal} strokeWidth="5" strokeLinecap="round"/>
        <path d="M24 39c0-10 5-15 13-15 5 0 8 3 12 3h22c4 0 7-3 12-3 8 0 13 5 13 15s-5 15-13 15c-5 0-8-3-12-3H49c-4 0-7 3-12 3-8 0-13-5-13-15Z" fill="#e1be8a" stroke="#966f48" strokeWidth="1.5"/>
        {stripes.map((fill, i) => <rect key={i} x={[37, 49, 61, 80][i]} y={i === 0 || i === 3 ? 25 : 28} width="6" height={i === 0 || i === 3 ? 28 : 23} fill={fill}/>)}
        <path d="M30 33q4-6 10-4m6 2h28m5-2q7-2 11 4" stroke="#fff" opacity=".3" fill="none"/>
      </>
    }
    case 'diode': case 'flyback': return <>
      <path d="M8 39h104" stroke={metal} strokeWidth="4"/>
      <rect x="30" y="26" width="60" height="26" rx="5" fill={ink} stroke="#59616b"/>
      <path d="M80 27v24" stroke={metal} strokeWidth="7"/>
      <path d="M35 30h39" stroke="#5b6570" strokeWidth="2"/>
      <Mark x={53} y={43} size={7}>{type === 'diode' ? '1N5819' : 'D'}</Mark>
    </>
    case 'ldr': return <>
      <path d="M54 43v29m12-29v29" stroke={metal} strokeWidth="2.5"/>
      <PhotoCell x={60} y={32} radius={22}/>
    </>
    case 'button': return <>
      <path d="M25 21H11m14 36H11m84-36h14M95 57h14" stroke={metal} strokeWidth="6"/>
      <rect x="24" y="7" width="72" height="64" rx="5" fill="#25313c" stroke="#151b22" strokeWidth="2"/>
      <rect x="29" y="12" width="62" height="52" rx="4" fill="#a8b2b9" stroke="#d7dddf"/>
      <circle cx="60" cy="38" r={on ? 16 : 20} fill="#181e23" stroke="#4d5962" strokeWidth="2"/>
      <path d="M48 30q12-9 24 0" fill="none" stroke="#3b434b" strokeWidth="2"/>
      {[34, 86].map(x => <g key={x}><circle cx={x} cy="17" r="3" fill={ink}/><circle cx={x} cy="59" r="3" fill={ink}/></g>)}
    </>
    case 'pot': return <>
      <path d="M39 54v18m21-18v18m21-18v18" stroke={metal} strokeWidth="4"/>
      <rect x="27" y="8" width="66" height="52" rx="6" fill="#245988" stroke="#183451" strokeWidth="2"/>
      <circle cx="60" cy="34" r="22" fill="#b3a78a" stroke="#ddd1ae" strokeWidth="2"/>
      <circle cx="60" cy="34" r="16" fill="#ddddcc" stroke="#7f796a"/>
      <path d="M49 34h22m-11-8v16" stroke="#5f5c53" strokeWidth="3" transform={`rotate(${(value - 50) * 2.7} 60 34)`}/>
      <Mark x={40} y={55} size={5}>103</Mark>
    </>
    case 'buzz': return <>
      <path d="M46 48v25m28-25v22" stroke={metal} strokeWidth="3"/>
      <path d="M26 30v17a34 18 0 0 0 68 0V30" fill="#222b32" stroke="#111820"/>
      <ellipse cx="60" cy="30" rx="34" ry="23" fill="#343e48" stroke="#10171b" strokeWidth="2"/>
      <circle cx="60" cy="30" r="7" fill="#14191e" stroke="#5a6773"/>
      <Mark x={43} y={34}>+</Mark>
    </>
    case 'cap': return <>
      <path d="M48 52v21m24-21v17" stroke={metal} strokeWidth="3"/>
      <path d="M34 20h52v30c0 20-52 20-52 0z" fill="#303941" stroke="#161c22" strokeWidth="2"/>
      <path d="M71 23h10v32l-10 4Z" fill="#a1a8ac"/>
      <ellipse cx="60" cy="20" rx="26" ry="12" fill="#bac0c4" stroke="#767e85"/>
      <path d="m52 16 16 8m-16 0 16-8" stroke="#7c868e" strokeWidth="2.5"/>
      <Mark x={53} y={48} size={8}>470µF</Mark>
      <Mark x={76} y={44} fill={ink}>−</Mark>
    </>
    case 'shift': case 'mcp3008': case 'bar': case 'seven': {
      const count = type === 'shift' || type === 'mcp3008' ? 8 : type === 'bar' ? 10 : 5
      return <>
        {Array.from({length: count}, (_, i) => <path key={i} d={`M${20 + i * 80 / (count - 1)} 9v60`} stroke={metal} strokeWidth="4"/>)}
        <rect x="11" y="16" width="98" height="46" rx="4" fill={type === 'bar' ? '#ebe8d8' : ink} stroke="#5e6871" strokeWidth="2"/>
        {type === 'bar' ? Array.from({length: 10}, (_, i) => <rect key={i} x={16 + i * 9} y="24" width="7" height="30" rx="1" fill={on ? '#ff505a' : '#aa3345'} stroke="#702638" strokeWidth=".6"/>)
          : type === 'seven' ? <g transform="translate(46 17) scale(1.7)"><Digit x={0} y={0} lit={on}/></g>
          : <><path d="M12 32a7 7 0 0 1 0 14" stroke="#89929a" fill="none"/><Mark x={62} y={43} size={13}>{type === 'shift' ? '74HC595' : 'MCP3008'}</Mark><circle cx="20" cy="54" r="2" fill="#9ca5aa"/></>}
      </>
    }
    case 'tm': return <Pcb title="TM1637" color="#1e699c">
      <rect x="23" y="22" width="74" height="35" rx="2" fill={ink} stroke="#72818a"/>
      {[25, 43, 61, 79].map(x => <Digit key={x} x={x} y={25} lit={on}/>)}
      <path d="M59 37v6" stroke={on ? '#ff4c53' : '#713f43'} strokeWidth="1.6" strokeDasharray="1.5 2"/>
      <path d="M48 60v10m8-10v10m8-10v10m8-10v10" stroke={gold} strokeWidth="3.5"/>
    </Pcb>
    case 'light': return <Pcb title="GROVE LIGHT" grove>
      <PhotoCell x={63} y={36} radius={13}/><Chip x={28} y={31} width={14} height={11}/>
    </Pcb>
    case 'sound': return <Pcb title="GROVE SOUND" grove>
      <Barrel x={75} y={37} radius={14} mesh/><Chip x={32} y={30} width={19} height={13}/>
    </Pcb>
    case 'relay': return <Pcb title="GROVE RELAY" grove>
      <rect x="24" y="23" width="45" height="27" rx="2" fill={on ? '#407ba9' : '#174a79'} stroke="#629ad0"/>
      <Mark x={46} y={35} size={6}>RELAY</Mark><Mark x={46} y={43} size={5}>3V</Mark>
      <path d="M34 47h22" stroke="white" strokeWidth="2" style={{transformOrigin:"34px 47px",transform:on?"rotate(0deg)":"rotate(-18deg)",transition:"transform .16s"}}/>
      <Terminal x={76} y={26}/>
    </Pcb>
    case 'ranger': return <Pcb title="ULTRASONIC V2" grove>
      <Barrel x={39} y={37} radius={17} mesh/><Barrel x={81} y={37} radius={17} mesh/>
    </Pcb>
    case 'climate': return <Pcb title="GROVE DHT" grove>
      <rect x="42" y="21" width="36" height="31" rx="2" fill="#299ed5" stroke="#7ad0f3"/>
      {[26, 31, 36, 41, 46].map(y => <path key={y} d={`M47 ${y}h26`} stroke="#146086" strokeWidth="2.6" strokeDasharray="3 2"/>)}
    </Pcb>
    case 'pir': return <Pcb title="HW-416A" color="#20654d">
      <path d="M49 60v9m11-9v9m11-9v9" stroke={gold} strokeWidth="3"/>
      <circle cx="60" cy="39" r="23" fill="#becdd1" stroke="#667b80"/>
      <path d="m60 18 13 5 8 15-7 15-14 7-14-7-7-15 8-15z" fill="#edf6f6" stroke="#d8e6e9"/>
      <path d="m60 18 7 13 13 7-13 8-7 14-7-14-13-8 13-7z" fill="#f9ffff" stroke="#dce8eb"/>
      <path d="m53 31 14 0 0 15-14 0Z" fill="#e6eff0" stroke="#d6e5e8"/>
    </Pcb>
    case 'lcd': return <Pcb title="LCD RGB V4">
      <rect x="24" y="23" width="72" height="33" rx="2" fill={ink} stroke="#60736f" strokeWidth="2"/>
      <rect x="29" y="28" width="62" height="23" rx="1" fill="#77c8ab"/>
      <path d="M32 35h55m-55 9h55" stroke="#4b9b81" strokeWidth="6" strokeDasharray="5 2"/>
      <Mark x={47} y={39} size={7} fill="#133937">Ahoj</Mark>
      <path d="M46 62v7m7-7v7m7-7v7m7-7v7m7-7v7" stroke={gold} strokeWidth="3"/>
    </Pcb>
    case 'switchDC': return <Pcb title="LR7843" color="#284e88">
      <Chip x={41} y={28} width={26} height={22}/>
      <path d="M46 32h16v13H46z" fill="#a7b0b7" stroke="#e1e4e6"/>
      <Terminal x={76} y={34}/>
      <path d="M23 32v19m7-19v19" stroke={gold} strokeWidth="3"/>
      <circle cx="45" cy="56" r="2.5" fill={on ? '#ff6050' : '#862f2e'}/>
    </Pcb>
    case 'supply': return <>
      <path d="M81 36c21 0 6 22 27 22" fill="none" stroke={ink} strokeWidth="5"/>
      <path d="M105 56l10-6m-10 10 10 5" stroke="#ba5846" strokeWidth="3"/>
      <path d="M20 31H6m14 16H6" stroke={metal} strokeWidth="5"/>
      <rect x="17" y="17" width="72" height="46" rx="8" fill="#353c46" stroke="#181d24" strokeWidth="2"/>
      <path d="M23 25h60" stroke="#66717b"/>
      <rect x="36" y="32" width="34" height="20" rx="2" fill="#202830"/>
      <Mark x={53} y={46} size={12}>5 V</Mark>
    </>
    case 'motor': return <>
      <path d="M5 26H32M5 52H32" stroke={gold} strokeWidth="6"/>
      <rect x="17" y="12" width="70" height="54" rx="12" fill={metal} stroke={ink} strokeWidth="2"/>
      <path d="M30 14V64M40 23V55" stroke="#647581" strokeWidth="6" strokeLinecap="round"/>
      <circle cx="80" cy="39" r="28" fill="#687783" stroke={ink} strokeWidth="2"/>
      <Rotor x={80} y={39} speed={level}><circle cx="80" cy="39" r="21" fill={paper}/>
        <path d="M80 39L73 19Q86 16 93 23Z" fill="#c32c57"/><circle cx="80" cy="39" r="8" fill={gold} stroke={ink}/></Rotor>
    </>
    case 'servo': case 'stepper': {
      const servo=type==='servo'
      return <>
        <rect x="8" y="29" width="104" height="24" rx="6" fill={servo?'#184697':metal} stroke={ink}/>
        {[16,104].map(x=><circle key={x} cx={x} cy="41" r="4" fill={ink}/>)}
        <rect x="23" y="12" width="74" height="58" rx={servo?5:28} fill={servo?'#2569c8':'#96a9b5'} stroke={ink} strokeWidth="2"/>
        <circle cx="60" cy="40" r="22" fill={servo?'#164285':'#e2e8eb'} stroke={ink}/>
        <g data-angle={level} style={{transformOrigin:'60px 40px',transform:'rotate('+(servo?level-90:level*360/4096)+'deg)',transition:servo?'transform .35s ease':'transform .03s linear'}}>
          <path d="M51 40L55 7Q60 1 65 7L69 40Q60 57 51 40" fill={servo?paper:gold} stroke={ink}/>
          {[11,18,25,40].map(y=><circle key={y} cx="60" cy={y} r={y===40?4:1.8} fill={ink}/>)}
        </g>
      </>
    }
    case 'bridgeDC': return <Pcb title="DRV8833" color="#56337c">
      <path d="M26 30H94M26 42H94M26 54H94" stroke={gold} strokeWidth="7" strokeDasharray="8 4"/>
      <rect x="40" y="23" width="40" height="38" rx="3" fill={ink}/><Mark x={60} y={46} size={13}>H</Mark></Pcb>
    case 'npn': return <>
      <path d="M44 38V70M60 38V70M76 38V70" stroke={metal} strokeWidth="5"/>
      <path d="M30 45V19Q60 -3 90 19V45Z" fill={ink} stroke="#080f18" strokeWidth="2"/>
      <Mark x={60} y={27} size={11}>NPN</Mark><Mark x={60} y={41}>C  B  E</Mark>
    </>
    case 'stick':return <Pcb title="X · Y" color="#354358">
      <circle cx="60" cy="44" r="24" fill="#101620"/>
      <g transform={'translate('+(60+(value-50)*.24)+' '+(44+(axis-50)*.22)+')'}>
        <circle r="19" fill="#526072" stroke={ink} strokeWidth="3"/><circle r="13" fill={ink} stroke="#7b8690"/>
        <path d="M-7 0H7M0 -7V7" stroke={paper} strokeWidth="2"/></g></Pcb>
    case 'keypad':return <Pcb title="" color="#253656">{[...keys].map((k,i)=><g key={k} transform={'translate('+(32+i%4*19)+' '+(17+Math.floor(i/4)*15)+')'}>
      <rect x="-8" y="-6" width="16" height="13" rx="2" fill={value===i+1?'#e79b27':i%4===3?'#a62652':'#32639d'}/><Mark x={0} y={4} size={10}>{k}</Mark></g>)}</Pcb>
    case 'strip':return <>
      <rect x="2" y="28" width="116" height="24" rx="3" fill={ink}/>
      {Array.from({length:8},(_,i)=><g key={i} transform={'translate('+(11+i*14)+' 40)'}>
        <rect x="-6" y="-6" width="12" height="12" fill={paper} rx="2"/>
        <circle r="5" fill={data?.['rgb'+i]?'#'+data['rgb'+i].toString(16).padStart(6,'0'):'#85929d'}/></g>)}
    </>
    case 'oled':return <Pcb title="" color="#13588c"><rect x="23" y="11" width="74" height="56" fill={ink} rx="3"/>
      <svg x="24" y="20" width="72" height="36" viewBox="0 0 128 64" fill="#73e8ff">
      {data?Object.entries(data).map(([k,v])=>{
        const [kind,x,y]=k.split(':')
        return kind==='text'?<text key={k} x={x} y={+y+8} fontSize="11" fontFamily="monospace">{v}</text>:kind==='dot'?<rect key={k} x={x} y={y} width="1" height="1"/>:null
      }):<Mark x={64} y={39} size={18} fill="#73e8ff">128 × 64</Mark>}</svg></Pcb>
    case 'pump': return <>
      <path d="M39 26Q25 16 11 25m28 6q-18-6-28 1" stroke="#9e4650" strokeWidth="3" fill="none"/>
      <rect x="29" y="19" width="54" height="46" rx="12" fill="#73818b" stroke="#374550" strokeWidth="2"/>
      <path d="M48 58V21h22v37" stroke="#aebbc1" strokeWidth="2" fill="#9faab0"/>
      <circle cx="79" cy="43" r="22" fill="#e2eceb" stroke="#778aa0" strokeWidth="2"/>
      <circle cx="79" cy="43" r="15" fill="#aebcc7" stroke="#f3f9f8" strokeWidth="2"/>
      <path d="M78 42h35v10H80" fill="#e2eceb" stroke="#778aa0" strokeWidth="2"/>
      <path d="M108 43v8" stroke="#9aa9b5"/>
      <g fill="#32647b">
        <Rotor x={79} y={43} speed={level}>
          {[0,120,240].map(a=><path key={a} transform={'rotate('+a+' 79 43)'} d="M79 43Q68 30 82 30L81 42Z"/>)}
          <circle cx="79" cy="43" r="3"/>
        </Rotor>
      </g>
    </>
    case 'camera': return <>
      <rect x="21" y="1" width="78" height="76" rx="5" fill="#12704f" stroke={ink} strokeWidth="2"/>
      {[[28,8],[92,8],[28,70],[92,70]].map(([x,y])=><circle key={x+'-'+y} cx={x} cy={y} r="3" fill={ink} stroke={gold}/>)}
      <rect x="40" y="13" width="40" height="40" rx="3" fill="#2c3238" stroke="#7b8690"/>
      <circle cx="60" cy="33" r="15" fill="#11161c" stroke="#657078" strokeWidth="2"/>
      <circle cx="60" cy="33" r="8" fill="#27476b"/><circle cx="57" cy="30" r="2.5" fill="#cfe4f5"/>
      <rect x="36" y="62" width="48" height="13" rx="1" fill="#efe9dc" stroke="#a49c88"/>
      <path d="M39 68h42" stroke="#2c3238" strokeWidth="2"/>
    </>
    case 'usb': return <Pcb title="XFW-USB4" color="#22678c">
      <rect x="36" y="22" width="48" height="31" rx="3" fill="#bcc5c9" stroke="#f4f6f7"/>
      <rect x="42" y="25" width="36" height="18" rx="2" fill="#243340" stroke="#7a878f"/>
      <path d="M44 36h32v5H44z" fill="#e5e1d8"/>
      <path d="M48 37v3m8-3v3m8-3v3m8-3v3m-24 19v10m8-10v10m8-10v10m8-10v10" stroke={gold} strokeWidth="2"/>
    </Pcb>
    case 'sht31': case 'bh1750': case 'bme280': case 'lis3dh': case 'vl53l0x': {
      const [title, color] = {
        sht31: ['SHT31', '#312f32'], bh1750: ['BH1750', '#145889'],
        bme280: ['BME280', '#6d3c90'], lis3dh: ['LIS3DH', '#176e99'],
        vl53l0x: ['VL53L0X', '#3b3e50'],
      }[type]
      return <Pcb title={title} color={color}>
        <rect x="29" y="28" width="10" height="6" rx="1" fill="#c6ad8e" stroke={metal}/>
        <rect x="80" y="43" width="11" height="6" rx="1" fill="#c6ad8e" stroke={metal}/>
        <Chip/>
        {type === 'bme280' ? <><rect x="47" y="27" width="26" height="20" rx="2" fill={metal}/><circle cx="52" cy="32" r="2" fill={ink}/></>
          : type === 'vl53l0x' ? <><rect x="48" y="28" width="24" height="18" rx="2" fill="#706e7e"/><circle cx="55" cy="37" r="4" fill="#191524"/><circle cx="65" cy="37" r="4" fill="#3b2d49"/></>
          : type === 'bh1750' ? <rect x="54" y="29" width="13" height="15" rx="2" fill="#e2dabc" stroke="#b89971"/>
          : type === 'sht31' ? <circle cx="60" cy="36" r="4" fill="#a5aab1" stroke="#515964"/>
          : <path d="M53 41v-9m0 9h13m-13-9-2 3m2-3 2 3m11 6-3-2m3 2-3 2" stroke="#bdc9ce" fill="none"/>}
        {[42, 54, 66, 78].map((x, i) => <g key={x}>
          <Mark x={x} y={57} size={4.5}>{['VCC','GND','SDA','SCL'][i]}</Mark>
          <circle cx={x} cy="65" r="3.8" fill={ink} stroke={gold} strokeWidth="1.8"/>
        </g>)}
      </Pcb>
    }
    default: return null
  }
}

export function PartArt({type, value = 50, level = type==='servo'?90:0,data,axis}: {type: string, value?: number, level?: number,data?:Record<string,any>,axis?:number}) {
  return <svg viewBox="0 0 120 78" width="100%" height="100%" aria-hidden="true" focusable="false">
    <Artwork data={data} axis={axis} type={type} value={value} level={level}/>
  </svg>
}
