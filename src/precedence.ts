import { parser } from '@lezer/python'

const levels = [
  ['or'], ['and'], ['not'], ['==','!=','<','>','<=','>=','is','is not','in','not in'],
  ['|'], ['^'], ['&'], ['<<','>>'], ['+','-'], ['*','/','//','%','@'], ['unary'], ['**'], ['item']
]
const priority = (op:string) => levels.findIndex(group => group.includes(op))
export const comparison = (op:string) => priority(op) === priority('==')

// The parser reads "not a or b" as "not (a or b)". Python binds not more
// tightly, so find the operator that really splits the expression.
export function logic(source:string){
  const top=parser.parse(source).topNode.firstChild?.firstChild
  const found:{name:string,from:number,to:number}[]=[]
  function walk(node:any){
    if(node?.name==='UnaryExpression'){
      if(node.firstChild.name==='not')walk(node.lastChild)
    }else if(node?.name==='BinaryExpression'){
      walk(node.firstChild)
      const op=node.firstChild.nextSibling
      if(op.name==='and'||op.name==='or')found.push({name:op.name,from:op.from,to:op.to})
      walk(node.lastChild)
    }
  }
  walk(top)
  return found.filter(x=>x.name==='or').at(-1)||found.at(-1)
}

// Slot text may contain a hand-written expression with no child block.
export function operand(source:string, parent:string, right=false) {
  const node = parser.parse(source).topNode.firstChild?.firstChild
  if(!node) return source
  let op:string
  const split=logic(source)
  if(split)op=split.name
  else if(node.name==='BinaryExpression')
    op=source.slice(node.firstChild!.to,node.lastChild!.from).trim().replace(/\s+/g,' ')
  else if(node.name==='UnaryExpression')op=node.firstChild?.name==='not'?'not':'unary'
  else if(['ConditionalExpression','LambdaExpression','NamedExpression','AwaitExpression'].includes(node.name))op=''
  else return source
  const p=priority(parent), c=priority(op)
  if(parent==='**'&&right&&op==='unary')return source
  if(c<p || c===p && (comparison(parent)||parent==='**'&&!right||right&&!['**','and','or'].includes(parent)))
    return '('+source+')'
  return source
}
