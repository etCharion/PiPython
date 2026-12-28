import {onCar,type Platform} from './platform'
import {analogParts,boardText,cameraPort,channelPin,partFits,piGpio,piHeader,spiPins} from './piBoard'
import {gpioPinsUsed,gpioUses} from './gpio'
import type {CarSetup} from './carSetup'
import {extensions, commonGround} from './extensions'
import { adapters, dip, dipPins, segmentPins, shiftPins } from './kit'
import { busPins, controller, gpioPins, hex, sensorAddress, sensors } from './sensors'
export type Part={mode?:"fixed"|"gradual"|"random",rotation?:number,id:string,type:string,pins:string[],value:number,label?:string,humidity?:number,readings?:Record<string,number>,address?:number}
export type Wire={a:string,b:string,color:string}
export type Circuit={boards?:number,parts:Part[],wires:Wire[]}
export type Project={platform?:Platform,car?:CarSetup,lesson?:number,color?:string,name:string,code:string,circuit:Circuit,custom?:Record<string,string>,modules?:Record<string,string>,hidden?:string[],layout?:any,breakpoints?:number[]}
export const kinds:Record<string,[string,string[],number]>={
 ...adapters,
 rgb:['RGB LED',['R','GND','G','B'],0],
 led:['LED',['+','−'],0],button:['Tlačítko',['A','B'],0],res:['Rezistor',['A','B'],330],
 ldr:['Fotorezistor',['A','B'],50],pot:['Potenciometr',['+','S','−'],50],
 buzz:['Bzučák',['+','−'],0],tm:['TM1637',['VCC','GND','CLK','DIO'],5]
}
for(const [id,s] of Object.entries(sensors)) kinds[id]=[s.model+' · '+s.title,busPins,s.channels[0].initial]
export const rows=['+','−',...'ABCDE',...'FGHIJ','+2','−2']
export const gp=gpioPins
export const physical=['GP0','GP1','GND','GP2','GP3','GP4','GP5','GND','GP6','GP7','GP8','GP9','GND','GP10','GP11','GP12','GP13','GND','GP14','GP15','GP16','GP17','GND','GP18','GP19','GP20','GP21','GND','GP22','RUN','GP26','GP27','AGND','GP28','ADC_VREF','3V3','3V3_EN','GND','VSYS','VBUS']
// Pins of the board that the open project uses.
export const header=()=>onCar()?piHeader:physical
export function net(id:string){
 const slash=id.indexOf("/")
 if(slash>0)return id.slice(0,slash+1)+localNet(id.slice(slash+1))
 return localNet(id)
}
function localNet(id:string){
 const key=header()[Number(id.slice(1))-1]
 if(id.startsWith('P'))return key==='AGND'?'GND':key||id
 return id.replace(/^[A-E](?=\d)/,'L').replace(/^[F-J](?=\d)/,'R').replace(/^([+−]2?):\d+$/,'$1')
}
// Numbers of the pins that the program uses. A pin counted at run time stays unknown.
export function usedPins(code:string){
 if(onCar())return gpioPinsUsed(code)
 const text=code.replace(/#.*$/gm,''),pins=new Set<number>()
 let unknown=false
 for(const [,kind,first,end] of text.matchAll(/\b(Pin|ADC|PWM)\((?=\s*(?:(?:id|pin)\s*=\s*)?([\w."']+)\s*(.?))/g)){
   const add=(n:number)=>pins.add(kind==='ADC'&&n<4?n+26:n)
   if(/^["']/.test(first)||/(^|\.)(Pin|ADC|PWM)$/.test(first)&&end==='(')continue
   if(end&&!',)'.includes(end)){unknown=true;continue}
   if(/^\d+$/.test(first)){add(+first);continue}
   const set=[...text.matchAll(new RegExp('^\\s*'+first.replaceAll('.','\\.')+'\\s*=(?!=)\\s*(.+)','gm'))].map(m=>m[1].trim())
   for(const v of set)if(/^\d+$/.test(v))add(+v)
     else if(!/^(machine\.)?Pin\(/.test(v))unknown=true
   if(!set.length)unknown=true
 }
 return {pins,unknown}
}
export function analyze(c:Circuit,code:string){
 const used=usedPins(code)
 const absent=(pin:number)=>!!code.trim()&&!used.unknown&&!used.pins.has(pin)
 const parent=new Map<string,string>()
 function root(k:string):string{let n=net(k);while(parent.has(n))n=parent.get(n)!;return n}
 for(const {a,b} of c.wires){const x=root(a),y=root(b);if(x!==y)parent.set(x,y)}
 const power=['GND','3V3','VBUS',...(onCar()?piGpio:['VSYS',...gp]).map(n=>typeof n==='number'?'GP'+n:n)]
 const errors:string[]=[]
 const taken=new Set<string>()
 for(const k of power){if(taken.has(root(k)))errors.push('Přímé propojení pinů desky u '+k+' – zkontroluj zkrat.');taken.add(root(k))}
 function find(pin:string){return power.find(k=>root(k)===root(pin))}
 // A Raspberry Pi measures voltage only through the converter.
 const chip=onCar()?c.parts.find(p=>p.type==='mcp3008'):undefined
 function channel(pin:string){
   const i=chip?chip.pins.slice(0,8).findIndex(h=>root(h)===root(pin)):-1
   return i<0?undefined:'GP'+(channelPin+i)
 }
 const analogPin=(n:number)=>onCar()?n>=channelPin:[26,27,28].includes(n)
 const analogHelp=!onCar()?'Použij GP26, GP27 nebo GP28.':chip?'Signál připoj na kanál CH0 až CH7 převodníku MCP3008.':
   'Raspberry Pi 4 nemá analogové vstupy. Přidej převodník MCP3008 a signál připoj na jeho kanál CH0 až CH7.'
 const busOf=(sda:number,scl:number)=>onCar()?sda===2&&scl===3?1:-1:controller(sda,scl)
 const busHelp=onCar()?'Raspberry Pi má I²C na GP2 a GP3. Připoj SDA na GP2 a SCL na GP3.':'Pro I²C 0 připoj SDA na GP4 a SCL na GP5.'
 function adjacent(pin:string){return c.parts.filter(p=>p.type==='res'&&p.pins.some(x=>root(x)===root(pin))).map(p=>({p,other:find(p.pins.find(x=>root(x)!==root(pin))||'')}))}
 const supplies=c.parts.filter(p=>p.type==='supply')
 const switches=c.parts.filter(p=>p.type==='switchDC')
 const passive=['supply','motor','pump','cap','diode','flyback','usb']
 const same=(a:string,b:string)=>root(a)===root(b)
 const source=supplies[0]?.pins
 const isolated=(pins:string[])=>pins.every(h=>!find(h))
 const supplyOK=supplies.length===1&&!find(source[0])&&(c.parts.some(p=>commonGround.includes(p.type))?find(source[1])==='GND':isolated(source))&&!same(source[0],source[1])
 const onSupply=(pos:string,neg:string)=>supplyOK&&same(pos,source[0])&&same(neg,source[1])
 const driver=(low:string)=>switches.find(({pins})=>onSupply(pins[2],pins[3])&&same(low,pins[4])&&
   !same(low,pins[2])&&!same(low,pins[3])&&!find(low)&&find(pins[1])==='GND'&&find(pins[0])?.startsWith('GP'))
 const bridge=(a:string,b:string)=>c.parts.find(d=>d.type==='bridgeDC'&&same(d.pins[4],a)&&same(d.pins[5],b))
 const base=(h:string)=>adjacent(h).find(r=>r.p.value>=1000&&r.other?.startsWith('GP'))?.other
 const links=c.parts.map(p=>{
 const initialErrors=errors.length
 const sensor=sensors[p.type]
 const paths=p.pins.map(adjacent)
 const analog=onCar()&&analogParts.includes(p.type)
 const names=p.pins.map((x,i)=>find(x)||(analog&&channel(x))||(sensor||adapters[p.type]&&!['bar','seven'].includes(p.type)?undefined:paths[i][0]?.other))
 const transistor=p.type==='led'&&c.parts.find(t=>t.type==='npn'&&same(t.pins[0],p.pins[1])&&find(t.pins[2])==='GND')
 if(transistor)names[1]=base(transistor.pins[1])
 const gpio=names.map(n=>n?.startsWith('GP')?Number(n.slice(2)):-1)
 let pin=sensor||p.type==='tm'?gpio[2]:Math.max(...gpio)
 let reverse=-1
 const err=(s:string)=>errors.push((p.label||kinds[p.type][0])+' '+p.id+' · '+s)
 if(!partFits(p.type)){
   err(onCar()?'K Raspberry Pi 4 tuto součástku aplikace připojit neumí. Použij ji v projektu pro Pico.':p.type==='camera'?'Kamera patří k Raspberry Pi 4. Pico pro ni nemá konektor.':'Tato součástka patří k Raspberry Pi 4. Pico má analogové vstupy vlastní.')
   return {p,pin,reverse,transistor:false,names,gpio,divider:undefined,valid:false,xBus:-1}
 }
 if(!dip.includes(p.type)&&new Set(p.pins.map(root)).size!==p.pins.length)err('Vývody jsou ve stejné vodivé řadě.')
 if(p.type!=='res'&&p.type!=='npn'&&p.type!=='camera'&&!passive.includes(p.type)&&!analog&&pin<0)err('Chybí signál GPIO.')
 if(extensions[p.type]&&p.type!=='motor'){
   const [a,b,g]=p.pins
   const signals=(indices:number[])=>{
     const list=indices.map(i=>gpio[i])
     if(list.includes(-1)||new Set(list).size!==list.length)err('Signály připoj na různá GPIO.')
     pin=list[0]
   }
   if(commonGround.includes(p.type)){
     const i={servo:1,stepper:4,strip:1,bridgeDC:2}[p.type]!
     if(!onSupply(p.pins[i],p.pins[i+1]))err('Použij externí 5 V a společnou zem s Pico.')
     signals(Array.from({length:i},(_,j)=>j))
   }
   if(p.type==='strip'&&names[3]!=='3V3')err('Převodník vyžaduje 3V3.')
   if(p.type==='strip'&&onCar()&&gpio[0]!==spiPins.din)err('Data pásku posílá Raspberry Pi jen z GP10 (SPI MOSI).')
   if(p.type==='bridgeDC'&&(!isolated(p.pins.slice(4))||p.pins.slice(4).some(h=>source&&same(h,source[0]))||!c.parts.some(m=>m.type==='motor'&&bridge(m.pins[0],m.pins[1])===p)))err('Výstupy A01 a A02 patří pouze na motor.')
   if(p.type==='npn'){
     if(find(a)||find(b)||!base(b)||find(g)!=='GND'||!c.parts.some(d=>d.type==='led'&&same(d.pins[1],a)))err('C na katodu, B přes 1 kΩ na GPIO a E na zem.')
     pin=Number(base(b)?.slice(2)??-1)
   }
   if(p.type==='stick'||p.type==='oled'){
     if(names[0]!=='3V3'||names[1]!=='GND')err('Připoj 3V3 a GND.')
     if(p.type==='stick'){
       signals([2,3,4])
       if(gpio.slice(2,4).some(i=>!analogPin(i)))err(onCar()?analogHelp:'Osy patří na GP26 až GP28.')
       if(onCar()&&analogPin(gpio[4]))err('Tlačítko SW připoj na GPIO, ne na převodník.')
     }else{
       signals([2,3])
       if(busOf(gpio[2],gpio[3])<0)err(busHelp)
     }
   }
   if(p.type==='keypad')signals([0,1,2,3,4,5,6,7])
 }else if(p.type==='bar'||p.type==='seven'){
   const channels=p.type==='bar'?Array.from({length:10},(_,i)=>i):segmentPins
   if(new Set(channels.map(i=>gpio[i])).size!==channels.length)err('Každý segment potřebuje jiné GPIO.')
   p.pins.forEach((hole,i)=>{
     if(channels.includes(i)){
       if(find(hole)||paths[i].length!==1||gpio[i]<0||!(paths[i][0].p.value>=330))
         err(kinds[p.type][1][i]+' potřebuje vlastní rezistor (zkus 1 kΩ) a GPIO.')
     }else if(find(hole)!=='GND')err(kinds[p.type][1][i]+' připoj na GND.')
   })
 }else if(passive.includes(p.type)||p.type==='switchDC'){
   const [a,b]=p.pins
   if(p.type==='switchDC'&&driver(p.pins[4])!==p)err('Připoj PWM na GPIO, GND na zem a použij oddělené napájení 5 V.')
   if(p.type==='supply'&&!supplyOK)err('Použij samostatný zdroj a propoj jeho zem s GND desky.')
   if(p.type==='cap'&&!onSupply(a,b))err('Dodrž polaritu kondenzátoru. Připoj plus na plus a mínus na zem externího zdroje.')
   if(p.type==='usb'&&(!onSupply(a,p.pins[3])||p.pins.slice(1,3).some(h=>c.wires.some(w=>same(w.a,h)||same(w.b,h)))))
     err('Pouze VCC a GND na externí zdroj. Datové vývody nech volné.')
   if(p.type==='diode'&&!onSupply(b,a))err('Model 1N5819 vyžaduje katodu na plus a anodu na mínus zdroje.')
   if(p.type==='flyback'&&(!driver(a)||!same(b,source[0])))err('Katodu na +5 V a anodu na OUT−.')
   const h=p.type==='motor'&&bridge(a,b)
   if(h){
     pin=Number(find(h.pins[0])?.slice(2)??-1)
     reverse=Number(find(h.pins[1])?.slice(2)??-1)
     if(!onSupply(h.pins[2],h.pins[3])||pin<0||reverse<0||pin===reverse||!isolated([a,b]))err('Připoj můstek k externímu zdroji, vstupy na dvě různá GPIO a motor jen na výstupy můstku.')
   }else if(p.type==='pump'||p.type==='motor'){
     const sw=driver(b)
     if(!sw||!same(a,source[0]))err('Pohon vyžaduje externí +5 V a OUT− modulu LR7843.')
     else pin=Number(find(sw.pins[0])!.slice(2))
     if(!c.parts.some(d=>d.type==='flyback'&&same(d.pins[0],b)&&same(d.pins[1],a)))err('Doplň správně orientovanou ochrannou diodu motoru.')
   }
 }else if(p.type==='camera'){
   if(p.pins[0]!==cameraPort)err('Kabel kamery patří do konektoru CAMERA na desce.')
   if(p!==c.parts.find(x=>x.type==='camera'))err('Raspberry Pi 4 má jen jeden konektor pro kameru. Druhou odeber.')
 }else if(p.type==='mcp3008'){
   const labels=kinds.mcp3008[1]
   labels.forEach((label,i)=>{
     const wanted=['VDD','VREF'].includes(label)?'3V3':['AGND','DGND'].includes(label)?'GND':i>=8?'GP'+spiPins[label.toLowerCase() as keyof typeof spiPins]:''
     if(wanted&&names[i]!==wanted)err(label+' patří na '+wanted+'.')
     if(!wanted&&names[i]==='VBUS')err(label+' snese nejvýš 3,3 V.')
   })
   if(p!==chip)err('Program počítá s jedním převodníkem. Druhý odeber.')
 }else if(adapters[p.type]){
   const labels=kinds[p.type][1]
   labels.forEach((label,i)=>{
     const supply=label==='5V'?'VBUS':['VCC','3V3','/MR'].includes(label)?'3V3':['GND','/OE'].includes(label)?'GND':''
     if(supply&&names[i]!==supply)err(label+' patří na '+supply+'.')
     if(['SIG','OUT','PWM','CLK','LAT','DS'].includes(label)&&!analog&&gpio[i]<0)err(label+' připoj na GPIO.')
     if(label==='NC'&&(names[i]||c.wires.some(w=>[w.a,w.b].some(h=>root(h)===root(p.pins[i])))))err('NC nech volný.')
     if(label.startsWith('Q')&&names[i])err('Výstup '+label+' nepřipojuj přímo na napájení ani GPIO.')
   })
   if(p.type==='shift'&&new Set(p.pins.map((h,i)=>labels[i].startsWith('Q')?root(h):i)).size!==16)err('Nespojuj výstupy registru dohromady.')
   if(p.type==='shift'&&new Set(shiftPins.map(i=>gpio[i])).size!==3)err('Použij tři různé GPIO.')
   if(p.type==='lcd'&&busOf(gpio[2],gpio[3])<0)err(busHelp)
   if(['light','sound'].includes(p.type)&&!analogPin(pin))err(analogHelp)
 }
 if(p.type==='rgb'){
   if(find(p.pins[1])!=='GND')err('Společnou katodu připoj na GND.')
   const channels=[0,2,3]
   if(new Set(channels.map(i=>gpio[i])).size!==3)err('Každá barva potřebuje vlastní GPIO.')
   for(const i of channels){
     const label=kinds.rgb[1][i]
     if(find(p.pins[i])||paths[i].length!==1||gpio[i]<0||!(paths[i][0].p.value>0))
       err(label+' potřebuje vlastní sériový rezistor a GPIO.')
     else if(absent(gpio[i]))err(label+' · GP'+gpio[i]+' v programu nenalezen. Doplň definici Pin nebo přepoj vodič podle kódu.')
   }
 }
 if(p.type==='led'&&!paths.some((r,i)=>!find(p.pins[i])&&r.length))err('Přidej sériový rezistor.')
 const weak=p.type==='led'&&!transistor?paths.flat().find(r=>r.p.type==='res'&&r.p.value<100):undefined
 if(weak)err('Rezistor '+weak.p.value+' Ω je příliš malý, LED se může zničit. Zvol 220 až 1000 Ω.')
 if(['led','buzz'].includes(p.type)&&gpio[0]>=0&&!names[1])err('Záporný vývod není spojený s GND. Doplň vodič na zem.')
 else if(['led','buzz'].includes(p.type)&&!(gpio[0]>=0&&names[1]==='GND'||names[0]==='3V3'&&gpio[1]>=0))err('Dodrž polaritu. Připoj kladný vývod přes odpovídající obvod k GPIO a záporný na GND.')
 if(p.type==='button'&&!names.some(n=>n==='GND'||n==='3V3'))err('Připoj GND nebo 3V3.')
 if(['pot','ldr'].includes(p.type)&&!analogPin(pin))err(analogHelp)
 if(p.type==='pot'&&!(gpio[1]>=0&&(names[0]==='3V3'&&names[2]==='GND'||names[0]==='GND'&&names[2]==='3V3')))err('Zapoj 3V3, signál a GND.')
 const divider=paths.flat().find(r=>r.other===(names.includes('3V3')?'GND':'3V3'))
 if(p.type==='ldr'&&!divider)err('Doplň odporový dělič.')
 if(p.type==='tm'&&(names[0]!=='3V3'||names[1]!=='GND'||gpio[3]<0))err('Zapoj VCC, GND, CLK a DIO.')
 if(sensor){
   if(names[0]!=='3V3'||names[1]!=='GND')err('VCC patří na 3V3 a GND na zem.')
   if(busOf(gpio[2],gpio[3])<0)err(onCar()?busHelp:'Zkontroluj SDA a SCL. Zkus GP4 a GP5 pro I²C 0.')
   if(!sensor.addresses.includes(sensorAddress(p)))err('Neplatná adresa pro '+sensor.model+'.')
 }
 if(!transistor&&!sensor&&p.type!=='res'&&!adapters[p.type]&&p.type!=='rgb'&&pin>=0&&absent(pin))err('GP'+pin+' v programu nenalezen. Doplň definici Pin nebo přepoj vodič podle kódu.')
 return {p,pin,reverse,transistor:!!transistor,names,gpio,divider,valid:errors.length===initialErrors,xBus:sensor?busOf(gpio[2],gpio[3]):-1}
 })
 // Without a working converter the program gets no measurement.
 if(links.some(l=>l.p===chip&&!l.valid))for(const l of links)if(analogParts.includes(l.p.type))l.valid=false
 // Pin(BTN, …) with BTN = 14 means Pin(14, …).
 const direct=code.replace(/\bPin\(\s*([A-Za-z_]\w*)/g,(all,name)=>{
   const set=[...code.matchAll(new RegExp('^\\s*'+name+'\\s*=(?!=)\\s*(.*)$','gm'))]
   const n=set.length===1&&set[0][1].match(/^(\d+)\s*(#.*)?$/)?.[1]
   return n?'Pin('+n:all
 })
 if(onCar())piButtons()
 else for(const {p,pin,names,valid} of links){
   if(p.type!=='button'||!valid||adjacent(p.pins.find(h=>find(h)==='GP'+pin)||p.pins[0]).length)continue
   const low=names.includes('GND')
   const wrong=low?'PULL_DOWN':'PULL_UP'
   if(new RegExp('\\bPin\\(\\s*'+pin+'\\s*,\\s*Pin\\.IN\\s*,\\s*Pin\\.'+wrong+'\\s*\\)').test(direct))
     errors.push('Tlačítko na GP'+pin+' vede na '+(low?'GND':'3V3')+', s Pin.'+wrong+' proto čte pořád stejnou hodnotu. Použij '+(low?'Pin.PULL_UP':'Pin.PULL_DOWN')+'.')
   if(new RegExp('\\bPin\\(\\s*'+pin+'\\s*,\\s*Pin\\.IN\\s*\\)').test(direct))
     errors.push('Tlačítko na GP'+pin+' potřebuje klidovou hodnotu, jinak na Picu kolísá. Doplň '+(low?'Pin.PULL_UP':'Pin.PULL_DOWN')+', například Pin('+pin+', Pin.IN, '+(low?'Pin.PULL_UP':'Pin.PULL_DOWN')+').')
 }
 const occupied=new Map<string,typeof links[number]>()
 const buses=[...code.matchAll(/\bI2C\((\d+),\s*sda=Pin\((\d+)\),\s*scl=Pin\((\d+)\)/g)]
 for(const link of links){
   const {p,gpio,xBus}=link
   if(!sensors[p.type]||!link.valid)continue
   const address=sensorAddress(p)
   const key=[gpio[2],gpio[3],address].join(':')
   const other=occupied.get(key)
   if(other){
     other.valid=link.valid=false
     errors.push('Kolize adresy '+hex(address)+' na GP'+gpio[2]+'/GP'+gpio[3]+'. Změň adresu jednoho čidla i v programu.')
   }
   occupied.set(key,link)
   if(buses.length&&!buses.some(m=>+m[1]===xBus&&+m[2]===gpio[2]&&+m[3]===gpio[3]))
     errors.push(sensors[p.type].model+' používá SDA GP'+gpio[2]+' a SCL GP'+gpio[3]+'. Uprav blok I²C nebo zapojení.')
 }
 // gpiozero turns the inner resistor on by itself, only its direction can be wrong.
 function piButtons(){
   for(const {p,pin,names,valid} of links){
     const use=p.type==='button'&&valid&&gpioUses(code).find(u=>u.type==='Button'&&u.pins[0]===pin)
     if(!use||adjacent(p.pins.find(h=>find(h)==='GP'+pin)||p.pins[0]).length)continue
     const low=names.includes('GND'),up=!/pull_up\s*=\s*(False|None)/.test(use.args)
     if(low!==up)errors.push('Tlačítko na GP'+pin+' vede na '+(low?'GND':'3V3')+', program ale čeká opak. Použij Button('+pin+(low?').':', pull_up=False).'))
   }
   if(c.wires.some(w=>[w.a,w.b].some(h=>/^P2[78]$/.test(h))))errors.push('Vývody 27 a 28 patří paměti rozšiřujících desek. Nech je volné.')
 }
 return {links,errors:onCar()?errors.map(e=>boardText(e).replace('Doplň definici Pin nebo přepoj','Doplň do programu součástku s tímto číslem nebo přepoj')):errors,root}
}
export function inputs(links:ReturnType<typeof analyze>['links']){
 const values:Record<string,number>={}
 for(const {p,pin,names,divider,valid,gpio} of links){
 if(!valid)continue
 if(sensors[p.type]){
   const key=[gpio[2],gpio[3],sensorAddress(p)].join(':')
   values[key]=p.value
   if(p.type!=='sht31')for(const ch of sensors[p.type].channels.slice(1))values[key+':'+ch.method]=p.readings?.[ch.method]??ch.initial
   if(p.type==='sht31')values[key+':rh']=p.humidity??sensors.sht31.channels[1].initial
 }
 if(p.type==='shift')values['shift:'+shiftPins.map(i=>gpio[i]).join(':')]=1
 if(p.type==='lcd')for(const addr of [62,98])values[[gpio[2],gpio[3],addr].join(':')]=1
 if(p.type==='stick'){
   values[gpio[2]]=Math.round(65535*p.value/100)
   values[gpio[3]]=Math.round(65535*(p.readings?.y??50)/100)
   values[gpio[4]]=p.readings?.pressed?0:1
 }
 if(p.type==='keypad')values['key:'+gpio.join(':')]=p.value
 if(p.type==='oled')values[[gpio[2],gpio[3],60].join(':')]=1
 if(p.type==='pir')values[pin]=p.value
 if(p.type==='ranger')values['cm'+pin]=p.value
 if(p.type==='climate'){values['temp'+pin]=p.value;values['rh'+pin]=p.humidity??55}
 if(p.type==='light'||p.type==='sound')values[pin]=Math.round(65535*p.value/100*(p.type==='sound'?3/3.3:1))
 if(p.type==='button'&&p.value)values[pin]=names.includes('3V3')?1:0
 // Swapped ends only turn the direction around.
 if(p.type==='pot')values[pin]=Math.round(65535*(names[0]==='GND'?100-p.value:p.value)/100)
 if(p.type==='ldr'&&divider){const r=100000*Math.pow(.001,p.value/100),fixed=divider.p.value;values[pin]=Math.round(65535*(names.includes('3V3')?fixed:r)/(fixed+r))}
 }
 return values
}
export function example(index:number):Project{
 const c:Circuit={parts:[],wires:[]}
 const wire=(a:string,b:string,col='#2683d5')=>c.wires.push({a:a.startsWith('G')||a==='3V3'?'P'+(physical.indexOf(a)+1):a,b,color:col})
 const part=(type:string,...pins:string[])=>c.parts.push({id:String(c.parts.length+1),type,pins,value:kinds[type][2]})
 const led=(n:number,i:number)=>{wire('GP'+n,'A'+i);part('res','C'+i,'C'+(i+2));part('led','E'+(i+2),'F'+(i+2));wire('GND','J'+(i+2),'#344459')}
 const button=(n:number)=>{wire('GP'+n,'A25');part('button','E25','F25');wire('GND','J25','#344459')}
 const buzz=()=>{wire('GP15','A22');part('buzz','E22','F22');wire('GND','J22','#344459')}
 if(index===0||index===1||index===7)led(0,8)
 if(index===16){
   part('rgb','D12','D13','D14','D15')
   wire('GND','A13','#344459')
   for(const [gp,col] of [[0,12],[1,14],[2,15]]){
     part('res','E'+col,'G'+col)
     wire('GP'+gp,'J'+col,['#cd3b45','#137768','#2683d5'][gp])
   }
 }
 if(index===15){
   led(4,17)
   part('pot','E7','E8','E9')
   wire('3V3','A7','#e34d50')
   wire('GP26','A8','#14a66f')
   wire('GND','A9','#344459')
 }
 if(index===1)button(1)
 if(index===2){for(let i=0;i<6;i++)led(i,i*4+1);button(6)}
 if(index===3||index===4)buzz()
 if(index===3)for(const [i,n] of [[5,27],[13,26]]){wire('3V3','A'+i,'#e34d50');part('ldr','C'+i,'C'+(i+2));wire('GP'+n,'A'+(i+2));part('res','E'+(i+2),'H'+(i+2));c.parts.at(-1)!.value=10000;wire('GND','J'+(i+2),'#344459')}
 if(index===5){part('tm','E10','E11','E12','E13');['3V3','GND','GP16','GP17'].forEach((a,i)=>wire(a,'A'+(10+i),['#e34d50','#344459'][i]))}
 if(index>=9 && index<=14){
   const sensor=(type:string,start:number)=>{
     const pins=['3V3','GND','GP4','GP5']
     part(type,...pins.map((_,i)=>'E'+(start+i)))
     pins.forEach((p,i)=>wire(p,'A'+(start+i),['#cd3b45','#33465f','#137768','#6251aa'][i]))
   }
   if(index===9)sensor('sht31',8)
   else led(0,7)
   sensor(['bme280','lis3dh','vl53l0x'][index-12] || 'bh1750',index===11 ? 16 : 21)
   if(index===11)button(1)
 }
 if(index===17||index===19){
   const bar=index===17
   const pins=dipPins(14,bar?20:10)
   part(bar?'bar':'seven',...pins)
   pins.forEach((hole,i)=>{
     const n=bar?(i<10?i:-1):segmentPins.indexOf(i)
     const end=(hole[0]==='F'?'J':'A')+hole.slice(1)
     if(n<0)wire('GND',end,'#344459')
     else {
       const col=n+1
       wire('GP'+n,'A'+col)
       part('res','E'+col,'F'+col)
       c.parts.at(-1)!.value=1000
       wire('J'+col,end,'#138679')
     }
   })
 }
 if(index===18){
   part('shift',...dipPins(11,16))
   wire('3V3','A11','#cd3b45')
   wire('3V3','A17','#cd3b45')
   wire('GND','A14','#344459')
   wire('GND','J18','#344459')
   wire('GP2','A13')
   wire('GP3','A16','#138679')
   wire('GP4','A15','#8055bf')
 }
 function moduleAt(type:string,start:number,...signals:string[]){
   part(type,...signals.map((_,i)=>'E'+(start+i)))
   signals.forEach((s,i)=>{if(s)wire(s,'A'+(start+i),s==='GND'?'#344459':s.startsWith('GP')?'#138679':'#cd3b45')})
 }
 if(index===20){
   moduleAt('light',5,'GP26','','3V3','GND')
   moduleAt('sound',20,'GP27','','P40','GND')
 }
 if(index===21){
   moduleAt('pir',5,'P40','GP2','GND')
   moduleAt('relay',20,'GP3','','3V3','GND')
 }
 if(index===22)moduleAt('ranger',12,'GP2','','3V3','GND')
 if(index===23){
   moduleAt('climate',5,'GP2','','3V3','GND')
   moduleAt('lcd',19,'P40','GND','GP4','GP5','3V3')
 }
 if(index===24||index===25){
   moduleAt('switchDC',4,'GP2','GND','','','')
   part('supply','E22','E23')
   part(index===25?'motor':'pump','F13','F14')
   part('cap','F22','F23')
   part('flyback','F6','F7')
   wire('A6','A22','#cd3b45')
   wire('B7','A23','#344459')
   wire('B22','J22','#cd3b45')
   wire('B23','J23','#344459')
   wire('I22','J13','#cd3b45')
   wire('I13','J7','#cd3b45')
   wire('A8','J14')
   wire('I14','I6')
 }
 if(index>=26&&index<=33){
   const type=['servo','bridgeDC','stepper','npn','stick','strip','keypad','oled'][index-26]
   if(commonGround.includes(type)){
     part('supply','E24','E25')
     wire('GND','A25','#344459')
   }
   if(type==='npn'){
     part('npn','E11','E12','E13')
     part('res','B12','B14')
     part('res','B7','B9')
     for(const r of c.parts.filter(d=>d.type==='res'))r.value=1000
     part('led','D9','D11')
     wire('GP2','A14');wire('GND','A13');wire('3V3','A7')
   }else{
     moduleAt(type,10,...extensions[type].example.map(s=>s.startsWith('+5')?'A24':s.startsWith('GND a')?'B25':s.includes('motoru')?'':s.split(' ')[0]))
     if(type==='bridgeDC'){
       part('motor','F14','F15')
       wire('A14','J14');wire('A15','J15')
     }
   }
 }
 return {name:titles[index],circuit:c,code:samples[index],lesson:samples[index]?index:undefined}
}
export const titles=['Blikající LED','Maják SOS','Hrací kostka','Světelný theremin','Jingle Bells','Displej TM1637','Prázdný projekt','Čas bez čekání','Wi-Fi s limitem','I²C · Počasí ve třídě','I²C · Automatická lampička','Události · Měření a tlačítko','Barometr · Mez tlaku','Vodováha · Náklon','Parkovací asistent · Vzdálenost','Stmívač · Potenciometr a LED','RGB LED · Míchání barev',
'LED sloupec · Hladina',
'74HC595 · Binární čítač',
'Sedmisegment · Odpočet',
'Grove · Světlo a zvuk',
'PIR · Pohyb a relé',
'Grove · Ultrazvuk',
'Grove · Klima na LCD',
'Čerpadlo · Časovaný impulz','DC motor · Rozběh','Servo · Závora','H-můstek · Změna směru','Krokový motor · Čtvrt otáčky','Tranzistor · Spínač LED','Joystick · Souřadnice','WS2812B · Běžící světlo','Klávesnice · Znak','OLED · První kresba',
'Ahoj, Pico','Proměnná a počítání','Opakuj 10×','Rozhodni se','Blikni LED na desce']
const samples=[
`from machine import Pin
from time import sleep_ms

majak = Pin(0, Pin.OUT)

while True:
    majak.on()
    sleep_ms(500)
    majak.off()
    sleep_ms(500)`,
`from machine import Pin
from time import sleep_ms
led = Pin(0, Pin.OUT)
start = Pin(1, Pin.IN, Pin.PULL_UP)
def pismeno(delka):
    for i in range(3):
        led.on()
        sleep_ms(delka)
        led.off()
        sleep_ms(150)
    sleep_ms(300)
while True:
    if start.value() == 0:
        pismeno(150)
        pismeno(450)
        pismeno(150)
        sleep_ms(600)
    sleep_ms(20)`,
`from machine import Pin
from time import sleep_ms
from random import randint
${Array.from({length:6},(_,i)=>'led_'+(i+1)+' = Pin('+i+', Pin.OUT)').join('\n')}
start = Pin(6, Pin.IN, Pin.PULL_UP)
while True:
    if start.value() == 0:
        hod = randint(1, 6)
        if hod >= 1:
            led_1.on()
        else:
            led_1.off()
        if hod >= 2:
            led_2.on()
        else:
            led_2.off()
        if hod >= 3:
            led_3.on()
        else:
            led_3.off()
        if hod >= 4:
            led_4.on()
        else:
            led_4.off()
        if hod >= 5:
            led_5.on()
        else:
            led_5.off()
        if hod >= 6:
            led_6.on()
        else:
            led_6.off()
        print(hod)
        while start.value() == 0:
            sleep_ms(20)
        sleep_ms(30)
    sleep_ms(20)`,
`from machine import Pin, ADC, PWM
from time import sleep_ms
zvuk = PWM(Pin(15))
svetlo = ADC(Pin(27))
uroven = ADC(Pin(26))
def prepocet(x, dolni, horni):
    rozsah = horni - dolni
    podil = x / 65535
    posun = podil * rozsah
    return int(dolni + posun)
while True:
    jas = svetlo.read_u16()
    sila = uroven.read_u16()
    vyska = prepocet(jas, 200, 2000)
    hlasitost = prepocet(sila, 0, 32768)
    zvuk.freq(vyska)
    zvuk.duty_u16(hlasitost)
    print(vyska)
    sleep_ms(100)`,
`from machine import Pin, PWM
from time import sleep_ms
zvuk = PWM(Pin(15))
E4 = 330
G4 = 392
C4 = 262
D4 = 294
melodie = []
def ton(frekvence, delka):
    zvuk.freq(frekvence)
    zvuk.duty_u16(32768)
    sleep_ms(delka)
    zvuk.duty_u16(0)
    sleep_ms(25)
melodie.append((E4, 300))
melodie.append((E4, 300))
melodie.append((E4, 600))
melodie.append((E4, 300))
melodie.append((E4, 300))
melodie.append((E4, 600))
melodie.append((E4, 150))
melodie.append((G4, 150))
melodie.append((C4, 450))
melodie.append((D4, 150))
melodie.append((E4, 1200))
for frekvence, delka in melodie:
    ton(frekvence, delka)`,
`from machine import Pin
from tm1637 import TM1637
from time import sleep_ms
displej = TM1637(clk=Pin(16), dio=Pin(17))
displej.brightness(5)
for i in range(10):
    displej.number(i)
    sleep_ms(400)
displej.scroll("AHOJ PICO", delay=250)`,'',
`from machine import Pin
from time import ticks_ms, ticks_diff
led = Pin(0, Pin.OUT)
zacatek = ticks_ms()
while True:
    doba = ticks_diff(ticks_ms(), zacatek)
    if doba >= 500:
        led.toggle()
        zacatek = ticks_ms()`,
`from network import WLAN
from wifi_config import SSID, PASSWORD
from time import sleep_ms, ticks_ms, ticks_diff
wifi = WLAN()
wifi.active(True)
wifi.connect(SSID, PASSWORD)
zacatek = ticks_ms()
while wifi.isconnected() == False:
    doba = ticks_diff(ticks_ms(), zacatek)
    if doba >= 10000:
        wifi.disconnect()
        print("Čas pro připojení vypršel")
        break
    sleep_ms(100)
if wifi.isconnected():
    adresa = wifi.ifconfig()[0]
    print(adresa)`,
`from machine import Pin, I2C
from pie_i2c import SHT31, BH1750
from time import sleep_ms
sbernice = I2C(0, sda=Pin(4), scl=Pin(5), freq=100000)
klima = SHT31(sbernice, 0x44)
svetlo = BH1750(sbernice, 0x23)
adresy = sbernice.scan()
print(adresy)
while True:
    teplota = klima.temperature()
    vlhkost = klima.humidity()
    luxy = svetlo.lux()
    print(teplota, "°C", vlhkost, "%", luxy, "lx")
    sleep_ms(500)`,
`from machine import Pin, I2C
from pie_i2c import BH1750
from time import sleep_ms
sbernice = I2C(0, sda=Pin(4), scl=Pin(5), freq=100000)
svetlo = BH1750(sbernice, 0x23)
lampa = Pin(0, Pin.OUT)
while True:
    luxy = svetlo.lux()
    print(luxy, "lx")
    lampa.value(luxy < 200)
    sleep_ms(200)`,
`from machine import Pin, I2C
from pie_i2c import BH1750
from pie_events import every, on_press, on_release, schedule, run_events
from asyncio import sleep_ms as async_sleep_ms
sbernice = I2C(0, sda=Pin(4), scl=Pin(5), freq=100000)
svetlo = BH1750(sbernice, 0x23)
start = Pin(1, Pin.IN, Pin.PULL_UP)
lampa = Pin(0, Pin.OUT)
async def mereni():
    luxy = await svetlo.lux_async()
    print(luxy, "lx")
async def stisk():
    lampa.on()
    print("Stisk")
async def uvolneni():
    lampa.off()
    print("Uvolnění")
async def uvod():
    await async_sleep_ms(100)
    print("Měření běží")
schedule(uvod)
every(400, mereni)
on_press(start, stisk, 0)
on_release(start, uvolneni, 0)
run_events()`,
`from machine import Pin, I2C
from pie_i2c import BME280
from time import sleep_ms
sbernice = I2C(0, sda=Pin(4), scl=Pin(5), freq=100000)
barometr = BME280(sbernice, 0x76)
led = Pin(0, Pin.OUT)
while True:
    tlak = barometr.pressure()
    teplota = barometr.air_temperature()
    vlhkost = barometr.air_humidity()
    print(tlak, "hPa", teplota, "°C", vlhkost, "%")
    led.value(tlak < 1000)
    sleep_ms(300)`,
`from machine import Pin, I2C
from pie_i2c import LIS3DH
from time import sleep_ms
sbernice = I2C(0, sda=Pin(4), scl=Pin(5), freq=100000)
naklon = LIS3DH(sbernice, 0x18)
led = Pin(0, Pin.OUT)
while True:
    x = naklon.accel_x()
    y = naklon.accel_y()
    z = naklon.accel_z()
    print(x, y, z, "g")
    rovne_x = abs(x) < 0.1
    rovne_y = abs(y) < 0.1
    vodorovne = rovne_x and rovne_y
    nahoru = z > 0.9
    led.value(vodorovne and nahoru)
    sleep_ms(300)`,
`from machine import Pin, I2C
from pie_i2c import VL53L0X
from time import sleep_ms
sbernice = I2C(0, sda=Pin(4), scl=Pin(5), freq=100000)
dalkomer = VL53L0X(sbernice, 0x29)
led = Pin(0, Pin.OUT)
while True:
    vzdalenost = dalkomer.distance()
    if vzdalenost == 0:
        print("Mimo dosah")
        led.off()
    else:
        print(vzdalenost, "mm")
        led.value(vzdalenost < 200)
    sleep_ms(300)`,
`from machine import Pin, ADC, PWM
from time import sleep_ms
potenciometr = ADC(Pin(26))
led = PWM(Pin(4))
while True:
    poten_hodnota = potenciometr.read_u16()
    print(poten_hodnota)
    led.duty_u16(poten_hodnota)
    sleep_ms(50)`,
`from machine import Pin, PWM
from time import sleep_ms
cervena = PWM(Pin(0))
zelena = PWM(Pin(1))
modra = PWM(Pin(2))
while True:
    cervena.duty_u16(65535)
    zelena.duty_u16(32768)
    modra.duty_u16(0)
    sleep_ms(1000)
    cervena.duty_u16(0)
    zelena.duty_u16(32768)
    modra.duty_u16(65535)
    sleep_ms(1000)`,
`from pie_kit import LedBar
from time import sleep_ms
sloupec = LedBar([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
while True:
    for pocet in range(11):
        sloupec.level(pocet)
        sleep_ms(300)`,
`from pie_kit import Shift595
from time import sleep_ms
registr = Shift595(2, 3, 4)
while True:
    for cislo in range(256):
        registr.write_byte(cislo)
        print(cislo)
        sleep_ms(400)`,
`from pie_kit import SevenSegment
from time import sleep_ms
displej = SevenSegment([0, 1, 2, 3, 4, 5, 6, 7])
while True:
    for krok in range(10):
        displej.digit(9 - krok)
        sleep_ms(500)
    displej.segments(128)
    sleep_ms(500)`,
`from machine import Pin, ADC
from time import sleep_ms
svetlo = ADC(Pin(26))
zvuk = ADC(Pin(27))
while True:
    jas = svetlo.read_u16()
    signal = zvuk.read_u16()
    print(jas, signal)
    sleep_ms(100)`,
`from machine import Pin
from time import sleep_ms
pohyb = Pin(2, Pin.IN, Pin.PULL_DOWN)
rele = Pin(3, Pin.OUT)
while True:
    stav = pohyb.value()
    rele.value(stav)
    sleep_ms(100)`,
`from pie_kit import GroveRange
from time import sleep_ms
sonar = GroveRange(2)
while True:
    vzdalenost = sonar.cm()
    if vzdalenost == 0:
        print("Bez odezvy")
    else:
        print(vzdalenost, "cm")
    sleep_ms(200)`,
`from machine import Pin, I2C
from pie_kit import GroveDHT, GroveLCD
from time import sleep_ms
sbernice = I2C(0, sda=Pin(4), scl=Pin(5), freq=100000)
panel = GroveLCD(sbernice)
klima = GroveDHT(2, 11)
panel.backlight(80, 220, 180)
while True:
    sleep_ms(2000)
    klima.sample()
    teplota = klima.celsius()
    vlhkost = klima.relative()
    prvni_radek = "Teplota " + str(teplota)
    druhy_radek = "Vlhkost " + str(vlhkost)
    panel.line(1, prvni_radek)
    panel.line(2, druhy_radek)`,
`from machine import Pin
from time import sleep_ms
motor = Pin(2, Pin.OUT)
motor.off()
try:
    motor.on()
    sleep_ms(1500)
finally:
    motor.off()`,
`from machine import Pin, PWM
from time import sleep_ms

motor = PWM(Pin(2))
motor.freq(1000)
try:
    for vykon in [16384, 32768, 65535, 0]:
        motor.duty_u16(vykon)
        sleep_ms(1200)
finally:
    motor.duty_u16(0)`,
`from machine import Pin, PWM
from time import sleep_ms

rameno = PWM(Pin(2))
rameno.freq(50)
while True:
    for uhel in [0, 90, 180, 90]:
        rameno.duty_u16(round(3277 + 18.2 * (uhel)))
        sleep_ms(1000)`,
`from machine import Pin
from time import sleep_ms

vpred = Pin(2, Pin.OUT)
zpet = Pin(3, Pin.OUT)
vpred.off()
zpet.off()
try:
    vpred.on()
    sleep_ms(1500)
    vpred.off()
    sleep_ms(1000)
    zpet.on()
    sleep_ms(1500)
finally:
    vpred.off()
    zpet.off()`,
`from pie_kit import Stepper
from time import sleep_ms

krok = Stepper([2, 3, 4, 5])
while True:
    krok.move_steps(1024, 3)
    sleep_ms(500)
    krok.move_steps(-1024, 3)
    sleep_ms(500)`,
`from machine import Pin
from time import sleep_ms

baze = Pin(2, Pin.OUT)
while True:
    baze.toggle()
    sleep_ms(500)`,
`from machine import Pin, ADC
from time import sleep_ms

osa_x = ADC(Pin(26))
osa_y = ADC(Pin(27))
stisk = Pin(2, Pin.IN, Pin.PULL_UP)
while True:
    poloha_x = osa_x.read_u16()
    poloha_y = osa_y.read_u16()
    stav_tlacitka = stisk.value()
    print(poloha_x, poloha_y, stav_tlacitka)
    sleep_ms(250)`,
`from pie_kit import Strip8
from time import sleep_ms

pasek = Strip8(2)
while True:
    for i in range(8):
        pasek.paint(i, 20, 0, 60)
        sleep_ms(200)
        pasek.paint(i, 0, 0, 0)`,
`from pie_kit import Keypad4
from time import sleep_ms

matice = Keypad4([2, 3, 4, 5, 6, 7, 8, 9])
while True:
    znak = matice.read_key()
    if znak:
        print(znak)
    sleep_ms(150)`,
`from machine import Pin, I2C
from pie_kit import Oled128
from time import sleep_ms

sbernice = I2C(0, sda=Pin(4), scl=Pin(5), freq=100000)
obraz = Oled128(sbernice)
obraz.erase()
obraz.draw_text("Ahoj Pico!", 12, 12)
for i in range(40):
    obraz.dot(i, 32)
    sleep_ms(50)`,
`print("Ahoj, Pico!")
print("Jak se máš?")`,
`body = 3
body += 2
print(body)`,
`for i in range(10):
    print(i)
print("Hotovo")`,
`body = 5
if body >= 5:
    print("Výhra")
else:
    print("Zkus to znovu")`,
`from machine import Pin
from time import sleep_ms

led = Pin("LED", Pin.OUT)

while True:
    led.on()
    sleep_ms(500)
    led.off()
    sleep_ms(500)`]
