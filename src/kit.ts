import {extensions,driven} from './extensions'
export const kit = {
  bar: 'LED sloupec', seven: 'Sedmisegmentový displej', shift: 'Posuvný registr 74HC595',
  ranger: 'Grove Ultrasonic Ranger', climate: 'Grove DHT', lcd: 'Grove LCD RGB',
  ...Object.fromEntries(driven.map(([id,d])=>[id,d.title])),
}
export const kitModules = ['LedBar','SevenSegment','Shift595','GroveRange','GroveDHT','GroveLCD',...driven.map(([,d])=>d.driver!)]
export const dip = ['bar','seven','shift','mcp3008']
export function dipPins(start:number, count:number) {
  return Array.from({length:count}, (_,i) => i<count/2 ? 'F'+(start+i) : 'E'+(start+count-i-1))
}
export const segmentPins = [6,5,3,1,0,8,9,4]
export const shiftPins = [13,10,11]
export const adapters:Record<string,[string,string[],number]> = {
  bar:[kit.bar, [...Array.from({length:10},(_,i)=>'A'+(i+1)),...Array.from({length:10},(_,i)=>'K'+(10-i))],0],
  seven:[kit.seven,['e','d','GND','c','dp','b','a','GND','f','g'],0],
  shift:[kit.shift,['QB','QC','QD','QE','QF','QG','QH','GND','QH′','/MR','CLK','LAT','/OE','DS','QA','VCC'],0],
  mcp3008:['Převodník MCP3008',[...Array.from({length:8},(_,i)=>'CH'+i),'DGND','CS','DIN','DOUT','CLK','AGND','VREF','VDD'],0],
  camera:['Kamera Raspberry Pi',['CSI'],0],
  lcd:[kit.lcd+' V4 + převodník',['5V','GND','SDA','SCL','3V3'],0],
  pir:['PIR HW-416A',['5V','OUT','GND'],0],
  switchDC:['MOSFET LR7843',['PWM','GND','DC+','DC−','OUT−'],0],
  supply:['Samostatný zdroj 5 V',['+5V','0V'],0],
  pump:['Čerpadlo 3–6 V',['+','−'],0],
  cap:['Kondenzátor 470 µF',['+','−'],470],
  diode:['Schottky 1N5819',['A','K'],0],
  flyback:['Ochranná dioda motoru',['A','K'],0],
  usb:['USB XFW-USB4 · adaptér',['VCC','D−','D+','GND'],0],
}
for(const [id,title,value] of [
  ['light','Grove Light',60], ['sound','Grove Sound + dělič',30], ['relay','Grove Relay',0],
  ['ranger',kit.ranger,45], ['climate',kit.climate,22],
] as const) adapters[id]=[title,['SIG','NC',id==='sound'?'5V':'VCC','GND'],value]

for(const [id,d] of Object.entries(extensions)) adapters[id]=[d.title,d.pins,d.initial??0]
export const guides:Record<string,string> = {
  ...Object.fromEntries(Object.entries(extensions).map(([id,d])=>[id,d.guide])),
  bar:'Přes E/F · A1 až A10 každý přes 1 kΩ na GPIO · K1 až K10 na GND.',
  seven:'Společná katoda · oba GND na zem · každý segment a až g a tečku přes vlastní 1 kΩ na GPIO.',
  shift:'DS data · CLK posun · LAT přenos · /OE na zem · /MR a VCC na 3V3 · u čipu dej 100 nF mezi VCC a GND. Tečky ukazují QH až QA.',
  mcp3008:'Přes E/F · VDD a VREF na 3V3 · AGND a DGND na zem · CLK na GPIO11, DOUT na GPIO9, DIN na GPIO10, CS na GPIO8 · analogové signály na CH0 až CH7.',
  camera:'Kamera nepatří do nepájivého pole. Plochý kabel zasuň při vypnutém Raspberry Pi do konektoru CAMERA mezi HDMI a zvukovým výstupem. Kovové kontakty míří k HDMI, modrý proužek k síťovému konektoru.',
  light:'VCC na 3V3 · SIG na GP26–28 · NC volný · GND na zem. Relativní světlo.',
  sound:'5 V z VBUS · SIG přes dělič 10 kΩ k ADC a 15 kΩ od ADC na zem. Model obsahuje oba odpory. Nejde o dB.',
  relay:'Grove Relay v1.2 · VCC na 3V3 · SIG na digitální výstup · GND na zem. Pouze malé bezpečné napětí, nikdy síť.',
  pir:'5 V z VBUS při USB · OUT na vstup až po ověření úrovně do 3,3 V · společná zem.',
  climate:'VCC na 3V3 · SIG na GPIO · GND na zem · ověř DHT11 nebo DHT22. Mezi měřeními čekej aspoň 2 s.',
  ranger:'V2.0 · VCC na 3V3 · SIG vysílá i přijímá na jednom GPIO · GND na zem. Nula znamená bez odezvy.',
  lcd:'V4.0 · 5 V z VBUS · v modelu je obousměrný převodník I²C. Nízká strana 3V3, SDA a SCL na Pico, vysoká 5 V k LCD. Společná zem.',
  switchDC:'PWM a GND na Pico. DC+ a DC− na samostatný zdroj. OUT− je spínaný mínus motoru. Ověř značení svorek svého modulu.',
  supply:'U serva, pásku, DRV8833 a ULN2003 spoj 0 V se zemí Pica. Pro samotný LR7843 ponech zdroj oddělený. Samostatný stabilizovaný zdroj 5 V s rezervou pro rozběh. Silové propojení veď mimo nepájivé pole.',
  pump:'Plus na externí +5 V, mínus na OUT− LR7843. Paralelně ochranná dioda. Čerpadlo nikdy nespouštěj nasucho.',
  cap:'470 µF paralelně k externímu zdroji. Proužek označuje záporný vývod. Ověř napěťovou rezervu.',
  diode:'1N5819 · proužek označuje katodu K. Model kontroluje závěrnou polaritu na externím napájení. Pro motor nejprve ověř proud.',
  flyback:'Dimenzuj na proud motoru i rozběh. Katoda K s proužkem na +5 V, anoda A na spínaný mínus motoru.',
  usb:'Pasivní rozbočení napájení. Model ukazuje externích 5 V a zem. D− a D+ nech volné. Nepřipojuj druhý zdroj ani počítač.',
}
