import type React from 'react'
import type {Lesson} from './lesson'

type Node={line:number,text:string[],step:number,children:Node[],branches:Node[]}
const clause=/^(elif |else:|except\b|finally:)/
const definition=/^(async )?def /
const loop=/^(while|for) /
const control=/^(if |elif |else:|while |for |try:|except\b|finally:|break$|continue$|return\b|(?:async )?def )/

// Examples use a single statement per line. Keep each clause with its header.
export function logicTree(lines:string[],program:{end:number}[]){
  const root:Node[]=[]
  const stack=[root]
  lines.forEach((s,i)=>{
    const text=s.trim()
    if(!text)return
    const depth=s.search(/\S/)/4
    const step=program.findIndex(c=>i+1<=c.end)
    const siblings=stack[depth],last=siblings.at(-1)
    if(last&&last.step===step&&!control.test(text)&&!control.test(last.text[0])){
      last.text.push(text)
      return
    }
    const node:Node={line:i+1,text:[text],step,children:[],branches:[]}
    if(last&&clause.test(text)){
      let parent=last
      while(parent.branches.at(-1)?.text[0].startsWith('elif '))parent=parent.branches.at(-1)!
      parent.branches.push(node)
    }
    else siblings.push(node)
    stack[depth+1]=node.children
  })
  return root
}

// Read a simple test aloud. Anything else keeps a general question above its code.
export function question(header:string,code:string){
  const test=header.replace(/^(if|elif|while) /,'').replace(/:$/,'').trim()
  const button=test.match(/^(\w+)\.value\(\) == ([01])$/)
  if(button){
    const pin=code.match(new RegExp('^'+button[1]+' = Pin\\(.*PULL_(UP|DOWN)','m'))
    if(pin)return 'Je '+button[1]+((pin[1]==='UP')===(button[2]==='0')?' stisknuté?':' uvolněné?')
  }
  const wifi=test.match(/^(\w+)\.isconnected\(\)( == False)?$/)
  if(wifi)return wifi[2]?'Čeká se ještě na připojení?':'Je '+wifi[1]+' připojená?'
  const simple=test.match(/^([A-Za-z_]\w*) (==|!=|>=|<=|>|<) (-?[\w.]+)$/)
  if(simple){
    const [,name,op,value]=simple
    return 'Je '+name+({'==':' rovno ','!=':' jiné než ','>=':' aspoň ','<=':' nejvýš ','>':' větší než ','<':' menší než '} as Record<string,string>)[op]+value+'?'
  }
  if(/^[A-Za-z_]\w*$/.test(test)&&test!=='True')return 'Má '+test+' nějakou hodnotu?'
  return 'Platí podmínka?'
}
// Neighbouring decisions that differ only in numbers repeat one idea.
const pattern=(n:Node):string=>JSON.stringify([n.text,n.children.map(pattern),n.branches.map(pattern)]).replace(/\d+/g,'#')
export function similar(nodes:Node[],from:number){
  if(!/^if /.test(nodes[from].text[0]))return 1
  let count=1
  while(nodes[from+count]&&pattern(nodes[from+count])===pattern(nodes[from]))count++
  return count
}
const holds=(n:Node,step:number):boolean=>n.step===step||[...n.children,...n.branches].some(x=>holds(x,step))

export function Logic({lesson,go,current}:{lesson:Lesson,go:(step:number)=>void,current:number}){
  const tree=logicTree(lesson.lines,lesson.program)
  const functions=tree.filter(n=>definition.test(n.text[0]))
  const main=tree.filter(n=>!functions.includes(n))
  const titled=new Set<number>()
  const leaf=(nodes:Node[])=>nodes.length===1&&nodes[0].text.length===1&&!nodes[0].children.length&&!nodes[0].branches.length
  function draw(nodes:Node[]):React.ReactNode[]{
    const result:React.ReactNode[]=[]
    for(let i=0;i<nodes.length;i++){
      const count=similar(nodes,i)
      result.push(item(nodes[i],i))
      if(count<3)continue
      const rest=nodes.slice(i+1,i+count)
      result.push(<details key={'same'+rest[0].line} open={rest.some(n=>holds(n,current))&&!holds(nodes[i],current)||undefined}>
        <summary>Stejně ještě {count-1}×, liší se jen čísla</summary>{rest.map((n,j)=>item(n,j))}
      </details>)
      i+=count-1
    }
    return result
  }
  // The word else is already on the arrow, draw only what it leads to.
  function otherwise(branches:Node[],short:boolean){
    if(!branches.length)return <p>Pokračuj dál</p>
    const inner=branches.length===1&&branches[0].text[0]==='else:'?branches[0].children:branches
    return short?command(inner[0]):draw(inner)
  }
  function command(n:Node){
    return <button aria-current={current===n.step?'step':undefined} onClick={()=>go(n.step)}><code>{n.text[0]}</code></button>
  }
  function item({text,line,children,branches,step}:Node,i:number){
      const head=text[0]
      const decision=/^(if |elif )/.test(head)
      const repeat=loop.test(head)
      const fn=definition.test(head)
      const title=()=>{
        if(titled.has(step))return ''
        titled.add(step)
        return lesson.program[step].title
      }
      const plain=lesson.lines.join('\n')
      const short=decision&&leaf(children)&&(!branches.length||branches.length===1&&branches[0].text[0]==='else:'&&leaf(branches[0].children))
      const label=decision?'◇ '+question(head,plain):head==='while True:'?'↻ Opakuj stále':
        head.startsWith('while ')?'↻ '+question(head,plain):repeat?'↻ Zbývá další položka?':
        head.startsWith('async def ')?'Úloha · tělo běží po naplánování nebo při await':
        fn?'Funkce · tělo běží při volání':head==='try:'?'Zkus provést':
        head.startsWith('except')?'Při odpovídající chybě':head==='finally:'?'Vždy při opuštění try':
        head==='break'?'↗ Ukonči smyčku a vynech její else':head==='continue'?'↰ Další průchod':
        /^return\b/.test(head)?'↰ Návrat z funkce':head.startsWith('from ')?'Příprava':title()
      const calls=functions.filter(f=>text.some(t=>!fn&&new RegExp('\\b'+f.text[0].split('def ')[1].split('(')[0]+'\\s*\\(').test(t)))
      return <div key={line} id={'logic-'+line} className={decision?'decision':repeat?'repeat':''}>
        {i>0&&<div className="down">{clause.test(head)?'·':'↓'}</div>}
        <button aria-current={current===step?'step':undefined} onClick={()=>go(step)}>
          {label&&<b>{label}</b>}
          {text.slice(0,4).map((s,j)=><code key={j}>{s}</code>)}
          {text.length>4&&<small>+{text.length-4} {text.length===5?'další řádek':text.length<9?'další řádky':'dalších řádků'}</small>}
        </button>
        {calls.map(f=><button key={f.line} onClick={()=>document.getElementById('logic-'+f.line)?.scrollIntoView({block:'nearest'})}>↪ {f.text[0]}</button>)}
        {decision?<div className={'fork'+(short?' short':'')}>
          <div><b>{!short&&<span className="side">↙ </span>}Ano</b>{short?command(children[0]):draw(children)}</div>
          <div><b>Ne{!short&&<span className="side"> ↘</span>}</b>{otherwise(branches,short)}</div>
        </div>:<>
          {!!children.length&&<div className="branch">
            {repeat?'Proveď tělo ↓':fn?'Tělo ↓':''}
            {draw(children)}
            {repeat&&<b>↰ Zpět na začátek smyčky</b>}
          </div>}
          {branches.map(b=><div key={b.line} className="branch">
            {b.text[0]==='else:'&&(repeat?'Po dokončení bez break':'Pokud v try nenastala chyba')}
            {draw([b])}
          </div>)}
        </>}
        {repeat&&head!=='while True:'&&<b>Ne → pokračuj za smyčkou</b>}
      </div>
  }
  return <div className="logic">
    <p>Čti shora dolů. Kliknutím na příkaz otevřeš jeho výklad.</p>
    <strong>Start ↓</strong>
    {draw(main)}
    <strong>{main.some(n=>n.text[0]==='while True:')?'Běží až do zastavení':lesson.lines.some(l=>/^run_events\(/.test(l))?'Čekej na události':'Konec'}</strong>
    {!!functions.length&&<><h4>Funkce a úlohy</h4>{draw(functions)}</>}
  </div>
}
