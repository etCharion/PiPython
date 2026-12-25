import { sectionFor, links, edges, join, groupError, outletSection, restrictedSection, areaOf, setArea } from './flow'
import * as B from 'blockly/core'
import { sections } from './shapes'

type Bounds = {left:number, top:number, right:number, bottom:number}

// Keep a lane for connectors and trace values. Move a whole stack, never its children.
export function freeOffset(box: Bounds, occupied: Bounds[], floor: number) {
  const minimum = Math.max(0, floor - box.top)
  const hits = (x:number,y:number) => occupied.some(r =>
    box.left + x < r.right + 36 && box.right + x > r.left - 36 &&
    box.top + y < r.bottom + 24 && box.bottom + y > r.top - 24)
  if (!hits(0,minimum)) return {x:0,y:minimum}
  const choices = occupied.flatMap(r => [
    {x:Math.ceil(r.right + 36 - box.left), y:minimum},
    {x:0, y:Math.ceil(r.bottom + 24 - box.top)},
  ]).filter(p => p.x >= 0 && p.y >= minimum)
  choices.sort((a,b) => Math.hypot(a.x,a.y) - Math.hypot(b.x,b.y))
  return choices.find(p => !hits(p.x,p.y))!
}

const ink = ['#486380', '#136f68', '#86501b', '#704894', '#9d2751']
const ns = 'http://www.w3.org/2000/svg'

// The protected entry point owns connections and ordering. The canvas owns
// the coloured strips, so empty space is still available for panning.
export class SectionConnectionChecker extends B.ConnectionChecker {
  doDragChecks(a: B.RenderedConnection, b: B.RenderedConnection, distance: number) {
    if (!super.doDragChecks(a, b, distance)) return false
    const upper = a.type === B.ConnectionType.NEXT_STATEMENT ? a : b
    const lower = upper === a ? b : a
    if (lower.type !== B.ConnectionType.PREVIOUS_STATEMENT) return true
    const parent = upper.getSourceBlock()
    const input = upper.getParentInput()?.name
    const graph = edges(parent.workspace as B.WorkspaceSvg)
    // Keep an arrow's target free so snapping never silently replaces its link.
    if (graph.some(edge => edge.to === lower.getSourceBlock() ||
      (edge.from === parent && ((edge.port === 'next' && !input) ||
        (edge.port === 'functions' && input === 'part3') ||
        (edge.port === 'yes' && input === 'body'))))) return false
    const scope = input?.startsWith('part') ? Number(input.slice(4))
      : input ? 4 : outletSection(parent, 'next', graph)
    return !groupError(lower.getSourceBlock(), scope, graph)
  }
}

class SectionSpace extends B.FieldLabel {
  constructor(public height: number) { super('') }
  protected updateSize_() { this.size_ = new B.utils.Size(1, this.height) }
  resize(height: number) {
    if (height === this.height) return
    this.height = height
    this.forceRerender()
  }
}

export function regions(w: B.WorkspaceSvg, main: B.BlockSvg, start: (loop:boolean)=>void, report: (msg:string)=>void = () => {}) {
  const panel = document.createElementNS(ns, 'g')
  panel.classList.add('programAreas')
  panel.style.pointerEvents = 'none'
  w.getCanvas().prepend(panel)
  const root = main.getSvgRoot()
  root.classList.add('programHeadings')
  main.setMovable(false)
  const gaps = sections.map((_,i) => {
    const minimum = i === 4 ? 60 : i === 3 ? 40 : 24
    const space = new SectionSpace(minimum)
    const spacing = main.appendDummyInput('space'+i).appendField(space)
    if (i+1 < sections.length) main.moveInputBefore('space'+i, 'title'+(i+1))
    spacing.setVisible(i === 3)
    return {space,spacing,minimum}
  })
  main.render()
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
  function headings() {
    const origin = main.getRelativeToSurfaceXY()
    const rootTop = root.getBoundingClientRect().top
    return sections.map((_,i) => {
      const field = main.getInput('title'+i)!.fieldRow[0].getSvgRoot()
      const box = field!.getBoundingClientRect()
      return origin.y + (box.top - rootTop) / w.scale + (box.height / w.scale - 40)/2
    })
  }
  let lastDrop: B.BlockSvg | null = null
  const hint = document.createElementNS(ns,'rect')
  hint.setAttribute('fill','#136f681c')
  hint.setAttribute('stroke','#136f68')
  hint.setAttribute('stroke-dasharray','6 4')
  hint.setAttribute('rx','6')
  let frame = 0
  function preview(block: B.BlockSvg | null) {
    cancelAnimationFrame(frame)
    hint.remove()
    if (!block?.previousConnection || block.isDisposed() || block.getParent()) return
    frame = requestAnimationFrame(() => preview(block))
    const {x,y} = block.getRelativeToSurfaceXY()
    const i = bands.findIndex(({rect}) => x >= rect.x.baseVal.value && x < rect.x.baseVal.value + rect.width.baseVal.value &&
      y >= rect.y.baseVal.value && y < rect.y.baseVal.value + rect.height.baseVal.value)
    if (i < 0 || !main.getInput('part'+i)?.isVisible() || (i !== 4 && sectionFor(block.type.slice(3)) !== i)) return
    const fixed = main.getInputTargetBlock('part'+i) as B.BlockSvg | null
    if (i !== 3 && areaOf(block) !== i && !(i === 4 && links(main).next) && (!fixed || x <= fixed.getBoundingRectangle().right + 12)) return
    const others = w.getTopBlocks(false).filter(b => b !== block && areaOf(b) === i)
    if (fixed) others.push(fixed)
    const box = block.getBoundingRectangle()
    const offset = freeOffset(box, others.map(b => b.getBoundingRectangle()), bands[i].rect.y.baseVal.value + 44)
    if (!offset.x && !offset.y) return
    hint.setAttribute('x', String(box.left + offset.x))
    hint.setAttribute('y', String(box.top + offset.y))
    hint.setAttribute('width', String(box.right - box.left))
    hint.setAttribute('height', String(box.bottom - box.top))
    panel.append(hint)
  }
  const previousTop: number[] = []
  const hidden = new Set<B.BlockSvg>()
  function draw() {
    const origin = main.getRelativeToSurfaceXY()
    const left = origin.x - 16
    let width = Math.max(360, w.getMetrics().viewWidth / w.scale - 38, main.width + 54)
    let top = headings()
    const roots = w.getTopBlocks(false)
    for (const b of [...hidden]) {
      if (b.isDisposed()) { hidden.delete(b); continue }
      const area = areaOf(b)
      if (roots.includes(b) && area !== undefined && !main.getInput('part'+area)?.isVisible()) continue
      b.getSvgRoot().style.display = ''
      b.setConnectionTracking(true)
      hidden.delete(b)
    }
    for (const [i,{space,spacing,minimum}] of gaps.entries()) {
      const groups = roots.filter(b => areaOf(b) === i)
      const expanded = main.getInput('part'+i)!.isVisible()
      if (!w.isDragging()) {
        // Keep each floating stack at the same offset when an earlier section changes.
        const shift = top[i] - (previousTop[i] ?? top[i])
        if (shift) {
          B.Events.disable()
          try { groups.forEach(b => b.moveBy(0, shift)) } finally { B.Events.enable() }
        }
        previousTop[i] = top[i]
        for (const b of groups) {
          if (expanded || hidden.has(b)) continue
          b.setConnectionTracking(false)
          b.getSvgRoot().style.display = 'none'
          hidden.add(b)
        }
        const reserve = expanded && (i >= 3 || groups.length > 0 || !!main.getInputTargetBlock('part'+i))
        if (spacing.isVisible() !== reserve) {
          spacing.setVisible(reserve)
          main.render()
          top = headings()
        }
        if (reserve) {
          const fixed = main.getInputTargetBlock('part'+i) as B.BlockSvg | null
          const occupied = fixed ? [fixed.getBoundingRectangle()] : []
          groups.sort((a,b) => Number(a === lastDrop) - Number(b === lastDrop))
          B.Events.disable()
          try {
            for (const b of groups) {
              const {x,y} = freeOffset(b.getBoundingRectangle(), occupied, top[i]+44)
              if (x || y) b.moveBy(x,y)
              occupied.push(b.getBoundingRectangle())
            }
          } finally { B.Events.enable() }
          const bottom = groups.reduce((max,b) => Math.max(max,b.getBoundingRectangle().bottom + minimum), top[i] + 74)
          const end = top[i+1] ?? origin.y + main.height
          const gap = Math.max(minimum, Math.ceil(bottom - end + space.height))
          if (gap !== space.height) {
            space.resize(gap)
            main.render()
            top = headings()
          }
        }
      }
      if (expanded) for (const b of groups) width = Math.max(width, b.getBoundingRectangle().right - left + 24)
    }
    if (!w.isDragging()) lastDrop = null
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
    lastDrop = block
    if (!block?.previousConnection || block.getParent() || block.isDisposed()) return
    const {x,y} = block.getRelativeToSurfaceXY()
    const i = bands.findIndex(({rect}) =>
      x >= rect.x.baseVal.value && x < rect.x.baseVal.value + rect.width.baseVal.value &&
      y >= rect.y.baseVal.value && y < rect.y.baseVal.value + rect.height.baseVal.value)
    const graph = edges(w)
    const active = graph.some(edge => edge.to === block)
    const old = areaOf(block)
    if (old !== undefined && old !== i) {
      if (active) {
        block.moveBy(Math.max(0, main.getRelativeToSurfaceXY().x + 45 - x), bands[old].rect.y.baseVal.value + 52 - y)
        return
      }
      setArea(block)
    }
    if (i < 0) return
    // Ordinary statements outside their suggested band can be left on the canvas.
    if (i !== 4 && sectionFor(block.type.slice(3)) !== i && restrictedSection(block) === null) {
      // Students look for global next to the first values, so the area says where it belongs.
      if (i === 2 && block.type === 'pi_global') report(groupError(block, i, graph))
      return
    }
    const error = groupError(block, i, graph)
    if (error) { report(error); return }
    const input = main.getInput('part'+i)!
    if (!input.isVisible()) return
    const first = input.connection?.targetBlock() as B.BlockSvg | null
    const toSide = first && x > first.getBoundingRectangle().right + 12
    if (i === 3 || toSide || (active && old === i) || (i === 4 && links(main).next)) {
      setArea(block, i)
      if (i === 3 && !active && !input.connection?.isConnected() && !links(main).functions) report(join(w,main,'functions',block))
      return
    }
    if (active) return
    setArea(block)
    let socket = input.connection
    let previous: B.Block = main
    while (socket?.targetBlock()) {
      previous = socket.targetBlock()!
      socket = previous.nextConnection
    }
    if (links(previous).next) return
    socket?.connect(block.previousConnection)
  }
  return {draw,drop,preview,remove:()=>panel.remove()}
}
