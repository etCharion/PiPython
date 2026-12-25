import * as B from 'blockly/core'
import {afterEach,beforeEach,describe,expect,it} from 'vitest'
import {compile,restore} from './flow'
import {reconcile} from './reconcile'
import {checks} from './python'
import {initBlocks} from './values'
import {setPlatform} from './platform'

initBlocks()
beforeEach(()=>setPlatform('picar'))
afterEach(()=>setPlatform('pico'))
const head='from picarx import Picarx\nauto = Picarx()\n',turn=(v:string)=>'auto.set_dir_servo_angle('+v+')'
function open(code:string,change?:(w:B.WorkspaceSvg)=>void,layout?:any){
  const w=new B.Workspace() as B.WorkspaceSvg
  try{
    const {main}=restore(w,{code,layout})
    change?.(w)
    const result=compile(w,main)
    return {code:result.code,issues:result.issues,layout:{version:2,...B.serialization.workspaces.save(w),lines:result.mapping} as any,
      types:Object.values(result.mapping).map(id=>w.getBlockById(id as string)!.type).filter(t=>/steer/.test(t))}
  }finally{w.dispose()}
}
describe('Natočení kol vlevo a vpravo',()=>{
  it('znaménko doplní podle směru',()=>{
    const left=open(head+turn('+20'),w=>w.getBlocksByType('pi_car_steerSide')[0].setFieldValue('-','f1'))
    expect(left.code).toBe(head+turn('-20'))
    expect(left.types).toEqual(['pi_car_steerSide'])
    // A sum keeps its brackets, otherwise the sign would belong to the first number only.
    const sum=open(head+turn('+uhel'),w=>w.getBlocksByType('pi_car_steerSide')[0].getInputTargetBlock('f2')!
      .outputConnection!.targetConnection!.connect(B.serialization.blocks.append({type:'pi_slotNumber',fields:{v:'uhel + 5'}},w).outputConnection!))
    expect(sum.code).toBe(head+turn('+(uhel + 5)'))
    expect(open(sum.code).code).toBe(sum.code)
  })
  it('původní blok zůstává pro čísla se znaménkem a proměnné',()=>{
    for(const v of ['-30','30','0','uhel','paka[0] * 0.3'])expect(open(head+turn(v)),v).toMatchObject({code:head+turn(v),types:['pi_car_steer']})
    expect(open(head+turn('+20')+'\n'+turn('-20')+'\n'+turn('0')).types).toEqual(['pi_car_steerSide','pi_car_steerSide','pi_car_steer'])
  })
  it('blok vlevo přežije úpravu řádku i přestavbu programu',()=>{
    const first=open(head+turn('+20'),w=>w.getBlocksByType('pi_car_steerSide')[0].setFieldValue('-','f1'))
    for(const next of [head+turn('-25'),head+'for i in range(3):\n    '+turn('-20')+'\n    auto.forward(30)']){
      const saved=reconcile(first.layout,first.code,next)
      expect(saved?.draftBase).toBeUndefined()
      expect(open(next,undefined,saved)).toMatchObject({code:next,types:['pi_car_steerSide']})
    }
  })
  it('upozorní na velký úhel a dvojí znaménko',()=>{
    expect(checks(head+turn('-20')+'\n'+turn('+20'))).toEqual([])
    expect(checks(head+turn('+50')).join()).toContain('mimo rozsah')
    expect(checks(head+turn('--20')).join()).toContain('kladné číslo')
  })
})
