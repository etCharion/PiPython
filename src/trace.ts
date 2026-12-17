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

export function errorHelp(message:string, source = '') {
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
