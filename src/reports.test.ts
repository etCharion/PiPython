import { expect, it } from 'vitest'
import rules from '../firestore.rules?raw'
import { TooSoon, checkReport, explainReport, minutesLeft, reportInfo, reportLimits } from './reports'

it('počítá zbývající půlhodinu', () => {
  expect(minutesLeft(0,0)).toBe(30)
  expect(minutesLeft(0,29*60000+1)).toBe(1)
  expect(minutesLeft(0,30*60000)).toBe(0)
})
it('kontroluje délku textu a projektu', () => {
  expect(checkReport('  ab  ')).toContain('pár slov')
  expect(checkReport('Nejde simulace')).toBe('')
  expect(checkReport('x'.repeat(reportLimits.text+1))).toContain('nejvýše')
  expect(checkReport('Nejde simulace','ž'.repeat(reportLimits.source/2+1))).toContain('velký')
})
it('technické údaje se vejdou do limitu a chyba je jen tehdy, když nastala', () => {
  const v={build:'1',platform:'Pico',view:'Bloky',failure:'',browser:'Chrome',width:1024,height:720}
  expect(reportInfo(v)).not.toContain('Chyba')
  expect(reportInfo({...v,failure:'x'.repeat(5000)}).length).toBe(reportLimits.info)
})
it('limity v pravidlech databáze odpovídají aplikaci', () => {
  expect(rules).toContain('data.text.size() >= '+reportLimits.least+' && data.text.size() <= '+reportLimits.text)
  expect(rules).toContain('data.info.size() <= '+reportLimits.info)
  expect(rules).toContain("duration.value("+reportLimits.pause/60000+", 'm')")
})
it('vysvětlí čekání i vypnuté anonymní hlášení', () => {
  expect(explainReport(new TooSoon(12))).toContain('12 min')
  expect(explainReport({code:'auth/operation-not-allowed'})).toContain('není zapnuté')
})
