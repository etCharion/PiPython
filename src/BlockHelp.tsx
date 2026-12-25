import {WikiText, openWiki} from './wikiLinks'
import {wikiText} from './wikiText'
import { useEffect, useRef, useState } from 'react'
import { CodeBlocks } from './LessonBlocks'
import { wikiBlocks } from './wikiBlocks'
import { useOf } from './wikiUse'
import { pathOf } from './shelves'
import type * as B from 'blockly/core'
import { defs, render, imports } from './python'
import { kind, codeOf } from './values'
import { methods, sensors } from './sensors'
import { onCar, platform } from './platform'
import { carById, carCommands, familyOf, inFamily, type Command } from './picar'

const before:Record<string,string>={
  car_say:'hlas.set_voice("cs-CZ-VlastaNeural", spare="cs_CZ-kasandra-medium")',
  car_detected:'Vilib.camera_start(vflip=False, hflip=False)\nVilib.color_detect("red")\nsleep(1)',
  car_askImage:'Vilib.camera_start(vflip=False, hflip=False)\nsleep(1)\nVilib.take_photo("snimek", "/home/pi/Pictures")',
  car_line:'odstiny = auto.get_grayscale_data()',car_cliff:'odstiny = auto.get_grayscale_data()',
  car_lower:'text = "AHOJ"',car_fileRead:'open("/home/pi/data.json", "w").write("Ahoj")',
  car_colorAny:'barva = "red"\nVilib.camera_start(vflip=False, hflip=False)',
  car_keyDot:'import readchar',car_timeSleep:'import time',
}
before.car_askImageStream=before.car_askImage
// A command of the car works only with the parts that it names.
export function carSample(c:Command){
  if(c.id==='car_keyName')return 'klavesa = readkey().lower()\nif klavesa == "w":\n    print("Vpřed")\nelif klavesa == key.SPACE:\n    print("Stop")'
  const need=c.args.flatMap((arg,i)=>{
    const family=familyOf(arg)
    const make=family&&carCommands.find(x=>x.makes&&inFamily(x.id,family)&&!x.alt)
    return make?[carSample({...make,defaults:make.defaults.map((v,k)=>make.args[k]==='='?c.defaults[i]:make.makes==='tts'&&c.only?c.only[0]:v)}),
      ...make.makes==='tts'&&c.id==='car_assistant'?[before.car_say]:[]]:arg==='Function'?['def '+c.defaults[i]+'():\n    print("Ahoj!")']:[]
  })
  const row=render(c as any)+(/^car_gon/.test(c.id)?'\npause()':'')
  return [...new Set([...need,...before[c.id]?.split('\n')||[],c.output?'print('+row+')':row])].join('\n')
}
const samples:Record<string,string> = {
  ledOnboard:'led = Pin("LED", Pin.OUT)\nled.on()',
  chipADC:'cip = ADC(4)\nprint(cip.read_u16())',
  decrease:'zbyva = 10\nzbyva -= 1\nprint(zbyva)',
  unpack:'bod = (3, 5)\nx, y = bod\nprint(x, y)',
  retEmpty:'def vypis(x):\n    if x == 0:\n        return\n    print(x)\nvypis(2)',
  deinit:'vystup = PWM(Pin(4))\nvystup.freq(1000)\nvystup.deinit()',
  index:'body = [7, 9]\nprint(body.index(9))',
  pop:'body = [7, 9]\nprint(body.pop(0))',
  last:'body = [7, 9]\nprint(body.pop())',
  upper:'print("ahoj".upper())',
  split:'print("a,b".split(","))',
  words:'print("Dobrý den".split())',
  formatted:'body = 7\nprint(f"Body {body}")',
  sorted:'print(sorted([8, 2, 5]))',
  main:'print("Ahoj!")',
  if:'teplota = 28\nif teplota > 25:\n    print("Je teplo")\nelse:\n    print("Je chladněji")',
  while:'x = 0\nwhile x < 3:\n    print(x)\n    x += 1',
  forever:'while True:\n    print("Tik")\n    sleep_ms(1000)',
  for:'for barva in ["červená", "modrá"]:\n    print(barva)',
  pairs:'for jmeno, body in [("Eva", 3), ("Jan", 5)]:\n    print(jmeno, body)',
  led:'led = Pin(4, Pin.OUT)\nled.on()',
  adc:'vstup = ADC(Pin(26))\nprint(vstup.read_u16())',
  pwm:'led = PWM(Pin(4))\nled.freq(1000)\nled.duty_u16(32768)',
  duty:'led = PWM(Pin(4))\nled.freq(1000)\nled.duty_u16(32768)',
  read_u16:'vstup = ADC(Pin(26))\nprint(vstup.read_u16())',
  value:'tlacitko = Pin(1, Pin.IN, Pin.PULL_UP)\nprint(tlacitko.value())',
  get:'body = {"Eva": 3}\nprint(body.get("Eva", 0))',
  item:'barvy = ["modrá", "bílá"]\nprint(barvy[0])',
  list:'mereni = [10, 20, 30]\nprint(mereni[0])',
  tuple:'ton = (440, 500)\nmelodie = [ton]\nmelodie.append((660, 250))\nprint(ton[0])',
  dict:'body = {"Eva": 3}\nprint(body["Eva"])',
  choice:'print(choice(["orel", "panna"]))',
  boolean:'if True:\n    print("Platí")',
  break:'for i in range(5):\n    if i == 2:\n        break\n    print(i)',
  continue:'for i in range(5):\n    if i == 2:\n        continue\n    print(i)',
  increase:'x = 0\nx += 1\nprint(x)',
  global:'stav = 0\ndef zmen():\n    global stav\n    stav = 1\nzmen()',
  ret:'def soucet(a, b):\n    return a + b\nprint(soucet(2, 3))',
  range:'for i in range(2, 9, 2):\n    print(i)',
  isconnected:'wifi = WLAN()\nprint(wifi.isconnected())',
  ifconfig:'wifi = WLAN()\nif wifi.isconnected():\n    print(wifi.ifconfig()[0])',
  ticks_diff:'zacatek = ticks_ms()\nsleep_ms(50)\nprint(ticks_diff(ticks_ms(), zacatek))',
  abs:'print(abs(-3))',
  round:'print(round(3.8))',
  sum:'body = [2, 4, 3]\nprint(sum(body))',
  len:'body = [2, 4, 3]\nprint(len(body))',
  min:'print(min([2, 4, 3]))',
  max:'print(max([2, 4, 3]))',
  int:'print(int("42"))',
  float:'print(float("3.5"))',
  str:'print("Body " + str(7))',
  randint:'print(randint(1, 6))',
  uniform:'print(uniform(0, 10))',
  not:'prsi = False\nprint(not prsi)',
  call:'def pozdrav(jmeno):\n    print(jmeno)\npozdrav("Eva")',
  def:'def dvojnasobek(x):\n    return x * 2\nprint(dvojnasobek(3))',
}
const groups:Record<string,Map<string,string>>={}
function groupOf(textKey:string){
  groups[platform()]??=new Map(wikiBlocks().reverse().map(e=>[e.textKey,e.group]))
  return groups[platform()].get(textKey)||pathOf('ownNames')
}
export function describeBlock(b:B.Block) {
  const id = b.getFieldValue('unit') || kind(b)
  const shape = (b as any).shape
  const name = shape?.name
  const d = defs[id]
  const help = d?.help || String(b.getTooltip() || 'Přetáhni hodnotu do odpovídajícího bílého políčka.')
  const title = (d?.title || (shape?.op === 'car' && carById[name].title) || '').replaceAll('@','…') || (id==='main' ? 'Program' : methods[name]?.label || b.toString(54))
  const method = id.startsWith('sense_') ? id.slice(6) : name
  const sensor = methods[method]?.type
  let sample = (id==='value'?undefined:samples[id]) || samples[shape?.op] || samples[name]
  if (['setItem','delItem','sortList','removeItem','insertItem','popLast','popItem'].includes(id)) sample='body = [5, 2]\n'+render(d)+'\nprint(body)'
  if (['try','catchAs','catchType','except','finally'].includes(id))
    sample = 'try:\n    print(int("abc"))\nexcept ValueError:\n    print("Zadej číslo")\nfinally:\n    print("Hotovo")'
  if (shape?.op === 'symbol') sample = name+' = 3\nprint('+name+')'
  if (shape?.op === 'boolean') sample = 'print('+name+')'
  if (shape?.op === 'iterator' && shape.variables > 1) sample = samples.pairs
  if (['on','off','toggle','write'].includes(id)) sample = render(defs.led)+'\n'+render(d)
  if (['freq','percent'].includes(id)) sample = render(defs.pwm)+(id==='percent'?'\nzvuk.freq(440)':'')+'\n'+render(d)
  if (id.startsWith('tm_')) sample = render(defs.tm)+'\n'+render(d)
  if (['wifi_active','wifi_disconnect','wifi_connect'].includes(id))
    sample = render(defs.wifi_station)+'\n'+(id==='wifi_connect' ? 'wifi.active(True)\n' : '')+render(d)
  if (['asyncLight','asyncClimate','awaitMs'].includes(id)) {
    const config = id==='awaitMs' ? '' : render(defs.i2c)+'\n'+render(defs[id==='asyncLight'?'bh1750':'sht31'])+'\n'
    sample = config+'async def ukazka():\n    '+render(d)+'\nschedule(ukazka)\nrun_events()'
  }
  if (['schedule','every','on_press','on_release','runEvents'].includes(id)) {
    const config = id.startsWith('on_') ? 'start = Pin(1, Pin.IN, Pin.PULL_UP)\n' : ''
    sample = config+'async def blikni():\n    print("Teď!")\n'+render(id==='runEvents' ? defs.schedule : d)+'\nrun_events()'
  }
  if (shape?.op === 'binary') sample = 'print(6 '+(b.getFieldValue('name') || name)+' 2)'
  if (sensor || sensors[id]) {
    const type = sensor || id
    const def = defs[type]
    sample = render(defs.i2c)
    if (type !== 'i2c') sample += '\n'+render(def)
    sample += '\nprint('+def.defaults[0]+'.'+(sensor ? method : sensors[type].channels[0].method)+'())'
  }
  if (onCar()) {
    const command = shape?.op === 'car' ? carById[name] : carById[id]
    if (command) sample = carSample(command)
    if (id === 'import') sample = 'from '+b.getFieldValue('f0')+' import '+b.getFieldValue('f1')
  }
  if (onCar()) sample=sample?.replace(/sleep_ms\((\d+)\)/g,(_,n)=>'sleep('+n/1000+')').replace('Ahoj Pico','Ahoj Evo')
  if (!sample && d) sample = render(d)+(d.body?'\n    print("Ahoj!")':'')
  if (!sample) sample = 'print('+codeOf(b).replaceAll('___','1')+')'
  const example = imports(sample).concat(sample).join('\n')
  const key=id!=='value'?(id==='import'&&b.getFieldValue('f0')==='wifi_config'?'wifi_config':id)
    :shape.op==='binary'?(['and','or'].includes(b.getFieldValue('name'))?'and':shape.check==='Boolean'?'compare':'binary')
    :shape.op==='choice'&&name==='options'?'options':shape.op==='call'&&b.outputConnection?'callValue'
    :shape.op==='collection'?name+'Value':['item','symbol','call','choice'].includes(shape.op)?shape.op:name
  const parent=({elif:'if',else:'if',except:'try',finally:'try',pairs:'for',rangeStep:'range',sec:'ms'} as Record<string,string>)[key]||key
  const topic=key==='main'||id.startsWith('slot')?'p:bloky':'b:'+parent
  const textKey=methods[key]?'sense_'+key:key
  const text=wikiText(textKey)
  const use=useOf({textKey,group:groupOf(textKey)})
  return {title,help,topic,text,example,use,color:b.getColour(),usage:b.outputConnection
    ? 'Přetáhni tento blok do bílého políčka, například do výpisu nebo podmínky.'
    : d?.body ? 'Další příkazy vlož dovnitř bloku. V Pythonu poznáš jeho tělo podle odsazení.'
    : 'Příkaz zapoj do programu. Názvy v příkladu přizpůsob svému projektu.'}
}

export function BlockHelp({info,close}:{info:ReturnType<typeof describeBlock>,close:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null)
  // Blockly needs a visible place to measure the blocks.
  const [open,ready]=useState(false)
  useEffect(()=>{
    dialog.current?.showModal()
    ready(true)
    window.addEventListener('pipython:wiki',close)
    return ()=>window.removeEventListener('pipython:wiki',close)
  },[close])
  return <dialog ref={dialog} className="blockGuide" aria-label="Nápověda k bloku" onClose={close}
    style={{borderTopColor:info.color}} onClick={e=>{if(e.target===dialog.current)close()}}>
    <article>
      <button onClick={close} aria-label="Zavřít nápovědu">×</button>
      <small>Nápověda k bloku</small>
      <h3 style={{color:info.color}}>{info.title}</h3>
      <WikiText text={info.help}/>
      <WikiText text={'**K čemu to je** · '+info.use}/>
      {info.text&&<WikiText text={info.text}/>}
      <button onClick={()=>{close();openWiki(info.topic)}}>Otevřít ve wiki</button>
      <p>{info.usage}</p>
      <strong>Příklad v blocích</strong>
      {open&&<CodeBlocks code={info.example}/>}
      <strong>Stejný příklad v Pythonu</strong>
      <pre>{info.example}</pre>
    </article>
  </dialog>
}
