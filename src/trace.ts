import {syntaxAdvice} from './diagnostics'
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
  for(const candidate of choices){
    if(!name||name===candidate||Math.abs(name.length-candidate.length)>=distance||candidate.length>60)continue
    let row=Array.from({length:candidate.length+1},(_,i)=>i)
    for(const c of name){
      const next=[row[0]+1]
      for(let j=0;j<candidate.length;j++)next.push(Math.min(next[j]+1,row[j+1]+1,row[j]+Number(c!==candidate[j])))
      row=next
    }
    if(row.at(-1)!<distance){distance=row.at(-1)!;best=candidate}
  }
  return best?' Myslíš '+best+'?':''
}

export function failureInfo(raw:string,code:string,pico=false,map:number[]=[]){
  let line=0
  const original=raw.trim().replace(/^PythonError:\s*/,'').split(/\r?\n/).flatMap(row=>{
    const frame=row.match(/File "([^"]+)", line (\d+)/)
    if(!frame)return [row]
    if(frame[1]==='main.py' || (pico && frame[1]==='<stdin>')){
      line=map[+frame[2]-1]||+frame[2]
      return [row.replace(frame[0],'main.py, řádek '+line)]
    }
    return /^(<stdin>|pie_.*\.py)$/.test(frame[1])?[]:[row]
  }).join('\n')
  const help=errorHelp(original.split('\n').at(-1)!,code.split('\n')[line-1],code)||'Přečti poslední řádek původního hlášení a zkontroluj hodnoty vstupů.'
  const path=pathAt(code,line)
  return {line,help,original,summary:'✖ Chyba'+(pico?' na Picu':'')+(line?' na řádku '+line:'')+(path?' ('+path+')':'')+' · '+help}
}

export function errorHelp(message:string, source = '', code='') {
  if(/local variable referenced before assignment|UnboundLocalError/.test(message)){
    const name=source.match(/^\s*(\w+)\s*[-+*/]?=/)?.[1]||'x'
    return 'Funkce čte místní proměnnou dřív, než jí dá hodnotu. Pokud měníš vnější proměnnou, přidej na začátek funkce blok „globální '+name+'“ (global '+name+').'
  }
  if(message.includes('AttributeError')){
    if(message.includes('NoneType'))return 'Hodnota None nemá tuto vlastnost. Ověř, zda funkce vrací výsledek pomocí return. Metoda append mění seznam přímo.'
    const methods:Record<string,string[]>={Pin:['on','off','toggle','value','init','irq'],ADC:['read_u16'],PWM:['freq','duty_u16','duty_ns','deinit'],list:['append','pop','remove','sort','insert','reverse','clear','extend','index','count'],str:['upper','lower','split','strip','replace','join','find'],I2C:['scan','readfrom','writeto']}
    const kind=message.match(/\b(Pin|PWM|ADC|list|str|I2C)\b/)?.[1]||''
    const attr=message.match(/attribute ['"]?(\w+)/)?.[1]||source.match(/\.(\w+)/)?.[1]||''
    return 'Objekt '+kind+' nezná název za tečkou. Ověř jeho zápis a typ objektu.'+nearest(attr,methods[kind]||[])
  }
  if(message.includes('ValueError')){
    if(/integer|int\(/.test(message+source))return 'Text nelze převést na celé číslo. Zkus číslice bez jednotek a desetinné čárky.'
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
    if(/argument|positional/.test(message))return 'Porovnej počet a pořadí vstupů volání s definicí funkce.'
    if(/str/.test(message)&&/int|concat/.test(message))return 'Text a číslo nelze sečíst přímo. Pro spojení použij str(cislo), pro součet int(text).'
  }
  if(message.includes('NameError')){
    const name=message.match(/name ['"](\w+)['"]/)?.[1]||''
    const suggestion=nearest(name,[...code.matchAll(/^\s*(?:def\s+)?(\w+)\s*(?:=(?!=)|\([^)]*\):)/gm)].map(m=>m[1]))
    if(suggestion)return 'Název '+name+' není definovaný.'+suggestion
  }
  if (/SyntaxError|IndentationError/.test(message) && syntaxAdvice(source))return syntaxAdvice(source)
  if (message.includes('NameError') && /^\s*print\(\s*[a-zA-Z_]\w*\s*\)\s*$/.test(source))
    return 'Text napiš do uvozovek, třeba "Ahoj". U proměnné ověř název a přiřaď jí hodnotu před výpisem.'
  if (message.includes('NameError')) return 'Zkontroluj název a vytvoř proměnnou nebo součástku před prvním použitím.'
  if (message.includes('ZeroDivisionError')) return 'Dělitel je nula. Před dělením ověř jeho hodnotu podmínkou.'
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
