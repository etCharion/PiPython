import type { Vector } from './pad'
// What a control in the hand of the student means for the program: keys for readkey, fields for the phone.
export type Way = 'forward' | 'backward' | 'left' | 'right' | 'stop'
const names: Record<string, string> = { UP: '\x1b[A', DOWN: '\x1b[B', RIGHT: '\x1b[C', LEFT: '\x1b[D', SPACE: ' ', ENTER: '\r', CR: '\r', LF: '\r', ESC: '\x1b', TAB: '\t', BACKSPACE: '\x7f', CTRL_C: '\x03' }
export const keyLabels: Record<string, string> = { '\x1b[A': '↑', '\x1b[B': '↓', '\x1b[C': '→', '\x1b[D': '←', ' ': 'Mezerník', '\r': 'Enter', '\x1b': 'Esc', '\t': 'Tab', '\x7f': 'Backspace', '\x03': 'Ctrl+C' }
export const keyLabel = (k: string) => keyLabels[k] || k.toUpperCase()
// The text as Python would show it, special keys by their name in the library readchar.
export const keyText = (k: string) => k === '\x03' ? 'KeyboardInterrupt' : keyLabels[k] ? 'key.' + Object.entries(names).find(([, v]) => v === k)![0] : JSON.stringify(k)
const plain = (code: string) => code.replace(/#.*$/gm, '')
export const readsKeys = (code: string) => /\breadkey\s*\(|\breadchar\s*\(/.test(plain(code))
// Keys that the program compares with something, so the picture can show which of them do anything.
export function usedKeys(code: string) {
  const found = new Set<string>()
  if (!readsKeys(code)) return found
  const text = plain(code)
  for (const m of text.matchAll(/[=!]=\s*(["'])([^\\])\1|(["'])([^\\])\3\s*[=!]=/g)) found.add((m[2] || m[4]).toLowerCase())
  for (const m of text.matchAll(/\bin\s*(["'])([^"'\\\n]{1,40})\1/g)) for (const k of m[2]) found.add(k.toLowerCase())
  for (const m of text.matchAll(/\bin\s*[[({]([^\])}\n]*)[\])}]/g)) for (const k of m[1].matchAll(/(["'])([^\\])\1/g)) found.add(k[2].toLowerCase())
  for (const m of text.matchAll(/\bkey\.([A-Z_]+)\b/g)) if (Object.hasOwn(names, m[1])) found.add(names[m[1]])
  return found
}
export const wayOf = ([x, y]: Vector): Way => Math.max(Math.abs(x), Math.abs(y)) < 35 ? 'stop' : Math.abs(y) >= Math.abs(x) ? y > 0 ? 'forward' : 'backward' : x > 0 ? 'right' : 'left'
// Words that the program waits for, offered as ready buttons beside the microphone.
export function phrases(code: string) {
  if (!/\b(Vosk|STT|VoiceAssistant)\s*\(/.test(plain(code))) return []
  const text = plain(code), found: string[] = []
  for (const m of text.matchAll(/wake_words?\s*[=(]\s*\[?([^\])\n]*)/g)) for (const w of m[1].matchAll(/(["'])([^"'\n]{2,40})\1/g)) found.push(w[2])
  for (const m of text.matchAll(/(["'])([^"'\n]{2,40})\1\s+in\s+\w|[=!]=\s*(["'])([^"'\n]{2,40})\3/g)) found.push(m[2] || m[4])
  return [...new Set(found)].slice(0, 8)
}
