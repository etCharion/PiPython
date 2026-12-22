import { parser } from '@lezer/python'

export function warningTopic(message:string){
  if(/I²C|I2C|SDA|SCL/.test(message))return 'p:i2c'
  if(/PWM|stříd/i.test(message))return 'p:pwm'
  if(/ADC|analogov/i.test(message))return 'p:adc'
  if(/polaritu|katod|anod/i.test(message))return 'p:polarita'
  if(/rezistor|odpor/i.test(message))return 'p:ohm'
  if(/napájen|zdroj|zkrat|motor/i.test(message))return 'p:bezpecnost'
  if(/PULL_|tlačítk/i.test(message))return 'p:vstup'
  if(/GPIO|GP\d|GND|3V3|vývod/.test(message))return 'p:gpio'
  if(/odsaz|odsaď|mezery|dvojtečk/i.test(message))return 'p:odsazeni'
  if(/globální|diakritiky|proměnn/i.test(message))return 'p:promenna'
  if(/smyčk/i.test(message))return 'p:smycky'
  if(/funkc/i.test(message))return 'p:funkce'
  if(/úloh|await/i.test(message))return 'p:ulohy'
  return 'p:chyby'
}

export function syntaxAdvice(source:string) {
  const s=source.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g,'""').split('#')[0].trim()
  // One precise hint teaches more than several symptoms of the same typo.
  if (/[„“”‚‘’]/.test(s)) return 'Použij rovné uvozovky, například "ahoj".'
  if (/^(\/\/|\/\*)/.test(s)) return 'Komentář začni znakem #.'
  if (/^(form|fron|fom|frm|rfom)\s+\w+\s+import\b/.test(s)) return 'První slovo oprav na from.'
  const swapped=s.match(/^import\s+(\w+(?:\s*,\s*\w+)*)\s+from\s+(\w+)$/)
  if (swapped) return 'Části importu jsou prohozené. Napiš from '+swapped[2]+' import '+swapped[1]+'.'
  if (/^from\s+\w+\s+import\s+(?!.*\bas\b).*\w\s+\w/.test(s)) return 'Jména v importu odděl čárkou, například from machine import Pin, PWM.'
  const reserved=s.match(/^(for|if|elif|else|while|in|is|and|or|not|class|def|return|from|import|pass|break|continue|lambda|global|try|except|finally|with|as|del|True|False|None)\s*=(?!=)/)
  if (reserved) return 'Slovo '+reserved[1]+' má v Pythonu vlastní význam. Zvol pro proměnnou jiné jméno.'
  const digit=s.match(/^(\d+)([A-Za-z_]\w*)\s*=(?!=)/)
  if (digit) return 'Název nesmí začínat číslicí. Napiš třeba '+digit[2]+digit[1]+'.'
  if (/^-?\d[\d.]*\s*=(?!=)/.test(s)) return 'Vlevo od = patří jméno, vpravo hodnota, například x = 5.'
  const zero=s.match(/(?<![\w.])0+([1-9]\d*)(?![\w.])/)
  if (zero) return 'Celé číslo nezačínej nulou. Místo '+zero[0]+' napiš '+zero[1]+'.'
  const apart=s.match(/([!<>=+\-*\/%])\s+=/)
  if (apart) return 'Znaménko '+apart[1]+'= piš bez mezery.'
  if (/<>/.test(s)) return 'Nerovnost zapiš znaménkem !=.'
  if (/&&|\|\|/.test(s)) return 'Podmínky spojuj slovem and (a zároveň) nebo or (nebo).'
  if (/(^|[\s(])!\s*[\w(]/.test(s)) return 'Opak podmínky zapiš slovem not.'
  if (/^(if|elif|while)\s*:/.test(s)) return 'Za slovo '+s.match(/^\w+/)![0]+' doplň podmínku, například '+s.match(/^\w+/)![0]+' x > 5:'
  if (/^else\s+(?!if\b)[^:\s]/.test(s)) return 'Větev else podmínku nemá. Pro další podmínku použij elif.'
  if (/^(if|elif|while)\b.*\s(je|větší|menší|rovno|rovná|než)\s/.test(s)) return 'Pro porovnání použij znaménko, například x > 5 nebo x == 5.'
  if (/\b(and|or)\s*(==|!=|<|>)/.test(s)) return 'Proměnnou napiš v každé části podmínky, například x > 3 and x < 10.'
  const call=!/^(from|import)\b/.test(s)&&s.match(/(?<![.\w])(range|sleep|sleep_ms|sleep_us|len|int|str|float|round|abs|randint)\s+(?!(?:in|is|and|or|not|if|else|for)\b)[\w"]/)
  if (call) return 'Hodnotu pro '+call[1]+' napiš do závorek, například '+call[1]+(call[1]==='randint'?'(1, 6).':'(5).')
  if (/^print\s+[^(=.,\s]/.test(s)) return 'Vypisovaná hodnota patří do závorek, například print("Ahoj").'
  if (/^(else\s+if|elseif|elsif)\b/i.test(s)) return 'Další podmínku začni slovem elif, například elif x == 2:'
  const upper=s.match(/^(If|Elif|Else|While|For|Def|Import|From|Return|Try|Except|IF|ELIF|ELSE|WHILE|FOR)\b(?!\s*[=(.])/)
  if (upper) return 'Slovo '+upper[1].toLowerCase()+' piš malými písmeny.'
  if (/^\w+\s*(\+\+|--)$/.test(s)) return 'Pro změnu o jedničku napiš '+s.match(/^\w+/)![0]+(s.endsWith('+')?' += 1.':' -= 1.')
  const order=s.match(/=[<>]/)
  if (order && !/[=<>!]=[<>]/.test(s)) return 'Znaménko porovnání napiš obráceně, tedy '+order[0][1]+'=.'
  if (/^for\b/.test(s) && !/\bin\b/.test(s)) return 'Za proměnnou smyčky doplň slovo in, například for i in range(5):'
  if (/^def\s+\w+\s*:/.test(s)) return 'Za název funkce doplň závorky, například '+s.match(/^def\s+\w+/)![0]+'():'
  if (/(?<!\b(?:if|elif|while|and|or|not|in|is|return))(?<=[\w)\]"])\s+(?:a|nebo|anebo)\s+[\w("]/.test(s) && /^(if|elif|while)\b/.test(s))
    return 'Podmínky spojuj slovem and (a zároveň) nebo or (nebo).'
  if (/^(if|elif|while)\b[^(\[{]*\d,\d/.test(s)) return 'Pro desetinné číslo použij tečku, například 0.5.'
  const spaced=s.match(/^([^\W\d]\w*)\s+([^\W\d]\w*)\s*=(?!=)/u)
  if (spaced && !/^(if|elif|else|while|for|def|return|global|import|from|del|not|print|with|assert|lambda|async|await|class|try|except|finally|in|and|or|is)$/.test(spaced[1]))
    return 'Název nesmí obsahovat mezeru. Použij podtržítko, například '+spaced[1]+'_'+spaced[2]+'.'
  const balanced=(s.match(/[([{]/g)?.length||0)===(s.match(/[)\]}]/g)?.length||0)
  if (balanced && /:$/.test(s) && !/^(if|elif|else|while|for|def|class|try|except|finally|with|async|match|case)\b/.test(s))
    return 'Dvojtečka patří jen na konec hlavičky, například if nebo while. Tady ji odeber.'
  const tail=balanced&&s.match(/(\*\*|\/\/|[+\-*\/%=<>]|\b(?:and|or|not|in))$/)
  if (tail) return 'Za '+tail[1]+' ještě chybí hodnota.'
  // Two values side by side inside brackets need a comma, or quotes for a sentence.
  let depth=0
  for(const m of s.matchAll(/[([{]|[)\]}]|(?:""|[\p{L}_][\p{L}\d_.]*|\d[\w.]*)/gu)){
    if('([{'.includes(m[0])){depth++;continue}
    if(')]}'.includes(m[0]))depth--
    const next=s.slice(m.index!+m[0].length).match(/^\s+(""|[\p{L}_][\p{L}\d_]*|\d+)/u)?.[1]
    const word=/^(and|or|not|in|is|if|else|for|lambda|await|async|as|from|import|yield)$/
    if(!depth||!next||word.test(m[0])||word.test(next)||m[0]==='""'&&next==='""')continue
    if(/^print\(/.test(s)&&!s.includes('""')&&/^\p{L}/u.test(m[0])&&/^\p{L}/u.test(next))return 'Text napiš do uvozovek, například print("Ahoj").'
    return 'Mezi hodnotami chybí čárka.'
  }
  const hints:string[]=[]
  if (/^(if|elif|while)\b/.test(s) && /(?<![=<>!:])=(?![=<>])/.test(s))
    hints.push('Porovnávej pomocí ==. Jedno = ukládá hodnotu.')
  if (/^(if|elif|else|while|for|(?:async )?def|try|except|finally|with)\b/.test(s) && !s.includes(':'))
    hints.push('Na konec hlavičky přidej dvojtečku :')
  if (/['"]/.test(s.replaceAll('""',''))) hints.push('Ukonči text stejnou uvozovkou, jakou začíná.')
  const pairs:Record<string,string>={'(':')','[':']','{':'}'}
  const stack:string[]=[]
  for(const c of s) {
    if(pairs[c]) stack.push(pairs[c])
    else if(')]}'.includes(c) && stack.pop()!==c) hints.push('Zkontroluj pořadí a druh závorek.')
  }
  if(stack.length) hints.push('Uzavři závorku znakem '+stack.at(-1)+'.')
  if (!hints.length && /^(else|elif)\b/.test(s)) hints.push('Větev zarovnej s odpovídajícím if nebo jinou hlavičkou.')
  return hints.join(' ')
}

const clauses=['FunctionDefinition','ClassDefinition','elif','else','except','finally']
type Indent={line:number,header:number,kind:'empty'|'extra'|'uneven'|'odd',wrong:boolean,column:number}
// Compares each line that starts a statement with the bodies open above it.
export function indentation(code:string,tree=parser.parse(code)){
  const rows=code.split('\n'),found:Indent[]=[]
  const offsets=[0]
  rows.forEach(s=>offsets.push(offsets.at(-1)!+s.length+1))
  const width=(s:string)=>[...s.match(/^\s*/)![0]].reduce((n,c)=>c==='\t'?n-n%8+8:n+1,0)
  let stack=[0],previous=-1,header=-1,extra=-1,row=0
  tree.iterate({enter(n){
    while(row>0&&offsets[row]>n.from)row--
    while(offsets[row+1]<=n.from)row++
    if(n.name==='Body'&&/^:\s*(#.*)?$/.test(rows[row].slice(n.from-offsets[row]))){header=previous;return}
    if(!n.name.endsWith('Statement')&&!clauses.includes(n.name))return
    if(row===previous||offsets[row]+rows[row].search(/\S/)!==n.from)return
    const column=width(rows[row]),top=stack.at(-1)!
    const add=(kind:Indent['kind'],wrong:boolean,line=row)=>found.push({line,header,kind,wrong,column})
    if(header>=0){
      if(column>top)stack.push(column)
      else add('empty',false,header)
    }
    if(column>stack.at(-1)!){
      // Several lines shifted together share one mistake.
      if(column!==extra)add('extra',false)
      extra=column
    }else{
      extra=-1
      if(column<stack.at(-1)!){
        const level=stack.indexOf(column)
        if(level<0)add('uneven',true)
        else stack=stack.slice(0,level+1)
      }
    }
    if(rows[row].match(/^\s*/)![0].length%4||/^ *\t/.test(rows[row]))found.push({line:row,header,kind:'odd',wrong:false,column})
    header=-1
    previous=row
  }})
  if(header>=0)found.push({line:header,header,kind:'empty',wrong:false,column:0})
  return found
}

type Hint={line:number,from:number,to:number,message:string}
export function syntaxHints(code:string) {
  const rows=code.split('\n'), offsets=[0], hints:Hint[]=[]
  rows.forEach(s=>offsets.push(offsets.at(-1)!+s.length+1))
  const add=(i:number,message:string)=>{
    const from=offsets[i]
    if(!hints.some(h=>h.line===i+1 && h.message===message))
      hints.push({line:i+1,from,to:from+rows[i].length,message})
  }
  const general='Zkontroluj odsazení, závorky a dvojtečky na tomto i předchozím řádku.'
  const style=/^(Pro bloky zvol|Pro každou úroveň)/
  const errors=new Set<number>()
  const quoted=new Set<number>()
  const tree=parser.parse(code)
  function index(pos:number){
    let lo=0, hi=offsets.length-1
    while(lo+1<hi){const mid=(lo+hi)>>1; if(offsets[mid]<=pos)lo=mid;else hi=mid}
    return lo
  }
  tree.iterate({enter(n){
    const i=index(n.from)
    if(n.type.isError || n.name==='PrintStatement') errors.add(i)
    if(n.name==='String')for(let j=i,end=index(n.to);j<=end&&end>i;j++)quoted.add(j)
    if(n.name==='ReturnStatement' || n.name==='BreakStatement' || n.name==='ContinueStatement'){
      let parent=n.node.parent
      const inside=n.name==='ReturnStatement'?['FunctionDefinition']:['WhileStatement','ForStatement']
      while(parent && !inside.includes(parent.name) && parent.name!=='FunctionDefinition')parent=parent.parent
      if(!parent || !inside.includes(parent.name))
        add(i,'Příkaz '+n.name.replace('Statement','').toLowerCase()+(n.name==='ReturnStatement'?' patří dovnitř funkce.':' patří dovnitř smyčky.'))
    }
    if(n.name==='VariableName' && !/^(Použij rovné|Pro porovnání)/.test(syntaxAdvice(rows[i])) && /[^\x00-\x7f]/.test(code.slice(n.from,n.to))){
      const name=code.slice(n.from,n.to)
      add(i,'Pro bloky zvol název bez diakritiky, například '+name.normalize('NFD').replace(/\p{M}/gu,'')+'.')
    }
  }})
  for(const {line,header,kind,column} of indentation(code,tree)){
    let above=line-1
    while(above>=0 && !rows[above].split('#')[0].trim())above--
    const cause=above<0 ? '' : syntaxAdvice(rows[above]).replace(/^Větev zarovnej.*/,'')
    if(kind==='empty')add(line,'Pod hlavičku odsaď příkaz o čtyři mezery. Prázdné tělo vyplň příkazem pass.')
    // The body below a broken header is fine, only the header needs a repair.
    else if(kind==='extra' && cause)add(above,cause)
    else if(kind==='extra' && !/^\s*(elif|else|except|finally)\b/.test(rows[above]||''))
      add(line,(rows[above]?.search(/\S/)||0)>0?'Řádek je odsazený navíc. Zarovnej ho s řádkem nad ním.':'Řádek je odsazený navíc. Vrať ho na začátek řádku.')
    else if(kind==='uneven')add(line,'Zarovnej řádek s příkazy ve stejném těle.')
    else if(kind==='odd' && !hints.some(h=>h.line===line+1))
      add(line,'Pro každou úroveň v blocích používej čtyři mezery místo tabulátoru nebo jiného počtu mezer.')
  }
  for(const i of errors) {
    const advice=syntaxAdvice(rows[i])
    if(!advice && i>0 && syntaxAdvice(rows[i-1]))add(i-1,syntaxAdvice(rows[i-1]))
    else add(i,advice||general)
  }
  // Mistakes that the editor's more tolerant parser does not report.
  rows.forEach((row,i)=>{
    const advice=syntaxAdvice(row)
    if(!errors.has(i) && !quoted.has(i) && /^(Celé číslo|Vlevo od|Za slovo|Slovo \w+ má|Použij rovné|Nerovnost)/.test(advice))add(i,advice)
  })
  // A branch without a partner is usually only a consequence of another mistake.
  const precise=hints.filter(h=>h.message!==general && !style.test(h.message))
  if(precise.some(h=>!h.message.startsWith('Větev zarovnej')))
    hints.splice(0,hints.length,...hints.filter(h=>!h.message.startsWith('Větev zarovnej')))
  return hints.some(h=>h.message!==general && !style.test(h.message)) ? hints.filter(h=>h.message!==general) : hints
}

export const withoutText=(s:string)=>s.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g,'""').split('#')[0]
export function codeWarnings(code:string) {
  const warnings:{line:number,text:string}[]=[]
  const rows=code.split('\n')
  const outer=new Set<string>()
  let local:Set<string>|undefined
  const functions=new Map<string,number>()
  rows.forEach((s,i)=>{
    const warn=(text:string)=>warnings.push({line:i+1,text:'Řádek '+(i+1)+' · '+text})
    if(!s.trim() || /^\s*#/.test(s))return
    if(/^\S/.test(s))local=undefined
    const fn=s.match(/^(?:async )?def (\w+)\(([^()]*)\):/)
    if(fn){
      local=new Set(fn[2].split(',').map(p=>p.split('=')[0].trim()))
      if(!/[=*:/]/.test(fn[2]))functions.set(fn[1],fn[2].trim()?local.size:0)
    }
    const global=s.match(/^\s+global (.+)/)
    if(global)global[1].split(',').forEach(p=>local?.add(p.trim()))
    const assignment=s.match(/^\s*(\w+)\s*([+\-*/]?=)(?!=)\s*(.*)/)
    if(assignment){
      const [,name,op,rhs]=assignment
      if(local && outer.has(name) && !local.has(name) && (op!=='='||new RegExp('\\b'+name+'\\b').test(rhs.replace(/".*?"|'.*?'|#.*/g,''))))
        warn('Pokud chceš měnit vnější proměnnou '+name+', přidej na začátek funkce blok „globální '+name+'“ (global '+name+').')
      if(local)local.add(name)
      else if(/^\S/.test(s))outer.add(name)
    }
    const loop=s.match(/^\s+for ([\w, ()]+) in /)
    if(loop && local)for(const name of loop[1].match(/\w+/g)||[])local.add(name)
    const text=withoutText(s)
    if(/(?<![.\w])input\s*\(/.test(text) && !/\bdef input\b/.test(code))
      warn('Příkaz input tu nemá kam přijmout odpověď. Zapiš hodnotu do proměnné, například jmeno = "Eva", nebo použij tlačítko.')
    const gp=s.match(/\bPin\(\s*["']GP(\d+)["']/)
    if(gp)warn('Pro vývod použij samotné číslo, tedy Pin('+gp[1]+'). Zapojení ho pak pozná.')
    if(assignment && assignment[2]==='=' && /^-?\d+,\d+\s*(#.*)?$/.test(assignment[3]) || /\bsleep(?:_ms|_us)?\(\s*\d+,\d+\s*\)/.test(s))
      warn('Pro desetinné číslo použij tečku, například 0.5.')
    if(assignment && assignment[2]==='=' && /^(print|list|str|int|float|dict|input|range|len|min|max|sum|sleep|sleep_ms|Pin|PWM|ADC)$/.test(assignment[1]))
      warn('Název '+assignment[1]+' už v Pythonu něco znamená. Zvol pro proměnnou jiné jméno.')
    if(/^\s*\w+\.(on|off|toggle|sort|pop|clear|deinit)\s*(#.*)?$/.test(s))
      warn('Bez závorek se příkaz neprovede. Napiš '+s.split('#')[0].trim()+'().')
    if(/^\s*\w+\s*==/.test(s))warn('Výsledek porovnání se zahodí. Pro uložení použij =, pro rozhodnutí if.')
    const call=s.match(/^\s*(\w+)\(([^()'"\[\]{}=*:]*?)\)\s*$/)
    if(call && functions.has(call[1]) && functions.get(call[1])!==call[2].split(',').filter(v=>v.trim()).length)
      warn('Funkce '+call[1]+' očekává tento počet vstupů – '+functions.get(call[1])+'. Uprav volání podle definice.')
    if(/^\s*while True:\s*$/.test(s)){
      for(let j=i+1;j<rows.length;j++){
        if(!rows[j].trim()||/^\s*#/.test(rows[j]))continue
        if(rows[j].search(/\S/)<=s.search(/\S/))break
        if(/\b(?:break|return|raise|await)\b|\w+\s*\(/.test(rows[j]))return
      }
      warn('Smyčka běží bez přestávky. Přidej čekání nebo podmínku ukončení.')
    }
    if(/^from machine import /.test(s) && /\b(SPI|UART|Timer)\b/.test(s))
      warn('SPI, UART a Timer jsou dostupné jen na desce. Před simulací odstraň nepoužité importy.')
  })
  return warnings
}
