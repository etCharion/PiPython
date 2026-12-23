// What the service found on the Raspberry Pi: which libraries the projects need, whom a missing one hurts and what to do about it.
export type CarPart = { id: string, name: string, use: string, needs: RegExp, fix: string, code?: string }
const install = 'Nainstaluj knihovny podle návodu SunFounder.'
export const carParts: CarPart[] = [
  { id: 'car', name: 'Knihovna auta', use: 'všechny projekty s autem', needs: /^\s*(?:from|import)\s+(?:picarx|robot_hat)\b/m, fix: 'Připrav auto přes EzBlock, nebo nainstaluj knihovny podle návodu SunFounder.' },
  { id: 'i2c', name: 'Sběrnice I²C', use: 'jízda, serva, čidla a moduly I²C', needs: /^\s*(?:from|import)\s+(?:picarx|robot_hat)\b|\b(?:GroveLCD|Oled128|i2c_scan|SHT31|BH1750|BME280|LIS3DH|VL53L0X)\b/m, fix: 'Jednou ji zapni v terminálu Raspberry Pi.', code: 'sudo raspi-config nonint do_i2c 0' },
  { id: 'gpiozero', name: 'gpiozero', use: 'projekty s vývody GPIO', needs: /^\s*(?:from|import)\s+gpiozero\b/m, fix: 'Nainstaluj ji v terminálu Raspberry Pi.', code: 'sudo apt install python3-gpiozero' },
  { id: 'lgpio', name: 'lgpio', use: 'moduly a čidla připojené k vývodům', needs: /^\s*(?:from|import)\s+pie_pi\b/m, fix: 'Nainstaluj ji v terminálu Raspberry Pi.', code: 'sudo apt install python3-lgpio' },
  { id: 'spidev', name: 'spidev', use: 'LED pásek', needs: /\bStrip8\b/, fix: 'Nainstaluj ji v terminálu Raspberry Pi.', code: 'sudo apt install python3-spidev' },
  { id: 'PIL', name: 'Pillow', use: 'displej OLED', needs: /\bOled128\b/, fix: 'Nainstaluj ji v terminálu Raspberry Pi.', code: 'sudo apt install python3-pil' },
  { id: 'vilib', name: 'Kamera (vilib)', use: 'projekty s kamerou', needs: /\bVilib\b/, fix: install },
  { id: 'video', name: 'Natáčení videa', use: 'projekt Natoč jízdu', needs: /\brec_video_/, fix: install },
  { id: 'readchar', name: 'Klávesnice (readchar)', use: 'projekty ovládané klávesami', needs: /\bread(?:key|char)\b/, fix: 'Nainstaluj ji v terminálu Raspberry Pi.', code: 'sudo apt install python3-readchar' },
  { id: 'sunfounder_controller', name: 'Ovladač (sunfounder_controller)', use: 'projekty se záložkou Ovladač', needs: /\bSunFounderController\b/, fix: 'Postup je v návodu Ovladač v telefonu.' },
  { id: 'stt', name: 'Poslech řeči', use: 'projekty ovládané hlasem', needs: /\bpicarx\.(?:stt|voice_assistant)\b/, fix: install },
  { id: 'llm', name: 'Umělá inteligence', use: 'projekty s umělou inteligencí', needs: /\bpicarx\.(?:llm|voice_assistant)\b/, fix: install },
  { id: 'preset_actions', name: 'Hotové pohyby', use: 'gesta a Hlasový asistent', needs: /\bpicarx\.preset_actions\b/, fix: install },
]
export type Found = Record<string, boolean>
export const readFound = (data: unknown): Found | null => data && typeof data === 'object' && !Array.isArray(data)
  ? Object.fromEntries(Object.entries(data).filter(([, there]) => typeof there === 'boolean')) as Found : null
export const missingParts = (found: Found) => carParts.filter(p => found[p.id] === false)
// The parts that the open project needs and the Raspberry Pi does not have.
export const missingFor = (code: string, found: Found | null) => {
  const source = code.split('\n').filter(row => !/^\s*#/.test(row)).join('\n')
  return found ? missingParts(found).filter(p => p.needs.test(source)) : []
}
