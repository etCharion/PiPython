import { emptyWorld, readWorld, type World } from './carWorld'
// The room, the phone and the prepared answers of the AI belong to the project, live values do not.
export type Widget = 'joystick' | 'dpad' | 'slider' | 'throttle' | 'button' | 'switch' | 'speech'
export type CarSetup = { world: World, widgets: Record<string, Widget>, replies: { when: string, say: string }[], manual: boolean }
export const widgetNames: Record<Widget, string> = { joystick: 'Joystick [x, y]', dpad: 'Směrový kříž', slider: 'Posuvník 0 až 100', throttle: 'Plyn −100 až 100', button: 'Tlačítko', switch: 'Přepínač', speech: 'Řeč z telefonu' }
export const regions = [...'ABCDEFGHIJKLMNOPQ']
export const emptySetup = (): CarSetup => ({ world: emptyWorld(), widgets: {}, replies: [], manual: false })
export function readSetup(data: any): CarSetup {
  const text = (v: unknown) => typeof v === 'string' ? v.slice(0, 2000) : ''
  return {
    world: readWorld(data?.world),
    widgets: Object.fromEntries(Object.entries(data?.widgets && typeof data.widgets === 'object' ? data.widgets : {}).filter(([k, v]) => regions.includes(k) && Object.hasOwn(widgetNames, v as string))) as Record<string, Widget>,
    replies: Array.isArray(data?.replies) ? data.replies.slice(0, 60).map((r: any) => ({ when: text(r?.when), say: text(r?.say) })) : [],
    manual: data?.manual === true,
  }
}
export const idle = (type: Widget): unknown => type === 'joystick' ? [0, 0] : type === 'dpad' ? 'stop' : type === 'slider' || type === 'throttle' ? 0 : type === 'speech' ? '' : false
// Regions that the program reads or fills. Reading needs a control, filling needs a display.
export function usedRegions(code: string) {
  const plain = code.replace(/#.*$/gm, '')
  const find = (name: string) => [...new Set([...plain.matchAll(new RegExp('\\.' + name + '\\(\\s*["\']([A-Q])(?:_region)?["\']', 'g'))].map(m => m[1]))].sort()
  return { read: find('get'), shown: find('set') }
}
// Without a choice of the student the usual layout of the phone application applies.
export const widgetOf = (setup: CarSetup, region: string): Widget => setup.widgets[region] || (region === 'K' || region === 'Q' ? 'joystick' : region === 'D' ? 'slider' : 'button')
