import { blockIssues, reconcile } from './reconcile'
import { tick, type Live } from './simulation'
import { emptyTrace, failureInfo, recordTrace, pathAt } from './trace'
import {openWiki} from './wikiLinks'
import {warningTopic} from './diagnostics'
import { moveStops } from './debugView'
import { Graph, Variables } from './Monitor'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { sensors } from './sensors'
import { example, analyze, inputs, Project, kinds } from './model'
import { Pico } from './device'
import { defs, checks, traced, imports, inspect } from './python'
import { Editor, Help } from './Editor'
import { Board } from './Board'
import {activeTarget,lesson,restart,type Reset} from './lesson'
import {Tutorial,Pinned} from './Tutorial'
import { Blocks } from './Blocks'
import { TerminalDivider } from './TerminalDivider'
import { Icon } from './ToolbarIcon'
import { CloudButton, CloudPanel, useCloud, projectColors } from './CloudPanel'
import {ReportPanel} from './ReportPanel'
import {emptyDraft,reportInfo} from './reports'
import {CarAsk,CarKeys,CarPanel} from './CarPanel'
import {CameraView} from './PadTiles'
import {CarConnect} from './CarConnect'
import {carInvite} from './carLink'
import {CarSecrets} from './CarSecrets'
import {keyWarning,refusedKey,secretPlace} from './secretFile'
import {CarLink} from './carLink'
import {carSession} from './carSession'
import {emptySetup,readSetup} from './carSetup'
import {padUse,renameInCode,renameInLayout,setPadNames,editItem,byName,type PadItem,type Pad} from './pad'
import {padOf} from './padLayouts'
import {guardWindow,padDriver} from './padDriver'
import {gamepads} from './gamepad'
import {GamepadNews,PadPanel} from './PadPanel'
import {PadPhone,RemoteApp,idleOf,remoteTarget} from './PadRemote'
import {useFullScreen} from './fullscreen'
import {LibraryPanel} from './LibraryPanel'
// Part of the page itself. A separate file would be gone after a new version is published.
import SimWorker from './sim.worker.js?worker&inline'
import {simulated,usesThreads} from './threads'
import {attached,bundled,libraryChanged,moduleOf,readLibrary,readModules,setModules,storeLibrary,usedModules,withModules,type Library,type LibraryItem} from './library'
import {carExample} from './carProjects'
import {onCar,platformNames,platformOf,setPlatform,type Platform} from './platform'
import './style.css'
import './workspace.css'
import './car.css'

declare const __BUILD__:string
function download(name: string, data: any) {
  const url = URL.createObjectURL(new Blob([data]))
  const a = document.createElement('a')
  a.download = name
  a.href = url
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
// The mode of the last visit opens again. A blocked storage only means the usual start.
const remembered=()=>{try{return localStorage.getItem('pipython:platform')}catch{return null}}
// The car has its own view. Programs without its libraries start with the pins of the board.
const usesCar=(code:string)=>/^\s*(from|import)\s+(picarx|robot_hat|vilib|sunfounder_controller)\b/m.test(code)
const homePanel=(p:Project)=>platformOf(p)==='picar'&&!p.circuit.parts.length&&!p.circuit.wires.length&&(usesCar(p.code)||lesson(p.lesson))?/\bSunFounderController\s*\(/.test(p.code)?'Ovladač':'Auto':'Zapojení'
const bytes = (s: string) => new TextEncoder().encode(s)
function Settings({platform,choose,children}:{platform:Platform,choose:(next:Platform)=>void,children?:React.ReactNode}){
  return <><p>Co chceš programovat? Každá část má vlastní ukázky a uložené projekty. Změna otevře nový prázdný projekt.</p><div className="platforms">
    {([['pico',platformNames.pico,'Součástky na nepájivém poli a MicroPython.','pi'],['picar',platformNames.picar,'Součástky na vývodech GPIO, robotické auto, kamera, řeč a umělá inteligence v Pythonu.','pi4']] as const).map(([id,title,text,icon])=>
      <button key={id} aria-pressed={platform===id} onClick={()=>choose(id)}><Icon name={icon}/><strong>{title}</strong><span>{text}</span></button>)}
  </div>{children}</>
}
function App() {
  const [p, set] = useState<Project>(() => {
    const next=remembered()==='picar'||carInvite(location.hash)?carExample():example(6)
    setPlatform(next.platform)
    return next
  })
  setPlatform(p.platform)
  const car=onCar()
  const [library,setLibrary]=useState(readLibrary)
  const libraryRef=useRef(library)
  // What the library window should offer for saving: a function or the whole program.
  const [keeping,keep]=useState<string>()
  setModules(p.modules,library)
  useEffect(()=>{
    // Another tab of the application has changed the library.
    const follow=(e:StorageEvent)=>{if(libraryChanged(e)){libraryRef.current=readLibrary();setLibrary(libraryRef.current)}}
    window.addEventListener('storage',follow)
    return ()=>window.removeEventListener('storage',follow)
  },[])
  function changeLibrary(next:Library){
    if(!storeLibrary(next)){
      alert('Prohlížeč knihovnu neuložil. Uvolni místo nebo povol ukládání dat webu. Dosavadní knihovna zůstala.')
      return false
    }
    libraryRef.current=next
    setLibrary(next)
    return true
  }
  const modules=useMemo(()=>usedModules(p.code,p.modules),[p.code,p.modules])
  // Commands of the imported programs also use the board.
  const whole=useMemo(()=>withModules(p.code,modules),[p.code,modules])
  const setup=useMemo(()=>p.car||emptySetup(),[p.car])
  const pad=useMemo<Pad>(()=>car?padOf(setup,p.code):{items:[]},[car,setup.pad,setup.widgets,p.code])
  setPadNames(car?pad:undefined)
  const livePad=useRef(pad)
  livePad.current=pad
  const [full,setFull]=useFullScreen()
  const course=useMemo(()=>lesson(p.lesson),[p.lesson])
  const [step,go]=useState(-1)
  const [maximized, maximize] = useState(false)
  const [onPico, setOnPico] = useState(false)
  const [sending, setSending] = useState(false)
  const [terminalHeight, resizeTerminal] = useState<number>()
  const [mode, modeSet] = useState('Bloky'),
    [right, panel] = useState(()=>homePanel(p)),
    [tab, show] = useState('Terminál')
  const [session, sessionSet] = useState(1),
    [ver, setVersion] = useState(1),
    [focus, select] = useState<any>(),
    [log, write] = useState(''),
    [status, statusSet] = useState('Odpojeno')
  const [active, runSet] = useState(false),
    [paused, pauseSet] = useState(false),
    [speed, rate] = useState(1),
    [trace, traceSet] = useState(emptyTrace)
  const [hit, setHit] = useState(0)
  const [guided, guide] = useState(false)
  const [locate, jump] = useState(0)
  const [failure, fail] = useState('')
  const [detail, setDetail] = useState('')
  const [picoFailure, setPicoFailure] = useState(false)
  const warningDialog = useRef<HTMLDialogElement>(null)
  const currentSource = useRef(p.code)
  currentSource.current = p.code
  const [out, outputs] = useState<any>({}),
    [usb, list] = useState<string[]>([]),
    [dialog, modal] = useState(()=>carInvite(location.hash)?'Raspberry Pi 4':''),
    [hidden, hide] = useState(false),
    [wide, expand] = useState(false),
    [collapsed, collapse] = useState(false)
  const [report,setReport]=useState(emptyDraft)
  const [wikiRequest,requestWiki]=useState<{id:string,from:string}>()
  useEffect(()=>{
    function navigate(event:Event){
      const id=(event as CustomEvent<string>).detail
      if(typeof id!=='string')return
      if(/^u:\d+$/.test(id)){
        const index=Number(id.slice(2))
        if(!lesson(index)||sending||onPico)return
        if(p.lesson!==index&&!replace((car?carExample:example)(index)))return
        panel('Výuka')
        go(-1)
      }else{
        requestWiki(previous=>({id,from:right==='Nápověda'?previous?.from||'':right}))
        panel('Nápověda')
      }
      modal('')
      hide(false)
      maximize(false)
    }
    window.addEventListener('pipython:wiki',navigate)
    return ()=>window.removeEventListener('pipython:wiki',navigate)
  })
  const file = useRef<HTMLInputElement>(null),
    lib = useRef<HTMLInputElement>(null),
    dirty = useRef(false),
    scroll = useRef<HTMLPreElement>(null)
  const worker = useRef<Worker | null>(null),
    audio = useRef<AudioContext | null>(null),
    voices = useRef(new Map<string, [OscillatorNode, GainNode]>())
  const append = (s: string) => write((prev) => (prev + s + '\n').slice(-16000))
  const pico = useMemo(
    () =>
      new Pico(
        (s) =>
          write((prev) => (prev + s.replaceAll('\x04', '') + (s.endsWith('\n') ? '' : '\n')).slice(-16000)),
        statusSet, setOnPico, (message,source)=>reportFailure(message,source,true),
      ),
    [],
  )
  const [carStatus,setCarStatus]=useState('Odpojeno'),[driving,setDriving]=useState(false)
  const sent=useRef({code:'',tail:'',warned:false})
  // Connecting from the settings leads back to them.
  const toSettings=useRef(false)
  const [phones,setPhones]=useState(0)
  // Why the program could not start. The terminal is hidden under the full screen.
  const [blocked,block]=useState('')
  const link=useMemo(()=>new CarLink({
    status:text=>{setCarStatus(text);if(text!=='Připojeno')setPhones(0)},
    running:on=>{
      setDriving(on)
      // The late message about the end of the car must not cut off a simulation that has started meanwhile.
      if(!on&&carSession.view.place==='sim')return
      const reads=/\breadkey\s*\(|\breadchar\s*\(/.test(sent.current.code)
      carSession.listen(on?{key:reads?text=>link.input(text):undefined,remote:values=>{if(link.ready)link.remote(values)}}:null,padDriver.begin(livePad.current).controls)
    },
    shown:values=>carSession.show(values), moved:values=>padDriver.adopt(values), remotes:setPhones, rested:()=>padDriver.rest(),
    out:text=>{
      sent.current.tail=(sent.current.tail+text).slice(-6000)
      write(prev=>(prev+text).slice(-16000))
      if(!sent.current.warned&&/API_KEY/.test(sent.current.code)&&refusedKey(sent.current.tail)){
        sent.current.warned=true
        append('⚠ '+keyWarning)
      }
    },
    exit:(code,stopped,wheels)=>{
      const {tail,code:source}=sent.current, start=tail.lastIndexOf('Traceback (most recent call last):')
      if(stopped)append('■ Program na Raspberry Pi zastaven'+(wheels?', motory dostaly povel k vypnutí':''))
      else if(!code)append('✓ Program na Raspberry Pi skončil.')
      else if(start>=0||/SyntaxError|IndentationError/.test(tail))reportFailure(tail.slice(Math.max(0,start)),source,true)
      else append('✖ Program na Raspberry Pi skončil s kódem '+code+'.')
    },
  },true),[])
  useEffect(()=>{
    const wake=()=>{if(!document.hidden)link.wake()}
    window.addEventListener('online',wake)
    document.addEventListener('visibilitychange',wake)
    return ()=>{window.removeEventListener('online',wake);document.removeEventListener('visibilitychange',wake);link.close()}
  },[])
  // A link from the terminal of the car fills in the connection. The code leaves the address bar at once.
  const [invite,invited]=useState(()=>carInvite(location.hash))
  useEffect(()=>{
    const take=()=>{
      const next=carInvite(location.hash)
      if(!next)return
      window.history.replaceState(null,'',location.pathname+location.search)
      invited(next)
      modal('Raspberry Pi 4')
    }
    take()
    window.addEventListener('hashchange',take)
    return ()=>window.removeEventListener('hashchange',take)
  },[])
  useEffect(()=>{if(carStatus==='Připojeno')invited(null)},[carStatus])
  useEffect(()=>{
    if(dialog!=='Raspberry Pi 4')toSettings.current=false
    else if(toSettings.current&&carStatus==='Připojeno')modal('Nastavení')
  },[dialog,carStatus])
  const connected = (car ? carStatus : status) === 'Připojeno'
  // The controller works in every tab: a gamepad drives even while the student looks at the blocks.
  useEffect(()=>{
    if(!car)return
    const stops=[gamepads.watch(),gamepads.subscribe(()=>padDriver.feed(gamepads.view.snap)),guardWindow()]
    return ()=>stops.forEach(f=>f())
  },[car])
  useEffect(()=>padDriver.use(pad,p.code),[pad,p.code])
  useEffect(()=>block(''),[p.code,p.layout])
  useEffect(()=>{if(car&&dialog)padDriver.rest()},[car,dialog])
  useEffect(()=>{if(car&&connected)link.pad(pad,idleOf(pad))},[car,connected,pad])
  const [live,setLive]=useState<Live>({})
  const [automatic,toggleAuto]=useState(false)
  useEffect(()=>{
    if(!active){setLive({});toggleAuto(false);return}
    if(!automatic||paused)return
    const timer=setInterval(()=>setLive(old=>tick(p.circuit,old)),1000)
    return ()=>clearInterval(timer)
  },[active,automatic,paused,p.circuit])
  // A button cannot stay held when its board leaves the screen. A short tap still reaches the program.
  useEffect(()=>{
    if(right==='Zapojení')return
    // Runs even after a quick return, the new board does not know about the old press.
    setTimeout(()=>{
      const held=(x:{type:string,value:number})=>x.type==='button'&&!!x.value
      setLive(old=>{
        const down=p.circuit.parts.filter(x=>x.type==='button'&&old[x.id]?.value)
        return down.length?{...old,...Object.fromEntries(down.map(x=>[x.id,{...old[x.id],value:0}]))}:old
      })
      set(old=>old.circuit.parts.some(held)?{...old,circuit:{...old.circuit,parts:old.circuit.parts.map(x=>held(x)?{...x,value:0}:x)}}:old)
    },120)
  },[right])
  const circuit=useMemo(()=>!active?p.circuit:{...p.circuit,parts:p.circuit.parts.map(x=>live[x.id]?{...x,...live[x.id]}:x)},[active,p.circuit,live])
  const analysis = useMemo(() => analyze(circuit, whole), [car, circuit, whole])
  const warnings = useMemo(
    () => [...blockIssues(p.layout), ...checks(p.code), ...analysis.errors],
    [analysis, p.layout],
  )
  const pending=typeof p.layout?.draftBase==='string'
  const absent=useMemo(()=>pending?imports(p.code):[],[pending,p.code])
  const lastValid = useRef(p)
  const invalid = useMemo(() => !!inspect(p.code).errors.length, [p.code])
  if (!invalid || p.layout) lastValid.current = p
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty.current) {
        e.preventDefault()
        e.returnValue = true
      }
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])
  useEffect(() => {
    if (scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight
  }, [log])
  useEffect(() => {
    worker.current?.postMessage({ values: inputs(analysis.links), speed })
  }, [analysis, speed])
  useEffect(() => {
    const ctx = audio.current
    if (!ctx) return
    for (const [id, [osc, gain]] of voices.current) {
      gain.gain.value = 0
      if (!active) {
        osc.stop()
        voices.current.delete(id)
      }
    }
    if (active && !paused)
      for (const { pin, p: part, valid } of analysis.links) {
        if (part.type !== 'buzz' || !valid || !out[pin]?.duty) continue
        if (!voices.current.has(part.id)) {
          const osc = ctx.createOscillator(),
            gain = ctx.createGain()
          osc.type = 'square'
          osc.connect(gain)
          gain.connect(ctx.destination)
          gain.gain.value = 0
          osc.start()
          voices.current.set(part.id, [osc, gain])
        }
        const [osc, gain] = voices.current.get(part.id)!
        osc.frequency.value = Math.min(18000, Math.max(1, out[pin].hz || 440))
        gain.gain.value = 0.085 * Math.sin((Math.PI * out[pin].duty) / 65535)
      }
  }, [out, analysis, active, paused])
  useEffect(()=>{if(active&&car)carSession.update(setup)},[setup])
  useEffect(()=>{if(car)carSession.pause(paused)},[paused])
  function stop(clear = true) {
    if(worker.current)carSession.stop(clear)
    if(link.running)link.stop()
    worker.current?.terminate()
    worker.current = null
    runSet(false)
    pauseSet(false)
    guide(false)
    setHit(0)
    if (clear) {
      outputs({})
      traceSet(emptyTrace)
      fail('')
    }
    if (pico.running) {
      append('■ Program zastaven')
      void attempt(() => pico.stop())
    }
  }
  function reportFailure(message:string,source:string,device=false,map:number[]=[],step=0){
    const info=failureInfo(message,source,device,map,step)
    if(/KeyboardInterrupt:?$/.test(message.trim())){
      append('■ Program zastaven')
      return
    }
    collapse(false)
    show('Terminál')
    append(info.summary)
    if(source!==currentSource.current){
      append('Řádek odkazuje na dřívější verzi programu.')
      return
    }
    setDetail(info.original)
    setPicoFailure(device)
    fail(info.help)
    traceSet(prev=>({...prev,line:info.line}))
    if(info.line) select({line:info.line,code:source.split('\n')[info.line-1]})
  }
  function locateWarning(text:string){
    collapse(false)
    show('Chyby')
    const line=Number(text.match(/^Řádek (\d+)/)?.[1])
    if(line){
      fail('')
      traceSet(emptyTrace)
      select({line,code:p.code.split('\n')[line-1]})
      jump(n=>n+1)
    }
  }
  async function attempt(fn: () => Promise<any>) {
    try {
      await fn()
    } catch (e: any) {
      if (e.name === 'NotFoundError') return
      maximize(false)
      append('⚠ ' + e.message)
      block(e.message)
      show('Terminál')
      collapse(false)
      modal('')
    }
  }
  function simulate(step = false) {
    const issues = blockIssues(p.layout)
    if (issues.length || !p.code.trim()) {
      block(issues[0] || 'Program je prázdný. Připoj příkaz pod main.')
      collapse(false)
      show('Terminál')
      write(issues.join('\n') || 'Připoj alespoň jeden příkaz pod main nebo použij šipku.')
      return
    }
    if (!cloud.autosave()) return
    block('')
    stop()
    select(undefined)
    collapse(false)
    show('Terminál')
    write('▶ Simulace · ' + p.name + '\n')
    const ctx = (audio.current ??= new AudioContext())
    void ctx.resume()
    const w = (worker.current = new SimWorker())
    if (!('Suspending' in WebAssembly)) {
      append('Pro simulaci použij aktuální Chrome nebo Edge s podporou WebAssembly JSPI.')
      stop()
      return
    }
    const { code, map } = traced(p.code)
    const first=padDriver.begin(pad)
    if(car)carSession.start(setup,ctx,m=>w.postMessage({car:m}),append,first)
    runSet(true)
    pauseSet(step)
    w.onerror = (e) => {
      append(e.message ? 'Chyba simulátoru: ' + e.message : 'Simulátor se nepodařilo načíst. Ulož si projekt, obnov stránku a spusť ho znovu.')
      stop(false)
    }
    w.onmessage = ({ data: { kind, data } }) => {
      if (worker.current !== w) return
      if (car&&carSession.message(kind,data))return
      if (kind === 'log') append(String(data))
      if (kind === 'break') {
        setHit(data)
        pauseSet(true)
        guide(false)
      }
      if (kind === 'trace') traceSet(prev => recordTrace(prev,data))
      if (kind === 'out')
        outputs(prev => {
          const pin = data.type==='erase'?{}:{...prev[data.pin]}
          if (data.type === 'led') delete pin.duty
          if (data.type === 'duty') delete pin.led
          return {...prev,[data.pin]:{...pin,[data.type]:data.value}}
        })
      if (kind === 'error') {
        stop(false)
        reportFailure(data.message,p.code,false,map,data.line)
      }
      if (kind === 'done') {
        traceSet(prev => recordTrace(prev,{line:0, local:false,...data}))
        append('✓ Program skončil.')
        stop(false)
      }
    }
    w.postMessage({ ...(car?{platform:'picar',world:setup.world,config:carSession.config,remote:first.controls,inputs:first.inputs}:{}), code, modules:Object.fromEntries(Object.entries(modules).map(([name,text])=>[name,simulated(name,text,car&&usesThreads(whole))])), stops:p.breakpoints, paused:step, base: new URL('./', document.baseURI).href, values: inputs(analysis.links), speed })
  }
  function setStops(points:number[]) {
    worker.current?.postMessage({stops:points})
    modify({breakpoints:points})
  }
  function toggleStop(line:number) {
    const points = p.breakpoints || []
    setStops(points.includes(line) ? points.filter(n=>n!==line) : [...points,line])
  }
  // Keep immutable program and circuit snapshots together. Metadata belongs to the library.
  const history=useRef({past:[] as Project[], future:[] as Project[], current:p, group:'', time:0})
  function travel(redo=false){
    const h=history.current
    const next=(redo?h.future:h.past).pop()
    if(!next)return
    const old=h.current
    ;(redo?h.past:h.future).push(old)
    h.group=''
    // The room may change during a run, the program and the wiring may not.
    if((old.code!==next.code||old.layout!==next.layout||old.circuit!==next.circuit||!car)&&(worker.current||trace.count||failure))stop()
    if(old.layout!==next.layout || old.code!==next.code){
      select(undefined)
      reload()
      if(next.layout?.draftBase!==undefined||!next.layout && inspect(next.code).errors.length)modeSet('Python')
    }
    h.current={...old,circuit:next.circuit,car:next.car,code:next.code,layout:next.layout,breakpoints:next.breakpoints}
    cloud.edited()
    dirty.current=true
    set(h.current)
  }
  useEffect(()=>{
    function shortcut(e:KeyboardEvent){
      if(dialog||document.querySelector('dialog[open]')||document.activeElement?.closest('.wikiDemo')||!(e.ctrlKey||e.metaKey)||e.altKey||
        (e.target as Element)?.closest?.('input,textarea,select,[contenteditable]:not(.cm-content)'))return
      const key=e.key.toLowerCase()
      if(key!=='z'&&key!=='y')return
      e.preventDefault()
      e.stopImmediatePropagation()
      travel(key==='y'||e.shiftKey)
    }
    window.addEventListener('keydown',shortcut,true)
    return ()=>window.removeEventListener('keydown',shortcut,true)
  })
  function modify(data: Partial<Project>,group='') {
    const h=history.current
    const prev=h.current
    if(data.code!==undefined&&data.code!==prev.code){
      const own=attached(data.code,data.modules||prev.modules,libraryRef.current,platformOf(prev))
      if(own!==prev.modules){
        data={...data,modules:own}
        setModules(own,libraryRef.current)
      }
    }
    if(data.layout && prev.code===data.code && JSON.stringify(prev.layout)===JSON.stringify(data.layout)
      && JSON.stringify(prev.breakpoints)===JSON.stringify(data.breakpoints))return
    if(data.circuit||data.car||data.code!==undefined||data.breakpoints){
      const now=performance.now()
      if(!group||group!==h.group||now-h.time>550){
        h.past.push(prev)
        if(h.past.length>80)h.past.shift()
      }
      h.group=group
      h.time=now
      h.future=[]
    }
    h.current={...prev,...data}
    if (data.code !== undefined && data.code !== p.code && (worker.current || trace.count || failure)) stop()
    cloud.edited()
    dirty.current = true
    set(h.current)
  }
  // Blocks follow the text after a short pause, typing must not wait for them.
  const refresh=useRef(0), cost=useRef(0)
  function reload(delay=0){
    clearTimeout(refresh.current)
    refresh.current=0
    if(!delay){
      const start=performance.now()
      setVersion(x=>x+1)
      requestAnimationFrame(()=>setTimeout(()=>{cost.current=performance.now()-start}))
    }
    // A slow computer waits longer, so that redrawing does not fall between two keys.
    else refresh.current=window.setTimeout(()=>reload(),Math.min(2000,Math.max(delay,cost.current*3)))
  }
  // Before a block is touched, the blocks must match the text just typed.
  function catchUp(){
    if(!refresh.current)return false
    flushSync(()=>reload())
    return true
  }
  function text(code: string) {
    const prev=history.current.current
    const layout=reconcile(prev.layout,prev.code,code)
    if(layout?.draftBase!==undefined && mode==='Bloky')modeSet('Vedle sebe')
    modify({code,layout,breakpoints:moveStops(prev.breakpoints||[],prev.code,code)},'python')
    if(refresh.current||layout?.draftBase===undefined&&!inspect(code).errors.length)reload(400)
  }
  function revertPython(){
    const {draftBase,...layout}=p.layout
    modify({code:draftBase,layout})
    reload()
  }
  function rebuild(){
    if(invalid||!confirm('Vytvořit nové rozložení z Pythonu? Odložené bloky, pozice a šipky se ztratí.'))return false
    modify({code:p.code,layout:undefined})
    reload()
    return true
  }
  function switchMode(m: string) {
    if(pending&&m==='Bloky'&&!rebuild())return
    if (!p.layout && m === 'Bloky' && inspect(p.code).errors.length) {
      show('Chyby')
      collapse(false)
      return
    }
    modeSet(m)
  }
  function replace(next: Project) {
    if(driving&&!confirm('Program na Raspberry Pi se zastaví. Pokračovat?'))return false
    if (dirty.current && !confirm('Otevřením se zahodí neuložené změny. Pokračovat?')) return false
    setPlatform(next.platform)
    try{localStorage.setItem('pipython:platform',platformOf(next))}catch{}
    cloud.reset()
    go(-1)
    stop()
    sessionSet((x) => x + 1)
    dirty.current = false
    history.current={past:[],future:[],current:next,group:"",time:0}
    set(next)
    lastValid.current = next
    reload()
    select(undefined)
    modeSet(next.layout?.draftBase!==undefined||!next.layout && inspect(next.code).errors.length ? 'Python' : 'Bloky')
    modal('')
    write('')
    panel(homePanel(next))
    expand(false)
    return true
  }
  // A tile and the program share one name, so both change in one step of the history.
  function renamePad(item:PadItem,name:string,from:Pad){
    const method=byName(item)?'get':'set', data:Partial<Project>={car:{...setup,pad:editItem(from,item.id,{name})}}
    const use=padUse(p.code)
    // Two readings under one name could not be told apart again.
    if(!item.via&&(method==='get'?use.read:use.shown).includes(name)){
      modify(data)
      return false
    }
    const code=item.via?p.code:renameInCode(p.code,item.name,name,method)
    const moved=(layout:any)=>item.via?layout:renameInLayout(layout,item.name,name,method)
    if(code===p.code){
      const layout=moved(p.layout)
      if(JSON.stringify(layout)===JSON.stringify(p.layout))modify(data)
      else{
        modify({...data,layout})
        reload()
      }
      return true
    }
    clearTimeout(refresh.current)
    refresh.current=0
    modify({...data,code,layout:moved(reconcile(p.layout,p.code,code)),breakpoints:p.breakpoints})
    reload()
    return true
  }
  // The project keeps its copy of a program until the student agrees with the newer one.
  function renewModule(item:LibraryItem){
    const h=history.current, next=moduleOf(item), old=h.current.modules||{}
    const changed=Object.keys(next).filter(name=>Object.hasOwn(old,name)&&old[name]!==next[name])
    if(changed.length&&!confirm('Projekt má jinou podobu programu '+changed.join(', ')+'. Nahradit ji podobou z knihovny?'))return false
    modify({modules:{...old,...next}})
    setModules(h.current.modules,libraryRef.current)
    return true
  }
  function insertProgram(code:string){
    clearTimeout(refresh.current)
    refresh.current=0
    modify({code,layout:undefined,breakpoints:[]})
    select(undefined)
    if(mode==='Python')modeSet('Bloky')
    reload()
  }
  function restartLesson(action:Reset){
    if(!course)return
    stop()
    write('')
    const next=restart(course.choice.index,action)
    // The room starts again, a controller that the student has built stays.
    modify(action==='circuit'&&next.car&&setup.pad?{...next,car:{...next.car,pad:setup.pad}}:next)
    if(action!=='circuit'){
      select(undefined)
      reload()
    }
    if(action!=='code'){
      toggleAuto(false)
      setLive({})
    }
    go(action==='restore'?-1:action==='code'?course.hardware.length:0)
    expand(false)
  }
  function open(name: string, source: string) {
    if (name.endsWith('.py'))
      return replace({
        name: name.slice(0, -3),
        code: source.replace(/\r\n/g, '\n'),
        modules: attached(source,undefined,libraryRef.current),
        circuit: { parts: [], wires: [] },
        // The libraries decide, otherwise the open mode stays.
        ...((car&&!/^\s*(from|import)\s+(machine|network|tm1637)\b/m.test(source))||/^\s*(from|import)\s+(picarx|robot_hat|vilib|sunfounder_controller|gpiozero|RPi)\b/m.test(source)?{platform:'picar',car:emptySetup()}:{}),
      })
    return replace(parse(source))
  }
  function parse(source:string):Project {
    const data = JSON.parse(source)
    if (
      data.format !== 1 ||
      (data.breakpoints != null && (!Array.isArray(data.breakpoints) ||
        data.breakpoints.some(n=>!Number.isInteger(n) || n<1))) ||
      typeof data.name !== 'string' ||
      (data.platform != null && !['pico','picar'].includes(data.platform)) ||
      typeof data.code !== 'string' ||
      (data.circuit?.boards!=null&&(!Number.isSafeInteger(data.circuit.boards)||data.circuit.boards<1)) ||
      !Array.isArray(data.circuit?.parts) ||
      !Array.isArray(data.circuit?.wires) ||
      data.circuit.parts.some(
        (x) =>
          (x.rotation!=null&&![0,90,180,270].includes(x.rotation)) ||
          (x.mode!=null&&!['fixed','random','gradual'].includes(x.mode)) ||
          !Object.hasOwn(kinds, x.type) ||
          (sensors[x.type] && (!Number.isFinite(x.value) ||
            sensors[x.type].channels.some((ch,i) => {
              const v = i ? x.readings?.[ch.method] : x.value
              return v != null && (!Number.isFinite(v) || v < ch.min || v > ch.max)
            }) ||
            (x.humidity != null && (!Number.isFinite(x.humidity) || x.humidity < 0 || x.humidity > 100)) ||
            (x.address != null && !sensors[x.type].addresses.includes(x.address)))) ||
          x.pins?.length !== kinds[x.type][1].length ||
          !x.pins.every((id) => typeof id === 'string'),
      ) ||
      data.circuit.wires.some((w) => typeof w.a !== 'string' || typeof w.b !== 'string')
    )
      throw Error('Neplatný projekt b(M)acke the Pi.')
    if (!projectColors.includes(data.color)) delete data.color
    data.modules = readModules(data.modules)
    if (!Array.isArray(data.hidden) || data.hidden.some(key => typeof key !== 'string')) delete data.hidden
    if (data.platform==='picar') data.car=readSetup(data.car)
    else delete data.car
    return data
  }
  const projectText = (name=p.name) =>
    JSON.stringify(
      {
        ...p,
        name,
        modules: Object.keys(modules).length ? modules : undefined,
        hidden: p.hidden?.length ? p.hidden : undefined,
        circuit: {
          ...p.circuit,
          parts: p.circuit.parts.map((x) => (x.type === 'button' ? { ...x, value: 0 } : x)),
        },
        format: 1,
      },
      null,
      2,
    )
  const showCloud = (title='Projekt') => modal(title)
  const cloud = useCloud(p, projectText, parse, replace, dirty, showCloud, name=>modify({name}))
  const save = () => {
    const name = cloud.claim()
    if (!name) return
    download(name + '.pipython', projectText(name))
    dirty.current = !!cloud.file?.detailsChanged
    modal('')
  }
  const [readingFiles, setReadingFiles] = useState(false)
  const files = async () => {
    setReadingFiles(true)
    try { list(await pico.files()) } finally { setReadingFiles(false) }
  }
  const send = (action: string) => {
    if(sending)return
    setSending(true)
    return attempt(async () => {
      modal('')
      if (!maximized) {
        collapse(false)
        show('Terminál')
      }
      if (!connected) throw Error('Nejprve připoj Pico.')
      if (pico.running) await pico.stop()
      if (action === 'project') {
        if (
          (await pico.files()).includes('projekt.pipython') &&
          !confirm('Přepsat projekt.pipython na Pico?')
        )
          return
        const saved=cloud.account ? cloud.save() : cloud.claim()
        if (!saved) return
        await pico.upload('projekt.pipython', bytes(projectText(typeof saved==='string'?saved:p.name)))
        if (!cloud.account) dirty.current = false
        return
      }
      const issues = blockIssues(p.layout)
      if (issues.length || !p.code.trim())
        throw Error(issues.join('\n') || 'Připoj příkaz pod main.')
      try { await pico.compile(p.code) } catch(error) {
        if(!(error instanceof Error) || !/File "main.py"|SyntaxError|IndentationError/.test(error.message))throw error
        reportFailure(error.message,p.code,true)
        return
      }
      if (action === 'compile') {
        append('✓ MicroPython kód úspěšně zkompiloval.')
        return
      }
      if (warnings.length) {
        const dialog=warningDialog.current!
        const proceed=await new Promise<boolean>(resolve=>{
          dialog.returnValue=''
          dialog.addEventListener('close',()=>resolve(dialog.returnValue==='yes'),{once:true})
          dialog.showModal()
        })
        if(!proceed || p.code!==currentSource.current)return
      }
      await pico.dependencies(whole)
      await pico.modules(modules)
      if (action === 'run') {
        stop()
        if (!cloud.autosave()) return
        await pico.raw(p.code, true)
      } else {
        if (
          (await pico.files()).includes('main.py') &&
          !confirm('Přepsat main.py na Pico? Při dalším startu se spustí nový program.')
        )
          return
        if (!cloud.autosave()) return
        await pico.upload('main.py', bytes(p.code))
      }
    }).finally(()=>setSending(false))
  }
  function drive(){
    const issues=blockIssues(p.layout)
    if(issues.length||!p.code.trim())throw Error(issues.join('\n')||'Připoj příkaz pod main.')
    if(warnings.length&&!confirm('Program má upozornění:\n\n'+warnings.slice(0,6).join('\n')+'\n\nPřesto spustit na Raspberry Pi?'))return
    stop()
    if(!cloud.autosave())return
    block('')
    modal('')
    collapse(false)
    show('Terminál')
    write('▶ Raspberry Pi · '+p.name+'\n')
    sent.current={code:p.code,tail:'',warned:false}
    return link.run(bundled(p.code,modules),whole)
  }
  const upload = car ? (
    <button className={'tool '+(driving?'stop':'usb')} aria-label={driving?'Zastavit na Raspberry Pi':'Spustit na Raspberry Pi'}
      title={driving?'Zastavit program na Raspberry Pi':'Nahrát a spustit na Raspberry Pi 4'}
      onClick={()=>driving?link.stop():connected?void attempt(async()=>drive()):modal('Raspberry Pi 4')}>
      {driving?<Icon name="stop"/>:<><Icon name="play"/><Icon name="pi4"/></>}
    </button>
  ) : (
    <button className={'tool ' + (onPico ? 'stop' : 'usb')} disabled={sending || readingFiles}
      aria-label={onPico ? 'Zastavit na Pico' : 'Nahrát na Pico'}
      title={onPico ? 'Zastavit program na Pico' : 'Nahrát a spustit na Pico bez přepsání main.py'}
      onClick={async () => {
        if (onPico) return stop()
        if (!connected) return modal('Pico W')
        await send('run')
      }}>
      {onPico ? <Icon name="stop"/> : <><Icon name="play"/><Icon name="pi"/></>}
    </button>
  )
  const btn = (s: string, selected: string, fn: any) => (
    <button key={s} className={s === selected ? 'selected' : ''} onClick={() => fn(s)}>
      {s}
    </button>
  )
  return (
    <main>
      <dialog ref={warningDialog} aria-label="Kontrola před nahráním" className="picoWarnings">
        <h3>Pokračovat na fyzickém Picu?</h3>
        <ul>{warnings.map((text,i)=><li key={i}>{text} <button onClick={()=>{
          warningDialog.current?.close()
          locateWarning(text)
        }}>Ukaž</button></li>)}</ul>
        <form method="dialog"><button value="no">Opravit</button> <button value="yes">Přesto pokračovat</button></form>
      </dialog>
      {!maximized && <header>
        <button className="brand" onClick={() => modal('Projekt')}>
          <img src="./pie.png" alt="" />
          <strong>
            b<em>(M)</em>acke <span>the Pi</span>
          </strong>
        </button>
        <CloudButton state={cloud}/>
        <button className="tool" aria-label="Nastavení" title="Nastavení · vybrat desku" onClick={()=>modal('Nastavení')}><Icon name="settings"/></button>
        {cloud.enabled&&<button className="tool" aria-label="Nahlásit problém nebo nápad" title="Nahlásit problém nebo nápad" onClick={()=>modal('Problém nebo nápad')}><Icon name="report"/></button>}
        <button className="tool newProject" aria-label="Nový projekt" title="Vytvořit nový projekt" onClick={cloud.create}>
          <Icon name="new"/>
        </button>
        <button
          title="Ukázky, otevřít projekt, stáhnout Python"
          className="project"
          onClick={() => modal('Projekt')}
        >
          {p.color&&<i className="projectDot" style={{background:p.color}}/>}{p.name} ▾
        </button>
        <button className="tool" aria-label="Uložit" title={cloud.account?'Uložit online':'Stáhnout celý projekt včetně zapojení'} onClick={()=>cloud.account ? cloud.save() : save()}>
          <Icon name="save"/>
        </button>
        <div className="spacer" />
        {upload}
        <button className={'tool ' + (active ? 'stop' : 'primary')} disabled={sending}
          aria-label={active ? 'Zastavit' : 'Simulovat'}
          title={active ? 'Zastavit simulaci' : 'Spustit simulaci v prohlížeči'}
          onClick={() => active ? stop() : simulate()}>
          {active ? <Icon name="stop"/> : <><Icon name="play"/><Icon name="screen"/></>}
        </button>
        <button className="tool stepButton" aria-label="Krok" disabled={sending} title={active ? 'Krok – provést jeden příkaz' : 'Krok – zastavit před prvním příkazem'}
          onClick={() => {
            if (!active) simulate(true)
            else {
              setHit(0)
              pauseSet(true)
              worker.current?.postMessage({ step:true })
            }
          }}>
          <Icon name="step"/>
        </button>
        <button className="tool connect" onClick={() => modal(car?'Raspberry Pi 4':'Pico W')}
          title={car ? connected ? 'Raspberry Pi připojeno' : 'Připojit Raspberry Pi 4 přes Wi-Fi nebo Bluetooth' : connected ? 'Pico připojeno – spravovat soubory a připojení' : 'Připojit Pico přes USB'}
          aria-label={car ? connected ? 'Raspberry Pi připojeno' : 'Připojit Raspberry Pi' : connected ? 'Pico připojeno' : 'Připojit Pico'}>
          <i style={{ background: connected ? '#078660' : (car?carStatus:status) === 'Odpojeno' ? '#95a3b6' : '#dc8c13' }} />
          <Icon name={car?'pi4':'pi'}/>
        </button>
      </header>}
      <section className={'work ' + (maximized ? 'noSide maximized' : wide ? 'wide' : hidden ? 'noSide' : '')}>
        <section className="left">
          <nav>
            {['Bloky', 'Python', 'Vedle sebe'].map((s) => btn(s, mode, switchMode))}
            <div className="spacer" />
            {!maximized && collapsed && (
              <button title="Zobrazit terminál" onClick={() => collapse(false)}>
                ›_ Terminál
              </button>
            )}
            {!maximized && hidden && <button title="Zobrazit postranní panel" aria-label="Zobrazit postranní panel" onClick={() => hide(false)}><Icon name="rightPanel"/></button>}
            {maximized && upload}
            <button className="tool maximize" onClick={() => maximize(!maximized)}
              title={maximized ? 'Obnovit původní rozložení' : 'Zvětšit editor a skrýt ostatní panely'}
              aria-label={maximized ? 'Obnovit rozložení' : 'Zvětšit editor'}>
              <Icon name={maximized ? 'restore' : 'expand'}/>
            </button>
          </nav>
          {(pending||p.layout?.spatial) && mode !== 'Bloky' && (
            <div className="notice">
              {pending ? <>
                {invalid?'Dopiš nebo oprav řádek. Bloky se pak samy obnoví.':absent.length?'Chybí '+absent.join(' · ')+'. Po doplnění se bloky samy obnoví.':'Tuto změnu se nepodařilo přenést do bloků. Program můžeš spustit i tak.'}
                {!invalid&&absent.length>0&&<>{' '}<button onClick={()=>text(absent.join('\n')+'\n'+p.code)}>Přidat import</button></>}
                {' '}<button onClick={revertPython}>Vrátit původní Python</button>
                {!invalid&&<button onClick={rebuild}>Nové rozložení</button>}
              </>:'Python ukazuje program napojený na main. Místní úpravy zachovají pozice a šipky.'}
            </div>
          )}
          {(active || failure) && <div className={'traceBar' + (failure ? ' failed' : '')}>
            <strong>{failure ? (picoFailure?car?'Chyba · na Raspberry Pi':'Chyba · na Picu':'Chyba') : hit ? '● Bod zastavení' : paused ? 'Na řadě' : 'Běží'}</strong>
            {trace.line > 0 && <button title="Přejít na aktuální příkaz" onClick={()=>jump(n=>n+1)}>Řádek {trace.line} ↗</button>}
            <code title={failure || p.code.split('\n')[trace.line-1]}>{failure || p.code.split('\n')[trace.line-1]?.trim() || 'Spouštím…'}</code>
            {failure.includes(secretPlace) && <button onClick={()=>modal('Nastavení')}>Nahrát klíč</button>}
            {failure && <button onClick={()=>openWiki('p:chyby')} title="Jak číst chybu">Wiki</button>}
            {failure && <button onClick={() => stop()} aria-label="Zavřít chybu">×</button>}
            {active && <>
              {maximized && <button title="Zastavit simulaci" aria-label="Zastavit" onClick={() => stop()}>
                <Icon name="stop"/>
              </button>}
              <button title={paused ? 'Pokračovat' : 'Pauza'} aria-label={paused ? 'Pokračovat' : 'Pauza'}
                onClick={() => {
                  setHit(0)
                  worker.current?.postMessage({ paused: !paused })
                  pauseSet(!paused)
                }}><Icon name={paused ? 'play' : 'pause'}/></button>
              <select aria-label="Rychlost simulace" value={speed} onChange={(e) => rate(+e.target.value)}>
                {[0.25, 0.5, 1, 2, 4].map((v) => (
                  <option key={v} value={v}>
                    {v}×
                  </option>
                ))}
              </select>
            </>}
            {active && <button className="guided" aria-pressed={guided} title="Zpomalit na jeden příkaz po druhém a sledovat bloky"
              onClick={()=>{
                setHit(0)
                guide(!guided)
                worker.current?.postMessage({guided:!guided,paused:false})
                pauseSet(false)
              }}>{guided ? '✓ Pomalu' : '▷ Pomalu'}</button>}
          </div>}
          <div className={'editors' + (pending || invalid && !p.layout ? ' invalid' : '')}>
            <Blocks key={platformOf(p)}
              library={{items:library,open:(source?:string)=>{keep(source);modal('Moje knihovna')},renew:renewModule}}
              hide={(hidden:string[])=>modify({hidden})}
              visible={mode !== 'Python'}
              project={pending?{...p,code:p.layout.draftBase}:lastValid.current}
              trace={trace}
              toggleStop={toggleStop}
              session={session} travel={travel} catchUp={catchUp}
              change={(code, layout, breakpoints, group) => {
                if (!refresh.current&&!pending&&(!invalid || p.layout)) modify({ code, layout, breakpoints },group)
              }}
              version={ver}
              select={select}
              line={active || failure ? trace.line : focus?.line}
              tracing={active || !!failure}
              failure={failure}
              path={pathAt(p.code,trace.line)}
              follow={guided || paused || !!failure}
              locate={locate}
            />
            {mode !== 'Bloky' && (
              <Editor
                key={session}
                code={p.code}
                change={text}
                focus={active || failure ? undefined : focus}
                stops={p.breakpoints} toggleStop={toggleStop}
                execution={trace.line} locate={locate} follow={guided || paused || !!failure}
              />
            )}
          </div>
          {!active && !failure && focus?.code && (
            <div className="snippet">
              <code>{focus.code}</code>
              <span>{defs[focus.id]?.help}</span>
              <button onClick={() => select(undefined)}>×</button>
            </div>
          )}
        </section>
        <aside>
          <nav>
            {['Zapojení', ...(car?['Auto','Ovladač']:[]), 'Nápověda', ...(course?['Výuka']:[])].map((s) => btn(s, right, n=>{requestWiki(undefined);panel(n)}))}
            <div className="spacer" />
            <button
              title="Skrýt postranní panel"
              onClick={() => {
                expand(false)
                hide(true)
              }}
            >
              <Icon name="rightPanel"/>
            </button>
            <button title={wide ? 'Obnovit panel' : 'Zvětšit panel'} onClick={() => expand(!wide)}>
              <Icon name={wide ? 'restore' : 'expand'}/>
            </button>
          </nav>
          {right==='Výuka'&&course ? <Tutorial addImports={text} student={p} lesson={course} step={step} go={go} busy={sending||onPico}
            board={()=>panel(car?homePanel(course.project):'Zapojení')} restart={restartLesson}/> : right === 'Auto' && car ? <CarPanel setup={setup} code={p.code} active={active} drive={()=>panel('Ovladač')} change={next=>modify({car:next},'car')}/> : right === 'Ovladač' && car ? <PadPanel key={session} setup={setup} pad={pad} code={p.code}
            change={next=>modify({car:{...setup,pad:next}})} rename={renamePad} insert={insertProgram} undo={()=>travel()} full={full} setFull={setFull}
            address={driving?link.address:''} run={{code:driving?sent.current.code:p.code,active,driving,connected,failure:failure||blocked,old:driving&&!link.controllable,start:()=>simulate(),stop:()=>stop(),startCar:()=>void attempt(async()=>drive())}}
            phone={<PadPhone link={link} connected={connected} count={phones} connect={()=>modal('Raspberry Pi 4')}/>}/> : right === 'Zapojení' ? <>
            {course?.hardware[step]&&<Pinned circuit={circuit} lesson={course} step={step} go={n=>{
              go(n)
              if(n===course.hardware.length)panel('Výuka')
            }}/>}
            <Board
              camera={car?<><CameraView world={setup.world} code={whole} address={driving?link.address:''}/><button onClick={()=>panel('Auto')}>Změnit, co kamera vidí</button></>:undefined}
              model={activeTarget(course?.hardware[step],circuit)?.part}
              guideTargets={course?.hardware[step]?.targets.flatMap(t=>t.part?[t.part.pins[0]]:t.wire?[t.wire.a,t.wire.b]:[])}
              guideWire={activeTarget(course?.hardware[step],circuit)?.wire}
              key={session}
              circuit={circuit}
              code={whole} automatic={automatic} toggleAuto={toggleAuto}
              change={(next, interactive) => {
                if(!active) {
                  if(interactive && next.parts.some((x,i)=>x.type==='button'&&p.circuit.parts[i]?.value!==x.value))
                    set(prev=>({...prev,circuit:next}))
                  else modify({circuit:next},interactive?'input:'+next.parts.find((part,i)=>part!==p.circuit.parts[i])?.id:'')
                  return
                }
                const updated={...live}
                const parts=next.parts.map((x,i)=>{
                  const old=circuit.parts[i], base=p.circuit.parts[i]
                  if(old===x)return base
                  const copy={...base}
                  for(const key of ['mode','value','humidity','address'] as const) {
                    if(old[key]!==x[key])Object.assign(copy,{[key]:x[key]})
                  }
                  if(x.readings!==old.readings) {
                    copy.readings={...base.readings}
                    for(const [key,value] of Object.entries(x.readings||{}))
                      if(value!==old.readings?.[key])copy.readings[key]=value
                  }
                  if(x.type==='button'&&old.value!==x.value){
                    updated[x.id]={value:x.value}
                    return base
                  }
                  if(x.mode!==old.mode||x.value!==old.value||x.humidity!==old.humidity||x.readings!==old.readings)
                    delete updated[x.id]
                  return copy
                })
                setLive(updated)
                if(parts.some((x,i)=>x!==p.circuit.parts[i]))modify({circuit:{...p.circuit,parts}})
              }}
              analysis={analysis}
              out={out}
              active={active}
            />
            {car && <CarKeys code={p.code}/>}
          </> : (
            <Help key={platformOf(p)} request={wikiRequest} back={()=>{panel(wikiRequest?.from||'Nápověda');requestWiki(undefined)}}
              source={p.code}
              insert={(s) => {
                const code = (p.code + '\n' + s).trim()
                text(imports(code).concat(code).join('\n'))
                expand(false)
              }}
            />
          )}
        </aside>
        <footer id="terminal-pane" className={collapsed ? 'closed' : tab === 'Graf' || tab === 'Proměnné' ? 'monitor' : ''}
          style={{height:terminalHeight}}>
          {!collapsed && <TerminalDivider height={terminalHeight} resize={resizeTerminal}/>}
          <nav>
            {['Terminál', 'Chyby', 'Proměnné', 'Graf', 'Diagnostika'].map((s) =>
              btn(
                s === 'Chyby' && warnings.length ? s + ' (' + warnings.length + ')' : s,
                tab === 'Chyby' && warnings.length ? tab + ' (' + warnings.length + ')' : tab,
                (n: string) => {
                  show(n.split(' ')[0])
                  collapse(false)
                },
              ),
            )}
            <div className="spacer" />
            {tab === 'Terminál' && <button onClick={() => write('')}>Vyčistit</button>}
            <button title="Skrýt terminál" onClick={() => collapse(true)}>
              ×
            </button>
          </nav>
          {!collapsed && (
            <>
              {tab === 'Graf' ? <Graph trace={trace}/> : tab === 'Proměnné' ? <Variables trace={trace}/> : <pre ref={scroll}>
                {tab === 'Terminál'
                  ? log || (car?'› Připraveno. Spusť simulaci nebo připoj Raspberry Pi 4.':'› Připraveno. Spusť simulaci nebo připoj Pico přes USB.')
                  : tab === 'Chyby'
                    ? warnings.length ? warnings.map((text,i)=><React.Fragment key={i}>
                        {/^Řádek \d+/.test(text)?<button onClick={()=>locateWarning(text)}>{text}</button>:text}
                        {' '}<button onClick={()=>openWiki(warningTopic(text))}>Wiki</button>{'\n'}
                      </React.Fragment>) : 'Bez zjištěných chyb.'
                    : car ? 'Raspberry Pi 4 · '+carStatus+'\nPokud se nepřipojí, ověř adresu a kód z terminálu Raspberry Pi, stejnou Wi-Fi a povolení místní sítě vlevo od adresy webu.\n'+(navigator.serial?'Bluetooth je v tomto prohlížeči dostupný.':'Bluetooth vyžaduje počítačový Chrome nebo Edge.') : status +
                        ' · ' +
                        (navigator.serial
                          ? 'Web Serial je dostupné.'
                          : 'USB vyžaduje Chrome nebo Edge na HTTPS.') +
                        '\nPokud chybí port, zkontroluj datový USB kabel, zavři Thonny a ověř školní oprávnění.\nPokud Pico vidíš jako disk RPI-RP2, nainstaluj MicroPython pomocí průvodce Připojit Pico.'}
                {tab==='Terminál' && failure && detail && <details><summary>Původní hlášení Pythonu</summary>{detail}</details>}
              </pre>}
              {tab === 'Terminál' && car && active && !full && <CarAsk/>}
              {tab === 'Terminál' && (car ? driving : connected) && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    const input = e.currentTarget.elements.namedItem('cmd') as HTMLInputElement
                    const s = input.value
                    input.value = ''
                    if (car) return void attempt(async () => link.input(s + '\n'))
                    void attempt(async () => {
                      if (pico.running) await pico.stop()
                      await pico.send(s + '\r')
                    })
                  }}
                >
                  <input name="cmd" placeholder={car ? 'Text pro program na Raspberry Pi' : '>>> Příkaz do Pico'} />
                </form>
              )}
            </>
          )}
        </footer>
      </section>
      {car&&<GamepadNews open={()=>{hide(false);maximize(false);panel('Ovladač')}}/>}
      <input
        hidden
        ref={file}
        type="file"
        accept=".pipython,.py"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void attempt(async () => open(f.name, await f.text()))
          e.target.value = ''
        }}
      />
      <input
        hidden
        ref={lib}
        type="file"
        accept=".py,.mpy"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f)
            void attempt(async () => {
              if (usb.includes(f.name) && !confirm('Přepsat ' + f.name + '?')) return
              await pico.upload(f.name, new Uint8Array(await f.arrayBuffer()))
              await files()
            })
          e.target.value = ''
        }}
      />
      {dialog && (
        <div
          className="shade"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) modal('')
          }}
        >
          <section className={dialog === 'Projekt' ? 'modal cloudModal' : 'modal'}>
            <button style={{ float: 'right' }} onClick={() => modal('')}>
              ×
            </button>
            <h2>
              {dialog === 'Projekt' ? (
                <>
                  <span className="titlePie">
                    b(M)acke <em>the Pi</em>
                  </span>{' '}
                  · Projekty
                <small>{platformNames[platformOf(p)]} · druhou desku přepneš v Nastavení</small>
                </>
              ) : (
                dialog
              )}
            </h2>
            {dialog==='Raspberry Pi 4' ? <CarConnect link={link} status={carStatus} code={p.code} invite={invite} run={()=>void attempt(async()=>drive())}
              save={()=>void attempt(async()=>{const name=cloud.claim();if(!name)return;await link.save(name,bundled(p.code,modules),whole);modal('');collapse(false);show('Terminál')})}/> : dialog==='Nastavení' ? <Settings platform={platformOf(p)} choose={next=>{
              if(next===platformOf(p))modal('')
              else replace(next==='picar'?carExample():example(6))
            }}>{car&&<CarSecrets link={link} connected={connected} code={p.code} connect={()=>{toSettings.current=true;modal('Raspberry Pi 4')}}/>}</Settings> : dialog==='Problém nebo nápad' ? <ReportPanel cloud={cloud} draft={report} change={setReport} source={()=>projectText()} download={download}
              info={reportInfo({build:__BUILD__,platform:platformNames[platformOf(p)],view:mode+' · '+right,failure,browser:navigator.userAgent,width:innerWidth,height:innerHeight})}/> : dialog==='Moje knihovna' ? <LibraryPanel key={keeping} library={library} change={changeLibrary} project={p} modules={modules} keeping={keeping} broken={invalid}
              download={text=>download('moje-knihovna.json',text)}
              insert={mode==='Python'?next=>{text(next);modal('')}:undefined}/> : ['Projekt','Nový projekt','Jak chceš pokračovat?','Účet'].includes(dialog) ? (
              <CloudPanel color={p.color} recolor={color=>modify({color})} state={cloud} name={p.name} rename={name=>modify({name})} dialog={dialog}
                downloadProject={save} python={()=>{download(p.name+'.py',p.code);for(const [name,code] of Object.entries(modules))download(name+'.py',code)}} library={()=>{keep(undefined);modal('Moje knihovna')}} upload={()=>file.current?.click()} onOpen={replace}/>
            ) : (
              <>
                <p>{status} · Pico W / WH</p>
                {!connected ? (
                  <button
                    className="primary"
                    onClick={() =>
                      attempt(async () => {
                        await pico.connect()
                        await files()
                      })
                    }
                  >
                    Vybrat USB port
                  </button>
                ) : readingFiles ? <p>Načítám soubory z Pico…</p> : (
                  <>
                    <button className="primary" onClick={() => send('run')}>
                      Spustit na Pico
                    </button>
                    <button onClick={() => send('compile')}>Ověřit kompilaci</button>
                    <button onClick={() => send('save')}>Uložit main.py</button>
                    <button onClick={() => send('project')}>Uložit celý projekt na Pico</button>
                    <button onClick={() => attempt(() => pico.close())}>Odpojit</button>
                    <h4>Soubory a knihovny</h4>
                    <button onClick={() => attempt(files)}>Obnovit</button>
                    <button onClick={() => lib.current?.click()}>Přidat .py / .mpy</button>
                    {usb.map((name) => (
                      <div key={name}>
                        {name}{' '}
                        {/\.(py|pipython)$/.test(name) && (
                          <button
                            onClick={() =>
                              attempt(async () => open(name, new TextDecoder().decode(await pico.read(name))))
                            }
                          >
                            Otevřít
                          </button>
                        )}
                        <button onClick={() => attempt(async () => download(name, await pico.read(name)))}>
                          ↓
                        </button>
                        <button
                          onClick={() =>
                            attempt(async () => {
                              if (confirm('Smazat ' + name + ' z Pico?')) {
                                await pico.raw('import os\nos.remove(' + JSON.stringify(name) + ')')
                                await files()
                              }
                            })
                          }
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </>
                )}
                <h4>První instalace a aktualizace</h4>
                <ol>
                  <li>Zálohuj soubory. Odpoj Pico a připoj ho se stisknutým BOOTSEL.</li>
                  <li>
                    Stáhni stabilní{' '}
                    <a href="https://micropython.org/download/RPI_PICO_W/" target="_blank" rel="noreferrer">
                      firmware UF2 pro Pico W
                    </a>
                    .
                  </li>
                  <li>Zkopíruj UF2 na jednotku RPI-RP2. Po restartu vyber USB port.</li>
                </ol>
                {connected && (
                  <button
                    onClick={() =>
                      attempt(async () => {
                        if (confirm('Restartovat do režimu BOOTSEL?'))
                          await pico.raw('import machine\nmachine.bootloader()', true)
                      })
                    }
                  >
                    Restart do BOOTSEL
                  </button>
                )}
                <p>
                  Pokud se port neukáže, zkus datový kabel a zavři Thonny. Na Chromebooku může připojení
                  omezovat školní správa.
                </p>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  )
}
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').catch(console.warn)
const target=remoteTarget()
createRoot(document.getElementById('root')!).render(target?<RemoteApp target={target}/>:<App />)
