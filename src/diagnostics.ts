import { parser } from '@lezer/python'
import { onCar } from './platform'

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

const starters=['for','while','if','elif','else','def','class','return','import','from','with','try','except','finally','global']
const keywords=new Set([...starters,'and','or','not','in','is','lambda','pass','break','continue','as','del','assert','raise','yield','nonlocal','async','await','match','case','print','True','False','None'])
const czech:Record<string,string>={pokud:'if',jestli:'if',jestlize:'if',kdyz:'if',jinak:'else',dokud:'while',zkus:'try',pro:'for',define:'def',nakonec:'finally',vrat:'return'}
// One swapped, missing, extra or different letter.
function slip(a:string,b:string){
  if(Math.abs(a.length-b.length)>1||a===b)return false
  let i=0,j=0
  while(i<a.length&&i<b.length&&a[i]===b[i])i++
  while(j<Math.min(a.length,b.length)-i&&a.at(-1-j)===b.at(-1-j))j++
  const x=a.slice(i,a.length-j),y=b.slice(i,b.length-j)
  return x.length<2&&y.length<2||x.length===2&&x[0]===y[1]&&x[1]===y[0]
}
// The word that opens a compound statement or stands before another word.
function misspelled(s:string){
  const first=s.match(/^\p{L}+/u)?.[0]
  if(!first||keywords.has(first)||!/^\p{L}+(\s*:$|\s+[\p{L}\d_"(\[])/u.test(s))return ''
  const plain=first.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
  const colon=/:$/.test(s), assigned=/^\p{L}+\s+\w+\s*=(?!=)/u.test(s)
  if(czech[plain]&&!assigned)return plain==='jinak'&&/^\S+\s+(pokud|kdyz|když|jestli)/i.test(s)?'elif':czech[plain]
  if(assigned)return ''
  const near=starters.filter(k=>slip(plain,k)&&(plain.length>2||colon))
  if(/\sin\s/.test(s)&&near.includes('for'))return 'for'
  if(/^\S+\s*:$/.test(s))return near.find(k=>/^(else|try|finally|except)$/.test(k))||''
  return near.find(k=>!/^(else|try|finally)$/.test(k))||''
}
export function syntaxAdvice(source:string) {
  const s=withoutText(source).trim()
  // One precise hint teaches more than several symptoms of the same typo.
  if (/[„“”‚‘’]/.test(s)) return 'Použij rovné uvozovky, například "ahoj".'
  if (/^(\/\/|\/\*)/.test(s)) return 'Komentář začni znakem #.'
  if (/\/\/\s*(?:\p{L}+(?:\s+\p{L}+)+|\p{L}*[^\x00-\x7f]\p{L}*)\s*$/u.test(s) && !/\/\/.*\b(if|else|and|or|not|in|is|for)\b/.test(s)) return 'Poznámka začíná znakem #, ne //.'
  if (/^(if|elif|else|while|for|def|try|except|finally)\b.*:\s*:$/.test(s)) return 'Na konci je dvojtečka dvakrát. Jednu odeber.'
  if (/[\w)\]]\.\.+(?=[A-Za-z_])/.test(s) && !/\d\.\.+/.test(s)) return 'Mezi jménem a příkazem patří jediná tečka, například led.on().'
  if (/""(?!(?:and|or|not|in|is|if|else|for)\b)\p{L}[\p{L}\d ]*""/u.test(s)) return 'Uvozovky uvnitř textu ho předčasně ukončily. Uvnitř použij apostrofy, například "Řekl \'ahoj\'".'
  const holes=[...source.split(/\s#/)[0].matchAll(/(?<!\w)[fF]("[^"]*"|'[^']*')/g)].map(m=>m[1].replace(/\{\{|\}\}/g,'')).find(t=>t.split('{').length!==t.split('}').length)
  if (holes) return holes.split('{').length>holes.split('}').length ? 'V textu uzavři složenou závorku, například f"{x}".' : 'V textu chybí otevírací složená závorka, například f"{x}".'
  const bareEnd=s.match(/^(?:if|elif|while)\b.*?(==|!=|[<>]=?|\b(?:and|or|not|in))\s*:$/)
  if (bareEnd) return 'Za '+bareEnd[1]+' ještě chybí hodnota.'
  if (/['"]/.test(s.replaceAll('""','')))
    return /^[^"]*'[^'"]*[\p{L}]'\p{L}[^"]*$/u.test(source)?'Apostrof text předčasně ukončil. Celý text dej do dvojitých uvozovek, například "It\'s OK".':'Ukonči text stejnou uvozovkou, jakou začíná.'
  if (/^(form|fron|fom|frm|rfom)\s+\w+\s+import\b/.test(s)) return 'První slovo oprav na from.'
  const dotted=s.match(/^import\s+(machine|time|random|math|network|tm1637)\.(\w+)$/)
  if (dotted) return 'Část knihovny načti zápisem from '+dotted[1]+' import '+dotted[2]+'.'
  const bare=s.match(/^import\s+from\s+(\w+)\s+(?:import\s+)?(\w+)$/)||s.match(/^from\s+(\w+)\s+(?!import\b)(\w+)$/)
  if (bare) return 'Napiš from '+bare[1]+' import '+bare[2]+'.'
  if (/^from\s+\w+\s+import$/.test(s)) return 'Za import doplň jméno, například from machine import Pin.'
  const called=s.match(/^(from\s+\w+\s+import\s+\w+)\s*\(/)
  if (called) return 'V importu napiš jméno bez závorek, tedy '+called[1]+'.'
  const swapped=s.match(/^import\s+(\w+(?:\s*,\s*\w+)*)\s+from\s+(\w+)$/)
  if (swapped){
    const known=/^(machine|time|random|math|network|tm1637|asyncio|os|sys|json)$/
    const ordered=known.test(swapped[1])&&!known.test(swapped[2])
    return 'Části importu jsou prohozené. Napiš from '+swapped[ordered?1:2]+' import '+swapped[ordered?2:1]+'.'
  }
  if (/^from\s+\w+\s+import\s+(?!.*\bas\b).*\w\s+\w/.test(s)) return 'Jména v importu odděl čárkou, například from machine import Pin, PWM.'
  const reserved=s.match(/^(for|if|elif|else|while|in|is|and|or|not|class|def|return|from|import|pass|break|continue|lambda|global|try|except|finally|with|as|del|True|False|None)\s*=(?!=)/)
  if (reserved) return 'Slovo '+reserved[1]+' má v Pythonu vlastní význam. Zvol pro proměnnou jiné jméno.'
  if (/^(function|func|fun|funkce|fn)\s+\w+/.test(s)) return 'Funkci začni slovem def, například def '+(s.match(/^\w+\s+(\w+)/)![1])+'():'
  if (/^(repeat|loop|opakuj)\b\s*\(?\s*(\w+)?\s*\)?\s*:?$/.test(s)) return 'Pro opakování použij for, například for i in range('+(s.match(/\d+/)?.[0]||'5')+'):'
  const typed=s.match(/^(int|float|str|string|String|var|let|const|bool|boolean|char|double)\s+([A-Za-z_]\w*)\s*=(?!=)/)
  if (typed) return 'Typ se před jméno nepíše. Stačí '+typed[2]+' = '+(source.split('#')[0].split('=').slice(1).join('=').trim()||'5')+'.'
  const sign=s.match(/[×÷–—≥≤≠·]/)?.[0]
  if (sign) return 'Znak '+sign+' Python nezná. Použij '+({'×':'*','·':'*','÷':'/','–':'-','—':'-','≥':'>=','≤':'<=','≠':'!='} as Record<string,string>)[sign]+'.'
  if (/=!(?!=)/.test(s)) return 'Nerovnost zapiš znaménkem !=.'
  if (/===/.test(s)) return 'Rovnost porovnej pomocí ==.'
  const walrus=s.match(/^(\w+)\s*:=\s*(.*)/)
  if (walrus) return 'Hodnotu ulož znaménkem =, tedy '+walrus[1]+' = '+source.split(':=')[1].split('#')[0].trim()+'.'
  if (/^""\s*=(?!=)/.test(s)) return 'Vlevo od = patří jméno bez uvozovek, vpravo hodnota, například x = 5.'
  if (/^\w+\?\s*=(?!=)/.test(s)) return 'Název smí obsahovat jen písmena, číslice a podtržítko.'
  if (/^for\s*\(.*;/.test(s)) return 'Pro počet opakování použij range, například for i in range(5):'
  if (/€/.test(s)) return 'Znak € patří jen do textu v uvozovkách.'
  if (/(?<![\w.])\d+\s*%$/.test(s)) return 'Procenta zapiš jen číslem, například '+s.match(/(\d+)\s*%$/)![1]+'.'
  if (/;\s*;/.test(s)) return 'Středníky odeber. Příkaz končí koncem řádku.'
  if (/[\[{(][^\])}]*;/.test(s)) return 'Položky odděl čárkou, ne středníkem.'
  if (/,\s*,/.test(s)) return 'Odeber čárku navíc.'
  if (/\{(?:[^}]*,)?\s*(?:""|\w+)\s*=(?!=)/.test(s)) return 'Ve slovníku odděl klíč a hodnotu dvojtečkou, například {"a": 1}.'
  if (/^(break|continue|pass)\s*\(/.test(s)) return 'Za '+s.match(/^\w+/)![0]+' závorky nepatří.'
  if (/^def\s+\d/.test(s)) return 'Název funkce nesmí začínat číslicí.'
  const named=s.match(/^def\s+(\w+)\s+(\w+)\s*\(/)
  if (named) return 'Název nesmí obsahovat mezeru. Použij podtržítko, například def '+named[1]+'_'+named[2]+'():'
  if (/^(if|elif|while)\b.*\sthen\b/.test(s)) return 'Slovo then Python nemá. Za podmínkou stačí dvojtečka.'
  const span=s.match(/(?<![\w.])(\d+)\s*\.{2,3}\s*(\d+)/)
  if (span) return 'Rozsah čísel zapiš pomocí range, například range('+span[1]+', '+(+span[2]+1)+').'
  if (/(?<![\w.])\d+\.\d+\.\d/.test(s)) return 'Číslo smí mít jen jednu desetinnou tečku.'
  const unit=s.match(/(?<![\w.])(\d+(?:\.\d+)?)(?!0?[xXbBoO][\da-fA-F]|[eE][+-]?\d|[jJ]\b)([A-Za-z_]\w*)(?!\w*\s*=(?!=))/)
  if (unit && !/^0[xXbBoO]/.test(unit[0]) && !/^(cm|mm|dm|m|km|s|ms|us|V|mV|A|mA|Hz|kHz|MHz|kg|g|C|st|px|h|min|kc|let|krat)$/i.test(unit[2]))
    return 'Násobení zapiš znaménkem *, tedy '+unit[1]+' * '+unit[2]+'.'
  if (unit && !/^0[xXbBoO]/.test(unit[0])) return 'Číslo napiš bez písmen a jednotek, tedy '+unit[1]+'.'
  if (/^print\s*=(?!=)/.test(s)) return 'Název print už v Pythonu něco znamená. Zvol pro proměnnou jiné jméno.'
  const dashed=s.match(/^([A-Za-z_]\w*)((?:-[A-Za-z_]\w*)+)\s*=(?!=)/)
  if (dashed) return 'Název nesmí obsahovat pomlčku. Použij podtržítko, například '+(dashed[1]+dashed[2]).replaceAll('-','_')+'.'
  const turned=s.match(/^(\w+\s*[+*\/%-]\s*\w+)\s*=(?!=)\s*([A-Za-z_]\w*)?/)
  if (turned) return 'Vlevo od = patří jméno, vpravo výpočet, například '+(turned[2]||'x')+' = '+turned[1]+'.'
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
  if (/^else\s+(?!if\b)[\w.]+\s*(\(|=(?!=))/.test(s)) return 'Za else přidej dvojtečku a příkaz napiš odsazený na další řádek.'
  if (/^else\s+(?!if\b)[^:\s]/.test(s)) return 'Větev else podmínku nemá. Pro další podmínku použij elif.'
  if (/^(if|elif|while)\b.*\s(je|větší|menší|rovno|rovná|než|equals|equal|is equal)\s/.test(s)) return 'Pro porovnání použij znaménko, například x > 5 nebo x == 5.'
  if (/\b(and|or)\s*(==|!=|<|>)/.test(s)) return 'Proměnnou napiš v každé části podmínky, například x > 3 and x < 10.'
  const call=!/^(from|import)\b/.test(s)&&s.match(/(?<![.\w])(range|sleep|sleep_ms|sleep_us|len|int|str|float|round|abs|randint)\s+(?!(?:in|is|and|or|not|if|else|for)\b)[\w"]/)
  if (call) return 'Hodnotu pro '+call[1]+' napiš do závorek, například '+call[1]+(call[1]==='randint'?'(1, 6).':'(5).')
  if (/^print\s+[^(=.,\s]/.test(s)) return 'Vypisovaná hodnota patří do závorek, například print("Ahoj").'
  if (/^(else\s+if|elseif|elsif)\b/i.test(s)) return 'Další podmínku začni slovem elif, například elif x == 2:'
  const upper=s.match(/^(If|Elif|Else|While|For|Def|Import|From|Return|Try|Except|IF|ELIF|ELSE|WHILE|FOR)\b(?!\s*[=(.])/)
  if (upper) return 'Slovo '+upper[1].toLowerCase()+' piš malými písmeny.'
  const word=s.match(/[\w)\]"]\s+(AND|OR|NOT|And|Or)\s+[\w("]/)?.[1]||s.match(/^(?:if|elif|while)\s+(NOT|Not)\s/)?.[1]
  if (word) return 'Slovo '+word.toLowerCase()+' piš malými písmeny.'
  const gap=s.match(/^(\w+)\s+(\w+)\s*\(/)
  if (gap && !keywords.has(gap[1]) && /^(on|off|toggle|value|freq|duty_u16|read_u16|append|show|number)$/.test(gap[2])) return 'Mezi '+gap[1]+' a '+gap[2]+' chybí tečka, tedy '+gap[1]+'.'+gap[2]+'().'
  if (/^\w+\s+[\w"]/.test(s) && slip(s.match(/^\w+/)![0].toLowerCase(),'print')) return 'Myslíš print? Hodnotu napiš do závorek, například print("Ahoj").'
  const intended=misspelled(s)
  if (intended) return 'Myslíš '+intended+'? Slovo '+s.match(/^\p{L}+/u)![0]+' Python na začátku řádku nezná.'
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
  if (balanced && /:$/.test(s) && !/^(if|elif|else|while|for|def|class|try|except|finally|with|async|match|case)\b/.test(s)) {
    if (/^[\w.()\[\]"]+\s*(==|!=|[<>]=?)/.test(s)) return 'Před podmínku doplň slovo if, například if '+s
    if (/^\p{L}+(\s+[\p{L}\d_"]|\s*:$)/u.test(s)) return 'Slovo '+s.match(/^\p{L}+/u)![0]+' hlavičku začínat nemůže. Vyber if, while, for nebo def.'
    return 'Dvojtečka patří jen na konec hlavičky, například if nebo while. Tady ji odeber.'
  }
  const tail=balanced&&s.match(/(\*\*|\/\/|[+\-*\/%=<>]|\b(?:and|or|not|in))$/)
  if (tail) return 'Za '+tail[1]+' ještě chybí hodnota.'
  const hollow=s.match(/(\+|-|\*|\/|%|==|<|>|\b(?:and|or|not))\s*[)\]}]/)
  if (hollow && !/^def\b/.test(s)) return 'Za '+hollow[1]+' ještě chybí hodnota.'
  if (/[\w)\]"]\s+x\s+[\w(]/.test(s) && !/\b(for|in|if|and|or|not|else|is|lambda|import|as|return|print|del|global|assert)\s+x\b/.test(s)) return 'Násobení zapiš znaménkem *.'
  // Two values side by side inside brackets need a comma, or quotes for a sentence.
  const inside:string[]=[]
  let start=0
  for(const m of s.matchAll(/[([{]|[)\]}]|(?:""|[\p{L}_][\p{L}\d_.]*|\d[\w.]*)/gu)){
    if('([{'.includes(m[0])){inside.push(m[0]);start=m.index!;continue}
    if(')]}'.includes(m[0]))inside.pop()
    const next=s.slice(m.index!+m[0].length).match(/^\s+(""|[\p{L}_][\p{L}\d_]*|\d+)/u)?.[1]
    const word=/^(and|or|not|in|is|if|else|for|lambda|await|async|as|from|import|yield)$/
    if(!inside.length||!next||word.test(m[0])||word.test(next)||m[0]==='""'&&next==='""')continue
    if(/^print\(/.test(s)&&!s.includes('""')&&/^\p{L}/u.test(m[0])&&/^\p{L}/u.test(next))return 'Text napiš do uvozovek, například print("Ahoj").'
    if(inside.at(-1)==='{'&&!s.slice(Math.max(start,s.lastIndexOf(',',m.index)),m.index).includes(':'))return 'Mezi klíčem a hodnotou chybí dvojtečka, například {"a": 1}.'
    return 'Mezi hodnotami chybí čárka.'
  }
  let depth=0
  for(const m of s.matchAll(/([([{])|([)\]}])(?=\s*([A-Za-z_]\w*))|[)\]}]/g)){
    if(m[1])depth++
    else if(--depth===0&&m[3]&&!keywords.has(m[3])&&m[0]===')')return 'Každý příkaz patří na vlastní řádek.'
  }
  if(balanced&&/^\w+\s*=\s*[\w."]+\s+[\w."]+$/.test(s)&&!/=\s*(not|await|lambda|yield)\b|=\s*""\s*""$/.test(s))return 'Mezi hodnotami chybí znaménko nebo čárka.'
  const hints:string[]=[]
  if (/^(if|elif|while)\b/.test(s) && /(?<![=<>!:])=(?![=<>])/.test(s))
    hints.push('Porovnávej pomocí ==. Jedno = ukládá hodnotu.')
  if (/^(if|elif|else|while|for|(?:async )?def|try|except|finally|with)\b/.test(s) && !s.includes(':'))
    hints.push('Na konec hlavičky přidej dvojtečku :')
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

// Rows that only continue the row above, inside brackets, a text or after a backslash.
export function continued(code:string,tree=parser.parse(code)){
  const rows=code.split('\n'),joined=new Set<number>(),text=new Set<number>(),open:number[]=[]
  let row=0,end=rows[0].length
  const at=(pos:number)=>{
    while(pos>end&&row<rows.length-1)end+=rows[++row].length+1
    while(row>0&&pos<end-rows[row].length)end-=rows[row--].length+1
    return row
  }
  const mark=(from:number,to:number,set:Set<number>)=>{for(let i=from+1;i<=to;i++)set.add(i)}
  tree.iterate({enter(n){
    if(/^[([{]$/.test(n.name))open.push(at(n.from))
    else if(/^[)\]}]$/.test(n.name)&&open.length)mark(open.pop()!,at(n.from),joined)
    else if(n.name==='String'||n.name==='FormatString')mark(at(n.from),at(n.to),text)
  }})
  text.forEach(i=>joined.add(i))
  rows.forEach((s,i)=>{if(/\\\s*$/.test(s)&&!text.has(i+1)&&!s.includes('#')&&i+1<rows.length)joined.add(i+1)})
  return {joined,text}
}

export type Scope={name:string,from:number,to:number,names:Map<string,number>,outer:Set<string>}
// Names that each function creates on its own, with the first row of each.
export function scopes(code:string,tree=parser.parse(code)){
  const starts=[0]
  for(let i=code.indexOf('\n');i>=0;i=code.indexOf('\n',i+1))starts.push(i+1)
  const at=(pos:number)=>{
    let lo=0,hi=starts.length
    while(lo+1<hi){const mid=(lo+hi)>>1;if(starts[mid]<=pos)lo=mid;else hi=mid}
    return lo
  }
  type Node=ReturnType<typeof tree.topNode.getChild>
  const found:Scope[]=[],open:(Scope|null)[]=[],bound:{name:string,row:number}[]=[]
  function bind(node:Node){
    if(!node)return
    if(node.name==='VariableName'){
      const name=code.slice(node.from,node.to),scope=open.at(-1),row=at(node.from)
      bound.push({name,row})
      if(scope&&!scope.names.has(name))scope.names.set(name,row)
    }else if(['TupleExpression','ArrayExpression','ParenthesizedExpression'].includes(node.name))
      for(let c=node.firstChild;c;c=c.nextSibling)bind(c)
  }
  tree.iterate({enter(n){
    const node=n.node
    if(n.name==='FunctionDefinition'){
      bind(node.getChild('VariableName'))
      const scope:Scope={name:code.slice(node.getChild('VariableName')?.from??0,node.getChild('VariableName')?.to??0),
        from:at(node.from),to:at(node.from+code.slice(node.from,node.to).trimEnd().length),names:new Map(),outer:new Set()}
      found.push(scope)
      open.push(scope)
      let value=false
      for(let c=node.getChild('ParamList')?.firstChild;c;c=c.nextSibling){
        if(c.name==='AssignOp')value=true
        else if(c.name===',')value=false
        else if(!value)bind(c)
      }
    }else if(n.name==='ClassDefinition')open.push(null)
    else if(n.name==='LambdaExpression'||n.name.includes('Comprehension'))return false
    else if(n.name==='AssignStatement'){
      const last=node.getChildren('AssignOp').at(-1)
      for(let c=node.firstChild;c&&last&&c.from<last.from;c=c.nextSibling)bind(c)
    }else if(n.name==='UpdateStatement')bind(node.firstChild)
    else if(n.name==='ForStatement')for(let c=node.firstChild;c&&c.name!=='in';c=c.nextSibling)bind(c)
    else if(n.name==='TryStatement'||n.name==='WithStatement')
      for(let c=node.firstChild;c;c=c.nextSibling){if(c.name==='as')bind(c.nextSibling)}
    else if(n.name==='ScopeStatement')
      for(const c of node.getChildren('VariableName'))open.at(-1)?.outer.add(code.slice(c.from,c.to))
  },leave(n){if(n.name==='FunctionDefinition'||n.name==='ClassDefinition')open.pop()}})
  for(const scope of found)for(const name of scope.outer)scope.names.delete(name)
  return {found,bound,within:(row:number)=>found.filter(s=>s.from<row&&row<=s.to).at(-1)}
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

// True when a single row still contains a mistake.
function inspectable(row:string){
  let wrong=false
  parser.parse(row.trim()).iterate({enter(n){if(n.type.isError)wrong=true}})
  return wrong
}
// 5m is a number with a unit, unless the program has a variable m.
export function times(advice:string,row:string,code:string){
  if(!advice.startsWith('Číslo napiš bez písmen'))return advice
  const m=withoutText(row).match(/(?<![\w.])(\d+(?:\.\d+)?)([A-Za-z_]\w*)/)
  return m&&new RegExp('^\\s*'+m[2]+'\\s*=(?!=)|\\bfor\\s+'+m[2]+'\\b|\\bdef\\s+\\w+\\([^)]*\\b'+m[2]+'\\b','m').test(code)
    ?'Násobení zapiš znaménkem *, tedy '+m[1]+' * '+m[2]+'.':advice
}
type Hint={line:number,from:number,to:number,message:string}
export function syntaxHints(code:string) {
  const rows=code.split('\n'), offsets=[0], hints:Hint[]=[]
  rows.forEach(s=>offsets.push(offsets.at(-1)!+s.length+1))
  const add=(i:number,message:string)=>{
    const from=offsets[i]
    message=times(message,rows[i],code)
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
    if(n.name==='TryStatement' && code.startsWith('try',n.from) && !n.node.getChild('except') && !n.node.getChild('finally'))
      add(i,'K try patří větev except. Napiš ji pod tělo try a zarovnej ji s ním, například except Exception:')
    if(/^(String|FormatString)$/.test(n.name) && /^\w*("""|''')/.test(code.slice(n.from,n.from+5)))for(let j=i,end=index(n.to);j<=end&&end>i;j++)quoted.add(j)
    if(n.name==='ReturnStatement' || n.name==='BreakStatement' || n.name==='ContinueStatement'){
      let parent=n.node.parent
      const inside=n.name==='ReturnStatement'?['FunctionDefinition']:['WhileStatement','ForStatement']
      while(parent && !inside.includes(parent.name) && parent.name!=='FunctionDefinition')parent=parent.parent
      if(!parent || !inside.includes(parent.name))
        add(i,'Příkaz '+n.name.replace('Statement','').toLowerCase()+(n.name==='ReturnStatement'?' patří dovnitř funkce.':' patří dovnitř smyčky.'))
    }
    if(n.name==='VariableName' && !syntaxAdvice(rows[i]) && /[^\x00-\x7f]/.test(code.slice(n.from,n.to))){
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
    // A whole number may end with a dot, 5. is a valid spelling of 5.0.
    if(/\d\.(?![\w.])/.test(withoutText(rows[i])) && !syntaxAdvice(rows[i]) && !inspectable(rows[i].replace(/(\d)\.(?![\w.])/g,'$1.0').replace(/:\s*(#.*)?$/,': pass')))continue
    const advice=syntaxAdvice(rows[i])
    let above=i-1
    while(above>=0 && !rows[above].split('#')[0].trim())above--
    const cause=above<0||quoted.has(above)?'':syntaxAdvice(rows[above]).replace(/^Větev zarovnej.*/,'')
    // An open bracket or text above a branch is noticed only at the branch.
    // A bracket may stay open over several finished rows.
    let open=above
    if(!cause && !advice)for(let j=above-1,depth=Math.max(0,above);j>=0&&j>above-12;j--){
      const span=rows.slice(j,depth+1).map(withoutText).join(' ')
      if(/^Uzavři závorku/.test(syntaxAdvice(rows[j])) && (span.match(/[([{]/g)?.length||0)>(span.match(/[)\]}]/g)?.length||0)){open=j;break}
    }
    const width=(s='')=>s.search(/\S/)
    const same=rows.slice(0,i).reverse().find(row=>row.trim()&&width(row)<=width(rows[i])&&/^\s*(if|elif|else)\b/.test(row))
    if((!advice||advice.startsWith('Větev zarovnej')) && cause)add(above,cause)
    else if(/^\s*elif\b/.test(rows[i]) && advice.startsWith('Větev zarovnej') && same && width(same)===width(rows[i]) && /^\s*else\b/.test(same))
      add(i,'Větev elif patří před else. Větev else napiš jako poslední.')
    else if(open!==above)add(open,syntaxAdvice(rows[open]))
    else if(/^\s*(else|elif)\b/.test(rows[i]) && advice.startsWith('Větev zarovnej') && above>0 && width(rows[above])===width(rows[i]) && !/:\s*(#.*)?$/.test(rows[above])
      && rows.slice(0,above).some(row=>/^\s*(if|elif)\b/.test(row)&&width(row)===width(rows[i])))
      add(above,'Tento příkaz odděluje '+rows[i].trim().match(/^\w+/)![0]+' od podmínky. Odsaď ho do těla if, nebo ho přesuň až za celou podmínku.')
    else add(i,advice||general)
  }
  // Mistakes that the editor's more tolerant parser does not report.
  rows.forEach((row,i)=>{
    const advice=syntaxAdvice(row)
    if(!errors.has(i) && !quoted.has(i) && /^(Celé číslo|Vlevo od|Za slovo|Slovo \w+ má|Použij rovné|Nerovnost|Název |Část knihovny|Poznámka|V textu)/.test(advice))add(i,advice)
    else if(!quoted.has(i) && /^(Ukonči text|Apostrof)/.test(advice) && !/"""|'''|\\\s*$/.test(row) && !/\\\s*$/.test(rows[i-1]||''))add(i,advice)
  })
  // A branch without a partner is usually only a consequence of another mistake.
  const precise=hints.filter(h=>h.message!==general && !style.test(h.message))
  const follows=/^Větev zarovnej|^Příkaz \w+ patří dovnitř/
  if(precise.some(h=>!follows.test(h.message)))
    hints.splice(0,hints.length,...hints.filter(h=>!follows.test(h.message)))
  return hints.some(h=>h.message!==general && !style.test(h.message)) ? hints.filter(h=>h.message!==general) : hints
}

export const withoutText=(s:string)=>s.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g,'""').split('#')[0]
export function codeWarnings(code:string) {
  const warnings:{line:number,text:string}[]=[]
  const rows=code.split('\n')
  const outer=new Set<string>()
  const functions=new Map<string,number>()
  const tree=parser.parse(code)
  const {joined,text:quoted}=continued(code,tree)
  const {found,bound,within}=scopes(code,tree)
  const made=(type:string)=>new Set([...code.matchAll(new RegExp('^\\s*(\\w+)\\s*=\\s*(?:machine\\.)?'+type+'\\(([^#\\n]*)','gm'))].map(m=>m[1]))
  const pins=made('Pin'),analog=made('ADC')
  const listening=new Set([...code.matchAll(/^\s*(\w+)\s*=\s*(?:machine\.)?Pin\([^#\n]*Pin\.IN\b/gm)].map(m=>m[1]))
  // Every value that the variable receives is a quoted text.
  const textual=(name:string)=>{
    const set=[...code.matchAll(new RegExp('^\\s*'+name+'\\s*=(?!=)\\s*(.*)$','gm'))]
    return set.length>0 && set.length===bound.filter(b=>b.name===name).length && set.every(m=>/^("[^"]*"|'[^']*')\s*(#.*)?$/.test(m[1]))
  }
  const called=new Set(found.map(f=>f.name))
  rows.forEach((s,i)=>{
    const warn=(text:string)=>warnings.push({line:i+1,text:'Řádek '+(i+1)+' · '+text})
    if(!s.trim() || /^\s*#/.test(s) || quoted.has(i))return
    const text=withoutText(s)
    if(!onCar() && /(?<![.\w])input\s*\(/.test(text) && !/\bdef input\b/.test(code))
      warn('Příkaz input tu nemá kam přijmout odpověď. Zapiš hodnotu do proměnné, například jmeno = "Eva", nebo použij tlačítko.')
    // The rest looks at whole statements, not at their continuation.
    if(joined.has(i))return
    const local=within(i)
    const fn=s.match(/^(?:async )?def (\w+)\(([^()]*)\):/)
    if(fn){
      if(!/[=*:/]/.test(fn[2]))functions.set(fn[1],fn[2].split(',').filter(p=>p.trim()).length)
    }
    const assignment=s.match(/^\s*(\w+)\s*([+\-*/]?=)(?!=)\s*(.*)/)
    if(assignment){
      const [,name,op,rhs]=assignment
      if(local && outer.has(name) && local.names.get(name)===i && (op!=='='||new RegExp('\\b'+name+'\\b').test(rhs.replace(/".*?"|'.*?'|#.*/g,''))))
        warn('Pokud chceš měnit vnější proměnnou '+name+', přidej na začátek funkce blok „globální '+name+'“ (global '+name+').')
      if(/^\S/.test(s))outer.add(name)
    }
    const bare=text.match(/(?<![\w.])(\w+)\.(value|read_u16)\b(?!\s*\()/)
    if(bare && (bare[2]==='value'?pins:analog).has(bare[1])){
      const written=text.match(/^\s*\w+\.value\s*=(?!=)\s*(.+)/)
      warn(written?'Hodnotu napiš do závorek, tedy '+bare[1]+'.value('+written[1].trim()+').'
        :'Bez závorek se hodnota nepřečte. Napiš '+bare[1]+'.'+bare[2]+'().')
    }
    const held=text.match(/(?<![\w.])(\w+)\s*(?:==|!=|<=?|>=?)|^\s*(?:if|elif|while)\s+(?:not\s+)?(\w+)\s*:/)
    const part=held?.[1]||held?.[2]||''
    if((pins.has(part)||analog.has(part)) && !local?.names.has(part) && bound.filter(b=>b.name===part).length===1)
      warn('Proměnná '+part+' je celá součástka. Její hodnotu přečti pomocí '+part+(pins.has(part)?'.value().':'.read_u16().'))
    if(/\.(value|read_u16)\(\)\s*(==|!=)\s*["']/.test(s))warn('Hodnota ze vstupu je číslo. Napiš ji bez uvozovek, například == 0.')
    if(/\bPin\([^)]*["'](OUT|IN|PULL_UP|PULL_DOWN)["']/.test(s))
      warn('Nastavení vývodu piš bez uvozovek, tedy Pin.'+s.match(/["'](OUT|IN|PULL_UP|PULL_DOWN)["']/)![1]+'.')
    const noted=text.match(/^\s*([^\W\d]\w*)\s*:\s*([^\s=][^=]*)$/u)
    if(noted && !keywords.has(noted[1]) && !/^(int|str|float|bool|list|dict|tuple|set|object)\b/.test(noted[2]))
      warn('Dvojtečka hodnotu neuloží. Napiš '+noted[1]+' = '+s.split('#')[0].split(':').slice(1).join(':').trim()+'.')
    const emptied=text.match(/=\s*(\w+)\.(sort|append|reverse|extend|insert)\(/)
    if(assignment && emptied)warn('Příkaz '+emptied[2]+' mění seznam přímo a nic nevrací. Napiš ho bez přiřazení, tedy '+emptied[1]+'.'+emptied[2]+(/sort|reverse/.test(emptied[2])?'().':'(…).'))
    const plainText=[...s.split(/\s#/)[0].matchAll(/(?<![\w"'])("[^"]*"|'[^']*')(?!\s*\.format)/g)].flatMap(m=>[...m[1].matchAll(/\{(\w+)\}/g)].map(x=>x[1])).find(n=>bound.some(b=>b.name===n))
    if(plainText && !/\.format\(/.test(code))warn('Hodnota '+plainText+' se do textu nedoplní. Před uvozovky napiš f, například f"{'+plainText+'}".')
    const small=text.match(/(?<![\w.])(true|false|none)\b(?!\s*(=(?!=)|\())/)?.[1]
    if(small && !bound.some(b=>b.name===small))warn('Python rozlišuje velká a malá písmena. Napiš '+small[0].toUpperCase()+small.slice(1)+'.')
    const comma=text.match(/^\s*(\w+)\s*,\s*(on|off|toggle|value)\(/)
    if(comma)warn('Mezi '+comma[1]+' a '+comma[2]+' patří tečka, tedy '+comma[1]+'.'+comma[2]+'().')
    const lone=text.match(/^\s*(\w+)\s*$/)
    if(lone && called.has(lone[1]))warn('Bez závorek se funkce nespustí. Napiš '+lone[1]+'().')
    if(/(?:==|!=|<=?|>=?)\s*(?:""|\d+)\s+or\s+(?:""|\d+)\s*(?=:|\)|or\b|$)/.test(text))
      warn('Za or napiš celé porovnání, například x == 1 or x == 2.')
    const sign=text.match(/^\s*(\w+)\s*=(\+\s*|-\s+)(\S.*)/)
    if(sign)warn('Zápis ='+sign[2][0]+' jen uloží nové číslo. Pro změnu proměnné napiš '+sign[1]+' '+sign[2][0]+'= '+sign[3].trim()+'.')
    const guard=text.match(/^(\s*)while\s+([^()[\].]+):\s*$/)
    if(guard && !/\basync\b/.test(code)){
      const names=(guard[2].match(/[A-Za-z_]\w*/g)||[]).filter(n=>!/^(and|or|not|in|is|True|False|None)$/.test(n))
      let end=i+1
      while(end<rows.length&&(!rows[end].trim()||joined.has(end)||/^\s*#/.test(rows[end])||rows[end].search(/\S/)>guard[1].length))end++
      const body=rows.slice(i+1,end).map(withoutText).join('\n')
      const changed=names.some(n=>bound.some(b=>b.name===n&&b.row>i&&b.row<end)||found.some(f=>f.outer.has(n))||new RegExp('\\b'+n+'\\s*[.\\[]').test(body))
      const known=names.some(n=>bound.some(b=>b.name===n))
      // while running: with running = True is a deliberate endless loop.
      const endless=names.length===1&&guard[2].trim()===names[0]&&new RegExp('^\\s*'+names[0]+'\\s*=\\s*(True|1)\\s*$','m').test(code)
      if(known&&!endless&&!changed&&!/\b(break|return|raise)\b/.test(body))
        warn('Ve smyčce se nemění '+names[0]+', proto sama neskončí. Změnu '+names[0]+' odsaď do těla smyčky.')
    }
    const gp=s.match(/\bPin\(\s*["']GP(\d+)["']/)
    if(/\bPin\(\s*["']\d+["']/.test(s))warn('Číslo vývodu piš bez uvozovek, například Pin(15).')
    const silent=text.match(/^\s*(\w+)\s*=\s*(?:machine\.)?Pin\(\s*\w+\s*\)\s*$/)
    if(!onCar() && silent && new RegExp('\\b'+silent[1]+'\\.(on|off|toggle|high|low|value\\([^)]+)\\b').test(code) && !new RegExp('\\b'+silent[1]+'\\.init\\(').test(code))
      warn('Vývod nemá nastavený směr a nic nerozsvítí. Doplň Pin.OUT, například Pin(15, Pin.OUT).')
    if(gp)warn('Pro vývod použij samotné číslo, tedy Pin('+gp[1]+'). Zapojení ho pak pozná.')
    if(assignment && assignment[2]==='=' && /^-?\d+,\d+\s*(#.*)?$/.test(assignment[3]) || /\bsleep(?:_ms|_us)?\(\s*\d+,\d+\s*\)/.test(s))
      warn('Pro desetinné číslo použij tečku, například 0.5.')
    if(assignment && assignment[2]==='=' && /^(list|str|int|float|dict|input|range|len|min|max|sum|sleep|sleep_ms|Pin|PWM|ADC)$/.test(assignment[1]))
      warn('Název '+assignment[1]+' už v Pythonu něco znamená. Zvol pro proměnnou jiné jméno.')
    if(/^\s*\w+\.(on|off|toggle|sort|pop|clear|deinit)\s*;?\s*(#.*)?$/.test(s))
      warn('Bez závorek se příkaz neprovede. Napiš '+s.split(/[#;]/)[0].trim()+'().')
    const turned=text.match(/\bPin\(\s*(Pin\.\w+)\s*,\s*(\w+)\s*\)/)
    if(turned)warn('Nejdřív patří číslo vývodu, potom směr, tedy Pin('+turned[2]+', '+turned[1]+').')
    const driven=text.match(/^\s*(\w+)\.(on|off|toggle)\(\)/)
    if(driven && listening.has(driven[1]) && bound.filter(b=>b.name===driven[1]).length===1)
      warn('V proměnné '+driven[1]+' je vstup, příkaz '+driven[2]+' na něm nic nerozsvítí. Pro LED nastav Pin.OUT.')
    const spelled=s.match(/^\s*(\w+)\.value\(\s*["']/)
    if(spelled && pins.has(spelled[1]))warn('Stav vývodu piš číslem, tedy '+spelled[1]+'.value(1) nebo '+spelled[1]+'.value(0).')
    const power=text.match(/(\w+)\s*\^\s*([23])(?![\w.])/)
    if(power)warn('Mocninu zapiš dvěma hvězdičkami, tedy '+power[1]+' ** '+power[2]+'.')
    const equal=text.match(/(?<![\w.)\]])([A-Za-z_]\w*)\s*(==|!=)\s*-?\d+(?![\w.])/)
    if(equal && textual(equal[1]))warn('V proměnné '+equal[1]+' je text, číslu se nikdy nerovná. Odeber u ní uvozovky, nebo ji převeď pomocí int('+equal[1]+').')
    if(/^\s*\w+\s*==/.test(s) && !/:\s*$/.test(text))warn('Výsledek porovnání se zahodí. Pro uložení použij =, pro rozhodnutí if.')
    const call=s.match(/^\s*(\w+)\(([^()'"\[\]{}=*:]*?)\)\s*$/)
    if(call && functions.has(call[1]) && functions.get(call[1])!==call[2].split(',').filter(v=>v.trim()).length)
      warn('Funkce '+call[1]+' očekává tento počet vstupů – '+functions.get(call[1])+'. Uprav volání podle definice.')
    if(/^\s*while (True|1)\s*:\s*$/.test(text)){
      const depth=s.search(/\S/)
      let next=i+1
      while(next<rows.length&&(!rows[next].trim()||joined.has(next)||/^\s*#/.test(rows[next])||rows[next].search(/\S/)>depth))next++
      if(next<rows.length&&rows[next].search(/\S/)===depth&&!/^\s*(else|elif|except|finally)\b/.test(rows[next])&&
        !/\b(break|return|raise|exit)\b/.test(rows.slice(i+1,next).map(withoutText).join('\n')))
        warnings.push({line:next+1,text:'Řádek '+(next+1)+' · Sem se program nedostane, smyčka na řádku '+(i+1)+' nikdy neskončí. Příkaz odsaď do smyčky nebo přesuň nad ni.'})
    }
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
