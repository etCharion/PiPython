import {libraryFunctions} from './library'
import {times,syntaxAdvice,syntaxHints,withoutText} from './diagnostics'
import {imports} from './python'
import {onCar} from './platform'
import {keyWarning,secretPlace} from './secretFile'
import {carModules,secretKeys,type Command} from './picar'
import {gpioCommands,homeTip,picoLibraryTip,piKitNames} from './gpio'
export type Collection = {kind: string, size: number, rows: [string,string][]}
export type Frame = {
  line: number; vars: string; local: boolean
  tests?: Record<number,boolean>
  collections?: Record<string,Collection>
}
export type Trace = Frame & {
  previous: string
  count: number
  history: Record<string,number[]>
}
export const emptyTrace: Trace = {line:0, vars:'', local:false, previous:'', count:0, history:{}}

export function entries(vars: string) {
  return vars.split('\n').flatMap(row => {
    const index = row.indexOf(' = ')
    return index > 0 ? [[row.slice(0,index), row.slice(index+3)] as const] : []
  })
}

// _step receives source line numbers. Only Python tracebacks use instrumented lines.
export function recordTrace(prev: Trace, frame: Frame): Trace {
  const history = {...prev.history}
  for (const [name,text] of entries(frame.vars)) {
    const value = Number(text)
    if (!Number.isFinite(value)) continue
    const key = frame.local ? name + ' · místní' : name
    const series = Object.hasOwn(history,key) ? history[key] : []
    if (series.length || Object.keys(history).length < 40)
      history[key] = [...series.slice(-89),value]
  }
  return {...frame, previous:prev.local === frame.local ? prev.vars : '', count:prev.count+1, history}
}

function nearest(name:string, choices:string[]) {
  let best='', distance=Math.min(3,Math.ceil(name.length/2)+1)
  const wanted=name.toLowerCase()
  // One letter resembles every other letter, such a hint would be a guess.
  if(name.length<2)return ''
  for(const candidate of choices){
    if(candidate.length<2||name===candidate||Math.abs(name.length-candidate.length)>=distance||candidate.length>60)continue
    let row=Array.from({length:candidate.length+1},(_,i)=>i)
    const letters=candidate.toLowerCase()
    for(const c of wanted){
      const next=[row[0]+1]
      for(let j=0;j<candidate.length;j++)next.push(Math.min(next[j]+1,row[j+1]+1,row[j]+Number(c!==letters[j])))
      row=next
    }
    if(row.at(-1)!<distance){distance=row.at(-1)!;best=candidate}
  }
  return best?' Myslíš '+best+'?':''
}

// The interpreter numbers a while condition by the last line of its body.
function loopHeaders(rows:string[],line:number){
  const found:number[]=[]
  let indent=rows[line-1]?.search(/\S/)??0
  for(let i=line-2;i>=0&&indent>0;i--){
    const next=rows[i].search(/\S/)
    if(next<0||next>=indent||/^\s*#/.test(rows[i]))continue
    if(/^\s*(while\b|for\b.*\brange\()/.test(rows[i]))found.push(i+1)
    indent=next
  }
  return found
}
export function failureInfo(raw:string,code:string,pico=false,map:number[]=[],step=0){
  const rows=code.split('\n')
  let line=0, inner=''
  const original=raw.trim().replace(/^PythonError:\s*/,'').split(/\r?\n/).flatMap(row=>{
    const frame=row.replace(/File "[^"]*[\\/]pipython[\\/]main\.py"/,'File "main.py"').match(/File "([^"]+)", line (\d+)/)
    if(!frame)return [row]
    if(frame[1]==='main.py' || (pico && frame[1]==='<stdin>')){
      line=Math.min(rows.length,map[+frame[2]-1]||+frame[2])
      return [row.replace(/File "[^"]+", line \d+/,'main.py, řádek '+line)]
    }
    const module=frame[1].match(/^(?:.*[\\/])?(\w+)\.py$/)?.[1]
    if(module&&libraryFunctions(module))inner=' Chyba vznikla uvnitř programu '+module+' z knihovny, na jeho řádku '+frame[2]+'.'
    return /^(<stdin>|pie_.*\.py)$/.test(frame[1])?[]:[row]
  }).join('\n')
  const message=original.split('\n').at(-1)!
  const loops=loopHeaders(rows,line)
  const range=/TypeError: .*__(lt|gt)__/.test(message)&&!/[<>]/.test(withoutText(rows[line-1]))&&loops.find(n=>/^\s*for\b/.test(rows[n-1]))
  if(loops.includes(step))line=step
  else if(range)line=range
  else{
    const name=message.match(/NameError: name '(\w+)'/)?.[1]
    const uses=(n:number)=>new RegExp('\\b'+name+'\\b').test(withoutText(rows[n-1]))
    if(name&&loops.length&&!uses(line))line=loops.find(uses)||line
  }
  // The editor knows the exact cause of a broken line, the interpreter often
  // notices it later. Both places must show the same advice.
  const hint=/SyntaxError|IndentationError|memory access/.test(message)&&
    syntaxHints(code).find(h=>!/^(Pro bloky zvol|Pro každou úroveň|Zkontroluj odsazení)/.test(h.message))
  if(hint)line=hint.line
  const help=(hint?hint.message:errorHelp(message,rows[line-1],code,line,pico)||'Přečti poslední řádek původního hlášení a zkontroluj hodnoty vstupů.')+inner
  const path=pathAt(code,line)
  return {line,help,original,summary:'✖ Chyba'+(pico?onCar()?' na Raspberry Pi':' na Picu':'')+(line?' na řádku '+line:'')+(path?' ('+path+')':'')+' · '+help}
}

// What each library offers. A name outside the list is not a mistake by itself.
const libraries:Record<string,string[]>={
  machine:['Pin','PWM','ADC','I2C','SPI','UART','Timer','reset','time_pulse_us'],
  time:['sleep','sleep_ms','sleep_us','ticks_ms','ticks_us','ticks_diff','ticks_add','time','localtime'],
  random:['randint','choice','uniform','random','randrange','seed'],
  math:['sqrt','pi','sin','cos','tan','floor','ceil','radians','degrees','log','pow'],
  tm1637:['TM1637'],
}
const known=():Record<string,string[]>=>onCar()?carModules:libraries
// Names of the parts, lists or functions that a row uses without reading a value from them.
function objectTip(types:string[],source:string,code:string){
  const text=withoutText(source)
  const used=(type:string)=>[...code.matchAll(new RegExp(type==='function'?'^\\s*def\\s+(\\w+)':'^\\s*(\\w+)\\s*=(?!=).*\\b'+type+'\\(','gm'))].map(m=>m[1])
    .find(n=>new RegExp('(?<![\\w.])'+n+'\\b(?!\\s*[.(])').test(text))
  if(types.includes('ADC')){const n=used('ADC')||'adc';return 'V proměnné '+n+' je celý vstup ADC, ne číslo. Hodnotu přečti pomocí '+n+(onCar()?'.read().':'.read_u16().')}
  if(types.includes('Pin')){const n=used('Pin')||'pin';return 'V proměnné '+n+' je celý vývod Pin, ne číslo. Hodnotu přečti pomocí '+n+'.value().'}
  if(types.includes('PWM')){const n=used('PWM')||'pwm';return 'V proměnné '+n+' je celý výstup PWM, ne číslo. Nastavenou střídu vrátí '+n+(onCar()?'.pulse_width_percent().':'.duty_u16().')}
  if(types.includes('MCP3008')){const n=used('MCP3008')||'mereni';return 'V proměnné '+n+' je celý analogový vstup, ne číslo. Měření přečti pomocí '+n+'.value.'}
  if(types.includes('Button')){const n=used('Button')||'tlacitko';return 'V proměnné '+n+' je celé tlačítko, ne číslo. Stav přečti pomocí '+n+'.is_pressed.'}
  if(types.some(t=>/^(PWMLED|LED|PWMOutputDevice)$/.test(t))){const n=used('(?:PWMLED|LED|PWMOutputDevice)')||'led';return 'V proměnné '+n+' je celá součástka, ne číslo. Nastavenou hodnotu přečti pomocí '+n+'.value.'}
  if(types.some(t=>/^(function|closure|generator)$/.test(t))){const n=used('function')||'funkce';return 'Funkce se bez závorek nespustí. Napiš '+n+'().'}
  return ''
}
// Commands of the parts on a Raspberry Pi and on the Robot HAT.
const led=['on','off','toggle','blink','value','is_lit'],input=['value','is_pressed','is_held','when_pressed','when_released','when_held','wait_for_press','wait_for_release']
const carMethods:Record<string,string[]>={
  LED:led,PWMLED:[...led,'pulse'],RGBLED:['on','off','toggle','blink','pulse','color','value','red','green','blue'],Buzzer:['on','off','toggle','beep','play','freq'],
  DigitalOutputDevice:led,PWMOutputDevice:[...led,'pulse','frequency'],Button:input,MotionSensor:['motion_detected','when_motion','when_no_motion','wait_for_motion','wait_for_no_motion','value'],
  TonalBuzzer:['play','stop','tone'],MCP3008:['value','voltage','raw_value'],LEDBarGraph:['on','off','toggle','value','lit_count','leds','source'],LEDCharDisplay:['on','off','value','font'],
  ...Object.fromEntries(gpioCommands.filter(c=>c.makes&&piKitNames.includes(c.pattern.match(/= (\w+)\(/)?.[1]||'')).map(maker=>[maker.pattern.match(/= (\w+)\(/)![1],
    gpioCommands.filter(c=>c.args.includes('#'+maker.makes as Command['args'][number])).map(c=>c.pattern.match(/^@\.(\w+)/)![1])])),
  AngularServo:['angle','min','mid','max','detach'],
  Pin:['on','off','value','high','low','irq','OUT','IN','PULL_UP','PULL_DOWN'],ADC:['read','read_voltage'],PWM:['freq','pulse_width_percent'],Servo:['angle'],
  list:['append','pop','remove','sort','insert','reverse','clear','extend','index','count'],str:['upper','lower','split','strip','replace','join','find'],
  Picarx:['forward','backward','stop','set_dir_servo_angle','set_cam_pan_angle','set_cam_tilt_angle','get_distance','get_grayscale_data','get_line_status','get_cliff_status','reset'],
}
const builtins=['print','range','len','int','str','float','input','abs','min','max','round','sorted','sum',
  'sleep','sleep_ms','sleep_us','ticks_ms','ticks_diff','randint','choice','Pin','PWM','ADC','I2C']
const assigned=(code:string)=>new Set([...code.matchAll(/^\s*(\w+)\s*(?:[-+*/%]|\/\/|\*\*)?=(?!=)/gm)].map(m=>m[1]))

// MicroPython does not say which local variable was read too early.
function earlyRead(source:string,code:string,line:number){
  const rows=code.split('\n')
  let first=line-1
  while(first>0 && !/^(?:async )?def /.test(rows[first]))first--
  let last=line
  while(last<rows.length && !/^\S/.test(rows[last]))last++
  const names=line?assigned(rows.slice(first+1,last).join('\n')):assigned(source)
  return [...withoutText(source).matchAll(/[A-Za-z_]\w*/g)].map(m=>m[0]).find(n=>names.has(n))||''
}

// Valid on the board, but missing in the simulation.
const boardModules=/^(neopixel|dht|rp2|onewire|ds18x20|framebuf|bluetooth|_thread|socket|requests|urequests|ntptime|micropython)$/
const boardNames=/^(irq|mode|pull|drive|reset|soft_reset|unique_id|lightsleep|deepsleep|RTC|WDT|SDCard|USBDevice|mem32|config|status|localtime|mktime|gmtime|time_ns|ticks_cpu|time_pulse_us|freq|run)$/
const typeNames:Record<string,string>={int:'číslo',float:'desetinné číslo',bool:'pravda nebo nepravda',str:'text',list:'seznam',tuple:'n-tice',dict:'slovník',set:'množina',function:'funkce',closure:'funkce',Pin:'vývod Pin',PWM:'výstup PWM',ADC:'vstup ADC'}

const randomTip='Náhodné číslo dá randint(1, 6). Na začátek programu přidej from random import randint.'
export function errorHelp(message:string, source = '', code='', line=0, pico=false) {
  source ??= ''
  if(!onCar()&&/^\s*(import|from)\s+datetime\b/.test(source))return 'Knihovnu datetime Pico v základu nemá. Pro čas použij knihovnu time.'
  const raised=/^\s*raise\b/.test(source)&&message.match(/^\w+:?\s*([^]*)$/)
  if(raised)return raised[1]?'Program sám ohlásil chybu: '+raised[1].replace(/[.!?]?$/,m=>m||'.'):'Program sám ohlásil chybu příkazem raise.'
  if(/NameError/.test(message)&&syntaxAdvice(source).startsWith('Poznámka'))return syntaxAdvice(source)
  if(/NameError/.test(message)&&/[„“”‚‘’]/.test(withoutText(source)))return syntaxAdvice(source)
  if(onCar()){
    // Properties of gpiozero look like the methods of other libraries.
    const property=/callable/.test(message)&&source.match(/(\w+)\.(value|voltage|lit_count|is_pressed|is_lit|motion_detected|angle|color|is_active)\s*\(\s*([^)]*)\)/)
    if(property)return property[3]?'Hodnotu tu nastavíš rovnítkem, tedy '+property[1]+'.'+property[2]+' = '+property[3]+'.':'Za '+property[2]+' závorky nepatří. Napiš '+property[1]+'.'+property[2]+'.'
    if(/api_key/.test(message+source)&&/ValueError/.test(message))return 'AI potřebuje klíč. Použij from secret import MISTRAL_API_KEY, do Raspberry Pi ho nahraješ v '+secretPlace+'.'
    const key=/\bsecret\b/.test(source)&&message.match(/can(?:'t|not) import name '?(\w+)/)?.[1]
    if(key)return 'Klíč '+key+' v souboru secret není. '+(pico&&secretKeys.includes(key)?'Nahraj ho do Raspberry Pi v '+secretPlace+'.':'Možná jde o překlep, zkus například MISTRAL_API_KEY.')
    if(/ImportError|ModuleNotFoundError/.test(message)&&/\bmistralai\b/.test(message+source))return 'Knihovnu mistralai auto nepotřebuje. Vibe připoj blokem AI Vibe od Mistralu, tedy třídou LLM z picarx.llm.'
    if(/\.(prompt|run)\s*\(/.test(source)){
      const status=message.match(/\b(401|402|429)\b/)?.[1]||(/invalid api key|unauthorized/i.test(message)?'401':'')
      if(status==='401')return 'Služba AI klíč odmítla. Může chybět nebo být neplatný. Nahraj ho znovu v '+secretPlace+'.'
      // The library of the car does not read the refusal, it only misses the answer.
      if(/KeyError: ?'choices'/.test(message))return 'Služba AI neposlala odpověď. Nejčastěji je klíč neplatný nebo účtu došel kredit. Klíč nahraješ znovu v '+secretPlace+'.'
      if(status==='402')return 'Účet u služby AI nemá pro dotazy z programu kredit nebo tarif. Řekni o tom učiteli.'
      if(status==='429')return 'Služba AI dostala moc dotazů najednou nebo je vyčerpaný limit. Přidej mezi otázky čekání a zkus to za minutu.'
      if(/ConnectionError|NameResolution|Max retries|ConnectTimeout|ReadTimeout/.test(message))return 'Raspberry Pi se nespojilo se službou AI. Zkontroluj, že je připojené k internetu.'
      if(pico&&/API_KEY/.test(code)&&!/^(NameError|TypeError|AttributeError|IndexError|KeyError|FileNotFoundError|SyntaxError|IndentationError|KeyboardInterrupt|ZeroDivisionError)/.test(message))return keyWarning
    }
    if(/can't import name '?(sleep|ticks)_/.test(message))return 'Tento čas umí jen Pico. Tady použij from time import sleep a čekej v sekundách, například sleep(0.5).'
    const missing=message.match(/ImportError: (?:no module named|can't import name)\s*'?([\w.]+)/)?.[1]
    const picoLibrary=/ImportError|ModuleNotFoundError/.test(message)&&(message+' '+source).match(/\b(pie_kit|pie_i2c|pie_vl53|pie_events)\b/)?.[1]
    if(picoLibrary&&source.includes(picoLibrary))return picoLibraryTip(picoLibrary)
    const home=/ImportError/.test(message)&&homeTip(message.match(/import name '?(\w+)/)?.[1]||'',source.match(/^\s*from\s+(\w+)/)?.[1]||'')
    if(home)return home
    const unknown=/ImportError/.test(message)&&/^\s*from\s+pie_pi\s+import\b/.test(source)&&message.match(/import name '?(\w+)/)?.[1]
    if(unknown&&!piKitNames.includes(unknown))return 'V knihovně pie_pi název '+unknown+' není.'+nearest(unknown,piKitNames)
    if(/GPIO busy/.test(message))return 'Vývod už drží jiný program nebo zapnuté rozhraní. GPIO7 až GPIO11 obsadí SPI, GPIO2 a GPIO3 sběrnice I²C. Vyber jiný vývod.'
    // The seven segments of gpiozero know only some signs and only texts.
    const digit=source.match(/(\w+)\.value\s*=\s*(?:str\(\s*\w+\s*\)|[\w.]+|"[^"]*"|'[^']*')\s*(?:#.*)?$/)?.[1]
    if(digit&&new RegExp('^\\s*'+digit+'\\s*=\\s*LEDCharDisplay\\(','m').test(code)&&/KeyError|has no len|TypeError/.test(message)){
      const sign=message.match(/KeyError:\s*(.*)/)?.[1].trim().replace(/^['"]|['"]$/g,'')
      if(sign&&sign.length>1)return 'Sedmisegment ukáže jen jeden znak, '+sign+' se na něj nevejde. Delší číslo ukazuj po číslicích.'
      return !sign||/^\d$/.test(sign)?'Displej ukazuje text. Číslo převeď pomocí str(), tedy '+digit+'.value = str(číslo).'
        :'Sedmisegment znak '+sign+' neumí. Zobrazí číslice, mezeru a velká písmena A až J, L, N až U a Y.'
    }
    if(/LEDBarGraph value must/.test(message))return 'Hodnota sloupce je od −1 do 1, počet dílků nejvýš tolik, kolik jich sloupec má.'
    if(missing&&/^(machine|network|utime|tm1637)$/.test(missing))return 'Knihovna '+missing+' patří Picu. Tady použij bloky z nabídky, vývody ovládá knihovna gpiozero.'
    if(missing&&!pico&&!/^(gpiozero|signal|pie_pi|picarx|robot_hat|vilib|time|random|math)$/.test(missing)&&!nearest(missing,Object.keys(carModules)))return 'Simulace nezná '+missing+'. Na skutečném Raspberry Pi to fungovat může, vyzkoušej program tam.'
    const lost=message.match(/ModuleNotFoundError: No module named '([\w.]+)'/)?.[1]
    if(/V autě je EzBlock/.test(message))return message.match(/V autě je EzBlock[^\n]*/)![0]
    if(lost&&/^(picarx|robot_hat)/.test(lost))return 'Na Raspberry Pi chybí knihovna '+lost+'. Pokud je auto připravené přes EzBlock, aktualizuj v něm službu podle okna připojení. Jinak nainstaluj knihovny podle návodu SunFounder.'
    if(/PermissionError.*\/opt\/picar-x/.test(message))return 'Knihovna auta si nemůže založit složku pro kalibraci. Jednou spusť v terminálu Raspberry Pi: sudo install -d -o $USER /opt/picar-x'
    if(lost==='pie_pi')return 'Služba v Raspberry Pi je starší a knihovnu '+lost+' nepřijala. Stáhni znovu picar_service.py a spusť ji.'
    if(lost)return lost==='secret'?'Na Raspberry Pi chybí soubor pipython/secret.py s klíčem k umělé inteligenci. Nahraj klíč v '+secretPlace+'.':'Na Raspberry Pi chybí knihovna '+lost+'. '+(lost==='gpiozero'?'Nainstaluj ji příkazem sudo apt install python3-gpiozero.':/^(vilib|readchar|sunfounder_controller)/.test(lost)?'Nainstaluj ji podle návodu SunFounder.':'Nainstaluj ji v terminálu.')
  }
  if(!pico&&!onCar()){
    const missing=/AttributeError/.test(message)&&message.match(/attribute '(\w+)'/)?.[1]
      ||message.match(/ImportError: (?:no module named|can't import name) '?(\w+)/)?.[1]||''
    const board=/ImportError/.test(message)?boardModules.test(missing)||boardNames.test(missing):boardNames.test(missing)&&!/'(int|str|list|float|function|NoneType|dict|tuple)' object/.test(message)
    if(board)return 'Simulace nepodporuje '+missing+'. Na Picu to fungovat může, vyzkoušej program tam.'
  }
  if(/local variable referenced before assignment|UnboundLocalError/.test(message)){
    const name=earlyRead(source,code,line)
    if(!name)return 'Funkce čte proměnnou dřív, než jí dá hodnotu. Přiřazení přesuň nad tento řádek, vnější proměnnou označ blokem „globální“.'
    if(new RegExp('^'+name+'\\s*=(?!=)','m').test(code))
      return 'Funkce čte místní proměnnou '+name+' dřív, než jí dá hodnotu. Pokud měníš vnější proměnnou, přidej na začátek funkce blok „globální '+name+'“ (global '+name+').'
    return 'Funkce čte proměnnou '+name+' dřív, než jí dá hodnotu. Přiřazení '+name+' = … přesuň nad tento řádek.'
  }
  const sign=message.match(/Character out of range: \d+ '([^]*)'/)?.[1]
  if(sign)return 'Displej neumí znak '+sign+'. Použij číslice, písmena bez háčků a čárek, mezeru nebo pomlčku.'
  // Our own libraries and the simulator already explain the cause in Czech.
  const own=message.match(/^(?:OSError|ValueError|RuntimeError): (.*[ěščřžýáíéúůťďňĚŠČŘŽÝÁÍÉÚŮŤĎŇ].*|.* nenalezen\.)$/)?.[1]
  if(own&&own.includes(' '))return /[.!?]$/.test(own)?own:own+'.'
  if(message.includes('AttributeError')){
    if(message.includes('NoneType'))return 'Hodnota None nemá tuto vlastnost. Ověř, zda funkce vrací výsledek pomocí return. Metoda append mění seznam přímo.'
    const methods:Record<string,string[]>=onCar()?carMethods:{Pin:['on','off','toggle','value','high','low','OUT','IN','PULL_UP','PULL_DOWN'],ADC:['read_u16'],PWM:['freq','duty_u16','duty_ns','deinit'],list:['append','pop','remove','sort','insert','reverse','clear','extend','index','count'],str:['upper','lower','split','strip','replace','join','find'],I2C:['scan','readfrom','writeto']}
    const kind=message.match(/['"](\w+)['"] object/)?.[1]||message.match(/\b(Pin|PWM|ADC|list|str|I2C)\b/)?.[1]||''
    const attr=message.match(/attribute ['"]?(\w+)/)?.[1]||source.match(/\.(\w+)/)?.[1]||''
    const owner=source.match(new RegExp('(\\w+)\\.'+attr+'\\b'))?.[1]||''
    const plain=['int','float','bool','function','tuple','dict'].includes(kind)?typeNames[kind]:''
    const home=plain&&(methods.list.includes(attr)?'k seznamu':methods.str.includes(attr)?'k textu':'')
    if(home)return 'Příkaz '+attr+' patří '+home+(owner?', ale v proměnné '+owner+' je ':'. Před tečkou je ')+plain+'.'
    if(plain&&attr)return (owner?'V proměnné '+owner+' je ':'Před tečkou je ')+plain+' a nezná .'+attr+'. Ověř, zda jsi součástku nepřepsal jinou hodnotou.'
    const say=(text:string)=>'Příkaz '+attr+' tu není. '+text
    if(/'time'/.test(message)&&/^(delay|wait|pause|sleepms|cekej)$/i.test(attr))return say(onCar()?'Pauzu udělá time.sleep(1), čas je v sekundách.':'Pauzu udělá time.sleep(1) v sekundách nebo time.sleep_ms(500) v milisekundách.')
    const name=owner||'hodnota'
    if(kind==='list'&&/^(add|push|pridej)$/.test(attr))return say('Položku přidej pomocí '+name+'.append(…).')
    if(/^(list|str)$/.test(kind)&&/^(len\w*|size)$/.test(attr))return say('Délku zjistí len('+name+').')
    if(kind==='str'&&/^(append|add)$/.test(attr))return say('Texty spoj znaménkem +.')
    if(onCar()&&kind==='ADC'&&/^(read_u16|value)$/.test(attr))return say('Měření přečti pomocí '+name+'.read().')
    if(onCar()&&kind==='PWM'&&/^(duty|duty_u16|value|write)$/.test(attr))return say('Střídu nastav pomocí '+name+'.pulse_width_percent(0 až 100).')
    if(!onCar()&&kind==='ADC'&&/^(read|value|read_u12|read_uv)$/.test(attr))return say('Měření přečti pomocí '+name+'.read_u16().')
    if(!onCar()&&kind==='PWM'&&/^(duty|value|write|on|off)$/.test(attr))return say('Střídu nastav pomocí '+name+'.duty_u16(0 až 65535).')
    if(/^(Pin|LED)$/.test(kind)&&/^(blink|blikej|blikni|flash)$/.test(attr))return say(onCar()&&kind==='LED'?'Napiš '+name+'.blink().':'Blikání slož ve smyčce z '+name+(onCar()?'.on(), '+name+'.off()':'.toggle()')+' a čekání, například sleep(0.5).')
    if(/^(Pin|LED|PWMLED|Buzzer|DigitalOutputDevice)$/.test(kind)&&(/^(zapni|rozsvit|rozsviť|vypni|zhasni|write|read|sleep)$/.test(attr)||kind!=='Pin'&&/^(high|low)$/.test(attr)))
      return say(attr==='sleep'?'Pauzu udělá sleep(1) bez jména součástky.':attr==='read'?'Stav přečti pomocí '+name+(kind==='Pin'?'.value().':'.value.'):/^(vypni|zhasni|low)$/.test(attr)?'Napiš '+name+'.off().':'Napiš '+name+'.on().')
    const library=message.match(/module '(\w+)'/)?.[1]||(/_Machine/.test(message)?'machine':'')
    if(library&&nearest(attr,known()[library]||[]))return 'V knihovně '+library+' název '+attr+' není.'+nearest(attr,known()[library])
    if(kind==='module')return 'Knihovna neobsahuje název '+attr+'. Ověř jeho zápis.'
    const mode=({INPUT:'IN',OUTPUT:'OUT',INPUT_PULLUP:'PULL_UP'} as Record<string,string>)[attr.toUpperCase()]
    if(kind==='Pin'&&mode)return 'Objekt Pin nezná '+attr+'. Napiš Pin.'+mode+'.'
    return 'Objekt '+(kind?kind+' ':'')+'nezná název za tečkou. Ověř jeho zápis a typ objektu.'+nearest(attr,methods[kind]||[])
  }
  if(message.includes('ValueError')){
    if(/more than|too many values/.test(message))return 'Vlevo je jiný počet jmen než hodnot vpravo. Pro dvě hodnoty napiš dvě jména.'
    if(/math domain/.test(message))return 'Pro toto číslo výpočet neexistuje. Odmocnina například potřebuje číslo 0 nebo větší.'
    if(/for number/.test(message)||/\bfloat\(/.test(source)&&/invalid/.test(message))return 'Text není číslo. Pro desetinné číslo použij tečku, například 3.5.'
    if(/not in|isn't in/.test(message)&&!/remove/.test(message+source))return 'Hledaná hodnota v seznamu není. Nejdřív to ověř pomocí in.'
    if(/integer/.test(message)||/\bint\(/.test(source)&&/invalid/.test(message))return 'Text nelze převést na celé číslo. Zkus číslice bez jednotek a desetinné čárky.'
    if(/remove/.test(message+source))return 'Hodnota v seznamu chybí. Před odebráním ověř, zda je v něm pomocí in.'
    if(/format code 'd'/.test(message))return 'Tady patří celé číslo. Desetinné převeď pomocí round(číslo) nebo int(číslo).'
    if(/Brightness/.test(message))return 'Jas displeje nastav od 0 do 7.'
    if(!onCar()&&/invalid pin/.test(message))return 'Tento vývod Pico nemá. Vyber GP0 až GP22 nebo GP26 až GP28.'
    if(/freq too/.test(message))return 'Tuto frekvenci PWM neumí. Zvol aspoň 8 Hz, pro pomalé blikání použij sleep.'
    if(/named pin/.test(message))return 'Číslo vývodu piš bez uvozovek, například Pin(15).'
    if(/ADC/.test(message))return 'Pro vnější analogový vstup použij GP26, GP27 nebo GP28.'
    if(/PWM/.test(message))return 'Střída musí být 0 až 65535. Zkus blok pro střídu v procentech.'
    if(/\brandint\(/.test(source))return 'První číslo má být menší, například randint(1, 6).'
    if(/empty sequence/.test(message))return 'Seznam je prázdný. Nejdřív ověř jeho délku pomocí len.'
    return 'Hodnota není přípustná. Zkontroluj rozsah a formát vstupů.'
  }
  if(/OSError.*(ENODEV|EIO|Errno (19|5)\])/.test(message))return 'Zařízení neodpovídá. U I²C ověř 3V3, GND, pořadí SDA a SCL a adresu'+(onCar()?' příkazem i2cdetect -y 1 v terminálu.':' pomocí scan().')
  if(/OSError.*(ETIMEDOUT|Errno 110)/.test(message))return 'Zařízení neodpovědělo včas. Ověř napájení a zda piny odpovídají zapojení.'
  if(/ImportError/.test(message)){
    const module=message.match(/\b(tm1637|pie_kit|pie_events|pie_i2c|pie_vl53)\b/)?.[1]
    if(module)return 'Na Picu ověř knihovnu '+module+'.py. Při spuštění na Picu potvrď nabídku instalace nebo nahraj soubor ručně.'
    if(/Timer|UART|SPI/.test(message+source))return 'Simulace nepodporuje Timer, UART ani SPI. Použij skutečné Pico nebo odeber nepoužitý import.'
    const wanted=message.match(/(?:named|name) '?([\w.]+)/)?.[1]||''
    const from=source.match(/^\s*from\s+(\w+)\s+import/)?.[1]||''
    if(wanted.includes('.'))return 'Část knihovny načti zápisem from '+wanted.split('.')[0]+' import '+wanted.split('.')[1]+'.'
    const hint=nearest(wanted,from&&wanted!==from?known()[from]||[]:Object.keys(known()))
    if(hint)return (wanted===from||!from?'Knihovna ':'V knihovně '+from+' název ')+wanted+(wanted===from||!from?' neexistuje.':' není.')+hint
    return 'Knihovna nebo její část chybí. Ověř jméno v importu i soubor na desce.'
  }
  if(/MemoryError/.test(message))return 'Došla paměť. Zkrať seznamy nebo zpracovávej data po částech.'
  if(/recursion|RecursionError/.test(message))return 'Funkce volá sama sebe příliš mnohokrát. Přidej podmínku ukončení.'
  if(/OverflowError/.test(message))return 'Číslo je mimo rozsah. Zmenši vstup nebo počet opakování.'
  if(/KeyboardInterrupt/.test(message))return 'Program byl zastaven.'
  const quoted=source.match(/\bPin\([^)]*["'](OUT|IN|PULL_UP|PULL_DOWN)["']/)?.[1]
  if(quoted&&/TypeError/.test(message))return 'Nastavení vývodu piš bez uvozovek, tedy Pin.'+quoted+'.'
  if(/TypeError/.test(message)){
    if(/\bsleep(?:_ms|_us)?\(\s*\d+,\s*\d+\s*\)/.test(source))return 'Pro desetinné číslo použij tečku, například sleep(0.5). Čárka odděluje dva vstupy.'
    const types=message.match(/unsupported types? for \w+: '(\w+)'(?:, '(\w+)')?/)
    if(/NoneType/.test(message))return 'Jedna z hodnot je None, tedy žádná. Funkce bez return vrací None, stejně jako append nebo sort.'
    if(/callable/.test(message)){
      if(/(?<![.\w])random\s*\(/.test(source)&&!assigned(code).has('random'))return randomTip
      const names=assigned(code), name=[...withoutText(source).matchAll(/\b(\w+)\s*\(/g)].map(m=>m[1]).find(n=>names.has(n))
      return name?name+' není funkce, je v ní uložená hodnota. Zvol pro proměnnou jiné jméno nebo odeber závorky.'
        :'Závorky patří jen za funkci. Zkontroluj, co je před nimi.'
    }
    if(/iterable/.test(message))return /^\s*for\b/.test(source)?'Číslo nejde procházet. Pro daný počet opakování použij range, například range(5).':'Tuto hodnotu nejde procházet. Použij seznam, text nebo range.'
    if(/item assignment|item deletion/.test(message))return 'N-tici ani text nejde měnit po částech. Použij seznam v hranatých závorkách.'
    if(/subscriptable/.test(message))return 'Hranaté závorky patří jen za seznam, n-tici, text nebo slovník.'
    if(/indices must be/.test(message))return 'Položku seznamu vybírej celým číslem. První má číslo 0.'
    if(/__(lt|gt)__/.test(message)&&/str/.test(message)&&/^\s*for\b.*\brange\(/.test(source))return 'Funkce range potřebuje číslo, ale je zde text. Odeber uvozovky nebo použij int(text).'
    if(/(?<![.\w])random\s*\(/.test(source)&&/callable|argument|positional/.test(message))return randomTip
    const others=[types?.[1]||'',types?.[2]||'']
    if(types&&others.includes('str')&&/__r?(sub|truediv|floordiv|mul|pow|isub)__/.test(message)&&others.some(t=>/^(int|float)$/.test(t)))
      return 'S textem nejde počítat. Převeď ho na číslo pomocí int(text), nebo u čísla odeber uvozovky.'
    if(types&&others.includes('str')&&/add__/.test(message)&&others.some(t=>/^(list|dict|tuple|bool)$/.test(t)))
      return 'K textu jde přičíst jen text. Hodnotu vypiš za čárkou, například print("Výsledek", hodnota), nebo ji převeď pomocí str(hodnota).'
    const tip=objectTip(types?[types[1],types[2]||'']:[message.match(/convert (\w+) to/)?.[1]||''],source,code)
    if(tip)return tip
    if(/__(gt|lt|ge|le)__/.test(message)&&types&&[types[1],types[2]].some(t=>/^(list|dict|tuple|set)$/.test(t||''))&&types[1]!==types[2])
      return 'Celou kolekci s hodnotou porovnat nejde. Vyber položku, například body[0], nebo použij délku len(body).'
    if(/__(gt|lt|ge|le)__/.test(message)&&types?.[1]!==types?.[2]&&[types?.[1],types?.[2]].includes('str'))return 'Text a číslo nejde porovnat. Převeď text na číslo pomocí int(text).'
    if(/convert .*float.* to int/.test(message))return 'Tady patří celé číslo. Dělení / dává vždy desetinné, použij // nebo int(číslo).'
    if(/convert .*str.* to (int|float)/.test(message))return 'Tady patří číslo, ale je zde text. Odeber uvozovky nebo použij int(text).'
    const sized=message.match(/object of type '(\w+)' has no len/)
    if(sized&&/\.(show|scroll)\(/.test(source))return 'Displej tady čeká text. Číslo převeď pomocí str(číslo) nebo použij příkaz number.'
    if(sized)return (typeNames[sized[1]]||'Tato hodnota').replace(/^./,c=>c.toUpperCase())+' nemá délku. Funkce len patří k textu nebo seznamu.'
    if(types?.[2]&&!(types[1]+types[2]).includes('str')&&typeNames[types[1]]&&typeNames[types[2]])
      return 'Tuto operaci nejde provést pro '+typeNames[types[1]].replace('funkce','funkci')+' a '+typeNames[types[2]].replace('funkce','funkci')+'. Zkontroluj, co je v proměnných.'
    if(/argument|positional/.test(message))return 'Porovnej počet a pořadí vstupů volání s definicí funkce.'
    if(types?.[1]==='str'&&types[2]==='str')return 'Texty jde jen spojit znaménkem +. Pro výpočet je převeď pomocí int(text).'
    if(/str/.test(message)&&/int|concat/.test(message))return 'Text a číslo nelze sečíst přímo. Pro spojení použij str(cislo), pro součet int(text).'
  }
  if(message.includes('NameError')){
    const name=message.match(/name ['"](\w+)['"]/)?.[1]||''
    if(/^GP\d+$/.test(name))return 'Pro vývod použij samotné číslo, tedy '+name.slice(2)+'.'
    if(/^(OUT|IN|PULL_UP|PULL_DOWN)$/.test(name))return 'Před '+name+' patří Pin a tečka. Napiš Pin.'+name+'.'
    if(/^(on|off|toggle|value|read_u16)$/.test(name)){
      const part=source.match(new RegExp('(\\w+)\\s*,\\s*'+name+'\\b'))?.[1]
      if(part)return 'Mezi '+part+' a '+name+' patří tečka, tedy '+part+'.'+name+'().'
    }
    if(name&&code.split('\n').slice(line).some(row=>new RegExp('^\\s*(async )?def '+name+'\\(').test(row)))
      return 'Funkce '+name+' vzniká až níž. Přesuň její definici nad první volání.'
    if(!onCar()&&name==='LED'&&/\bPin\(\s*LED\b/.test(source))return 'Vestavěnou LED napiš do uvozovek, tedy Pin("LED", Pin.OUT).'
    if(name==='random'&&/(?<![.\w])random\s*\(/.test(source))return randomTip
    if(/^(delay|wait|pause|cekej|pauza)$/i.test(name)&&/\w\s*\(/.test(source))return 'Příkaz '+name+' Python nezná. Pauzu udělá '+(onCar()?'sleep(0.5) po importu from time import sleep.':'sleep_ms(500) po importu from time import sleep_ms.')
    if(name&&new RegExp('//\\s*'+name+'\\s*$').test(source))return 'Poznámka začíná znakem #, ne //.'
    const later=name?code.split('\n').findIndex(row=>new RegExp('^'+name+'\\s*=(?!=)').test(row)):-1
    if(later>=line&&line>0)return 'Proměnná '+name+' vzniká až na řádku '+(later+1)+'. Přiřazení přesuň nad její první použití.'
    if(name==='___')return 'V bloku zůstalo prázdné bílé políčko. Doplň do něj hodnotu.'
    // On a Raspberry Pi the pin decides between two libraries with the same name, so look at the whole program.
    const missing=name?[...(onCar()?imports(code).filter(row=>new RegExp('\\b'+name+'\\b').test(row)):[]),...imports(name+'()')]:[]
    if(missing.length)return 'Chybí import. Na začátek programu přidej '+missing[0]+'.'
    if(['machine','time','random','math','network'].includes(name))return 'Chybí import. Na začátek programu přidej import '+name+'.'
    const word=['True','False','None'].find(w=>w.toLowerCase()===name.toLowerCase())
    if(word)return 'Python rozlišuje velká a malá písmena. Napiš '+word+'.'
    const suggestion=nearest(name,[...code.matchAll(/^\s*(?:def\s+)?(\w+)\s*(?:=(?!=)|\([^)]*\):)/gm)].map(m=>m[1]))
      || (name.length>2&&new RegExp('\\b'+name+'\\s*\\(').test(source)?nearest(name,builtins):'')
    if(suggestion)return 'Název '+name+' není definovaný.'+suggestion
    const rows=code.split('\n')
    const local=rows.findIndex(row=>new RegExp('^\\s+'+name+'\\s*=(?!=)').test(row))
    const inFunction=(n:number)=>{
      while(n>=0&&!/^\S/.test(rows[n]||''))n--
      return n>=0&&/^(async )?def /.test(rows[n])?n:-1
    }
    if(name&&local>=0&&inFunction(local)>=0&&inFunction(local)!==inFunction(line-1))
      return 'Proměnná '+name+' existuje jen uvnitř funkce. Vrať její hodnotu příkazem return a výsledek si ulož.'
    if(name&&!/^\s*print\(\s*\w+\s*\)\s*$/.test(source))
      return 'Název '+name+' program ještě nezná. Zkontroluj jeho zápis, nebo ho nejdřív vytvoř přiřazením '+name+' = …'
  }
  if (/SyntaxError|IndentationError/.test(message) && syntaxAdvice(source))return times(syntaxAdvice(source),source,code)
  if (message.includes('NameError') && /^\s*print\(\s*[a-zA-Z_]\w*\s*\)\s*$/.test(source))
    return 'Text napiš do uvozovek, třeba "Ahoj". U proměnné ověř název a přiřaď jí hodnotu před výpisem.'
  if (message.includes('NameError')) return 'Zkontroluj název a vytvoř proměnnou nebo součástku před prvním použitím.'
  if (message.includes('ZeroDivisionError')) return 'Dělitel je nula. Před dělením ověř jeho hodnotu podmínkou.'
  if (/pop from empty/.test(message)) return 'Seznam je prázdný, není co odebrat. Nejdřív ověř jeho délku pomocí len.'
  if (/IndexError: (str|bytes)/.test(message)) return 'Text je kratší. První znak má číslo 0, poslední číslo délka − 1.'
  if (message.includes('IndexError')) return 'Položka v seznamu chybí. První má číslo 0, poslední má číslo délka − 1.'
  if (message.includes('KeyError')) return 'Tento klíč ve slovníku není. Ověř jeho zápis nebo použij čtení s náhradní hodnotou.'
  if (message.includes('TypeError')) return 'Zkontroluj druh hodnoty v políčku. Číslo v uvozovkách je text.'
  if (/SyntaxError|IndentationError/.test(message)) return 'Zkontroluj odsazení, závorky a dvojtečky na tomto i předchozím řádku.'
  return ''
}

export function pathAt(code:string,line:number) {
  const lines = code.split('\n')
  const stack:string[] = []
  let indent = lines[line-1]?.search(/\S/) ?? 0
  for (let i=line-2;i>=0 && indent>0;i--) {
    const row = lines[i]
    const next = row.search(/\S/)
    if (next < 0 || next >= indent || !row.trim().endsWith(':')) continue
    const text = row.trim()
    const fn = text.match(/^(?:async )?def (\w+)/)
    if (fn) stack.unshift('Funkce ' + fn[1])
    else if (/^if /.test(text)) stack.unshift('Pokud · ano')
    else if (/^elif /.test(text)) stack.unshift('Jinak pokud · ano')
    else if (text === 'else:') stack.unshift('Jinak')
    else if (/^(while|for) /.test(text)) stack.unshift('Smyčka')
    indent = next
  }
  return stack.join(' › ')
}
