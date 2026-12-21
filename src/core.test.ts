import {describe,it,expect} from 'vitest'
import {example,analyze,inputs,net} from './model'
import {render,matchLine,defs,checks,traced,imports} from './python'
import {Pico,pack,unpack} from './device'
describe('Výuka',()=>{
 for(let i=0;i<6;i++)it('ukázka '+i,()=>{
 const p=example(i)
 expect(checks(p.code)).toEqual([])
 expect(analyze(p.circuit,p.code).errors).toEqual([])
 for(const s of p.code.split('\n').filter(Boolean)){
 const b=matchLine(s.trim());expect(render(defs[b.id],b.fields)).toBe(s.trim())
 }
 const tr=traced(p.code)
 expect(tr.map.length).toBe(tr.code.split('\n').length)
 })
 it('nerozbije víceřádkový seznam',()=>expect(traced('x = [\n  1,\n  2]').code.split('_step')).toHaveLength(2))
 it('doplní chybějící importy',()=>expect(imports('from machine import Pin\nz = PWM(Pin(15))\nsleep_ms(5)')).toEqual(['from machine import PWM','from time import sleep_ms']))
 it('vodivé řady',()=>{expect(net('A3')).toBe(net('E3'));expect(net('E3')).not.toBe(net('F3'));expect(net('+:1')).toBe(net('+:28'));expect(net('P1')).toBe('GP0')})
 it('tlačítko proti zemi',()=>{const p=example(1);p.circuit.parts[2].value=1;expect(inputs(analyze(p.circuit,p.code).links)[1]).toBe(0)})
 it('dva nezávislé vstupy',()=>{const p=example(3);p.circuit.parts[1].value=100;const v=inputs(analyze(p.circuit,p.code).links);expect(v[27]).toBeGreaterThan(v[26])})
 it('zkrat',()=>{const p=example(6);p.circuit.wires.push({a:'P3',b:'P36',color:'red'});expect(analyze(p.circuit,'').errors.join()).toContain('zkrat')})
 it('chybějící rezistor',()=>{const p=example(0);p.circuit.parts.shift();expect(analyze(p.circuit,p.code).errors.join()).toContain('rezistor')})
 it('chyby programu',()=>{expect(checks('while :')).not.toHaveLength(0);expect(checks('a = Pin(0, Pin.OUT)\nb = Pin(0, Pin.OUT)').join()).toContain('GP0')})
})
describe('Pico USB',()=>{
 it('český text a binární data',()=>{const b=new TextEncoder().encode('číslo 15\x00');expect(unpack(pack(b))).toEqual(b)})
 it('ukončí běh po obou značkách raw REPL i v samostatných zprávách',async()=>{
   const states:boolean[]=[]
   const p=new Pico(()=>{},()=>{},v=>states.push(v))
   let input!:ReadableStreamDefaultController<Uint8Array>
   const port={readable:new ReadableStream<Uint8Array>({start(c){input=c}})} as SerialPort
   p.port=port
   const listening=p.listen(port)
   p.send=async s=>{
     if(s==='\r\x01')p.buffer='raw REPL; CTRL-B to exit\r\n>'
     if(s==='\x04')p.buffer+='OK42\r\n\x04'
   }
   await p.raw('print(42)',true)
   expect(states).toEqual([true])
   input.enqueue(new TextEncoder().encode('\x04>'))
   await new Promise(resolve=>setTimeout(resolve,0))
   expect(states).toEqual([true,false])
   input.close()
   await listening
 })
 it('raw REPL výstup a chyba',async()=>{
 const p=new Pico(()=>{},()=>{})
 p.port={} as SerialPort
 let fail=false
 p.send=async s=>{if(s==='\r\x01')p.buffer='raw REPL; CTRL-B to exit\r\n>';if(s==='\x04')p.buffer+=fail?'OK\x04ValueError\x04>':'OK42\r\n\x04\x04>'}
 expect(await p.raw('print(42)')).toBe('42')
 fail=true
 await expect(p.raw('raise ValueError')).rejects.toThrow('ValueError')
 expect(p.busy).toBe(false)
 })
})
it.each(['print("sleep(1)")','# sleep(1)','def schedule():\n    pass\nschedule()','from time import (sleep)\nsleep(1)','from time import sleep as pauza\npauza(1)','print("network.WLAN()")'])('nepřidá falešný import pro %s',code=>{
  expect(imports(code)).toEqual([])
})
