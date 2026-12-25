import { wordsOf } from './names'
export const busPins = ['VCC', 'GND', 'SDA', 'SCL']
export const sensorGroup = 'Čtení komponent'
export const hex = (n: number) => '0x' + n.toString(16).toUpperCase()
export type Channel = {
  method: string
  label: string
  unit: string
  min: number
  max: number
  step: number
  initial: number
}
export const sensors: Record<string, {
  model: string, title: string, addresses: number[], color: string, channels: Channel[]
}> = {
  sht31: {
    model: 'SHT31', title: 'Teplota a vlhkost', addresses: [0x44, 0x45], color: '#086b74',
    channels: [
      {method: 'temperature', label: 'Teplota', unit: '°C', min: -20, max: 60, step: 0.5, initial: 22},
      {method: 'humidity', label: 'Vlhkost', unit: '%', min: 0, max: 100, step: 1, initial: 50},
    ],
  },
  bh1750: {
    model: 'BH1750', title: 'Osvětlenost', addresses: [0x23, 0x5C], color: '#98550c',
    channels: [
      {method: 'lux', label: 'Osvětlenost', unit: 'lx', min: 0, max: 2000, step: 5, initial: 350},
    ],
  },
  bme280: {
    model: 'BME280', title: 'Tlak, teplota a vlhkost', addresses: [0x76, 0x77], color: '#42628c',
    channels: [
      {method: 'pressure', label: 'Tlak', unit: 'hPa', min: 300, max: 1100, step: 1, initial: 1013},
      {method: 'air_temperature', label: 'Teplota BME280', unit: '°C', min: -20, max: 60, step: 0.5, initial: 22},
      {method: 'air_humidity', label: 'Vlhkost BME280', unit: '%', min: 0, max: 100, step: 1, initial: 50},
    ],
  },
  lis3dh: {
    model: 'LIS3DH', title: 'Zrychlení ve třech osách', addresses: [0x18, 0x19], color: '#6a4796',
    channels: ['x','y','z'].map(axis => ({method: 'accel_' + axis, label: 'Zrychlení ' + axis.toUpperCase(),
      unit: 'g', min: -2, max: 2, step: 0.05, initial: axis === 'z' ? 1 : 0})),
  },
  vl53l0x: {
    model: 'VL53L0X', title: 'Vzdálenost', addresses: [0x29], color: '#92416b',
    channels: [
      {method: 'distance', label: 'Vzdálenost', unit: 'mm', min: 0, max: 2000, step: 10, initial: 450},
    ],
  },
}
export const methods: Record<string, {type: string, label: string, help: string}> = {
  scan: {type: 'i2c', label: wordsOf('scan'), help: 'Vrátí seznam adres v desítkové soustavě. Například 35 je 0x23, 68 je 0x44.'},
}
for (const [type, spec] of Object.entries(sensors)) {
  for (const c of spec.channels)
    methods[c.method] = {type, label: wordsOf(c.method),
      help: 'Přečte ' + c.label.toLowerCase() + ' z ' + spec.model + ' v ' + c.unit + '. Vlož do výpisu, proměnné nebo porovnání.'}
}
export const gpioPins = [...Array.from({ length: 23 }, (_, i) => i), 26, 27, 28]
export function controller(sda: number, scl: number) {
  if (!gpioPins.includes(sda) || !gpioPins.includes(scl) || sda % 2 !== 0 || scl % 4 !== sda % 4 + 1) return -1
  return sda % 4 / 2
}
export function sensorAddress(p: {type:string, address?:number}) {
  return p.address ?? sensors[p.type].addresses[0]
}

methods.distance.help += ' Nula znamená, že měření je mimo dosah. Ověř ji před porovnáním.'
