import {kitModules} from './kit'
const sleep=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms))
const enc=new TextEncoder()
export function pack(bytes:Uint8Array){
 let s=''
 for(const v of bytes)s+=String.fromCharCode(v)
 return btoa(s)
}
export const unpack=(s:string)=>Uint8Array.from(atob(s),x=>x.charCodeAt(0))
export class Pico{
 port?:SerialPort
 reader?:ReadableStreamDefaultReader<Uint8Array>
 buffer=''
 capturing=false
 busy=false
 running=false
 private stderr:string|null=null
 private source=''
 constructor(public log:(s:string)=>void,public status:(s:string)=>void,private onRunning?:(running:boolean)=>void,private onError?:(text:string,source:string)=>void){}
 private setRunning(value:boolean){
 this.running=value
 this.stderr=null
 this.onRunning?.(value)
 }
 private output(text:string){
 // Raw REPL ends stdout and stderr separately, possibly in different USB packets.
 if(!this.running){this.log(text);return}
 if(this.stderr===null){
   const end=text.indexOf('\x04')
   if(end<0){this.log(text);return}
   if(end)this.log(text.slice(0,end))
   this.stderr=''
   text=text.slice(end+1)
 }
 const end=text.indexOf('\x04')
 if(end<0){this.stderr=(this.stderr+text).slice(-16000);return}
 const error=(this.stderr+text.slice(0,end)).trim()
 this.setRunning(false)
 if(error){
   if(this.onError)this.onError(error,this.source)
   else this.log(error)
 }
 }
 async connect(){
 if(!navigator.serial)throw Error('USB vyžaduje Chrome nebo Edge na HTTPS. Na Macu použij Chrome.')
 const port=await navigator.serial.requestPort()
 try{await port.open({baudRate:115200})}catch{throw Error('Port se nepodařilo otevřít. Zavři Thonny a jiné karty s Pico, prověř oprávnění ChromeOS.')}
 this.port=port
 this.status('Ověřuji…')
 this.listen(port)
 try{
 const info=await this.raw('import sys, os\nprint(sys.implementation.name,os.uname().machine,sys.version)')
 if(!info.includes('micropython'))throw Error('Nepodařilo se ověřit MicroPython.')
 this.status('Připojeno');this.log(info)
 }catch(e){await this.close();throw e}
 }
 async listen(port:SerialPort){
 const reader=port.readable!.getReader(),decoder=new TextDecoder()
 this.reader=reader
 try{while(true){
 const r=await reader.read();if(r.done)break
 const text=decoder.decode(r.value,{stream:true})
 if(this.capturing)this.buffer+=text
 else this.output(text)
 }}catch{this.log('USB odpojeno. Zkontroluj datový kabel.')}
 finally{reader.releaseLock();this.reader=undefined;if(this.port===port){this.port=undefined;this.setRunning(false);this.status('Odpojeno')}}
 }
 async close(){const p=this.port;this.port=undefined;this.setRunning(false);await this.reader?.cancel().catch(()=>{});await p?.close().catch(()=>{});this.status('Odpojeno')}
 async send(data:string){
 if(!this.port?.writable)throw Error('Připoj Pico přes USB.')
 const w=this.port.writable.getWriter()
 try{const bytes=enc.encode(data);for(let i=0;i<bytes.length;i+=128){
 await w.write(bytes.slice(i,i+128));if(bytes.length>128)await sleep(8)
 }}finally{w.releaseLock()}
 }
 async until(delim:string,ms=4000){
 const end=Date.now()+ms
 while(this.port&&Date.now()<end){
 const i=this.buffer.indexOf(delim)
 if(i>=0){const s=this.buffer.slice(0,i);this.buffer=this.buffer.slice(i+delim.length);return s}
 await sleep(12)
 }
 throw Error('Pico neodpovídá. Zkontroluj MicroPython, port, BOOTSEL a datový kabel.')
 }
 async raw(code:string,run=false){
 if(this.busy)throw Error('Probíhá přenos. Počkej na dokončení.')
 if(/[\x01-\x05]/.test(code))throw Error('Nepovolený řídicí znak.')
 if(this.running)await this.stop()
 this.busy=true;this.capturing=true;this.buffer=''
 try{
 await this.send('\r\x03\x03');await sleep(100);this.buffer=''
 await this.send('\r\x01')
 await this.until('raw REPL; CTRL-B to exit');await this.until('>')
 await this.send(code);await this.send('\x04')
 await this.until('OK')
 if(run){
 this.source=code
 this.setRunning(true)
 const text=this.buffer;this.buffer=''
 if(text)this.output(text)
 return ''
 }
 const data=await this.until('\x04',15000),err=await this.until('\x04')
 if(err)throw Error(err)
 return data.trim()
 }finally{
 if(!run||!this.running)await this.send('\x02').catch(()=>{})
 this.capturing=false;this.busy=false
 }
 }
 async stop(){this.setRunning(false);await this.send('\x03\x03\r\x02')}
 async files(){return JSON.parse(await this.raw("import os,json\nprint(json.dumps(os.listdir()))")) as string[]}
 async read(name:string){
 const src=await this.raw("import binascii\nwith open("+JSON.stringify(name)+",'rb') as f:\n while True:\n  b=f.read(384)\n  if not b: break\n  print(binascii.b2a_base64(b).decode().strip())")
 return unpack(src.replace(/\s/g,''))
 }
 async upload(name:string,data:Uint8Array){
 if(!/^[\w.-]+\.(m?py|pipython)$/.test(name))throw Error('Použij jednoduchý název .py, .mpy nebo .pipython.')
 const tmp=JSON.stringify('.pipython-'+crypto.randomUUID().slice(0,8))
 await this.raw("import os,binascii\ns=os.statvfs('/')\nif s[0]*s[3]<"+(data.length+1024)+": raise OSError('Nedostatek mista')\nf=open("+tmp+",'wb')\nf.close()")
 for(let i=0;i<data.length;i+=1536){
 const chunk=pack(data.slice(i,i+1536))
 await this.raw("import binascii\nwith open("+tmp+",'ab') as f:\n f.write(binascii.a2b_base64('"+chunk+"'))")
 }
 const copy=await this.read(JSON.parse(tmp))
 if(copy.length!==data.length||copy.some((x,i)=>data[i]!==x))throw Error('Kontrola zápisu selhala, původní soubor zůstal zachován.')
 await this.raw("import os\nos.rename("+tmp+","+JSON.stringify(name)+")")
 this.log('Uloženo a ověřeno · '+name)
 }
 private async library(name:string,check:string){
 const result=await this.raw("try:\n "+check+"\n print('ano')\nexcept (ImportError, AttributeError):\n print('ne')")
 if(result.endsWith('ano'))return
 if((await this.files()).includes(name))throw Error('Soubor '+name+' už na Pico je, ale neobsahuje potřebné funkce. Nejdřív ho zálohuj a přes Přidat .py nahraj aktuální verzi. Potom desku restartuj.')
 if(!confirm('V Pico chybí '+name+'. Nainstalovat?'))throw Error('Instalace zrušena.')
 const resp=await fetch('./'+name)
 if(!resp.ok)throw Error('Soubor '+name+' nelze načíst.')
 await this.upload(name,new Uint8Array(await resp.arrayBuffer()))
 await this.raw(check)
 }
 async dependencies(code:string){
 if(/^\s*(from pie_kit |import pie_kit\b)/m.test(code))
 {
   const required=kitModules.filter(name=>code.includes(name))
   await this.library('pie_kit.py','from pie_kit import '+(required.length?required:kitModules).join(', '))
 }
 if(/^\s*(from pie_i2c |import pie_i2c\b)/m.test(code)){
 const methods=/\.(measure|lux)_async\(/.test(code)?'; SHT31.measure_async; BH1750.lux_async':''
 const extra = ['BME280','LIS3DH','VL53L0X'].filter(name => code.includes(name))
 await this.library('pie_i2c.py','from pie_i2c import '+['SHT31','BH1750',...extra].join(', ')+methods)
 if(extra.includes('VL53L0X'))await this.library('pie_vl53.py','from pie_vl53 import VL53L0X as _PieRange')
 }
 if(/^\s*(from pie_events |import pie_events\b)/m.test(code))
 await this.library('pie_events.py','from pie_events import on_press, on_release, every, schedule, run_events')
 if(!/^(from tm1637 |import tm1637)/m.test(code))return
 const result=await this.raw("try:\n import tm1637\n print('ano')\nexcept ImportError:\n print('ne')")
 if(result.endsWith('ano'))return
 if(!confirm('V Pico chybí knihovna TM1637. Nainstalovat?'))throw Error('Instalace zrušena.')
 const resp=await fetch('./tm1637.py')
 if(!resp.ok)throw Error('Ovladač nelze načíst.')
 await this.upload('tm1637.py',new Uint8Array(await resp.arrayBuffer()))
 await this.raw('from tm1637 import TM1637')
 }
 // Programs from the student's library that the main program imports.
 async modules(files:Record<string,string>){
 const names=Object.keys(files)
 if(!names.length)return
 const present=await this.files()
 for(const name of names){
 const file=name+'.py',data=enc.encode(files[name])
 if(present.includes(file)){
 const old=await this.read(file)
 if(old.length===data.length&&old.every((x,i)=>x===data[i]))continue
 if(!confirm('Na Pico už je jiný soubor '+file+'. Přepsat ho programem z projektu?'))throw Error('Nahrávání zrušeno.')
 }
 await this.upload(file,data)
 }
 // A module stays in memory between two runs, the program would get its old form.
 await this.raw('import sys\nfor n in '+JSON.stringify(names)+':\n if n in sys.modules:\n  del sys.modules[n]')
 }
 async compile(code:string){await this.raw("compile("+JSON.stringify(code)+",'main.py','exec')")}
}
