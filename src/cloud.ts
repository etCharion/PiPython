import { partIds } from './ProjectChoices'
import { platformOf, type Platform } from './platform'
import { initializeApp } from 'firebase/app'
import { browserLocalPersistence, browserSessionPersistence, browserPopupRedirectResolver, connectAuthEmulator, GoogleAuthProvider,
  initializeAuth, onAuthStateChanged, signInAnonymously, signInWithPopup, signOut } from 'firebase/auth'
import { collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, setDoc, deleteDoc,
  limit, orderBy, query, runTransaction, serverTimestamp, updateDoc, writeBatch, type Timestamp } from 'firebase/firestore/lite'
import { minutesLeft, TooSoon, type NewReport, type Report } from './reports'

export type Entry = {
  platform?:Platform, parts?:string[], color?:string, id:string, revision:number, name:string, description:string, tags:string, share:string,
  created:Timestamp, updated:Timestamp
}
export type Details = Pick<Entry, 'color'|'name'|'description'|'tags'>
export type Account = {uid:string, email:string, name:string}
export type Cloud = Awaited<ReturnType<typeof connect>>
export type Change = 'save'|'publish'|'revoke'|'delete'

const emulator = import.meta.env.DEV && import.meta.env.VITE_FIREBASE_EMULATORS === '1'
export async function connect() {
  const config = emulator ? {projectId:'demo-pipython',apiKey:'demo',authDomain:'demo-pipython.firebaseapp.com'}
    : import.meta.env.VITE_FIREBASE_CONFIG ? parseFirebaseConfig(import.meta.env.VITE_FIREBASE_CONFIG)
    : await fetch('/__/firebase/init.json', {cache:'no-store'}).then(r=>r.json())
  if (!config.apiKey || !config.projectId || !config.authDomain) throw Error('Konfigurace Firebase není úplná.')
  const app = initializeApp(config)
  const auth = initializeAuth(app, {persistence:browserSessionPersistence,popupRedirectResolver:browserPopupRedirectResolver})
  const db = getFirestore(app)
  if (emulator) {
    connectAuthEmulator(auth,'http://127.0.0.1:9099')
    connectFirestoreEmulator(db,'127.0.0.1',8080)
  }
  // Reports without an account use their own connection, so the app never looks signed in.
  async function asGuest() {
    const app = initializeApp(config,'reports')
    const auth = initializeAuth(app,{persistence:browserLocalPersistence})
    const db = getFirestore(app)
    if (emulator) {
      connectAuthEmulator(auth,'http://127.0.0.1:9099')
      connectFirestoreEmulator(db,'127.0.0.1',8080)
    }
    await auth.authStateReady()
    return {db,sign:async()=>(auth.currentUser || (await signInAnonymously(auth)).user).uid}
  }
  let connection:ReturnType<typeof asGuest>|undefined
  const reports = {
    async send(signed:boolean,{source,...report}:NewReport) {
      let target = db, uid = ''
      if (!signed) {
        const guest = await (connection ??= asGuest())
        uid = await guest.sign()
        target = guest.db
        const last = (await getDoc(doc(target,'reportLimits',uid))).data()?.last as Timestamp|undefined
        const minutes = last ? minutesLeft(last.toMillis()) : 0
        if (minutes) throw new TooSoon(minutes)
      }
      const ref = doc(collection(target,'reports'))
      const batch = writeBatch(target)
      batch.set(ref,{...report,project:!!source,signed,solved:false,created:serverTimestamp()})
      if (source) batch.set(doc(ref,'content/project'),{source})
      if (!signed) batch.set(doc(target,'reportLimits',uid),{last:serverTimestamp(),report:ref.id})
      await batch.commit()
    },
    admin: async(uid:string)=>(await getDoc(doc(db,'admins',uid))).exists(),
    async list() {
      const result = await getDocs(query(collection(db,'reports'),orderBy('created','desc'),limit(200)))
      return result.docs.map(d=>({...d.data(),id:d.id} as Report))
    },
    source: async(id:string)=>String((await getDoc(doc(db,'reports',id,'content/project'))).data()?.source ?? ''),
    solve: (id:string,solved:boolean)=>updateDoc(doc(db,'reports',id),{solved}),
    async remove(id:string) {
      const batch = writeBatch(db)
      batch.delete(doc(db,'reports',id,'content/project'))
      batch.delete(doc(db,'reports',id))
      await batch.commit()
    }
  }
  const projects = (uid:string)=>collection(db,'users',uid,'projects')
  return {
    reports,
    observe: (notify:(account:Account|null)=>void)=>onAuthStateChanged(auth,u=>notify(u && {uid:u.uid,email:u.email || 'Google',name:u.displayName || u.email || 'Google'})),
    async last(uid:string) {
      return (await getDoc(doc(db,'users',uid))).data()?.last as string|undefined
    },
    remember: (uid:string,last:string)=>setDoc(doc(db,'users',uid),{last}),
    async inbox(uid:string) {
      return (await getDocs(collection(db,'users',uid,'inbox'))).docs.map(d=>({
        id:d.id,name:String(d.data().name),updated:d.data().updated as Timestamp,platform:d.data().platform as Platform|undefined
      }))
    },
    bookmark: (uid:string,token:string,name:string,platform:Platform)=>setDoc(doc(db,'users',uid,'inbox',token),{name,platform,updated:serverTimestamp()}),
    remove: (uid:string,token:string)=>deleteDoc(doc(db,'users',uid,'inbox',token)),
    login: ()=>signInWithPopup(auth,new GoogleAuthProvider().setCustomParameters({prompt:'select_account'})),
    logout: ()=>signOut(auth),
    async list(uid:string) {
      const result = await getDocs(projects(uid))
      return result.docs.map(d=>({...d.data(),id:d.id} as Entry))
    },
    async read(uid:string,id:string) {
      const ref = doc(projects(uid),id)
      return runTransaction(db,async tx=>{
        const entry = await tx.get(ref)
        const content = await tx.get(doc(ref,'content/current'))
        if (!entry.exists() || !content.exists()) throw Error('Projekt už není dostupný.')
        return {entry:{...entry.data(),id} as Entry,source:content.data().source as string}
      })
    },
    async shared(token:string) {
      const snap = await getDoc(doc(db,'shares',token))
      if (!snap.exists() || snap.data().revoked) throw Error('Odkaz už není platný.')
      return snap.data().source as string
    },
    async change(uid:string, id:string, revision:number, action:Change, info:Details, source:string) {
      if (action !== 'delete' && action !== 'revoke') {
        if (!info.name.trim() || info.name.length>150) throw Error('Zadej název o délce 1 až 150 znaků.')
        if (new TextEncoder().encode(source).length>900000) throw Error('Projekt přesahuje 900 kB. V nabídce projektu zvol Stáhnout projekt.')
      }
      const ref = doc(projects(uid),id)
      const content = doc(ref,'content/current')
      return runTransaction(db,async tx=>{
        const snap = await tx.get(ref)
        const old = snap.data() as Entry|undefined
        if ((old?.revision ?? 0)!==revision)
          throw Error('Projekt se mezitím změnil nebo byl smazán. Ulož vlastní kopii nebo ho otevři znovu.')
        let share = old?.share || ''
        if (action!=='save' && share) {
          tx.set(doc(db,'shares',share),{revoked:true})
          share = ''
        }
        if (action==='delete') {
          tx.delete(content)
          tx.delete(ref)
        } else if (action==='revoke') {
          tx.update(ref,{share,revision:revision+1,updated:serverTimestamp()})
        } else {
          if (action==='publish') {
            share = crypto.randomUUID().replaceAll('-','')
            tx.set(doc(db,'shares',share),{owner:uid,source})
          }
          const project=JSON.parse(source)
          tx.set(ref,{...info,platform:platformOf(project),parts:partIds(project),share,revision:revision+1,created:old?.created ?? serverTimestamp(),updated:serverTimestamp()})
          tx.set(content,{source})
        }
        return {share,revision:revision+1}
      })
    }
  }
}

// GitHub Actions may receive just the quoted fields copied from inside the object.
export function parseFirebaseConfig(raw:string) {
  const text = raw.trim()
  return JSON.parse(text.startsWith('"') ? '{' + text + '}' : text)
}
