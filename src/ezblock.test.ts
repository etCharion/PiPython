import service from '../public/picar_service.py?raw'
import {describe,expect,it} from 'vitest'
import {carCommands,carModules} from './picar'
import {carService} from './carLink'
import {carParts,missingFor} from './carParts'
import {carSamples} from './carProjects'

const bridge=service.match(/BRIDGE_CAR = '''([\s\S]*?)'''/)![1], camera=service.match(/BRIDGE_CAMERA = '''([\s\S]*?)'''/)![1]
const files:Record<string,string[]>=Object.fromEntries([...service.match(/BRIDGE_NAMES = \{([\s\S]*?)\n\}/)![1].matchAll(/'([\w/.]+)': ((?:'[^']*'\s*)+)/g)].map(m=>[m[1],m[2].replace(/'\s*'|'/g,'').split(',').map(x=>x.trim()).filter(Boolean)]))
const missing=[...service.match(/BRIDGE_MISSING = \{(.*)\}/)![1].matchAll(/'(\w+)':/g)].map(m=>m[1])
describe('Auto s EzBlockem',()=>{
  it('služba a aplikace mají stejnou verzi',()=>expect(service).toMatch(new RegExp('^VERSION = '+carService+'\\b','m')))
  it('každý import z nabídky auta najde svou náhradu, nebo srozumitelný důvod',()=>{
    for(const [name,members] of Object.entries(carModules)){
      if(!/^(picarx|robot_hat)/.test(name)||missing.includes(name.split('.')[1]))continue
      const file=files[name.includes('.')?name.replace('.','/')+'.py':name+'/__init__.py']
      expect(members.filter(m=>!file?.includes(m)),name).toEqual([])
    }
    for(const name of new Set((Object.values(files) as string[][]).flat()))expect(bridge,name).toMatch(new RegExp('^(?:class |def |from ezblock import |)'+name+'\\b','m'))
  })
  it('příkazy pro auto a kameru v náhradě existují',()=>{
    const inherited=['forward','backward','set_power']
    for(const c of carCommands){
      const name=c.args[0]==='#car'&&c.pattern.match(/^@\.(\w+)\(/)?.[1]
      if(name&&!inherited.includes(name))expect(bridge,name).toMatch(new RegExp('def '+name+'\\(|\\b'+name+' = '))
    }
    // EzBlock cannot do these, the program gets a clear message.
    const without=/^(rec_video|hands|pose|object|image_classify|make_qrcode|display_qrcode)/
    expect(camera).toContain('metaclass=_Names')
    for(const c of carCommands)for(const [,name] of c.pattern.matchAll(/Vilib\.(\w+)\(/g))if(!without.test(name))expect(camera,name).toMatch(new RegExp('def '+name+'\\('))
  })
  it('služba zjišťuje právě ty knihovny, které aplikace popisuje',()=>{
    const body=service.match(/def parts\(kind\):([\s\S]*?)\nclass /)![1]
    for(const p of carParts)expect(body,p.id).toMatch(new RegExp("'"+p.id+"'"))
    // Every project with a missing library says so, no import stays without a check.
    const known=/^(time|random|threading|signal|secret|picarx(\.(music|tts|led))?|robot_hat|gpiozero|pie_pi|math|json|os|re)$/
    const none=Object.fromEntries(carParts.map(p=>[p.id,false]))
    for(const s of carSamples)for(const [,name] of s.code.matchAll(/^(?:from|import) ([\w.]+)/gm))if(!known.test(name))expect(missingFor('from '+name+' import '+(s.code.match(new RegExp('^from '+name.replace('.','\\.')+' import (.*)','m'))?.[1]||''),none).length,name).toBeGreaterThan(0)
  })
  it('text náhrad se do služby vejde bez poškození',()=>expect(bridge+camera).not.toContain('\\'))
})
