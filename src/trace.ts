import {syntaxAdvice,syntaxHints,withoutText} from './diagnostics'
import {imports} from './python'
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
    if(/^\s*while\b/.test(rows[i]))found.push(i+1)
    indent=next
  }
  return found
}
export function failureInfo(raw:string,code:string,pico=false,map:number[]=[],step=0){
  const rows=code.split('\n')
  let line=0
  const original=raw.trim().replace(/^PythonError:\s*/,'').split(/\r?\n/).flatMap(row=>{
    const frame=row.match(/File "([^"]+)", line (\d+)/)
    if(!frame)return [row]
    if(frame[1]==='main.py' || (pico && frame[1]==='<stdin>')){
      line=Math.min(rows.length,map[+frame[2]-1]||+frame[2])
      return [row.replace(frame[0],'main.py, řádek '+line)]
    }
    return /^(<stdin>|pie_.*\.py)$/.test(frame[1])?[]:[row]
  }).join('\n')
  const message=original.split('\n').at(-1)!
  const loops=loopHeaders(rows,line)
  if(loops.includes(step))line=step
  else{
    const name=message.match(/NameError: name '(\w+)'/)?.[1]
    const uses=(n:number)=>new RegExp('\\b'+name+'\\b').test(withoutText(rows[n-1]))
    if(name&&loops.length&&!uses(line))line=loops.find(uses)||line
  }
  // The editor knows the exact cause of a broken line, the interpreter often
  // notices it later. Both places must show the same advice.
  const hint=/SyntaxError|IndentationError/.test(message)&&
    syntaxHints(code).find(h=>!/^(Pro bloky zvol|Pro každou úroveň|Zkontroluj odsazení)/.test(h.message))
  if(hint)line=hint.line
  const help=hint?hint.message:errorHelp(message,rows[line-1],code,line,pico)||'Přečti poslední řádek původního hlášení a zkontroluj hodnoty vstupů.'
  const path=pathAt(code,line)
  return {line,help,original,summary:'✖ Chyba'+(pico?' na Picu':'')+(line?' na řádku '+line:'')+(path?' ('+path+')':'')+' · '+help}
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
const boardNames=/^(irq|mode|pull|drive|reset|soft_reset|unique_id|lightsleep|deepsleep|RTC|WDT|SDCard|USBDevice|mem32|config|status|localtime|mktime|gmtime|time_ns|ticks_cpu|ticks_add)$/
const typeNames:Record<string,string>={int:'číslo',float:'desetinné číslo',bool:'pravda nebo nepravda',str:'text',list:'seznam',tuple:'n-tice',dict:'slovník',set:'množina',function:'funkce',closure:'funkce',Pin:'vývod Pin',PWM:'výstup PWM',ADC:'vstup ADC'}

export function errorHelp(message:string, source = '', code='', line=0, pico=false) {
  source ??= ''
  if(/NameError/.test(message)&&/[„“”‚‘’]/.test(withoutText(source)))return syntaxAdvice(source)
  if(!pico){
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
  // Our own libraries and the simulator already explain the cause in Czech.
  const own=message.match(/^(?:OSError|ValueError|RuntimeError): (.*[ěščřžýáíéúůťďňĚŠČŘŽÝÁÍÉÚŮŤĎŇ].*|.* nenalezen\.)$/)?.[1]
  if(own&&own.includes(' '))return /[.!?]$/.test(own)?own:own+'.'
  if(message.includes('AttributeError')){
    if(message.includes('NoneType'))return 'Hodnota None nemá tuto vlastnost. Ověř, zda funkce vrací výsledek pomocí return. Metoda append mění seznam přímo.'
    const methods:Record<string,string[]>={Pin:['on','off','toggle','value','high','low','OUT','IN','PULL_UP','PULL_DOWN'],ADC:['read_u16'],PWM:['freq','duty_u16','duty_ns','deinit'],list:['append','pop','remove','sort','insert','reverse','clear','extend','index','count'],str:['upper','lower','split','strip','replace','join','find'],I2C:['scan','readfrom','writeto']}
    const kind=message.match(/['"](\w+)['"] object/)?.[1]||message.match(/\b(Pin|PWM|ADC|list|str|I2C)\b/)?.[1]||''
    const attr=message.match(/attribute ['"]?(\w+)/)?.[1]||source.match(/\.(\w+)/)?.[1]||''
    const owner=source.match(new RegExp('(\\w+)\\.'+attr+'\\b'))?.[1]||''
    const plain=['int','float','bool','function','tuple','dict'].includes(kind)?typeNames[kind]:''
    const home=plain&&(methods.list.includes(attr)?'k seznamu':methods.str.includes(attr)?'k textu':'')
    if(home)return 'Příkaz '+attr+' patří '+home+(owner?', ale v proměnné '+owner+' je ':'. Před tečkou je ')+plain+'.'
    if(plain&&attr)return (owner?'V proměnné '+owner+' je ':'Před tečkou je ')+plain+' a nezná .'+attr+'. Ověř, zda jsi součástku nepřepsal jinou hodnotou.'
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
    if(/ADC/.test(message))return 'Pro vnější analogový vstup použij GP26, GP27 nebo GP28.'
    if(/PWM/.test(message))return 'Střída musí být 0 až 65535. Zkus blok pro střídu v procentech.'
    return 'Hodnota není přípustná. Zkontroluj rozsah a formát vstupů.'
  }
  if(/OSError.*(ENODEV|EIO|Errno (19|5)\])/.test(message))return 'Zařízení neodpovídá. U I²C ověř 3V3, GND, pořadí SDA a SCL a adresu pomocí scan().'
  if(/OSError.*(ETIMEDOUT|Errno 110)/.test(message))return 'Zařízení neodpovědělo včas. Ověř napájení a zda piny odpovídají zapojení.'
  if(/ImportError/.test(message)){
    const module=message.match(/\b(tm1637|pie_kit|pie_events|pie_i2c|pie_vl53)\b/)?.[1]
    if(module)return 'Na Picu ověř knihovnu '+module+'.py. Při spuštění na Picu potvrď nabídku instalace nebo nahraj soubor ručně.'
    if(/Timer|UART|SPI/.test(message+source))return 'Simulace nepodporuje Timer, UART ani SPI. Použij skutečné Pico nebo odeber nepoužitý import.'
    return 'Knihovna nebo její část chybí. Ověř jméno v importu i soubor na desce.'
  }
  if(/MemoryError/.test(message))return 'Došla paměť. Zkrať seznamy nebo zpracovávej data po částech.'
  if(/recursion|RecursionError/.test(message))return 'Funkce volá sama sebe příliš mnohokrát. Přidej podmínku ukončení.'
  if(/OverflowError/.test(message))return 'Číslo je mimo rozsah. Zmenši vstup nebo počet opakování.'
  if(/KeyboardInterrupt/.test(message))return 'Program byl zastaven.'
  if(/TypeError/.test(message)){
    if(/\bsleep(?:_ms|_us)?\(\s*\d+,\s*\d+\s*\)/.test(source))return 'Pro desetinné číslo použij tečku, například sleep(0.5). Čárka odděluje dva vstupy.'
    const types=message.match(/unsupported types? for \w+: '(\w+)'(?:, '(\w+)')?/)
    if(/NoneType/.test(message))return 'Jedna z hodnot je None, tedy žádná. Funkce bez return vrací None, stejně jako append nebo sort.'
    if(/callable/.test(message)){
      const names=assigned(code), name=[...withoutText(source).matchAll(/\b(\w+)\s*\(/g)].map(m=>m[1]).find(n=>names.has(n))
      return name?name+' není funkce, je v ní uložená hodnota. Zvol pro proměnnou jiné jméno nebo odeber závorky.'
        :'Závorky patří jen za funkci. Zkontroluj, co je před nimi.'
    }
    if(/iterable/.test(message))return /^\s*for\b/.test(source)?'Číslo nejde procházet. Pro daný počet opakování použij range, například range(5).':'Tuto hodnotu nejde procházet. Použij seznam, text nebo range.'
    if(/item assignment|item deletion/.test(message))return 'N-tici ani text nejde měnit po částech. Použij seznam v hranatých závorkách.'
    if(/subscriptable/.test(message))return 'Hranaté závorky patří jen za seznam, n-tici, text nebo slovník.'
    if(/indices must be/.test(message))return 'Položku seznamu vybírej celým číslem. První má číslo 0.'
    if(/__(gt|lt|ge|le)__/.test(message)&&types?.[1]!==types?.[2])return 'Text a číslo nejde porovnat. Převeď text na číslo pomocí int(text).'
    if(/convert .*str.* to int/.test(message))return 'Tady patří číslo, ale je zde text. Odeber uvozovky nebo použij int(text).'
    const sized=message.match(/object of type '(\w+)' has no len/)
    if(sized)return (typeNames[sized[1]]||'Tato hodnota').replace(/^./,c=>c.toUpperCase())+' nemá délku. Funkce len patří k textu nebo seznamu.'
    if(types?.[2]&&!(types[1]+types[2]).includes('str')&&typeNames[types[1]]&&typeNames[types[2]])
      return 'Tuto operaci nejde provést pro '+typeNames[types[1]].replace('funkce','funkci')+' a '+typeNames[types[2]].replace('funkce','funkci')+'. Zkontroluj, co je v proměnných.'
    if(/argument|positional/.test(message))return 'Porovnej počet a pořadí vstupů volání s definicí funkce.'
    if(/str/.test(message)&&/int|concat/.test(message))return 'Text a číslo nelze sečíst přímo. Pro spojení použij str(cislo), pro součet int(text).'
  }
  if(message.includes('NameError')){
    const name=message.match(/name ['"](\w+)['"]/)?.[1]||''
    if(name==='___')return 'V bloku zůstalo prázdné bílé políčko. Doplň do něj hodnotu.'
    const missing=name?imports(name+'()'):[]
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
  if (/SyntaxError|IndentationError/.test(message) && syntaxAdvice(source))return syntaxAdvice(source)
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
