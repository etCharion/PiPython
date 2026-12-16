export const busPins = ['VCC', 'GND', 'SDA', 'SCL']
export const sensorGroup = 'I²C a senzory'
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
}
export const methods: Record<string, {type: string, label: string, help: string}> = {
  scan: {type: 'i2c', label: 'Najdi adresy', help: 'Vrátí seznam adres v desítkové soustavě. Například 35 je 0x23, 68 je 0x44.'},
}
for (const [type, spec] of Object.entries(sensors)) {
  for (const c of spec.channels)
    methods[c.method] = {type, label: c.label + ' (' + c.unit + ')',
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
