import { onCar } from './platform'
// The 40 pins of a Raspberry Pi 4 in the order of their physical numbers. Inside the app the names
// follow the Pico (GP17, VBUS for 5 V), boardText turns them into the names printed for the Pi.
// https://www.raspberrypi.com/documentation/computers/raspberry-pi.html#gpio
export const piHeader = ['3V3', 'VBUS', 'GP2', 'VBUS', 'GP3', 'GND', 'GP4', 'GP14', 'GND', 'GP15', 'GP17', 'GP18', 'GP27', 'GND', 'GP22', 'GP23', '3V3', 'GP24', 'GP10', 'GND',
  'GP9', 'GP25', 'GP11', 'GP8', 'GND', 'GP7', 'ID_SD', 'ID_SC', 'GP5', 'GND', 'GP6', 'GP12', 'GP13', 'GND', 'GP19', 'GP16', 'GP26', 'GP20', 'GND', 'GP21']
export const piGpio = Array.from({ length: 26 }, (_, i) => i + 2)
// Digital pins of the Robot HAT are wired to these pins of the Pi.
export const hatPins: Record<string, number> = { D0: 17, D1: 4, D2: 27, D3: 22, D4: 23, D5: 24, D6: 25, D9: 6, D10: 12, D11: 13, D12: 19, D13: 16, D14: 26, D15: 20, D16: 21, USER: 25, LED: 26 }
// Analogue parts need the MCP3008 converter, the Pico has one inside.
export const analogParts = ['pot', 'ldr', 'light', 'sound', 'stick']
export const piOnly = ['mcp3008', 'camera']
// The camera has a connector of its own on the board, its ribbon never touches the breadboard.
export const cameraPort = 'CSI'
export const piParts = ['led', 'rgb', 'res', 'button', 'buzz', 'pir', 'relay', 'servo', 'supply', 'switchDC', 'motor', 'pump', 'cap', 'diode', 'flyback', 'usb', 'npn', 'bridgeDC',
  ...piOnly, ...analogParts, 'ranger', 'climate', 'sht31', 'bh1750', 'bme280', 'lis3dh', 'vl53l0x', 'tm', 'bar', 'seven', 'shift', 'lcd', 'oled', 'stepper', 'strip', 'keypad']
export const partFits = (type: string) => type === 'board' || (onCar() ? piParts.includes(type) : !piOnly.includes(type))
// Channels CH0 to CH7 of the converter have the numbers 100 to 107, so they never meet a GPIO.
export const channelPin = 100
export const spiPins = { clk: 11, dout: 9, din: 10, cs: 8 }
export const boardName = () => onCar() ? 'Raspberry Pi 4' : 'Pico W'
export const boardText = (s: string) => !onCar() ? s : s.replace(/\bGP10([0-7])\b/g, 'CH$1').replace(/\bGP(\d+)\b/g, 'GPIO$1').replace(/\bVBUS\b/g, '5V')
  .replace(/\bPic(?:o W|o|a|u|em)(?![\wěščřžýáíéúůťďň])/g, 'Raspberry Pi')
const special: Record<number, string> = {
  2: 'I²C SDA', 3: 'I²C SCL', 7: 'SPI CE1', 8: 'SPI CE0', 9: 'SPI MISO', 10: 'SPI MOSI', 11: 'SPI SCLK', 14: 'UART TXD', 15: 'UART RXD',
  12: 'hardwarové PWM', 13: 'hardwarové PWM', 18: 'hardwarové PWM', 19: 'hardwarové PWM',
}
const power: Record<string, string> = { GND: 'zem (0 V)', '3V3': 'napájení 3,3 V', VBUS: 'napájení 5 V, nikdy ho nepřipojuj na GPIO', ID_SD: 'paměť rozšiřující desky, nech volný', ID_SC: 'paměť rozšiřující desky, nech volný' }
export function piTooltip(id: string) {
  const name = piHeader[Number(id.slice(1)) - 1], gpio = Number(name.slice(2))
  return [name.startsWith('GP') ? boardText(name) : name === 'VBUS' ? '5V' : name, 'vývod ' + id.slice(1),
    power[name] || 'digitální vstup/výstup (3,3 V)', special[gpio] && name.startsWith('GP') ? special[gpio] : ''].filter(Boolean).join(' · ')
}
