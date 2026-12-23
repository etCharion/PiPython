import { kinds, header } from './model'
import { onCar } from './platform'
import { boardText, piTooltip } from './piBoard'

// Pico W connector names and RP2040 GPIO function selection.
// https://datasheets.raspberrypi.com/picow/pico-w-datasheet.pdf
// https://www.raspberrypi.com/documentation/pico-sdk/hardware.html
const systemPins: Record<string, string> = {
  GND: 'zem (0 V)',
  AGND: 'analogová zem',
  '3V3': 'napájecí výstup 3,3 V',
  '3V3_EN': 'povolení napájení 3,3 V (nízká úroveň ho vypne)',
  ADC_VREF: 'referenční napětí pro analogové vstupy',
  RUN: 'reset RP2040 při nízké úrovni',
  VSYS: 'napájecí vstup desky 1,8–5,5 V',
  VBUS: 'napájení z USB (5 V při připojení)',
}
const spiControllers = [0, 0, 1, 1, 0, 0, 1, 1]
const uartControllers = [0, 1, 1, 0, 0, 1, 1, 0]
const spiSignals = ['RX', 'CSn', 'SCK', 'TX']
const uartSignals = ['TX', 'RX', 'CTS', 'RTS']

export function picoPinName(id: string) {
  return /^P\d+$/.test(id) ? header()[Number(id.slice(1)) - 1] : undefined
}

export function pinTooltip(id: string) {
  const name = picoPinName(id)
  if (!name) return id
  if (onCar()) return piTooltip(id)
  if (!name.startsWith('GP')) return [id, name, systemPins[name]].join(' · ')
  const gpio = Number(name.slice(2))
  const group = Math.floor(gpio / 4)
  return [
    id,
    name,
    'digitální vstup/výstup (3,3 V)',
    gpio >= 26 ? `ADC${gpio - 26} (analogový vstup)` : '',
    `PWM${Math.floor(gpio / 2) % 8} ${gpio % 2 ? 'B' : 'A'}`,
    `I²C${Math.floor(gpio / 2) % 2} ${gpio % 2 ? 'SCL' : 'SDA'}`,
    `SPI${spiControllers[group]} ${spiSignals[gpio % 4]}`,
    `UART${uartControllers[group]} ${uartSignals[gpio % 4]}`,
  ].filter(Boolean).join(' · ')
}

export function wireEndpoint(id: string) {
  const name = picoPinName(id)
  return name ? onCar() ? `${boardText(name)} (vývod ${id.slice(1)})` : `${name} (${id})` : id
}

export function componentPinLabel(type: string, index: number, signal?: string) {
  if (type === 'pot' && index === 1) return 'ADC'
  if (type === 'ldr' && signal) {
    if (/^GP2[678]$/.test(signal)) return 'ADC'
    if (signal === '3V3' || signal === 'GND') return signal
  }
  return kinds[type][1][index]
}

type PinOutput = { duty?: number; led?: number }

export function ledIntensity(output: PinOutput | undefined, activeLow: boolean) {
  if (typeof output?.duty === 'number') {
    const high = Math.max(0, Math.min(65535, output.duty))
    return (activeLow ? 65535 - high : high) / 65535
  }
  if (output?.led === undefined) return 0
  return Number(Boolean(output.led) !== activeLow)
}
