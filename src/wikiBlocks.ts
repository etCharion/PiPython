import {wikiText} from './wikiText'
import * as B from 'blockly/core'
import {defs,render} from './python'
import {onCar} from './platform'
import {carById} from './picar'
import {activeTree} from './shelves'
import {blockWords} from './blockWords'
import {placesOf,wordKey,everyday,finds,palette,plain,searchKeywords,state,value,codeOf,type Index} from './values'
import {methods} from './sensors'
import {testCode} from './shapes'

const sampleNames:Index=new Map()
for(const [name,id,args] of [['teplota','set',[]],['dvakrat','def',['x']]] as const)
  sampleNames.set(name,{name,id,args:[...args],label:id==='def'?'funkce':'proměnná',color:id==='def'?'#7949a5':'#b95836'})

const args:Record<string,string[]>={
  sqrt:['25'],sorted:['[8, 2, 5]'],minus:['4'],min2:['5','8'],max2:['5','8'],clamp:['jas','0','100'],digits:['3.14','1'],
  index:['body','7'],pop:['body','0'],last:['body'],upper:['"ahoj"'],split:['"a,b"','","'],words:['"Dobrý den"'],formatted:['"Body {body}"'],
  abs:['-4'],sum:['[1, 2]'],len:['[5, 6]'],min:['[5, 6]'],max:['[5, 6]'],round:['2.7'],
  int:['"42"'],float:['"3.5"'],str:['42'],get:['barvy','"r"','0'],not:['True'],
  randint:['1','6'],uniform:['0','1'],ticks_diff:['zacatek'],binary:['2','3'],compare:['2','3'],
  list:['1','2'],tuple:['440','500'],dict:['"r"','1'],options:['["ano", "ne"]'],sequence:['barvy'],
  item:['ton','0'],dvakrat:['4']
}
const titles:Record<string,string>={
  led:'Výstup GP (LED, relé)',button:'Vstup GP (tlačítko, PIR)',adc:'Analogový vstup GP',
  pwm:'PWM na výstupu',on:'Zapni výstup',off:'Vypni výstup',toggle:'Přepni výstup',
  read:'Přečti digitální vstup',analog:'Přečti analogový vstup',device:'Zařízení na sběrnici I²C',
  ticks_us:'Čas v mikrosekundách',None:'Chybějící hodnota (None)',and:'A zároveň · nebo',
  set:'Přiřazení do proměnné',tuple:'N-tice',list:'Seznam',dict:'Slovník',
  for:'Pro každý prvek',range:'Pro číslo v rozsahu',try:'try · except · finally',
  if:'Pokud · jinak pokud · jinak',ms:'Čekej · ms nebo s',def:'Definuj funkci',
  item:'Položka podle indexu nebo klíče',compare:'Porovnání a logické spojky',
  binary:'Počítání se dvěma hodnotami',options:'Náhodně z možností',sequence:'Náhodně ze seznamu',
  value:'Stav digitálního vstupu',read_u16:'Analogové měření',ticks_ms:'Čas v ms',
  isconnected:'Je připojena',ifconfig:'IP adresa',symbol:'Hodnota proměnné',
  call:'Volání vlastní funkce',import:'Import z knihovny',not:'Negace',get:'Klíč a náhradní hodnota',
}
const variants:Record<string,string[]>={
  if:['elif','else'],try:['except','finally'],for:['pairs'],range:['rangeStep'],ms:['sec']
}

export const blockAliases:Record<string,string[]>={
  binary:['sečti','součet','výpočet'],formatted:['f-string','fstring'],value:['input','vstup','stisknuto'],read:['input'],
  led:['led','relé','rozsvítit'],on:['led','zapnout'],off:['led','zhasnout'],toggle:['led','přepnout'],
  ms:['pauza','čekat','čekej','počkat','počkej','delay','zpoždění','prodleva','sleep','sleep_ms'],
  print:['výpis','vypsat','vypiš','napiš','terminál'],set:['proměnná','přiřazení','uložit'],def:['funkce'],
  if:['else','elif','když','rozhodni','jinak','podmínka'],range:['opakování','opakovat','opakuj','cyklus','smyčka'],
  forever:['opakovat','donekonečna','nekonečná smyčka'],tuple:['dvojice','ntice','n-tice'],list:['pole','seznam'],
  pwm:['jas','stmívání'],button:['tlačítko','stisk','PULL_UP','PULL_DOWN'],randint:['náhoda','kostka','random'],adc:['potenciometr','měření','změření'],
}
export const normalize=plain
// 0 the title itself, 1 its beginning, 2 a word in it, 3 another name, 4 only a mention in the text.
export function relevance(query:string,title:string,names='',text=''){
  const q=normalize(query),t=normalize(title),terms=q.split(/\s+/)
  if(t===q)return 0
  if(finds(t,terms))return t.startsWith(q)?1:2
  if(finds(t+' '+normalize(names),terms))return 3
  return finds([t,normalize(names),normalize(text)].join(' '),terms)?4:9
}
export function searchBlocks(entries:WikiEntry[],query:string) {
  const q=normalize(query)
  if(!q)return entries
  return entries.map(e=>({e,rank:entryRank(e,q)})).filter(x=>x.rank<9).sort((a,b)=>a.rank-b.rank).map(x=>x.e)
}
export function entryRank(e:WikiEntry,query:string){
  if(query==='led'){
    const i=['led','on','off','toggle'].indexOf(e.id)
    if(i>=0)return i/4
  }
  if([...blockAliases[e.id]||[],...everyday[e.id]||[]].some(a=>normalize(a)===query))return e.textKey==='and'?.95:.9
  return relevance(query,e.title,[e.id,blockAliases[e.id]?.join(' '),defs[e.id]?.pattern,searchKeywords[e.id],...everyday[e.id]||[],e.group].join(' '),e.search+' '+wikiText(e.textKey))
}
// Take each distinct block from the actual flyout, including expressions without a Python definition.
export function wikiBlocks(){
  const entries=new Map<string,WikiEntry>()
  for(const item of activeTree().flatMap(({name})=>palette(name,'',sampleNames))){
    if(!item.type)continue
    const expr=item.type==='pi_value'
    const shape=item.extraState
    const op=expr?shape.op:''
    const name=expr?shape.name:''
    const id:string=!expr?item.type.slice(3):op==='binary'?(shape.check==='Boolean'?'compare':'binary'):
      ['symbol','item','call'].includes(op)?op:op==='choice'?'choice':name
    const output=expr&&shape.output!==false
    const wifi=id==='import'&&item.fields.f0==='wifi_config'
    const key=[item.type,op,name,output,wifi].join('/')
    if(entries.has(key))continue
    const group=placesOf(item,item.raw)[0].path
    const d=!expr?defs[id]:undefined
    const fields=wifi?['wifi_config','SSID, PASSWORD']:id==='wifi_connect'?['wifi','SSID','PASSWORD']:d?.defaults
    const input=name==='and'?['True','False']:args[name]||args[id]||[]
    const method=methods[name]
    const target=method?defs[method.type].defaults[0]:({value:'tlacitko',read_u16:'potenciometr'}[name]||'wifi')
    const data=d?state(id,fields!):op==='method'?value({...shape,args:[target]}):
      op==='car'?item:op==='collection'?value({...shape,args:input.map(()=>'')},input):value(shape,input)
    const label=op==='car'?carById[name].title.replaceAll('@','…'):wifi?'Import nastavení Wi-Fi':titles[name]||titles[id]||method?.label||
      (d?d.title.replaceAll('@','…'):shape.args.join(' ')||name)
    const clean=label.replace(/^…\s*(?:=\s*)?/,'').trim()||name||id
    const title=clean.charAt(0).toUpperCase()+clean.slice(1)+(op==='collection'||op==='call'||id==='tuple'||id==='list'||id==='dict'?(output?' · hodnota':' · příkaz'):expr&&op==='method'?' · hodnota':'')
    const related=variants[id]||[]
    const search=[blockWords[wordKey(item)],name,id,blockAliases[id]?.join(' '),d?.pattern,d?.help,method?.help,d&&render(d,fields),...related,shape?.args?.join(' '),
      id==='tuple'?'dvojice trojice tuple':'',id==='compare'?'== != > < >= <= and or in not in je v není v':'',
      id==='binary'?'+ - * / // % **':'',id==='ms'?'sleep sekundy':''].join(' ')
    entries.set(key,{key,id,title,data,group,output,search,related,help:d?.help||method?.help||(op==='car'?carById[name].help:''),
      textKey:op==='collection'||op==='call'&&output?id+'Value':name==='and'||name==='options'?name:wifi?'wifi_config':method?'sense_'+name:id})
  }
  return [...entries.values()]
}

export type WikiEntry={
  key:string,id:string,title:string,data:B.serialization.blocks.State,group:string,output:boolean,
  search:string,related:string[],help:string,textKey:string
}

export function previewCode(b:B.Block){
  let code=codeOf(b)
  if(b.outputConnection)return 'print('+code+')'
  if(b.getInput('body'))code+='\n    pass'
  const form=(b as any).form
  for(let i=1;i<form?.terms.length;i++){
    code+='\nelif '+testCode(b,i,k=>codeOf(b.getInputTargetBlock(k)))+':\n    pass'
  }
  for(const branch of ['else','except','finally'])
    if(b.getInput(branch+'Body'))code+='\n'+branch+':\n    pass'
  return code
}
