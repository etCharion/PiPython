import {afterEach, expect, it} from 'vitest'
import {blockWords} from './blockWords'
import {initBlocks, palette, searchTerms, wordKey} from './values'
import {setPlatform} from './platform'

initBlocks()
afterEach(()=>setPlatform('pico'))
const find=(query:string)=>palette('',query,new Map()).filter(item=>item.type).map(wordKey)

it('každý blok má slova pro hledání a žádná slova nepatří neexistujícímu bloku',()=>{
  const keys=(['pico','picar'] as const).flatMap(mode=>{setPlatform(mode);return palette('*','',new Map()).filter(item=>item.type).map(wordKey)})
  expect([...new Set(keys)].filter(key=>!blockWords[key]?.trim())).toEqual([])
  expect(Object.keys(blockWords).filter(key=>!keys.includes(key))).toEqual([])
})
// The wanted block has to be among the first five, the menu shows about eight.
it.each([
  ['turn on led','on'],['turn off','off'],['wait','ms'],['delay','ms'],['sleep','ms'],['repeat','range'],['repeat 10 times','range'],['forever','forever'],['loop','range'],
  ['random number','randint'],['servo','servoAngle'],['stepper','turnSteps'],['brightness','direct_bh1750'],['stmívat','percent'],['volume','duty'],['pípnout','freq'],
  ['relé','led'],['joystick','read_u16'],['potentiometer','read_u16'],['temperature','temperature'],['distance','distance'],['klávesnice','keyRead'],['button pressed','value'],
  ['if','if'],['else','if'],['equals','compare'],['and','and'],['not','not'],['add to list','appendItem'],['length','len'],['variable','set'],['print','print'],
  ['function','def'],['return','ret'],['connect wifi','wifi_connect'],['round','round'],['error','try'],['spojit text','formatted'],['slovník','dict'],['pressure','pressure'],
] as const)('Pico · %s najde %s',(query,key)=>expect(find(query).slice(0,5)).toContain(key))
it.each([
  ['forward','car_forward'],['couvat','car_backward'],['turn left','car_steer'],['zatáčení','car_steer'],['stop','car_stop'],['vypnout motor','car_stop'],['take photo','car_photo'],
  ['face','car_face'],['značka','car_traffic'],['listen','car_listen'],['say','car_say'],['chatgpt','car_ask'],['troubit','car_sound'],['překážka','car_distance'],['čára','car_line'],
  ['battery','car_battery'],['look left','car_pan'],['nod','car_gesture'],['thread','car_thread'],['soubor','car_fileRead'],['wait','sec'],['blink','car_gblink'],['lcd','car_gline'],['slider','car_remoteGet'],
] as const)('auto · %s najde %s',(query,key)=>{
  setPlatform('picar')
  expect(find(query).slice(0,5)).toContain(key)
})
it('výplňová slova a čísla vynechá, jen když zbude něco hlavního',()=>{
  expect(searchTerms('add to list')).toEqual(['list'])
  expect(searchTerms('wait 1 second')).toEqual(['wait','second'])
  expect(searchTerms('595')).toEqual(['595'])
  expect(searchTerms('add')).toEqual(['add'])
})
