import { sectionFor, links, edges, join, groupError, outletSection, restrictedSection, areaOf, setArea } from './flow'
import * as B from 'blockly/core'
import { sections } from './shapes'

type Bounds = {left:number, top:number, right:number, bottom:number}

// Blockly nudges every stack near a freshly drawn block by a random distance.
// The student decides where the stacks lie, only a real overlap may move them.
B.BlockSvg.prototype.bumpNeighbours = () => {}

// Move a whole stack, never its children. Stacks may lie close to each other,
// but once a stack has to move, it leaves a lane for connectors and trace values.
export function freeOffset(box: Bounds, occupied: Bounds[], floor: number, parts: Bounds[] = [box]) {
  const minimum = Math.max(0, floor - box.top)
  const hits = (x:number,y:number) => occupied.some(r =>
    box.left + x < r.right + 6 && box.right + x > r.left - 6 &&
    box.top + y < r.bottom + 6 && box.bottom + y > r.top - 6 && parts.some(p =>
      p.left + x < r.right + 6 && p.right + x > r.left - 6 &&
      p.top + y < r.bottom + 6 && p.bottom + y > r.top - 6))
  if (!hits(0,minimum)) return {x:0,y:minimum}
  const choices = occupied.flatMap(r => [
    {x:Math.ceil(r.right + 36 - box.left), y:minimum},
    {x:0, y:Math.ceil(r.bottom + 24 - box.top)},
  ]).filter(p => p.x >= 0 && p.y >= minimum)
  choices.sort((a,b) => Math.hypot(a.x,a.y) - Math.hypot(b.x,b.y))
  return choices.find(p => !hits(p.x,p.y))!
}
// The outline of a stack row by row. A short row leaves the place beside it free.
function rows(first: B.BlockSvg) {
  const found: Bounds[] = []
  function visit(b: B.BlockSvg | null) {
    for (; b; b = b.getNextBlock()) {
      found.push(b.getBoundingRectangleWithoutChildren())
      if (!b.isCollapsed()) for (const input of b.inputList)
        if (input.type === B.inputs.inputTypes.STATEMENT && input.isVisible()) visit(input.connection?.targetBlock() as B.BlockSvg | null)
    }
  }
  visit(first)
  return found
}
type Spot = [number, number]
/** Where the sections began and where a stack returns once its place is free again. */
export type Places = { tops: number[], homes: Record<string, { home: Spot, shown: Spot }> }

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

export function regions(w: B.WorkspaceSvg, main: B.BlockSvg, start: (loop:boolean)=>void, report: (msg:string)=>void = () => {}, places?: Places) {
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
  // Next to the rows at the same height, not necessarily next to the widest row.
  function beside(block: B.BlockSvg, first: B.BlockSvg) {
    const {left,top,bottom} = block.getBoundingRectangle()
    const level = rows(first).filter(r => r.top < bottom && r.bottom > top)
    return level.length > 0 && level.every(r => left > r.right + 12)
  }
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
    if (i !== 3 && areaOf(block) !== i && !(i === 4 && links(main).next) && (!fixed || !beside(block, fixed))) return
    const areas = members(headings())
    const others = [...areas.keys()].filter(b => b !== block && areas.get(b) === i)
    if (fixed) others.push(fixed)
    const box = block.getBoundingRectangle()
    const offset = freeOffset(box, others.flatMap(rows), bands[i].rect.y.baseVal.value + 44, rows(block))
    if (!offset.x && !offset.y) return
    hint.setAttribute('x', String(box.left + offset.x))
    hint.setAttribute('y', String(box.top + offset.y))
    hint.setAttribute('width', String(box.right - box.left))
    hint.setAttribute('height', String(box.bottom - box.top))
    panel.append(hint)
  }
  const previousTop: number[] = []
  const hidden = new Set<B.BlockSvg>()
  previousTop.push(...places?.tops ?? [])
  const homes = new Map(Object.entries(places?.homes ?? {}))
  // A stack behind an arrow belongs to the section of the arrow, even when it was dropped under it.
  function members(top: number[]) {
    const graph = edges(w), found = new Map<B.BlockSvg, number>()
    for (const b of w.getTopBlocks(false)) {
      const area = areaOf(b)
      if (area !== undefined) { found.set(b, area); continue }
      const incoming = graph.find(edge => edge.to === b)
      const section = incoming && outletSection(incoming.from, incoming.port, graph)
      if (typeof section === 'number' && b.getRelativeToSurfaceXY().y >= (previousTop[section] ?? top[section])) found.set(b, section)
    }
    return found
  }
  /** The section under a dropped block. */
  function at(block: B.BlockSvg) {
    const {x,y} = block.getRelativeToSurfaceXY()
    return bands.findIndex(({rect}) => x >= rect.x.baseVal.value && x < rect.x.baseVal.value + rect.width.baseVal.value &&
      y >= rect.y.baseVal.value && y < rect.y.baseVal.value + rect.height.baseVal.value)
  }
  function adopt() {
    for (const [b, section] of members(headings())) if (areaOf(b) === undefined) setArea(b, section)
  }
  // A stack pushed away by a growing neighbour remembers its place until it is moved by hand.
  function settle(b: B.BlockSvg, occupied: Bounds[], floor: number) {
    const now = b.getRelativeToSurfaceXY(), known = homes.get(b.id)
    const kept = known && Math.hypot(known.shown[0]-now.x, known.shown[1]-now.y) < 1 ? known.home : undefined
    const dx = kept ? kept[0]-now.x : 0, dy = kept ? kept[1]-now.y : 0
    const move = (r: Bounds) => ({left:r.left+dx,right:r.right+dx,top:r.top+dy,bottom:r.bottom+dy})
    const parts = rows(b).map(move)
    const {x,y} = freeOffset(move(b.getBoundingRectangle()), occupied, floor, parts)
    if (Math.abs(dx+x) > .5 || Math.abs(dy+y) > .5) b.moveBy(dx+x, dy+y)
    if (x || y) {
      const shown = b.getRelativeToSurfaceXY()
      homes.set(b.id, {home:kept ?? [now.x,now.y], shown:[shown.x,shown.y]})
    } else homes.delete(b.id)
  }
  function draw() {
    const origin = main.getRelativeToSurfaceXY()
    const left = origin.x - 16
    let width = Math.max(360, w.getMetrics().viewWidth / w.scale - 38, main.width + 54)
    let top = headings()
    const roots = w.getTopBlocks(false)
    const areas = members(top)
    for (const b of [...hidden]) {
      if (b.isDisposed()) { hidden.delete(b); continue }
      const area = areas.get(b)
      if (roots.includes(b) && area !== undefined && !main.getInput('part'+area)?.isVisible()) continue
      b.getSvgRoot().style.display = ''
      b.setConnectionTracking(true)
      hidden.delete(b)
    }
    for (const [i,{space,spacing,minimum}] of gaps.entries()) {
      const groups = roots.filter(b => areas.get(b) === i)
      const expanded = main.getInput('part'+i)!.isVisible()
      if (!w.isDragging()) {
        // Keep each floating stack at the same offset when an earlier section changes.
        const shift = top[i] - (previousTop[i] ?? top[i])
        // Measured headings differ by a fraction of a pixel at every zoom.
        if (Math.abs(shift) > .5) {
          B.Events.disable()
          try {
            for (const b of groups) {
              b.moveBy(0, shift)
              const known = homes.get(b.id)
              if (known) homes.set(b.id, {home:[known.home[0],known.home[1]+shift],shown:[known.shown[0],known.shown[1]+shift]})
            }
          } finally { B.Events.enable() }
          previousTop[i] = top[i]
        }
        previousTop[i] ??= top[i]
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
          const occupied = fixed ? rows(fixed) : []
          const order = (b: B.BlockSvg) => b === lastDrop ? 2 : homes.has(b.id) ? 1 : 0
          groups.sort((a,b) => order(a) - order(b))
          B.Events.disable()
          try {
            for (const b of groups) {
              settle(b, occupied, top[i]+44)
              occupied.push(...rows(b))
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
    if (active && old !== undefined && old !== i) {
      // A connected stack stays in its section, at the closest place to the drop.
      const {y:from, height} = bands[old].rect
      const top = from.baseVal.value + 52
      const bottom = old === bands.length - 1 ? Infinity : Math.max(top, from.baseVal.value + height.baseVal.value - 24)
      block.moveBy(Math.max(0, main.getRelativeToSurfaceXY().x - x), Math.min(Math.max(y, top), bottom) - y)
      return
    }
    if (old !== undefined && old !== i) {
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
    const toSide = first && beside(block, first)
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
  // Only the button arranges the canvas. Stacks follow the program from left to right.
  function arrange() {
    const {x:left} = main.getRelativeToSurfaceXY()
    const limit = left + Math.max(900, w.getMetrics().viewWidth / w.scale - 60)
    const graph = edges(w), order: B.BlockSvg[] = []
    const seen = new Set<B.Block>()
    function visit(b: B.Block) {
      if (seen.has(b)) return
      seen.add(b)
      if (!b.getParent()) order.push(b as B.BlockSvg)
      for (const child of b.getChildren(true)) if (!child.outputConnection) visit(child)
      for (const edge of graph) if (edge.from === b) visit(edge.to)
    }
    visit(main)
    for (const b of w.getTopBlocks(true)) visit(b)
    adopt()
    const areas = members(headings())
    const groupId = B.Events.getGroup()
    if (!groupId) B.Events.setGroup(true)
    function flow(groups: B.BlockSvg[], top: number, first?: B.BlockSvg | null) {
      const box = first?.getBoundingRectangle()
      let x = box ? box.right + 120 : left, y = top, bottom = box?.bottom ?? top
      for (const b of groups) {
        const r = b.getBoundingRectangle()
        if (x > left && x + r.right - r.left > limit) { x = left; y = bottom + 60 }
        b.moveBy(x - r.left, y - r.top)
        bottom = Math.max(bottom, y + r.bottom - r.top)
        x += r.right - r.left + 120
      }
    }
    try {
      homes.clear()
      const top = headings()
      for (const i of sections.keys())
        flow(order.filter(b => areas.get(b) === i), top[i] + 52, main.getInputTargetBlock('part'+i) as B.BlockSvg | null)
      draw()
      // Parked blocks wait below the program.
      flow(order.filter(b => b !== main && !areas.has(b)), main.getRelativeToSurfaceXY().y + main.height + 60)
    } finally { if (!groupId) B.Events.setGroup(false) }
  }
  const saved = (): Places => ({tops:[...previousTop], homes:Object.fromEntries([...homes].filter(([id]) => w.getBlockById(id)))})
  return {draw,drop,preview,at,adopt,arrange,saved,remove:()=>panel.remove()}
}
