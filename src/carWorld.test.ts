import {describe as group,expect,it} from 'vitest'
import {detect,emptyWorld,look,move,readWorld,shade,shades,sonar,startPose,type World} from './carWorld'
const world=(data:Partial<World>={}):World=>({...emptyWorld(),items:[],...data})
const at=(w:World,data={})=>({...startPose(w),...data})
group('Svět auta',()=>{
  it('jede rovně, couvá a zatáčí podle znaménka',()=>{
    const w=world(),p=at(w)
    const ahead=move(w,{...p,left:30,right:30},1000)
    expect(ahead.x).toBeGreaterThan(p.x+25)
    expect(ahead.y).toBeCloseTo(p.y)
    expect(move(w,{...p,left:-30,right:-30},1000).x).toBeLessThan(p.x-25)
    expect(move(w,{...p,left:30,right:30,steer:25},1000).y).toBeGreaterThan(p.y)
    expect(move(w,{...p,left:30,right:30,steer:-25},1000).y).toBeLessThan(p.y)
    const spin=move(w,{...p,left:30,right:-30},300)
    expect(spin.x).toBeCloseTo(p.x)
    expect(spin.angle).toBeGreaterThan(20)
    expect(move(w,p,5000)).toBe(p)
  })
  it('narazí do překážky a po couvnutí jede dál',()=>{
    const w=world({items:[{id:'a',type:'wall',x:120,y:100,w:10,h:50}]})
    const hit=move(w,at(w,{left:50,right:50}),5000)
    expect(hit.bumped).toBe(true)
    expect(hit.x).toBeLessThan(107)
    expect(move(w,{...hit,left:-50,right:-50},500).x).toBeLessThan(hit.x-5)
  })
  it('měří vzdálenost a prázdno ohlásí jako −1',()=>{
    const w=world({items:[{id:'a',type:'wall',x:121,y:100,w:20,h:50}]})
    expect(sonar(w,at(w))).toBeCloseTo(40)
    expect(sonar(world({edge:'table'}),at(world()))).toBe(-1)
    expect(sonar(world(),at(world()))).toBeCloseTo(229)
  })
  it('rozliší podlahu, čáru a okraj stolu',()=>{
    const w=world({track:'straight',edge:'table'})
    expect(shade(w,at(w))).toEqual([shades.floor,shades.line,shades.floor])
    expect(shade(w,at(w,{y:102}))).toEqual([shades.line,shades.floor,shades.floor])
    expect(shade(w,at(w,{x:295}))).toEqual([shades.cliff,shades.cliff,shades.cliff])
    expect(move(w,at(w,{x:290,left:80,right:80}),2000).fallen).toBe(true)
  })
  it('kamera vidí polohu, velikost a zakrytí',()=>{
    const card={id:'a',type:'color' as const,x:120,y:100,value:'red'}
    const w=world({items:[card]}),p=at(w)
    const [seen]=look(w,p)
    expect(seen.x).toBe(320)
    expect(look(w,{...p,pan:15})[0].x).toBeLessThan(250)
    expect(look(w,{...p,pan:80})).toEqual([])
    expect(look(w,{...p,tilt:10})[0].y).toBeGreaterThan(seen.y)
    expect(look(world({items:[{...card,x:90}]}),p)[0].w).toBeGreaterThan(seen.w)
    expect(look(world({items:[card,{id:'b',type:'wall',x:95,y:100,w:6,h:60}]}),p).map(s=>s.type)).toEqual(['wall'])
  })
  it('detektory vracejí hodnoty jako knihovna vilib',()=>{
    const w=world({items:[{id:'a',type:'color',x:120,y:90,value:'red'},{id:'b',type:'sign',x:120,y:112,value:'left'},{id:'c',type:'qr',x:100,y:100,value:'Ahoj'}]})
    const seen=look(w,at(w))
    expect(detect(seen,{color:'red'})).toMatchObject({color_n:1})
    expect(detect(seen,{color:'blue'})).toEqual({color_n:0,color_x:320,color_y:240,color_w:0,color_h:0})
    expect(detect(seen,{traffic:true}).traffic_sign_t).toBe('left')
    expect(detect(seen,{qr:true}).qr_data).toBe('Ahoj')
    expect(detect([],{qr:true,traffic:true,face:true})).toMatchObject({qr_data:'None',qr_list:[],traffic_sign_t:'none',human_n:0,human_x:320})
    expect(detect([],{hands:true,pose:true,objects:true,classify:true})).toMatchObject({hands_joints:[],body_joints:[],objects:[]})
  })
  it('auto se o roh překážky nezasekne',()=>{
    const w=world({items:[{id:'b',type:'wall',x:110,y:165,w:60,h:14}]})
    let p={...at(w),x:148,y:173,angle:-100,left:30,right:30}
    for(let i=0;i<30;i++)p=move(w,p,100) as typeof p
    expect(p.y).toBeLessThan(120)
  })
  it('odmítne nesmyslný svět ze souboru',()=>{
    const w=readWorld({items:[{type:'x'},{type:'wall',x:9999,y:NaN,w:-5},{type:'color',x:1,y:1,value:'<b>'}],track:'__proto__',start:{x:'a'},battery:1e9})
    expect(w.items).toHaveLength(2)
    expect(w.items[0]).toMatchObject({x:300,y:100,w:4})
    expect(w.items[1].value).toBe('red')
    expect(w).toMatchObject({track:'none',edge:'wall',battery:8.6})
    expect(readWorld(undefined)).toEqual(emptyWorld())
  })
})
