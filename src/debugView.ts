import type * as B from 'blockly/core'
import { entries, type Trace } from './trace'
import { inspect } from './python'

type Lines = Record<number,string>
export function remapStops(stops:number[],before:Lines,after:Lines) {
  const targets = new Map(Object.entries(after).reverse().map(([line,id])=>[id,+line]))
  return [...new Set(stops.flatMap(line=>{
    const next = targets.get(before[line])
    return next ? [next] : []
  }))]
}

// An edit keeps the breakpoints on the rows that it did not touch.
export function moveStops(stops:number[],before:string,after:string) {
  const old = before.split('\n'), next = after.split('\n')
  const least = Math.min(old.length,next.length)
  let head = 0, tail = 0
  while (head<least && old[head]===next[head]) head++
  while (tail<least-head && old.at(-1-tail)===next.at(-1-tail)) tail++
  return stops.flatMap(line=>line<=head || old.length===next.length ? [line] : line>old.length-tail ? [line+next.length-old.length] : [])
}

export function stoppable(code:string) {
  const {starts} = inspect(code)
  return code.split('\n').flatMap((line,i)=>
    starts.has(i+1) && !/^\s*(else|except|finally|case|@|from __future__)\b/.test(line) ? [i+1] : [])
}

const ns = 'http://www.w3.org/2000/svg'
export function drawDebug(w:B.WorkspaceSvg, mapping:Lines, code:string, trace:Trace, stops:number[]) {
  const canvas = w.getCanvas()
  canvas.querySelector('.debugLabels')?.remove()
  if (!stops.length && !trace.count) return
  const layer = document.createElementNS(ns,'g')
  layer.classList.add('debugLabels')
  layer.style.pointerEvents = 'none'
  const vars = new Map(entries(trace.vars))
  const rows = code.split('\n')
  const conditions = new Map<string,number>()
  for (const [source,id] of Object.entries(mapping)) {
    const n = +source
    const row = rows[n-1]?.trim() || ''
    const assignment = row.match(/^(?:for )?([a-zA-Z_]\w*)\s*(?:[+\-*/]?=(?!=)|\bin\b)/)
    let badge: {text:string,fill:string} | undefined
    if (assignment) {
      const key = assignment[1], value = vars.get(key), items = trace.collections?.[key]
      if (value != null) badge = {text:items ? items.size+' pol.' : value,fill:'#076858'}
    }
    const result = trace.tests?.[n]
    const branch = conditions.get(id) || 0
    if (/^(if|elif) /.test(row)) conditions.set(id,branch+1)
    if (result != null)
      badge = {text:result ? '✓ Ano' : '× Ne',fill:result ? '#076858' : '#9d3548'}
    const marked = stops.includes(n)
    if (!badge && !marked) continue
    const b = w.getBlockById(id)
    if (!b || b.isDisposed() || !b.getSvgRoot().getClientRects().length) continue
    const box = b.getBoundingRectangleWithoutChildren()
    const elif = branch && /^elif /.test(row) ? b.getInput('elif'+branch)?.connection : null
    if (elif && b.isCollapsed()) continue
    const y = box.top + ((elif as B.RenderedConnection | null)?.getOffsetInBlock().y ?? 20)
    if (marked) {
      const point = document.createElementNS(ns,'circle')
      point.setAttribute('cx',String(box.left-10))
      point.setAttribute('cy',String(y))
      point.setAttribute('r','8')
      point.setAttribute('fill','#c51b41')
      point.setAttribute('stroke','white')
      point.setAttribute('stroke-width','2')
      point.classList.add('stopPoint')
      layer.append(point)
    }
    if (!badge) continue
    const text = badge.text.length > 16 ? badge.text.slice(0,15)+'…' : badge.text
    const g = document.createElementNS(ns,'g')
    g.classList.add('liveValue')
    g.setAttribute('transform','translate('+(box.right+6)+' '+(y-12)+')')
    const rect = document.createElementNS(ns,'rect')
    rect.setAttribute('width',String(text.length*9+17))
    rect.setAttribute('height','25')
    rect.setAttribute('rx','8')
    rect.setAttribute('fill',badge.fill)
    const label = document.createElementNS(ns,'text')
    label.setAttribute('x','8')
    label.setAttribute('y','18')
    label.setAttribute('fill','white')
    label.setAttribute('font-size','15')
    label.setAttribute('font-weight','bold')
    label.textContent = text
    g.append(rect,label)
    layer.append(g)
  }
  canvas.append(layer)
}
