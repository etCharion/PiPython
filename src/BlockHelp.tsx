import { useEffect, useRef } from 'react'
import type * as B from 'blockly/core'
import { defs, render, imports } from './python'
import { kind, codeOf } from './values'
import { methods, sensors } from './sensors'

const samples:Record<string,string> = {
  main:'print("Ahoj!")',
  if:'teplota = 28\nif teplota > 25:\n    print("Je teplo")\nelse:\n    print("Je chladněji")',
  while:'x = 0\nwhile x < 3:\n    print(x)\n    x += 1',
  forever:'while True:\n    print("Tik")\n    sleep_ms(1000)',
  for:'for barva in ["červená", "modrá"]:\n    print(barva)',
  pairs:'for jmeno, body in [("Eva", 3), ("Jan", 5)]:\n    print(jmeno, body)',
  led:'led = Pin(4, Pin.OUT)\nled.on()',
  adc:'vstup = ADC(Pin(26))\nprint(vstup.read_u16())',
  pwm:'led = PWM(Pin(4))\nled.duty_u16(32768)',
  duty:'led = PWM(Pin(4))\nled.duty_u16(32768)',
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
export function describeBlock(b:B.Block) {
  const id = b.getFieldValue('unit') || kind(b)
  const shape = (b as any).shape
  const name = shape?.name
  const d = defs[id]
  const help = d?.help || String(b.getTooltip() || 'Přetáhni hodnotu do odpovídajícího bílého políčka.')
  const title = d?.title.replaceAll('@','…') || (id==='main' ? 'Program' : methods[name]?.label || b.toString(54))
  const method = id.startsWith('sense_') ? id.slice(6) : name
  const sensor = methods[method]?.type
  let sample = (id==='value'?undefined:samples[id]) || samples[shape?.op] || samples[name]
  if (['try','except','finally'].includes(id))
    sample = 'try:\n    print(int("abc"))\nexcept ValueError:\n    print("Zadej číslo")\nfinally:\n    print("Hotovo")'
  if (shape?.op === 'symbol') sample = name+' = 3\nprint('+name+')'
  if (shape?.op === 'boolean') sample = 'print('+name+')'
  if (shape?.op === 'iterator' && shape.variables > 1) sample = samples.pairs
  if (['on','off','toggle','write'].includes(id)) sample = render(defs.led)+'\n'+render(d)
  if (['freq','percent'].includes(id)) sample = render(defs.pwm)+'\n'+render(d)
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
  if (!sample && d) sample = render(d)+(d.body?'\n    print("Ahoj!")':'')
  if (!sample) sample = 'print('+codeOf(b).replaceAll('___','1')+')'
  const example = imports(sample).concat(sample).join('\n')
  return {title,help,example,color:b.getColour(),usage:b.outputConnection
    ? 'Přetáhni tento blok do bílého políčka, například do výpisu nebo podmínky.'
    : d?.body ? 'Další příkazy vlož dovnitř bloku. V Pythonu poznáš jeho tělo podle odsazení.'
    : 'Příkaz zapoj do programu. Názvy v příkladu přizpůsob svému projektu.'}
}

export function BlockHelp({info,close}:{info:ReturnType<typeof describeBlock>,close:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null)
  useEffect(()=>{dialog.current?.showModal()},[])
  return <dialog ref={dialog} className="blockGuide" aria-label="Nápověda k bloku" onClose={close}
    style={{borderTopColor:info.color}} onClick={e=>{if(e.target===dialog.current)close()}}>
    <article>
      <button onClick={close} aria-label="Zavřít nápovědu">×</button>
      <small>Nápověda k bloku</small>
      <h3 style={{color:info.color}}>{info.title}</h3>
      <p>{info.help}</p>
      <p>{info.usage}</p>
      <strong>Příklad v Pythonu</strong>
      <pre>{info.example}</pre>
    </article>
  </dialog>
}
