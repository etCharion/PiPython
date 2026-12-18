import { useEffect, useRef } from 'react'
import { kinds } from './model'
import { guides, kit, kitModules } from './kit'
import { sensors } from './sensors'
import { PartArt } from './PartArt'

const motor='Samostatný jištěný zdroj 5 V, LR7843, čerpadlo a ochranná dioda dimenzovaná na proud motoru. Silové spoje veď mimo pole a Pico.'
const pin='from machine import Pin'
const adc=pin+', ADC'
const pwm=pin+', PWM'
const passive='Bez importu'
const grove=['GP2','volný','3V3','GND']
type Plan=[string[],string,string?]
export const plans:Record<string,Plan>={
  board:[['stejné číslo v A–E','stejné číslo v F–J','každá lišta zvlášť'],passive,'Propojovací vodiče. Každé pole má vlastní řady a lišty.'],
  led:[['330 Ω → GP4','GND'],pin,'Rezistor 330 Ω. Pro stmívání přidej PWM.'],
  rgb:[['330 Ω → GP0','GND','330 Ω → GP1','330 Ω → GP2'],pwm,'Tři odpory 330 Ω a LED se společnou katodou.'],
  res:[['GP4','anoda LED'],passive,'Příklad s LED a 330 Ω. Katodu LED připoj na GND.'],
  pot:[['3V3','GP26 (ADC0)','GND'],adc],
  ldr:[['3V3','GP26 → 10 kΩ → GND'],adc,'Pevný rezistor 10 kΩ pro napěťový dělič.'],
  button:[['GP2 (PULL_UP)','GND'],pin,'Vnitřní pull-up zapni v programu. Tlačítko vlož přes mezeru E/F.'],
  buzz:[['GP15','GND'],pwm,'Pasivní piezo pro 3,3 V s malým odběrem. Pro výkonový bzučák použij budič.'],
  tm:[['3V3','GND','GP2','GP3'],pin+'\nfrom tm1637 import TM1637','Modul pro 3,3 V a soubor tm1637.py.'],
  light:[['GP26','volný','3V3','GND'],adc],
  sound:[['10 kΩ → GP27','volný','VBUS','GND'],adc,'10 kΩ a 15 kΩ jako dělič, spodní odpor mezi GP27 a GND.'],
  relay:[grove,pin],climate:[grove,'','Firmware s modulem dht.'],ranger:[grove,''],
  pir:[['VBUS','GP2 (PULL_DOWN)','GND'],pin],
  lcd:[['VBUS','GND','GP4 přes převodník','GP5 přes převodník','3V3'],'','Obousměrný převodník I²C.'],
  bar:[Array.from({length:20},(_,i)=>i<10?'1 kΩ → GP'+i:'GND'),'','10 rezistorů 1 kΩ.'],
  seven:[['4','3','','2','7','1','0','','5','6'].map(i=>i?'1 kΩ → GP'+i:'GND'),'','8 rezistorů 1 kΩ.'],
  shift:[['QB','QC','QD','QE','QF','QG','QH','GND','QH′','3V3','GP3','GP4','GND','GP2','QA','3V3'].map(v=>v.startsWith('Q')?'výstup · volný':v),'','100 nF mezi napájecími piny.'],
  switchDC:[['GP2','GND Pica','+5 V zdroje','0 V zdroje','− motoru'],pin,motor],
  supply:[['DC+ a + motoru','DC−'],passive,motor],
  pump:[['+5 V zdroje','OUT−'],pin,motor+' Řízení přes GP2.'],
  cap:[['+5 V zdroje','0 V zdroje'],passive,'Samostatný zdroj 5 V.'],
  diode:[['0 V zdroje','+5 V zdroje'],passive,'Příklad závěrné polarity na externím zdroji.'],
  flyback:[['OUT−','+5 V zdroje'],passive,motor],
  usb:[['+5 V zdroje','volný','volný','0 V zdroje'],passive,'Jeden externí zdroj 5 V.']
}
for(const [id,s] of Object.entries(sensors)) plans[id]=[
  ['3V3','GND','GP4','GP5'],pin+', I2C\nfrom pie_i2c import '+s.model,
  'Modul pro 3,3 V s pull-up rezistory na SDA i SCL a pie_i2c.py.'+(id==='vl53l0x'?' Přidej pie_vl53.py.':'')]
Object.keys(kit).forEach((id,i)=>plans[id][1]='from pie_kit import '+kitModules[i])

export function WiringGuide({type,close}:{type:string,close:()=>void}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{ref.current?.showModal()},[])
  const [name,pins]=type==='board'?['Breadboard',['A1','F1','+ a −']]:kinds[type]
  const [ends,imports,extra]=plans[type]
  return <dialog className="wiringGuide" ref={ref} aria-label={'Zapojení · '+name} onClose={close}
    onClick={e=>{e.stopPropagation();if(e.target===ref.current)close()}}>
    <div>
      <button aria-label="Zavřít zapojení" onClick={close}>×</button>
      {type!=='board'&&<div className="guideArt"><PartArt type={type}/></div>}
      <h3>{name}</h3>
      <b>Co potřebuješ</b>
      <p>{extra||'Stačí propojovací vodiče.'}</p>
      <b>Schéma zapojení · příklad</b>
      <dl>{pins.map((label,i)=><div key={i}><dt>{label}</dt><dd>{ends[i]}</dd></div>)}</dl>
      {guides[type]&&<p>{guides[type]}</p>}
      <b>Importy</b><pre>{imports}</pre>
      {Object.hasOwn(kit,type)&&<small>Na Pico přenes soubor pie_kit.py.</small>}
    </div>
  </dialog>
}
