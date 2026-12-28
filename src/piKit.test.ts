import real from '../public/pie_pi.py?raw'
import {afterAll,beforeAll,describe,expect,it} from 'vitest'
import {setPlatform} from './platform'
import {analyze,inputs,kinds,type Circuit} from './model'
import {analogParts,piHeader,piOnly,piParts} from './piBoard'
import {partInfo,partList,partPrograms,partPurpose} from './piRegistry'
import {gpioCommands,gpioUses,piKitNames} from './gpio'
import {checks,imports,matchCarValue,matchLine,render} from './python'
import {libraryNames} from './carLink'
import {dip,dipPins} from './kit'
import {connections} from './connections'
import {importedParts} from './Catalog'
import {sensors} from './sensors'
import {carModules} from './picar'
import {gpioSetup} from './gpioPython.js'
import {errorHelp} from './trace'
beforeAll(()=>setPlatform('picar'))
afterAll(()=>setPlatform('pico'))
const hole=(name:string)=>'P'+(piHeader.indexOf(name)+1)
const circuit=(parts:[string,string[],number?][],wires:[string,string][]):Circuit=>({parts:parts.map(([type,pins,value],i)=>({id:String(i+1),type,pins,value:value??kinds[type][2]})),
  wires:wires.map(([a,b])=>({a:/^(GP|3V3|VBUS|GND)/.test(a)?hole(a):a,b,color:''}))})
// The converter from the third row on, its channels lead to the holes above the chip.
const chip:[string,string[]]=['mcp3008',dipPins(3,16)]
const power:[string,string][]=[['GND','A10'],['GP8','A9'],['GP10','A8'],['GP9','A7'],['GP11','A6'],['GND','A5'],['3V3','A4'],['3V3','A3']]
const at=(parts:[string,string[],number?][],wires:[string,string][])=>circuit([chip,...parts],[...power,...wires])
describe('Součástky pro Raspberry Pi 4',()=>{
  it('nabídne všechno, co má Pico, a převodník s kamerou navíc',()=>{
    expect([...piParts].sort()).toEqual(Object.keys(kinds).sort())
    expect(new Set(piParts).size).toBe(piParts.length)
    setPlatform('pico')
    for(const id of piOnly)expect(Object.keys(partList())).not.toContain(id)
    // The breadboard is in the list too.
    expect(Object.keys(partList())).toHaveLength(piParts.length-piOnly.length+1)
    setPlatform('picar')
    expect(piOnly).toEqual(['mcp3008','camera'])
  })
  it('kamera patří do konektoru CAMERA a je jen jedna',()=>{
    const code='from vilib import Vilib\nVilib.camera_start(vflip=False, hflip=False)'
    const one=circuit([['camera',['CSI']]],[]),checked=analyze(one,code)
    expect(checked.errors).toEqual([])
    expect(checked.links[0].valid).toBe(true)
    expect(inputs(checked.links)).toEqual({})
    expect(connections(one,checked.root).map(n=>[n.title,n.free])).toEqual([['CSI',false]])
    expect(analyze(circuit([['camera',['CSI']],['camera',['CSI']]],[]),code).errors.join()).toContain('jen jeden konektor')
    expect(analyze(circuit([['camera',['A1']]],[]),code).errors.join()).toContain('konektoru CAMERA')
    const fits=importedParts(code)
    expect([fits('camera'),fits('led')]).toEqual([true,false])
    setPlatform('pico')
    expect(analyze(one,'').errors.join()).toContain('patří k Raspberry Pi 4')
    setPlatform('picar')
  })
  it('každý díl má popsané všechny vývody, účel a knihovnu z nabídky importů',()=>{
    for(const id of piParts){
      expect(partInfo(id).ends,id).toHaveLength(kinds[id][1].length)
      expect(partPurpose(id),id).toBeTruthy()
      expect(JSON.stringify([partInfo(id),partPurpose(id)]),id).not.toMatch(/\bGP\d|\bPic(o|a|u|em)\b|PULL_|I2C\(/)
      for(const need of partInfo(id).needs){const [module,name]=need.split('.');expect(carModules[module],id).toContain(name)}
    }
  })
  it.each(gpioCommands.map(c=>[c.id,c] as const))('blok %s se pozná z Pythonu',(id,c)=>{
    const text=render(c as any)
    const found=c.output?matchCarValue(text):matchLine(text)
    expect(found).toEqual({id,fields:c.defaults})
  })
  it('simulace zná všechny knihovní třídy',()=>{
    for(const name of piKitNames)expect(gpioSetup).toMatch(new RegExp('(class|def) '+name+'\\b'))
    for(const name of piKitNames)expect(real).toMatch(new RegExp('^(class|def) '+name+'\\b','m'))
    for(const c of gpioCommands){
      const method=c.pattern.match(/^@\.(\w+)\(/)?.[1],maker=gpioCommands.find(m=>c.args[0]==='#'+m.makes),name=maker?.pattern.match(/= (\w+)\(/)?.[1]||''
      if(method&&piKitNames.includes(name)&&!Object.values(sensors).some(s=>s.model===name))expect(real).toMatch(new RegExp('def '+method+'\\('))
    }
  })
  it('konstruktor na více řádků platí stejně jako na jednom',()=>{
    const code='x = 1\nm = MCP3008(\n    channel=0,\n)\ns = LEDBarGraph(\n    17, 27,  # první dva\n    22,\n)\nl = LED(27)'
    expect(gpioUses(code).map(u=>[u.type,u.row,u.pins,u.channel])).toEqual([['MCP3008',2,[],0],['LEDBarGraph',5,[17,27,22],undefined],['LED',9,[27],undefined]])
    expect(checks('from gpiozero import LED, LEDBarGraph, MCP3008\n'+code).join()).toContain('GPIO27 už používá součástka z řádku 6')
  })
  it('hlásí GPIO7 vedle SPI a importy ze špatné knihovny',()=>{
    expect(checks('from gpiozero import LED, MCP3008\nm = MCP3008(channel=0)\nl = LED(7)').join()).toContain('Řádek 3 · GPIO7 obsadí rozhraní SPI')
    expect(checks('from pie_pi import Strip8\nfrom gpiozero import Button\nb = Button(7)\np = Strip8()').join()).toContain('Řádek 3 · GPIO7')
    expect(checks('from pie_kit import LedBar').join()).toContain('Knihovna pie_kit patří Picu')
    expect(checks('from pie_i2c import SHT31').join()).toContain('Připojení komponent')
    expect(checks('from gpiozero import LED, TM1637').join()).toContain('Napiš from pie_pi import TM1637')
    expect(checks('from pie_pi import MCP3008').join()).toContain('Napiš from gpiozero import MCP3008')
    const seven='from gpiozero import LEDCharDisplay\nc = LEDCharDisplay(17, 27, 5, 6, 12, 19, 26)'
    for(const [message,source,code,text] of [
      ["ImportError: no module named 'pie_kit'",'from pie_kit import LedBar','','Knihovna pie_kit patří Picu'],
      ["ModuleNotFoundError: No module named 'pie_i2c'",'from pie_i2c import SHT31','','Knihovna pie_i2c patří Picu'],
      ["ModuleNotFoundError: No module named 'pie_pi'",'from pie_pi import SHT31','','picar_service.py'],
      ["ImportError: can't import name TM1637",'from gpiozero import TM1637','','from pie_pi import TM1637'],
      ["ImportError: cannot import name 'MCP3008' from 'pie_pi'",'from pie_pi import MCP3008','','from gpiozero import MCP3008'],
      ["lgpio.error: 'GPIO busy'",'l = LED(7)','','GPIO7 až GPIO11 obsadí SPI'],
      ["KeyError: '-'",'c.value = "-"',seven,'Sedmisegment znak - neumí'],
      ['KeyError: 5','c.value = 5',seven,'str('],
      ["TypeError: object of type 'int' has no len()",'c.value = 5',seven,'str('],
      ["KeyError: 'x'",'print(d["x"])',seven,'slov'],
      ["KeyError: 'a'",'c.value = d["a"]',seven,'slov'],
      ['KeyError: 15','c.value = str(15)',seven,'jen jeden znak'],
      ["ImportError: can't import name LedBar",'from pie_pi import LedBar','','V knihovně pie_pi název LedBar není'],
    ])for(const real of [true,false])expect(errorHelp(message,source,code,0,real),message).toContain(text)
  })
  it('položky seznamu LED nehlásí falešný rozsah',()=>{
    expect(checks('from gpiozero import LED\nleds = [LED(17), LED(27)]\nleds[-1].on()\nleds[12].off()').filter(e=>/rozsah/.test(e))).toEqual([])
    expect(matchLine('leds[-1].off()')).toEqual({id:'car_gsegOff',fields:['leds','-1']})
  })
  it('potenciometr měří přes převodník',()=>{
    const c=at([['pot',['E20','E21','E22'],50]],[['3V3','A20'],['GND','A22'],['J3','A21']])
    const {errors,links}=analyze(c,'m = MCP3008(channel=0)')
    expect(errors).toEqual([])
    expect(inputs(links)).toEqual({100:32768})
    expect(analyze(c,'m = MCP3008(channel=1)').errors.join()).toContain('CH0 v programu nenalezen')
    expect(analyze({...c,parts:c.parts.slice(1)},'').errors.join()).toContain('Přidej převodník MCP3008')
    expect(analyze({...c,wires:c.wires.slice(1)},'').links.every(l=>!l.valid)).toBe(true)
  })
  it('fotorezistor, joystick a moduly Grove jdou na převodník',()=>{
    const c=at([['ldr',['E13','E15'],50],['res',['D15','D17'],10000],['stick',['E20','E21','E22','E23','E24'],100],['light',['F20','F21','F22','F23'],50]],
      [['3V3','A13'],['J3','A15'],['GND','A17'],['3V3','A20'],['GND','A21'],['J4','A22'],['J5','A23'],['GP6','A24'],['J6','J20'],['3V3','J22'],['GND','J23']])
    const {errors,links}=analyze(c,'')
    expect(errors).toEqual([])
    const values=inputs(links)
    expect(Object.keys(values).sort()).toEqual(['100','101','102','103','6'])
    expect(values[6]).toBe(1)
    const wrong=analyze({...c,wires:c.wires.map(w=>w.b==='A22'?{...w,a:hole('GP26')}:w)},'')
    expect(wrong.errors.join()).toContain('kanál CH0 až CH7')
  })
  it('hlídá zapojení převodníku a LED na kanálu',()=>{
    const swap=analyze({...at([],[]),wires:at([],[]).wires.map(w=>w.b==='A3'?{...w,a:hole('VBUS')}:w)},'')
    expect(swap.errors.join()).toContain('VDD patří na 3V3')
    const led=analyze(at([['res',['A20','A22'],330],['led',['E22','F22']]],[['J3','B20'],['GND','J22']]),'')
    expect(led.links.at(-1)!.valid).toBe(false)
  })
  it('I²C patří na GPIO2 a GPIO3, pásek na GPIO10',()=>{
    const bus=(sda:string,scl:string,type='sht31')=>analyze(circuit([[type,['E5','E6','E7','E8']]],[['3V3','A5'],['GND','A6'],[sda,'A7'],[scl,'A8']]),'')
    for(const type of [...Object.keys(sensors),'oled'])expect(bus('GP2','GP3',type).errors,type).toEqual([])
    expect(bus('GP4','GP5').errors.join()).toContain('SDA na GPIO2 a SCL na GPIO3')
    expect(inputs(bus('GP2','GP3').links)).toMatchObject({'2:3:68':22,'2:3:68:rh':50})
    const strip=(pin:string)=>analyze(circuit([['supply',['E24','E25']],['strip',['E10','E11','E12','E13']]],[['GND','A25'],[pin,'A10'],['A24','A11'],['B25','A12'],['3V3','A13']]),'').errors
    expect(strip('GP10')).toEqual([])
    expect(strip('GP18').join()).toContain('GPIO10')
  })
  it('příklady zapojení odpovídají příkladům programu',()=>{
    for(const [id,program] of Object.entries(partPrograms())){
      const wired=new Set([...partInfo(id).ends.join(' ').matchAll(/\bGPIO(\d+)\b/g)].map(m=>+m[1]))
      if(!wired.size)continue
      const used=new Set(gpioUses(program.example).flatMap(u=>[...u.pins,...(u.bus||[])]))
      if(id==='strip'){expect(wired).toEqual(new Set([10]));continue}
      for(const n of wired)if(id!=='bridgeDC')expect(used.has(n),id+' GPIO'+n).toBe(true)
    }
    expect(dip).toContain('mcp3008')
    expect(analogParts.every(id=>partPrograms()[id].example.includes('MCP3008'))).toBe(true)
  })
  it('pozná střet vývodů a sběrnic',()=>{
    const text=(code:string)=>checks('from gpiozero import LED, MCP3008\nfrom pie_pi import SHT31, BH1750, Strip8, Keypad4\n'+code).join('\n')
    expect(text('a = SHT31(address=0x44)\nb = BH1750(address=0x23)\nc = MCP3008(channel=0)\nd = MCP3008(channel=1)')).toBe('')
    expect(text('a = LED(3)\nb = SHT31(address=0x44)')).toContain('SHT31 potřebuje GPIO3')
    expect(text('a = LED(9)\nb = MCP3008(channel=0)')).toContain('MCP3008 potřebuje GPIO9')
    expect(text('a = Strip8()\nb = MCP3008(channel=0)')).toContain('oba GPIO10')
    expect(text('a = MCP3008(channel=8)')).toContain('kanály 0 až 7')
    expect(text('a = LED(20)\nk = Keypad4(5, 6, 13, 19, 12, 16, 20, 21)')).toContain('GPIO20 už používá')
  })
  it('doplní import a přibalí knihovnu k programu',()=>{
    expect(imports('a = SHT31(address=0x44)\nb = MCP3008(channel=0)')).toEqual(['from gpiozero import MCP3008','from pie_pi import SHT31'])
    expect(libraryNames('from gpiozero import LED')).toEqual([])
    expect(libraryNames('from pie_pi import TM1637')).toEqual(['pie_pi.py','pie_i2c.py'])
    expect(libraryNames('from pie_pi import VL53L0X')).toContain('pie_vl53.py')
  })
})
