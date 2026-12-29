import type { Timestamp } from 'firebase/firestore/lite'

export type ReportKind = 'problem'|'idea'
export type Report = {id:string,kind:ReportKind,text:string,info:string,project:boolean,signed:boolean,solved:boolean,created:Timestamp}
export type NewReport = {kind:ReportKind,text:string,info:string,source:string}
export type Draft = {kind:ReportKind,text:string,project:boolean}

export const emptyDraft:Draft = {kind:'problem',text:'',project:false}
export const reportNames:Record<ReportKind,string> = {problem:'Problém',idea:'Nápad'}
// The same limits are in firestore.rules.
export const reportLimits = {least:5,text:3000,info:2000,source:900000,pause:30*60000}

// Minutes until another report without an account, at least one while the pause lasts.
export const minutesLeft = (last:number,now=Date.now())=>Math.max(0,Math.ceil((last+reportLimits.pause-now)/60000))

export function reportInfo(v:{build:string,platform:string,view:string,failure:string,browser:string,width:number,height:number}) {
  return [
    'Verze: '+v.build,
    'Deska: '+v.platform,
    'Zobrazení: '+v.view,
    'Okno: '+v.width+' × '+v.height,
    'Prohlížeč: '+v.browser,
    ...(v.failure?['Chyba: '+v.failure]:[]),
  ].join('\n').slice(0,reportLimits.info)
}

export function checkReport(text:string,source='') {
  const length=text.trim().length
  if (length<reportLimits.least) return 'Napiš prosím aspoň pár slov.'
  if (length>reportLimits.text) return 'Text může mít nejvýše '+reportLimits.text+' znaků.'
  if (new TextEncoder().encode(source).length>reportLimits.source) return 'Projekt je na přiložení moc velký. Odešli hlášení bez něj.'
  return ''
}

export class TooSoon extends Error {
  constructor(minutes:number) {
    super('Bez přihlášení jde poslat jedno hlášení za půl hodiny. Zkus to za '+minutes+' min, nebo se přihlas.')
  }
}

export function explainReport(e:any) {
  if (e instanceof TooSoon) return e.message
  if (navigator.onLine===false) return 'Jsi offline. Text tu zůstane, odešli ho po připojení.'
  if (['auth/operation-not-allowed','auth/admin-restricted-operation'].includes(e?.code))
    return 'Hlášení bez přihlášení teď není zapnuté. Přihlas se, nebo text zkopíruj a předej učiteli.'
  return 'Nepodařilo se to'+(e?.code?' ('+e.code+')':'')+'. Zkus to znovu, nebo text zkopíruj a předej učiteli.'
}
