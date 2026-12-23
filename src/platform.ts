// The open project decides which commands, libraries and checks apply.
export type Platform = 'pico' | 'picar'
export const platformNames: Record<Platform, string> = { pico: 'Raspberry Pi Pico W', picar: 'Raspberry Pi 4 · PiCar-X' }
let current: Platform = 'pico'
export const platform = () => current
export const onCar = () => current === 'picar'
export function setPlatform(next?: Platform) { current = next === 'picar' ? 'picar' : 'pico' }
export const platformOf = (project: {platform?: Platform}): Platform => project.platform === 'picar' ? 'picar' : 'pico'
