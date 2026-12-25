import {openWiki} from './wikiLinks'
import { BlockHelp, describeBlock } from './BlockHelp'
import { Icon } from './ToolbarIcon'
import { drawDebug, remapStops, stoppable } from './debugView'
import { regions, SectionConnectionChecker } from './regions'
import * as B from 'blockly/core'
import * as cs from 'blockly/msg/cs'
import { useEffect, useRef, useState } from 'react'
import { methods, sensors } from './sensors'
import { defs, imports, matchLine, render } from './python'
import { activeSearchImports, filledCategories, named, state, activeComponents, symbols, visibleNames, keyGroup, keyImport, initBlocks, palette, codeOf, kind, adjustField, importRemovalOptions } from './values'
import { activeTree, pathOf, shortName, within } from './shelves'
import { wireParts } from './wiredParts'
import { areaOf, compile, syncImports, join, links, captions, paint, refreshNames, restore, type Port, restrictedSection, outletSection, edges } from './flow'
import { setSection, removalOptions, restoreSlots, updateArguments } from './shapes'
B.setLocale(cs as any)
initBlocks()
type Tools = { survey: ()=>Set<string>; rewire: ()=>void; release: ()=>void; choose: (step:number)=>void; insert: ()=>void; find: (missing:boolean)=>void; open: (s: string, q: string) => void; connect: (p: Port) => void; cancel: () => void }
function reveal(b: B.BlockSvg) {
  const w = b.workspace
  const main = w.getBlocksByType('pi_main',false)[0] as B.BlockSvg
  for (const [i,key] of ['part0','part1','part2','part3','part4'].entries()) {
    const input = main?.getInput(key)
    if (input && !input.isVisible() && (main.getInputTargetBlock(key)?.getDescendants(false).includes(b) || areaOf(b.getRootBlock()) === i))
      setSection(main,i,true)
  }
  requestAnimationFrame(() => {
    if (b.isDisposed() || w.isDragging()) return
    const {x,y} = b.getRelativeToSurfaceXY()
    const {viewLeft,viewTop,viewWidth,viewHeight} = w.getMetrics()
    const dx = x*w.scale-viewLeft, dy = y*w.scale-viewTop
    const shiftX = dx < 0 || dx+Math.min(b.width*w.scale,160)>viewWidth ? dx-18 : 0
    const shiftY = dy < 0 || dy+48>viewHeight ? dy-viewHeight/3 : 0
    if (shiftX || shiftY) w.scroll(w.scrollX-shiftX,w.scrollY-shiftY)
  })
}
export function Blocks({ session, travel, catchUp, project, trace, toggleStop, change, select, line, tracing, failure, path, follow, locate, version, visible }) {
  const host = useRef<HTMLDivElement>(null),
    workspace = useRef<B.WorkspaceSvg | null>(null)
  const [group, setGroup] = useState(''),
    [query, setQuery] = useState('')
  const [helpInfo, showHelp] = useState<ReturnType<typeof describeBlock> | null>(null)
  const components = activeComponents(), tree = activeTree()
  const [filters, setFilters] = useState({ hidden: new Set<string>(), auto: true })
  const [choosing, choose] = useState(false)
  const [unfolded, unfold] = useState(new Set<string>())
  const [filled, setFilled] = useState(new Set<string>())
  const filterRef = useRef(filters)
  useEffect(()=>{
    const initial={...filterRef.current,auto:true}
    filterRef.current=initial
    setFilters(initial)
    choose(false)
  },[session])
  function applyFilters(next: typeof filters) {
    filterRef.current = next
    setFilters(next)
    const filled = tools.current?.survey()
    tools.current?.open(filled?.has(group) ? group : '', query)
  }
  const [compact, compactSet] = useState(false)
  const [option, setOption] = useState('')
  const [hint, setHint] = useState('')
  const [issues, setIssues] = useState<string[]>([])
  const [notice, report] = useState(''),
    [detached, count] = useState(0),
    [chosen, pick] = useState<B.BlockSvg | null>(null)
  const [pending, waiting] = useState(false),
    tools = useRef<Tools | null>(null)
  const lastJump = useRef(locate)
  const viewport=useRef<{session:number,x:number,y:number,scale:number}|null>(null)
  const mapping = useRef<Record<number, string>>({})
  const latest = useRef({ change, select, trace, project, toggleStop, follow, tracing })
  latest.current = { change, select, trace, project, toggleStop, follow, tracing }
  // Creating the canvas is slow, so a new version of the program reuses it.
  const stage = useRef<{w:B.WorkspaceSvg,session:number}|null>(null)
  useEffect(() => {
    if (!visible || !host.current) return
    if (stage.current && stage.current.session !== session) {
      stage.current.w.dispose()
      stage.current = null
    }
    const w = stage.current?.w ?? B.inject(host.current, {
      renderer: 'zelos',
      plugins: {connectionChecker: SectionConnectionChecker},
      sounds: false,
      trashcan: true,
      media: './media/',
      toolbox: { kind: 'categoryToolbox', contents: [{ kind: 'category', name: 'Bloky', contents: [] }] },
      move: { drag: true, wheel: false, scrollbars: true },
      zoom: { controls: false, wheel: true, startScale: 0.74, minScale: 0.32, maxScale: 1.55 },
      grid: { spacing: 22, length: 2, colour: '#d9c9b8', snap: false },
    })
    stage.current = {w,session}
    workspace.current = w
    const fly = w.getFlyout()!
    fly.autoClose = true
    w.getCanvas().classList.add('pieCanvas')
    // A notice above the canvas must not move the blocks under the pointer.
    const above = () => host.current ? host.current.offsetTop - (host.current.parentElement?.offsetTop ?? 0) : 0
    let shifted = above()
    const resize = new ResizeObserver(() => {
      B.svgResize(w)
      const now = above(), delta = now - shifted
      shifted = now
      if (delta && !w.isDragging()) {
        // workspace.scroll() would close the menu or the field that is being edited.
        const {scrollTop, scrollLeft, scrollHeight, viewHeight} = w.getMetrics()
        const y = Math.min(Math.max(w.scrollY - delta, -(scrollTop + scrollHeight - viewHeight)), -scrollTop)
        w.scrollY = y
        w.scrollbar?.set(-(w.scrollX + scrollLeft), -(y + scrollTop), false)
        w.translate(w.scrollX, y)
      }
      draw()
      const {follow,tracing,trace} = latest.current
      const id = mapping.current[trace.line]
      if (follow && tracing && id) {
        const currentBlock = w.getBlockById(id)
        if (currentBlock) reveal(currentBlock)
      }
    })
    resize.observe(host.current)
    const { main, mapping: initial, lost } = (() => {
      B.Events.disable()
      try {
        const restored=restore(w, project)
        if(project.layout?.version===2){
          const result=compile(w,restored.main)
          // Older layouts stored generated imports only in the Python text.
          if(result.pre.length && result.code===project.code)
            restored.mapping=syncImports(w,restored.main).mapping
        }
        return restored
      } finally {
        B.Events.enable()
      }
    })()
    const areas = regions(w,main,loop => {
      if (main.getInputTargetBlock('part4') || links(main).next) return
      close()
      clear()
      const first = loop ? state('range',['i','5']) : state('print',['"Ahoj!"'])
      if (loop) first.inputs.body = {block:state('print',['i + 1'])}
      B.Events.setGroup(true)
      try {
        const block = B.serialization.blocks.append(first,w) as B.BlockSvg
        main.getInput('part4')!.connection!.connect(block.previousConnection!)
        requestAnimationFrame(() => { if (live && !block.isDisposed()) reveal(block) })
      } finally { B.Events.setGroup(false) }
    },report)
    mapping.current = initial
    const layer = document.createElementNS('http://www.w3.org/2000/svg', 'g')
    layer.style.pointerEvents = 'none'
    layer.classList.add('flowLinks')
    w.getCanvas().append(layer)
    let current: B.BlockSvg | null = null,
      source: { from: B.BlockSvg; port: Port } | null = null
    let frame = 0,
      live = true
    let available = ''
    let activeNames: ReturnType<typeof symbols> = new Map()
    let issueBlocks: {block:string,text:string}[] = []
    let findIndex = 0
    let needsHelp: B.Block | null = null
    // The names of an enclosing function depend on the chosen block.
    let surveyed = '', filledNow = new Set<string>()
    const survey = () => {
      const {hidden,auto} = filterRef.current
      const names = visibleNames(auto ? activeNames : refreshNames(w),current)
      const inputs = JSON.stringify([auto,available,[...names],[...hidden]])
      if (inputs !== surveyed) {
        surveyed = inputs
        filledNow = filledCategories(names,hidden,auto ? available : undefined)
        setFilled(filledNow)
      }
      return filledNow
    }
    const rewire = () => {
      wireParts(activeNames,latest.current.project.circuit)
      survey()
    }
    const required = (b: B.Block) => {
      const id = kind(b)
      const def=defs[b.getFieldValue('unit') || id]
      const sample = id === 'device' || id.startsWith('car_') || !def ? codeOf(b) : render(def)
      const deps = imports(available + '\n' + sample)
      const method = (b as any).shape?.op === 'method' && (b as any).shape.name
      const sensor = methods[method || (id.startsWith('sense_') ? id.slice(6) : '')]
      if (sensor) deps.push(...imports(available + '\n' + (sensors[sensor.type]?.model || 'I2C') + '()'))
      if (['on','off','toggle','write','read','analog','freq','duty','percent'].includes(id) || ['read_u16','value'].includes(method)) {
        const member = id === 'analog' || method === 'read_u16' ? 'ADC' : ['freq','duty','percent'].includes(id) ? 'PWM' : 'Pin'
        deps.push(...imports(available + '\n' + member + '()'))
      }
      if ((id.startsWith('wifi_') && id !== 'wifi_station') || ['isconnected','ifconfig'].includes(method))
        deps.push(...imports(available + '\nWLAN()'))
      if (id.startsWith('tm_') && !/from tm1637 import .*TM1637/.test(available)) deps.push('from tm1637 import TM1637')
      return deps.join(' · ')
    }
    function draw() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (live) {
          w.getCanvas().append(layer)
          areas.draw()
          paint(w, layer, connect)
          const {project,trace}=latest.current
          drawDebug(w,mapping.current,project.code,trace,project.breakpoints || [])
        }
      })
    }
    function clear() {
      source = null
      waiting(false)
      report('')
    }
    function close() {
      fly.hide()
      setGroup('')
      setQuery('')
    }
    // Changing the snippet height during a drag makes Blockly recalculate
    // scroll limits and shifts the socket away from the pointer.
    let pressed = false
    let deferred: B.BlockSvg | null | undefined
    let gesture=0
    let dropName: B.Field | undefined
    let dropSlot: B.BlockSvg | undefined
    function release(e: Event) {
      // Blockly checks the expression's connector. Also accept the pointer
      // itself over a blank, compatible socket on a small or zoomed workspace.
      if (pressed && e.type === 'pointerup' && w.isDragging()) {
        const {clientX:x,clientY:y} = e as PointerEvent
        // Name fields stay editable and keep the layout v2 serialization.
        for(const target of w.getAllBlocks(false)){
          const id=kind(target)
          if(!named.includes(id)&&!['range','rangeStep','for','pairs','global','increase','decrease','multiply'].includes(id))continue
          for(const input of target.inputList)for(const field of input.fieldRow){
            if(!(field instanceof B.FieldTextInput)||!field.name||
              !(field.name==='f0'||/^var\d+$/.test(field.name)||field.name==='f1'&&['pairs','asyncClimate'].includes(id)))continue
            const box=field.getSvgRoot()?.getBoundingClientRect()
            if(box?.width&&x>=box.left-3&&x<=box.right+3&&y>=box.top-4&&y<=box.bottom+4)dropName=field
          }
        }
        dropSlot = w.getAllBlocks(false).find(b => {
          if (!b.isShadow() || !b.type.startsWith('pi_slot') || b.getFieldValue('v')?.trim()) return false
          const box = b.getSvgRoot().getBoundingClientRect()
          return box.width > 0 && x >= box.left && x <= box.right && y >= box.top-4 && y <= box.bottom+4
        })
      }
      pressed = false
      if (deferred !== undefined) {
        const block = deferred
        deferred = undefined
        requestAnimationFrame(() => { if (live && !pressed && !block?.isDisposed()) mark(block) })
      }
    }
    // The last chosen command stays the place for inserting, even when a search field takes the focus.
    let anchor: B.BlockSvg | null = null
    function place(b: B.BlockSvg | null) {
      if (anchor && !anchor.isDisposed()) anchor.getSvgRoot().classList.remove('insertPlace')
      anchor = b
      b?.getSvgRoot().classList.add('insertPlace')
    }
    function mark(b: B.BlockSvg | null) {
      if (pressed) { deferred = b; return }
      current = b
      pick(b)
      survey()
      if (!b) {
        latest.current.select(undefined)
        return
      }
      const top = b.outputConnection ? b.getSurroundParent() || b : b
      const n = Number(Object.keys(mapping.current).find((k) => mapping.current[k] === top.id))
      latest.current.select({ id: kind(b), code: codeOf(b), line: n })
    }
    function generate(save = true) {
      if (save)
        for (const b of w.getAllBlocks(false)) {
          if (!b.data) continue
          const targets = links(b)
          for (const k of Object.keys(targets) as Port[]) {
            const dest = w.getBlockById(targets[k]!)
            const occupied =
              k === 'functions' ? b.getInputTargetBlock('part3') : k === 'next'
                ? b.getNextBlock()
                : k === 'yes'
                  ? b.getInputTargetBlock('body')
                  : ['else', 'elif'].includes(b.getNextBlock()?.type.slice(3) || '')
            if (!dest || dest.getParent() || occupied) join(w, b, k, null)
          }
        }
      const result = save ? syncImports(w, main) : compile(w, main)
      available = result.code.split('\n').filter(line => /^(from |import )/.test(line)).join('\n')
      if (needsHelp && (needsHelp.isDisposed() || result.visited.has(needsHelp.id) || !required(needsHelp))) {
        needsHelp = null
        if (!source) report('')
      }
      setHint(result.pre.length ? 'Chybí import · ' + result.pre.join(' · ') + ' · Doplní se s první změnou v blocích.' : '')
      const stops = remapStops(latest.current.project.breakpoints || [],mapping.current,result.mapping)
      if (save) mapping.current = result.mapping
      setIssues(result.diagnostics.map(d=>d.text))
      issueBlocks = result.diagnostics
      for (const b of w.getAllBlocks(false)) b.getSvgRoot().classList.toggle('needsValue',result.missing.has(b.id))
      count(result.disconnected)
      for (const b of w.getAllBlocks(false)) {
        if (!b.outputConnection || !b.getParent()) b.getSvgRoot().classList.toggle('outside', !result.visited.has(b.id))
      }
      refreshNames(w)
      activeNames = symbols(w, result.visited)
      rewire()
      if (save) {
        areas.draw()
        latest.current.change(result.code, {
          ...B.serialization.workspaces.save(w),
          version: 2,
          lines: result.mapping,
          spatial: result.spatial,
          issues: result.issues,
        },stops,'blocks:'+gesture)
        if (current && !current.isDisposed()) mark(current)
      }
      draw()
    }
    function connect(from: B.BlockSvg, port: Port) {
      close()
      if (port === 'next' && kind(from) === 'main' && !links(from).next) from = (from.getInputTargetBlock('part4') as B.BlockSvg) || from
      if (port === 'next') {
        while (from.getNextBlock()) from = from.getNextBlock()!
      }
      if (links(from)[port]) {
        join(w, from, port, null)
        clear()
        generate()
        return
      }
      if (port === 'no' && from.getInput('elseBody')) {
        report('Větev Jinak už máš v bloku. Přetáhni do ní příkazy.')
        return
      }
      if (port === 'yes' && from.getInputTargetBlock('body')) {
        report('Větev Ano má vložené příkazy. Nejprve je odpoj.')
        return
      }
      needsHelp = null
      source = { from, port }
      waiting(true)
      report('Vyber začátek volné skupiny · ' + captions[port])
    }
    function configure(b: B.BlockSvg) {
      b.customContextMenu = (opts) => {
        for(let i=opts.length-1;i>=0;i--) {
          if (!opts[i].enabled || /^(Nápověda|Help)$/.test(String(opts[i].text))) opts.splice(i,1)
        }
        const defaults=opts.splice(0)
        // An error here would leave the menu closed and the block stuck to the pointer.
        let info: ReturnType<typeof describeBlock> | undefined
        try { info = describeBlock(b) } catch (error) { console.error(error) }
        const items = info ? [{text:'ⓘ  Nápověda k bloku', enabled:true, callback:()=>showHelp(info!)}] : []
        if (!b.isInFlyout) {
          const n = Number(Object.keys(mapping.current).find(k=>mapping.current[k] === b.id))
          const {project,toggleStop}=latest.current
          if(n && stoppable(project.code).includes(n)) {
            const set = project.breakpoints?.includes(n)
            items.push({text:set ? '◯  Odebrat bod zastavení' : '●  Přidat bod zastavení',enabled:true,callback:()=>toggleStop(n)})
          }
        }
        opts.push(...items)
        const remove:typeof defaults=b.isInFlyout?[]:[...removalOptions(b),...importRemovalOptions(b)]
        const shape = (b as any).shape
        if (!b.isInFlyout && shape?.op === 'call') {
          const fn = refreshNames(w).get(b.getFieldValue('name'))
          if (fn?.id === 'def' && JSON.stringify(fn.args) !== JSON.stringify(shape.args)) {
            opts.splice(1, 0, {
              text: 'Aktualizovat parametry · ' + fn.name + '(' + fn.args.join(', ') + ')',
              enabled: true, callback: () => updateArguments(b, fn.args),
            })
          }
        }
        if (!b.outputConnection && !b.isInFlyout && (b.nextConnection || kind(b)==='main')) {
          const list: Port[] = kind(b) === 'if' ? ['next', 'yes', 'no'] : ['next']
          for (const port of list)
            opts.push({
              text: (links(b)[port] ? 'Odpojit šipku' : 'Připojit další skupinu šipkou') + (port==='next'?' · po této skupině':port==='yes'?' · větev Ano':' · větev Ne'),
              enabled: true,
              callback: () => connect(b, port),
            })
        }
        const deletion: typeof defaults=[]
        for(const item of defaults){
          const label=String(item.text)
          if(/vnější vstupy|externí vstupy/i.test(label))item.text='Zobrazit vstupy pod sebou'
          if(/vložené vstupy|vnitřní vstupy|inline vstupy|vstupy na řádku/i.test(label))item.text='Zobrazit vstupy vedle sebe'
          if(label===cs.DELETE_BLOCK||/^Smazat \d+ blok/.test(label)){
            item.text='Smazat blok i s jeho vstupy'
            deletion.push(item)
          }
          else opts.push(item)
        }
        opts.push(...remove,...deletion)
        for(const item of opts){
          if(typeof item.text!=='string')continue
          const label=document.createElement('span')
          label.className='blockAction '+(deletion.includes(item)?'deleteAction':
            item.text.includes('šipku')||item.text.includes('šipkou')?'linkAction':
            remove.includes(item)?'removeAction':'')
          label.textContent=item.text
          item.text=label
        }
      }
    }
    w.registerButtonCallback('explain-imports',()=>openWiki('p:bloky'))
    const asked={query:'',group:''}
    let picked=-1
    for(const key of activeSearchImports()){
      const member=key.split('.').at(-1)!, module=key.slice(0,-member.length-1)
      w.registerButtonCallback('add-'+module+'.'+member,()=>{
        B.Events.setGroup(true)
        try {
          syncImports(w,main,'from '+module+' import '+member)
          generate()
          // Reading a key belongs elsewhere than the question in the terminal.
          tools.current?.open(asked.group&&key===keyImport?keyGroup:asked.group,asked.query)
        } finally { B.Events.setGroup(false) }
      })
    }
    const offered=()=>(fly.isVisible() ? fly.getWorkspace().getTopBlocks(true) : []) as B.BlockSvg[]
    tools.current = {
      survey,
      rewire,
      release: () => {
        place(null)
        B.common.getSelected()?.unselect()
        mark(null)
      },
      choose: step => {
        const blocks=offered()
        if(!blocks.length)return
        picked=picked<0 ? (step>0 ? 0 : blocks.length-1) : (picked+step+blocks.length)%blocks.length
        blocks.forEach((b,i)=>b.getSvgRoot().classList.toggle('keyPick',i===picked))
        const b=blocks[picked], sheet=fly.getWorkspace(), metrics=sheet.getMetrics()
        const top=b.getRelativeToSurfaceXY().y*sheet.scale
        if(top<metrics.viewTop||top+b.height*sheet.scale>metrics.viewTop+metrics.viewHeight)
          sheet.scrollbar?.setY(top-metrics.scrollTop-20)
        const words=(b:B.Block):string=>b.inputList.flatMap(i=>[...i.fieldRow.filter(f=>!(f instanceof B.FieldImage)).map(f=>f.getText()),i.connection?.targetBlock()?.outputConnection?words(i.connection.targetBlock()!):'']).join(' ')
        setOption(words(b).replace(/\s+/g,' ').trim())
      },
      // Inserts the chosen block after the selected one, or at the end of its section.
      insert: () => {
        const blocks=offered(), option=blocks[Math.max(0,picked)]
        if(!option)return
        let selected=anchor&&!anchor.isDisposed()&&!anchor.isInFlyout&&anchor.workspace===w ? anchor : null
        while(selected?.outputConnection)selected=selected.getSurroundParent()
        const own=(b:B.Block):B.Block[]=>[b,...b.inputList.flatMap(i=>i.connection?.targetBlock()?.outputConnection ? own(i.connection.targetBlock()!) : [])]
        const search=document.activeElement as HTMLElement
        let message=''
        B.Events.setGroup(true)
        try{
          if(option.outputConnection){
            const slot=(selected ? own(selected) : []).flatMap(b=>b.inputList).find(i=>i.type===B.inputs.inputTypes.VALUE&&i.isVisible()&&i.connection&&
              (!i.connection.targetBlock()||i.connection.targetBlock()!.isShadow()&&!codeOf(i.connection.targetBlock()).replace('___','').trim())&&
              w.connectionChecker.doTypeChecks(i.connection,option.outputConnection!))
            if(!slot)message='Nejdřív vyber příkaz s prázdným políčkem.'
            else{
              const b=fly.createBlock(option)
              slot.connection!.connect(b.outputConnection!)
              b.select()
            }
          }else{
            const section=restrictedSection(option) ?? (kind(option)==='set' ? 2 : 4)
            const within=(b:B.Block|null):b is B.BlockSvg=>{
              const top=b&&outletSection(b,'next',edges(w))
              return !!b&&kind(b)!=='main'&&!!b.nextConnection&&(section===top||section===2&&top===4)
            }
            let place:B.Connection|null=selected&&within(selected) ? selected.nextConnection : null
            if(!place){
              place=main.getInput('part'+section)!.connection
              for(let b=place!.targetBlock();b?.nextConnection;b=b.getNextBlock())place=b.nextConnection
            }
            const empty=selected&&section===4&&(selected.getInput('body')?.connection)
            if(empty&&!empty.targetBlock())place=empty
            const b=fly.createBlock(option), after=place!.targetBlock()
            if(after)after.previousConnection!.disconnect()
            place!.connect(b.previousConnection!)
            if(after&&b.nextConnection)b.nextConnection.connect(after.previousConnection!)
            // An import or a part goes to its own section, the place in the program stays.
            if(section===4||!selected||outletSection(selected,'next',edges(w))!==4)b.select()
            reveal(b)
          }
        }finally{B.Events.setGroup(false)}
        picked=-1
        close()
        if(message)report(message)
        setOption(message||'Blok je vložený.')
        requestAnimationFrame(()=>search?.focus())
      },
      find: missing => {
        close()
        const issue = missing && issueBlocks.length ? issueBlocks[findIndex++ % issueBlocks.length] : null
        const blocks = missing ? [] : w.getTopBlocks(true).filter(b=>b.getSvgRoot().classList.contains('outside'))
        const b = issue ? w.getBlockById(issue.block) : blocks.length ? blocks[findIndex++ % blocks.length] : null
        if (b) { reveal(b); b.select(); mark(b) }
        if (issue) report(issue.text)
      },
      open: (g, q) => {
        asked.query=q
        asked.group=g
        if (!g && !q) {
          close()
          return
        }
        const { hidden, auto } = filterRef.current
        const idx = visibleNames(auto ? activeNames : refreshNames(w),current)
        const blocks = palette(g, q, idx, hidden, auto ? available : undefined)
        if (g === pathOf('imports')) {
          for (const line of compile(w, main).pre.reverse()) {
            const { id, fields } = matchLine(line)
            blocks.unshift({kind: 'block', ...state(id, fields), gap: 12})
          }
        }
        fly.show(blocks)
        picked=-1
        for (const b of fly.getWorkspace().getTopBlocks(false)) {
          configure(b)
          const need = required(b)
          b.getSvgRoot().classList.toggle('needsImport', !!need)
          if (need) b.setTooltip('Potřebuješ ' + need + '. ' + (defs[kind(b)]?.help || b.getTooltip() || ''))
        }
        setGroup(g)
        setQuery(q)
      },
      connect: (p) => connect(current || main, p),
      cancel: clear,
    }
    function receive(b: B.BlockSvg) {
      if (!source) return
      const msg = join(w, source.from, source.port, b)
      if (msg) {
        report(msg)
        return
      }
      clear()
      generate()
    }
    function pointer(e: PointerEvent) {
      gesture++
      dropName=undefined
      dropSlot = undefined
      if (e.button === 0 && !source) pressed = true
      const el = (e.target as Element).closest('.blocklyDraggable[data-id]')
      if (!el) {
        if ((e.target as Element).closest('.blocklyMainBackground')) place(null)
        return
      }
      const b = w.getBlockById(el.getAttribute('data-id')!)
      if (b && source) {
        e.preventDefault()
        e.stopPropagation()
        receive(b)
      }
    }
    function panWithWheel(e: WheelEvent) {
      if (e.ctrlKey || e.metaKey || (e.target as Element).closest('.blocklyFlyout')) return
      e.preventDefault()
      e.stopPropagation()
      if (w.isDragging()) return
      const {x, y} = B.browserEvents.getScrollDeltaPixels(e)
      w.scroll(w.scrollX - x, w.scrollY - y)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        clear()
        close()
      }
    }
    const el = host.current
    el.addEventListener('pointerdown', pointer, true)
    el.addEventListener('wheel', panWithWheel, {capture: true, passive: false})
    window.addEventListener('pointerup', release, true)
    window.addEventListener('pointercancel', release, true)
    window.addEventListener('blur', release)
    window.addEventListener('keydown', esc)
    w.getAllBlocks(false).forEach(configure)
    w.clearUndo()
    clear()
    mark(null)
    setGroup('')
    setQuery('')
    generate(false)
    if (lost) report('Uložené rozložení bloků nešlo načíst. Bloky jsou znovu sestavené z Pythonu.')
    const saved=viewport.current
    if(saved&&saved.session===session){
      w.setScale(saved.scale)
      w.scroll(saved.x,saved.y)
    }
    // A press may already be waiting for these blocks, so they are laid out at once.
    B.renderManagement.triggerQueuedRenders(w)
    areas.draw()
    B.renderManagement.triggerQueuedRenders(w)
    const handle = (e: any) => {
      if (!live) return
      if (e.type === B.Events.VIEWPORT_CHANGE || e.element === 'section') {
        draw()
        return
      }
      if (e.type === B.Events.SELECTED) {
        const b = w.getBlockById(e.newElementId)
        if (source && b?.previousConnection && !b.getParent()) {
          receive(b)
          return
        }
        if (b) place(b)
        mark(b)
        return
      }
      if (e.type === B.Events.BLOCK_DRAG) {
        areas.preview(e.isStart ? w.getBlockById(e.blockId) : null)
        if (e.isStart) {
          close()
        } else {
          close()
          const block = w.getBlockById(e.blockId)
          if(dropName && (block as any)?.shape?.op==='symbol' && !block?.getParent()){
            B.Events.setGroup(e.group||true)
            try{
              const name=block!.getFieldValue('name')
              // Assigning an existing name here must not rename references elsewhere.
              B.Events.disable()
              try { dropName.setValue(name) } finally { B.Events.enable() }
              if(dropName.getValue()===name)block!.dispose(false)
              generate()
            } finally {B.Events.setGroup(false);dropName=undefined}
            return
          }
          const socket = dropSlot && !dropSlot.isDisposed() && dropSlot.outputConnection?.targetConnection
          if (block?.outputConnection && !block.getParent() && socket &&
            dropSlot?.getRootBlock() !== block && w.connectionChecker.canConnect(socket,block.outputConnection,false))
            socket.connect(block.outputConnection)
          dropSlot = undefined
          B.Events.setGroup(e.group || true)
          try { areas.drop(block); generate() } finally { B.Events.setGroup(false) }
        }
        return
      }
      if (e.type === B.Events.CLICK && e.targetType === 'workspace') {
        close()
        return
      }
      if (
        e.isUiEvent ||
        ![B.Events.BLOCK_CHANGE, B.Events.BLOCK_MOVE, B.Events.BLOCK_CREATE, B.Events.BLOCK_DELETE].includes(
          e.type,
        )
      )
        return
      if (e.type === B.Events.BLOCK_CREATE) {
        for (const id of e.ids || []) {
          const b = w.getBlockById(id)
          if (!b) continue
          if (kind(b) === 'main' && b !== main) {
            b.setDeletable(true)
            b.dispose(false)
            continue
          }
          configure(b)
        }
      }
      if (e.type === B.Events.BLOCK_CREATE) {
        const b = w.getBlockById(e.blockId)
        const need = b && required(b)
        if (need && b) {
          needsHelp = b
          report('Potřebuješ ' + need + '. Import se doplní po zapojení příkazu nebo definice součástky.')
        }
      }
      if (w.isDragging()) {
        draw()
        return
      }
      const b = w.getBlockById(e.blockId)
      if (b && e.type === B.Events.BLOCK_CHANGE && e.element === 'mutation') restoreSlots(b)
      if (e.type === B.Events.BLOCK_CHANGE && e.element === 'field' && b && !e.isUiEvent) adjustField(b, e, w)
      if (current?.isDisposed()) mark(null)
      if (source?.from.isDisposed()) clear()
      B.Events.setGroup(e.group || true)
      try { generate() } finally { B.Events.setGroup(false) }
    }
    const timer = setTimeout(() => {
      if (live) w.addChangeListener(handle)
    }, 0)
    return () => {
      live = false
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      resize.disconnect()
      el.removeEventListener('pointerdown', pointer, true)
      el.removeEventListener('wheel', panWithWheel, true)
      window.removeEventListener('pointerup', release, true)
      window.removeEventListener('pointercancel', release, true)
      window.removeEventListener('blur', release)
      window.removeEventListener('keydown', esc)
      viewport.current={session,x:w.scrollX,y:w.scrollY,scale:w.scale}
      workspace.current = null
      tools.current = null
      areas.preview(null)
      if (host.current) {
        w.removeChangeListener(handle)
        w.cancelCurrentGesture()
        B.hideChaff()
        fly.hide()
        layer.remove()
        areas.remove()
        B.Events.disable()
        try { w.clear() } finally { B.Events.enable() }
        w.trashcan?.emptyContents()
      } else {
        w.dispose()
        stage.current = null
      }
    }
  }, [visible, version])
  useEffect(() => {
    const w = workspace.current
    if (!w || !visible) return
    const id = mapping.current[line]
    const b = id && w.getBlockById(id)
    w.highlightBlock(!tracing && id ? id : null)
    if (!b || !tracing) { lastJump.current = locate; return }
    const root = b.getSvgRoot()
    const cls=failure?'failedBlock':'executing'
    root.classList.add(cls)
    if(failure)b.setWarningText(failure,'execution')
    if (follow || locate !== lastJump.current) reveal(b)
    lastJump.current = locate
    return () => {
      root.classList.remove(cls)
      if(failure && !b.isDisposed())b.setWarningText(null,'execution')
    }
  }, [line,tracing,failure,follow,locate,visible,version])
  useEffect(()=>tools.current?.rewire(),[project.circuit])
  useEffect(()=>{
    const w=workspace.current
    if (w && visible) drawDebug(w,mapping.current,project.code,trace,project.breakpoints || [])
  },[trace,project.breakpoints,project.code,visible,version])
  if (!visible) return null
  const ports: Port[] = chosen && kind(chosen) === 'if' ? ['next', 'yes', 'no'] : ['next']
  function attached(port: Port) {
    let b = chosen || workspace.current?.getBlocksByType('pi_main', false)[0]
    if (!b || b.isDisposed()) return false
    if (port === 'next' && kind(b) === 'main' && !links(b).next) b = b.getInputTargetBlock('part4') || b
    if (port === 'next') while (b.getNextBlock()) b = b.getNextBlock()!
    return !!links(b)[port]
  }
  const showFlow = tracing ? !!path : !!pending || !!detached || issues.length > 0 || ports.some(attached)
  return (
    <div inert={project.layout?.draftBase!==undefined} className={'blockPanel'+(compact ? ' compact' : '')}
      onPointerMoveCapture={catchUp} onFocusCapture={catchUp}
      onPointerDownCapture={e=>{
        const inside=host.current?.contains(e.target as Node)
        if(!catchUp()||!inside)return
        // The block under the pointer was just replaced, its successor takes the press.
        e.preventDefault()
        e.stopPropagation()
        const {clientX,clientY,pointerId,pointerType,button,buttons,ctrlKey,shiftKey,altKey,metaKey}=e
        document.elementFromPoint(clientX,clientY)?.dispatchEvent(new PointerEvent('pointerdown',
          {bubbles:true,cancelable:true,composed:true,clientX,clientY,pointerId,pointerType,button,buttons,ctrlKey,shiftKey,altKey,metaKey}))
      }}>
      {helpInfo && <BlockHelp info={helpInfo} close={()=>showHelp(null)}/>}
      <div className="palette">
        <input
          aria-label="Hledat blok"
          placeholder="⌕  Hledat blok"
          value={query}
          aria-describedby="paletteKeys"
          title="Šipkami vyber blok, klávesou Enter ho vlož za vybraný příkaz"
          onChange={(e) => tools.current?.open('', e.target.value)}
          onKeyDown={(e) => {
            if (e.key==='ArrowDown' || e.key==='ArrowUp') tools.current?.choose(e.key==='ArrowDown' ? 1 : -1)
            else if (e.key==='Enter') tools.current?.insert()
            else if (e.key==='Escape' && !query && !group) tools.current?.release()
            else return
            e.preventDefault()
          }}
        />
        <span className="srOnly" id="paletteKeys">Šipkami vyber blok, klávesou Enter ho vlož za vybraný příkaz. Escape výběr zruší a další blok přijde na konec programu.</span>
        <span className="srOnly" role="status">{option}</span>
        <div className="paletteList">
        {tree.filter(({name}) => filled.has(name)).flatMap(({name, color, subs}) => {
          const inner = subs.filter(path => filled.has(path)), folds = !filters.auto && !!inner.length
          const open = !folds || unfolded.has(name) || within(group, name) && group !== name
          return [name, ...open ? inner : []].map(path => (
          <button
            key={path}
            data-path={path}
            title={path === name ? undefined : path}
            aria-expanded={folds && path === name ? open : undefined}
            className={(path === name ? '' : 'subgroup ') + (group === path ? 'chosen' : '')}
            onClick={e => {
              if (folds && path === name) unfold(old => {
                const next = new Set(old)
                if (group === path) next.delete(name)
                else next.add(name)
                return next
              })
              tools.current?.open(group === path ? '' : path, '')
              // From the keyboard continue straight to choosing a block.
              if (!e.detail && group !== path) {
                e.currentTarget.closest('.palette')!.querySelector('input')!.focus()
                tools.current?.choose(1)
              }
            }}
          >
            <i style={{ background: color }} />
            {shortName(path)}
            {folds && path === name && <span className="fold" aria-hidden="true">{open ? '▾' : '▸'}</span>}
          </button>))
        })}
        </div>
        <div className="paletteFilters">
          <button title="Viditelnost komponent" aria-label="Viditelnost komponent" aria-expanded={choosing}
            className={choosing || filters.hidden.size ? 'chosen' : ''}
            onClick={() => { tools.current?.open('', ''); choose(!choosing) }}>
            <Icon name="filter"/>
            {!!filters.hidden.size && filters.hidden.size}
          </button>
          <button title="Automaticky skrýt nedostupné bloky" aria-label="Jen dostupné bloky"
            aria-pressed={filters.auto} className={filters.auto ? 'chosen' : ''}
            onClick={() => applyFilters({...filters, auto: !filters.auto})}>
            <Icon name="eye"/>
          </button>
        </div>
        {choosing && <div className="componentPicker" onKeyDown={e => { if (e.key === 'Escape') choose(false) }}>
          <div><strong>Viditelné komponenty</strong><button aria-label="Zavřít výběr" onClick={() => choose(false)}>×</button></div>
          {Object.entries(components).map(([id, name]) =>
            <label key={id}><input type="checkbox" checked={!filters.hidden.has(id)} onChange={e => {
              const hidden = new Set(filters.hidden)
              if (e.target.checked) hidden.delete(id)
              else hidden.add(id)
              applyFilters({...filters, hidden})
            }}/>{name}</label>)}
          <div><button onClick={() => applyFilters({...filters, hidden: new Set()})}>Vše</button>
            <button onClick={() => applyFilters({...filters, hidden: new Set(Object.keys(components))})}>Nic</button>
            <button onClick={() => choose(false)}>Hotovo</button></div>
        </div>}
      </div>
      <div className="blockStage">
        {showFlow && <div className="flowBar">
          {tracing ? <span className="tracePath">{path}</span> : pending ? (
            <>
              <span>{notice}</span>
              <button onClick={() => tools.current?.cancel()}>Zrušit</button>
            </>
          ) : (
            <>
              {!chosen?.outputConnection && (!!detached || ports.some(attached)) &&
                ports.map((port) => (
                  <button
                    key={port}
                    title="Spojit šipkou se samostatnou skupinou"
                    onClick={() => tools.current?.connect(port)}
                  >
                    {attached(port) ? '× Odpojit · ' : '↗ '}
                    {port === 'next' ? (chosen ? 'Pokračovat' : 'Z main') : captions[port]}
                  </button>
                ))}
              <small title={issues.join(' ')}>
                {issues.length
                  ? <button className="problem" onClick={()=>tools.current?.find(true)}>⚠ Zkontroluj bloky</button>
                  : detached
                    ? <button onClick={()=>tools.current?.find(false)}>Mimo main · {detached}<span> · nespustí se</span> ↗</button>
                    : null}
              </small>
            </>
          )}
        </div>}
        {(hint || (!pending && notice)) && <div className="importHint" role="status">
          {(!pending && notice) || hint}
          {notice && !pending && <button onClick={() => report('')} aria-label="Zavřít radu">×</button>}
        </div>}
        <div className={'canvas' + (pending ? ' linking' : '')} ref={host} />
        <div className="zoom">
        <button title={compact ? 'Zobrazit knihovnu bloků' : 'Skrýt knihovnu bloků'}
          onClick={()=>{tools.current?.open('','');compactSet(!compact)}}><Icon name="leftPanel"/></button>
        {[
          ['↶', 'Zpět', () => travel(false)],
          ['↷', 'Znovu', () => travel(true)],
          ['−', 'Oddálit', () => workspace.current?.zoomCenter(-1)],
          ['+', 'Přiblížit', () => workspace.current?.zoomCenter(1)],
          [<Icon name="expand"/>, 'Zobrazit vše', () => workspace.current?.zoomToFit()],
          ['☷', 'Uspořádat', () => workspace.current?.cleanUp()],
        ].map(([label, title, action]: any) => (
          <button key={title} title={title} onClick={action}>
            {label}
          </button>
        ))}
        </div>
      </div>
    </div>
  )
}
