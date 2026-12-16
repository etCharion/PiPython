let speed=1,paused=false,steps=0,values={},ticks=0,last=0,prints=0
const send=(kind,data)=>postMessage({kind,data})
const wait=ms=>new Promise(r=>setTimeout(r,ms))
async function checkpoint(ms,line,vars){
 if(line&& (paused||performance.now()-last>70)){
 last=performance.now();send('trace',{line,vars})
 }
 let left=ms
 do{
 while(paused&&!steps)await wait(30)
 if(line&&steps){steps--;break}
 if(!left){if(!(++ticks%16))await wait(0);break}
 let part=Math.min(40*speed,left)
 await wait(part/speed)
 left-=part
 }while(left>0)
}
onmessage=async({data:d})=>{
 if(d.values)values=d.values
 if(d.speed)speed=d.speed
 if('paused'in d)paused=d.paused
 if(d.step){paused=true;steps++}
 if(!d.base)return
 try{
 const {loadMicroPython}=await import(/* @vite-ignore */ d.base+'micropython.mjs')
 const mp=await loadMicroPython({url:d.base+'micropython.wasm',stdout:x=>{if(prints++<100)send('log',x)},stderr:x=>send('log',x)})
 setInterval(()=>prints=0,500)
 mp.registerJsModule('bridge',{checkpoint,input:(pin,def)=>values[pin]??def,output:(pin,type,value)=>send('out',{pin,type,value}),now:()=>Math.floor(performance.now())})
 mp.runPython(setup)
 await mp.runPythonAsync("exec(compile("+JSON.stringify(d.code)+", 'main.py', 'exec'))")
 send('done',true)
 }catch(e){send('error',String(e))}
}
const setup=`
import sys, bridge, jsffi, time, random
def _sleep_ms(ms):
    jsffi.run_sync(bridge.checkpoint(ms,0,''))
def _step(line, scope):
    vals = [str(k)+' = '+repr(v)[:90] for k,v in scope.items() if not k.startswith('_') and isinstance(v,(str,float,int,list,tuple,bool))]
    jsffi.run_sync(bridge.checkpoint(0,line,chr(10).join(vals)))
class Pin:
    OUT=1
    IN=0
    PULL_UP=2
    PULL_DOWN=3
    def __init__(self,id,mode=0,pull=None,value=None):
        self.id=id
        self.mode=mode
        self.v=int(pull==2)
        if value is not None: self.value(value)
    def value(self,x=None):
        if x is None:
            return self.v if self.mode else bridge.input(self.id,self.v)
        self.v=int(bool(x))
        bridge.output(self.id,'led',self.v)
    def on(self): self.value(1)
    def off(self): self.value(0)
    def toggle(self): self.value(not self.v)
    __call__=value
class ADC:
    def __init__(self,pin):
        self.id=pin.id if isinstance(pin,Pin) else pin
        if self.id not in (26,27,28): raise ValueError('ADC: GP26–GP28')
    def read_u16(self): return bridge.input(self.id,0)
class PWM:
    def __init__(self,pin,freq=440,duty_u16=0):
        self.id=pin.id
        self.freq(freq)
        self.duty_u16(duty_u16)
    def freq(self,n=None):
        if n is None:return self.f
        self.f=int(n)
        bridge.output(self.id,'hz',self.f)
    def duty_u16(self,n=None):
        if n is None:return self.d
        self.d=int(n)
        if n<0 or n>65535:raise ValueError('PWM: 0–65535')
        bridge.output(self.id,'duty',self.d)
    def deinit(self): self.duty_u16(0)
class TM1637:
    def __init__(self,clk,dio,brightness=7):
        self.id=clk.id
        self.brightness(brightness)
    def brightness(self,x): bridge.output(self.id,'brightness',x)
    def show(self,s,colon=False): bridge.output(self.id,'text',str(s)[:5 if colon else 4])
    def number(self,n): self.show('%4d'%n)
    def numbers(self,a,b,colon=True): self.show('%02d'%a+(':' if colon else '')+'%02d'%b,colon)
    def temperature(self,n): self.show(str(n)+'°C')
    def write(self,data,pos=0):
        codes=[63,6,91,79,102,109,125,7,127,111]
        self.show(' '*pos+''.join(str(codes.index(x)) if x in codes else '°' if x==99 else '-' for x in data))
    def scroll(self,s,delay=250):
        t='    '+s+'    '
        for i in range(len(t)-3):
            self.show(t[i:i+4])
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
class _Network:
    WLAN = staticmethod(lambda: _station)
_station = _WLAN()
sys.modules['network'] = _Network
class _DemoConfig:
    SSID = 'Demo'
    PASSWORD = ''
sys.modules['wifi_config'] = _DemoConfig
class _Clock:
    sleep_ms=staticmethod(_sleep_ms)
    sleep=staticmethod(lambda s:_sleep_ms(s*1000))
    ticks_ms=staticmethod(lambda:bridge.now())
    ticks_diff=staticmethod(lambda a,b:a-b)
    time=staticmethod(time.time)
class _Machine:
    Pin=Pin
    ADC=ADC
    PWM=PWM
    TM1637=TM1637
sys.modules['machine']=_Machine
sys.modules['tm1637']=_Machine
sys.modules['time']=_Clock
sys.modules['utime']=_Clock
`
