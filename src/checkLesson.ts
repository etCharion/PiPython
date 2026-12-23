import {parser} from '@lezer/python'
import type {Lesson} from './lesson'

// Ignore order only for simple imports with no aliases, without changing source.
export function importKey(line:string){
  const match=line.match(/^from\s+([\w.]+)\s+import\s+(\w+(?:\s*,\s*\w+)*)\s*(?:#.*)?$/)
  if(match)return 'from '+match[1]+' import '+match[2].split(/\s*,\s*/).sort().join(', ')
  return line
}

// Compare the spelling of library calls, literals and indentation. Only student
// bindings can be renamed, consistently throughout the whole program.
function statements(code:string){
  code=code.split('\n').map(importKey).join('\n')
  const names=new Map<string,string>()
  const rows=code.split('\n')
  for(const row of rows){
    const match=row.trim().match(/^(?:(?:async )?def |for )?([a-zA-Z_]\w*)\s*(?:=(?!=)|\bin\b|\(.*\):$)/)
    if(match&&!names.has(match[1]))names.set(match[1],'#'+names.size)
  }
  const tokens:string[][]=rows.map(()=>[])
  let line=0,start=0
  parser.parse(code).iterate({enter(node){
    if(node.node.firstChild&&node.name!=='String')return
    while(line<rows.length-1&&node.from>start+rows[line].length)start+=rows[line++].length+1
    if(node.name==='Comment')return false
    const text=code.slice(node.from,node.to)
    if(text)tokens[line].push(node.name==='VariableName'?(names.get(text)??text):text)
    return false
  }})
  return rows.flatMap((raw,i)=>tokens[i].length?[{
    line:i+1,text:raw.trim(),depth:raw.search(/\S/),key:JSON.stringify(tokens[i])
  }]:[])
}

export function codeStatus(lesson:Lesson,code:string){
  const expected=statements(lesson.project.code),actual=statements(code)
  let cursor=0
  return lesson.program.map(step=>{
    for(const row of expected.filter(r=>r.line>=step.start&&r.line<=step.end)){
      const found=actual[cursor]
      if(found?.key===row.key&&found.depth===row.depth){cursor++;continue}
      const hint=found?.key===row.key?'Zkontroluj odsazení na řádku '+found.line+' · '+row.text:
        !found||expected.some(r=>r.line>row.line&&r.key===found.key)?
        'Chybí '+(row.depth?'uvnitř bloku ':'')+row.text:
        'Řádek '+found.line+' se liší. Ve vzoru je '+row.text+' místo '+found.text
      const next=expected.find(r=>r.line>step.end)
      const resume=next?actual.findIndex((r,i)=>i>=cursor&&r.key===next.key&&r.depth===next.depth):-1
      if(resume>=0)cursor=resume
      return hint
    }
    if(step===lesson.program.at(-1)&&actual[cursor])return 'Navíc je tu '+actual[cursor].text
    return '✓ Úsek odpovídá vzoru'
  })
}
