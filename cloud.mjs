// Run only with local emulators. Never use a real Google account.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { initializeApp, setLogLevel } from 'firebase/app'
import { connectFirestoreEmulator, getFirestore, getDoc, getDocs, setDoc, deleteDoc, updateDoc, writeBatch, doc, collection, serverTimestamp } from 'firebase/firestore/lite'

function database(uid,provider='google.com') {
  const db=getFirestore(initializeApp({projectId:'demo-pipython'},randomUUID()))
  connectFirestoreEmulator(db,'127.0.0.1',8080,uid?{mockUserToken:{sub:uid,firebase:{sign_in_provider:provider,identities:{}}}}:{})
  return db
}
// The emulator skips the rules for this token, as the console does.
const console_=()=>{
  const db=getFirestore(initializeApp({projectId:'demo-pipython'},randomUUID()))
  connectFirestoreEmulator(db,'127.0.0.1',8080,{mockUserToken:'owner'})
  return db
}
async function checkReports(a,owner,b,guest,denied){
  const uid=randomUUID(), anonymous=database(uid,'anonymous'), root=console_()
  const report=signed=>({kind:'problem',text:'Nejde simulace',info:'Chrome',project:false,signed,solved:false,created:serverTimestamp()})
  const send=(db,id,{data=report(false),source,limit=true,named=id}={})=>{
    const batch=writeBatch(db)
    batch.set(doc(db,'reports',id),data)
    if(source)batch.set(doc(db,'reports',id,'content/project'),{source})
    if(limit)batch.set(doc(db,'reportLimits',uid),{last:serverTimestamp(),report:named})
    return batch.commit()
  }
  const [one,two,three]=[randomUUID(),randomUUID(),randomUUID()]
  await denied(send(guest,one,{limit:false}))
  await denied(send(anonymous,one,{limit:false}))
  await denied(send(anonymous,one,{named:two}))
  await denied(send(anonymous,one,{data:report(true)}))
  await denied(send(anonymous,one,{data:{...report(false),text:'x'.repeat(3001)}}))
  await denied(send(anonymous,one,{source:'{}'}))
  await send(anonymous,one,{data:{...report(false),project:true},source:'{}'})
  await denied(send(anonymous,two))
  await denied(deleteDoc(doc(anonymous,'reportLimits',uid)))
  await denied(getDoc(doc(anonymous,'reports',one)))
  await setDoc(doc(root,'reportLimits',uid),{last:new Date(Date.now()-29*60000),report:one})
  await denied(send(anonymous,two))
  await setDoc(doc(root,'reportLimits',uid),{last:new Date(Date.now()-31*60000),report:one})
  await send(anonymous,two)
  await send(b,three,{data:report(true),limit:false})
  await send(b,randomUUID(),{data:report(true),limit:false})
  await denied(setDoc(doc(b,'reports',three,'content/project'),{source:'{}'}))
  await denied(getDocs(collection(b,'reports')))
  await denied(setDoc(doc(b,'admins','x'),{}))
  await setDoc(doc(root,'admins',owner),{})
  assert.equal((await getDocs(collection(a,'reports'))).size>=4,true)
  assert.equal((await getDoc(doc(a,'reports',one,'content/project'))).data().source,'{}')
  await updateDoc(doc(a,'reports',one),{solved:true})
  await denied(updateDoc(doc(a,'reports',one),{text:'Jiný text'}))
  await denied(updateDoc(doc(b,'reports',one),{solved:false}))
  await denied(deleteDoc(doc(b,'reports',one)))
  await deleteDoc(doc(a,'reports',one,'content/project'))
  await deleteDoc(doc(a,'reports',one))
  // An anonymous visitor has no access to the online projects.
  await denied(setDoc(doc(anonymous,'users',uid),{last:'one'}))
}
async function checkRules(){
  const owner=randomUUID(), path='users/'+owner+'/projects/one/content/current'
  const a=database(owner), b=database(randomUUID()), guest=database()
  const share='shares/'+randomUUID().replaceAll('-','')
  const denied=task=>assert.rejects(task,e=>e.code==='permission-denied')
  await setDoc(doc(a,path),{source:'private'})
  await setDoc(doc(a,share),{source:'snapshot',owner})
  assert.equal((await getDoc(doc(b,share))).data().source,'snapshot')
  await denied(getDoc(doc(b,path)))
  await denied(setDoc(doc(b,path),{source:'change'}))
  await denied(getDocs(collection(b,'users/'+owner+'/projects')))
  await denied(getDocs(collection(b,'shares')))
  await setDoc(doc(a,'users',owner),{last:'one'})
  const entry=platform=>({name:'Auto',description:'',tags:'',share:'',parts:[],platform,revision:1,created:serverTimestamp(),updated:serverTimestamp()})
  await setDoc(doc(a,'users',owner,'projects','two'),entry('picar'))
  await denied(setDoc(doc(a,'users',owner,'projects','three'),entry('jiné')))
  const token=randomUUID().replaceAll('-','')
  await setDoc(doc(a,'users',owner,'inbox',token),{name:'Auto',platform:'picar',updated:serverTimestamp()})
  await denied(setDoc(doc(a,'users',owner,'inbox',token),{name:'Auto',platform:'jiné',updated:serverTimestamp()}))
  await denied(getDoc(doc(b,'users',owner)))
  await denied(setDoc(doc(b,'users',owner),{last:'two'}))
  await denied(getDocs(collection(b,'users',owner,'inbox')))
  await denied(getDoc(doc(guest,share)))
  await denied(deleteDoc(doc(b,share)))
  await denied(setDoc(doc(a,share),{source:'overwrite',owner}))
  await denied(setDoc(doc(b,share),{revoked:true}))
  await setDoc(doc(a,share),{revoked:true})
  assert.deepEqual((await getDoc(doc(b,share))).data(),{revoked:true})
  await denied(setDoc(doc(b,share),{owner:'other',source:'reuse'}))
  await deleteDoc(doc(a,path))
  await checkReports(a,owner,b,guest,denied)
  console.log('Firestore access rules OK')
}

process.env.VITE_FIREBASE_EMULATORS='1'
const server=await createServer({server:{host:'127.0.0.1',port:5193,strictPort:true}})
await server.listen()
const base='http://127.0.0.1:5193/'
const browser=await chromium.launch({channel:'chrome'})
const button=(page,name)=>page.getByRole('button',{name,exact:true})
async function login(url) {
  const page=await browser.newPage({viewport:{width:1024,height:720}})
  page.setDefaultTimeout(12000)
  page.on('pageerror',console.error)
  page.on('dialog',d=>d.accept(d.type()==='prompt'?(d.defaultValue()?'Pokus':'Nová práce'):undefined))
  page.on('console',m=>{if(m.type()==='error') console.error(m.text().slice(0,200))})
  await page.goto(url)
  if(url===base) {
    await page.locator('header .project').click()
    await button(page,'Stmívač · Potenciometr a LED').click()
    await page.locator('.simMode select').first().selectOption('gradual')
  }
  const popup=page.waitForEvent('popup')
  await page.locator(url===base?'header .cloudButton':'.cloud .cloudButton').click()
  await signIn(await popup)
  await page.locator('.welcome').getByText('Nový projekt').waitFor()
  if(url===base) await button(page,'Ponechat rozdělanou práci').click()
  return page
}
async function signIn(auth) {
  await auth.waitForLoadState('load')
  for(let n=0;n<3 && !(await auth.locator('#email-input').isVisible());n++){
    await auth.getByText('Add new account').click()
    await auth.locator('#email-input').waitFor({timeout:1500}).catch(()=>{})
  }
  await auth.locator('#email-input').fill(randomUUID()+'@example.com')
  await auth.locator('#sign-in').click()
}
const close=page=>page.locator('.cloudModal > button').click()
const saved=page=>page.locator('.cloudButton small').filter({hasText:'Uloženo'}).waitFor()
try {
  setLogLevel('silent')
  await checkRules()
  const a=await login(base)
  await a.locator('header .project').click()
  await a.locator('.cloud summary').click()
  await a.getByTitle('Modrá',{exact:true}).click()
  await a.locator('.cloud details').evaluate(el=>el.open=true)
  await a.getByLabel('Název projektu').fill('Před přihlášením')
  await a.locator('.cloud textarea').fill('Soukromá poznámka')
  await a.getByPlaceholder('1. ročník, smyčky').fill('LED, první')
  await close(a)
  await button(a,'Simulovat').click()
  await saved(a)
  await button(a,'Zastavit').click()
  await a.locator('header .project').filter({hasText:'Pokus'}).waitFor()
  await a.locator('header .project').click()
  await a.locator('.cloud article').getByText('Soukromá poznámka').waitFor()
  assert.equal(await a.locator('.cloud article').first().evaluate(el=>el.style.backgroundColor),'rgb(227, 239, 255)')
  await a.screenshot({path:'.test-cloud.png'})
  await a.locator('.cloud details').evaluate(el=>el.open=true)
  await a.getByLabel('Název projektu').fill('Přenos')
  await close(a)
  // Fake only the USB endpoint. Exercise the real connect, compile and raw REPL code.
  await a.evaluate(()=>{
    let controller, command=''
    const reply=s=>controller.enqueue(new TextEncoder().encode(s))
    const port={
      async open(){},
      readable:new ReadableStream({start(c){controller=c}}),
      writable:new WritableStream({write(bytes){
        const s=new TextDecoder().decode(bytes)
        if(s==='\r\x01'){command='';reply('raw REPL; CTRL-B to exit\n>')}
        else if(s==='\x04'){
          const output=command.includes('sys.implementation')?'micropython':
            command.includes('os.listdir')?'["test.py"]':''
          reply('OK'+output+'\x04\x04>')
        } else command+=s
      }})
    }
    Object.defineProperty(navigator,'serial',{value:{requestPort:async()=>port}})
  })
  await button(a,'Nahrát na Pico').click()
  await button(a,'Vybrat USB port').click()
  await a.locator('.modal').getByText('test.py').waitFor()
  await button(a,'Spustit na Pico').click()
  await saved(a).catch(async e=>{console.error(await a.locator('footer').innerText());throw e})
  await a.locator('header .project').click()
  await a.locator('.cloud article').getByText('Přenos').waitFor()
  assert.equal(await a.locator('.cloud article').count(),1)
  await a.locator('.cloud details').evaluate(el=>el.open=true)
  await a.getByLabel('Název projektu').fill('Pokus')
  const filter=a.getByLabel('Součástka',{exact:true})
  await filter.selectOption('pump')
  assert.equal(await a.locator('.ownProject').count(),0)
  await filter.selectOption('led')
  assert.equal(await a.locator('.ownProject').count(),1)
  await a.getByRole('button',{name:/^Štítky/}).click()
  assert.equal(await a.getByRole('checkbox',{name:'LED',exact:true}).count(),0)
  await filter.selectOption('')
  await a.getByRole('checkbox',{name:'první',exact:true}).check()
  await a.keyboard.press('Escape')
  await button(a,'Sdílet odkazem').click()
  const url=await a.getByLabel('Odkaz na kopii').inputValue()
  await a.locator('.cloud details').evaluate(el=>el.open=true)
  await a.getByLabel('Název projektu').fill('Změněný')
  await button(a,'Uložit online').click()
  await a.locator('.cloud article').getByText('Změněný').waitFor()
  const b=await login(url)
  await button(b,'Otevřít kopii').click()
  await b.locator('header .project').filter({hasText:'Kopie · Pokus'}).waitFor()
  await button(b,'Uložit').click()
  await saved(b)
  await b.locator('header .project').click()
  assert.equal(await b.locator('.cloud textarea').inputValue(),'')
  await button(b,'Vlastní').click()
  await b.locator('.cloud article').getByText('Kopie · Pokus').waitFor()
  assert.equal(await b.locator('.cloud article').count(),1)
  await button(b,'Sdílené').click()
  await button(b,'Kopírovat do vlastních').click()
  await b.locator('.cloud article').nth(1).waitFor()
  await button(b,'Sdílené').click()
  await button(b,'Odebrat').click()
  await button(b,'Odebrat').waitFor({state:'hidden'})
  await button(a,'Zrušit odkaz').click()
  await a.getByLabel('Odkaz na kopii').waitFor({state:'hidden'})
  await close(b)
  await b.goto(url)
  await button(b,'Otevřít kopii').click()
  await b.getByText('Odkaz už není platný.').waitFor()
  await button(a,'Vlastní').click()
  await a.locator('article .tile').click()
  await a.locator('header .project').click()
  assert.equal(await a.locator('.cloud textarea').inputValue(),'Soukromá poznámka')
  await button(a,'Vlastní').click()
  await button(a,'Duplikovat').click()
  await a.locator('article').nth(1).waitFor()
  await button(a,'Upravit Kopie · Změněný').click()
  await a.getByLabel('Upravit název').fill('Jiný')
  await button(a,'Uložit změny').click()
  await a.locator('article').filter({hasText:'Jiný'}).getByText('Smazat').click()
  await a.locator('article').nth(1).waitFor({state:'hidden'})
  await a.reload()
  await a.getByRole('button',{name:/^Pokračovat v projektu Změněný/}).click()
  assert.equal(await a.locator('.simMode select').first().inputValue(),'gradual')
  assert.equal(await a.getByLabel('Potenciometr',{exact:true}).inputValue(),'50')
  await a.locator('header .project').click()
  await button(a,'Vlastní').click()
  await button(a,'Smazat').click()
  await a.getByText('Zatím nemáš uložený žádný projekt.').waitFor()
  await close(a)
  await button(a,'Nový projekt').click()
  await a.getByLabel('Název nového projektu').fill('Nová práce')
  await a.getByTitle('Zelená',{exact:true}).click()
  await button(a,'Vytvořit projekt').click()
  await a.locator('header .project').filter({hasText:'Nová práce'}).waitFor()
  await saved(a)
  // Switching keeps the old account until the new sign-in succeeds and hides its projects afterwards.
  await a.locator('header .cloudButton').click()
  const switching=a.waitForEvent('popup')
  await button(a,'Přepnout účet').click()
  await signIn(await switching)
  await a.locator('.welcome').getByText('Nový projekt').waitFor()
  await a.locator('.modal > button').click()
  assert.equal(await a.locator('header .project').filter({hasText:'Nová práce'}).count(),0)
  await a.locator('header .project').click()
  await button(a,'Vlastní').click()
  await a.getByText('Zatím nemáš uložený žádný projekt.').waitFor()
  await close(a)
  await a.locator('header .cloudButton').click()
  await button(a,'Odhlásit se').click()
  await a.locator('.cloudButton').filter({hasText:'Přihlásit se'}).waitFor()
  // Reports work without an account, but only once per half an hour.
  const report=async()=>{
    await a.locator('.report textarea').fill('Nejde mi simulace')
    await button(a,'Odeslat').click()
  }
  await button(a,'Nahlásit problém nebo nápad').click()
  await report()
  await a.getByText('Díky! Hlášení je odeslané.').waitFor()
  await report()
  await a.getByText('Zkus to za 30 min').waitFor()
  assert.equal(await a.locator('.report textarea').inputValue(),'Nejde mi simulace')
  assert.equal(await a.locator('header .cloudButton').filter({hasText:'Přihlásit se'}).count(),1)
  console.log('Google emulator, autosave, metadata, sharing, revocation, deletion, account switch and logout OK')
} finally {
  await browser.close()
  await server.close()
}
