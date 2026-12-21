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
  const hints:string[]=[]
  if (/^(if|elif|while)\b/.test(s) && /(?<![=<>!:])=(?!=)/.test(s))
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
  if (/^(else|elif)\b/.test(s)) hints.push('Větev zarovnej s odpovídajícím if nebo jinou hlavičkou.')
  return hints.join(' ')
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
  let previous=-1
  const headers=new Set<number>()
  const errors=new Set<number>()
  const tree=parser.parse(code)
  function index(pos:number){
    let lo=0, hi=offsets.length-1
    while(lo+1<hi){const mid=(lo+hi)>>1; if(offsets[mid]<=pos)lo=mid;else hi=mid}
    return lo
  }
  tree.iterate({enter(n){
    const i=index(n.from)
    if(n.type.isError) errors.add(i)
    if(n.name==='Body' && /^:\s*(#.*)?$/.test(rows[i].slice(n.from-offsets[i]))) headers.add(i)
    if(n.name==='VariableName' && /[^\x00-\x7f]/.test(code.slice(n.from,n.to))){
      const name=code.slice(n.from,n.to)
      add(i,'Pro bloky zvol název bez diakritiky, například '+name.normalize('NFD').replace(/\p{M}/gu,'')+'.')
    }
    if(!n.name.endsWith('Statement') && !['FunctionDefinition','ClassDefinition','elif','else','except','finally'].includes(n.name))return
    const indent=rows[i].search(/\S/)
    if(indent<0 || offsets[i]+indent!==n.from || i===previous)return
    const before=previous<0?0:rows[previous].search(/\S/)
    if(headers.has(previous) && indent<=before)add(previous,'Pod hlavičku odsaď příkaz o čtyři mezery. Prázdné tělo vyplň příkazem pass.')
    else if(indent>before && !headers.has(previous) && !rows[i].startsWith('#') && (previous<0 || index(n.node.parent?.from??0)===0 && n.node.parent?.name==='Script'))
      add(i,'Řádek je odsazený navíc. Vrať ho na začátek řádku.')
    if(indent%4 || rows[i].slice(0,indent).includes('\t'))add(i,'Pro každou úroveň v blocích používej čtyři mezery místo tabulátoru nebo jiného počtu mezer.')
    previous=i
  }})
  if(headers.has(previous))add(previous,'Pod hlavičku odsaď příkaz o čtyři mezery. Prázdné tělo vyplň příkazem pass.')
  for(const i of errors) {
    const advice=syntaxAdvice(rows[i])
    if(!advice && i>0 && syntaxAdvice(rows[i-1]))add(i-1,syntaxAdvice(rows[i-1]))
    else add(i,advice||'Zkontroluj odsazení, závorky a dvojtečky na tomto i předchozím řádku.')
  }
  return hints
}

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
