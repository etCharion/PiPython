import { controller, sensors } from './sensors'
import { carFiles, carSetup } from './carPython.js'
import { gpioFiles, gpioSetup } from './gpioPython.js'
import { carRuntime } from './carRuntime.js'
const addresses = [60,62,98,...Object.values(sensors).flatMap(s => s.addresses)].sort((a,b) => a-b)
let speed=1,paused=false,advance=false,inStep=false,values={},ticks=0,last=0,prints=0
const send=(kind,data)=>postMessage({kind,data})
const wait=ms=>new Promise(r=>setTimeout(r,ms))
// Time as the program sees it. It follows the chosen speed and stands still in a pause.
let clock=0,stamp=performance.now()
function now(){
 const t=performance.now()
 if(!paused)clock+=(t-stamp)*speed
 stamp=t
 return clock
}
let guided=false,frame,displayed,car
let stops=new Set()
const tests={}
const levels=new Map(), registers=new Map()
function output(pin,type,value) {
 if(type==='duty'||type==='led'){
   const prev=levels.get(pin)
   if(prev?.type===type&&prev.value===value)return
   if(type==='led'&&value)for(const key of Object.keys(values)){
     if(!key.startsWith('shift:'))continue
     const [,data,clock,latch]=key.split(':').map(Number)
     const bits=registers.get(key)||0
     if(pin===clock)registers.set(key,((bits<<1)|(levels.get(data)?.value?1:0))&255)
     if(pin===latch)send('out',{pin:key,type:'bits',value:bits})
   }
   levels.set(pin,{type,value})
 }
 send('out',{pin,type,value})
}
function publish(){
 if(!frame)return
 displayed=frame
 last=performance.now()
 send('trace',{...frame,tests})
}
// Loops inside a program from the library. A step runs the whole call at once.
async function breathe(){
 if(!(++ticks%16))await wait(0)
 while(paused&&!inStep&&!advance)await wait(15)
}
async function checkpoint(ms,line,vars,local,items){
 if(line){
   inStep=false
   frame={line,vars,local,collections:items?JSON.parse(items):{}}
   if(stops.has(line)){
     paused=true
     advance=guided=false
     send('break',line)
   }
   if(paused || guided || performance.now()-last>80)publish()
   for(let remaining=650; guided&&!paused&&remaining>0; remaining-=25*speed)await wait(25)
   while(paused&&!advance)await wait(15)
   inStep=paused
   advance=false
   if(!(++ticks%16))await wait(0)
   return
 }
 // Sleep belongs to the current statement. A step ends at the next
 // statement, even when the previous one was already sleeping.
 if(!guided&&ms>70&&frame!==displayed)publish()
 const end=now()+ms
 while(now()<end){
   if(paused&&(inStep||advance)){advance=false;inStep=true;clock=end;return}
   if(paused){await wait(15);continue}
   await wait(Math.min(40,(end-clock)/speed))
 }
 // The timer of the browser is late by a few milliseconds, the program must not notice.
 clock=Math.min(clock,end)
}
onmessage=async({data:d})=>{
 now()
 if(d.car)car?.receive(d.car)
 if(d.values)values=d.values
 if(d.stops)stops=new Set(d.stops)
 if(d.speed)speed=d.speed
 if('guided'in d)guided=d.guided
 if('paused'in d){
   paused=d.paused
   advance=inStep=false
   if(paused)publish()
 }
 if(d.step){paused=true;advance=true}
 if(!d.base)return
 try{
 if(d.platform==='picar')car=carRuntime({world:d.world,config:d.config,remote:d.remote,inputs:d.inputs,now,send,running:()=>!paused})
 const {loadMicroPython}=await import(/* @vite-ignore */ d.base+'micropython.mjs')
 const mp=await loadMicroPython({url:d.base+'micropython.wasm',stdout:x=>{if(car)x=x.replace(/\r+$/,'').split('\r').at(-1);if(prints++<100)send('log',x);else if(prints===101)send('log','Část výpisu byla vynechána. Přidej do smyčky čekání.')},stderr:x=>send('log',x)})
 setInterval(()=>prints=0,500)
 const own=Object.entries(d.modules||{}), whole=[...own.map(([,code])=>code),d.code].join('\n')
 for (const name of ['pie_i2c','pie_events','pie_kit']) {
   if (!whole.includes(name)) continue
   const resp=await fetch(d.base+name+'.py')
   if(!resp.ok)throw Error('Chybí knihovna '+name+'.py.')
   mp.FS.writeFile(name+'.py',await resp.text())
 }
 const sensor=(sda,scl,address,rh)=>values[sda+':'+scl+':'+address+(rh?':'+(rh===true?'rh':rh):'')]??-999
 mp.registerJsModule('bridge',{breathe,controller,sensor,checkpoint,finish:(vars,items)=>send('done',{vars,collections:items?JSON.parse(items):{},tests}),rate:()=>paused?(inStep||advance?20:0):speed,input:(pin,def)=>values[pin]??def,output,test:(line,result)=>{tests[line]=result},now:()=>Math.floor(now()),...(car?{car:car.call,ask:car.ask,answer:car.answer,watch:line=>paused||guided||stops.has(line)}:{})})
 for(const name of ['network','time','machine','tm1637',...(car?[...carFiles,...gpioFiles]:[])])mp.FS.writeFile('_pie_'+name+'.py','')
 mp.runPython(setup)
 if(car){
  for(const dir of ['/home','/home/pi','/home/pi/Pictures','/home/pi/Videos'])try{mp.FS.mkdir(dir)}catch{}
  mp.runPython(carSetup)
  // Both worlds have LED, Buzzer and Servo, so gpiozero gets a space of its own.
  mp.runPython('exec('+JSON.stringify(gpioSetup)+', dict(globals()))')
 }
 for(const [name,code] of own)mp.FS.writeFile(name+'.py',code)
 const run = "exec(compile("+JSON.stringify(d.code)+", 'main.py', 'exec'), _scope)"
 const finish = "\nif 'pie_events' in sys.modules and sys.modules['pie_events']._pending:\n await sys.modules['pie_events']._main()"
 try{
  await mp.runPythonAsync(run+(car ? '\n_join_threads()' : whole.includes('pie_events') ? finish : ''))
 }catch(e){
  // sys.exit() is a regular way to end a program.
  if(!/SystemExit(?::[^\n]*)?\s*$/.test(String(e))&&!(car&&/KeyboardInterrupt:?\s*$/.test(String(e).trim())))throw e
 }
 car?.finish()
 mp.runPython('bridge.finish(_pie_vars(_scope),_pie_items(_scope))')
 }catch(e){send('error',{message:String(e),line:frame?.line||0})}
}
const setup=`
import sys, bridge, jsffi, time, random, asyncio
_wasm_delay = asyncio.sleep_ms
async def _delay(ms):
    while ms > 0 or not bridge.rate():
        rate = bridge.rate()
        if not rate:
            await _wasm_delay(20)
            continue
        chunk = min(ms, 40 * rate)
        await _wasm_delay(max(1, round(chunk / rate)))
        ms -= chunk
    if ms == 0:
        await _wasm_delay(0)
asyncio.sleep_ms = _delay
def _wait(ms):
    jsffi.run_sync(bridge.checkpoint(ms,0,''))
# The board is strict about the kind of numbers, the simulation must be too.
def _int(n):
    if not isinstance(n,int):
        raise TypeError("can't convert "+type(n).__name__+" to int")
    return n
def _sleep_ms(ms):
    _wait(_int(ms))
def _sleep(s):
    if not isinstance(s,(int,float)):
        raise TypeError("can't convert "+type(s).__name__+" to float")
    _wait(s*1000)
def _pie_vars(scope):
    vals = [str(k)+' = '+repr(v)[:90] for k,v in scope.items() if not k.startswith('_') and k.upper() not in ('SSID','PASSWORD','HESLO','TOKEN') and isinstance(v,(str,float,int,list,tuple,dict,bool))]
    return chr(10).join(vals[:60])
import json as _pie_json
def _pie_items(scope):
    items = {}
    for name,value in scope.items():
        if name.startswith('_') or name.upper() in ('PASSWORD','HESLO','TOKEN','SSID') or not isinstance(value,(list,dict,tuple)):
            continue
        rows = []
        for k,v in (value.items() if isinstance(value,dict) else enumerate(value)):
            if len(rows) == 40:
                break
            rows.append((repr(k)[:60],repr(v)[:100]))
        items[name] = dict(kind=type(value).__name__,size=len(value),rows=rows)
        if len(items) == 12:
            break
    return _pie_json.dumps(items) if items else ''
def _pie_test(line,value):
    result = bool(value)
    bridge.test(line,result)
    return result
def _step(line, scope):
    if isinstance(scope,tuple):
        own = {}
        for name,read in scope:
            try:
                own[name] = read()
            except NameError:
                pass
        scope = own
    jsffi.run_sync(bridge.checkpoint(0,line,_pie_vars(scope),scope is not _scope,_pie_items(scope)))
def _input(*args):
    raise RuntimeError('Příkaz input tu nemá kam přijmout odpověď. Zapiš hodnotu do proměnné, například jmeno = "Eva", nebo použij tlačítko.')
def _pie_tick():
    jsffi.run_sync(bridge.breathe())
    return False
import builtins
builtins._pie_tick = _pie_tick
builtins.input = _input
# The student's program has its own names. A missing import must fail here too.
_scope = {'__name__':'__main__', '_step':_step, '_pie_test':_pie_test, 'input':_input}
def _gpio(pin):
    if isinstance(pin,str) and pin[:2] == 'GP' and pin[2:].isdigit():
        return int(pin[2:])
    if isinstance(pin,str) and pin != 'LED' and pin[:7] != 'WL_GPIO':
        raise ValueError('unknown named pin "'+pin+'"')
    if isinstance(pin,float):
        _int(pin)
    if isinstance(pin,int) and not 0 <= pin <= 29:
        raise ValueError('invalid pin')
    return pin
class Pin:
    OUT=1
    IN=0
    PULL_UP=2
    PULL_DOWN=3
    def __init__(self,id,mode=-1,pull=None,value=None):
        self.id=_gpio(id)
        self.mode=0
        self.init(mode,pull,value)
    def init(self,mode=-1,pull=None,value=None):
        if mode>=0: self.mode=mode
        self.v=int(pull==2)
        if value is not None: self.value(value)
    def value(self,x=None):
        if x is None:
            return self.v if self.mode else bridge.input(self.id,self.v)
        self.v=int(bool(x))
        if self.mode: bridge.output(self.id,'led',self.v)
    def on(self): self.value(1)
    def off(self): self.value(0)
    high=on
    low=off
    def toggle(self): self.value(not self.v)
    __call__=value
class ADC:
    CORE_TEMP=4
    def __init__(self,pin):
        self.id=pin.id if isinstance(pin,Pin) else _gpio(pin)
        if not isinstance(pin,Pin) and pin in (0,1,2,3): self.id=26+pin
        if self.id not in (4,26,27,28): raise ValueError('ADC: GP26–GP28')
    def read_u16(self): return 14021 if self.id==4 else bridge.input(self.id,0)
class PWM:
    def __init__(self,pin,freq=440,duty_u16=0):
        self.id=pin.id if isinstance(pin,Pin) else _gpio(pin)
        self.init(freq,duty_u16)
    def init(self,freq=440,duty_u16=0):
        self.freq(freq)
        self.duty_u16(duty_u16)
    def freq(self,n=None):
        if n is None:return self.f
        self.f=_int(n)
        if n<8:raise ValueError('freq too small')
        bridge.output(self.id,'hz',self.f)
    def duty_u16(self,n=None):
        if n is None:return self.d
        self.d=_int(n)
        if n<0 or n>65535:raise ValueError('PWM: 0–65535')
        bridge.output(self.id,'duty',self.d)
    def duty_ns(self,n=None):
        if n is None:return round(self.d*1000000000/65535/self.f)
        self.duty_u16(min(65535,round(_int(n)*self.f*65535/1000000000)))
    def deinit(self): self.duty_u16(0)
class TM1637:
    def __init__(self,clk,dio,brightness=7):
        self.id=clk.id
        self.brightness(brightness)
    def brightness(self,x=None):
        if x is None: return self.b
        if not 0 <= x <= 7: raise ValueError('Brightness out of range')
        self.b=x
        bridge.output(self.id,'brightness',x)
    def _put(self,s): bridge.output(self.id,'text',s)
    def _check(self,s):
        for i in range(len(s)):
            o=ord(s[i])
            if not (o in (32,42,45) or 48<=o<=57 or 65<=o<=90 or 97<=o<=122):
                raise ValueError("Character out of range: {:d} '{:s}'".format(o,chr(o)))
        return s
    def show(self,s,colon=False):
        s=self._check(s)
        self._put(s[:2]+':'+s[2:4] if colon and len(s)>1 else s[:4])
    def number(self,n): self.show('{0: >4d}'.format(max(-999,min(n,9999))))
    def numbers(self,a,b,colon=True): self.show('{0:0>2d}{1:0>2d}'.format(max(-9,min(a,99)),max(-9,min(b,99))),colon)
    def temperature(self,n): self._put(('lo' if n < -9 else 'hi' if n > 99 else '{0: >2d}'.format(n))+'°C')
    def write(self,data,pos=0):
        codes=[63,6,91,79,102,109,125,7,127,111]
        self._put(' '*pos+''.join(str(codes.index(x)) if x in codes else '°' if x==99 else '-' for x in data))
    def scroll(self,s,delay=250):
        t='    '+self._check(s)+'    '
        for i in range(len(t)-3):
            self._put(t[i:i+4])
            _sleep_ms(delay)
class _WLAN:
    def __init__(self):
        self._active = False
        self._connected = False
    def active(self, enabled=None):
        if enabled is None:
            return self._active
        self._active = bool(enabled)
        if not self._active:
            self.disconnect()
    def connect(self, ssid, password=None):
        if not self._active:
            raise OSError('Zapni stanici Wi-Fi pomocí active(True).')
        self._connected = bool(ssid)
    def isconnected(self):
        return self._connected
    def ifconfig(self):
        if self._connected:
            return ('192.0.2.2', '255.255.255.0', '192.0.2.1', '192.0.2.1')
        return ('0.0.0.0',) * 4
    def disconnect(self):
        self._connected = False
# Real modules, so that from time import * copies plain functions as on the board.
def _module(name, *aliases, **names):
    m = __import__('_pie_'+name)
    m.__name__ = name
    for key,value in names.items():
        setattr(m,key,value)
    for alias in (name,)+aliases:
        sys.modules[alias] = m
_station = _WLAN()
_module('network', STA_IF=0, AP_IF=1, WLAN=lambda mode=0: _station)
class _DemoConfig:
    SSID = 'Demo'
    PASSWORD = ''
sys.modules['wifi_config'] = _DemoConfig
_module('time', 'utime', sleep_ms=_sleep_ms, sleep_us=lambda us:_wait(_int(us)/1000), ticks_us=lambda:bridge.now()*1000,
    sleep=_sleep, ticks_ms=lambda:bridge.now(), ticks_diff=lambda a,b:a-b, ticks_add=lambda a,b:a+b, time=time.time)
def _packet(value):
    pair = bytes((value >> 8, value & 255))
    crc = 255
    for n in pair:
        crc ^= n
        for i in range(8):
            crc = (crc * 2 ^ (49 if crc >= 128 else 0)) % 256
    return pair + bytes((crc,))

class I2C:
    def __init__(self, id, *, sda=None, scl=None, freq=400000):
        self.sda = sda.id if sda else (4 if id == 0 else 6)
        self.scl = scl.id if scl else self.sda + 1
        if id not in (0, 1) or bridge.controller(self.sda, self.scl) != id:
            raise ValueError('Nesprávné GPIO pro I2C. Zkus I2C 0, SDA GP4 a SCL GP5.')
        self.ready = {}

    def scan(self):
        return [a for a in ${JSON.stringify(addresses)} if bridge.sensor(self.sda, self.scl, a, False) != -999]

    def _value(self, addr, rh=False):
        v = bridge.sensor(self.sda, self.scl, addr, rh)
        if v == -999:
            raise OSError('I2C: na adrese %s nic neodpovídá. Zkontroluj napájení, SDA, SCL a adresu.' % hex(addr))
        return v

    def _pie_read(self, addr, model, channel):
        models = ${JSON.stringify(Object.fromEntries(Object.values(sensors).map(s => [s.model, s.addresses])))}
        if addr not in models[model]:
            raise OSError('Adresa neodpovídá čidlu ' + model)
        return self._value(addr, channel)

    def writeto(self, addr, buf):
        self._value(addr)
        if addr in (62,98):
            key = 'lcd:%d:%d' % (self.sda, self.scl)
            if addr == 98:
                bridge.output(key, 'rgb'+str(buf[0]), buf[1])
            elif buf[0] == 128:
                self.row = 2 if buf[1] == 192 else 1
                if buf[1] == 1:
                    bridge.output(key, 'row1', '')
                    bridge.output(key, 'row2', '')
            else:
                bridge.output(key, 'row'+str(self.row), bytes(buf[1:]).decode())
            return len(buf)
        if addr in ${JSON.stringify(sensors.sht31.addresses)} and bytes(buf) == bytes((36, 0)):
            self.ready[addr] = 6
        elif addr in ${JSON.stringify(sensors.bh1750.addresses)} and bytes(buf) == bytes((32,)):
            self.ready[addr] = 2
        else:
            raise OSError('I2C: tento příkaz čidlo v simulaci nepodporuje.')
        return len(buf)

    def readfrom(self, addr, count):
        v = self._value(addr)
        if self.ready.pop(addr, None) != count:
            raise OSError('I2C: nejprve spusť měření čidla.')
        if count == 2:
            raw = round(v * 1.2)
            return bytes((raw >> 8, raw & 255))
        return _packet(round((v + 45) * 65535 / 175)) + _packet(round(self._value(addr, True) * 65535 / 100))

_module('machine', bridge=bridge, I2C=I2C, Pin=Pin, ADC=ADC, PWM=PWM)
_module('tm1637', TM1637=TM1637)
`
