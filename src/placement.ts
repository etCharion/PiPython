import { dip } from './kit'
import { kinds, net, rows, type Circuit, type Part } from './model'
import { onCar } from './platform'
import { cameraPort } from './piBoard'

const rail = (row: string) => row.startsWith('+') || row.startsWith('−')
const hole = (row: string, column: number) => row + (rail(row) ? ':' : '') + column
export const holes = rows.flatMap(row => Array.from({ length: 30 }, (_, i) => hole(row, i + 1)))

export const pitch = 288
export const localHole = (id:string) => id.slice(id.indexOf('/')+1)
export const boardIndex = (id:string) => id.includes('/') ? Number(id.split('/')[0])-1 : 0
export const onBoard = (index:number,id:string) => index ? (index+1)+'/'+id : id
function grid(id: string) {
  id = localHole(id)
  const row = id.includes(':') ? id.split(':')[0] : id[0]
  return [rows.indexOf(row), Number(id.slice(row.length + (rail(row) ? 1 : 0)))]
}

const rowY = (row: number) => 178 + 15 * row + (row >= 2 ? 11 : 0) + (row >= 7 ? 18 : 0) + (row >= 12 ? 11 : 0)

export function point(id: string): [number, number] {
  if (id === cameraPort) return [258, 108]
  if (id.startsWith('P')) {
    const n = Number(id.slice(1))
    // Both rows of the Raspberry Pi header are next to each other, even numbers at the edge of the board.
    if (onCar()) return [60 + 20 * Math.floor((n - 1) / 2), n % 2 ? 58 : 34]
    return [60 + 20 * (n <= 20 ? n - 1 : 40 - n), n <= 20 ? 117 : 29]
  }
  const [row, column] = grid(id)
  return [20 + column * 15, rowY(row)+pitch*boardIndex(id)]
}

export function nearestHole(x: number, y: number, count=1) {
  const index=Math.floor((y-156)/pitch)
  if(index<0||index>=count)return
  y-=index*pitch
  if (x < 27 || x > 478 || y < 169 || y > 425) return
  const column = Math.max(1, Math.min(30, Math.round((x - 20) / 15)))
  const row = rows.reduce((closest, _, i) =>
    Math.abs(rowY(i) - y) < Math.abs(rowY(closest) - y) ? i : closest, 0)
  return onBoard(index,hole(rows[row], column))
}

export function placementAt(
  type: string, anchor: string, circuit: Circuit, root = net, moving?: Part, reversed = false, turns=0, model?:Part,
) {
  const index=boardIndex(anchor)
  const labels = kinds[type][1]
  let [row, column] = grid(anchor)
  let offsets = labels.map((_, i) => [0, type === 'res' || type === 'ldr' ? i * 2 : i])
  let error = ''
  if (dip.includes(type)) {
    if (row === 7) row = 6
    if (row !== 6) error = 'Použij střed pole mezi řadami E a F.'
    offsets = labels.map((_,i)=>i<labels.length/2?[1,i]:[0,labels.length-i-1])
    if (moving && localHole(moving.pins[0]).startsWith('E')) offsets.reverse()
  } else if (type !== 'button' && moving?.pins.every(pin => holes.includes(localHole(pin)))) {
    const [firstRow, firstColumn] = grid(moving.pins[0])
    offsets = moving.pins.map(pin => {
      const [pinRow, pinColumn] = grid(pin)
      return [pinRow - firstRow, pinColumn - firstColumn]
    })
  } else if (type === 'button') {
    if (row === 7) row = 6
    if (row !== 6) error = 'Tlačítko patří přes střed pole mezi řady E a F.'
    offsets = moving && localHole(moving.pins[0]).startsWith('F') ? [[1,0],[0,0]] : [[0,0],[1,0]]
  }
  if(!moving && !dip.includes(type) && type!=='button') {
    for(let i=0;i<turns;i++) offsets=offsets.map(([dy,dx])=>[dx,-dy])
  }
  const positions = offsets.map(([dy, dx]) => {
    const col = column + dx
    return col >= 1 && col <= 30 && rows[row + dy] ? onBoard(index,hole(rows[row + dy], col)) : ''
  })
  // Některé vzory mají jinak ohnuté vývody. I zde zkontroluj obsazení a zkrat.
  const match = !moving && !turns && !reversed && model?.type===type && model.pins[0]===anchor
  const pins = match ? [...model.pins] : reversed ? positions.reverse() : positions
  if (!error && pins.includes('')) error = 'Některé vývody jsou mimo nepájivé pole.'
  if (!error && new Set(pins.map(dip.includes(type) ? net : root)).size !== pins.length)
    error = 'Dva vývody by byly na stejné vodivé řadě nebo napájecí liště.'
  if (!error) {
    const occupied = pins.find(pin => circuit.parts.some(part => part.id !== moving?.id && part.pins.includes(pin)) ||
      circuit.wires.some(wire => wire.a === pin || wire.b === pin))
    if (occupied) error = 'Otvor ' + occupied + ' je už obsazený.'
  }
  return { pins, error }
}

// A wire from the outer row passes beside the pin of the inner row.
export function wirePath(a: string, b: string): string {
  const outer = (id: string) => onCar() && /^P\d*[02468]$/.test(id)
  if (outer(b) && !outer(a)) return wirePath(b, a)
  let [x, y] = point(a)
  const [u, v] = point(b), start = `M${x} ${y}`
  const side = outer(a) && !outer(b) ? ` Q${x + 10} ${y} ${x + 10} ${y + 24}` : ''
  if (side) { x += 10; y += 24 }
  const bend = Math.sign(v - y) * Math.min(65, Math.abs(v - y) / 2)
  return `${start}${side} C${x} ${y + bend} ${u} ${v - bend} ${u} ${v}`
}
