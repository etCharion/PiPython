import { sectionFor, links } from './flow'
import type * as B from 'blockly/core'
import { sections } from './shapes'

const ink = ['#486380', '#136f68', '#86501b', '#704894', '#9d2751']
const ns = 'http://www.w3.org/2000/svg'

// The protected entry point owns connections and ordering. The canvas owns
// the coloured strips, so empty space is still available for panning.
export function regions(w: B.WorkspaceSvg, main: B.BlockSvg, start: (loop:boolean)=>void) {
  const panel = document.createElementNS(ns, 'g')
  panel.classList.add('programAreas')
  panel.style.pointerEvents = 'none'
  w.getCanvas().prepend(panel)
  const root = main.getSvgRoot()
  root.classList.add('programHeadings')
  main.setMovable(false)
  const bands = sections.map((title,i) => {
    const rect = document.createElementNS(ns, 'rect')
    rect.dataset.section = title
    rect.setAttribute('fill', ink[i])
    rect.setAttribute('fill-opacity', '0.065')
    const line = document.createElementNS(ns, 'line')
    line.setAttribute('stroke', ink[i])
    line.setAttribute('stroke-opacity', '0.38')
    panel.append(rect,line)
    return {rect,line}
  })
  const actions = document.createElementNS(ns,'foreignObject')
  actions.classList.add('firstCommand')
  actions.setAttribute('width','320')
  actions.setAttribute('height','43')
  for (const [label,loop] of [['＋ Vypiš Ahoj!',false],['＋ Počítej do 5',true]] as const) {
    const button = document.createElement('button')
    button.textContent = label
    button.title = loop ? 'Vložit smyčku s výpisem čísel 1 až 5' : 'Vložit první výpis do terminálu'
    button.onpointerdown = e => e.stopPropagation()
    button.onclick = e => { e.stopPropagation(); start(loop) }
    actions.append(button)
  }
  panel.append(actions)
  function draw() {
    const origin = main.getRelativeToSurfaceXY()
    const left = origin.x - 16
    const width = Math.max(360, w.getMetrics().viewWidth / w.scale - 38, main.width + 54)
    const top = sections.map((_,i) => {
      const field = main.getInput('title'+i)!.fieldRow[0].getSvgRoot()
      const box = field!.getBoundingClientRect()
      return origin.y + (box.top - root.getBoundingClientRect().top) / w.scale + (box.height / w.scale - 40)/2
    })
    actions.setAttribute('x',String(origin.x+18))
    actions.setAttribute('y',String(top[4]+41))
    actions.style.display = main.getInput('part4')!.isVisible() && !main.getInputTargetBlock('part4') && !links(main).next ? '' : 'none'
    for (const [i,{rect,line}] of bands.entries()) {
      const y = top[i]
      const end = top[i+1] ?? origin.y + main.height
      rect.setAttribute('x', String(left))
      rect.setAttribute('width', String(width))
      rect.setAttribute('y', String(y))
      rect.setAttribute('height', String(Math.max(0,end-y)))
      line.setAttribute('x1', String(left))
      line.setAttribute('x2', String(left+width))
      line.setAttribute('y1', String(y))
      line.setAttribute('y2', String(y))
      const label = main.getInput('title'+i)!.fieldRow[1].getSvgRoot()
      const text = label?.matches('text') ? label : label?.querySelector('text')
      text?.style.setProperty('fill',ink[i])
      text?.style.setProperty('font-weight','700')
    }
  }
  function drop(block: B.BlockSvg | null) {
    if (!block?.previousConnection || block.getParent() || block.isDisposed()) return
    const {x,y} = block.getRelativeToSurfaceXY()
    const i = bands.findIndex(({rect}) =>
      x >= rect.x.baseVal.value && x < rect.x.baseVal.value + rect.width.baseVal.value &&
      y >= rect.y.baseVal.value && y < rect.y.baseVal.value + rect.height.baseVal.value)
    if (i < 0 || (i !== 4 && sectionFor(block.type.slice(3)) !== i)) return
    const input = main.getInput('part'+i)!
    if (!input.isVisible()) return
    let socket = input.connection
    while (socket?.targetBlock()) socket = socket.targetBlock()!.nextConnection
    socket?.connect(block.previousConnection)
  }
  return {draw,drop}
}
