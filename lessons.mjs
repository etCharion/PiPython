// node lessons.mjs [--picar] [--part=1/4] [part of a name]
// Rebuild using only the visible tutorial. Read the original solely for the final comparison.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {readFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const car=process.argv.includes('--picar')
const [part,parts]=(process.argv.find(a=>a.startsWith('--part='))?.slice(7)||'1/1').split('/').map(Number)
const only=process.argv.slice(2).find(a=>!a.startsWith('--'))
const server=await createServer({cacheDir:join(tmpdir(),'pipython-lessons-'+(car?'car':'pico')+part),server:{host:'127.0.0.1',hmr:false},plugins:[{
  name:'lesson-test',
  resolveId(id){if(id==='/lesson-blockly.js')return id},
  load(id){if(id==='/lesson-blockly.js')return "import * as B from 'blockly/core'; export default B"}
}]})
await server.listen()
const browser=await chromium.launch({channel:'chrome'})
const p=await browser.newPage({viewport:{width:1024,height:720},serviceWorkers:'block'})
p.setDefaultTimeout(5000)
const errors=[]
p.on('console',m=>m.text().startsWith('ČEKÁNÍ')&&console.log(m.text()))
p.on('pageerror',e=>errors.push(e.message))
p.on('dialog', d => d.accept(d.defaultValue()))
const button=name=>p.getByRole('button',{name,exact:true}).first()
const click=name=>button(name).click()
const hole=id=>p.locator('[data-hole="'+id+'"]').click()
async function save(){
  const download=p.waitForEvent('download')
  await click('Uložit')
  return JSON.parse(await readFile(await (await download).path(),'utf8'))
}
function normalize({code,circuit,car:setup}){
  const parts=circuit.parts.map(({type,pins,value})=>({type,pins,value}))
  return {code:code.trim().replaceAll(/\n+/g,'\n'),parts,wires:circuit.wires.map(({a,b})=>[a,b]),...(car?{car:setup}:{})}
}
try{
  await p.exposeFunction('selectBranch',text=>p.locator('.blocklyMenuItem').getByText(text,{exact:true}).click())
  if(car)await p.addInitScript(()=>localStorage.setItem('pipython:platform','picar'))
  await p.goto(server.resolvedUrls.local[0])
  await p.locator('.brand').click()
  const names=await p.locator('.modal .exampleTitle').allTextContents()
  assert.equal(names.length,car?64:38)
  const failures=[]
  for(const name of names.filter((n,i)=>only?new RegExp(only).test(n):i%parts===part-1)){
    console.log(name)
    try{
      await click(name)
      const expected=await save()
      await click('Bloky')
      await click('Výuka')
      await p.locator('.courseHead summary').click()
      await click(car&&!expected.circuit.parts.length?'Vymazat kód a obnovit místnost':'Vymazat obojí')
      const blank=await save()
      assert.deepEqual(normalize(blank),{parts:[],wires:[],code:'',...(car?{car:expected.car}:{})})
      if(await button('Sestavit na poli').count())await click('Sestavit na poli')
      while(await p.locator('.pinned').count()){
        const hint=p.locator('.pinned [role=status]')
        if((await hint.innerText()).includes('Shoda se vzorem')){
          await click('Další krok výuky')
          continue
        }
        const text=await hint.innerText()
        if(text.includes('Součástka')){
          const [,title,id]=text.match(/→ (.+) a klikni na (\w+)\./)
          await click('＋ Součástka')
          await p.locator('.catalog input[type=search]').fill(title)
          await p.locator('.partGrid strong').getByText(title,{exact:true}).first().click()
          await hole(id)
          const resistance=(await hint.innerText()).match(/odpor z \d+ na (\d+)/)
          if(resistance)await p.getByLabel('Odpor',{exact:true}).last().fill(resistance[1])
        }else{
          const ends=(await p.locator('.pinned b').innerText()).split('. ').slice(1).join('. ').split(' → ')
          for(const end of ends){
            const pin=end.match(/\((?:pin|vývod) (\d+)\)/)
            await hole(pin?'P'+pin[1]:end)
          }
        }
        assert.notEqual(await hint.innerText(),text,await p.locator('.pinned').innerText())
      }
      await p.evaluate(()=>{window.lessonPlaced=new Map()})
      let count=0
      while(await p.locator('.lessonGuide').count()){
        await p.locator('.lessonGuide summary').click()
        count+=await p.evaluate(assemble)
        await click('Další ›')
      }
      assert.ok(count>=2)
      const result=await save()
      assert.deepEqual(normalize(result),normalize(expected))
      assert.ok(result.layout?.version===2)
      assert.equal(await p.locator('.cm-content:visible').count(),0)
      assert.equal(await p.locator('.courseBody .chapter').count(),0)
      console.log('Z palety připojeno '+count+' bloků OK')
      assert.deepEqual(errors,[])
    }catch(error){
      failures.push(name)
      console.error('CHYBA',name,error.message.slice(0,1200))
      errors.length=0
      await p.reload()
    }
    await p.locator('.brand').click()
  }
  assert.deepEqual(failures,[])
  console.log('Všechny návody sestaveny od nuly.')
}finally{
  await browser.close()
  await server.close()
}
// Run only in the local Playwright page. Use Blockly for the same palette,
// editable fields, + controls and connections as in the visual editor.
// Never load a solution into the editor or copy the preview's block state.
async function assemble(){
  const B=(await import('/lesson-blockly.js')).default
  const workspaces=B.common.getAllWorkspaces().filter(w=>w.rendered)
  const w=workspaces.find(w=>w.getCanvas().classList.contains('pieCanvas'))
  const sample=workspaces.find(w=>w.getCanvas().closest('.lessonBlocks'))
  const main=w.getBlocksByType('pi_main',false)[0]
  const fly=w.getFlyout()
  const guide=document.querySelector('.lessonGuide')
  const check=(ok,message)=>{if(!ok)throw Error(message)}
  const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  // A busy computer needs more than one frame before the click on the menu reaches the block.
  const soon=async test=>{for(let i=0;i<120&&!test();i++)await frame()}
  const fields=b=>b.inputList.flatMap(i=>i.fieldRow)
  const plus=(block,key)=>{
    const icon=block.getInput(key)?.fieldRow.find(f=>f instanceof B.FieldImage)
    check(icon,block.type+' · chybí + pro '+key)
    icon.showEditor_()
  }
  const slots=b=>b.inputList.filter(i=>i.type===B.inputs.inputTypes.VALUE)
  const stack=b=>b?[b,...b.inputList.flatMap(i=>i.type===B.inputs.inputTypes.STATEMENT?
    stack(i.connection.targetBlock()):[]),...stack(b.getNextBlock())]:[]
  const instructions=[...guide.querySelectorAll('ol>li')]
  const models=sample.getTopBlocks(true).flatMap(stack)
  check(models.length===instructions.length,'Počet příkazů v obrázku a seznamu se liší')
  const placed=window.lessonPlaced??=new Map()
  if(!placed.size)check(w.getAllBlocks(false).length===1,'Neprázdná plocha po restartu')
  const section=['Importy knihoven','Připojení komponent','Počáteční proměnné','Funkce','Program · main']
  let count=0
  function match(b,ref){
    if(b.type!==ref.type||!!b.outputConnection!==!!ref.outputConnection)return false
    if(b.type==='pi_list')return !!slots(ref).length===!!slots(b).length
    if(b.type!=='pi_value')return true
    if(b.shape.op!==ref.shape.op)return false
    if(b.shape.op==='binary')return b.shape.check===ref.shape.check
    return b.shape.name===ref.shape.name
  }
  async function take(group,ref,socket){
    check(ref.type!=='pi_raw','Návod požaduje textový blok')
    // A category of a newly named part appears after the next redraw.
    const find=()=>[...document.querySelectorAll('.paletteList button')].find(t=>t.dataset.path===group)
    const limit=performance.now()+2000
    while(!find()&&performance.now()<limit)await frame()
    const tab=find()
    check(tab,'Chybí kategorie '+group)
    if(tab.classList.contains('chosen')){tab.click();await frame()}
    tab.click()
    let options=fly.getWorkspace().getTopBlocks(false)
    let choice=options.find(b=>match(b,ref))
    // A part named a moment ago is offered only after the redraw as well.
    const started=performance.now()
    while(!choice&&performance.now()<limit){
      await frame()
      tab.click()
      if(!fly.isVisible())tab.click()
      options=fly.getWorkspace().getTopBlocks(false)
      choice=options.find(b=>match(b,ref))
    }
    if(performance.now()-started>5)console.log('ČEKÁNÍ',ref.type,Math.round(performance.now()-started))
    check(choice,group+' · chybí '+ref.type+' '+(ref.shape?.name??'')+' · '+options.map(b=>b.toString()).join(' / '))
    const b=fly.createBlock(choice)
    tab.click()
    const plug=b.outputConnection||b.previousConnection
    check(socket&&(!socket.isConnected()||socket.targetBlock().isShadow()),'Obsazený cíl '+group)
    check(w.connectionChecker.canConnect(socket,plug,false),'Nekompatibilní vstup '+group+' '+b.type)
    socket.connect(plug)
    check(plug.targetConnection===socket,'Nepřipojený blok '+b.type)
    count++
    b.select()
    await frame()
    return b
  }
  function fill(field,v){
    if(field.getValue()===v)return
    if(field instanceof B.FieldDropdown){
      const opts=field.getOptions(false)
      check(opts.some(o=>o[1]===v),field.name+' · chybí '+v+' v '+opts.map(o=>o[1]))
      field.onItemSelected_(null,{getValue:()=>v})
    }else{
      check(field instanceof B.FieldTextInput,'Pole není upravitelné '+field.name+' '+v)
      field.setValue(v)
    }
    check(field.getValue()===v,field.name+' · odmítnutá hodnota '+v)
  }
  async function configure(b,ref,groups){
    for(const f of fields(ref)){
      if(!f.name||!(f instanceof B.FieldDropdown||f instanceof B.FieldTextInput))continue
      if(!b.getField(f.name)){
        if(f.name.startsWith('member'))plus(b,'imports')
        if(f.name.startsWith('var'))plus(b,'addVariable')
      }
      const field=b.getField(f.name)
      check(field,b.type+' · chybí pole '+f.name)
      fill(field,f.getValue())
      if(b.type==='pi_device'||b.type==='pi_import')await frame()
    }
    for(const [i,count] of (ref.form?.terms??[]).entries()){
      if(!b.form.terms[i]&&b.form.terms.length<=i){
        plus(b,'branch')
        await frame()
        await window.selectBranch('Jinak pokud')
        await soon(()=>b.form.terms.length>i)
        check(b.form.terms.length>i,'Nepřibyla větev Jinak pokud')
      }
      while(b.form.terms[i]<count){
        const before=b.form.terms[i]
        plus(b,'more'+i)
        await frame()
        check(b.form.terms[i]>before,'Nepřibyla podmínka')
      }
    }
    while(slots(b).length<slots(ref).length){
      const n=slots(b).length
      if(b.type==='pi_range'){
        plus(b,'addRange')
        await frame()
        await window.selectBranch(slots(ref).length===3?'Přidat krok':'Přidat začátek')
        await soon(()=>slots(b).length>n)
      }else plus(b,'close')
      check(slots(b).length>n,'Nepřibyl vstup '+b.type)
    }
    for(const input of slots(ref)){
      const child=input.connection.targetBlock()
      const socket=b.getInput(input.name)?.connection
      check(socket&&child,'Chybí políčko '+input.name+' v '+b.type)
      if(child.isShadow()){
        const v=child.getFieldValue('v')
        check(/^(-?\d+(\.\d+)?|".*"|'.*'|True|False|SSID|PASSWORD|)$/.test(v),'Výraz mimo bloky '+v)
        fill(socket.targetBlock().getField('v'),v)
      }else{
        const group=groups.shift()
        // Some pin lists and Wi-Fi fields already come with their parent.
        const preset=socket.targetBlock()
        const value=preset&&!preset.isShadow()&&match(preset,child)?preset:await take(group,child,socket)
        await configure(value,child,groups)
      }
    }
  }
  for(const [i,li] of instructions.entries()){
    const n=li.value,ref=models[i]
    const dest=li.querySelector('strong').innerText
    const groups=[...li.querySelectorAll('b')].map(e=>e.innerText)
    const group=groups.shift()
    try{
      let block=placed.get(n)
      if(!block){
        const first=section.indexOf(dest.replace('Začni v části ',''))
        const parent=placed.get(Number(dest.split(' ').at(-1)))
        const nth=dest.match(/(\d+)\. větve Jinak pokud/)?.[1]
        const key=nth?'elifBody'+nth:dest.includes('Jinak')?'elseBody':dest.includes('finally')?'finallyBody':'body'
        const socket=first>=0?main.getInput('part'+first).connection:
          dest.startsWith('Připoj pod')?parent.nextConnection:parent.getInput(key)?.connection
        block=await take(group,ref,socket)
        placed.set(n,block)
        await configure(block,ref,groups)
        check(!groups.length,'Nevyužité nabídky '+groups)
      }else check(dest.startsWith('Doplň větev'),'Nečekaný opakovaný příkaz')
      for(const [key,text] of [['elseBody','Jinak'],['finallyBody','vždy nakonec (finally)']]){
        if(!ref.getInputTargetBlock(key)||block.getInput(key))continue
        plus(block,'branch')
        await frame()
        const item=[...document.querySelectorAll('.blocklyMenuItem')].find(e=>e.textContent.trim()===text)
        check(item,'Chybí volba '+text)
        await window.selectBranch(text)
        await soon(()=>block.getInput(key))
        check(block.getInput(key),'Chybí větev '+text)
      }
      await frame()
    }catch(error){throw Error(n+'. '+dest+' · '+group+' · '+ref.toString()+' · '+error.stack)}
  }
  return count
}
