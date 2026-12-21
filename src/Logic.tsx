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

export function Logic({lesson,go,current}:{lesson:Lesson,go:(step:number)=>void,current:number}){
  const tree=logicTree(lesson.lines,lesson.program)
  const functions=tree.filter(n=>definition.test(n.text[0]))
  const main=tree.filter(n=>!functions.includes(n))
  function draw(nodes:Node[]){
    return nodes.map(({text,line,children,branches,step},i)=>{
      const head=text[0]
      const decision=/^(if |elif )/.test(head)
      const repeat=loop.test(head)
      const fn=definition.test(head)
      const label=decision?'◇ Platí podmínka?':head==='while True:'?'↻ Opakuj stále':
        head.startsWith('while ')?'◇ Platí podmínka smyčky?':repeat?'↻ Zbývá další položka?':
        head.startsWith('async def ')?'Úloha · tělo běží po naplánování nebo při await':
        fn?'Funkce · tělo běží při volání':head==='try:'?'Zkus provést':
        head.startsWith('except')?'Při odpovídající chybě':head==='finally:'?'Vždy při opuštění try':
        head==='break'?'↗ Ukonči smyčku a vynech její else':head==='continue'?'↰ Další průchod':
        /^return\b/.test(head)?'↰ Návrat z funkce':head.startsWith('from ')?'Příprava':lesson.program[step].title
      const calls=functions.filter(f=>text.some(t=>!fn&&new RegExp('\\b'+f.text[0].split('def ')[1].split('(')[0]+'\\s*\\(').test(t)))
      return <div key={line} id={'logic-'+line} className={decision?'decision':repeat?'repeat':''}>
        {i>0&&<div className="down">{clause.test(head)?'·':'↓'}</div>}
        <button aria-current={current===step?'step':undefined} onClick={()=>go(step)}>
          <b>{label}</b>
          {text.slice(0,4).map((s,j)=><code key={j}>{s}</code>)}
          {text.length>4&&<small>+{text.length-4} dalších řádků</small>}
        </button>
        {calls.map(f=><button key={f.line} onClick={()=>document.getElementById('logic-'+f.line)?.scrollIntoView({block:'nearest'})}>↪ {f.text[0]}</button>)}
        {decision?<div className="fork">
          <div><b>↙ Ano</b>{draw(children)}</div>
          <div><b>Ne ↘</b>{branches.length?draw(branches):<p>Přeskoč větev</p>}</div>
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
    })
  }
  return <div className="logic">
    <p>Čti shora dolů. Kliknutím na příkaz otevřeš jeho výklad.</p>
    <strong>Start ↓</strong>
    {draw(main)}
    <strong>{main.some(n=>n.text[0]==='while True:')?'Běží až do zastavení':lesson.lines.some(l=>/^run_events\(/.test(l))?'Čekej na události':'Konec'}</strong>
    {!!functions.length&&<><h4>Funkce a úlohy</h4>{draw(functions)}</>}
  </div>
}
