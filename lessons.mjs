// Rebuild using only the visible tutorial. Read the original solely for the final comparison.
import {chromium} from 'playwright'
import {preview} from 'vite'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const server=await preview({preview:{host:'127.0.0.1'}})
const browser=await chromium.launch({channel:'chrome'})
const p=await browser.newPage({viewport:{width:1024,height:720},serviceWorkers:'block'})
p.setDefaultTimeout(5000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('dialog',d=>d.accept())
const button=name=>p.getByRole('button',{name,exact:true}).first()
const click=name=>button(name).click()
const hole=id=>p.locator('[data-hole="'+id+'"]').click()
async function save(){
  const download=p.waitForEvent('download')
  await click('Uložit')
  return JSON.parse(await readFile(await (await download).path(),'utf8'))
}
function normalize({code,circuit}){
  const parts=circuit.parts.map(({type,pins,value})=>({type,pins,value}))
  return {code:code.trim().replaceAll(/\n+/g,'\n'),parts,wires:circuit.wires.map(({a,b})=>[a,b])}
}
try{
  await p.goto(server.resolvedUrls.local[0])
  await p.locator('.brand').click()
  const names=await p.locator('.modal .exampleTitle').allTextContents()
  assert.equal(names.length,38)
  for(const name of names){
    console.log(name)
    await click(name)
    const expected=await save()
    await click('Výuka')
    await p.locator('.courseHead summary').click()
    await click('Vymazat obojí')
    const blank=await save()
    assert.deepEqual(normalize(blank),{parts:[],wires:[],code:''})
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
          const pin=end.match(/\(pin (\d+)\)/)
          await hole(pin?'P'+pin[1]:end)
        }
      }
      assert.notEqual(await hint.innerText(),text,await p.locator('.pinned').innerText())
    }
    await click('Python')
    const editor=p.locator('.cm-content')
    await editor.click()
    let count=0
    while(await p.locator('.courseBody pre').count()){
      const snippet=await p.locator('.courseBody pre').textContent()
      await editor.focus()
      await p.keyboard.press('Control+End')
      await p.keyboard.insertText((count?'\n':'')+snippet)
      count++
      await click('Další ›')
    }
    assert.ok(count>=2)
    assert.deepEqual(normalize(await save()),normalize(expected))
    await click('Bloky')
    await p.locator('.canvas .pieCanvas [data-id]').first().waitFor({state:'attached'})
    assert.deepEqual(normalize(await save()),normalize(expected))
    assert.deepEqual(errors,[])
    await p.locator('.brand').click()
  }
  console.log('Všechny návody sestaveny od nuly.')
}finally{
  await browser.close()
  await server.close()
}
