import { parser } from '@lezer/python'

const levels = [
  ['or'], ['and'], ['not'], ['==','!=','<','>','<=','>=','is','is not','in','not in'],
  ['|'], ['^'], ['&'], ['<<','>>'], ['+','-'], ['*','/','//','%','@'], ['unary'], ['**'], ['item']
]
const priority = (op:string) => levels.findIndex(group => group.includes(op))
export const comparison = (op:string) => priority(op) === priority('==')

// Slot text may contain a hand-written expression with no child block.
export function operand(source:string, parent:string, right=false) {
  const node = parser.parse(source).topNode.firstChild?.firstChild
  if(!node) return source
  let op:string
  if(node.name==='BinaryExpression')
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
