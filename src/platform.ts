// The open project decides which commands, libraries and checks apply.
export type Platform = 'pico' | 'picar'
let current: Platform = 'pico'
export const platform = () => current
export const onCar = () => current === 'picar'
export function setPlatform(next?: Platform) { current = next === 'picar' ? 'picar' : 'pico' }
export const platformOf = (project: {platform?: Platform}): Platform => project.platform === 'picar' ? 'picar' : 'pico'
