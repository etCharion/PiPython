import { busPins, controller, gpioPins, hex, sensorAddress, sensors } from './sensors'
export type Part={id:string,type:string,pins:string[],value:number,label?:string,humidity?:number,readings?:Record<string,number>,address?:number}
export type Wire={a:string,b:string,color:string}
export type Circuit={parts:Part[],wires:Wire[]}
export type Project={name:string,code:string,circuit:Circuit,custom?:Record<string,string>,layout?:any,breakpoints?:number[]}
export const kinds:Record<string,[string,string[],number]>={
 rgb:['RGB LED',['R','GND','G','B'],0],
 led:['LED',['+','−'],0],button:['Tlačítko',['A','B'],0],res:['Rezistor',['A','B'],330],
 ldr:['Fotorezistor',['A','B'],50],pot:['Potenciometr',['+','S','−'],50],
 buzz:['Bzučák',['+','−'],0],tm:['TM1637',['VCC','GND','CLK','DIO'],5]
}
for(const [id,s] of Object.entries(sensors)) kinds[id]=[s.model+' · '+s.title,busPins,s.channels[0].initial]
export const rows=['+','−',...'ABCDE',...'FGHIJ','+2','−2']
export const gp=gpioPins
export const physical=['GP0','GP1','GND','GP2','GP3','GP4','GP5','GND','GP6','GP7','GP8','GP9','GND','GP10','GP11','GP12','GP13','GND','GP14','GP15','GP16','GP17','GND','GP18','GP19','GP20','GP21','GND','GP22','RUN','GP26','GP27','AGND','GP28','ADC_VREF','3V3','3V3_EN','GND','VSYS','VBUS']
export function net(id:string){
 const key=physical[Number(id.slice(1))-1]
 if(id.startsWith('P'))return key==='AGND'?'GND':key||id
 return id.replace(/^[A-E](?=\d)/,'L').replace(/^[F-J](?=\d)/,'R').replace(/^([+−]2?):\d+$/,'$1')
}
export function analyze(c:Circuit,code:string){
 const parent=new Map<string,string>()
 function root(k:string):string{let n=net(k);while(parent.has(n))n=parent.get(n)!;return n}
 for(const {a,b} of c.wires){const x=root(a),y=root(b);if(x!==y)parent.set(x,y)}
 const power=['GND','3V3','VBUS','VSYS',...gp.map(n=>'GP'+n)]
 const errors:string[]=[]
 const used=new Set<string>()
 for(const k of power){if(used.has(root(k)))errors.push('Přímé propojení pinů desky u '+k+' – zkontroluj zkrat.');used.add(root(k))}
 function find(pin:string){return power.find(k=>root(k)===root(pin))}
 function adjacent(pin:string){return c.parts.filter(p=>p.type==='res'&&p.pins.some(x=>root(x)===root(pin))).map(p=>({p,other:find(p.pins.find(x=>root(x)!==root(pin))||'')}))}
 const links=c.parts.map(p=>{
 const initialErrors=errors.length
 const sensor=sensors[p.type]
 const paths=p.pins.map(adjacent)
 const names=p.pins.map((x,i)=>find(x)||(sensor?undefined:paths[i][0]?.other))
 const gpio=names.map(n=>n?.startsWith('GP')?Number(n.slice(2)):-1)
 const pin=sensor||p.type==='tm'?gpio[2]:Math.max(...gpio)
 const err=(s:string)=>errors.push((p.label||kinds[p.type][0])+' '+p.id+' · '+s)
 if(new Set(p.pins.map(root)).size!==p.pins.length)err('Vývody jsou ve stejné vodivé řadě.')
 if(p.type!=='res'&&pin<0)err('Chybí signál GPIO.')
 if(p.type==='rgb'){
   if(find(p.pins[1])!=='GND')err('Společnou katodu připoj na GND.')
   const channels=[0,2,3]
   if(new Set(channels.map(i=>gpio[i])).size!==3)err('Každá barva potřebuje vlastní GPIO.')
   for(const i of channels){
     const label=kinds.rgb[1][i]
     if(find(p.pins[i])||paths[i].length!==1||gpio[i]<0||!(paths[i][0].p.value>0))
       err(label+' potřebuje vlastní sériový rezistor a GPIO.')
     else if(code.trim()&&!new RegExp('Pin\\(\\s*'+gpio[i]+'\\b').test(code))err(label+' · GP'+gpio[i]+' v programu nenalezen.')
   }
 }
 if(p.type==='led'&&!paths.some((r,i)=>!find(p.pins[i])&&r.length))err('Přidej sériový rezistor.')
 if(['led','buzz'].includes(p.type)&&!(gpio[0]>=0&&names[1]==='GND'||names[0]==='3V3'&&gpio[1]>=0))err('Zkontroluj polaritu a napájení.')
 if(p.type==='button'&&!names.some(n=>n==='GND'||n==='3V3'))err('Připoj GND nebo 3V3.')
 if(['pot','ldr'].includes(p.type)&&![26,27,28].includes(pin))err('Použij GP26, GP27 nebo GP28.')
 if(p.type==='pot'&&!(names[0]==='3V3'&&gpio[1]>=0&&names[2]==='GND'))err('Zapoj 3V3, signál a GND.')
 const divider=paths.flat().find(r=>r.other===(names.includes('3V3')?'GND':'3V3'))
 if(p.type==='ldr'&&!divider)err('Doplň odporový dělič.')
 if(p.type==='tm'&&(names[0]!=='3V3'||names[1]!=='GND'||gpio[3]<0))err('Zapoj VCC, GND, CLK a DIO.')
 if(sensor){
   if(names[0]!=='3V3'||names[1]!=='GND')err('VCC patří na 3V3 a GND na zem.')
   if(controller(gpio[2],gpio[3])<0)err('Zkontroluj SDA a SCL. Zkus GP4 a GP5 pro I²C 0.')
   if(!sensor.addresses.includes(sensorAddress(p)))err('Neplatná adresa pro '+sensor.model+'.')
 }
 if(!sensor&&p.type!=='rgb'&&pin>=0&&code.trim()&&!new RegExp('Pin\\(\\s*'+pin+'\\b').test(code))err('GP'+pin+' v programu nenalezen.')
 return {p,pin,names,gpio,divider,valid:errors.length===initialErrors,xBus:sensor?controller(gpio[2],gpio[3]):-1}
 })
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
 return {links,errors,root}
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
 if(p.type==='button'&&p.value)values[pin]=names.includes('3V3')?1:0
 if(p.type==='pot')values[pin]=Math.round(65535*p.value/100)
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
 return {name:titles[index],circuit:c,code:samples[index]}
}
export const titles=['Blikající LED','Maják SOS','Hrací kostka','Světelný theremin','Jingle Bells','Displej TM1637','Prázdný projekt','Čas bez čekání','Wi-Fi s limitem','I²C · Počasí ve třídě','I²C · Automatická lampička','Události · Měření a tlačítko','Barometr · Pokles tlaku','Vodováha · Náklon','Parkovací asistent · Vzdálenost','Stmívač · Potenciometr a LED','RGB LED · Míchání barev']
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
${Array.from({length:6},(_,i)=>'        led_'+(i+1)+'.value(hod >= '+(i+1)+')').join('\n')}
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
    return int(dolni + x * (horni - dolni) / 65535)
while True:
    vyska = prepocet(svetlo.read_u16(), 200, 2000)
    zvuk.freq(vyska)
    zvuk.duty_u16(prepocet(uroven.read_u16(), 0, 32768))
    print(vyska)
    sleep_ms(100)`,
`from machine import Pin, PWM
from time import sleep_ms
zvuk = PWM(Pin(15))
E4 = 330
G4 = 392
C4 = 262
D4 = 294
melodie = [(E4,300),(E4,300),(E4,600),(E4,300),(E4,300),(E4,600),(E4,150),(G4,150),(C4,450),(D4,150),(E4,1200)]
def ton(frekvence, delka):
    zvuk.freq(frekvence)
    zvuk.duty_u16(32768)
    sleep_ms(delka)
    zvuk.duty_u16(0)
    sleep_ms(25)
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
`import network
from wifi_config import SSID, PASSWORD
from time import sleep_ms, ticks_ms, ticks_diff
wifi = network.WLAN()
wifi.active(True)
wifi.connect(SSID, PASSWORD)
zacatek = ticks_ms()
while not wifi.isconnected():
    doba = ticks_diff(ticks_ms(), zacatek)
    if doba >= 10000:
        wifi.disconnect()
        print("Čas pro připojení vypršel")
        break
    sleep_ms(100)
if wifi.isconnected():
    print(wifi.ifconfig()[0])`,
`from machine import Pin, I2C
from pie_i2c import SHT31, BH1750
from time import sleep_ms
sbernice = I2C(0, sda=Pin(4), scl=Pin(5), freq=100000)
klima = SHT31(sbernice, 0x44)
svetlo = BH1750(sbernice, 0x23)
print(sbernice.scan())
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
import asyncio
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
    await asyncio.sleep_ms(100)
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
    print(tlak, "hPa", barometr.air_temperature(), "°C", barometr.air_humidity(), "%")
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
`from machine import ADC, Pin, PWM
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
    sleep_ms(1000)`]
