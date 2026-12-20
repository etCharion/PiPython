import type {Lesson} from './lesson'

type Node={line:number,text:string,children:Node[]}

// All library examples use one statement per line and four spaces per level.
function tree(lines:string[]){
  const root:Node[]=[]
  const stack=[root]
  lines.forEach((s,i)=>{
    const text=s.trim()
    if(!text)return
    const depth=s.search(/\S/)/4
    const node={line:i+1,text,children:[]}
    stack[depth].push(node)
    stack[depth+1]=node.children
  })
  return root
}

export function Logic({lesson,go}:{lesson:Lesson,go:(step:number)=>void}){
  function draw(nodes:Node[]){
    return nodes.map(({text,line,children},i)=>{
      const step=lesson.program.findIndex(c=>line<=c.end)
      const decision=text.startsWith('if ')
      const loop=/^(while|for) /.test(text)
      const fn=/^(async )?def /.test(text)
      if(text==='else:')return null
      const no=nodes[i+1]?.text==='else:'?nodes[i+1]:undefined
      const label=decision?'◇ Platí podmínka?':loop?'↻ Smyčka':fn?'Funkce · spustí se při volání':
        text==='finally:'?'Vždy při opuštění try':text==='break'?'↗ Za smyčku · přeskoč čekání':null
      return <div key={line} className={decision?'decision':loop?'repeat':''}>
        {i>0&&<div className="down">↓</div>}
        <button onClick={()=>go(step)}>
          <b>{label||lesson.program[step].title}</b>
          <code>{text}</code>
        </button>
        {decision?<div className="fork">
          <div><b>↙ Ano</b>{draw(children)}</div>
          <div><b>Ne ↘</b>{no?draw(no.children):<p>Přeskoč větev</p>}</div>
        </div>:!!children.length&&<div className="branch">
          {loop?'Proveď tělo ↓':fn?'Při zavolání ↓':''}
          {draw(children)}
          {loop&&<b>↰ Zpět na začátek smyčky</b>}
          {fn&&<b>↰ Návrat k volajícímu</b>}
        </div>}
        {loop&&text!=='while True:'&&<b>Po skončení pokračuj ↓</b>}
      </div>
    })
  }
  return <div className="logic">
    <p>Čti shora dolů. Kliknutím na příkaz otevřeš jeho výklad. Odsazení ukazuje, které příkazy patří k sobě.</p>
    <strong>Start ↓</strong>
    {draw(tree(lesson.lines))}
    <strong>{lesson.lines.includes('while True:')?'Běží až do zastavení':lesson.choice.index===11?'Čekej na události':'Konec'}</strong>
  </div>
}
