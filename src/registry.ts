import {extensions} from './extensions'
import { kinds } from './model'
import { sensors } from './sensors'
import { guides,kit,kitModules } from './kit'
import { adjustable } from './simulation'

const descriptions:Record<string,string>={
  ...Object.fromEntries(Object.entries(extensions).map(([id,d])=>[id,d.description])),
  bar:'Ukazatel úrovně',seven:'Číslicový displej',shift:'Rozšíření digitálních výstupů',
  mcp3008:'Osm analogových vstupů',camera:'Fotky, video a rozpoznávání obrazu',lcd:'Textový displej',pir:'Pohybový senzor',switchDC:'Spínač motoru',supply:'Napájení modulů',
  pump:'Vodní čerpadlo',cap:'Vyhlazení napětí',diode:'Usměrňovací dioda',flyback:'Ochrana při vypnutí motoru',
  usb:'Napájecí adaptér',light:'Světelný senzor',sound:'Zvukový senzor',relay:'Reléový spínač',ranger:'Ultrazvukový dálkoměr',
  climate:'Teploměr a vlhkoměr',rgb:'Tříbarevná dioda',led:'Světelná dioda',button:'Tlačítkový vstup',res:'Omezení proudu',
  ldr:'Snímač světla',pot:'Otočný ovladač',buzz:'Zvuková signalizace',tm:'Čtyřmístný displej',board:'Další nepájivé pole',
  sht31:'Teploměr a vlhkoměr',bme280:'Barometr, teploměr a vlhkoměr',lis3dh:'Senzor náklonu',bh1750:'Měřič osvětlení',vl53l0x:'Laserový dálkoměr'
}
const needs:Record<string,string[]> = {
  mcp3008:['gpiozero.MCP3008'],camera:['vilib.Vilib'],board:[],res:[],cap:[],diode:[],flyback:[],supply:[],usb:[],pump:['PWM','Pin'],
  led:['Pin','PWM'],rgb:['Pin','PWM'],button:['Pin'],pir:['Pin'],relay:['Pin'],switchDC:['Pin','PWM'],
  pot:['ADC'],ldr:['ADC'],light:['ADC'],sound:['ADC'],buzz:['PWM'],tm:['tm1637.TM1637'],
  ...Object.fromEntries(Object.keys(kit).map((id,i)=>[id,['pie_kit.'+kitModules[i]]])),
  ...Object.fromEntries(Object.entries(extensions).map(([id,d])=>[id,d.driver?[...d.imports,'pie_kit.'+d.driver]:d.imports])),
  ...Object.fromEntries(Object.entries(sensors).map(([id,s])=>[id,['pie_i2c.'+s.model]]))
}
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
  mcp3008:[['signál 0 až 3,3 V',...Array.from({length:7},()=>'volný'),'GND','GP8','GP10','GP9','GP11','GND','3V3','3V3'],'from gpiozero import MCP3008','Zapni rozhraní SPI v nastavení Raspberry Pi. Mezi VDD a GND dej 100 nF.'],
  camera:[['konektor CAMERA na desce'],'from vilib import Vilib','Kamera s plochým kabelem pro konektor CSI.'],
  lcd:[['VBUS','GND','GP4 přes převodník','GP5 přes převodník','3V3'],'','Obousměrný převodník I²C.'],
  bar:[Array.from({length:20},(_,i)=>i<10?'1 kΩ → GP'+i:'GND'),'','10 rezistorů 1 kΩ.'],
  seven:[['4','3','','2','7','1','0','','5','6'].map(i=>i?'1 kΩ → GP'+i:'GND'),'','8 rezistorů 1 kΩ.'],
  shift:[['QB','QC','QD','QE','QF','QG','QH','GND','QH′','3V3','GP3','GP4','GND','GP2','QA','3V3'].map(v=>v.startsWith('Q')?'výstup · volný':v),'','100 nF mezi napájecími piny.'],
  switchDC:[['GP2','GND Pica','+5 V zdroje','0 V zdroje','− motoru'],pin,motor],
  supply:[['+5 V modulu','0 V modulu'],passive,'Řiď se konkrétním zapojením modulu.'],
  pump:[['+5 V zdroje','OUT−'],pin,motor+' Řízení přes GP2.'],
  cap:[['+5 V zdroje','0 V zdroje'],passive,'Samostatný zdroj 5 V.'],
  diode:[['0 V zdroje','+5 V zdroje'],passive,'Příklad závěrné polarity na externím zdroji.'],
  flyback:[['OUT−','+5 V zdroje'],passive,motor],
  usb:[['+5 V zdroje','volný','volný','0 V zdroje'],passive,'Jeden externí zdroj 5 V.']
}
for(const [id,s] of Object.entries(sensors)) plans[id]=[
  ['3V3','GND','GP4','GP5'],pin+', I2C\nfrom pie_i2c import '+s.model,
  'Modul pro 3,3 V s pull-up rezistory na SDA i SCL a pie_i2c.py.'+(id==='vl53l0x'?' Přidej pie_vl53.py.':'')]
for(const [id,d] of Object.entries(extensions)) plans[id]=[d.example,'from machine import '+d.imports.join(', '),d.guide]
Object.keys(kit).forEach((id,i)=>plans[id][1]=(['lcd','oled'].includes(id)?'from machine import Pin, I2C\n':'')+'from pie_kit import '+kitModules[i])
plans.servo[1]=pwm


export const registry=Object.fromEntries(['board',...Object.keys(kinds)].map(id=>{
  const [title,pins,initial]=id==='board'?['Nepájivé pole',['A1','F1','+ a −'],0]:kinds[id]
  const [ends,imports,extra]=plans[id]
  const driver=Object.keys(kit).includes(id)?'pie_kit.py':sensors[id]?'pie_i2c.py':id==='tm'?'tm1637.py':undefined
  return [id,{id,title,pins,initial,ends,imports,extra,driver,guide:guides[id],needs:needs[id],
    name:sensors[id]?.model||title,desc:descriptions[id]||title,
    category:needs[id].length===0?'Pasivní a napájení':adjustable(id)?'Vstupy a čidla':'Výstupy a moduly'}]
}))
