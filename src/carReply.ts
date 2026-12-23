import { actionNames } from './picar'
import { describe, type Seen } from './carWorld'
import type { CarSetup } from './carSetup'
type Message = { role: string, content: string }
const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const cues: [RegExp, string][] = [
  [/vpred|dopredu|forward/, 'forward'], [/vzad|couv|dozadu|backward/, 'backward'], [/tanc|dance|zatoc|krout/, 'twist body'], [/zatrub|houk|honk/, 'honking'],
  [/ahoj|zamavej|nazdar|hello|hi\b/, 'wave hands'], [/smutn|sad/, 'depressed'], [/super|hura|oslav|happy/, 'celebrate'], [/nastart|motor/, 'start engine'], [/premysl|proc|why|think/, 'think'], [/ne\b|no\b/, 'shake head'],
]
// Stands in for a paid service. It answers by simple rules, so the answers never pretend to be a real AI.
export function reply(messages: Message[], view: Seen[] | null, setup: Pick<CarSetup, 'replies'>) {
  const asked = String(messages.at(-1)?.content || ''), wanted = plain(asked)
  const own = setup.replies.find(r => r.when.trim() && wanted.includes(plain(r.when.trim()))) || setup.replies.find(r => r.when.trim() === '*')
  if (own) return own.say
  const rules = messages.filter(m => m.role === 'system').map(m => m.content).join('\n')
  const seen = view ? view.length ? 'Na snímku vidím: ' + describe(view).join(', ') + '.' : 'Na snímku nic nepoznávám.' : ''
  const say = seen || 'Simulovaná odpověď na „' + asked.slice(0, 120) + '“.'
  if (!/\bACTIONS?\b/.test(rules)) return say
  const action = Object.keys(actionNames).find(a => wanted.includes(a)) || cues.find(([r]) => r.test(wanted))?.[1] || 'nod'
  if (/["']actions["']/i.test(rules)) return JSON.stringify({ actions: [action], answer: say })
  return say + '\nACTIONS: ' + action
}
