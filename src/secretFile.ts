import { secretKeys } from './picar'
import type { CarLink } from './carLink'
// Keys for AI live only in secret.py on the Raspberry Pi. The app never keeps them and never reads their values back.
export const secretLabels: Record<string, string> = {
  MISTRAL_API_KEY: 'AI Vibe od Mistralu', OPENAI_API_KEY: 'OpenAI', GEMINI_API_KEY: 'Gemini', QWEN_API_KEY: 'Qwen', GROK_API_KEY: 'Grok',
  DEEPSEEK_API_KEY: 'Deepseek', DOUBAO_API_KEY: 'Doubao', API_KEY: 'Jiná služba',
}
export const secretPlace = 'Nastavení › Klíče pro AI'
const mark = '@@PIE '
// Any version of picar_service.py can run this helper, so the Raspberry Pi needs no change.
// The key comes through the input, the service neither echoes it nor stores it in main.py.
export const secretHelper = `import json, os, re
from pathlib import Path

def tell(kind, value):
    print("${mark}" + json.dumps({kind: value}), flush=True)

def name(row):
    found = re.match(r"([A-Za-z_]\\w*)\\s*=(?!=)", row)
    return found and found[1]

def change(put, drop):
    path = Path(__file__).resolve().with_name("secret.py")
    rows = path.read_text("utf-8-sig").splitlines() if path.exists() else []
    if put or drop:
        gone, kept = set(drop) | set(put), []
        for row in rows:
            key = name(row)
            if key in put:
                kept.append(key + " = " + json.dumps(put.pop(key)))
            elif key not in gone:
                kept.append(row)
        rows = kept + [key + " = " + json.dumps(value) for key, value in put.items()]
        text = "\\n".join(rows) + "\\n"
        try:
            compile(text, "secret.py", "exec")
        except (SyntaxError, ValueError):
            return tell("fail", "broken")
        fresh = path.with_name("secret.new")
        fresh.unlink(missing_ok=True)
        with os.fdopen(os.open(fresh, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "w", encoding="utf-8") as file:
            file.write(text)
        if hasattr(os, "geteuid") and os.geteuid() == 0:
            owner = path.parent.stat()
            os.chown(fresh, owner.st_uid, owner.st_gid)
        os.replace(fresh, path)
    tell("names", [key for key in map(name, rows) if key])

tell("ready", True)
try:
    order = json.loads(input())
    change(order["put"], order["drop"])
except Exception as error:
    tell("fail", type(error).__name__)
`
export function checkSecret(text: string) {
  const key = text.trim().replace(/^\w*API_KEY\s*=\s*/, '').replace(/^(["'])(.*)\1$/, '$2')
  if (!key) throw Error('Vlož klíč.')
  if (/\s/.test(key)) throw Error('Klíč nesmí obsahovat mezery ani nový řádek. Zkopíruj ho znovu.')
  if (!/^[\x21-\x7e]{8,500}$/.test(key) || /["'\\]/.test(key)) throw Error('Tohle nevypadá jako klíč. Zkopíruj ho celý ze stránky služby.')
  return key
}
// Returns the names of the keys that are on the Raspberry Pi afterwards.
export async function changeSecrets(link: Pick<CarLink, 'task'>, put: Record<string, string> = {}, drop: string[] = []): Promise<string[]> {
  const text = await link.task(secretHelper, mark + '{"ready"', JSON.stringify({ put, drop }))
  const answers = text.split('\n').filter(row => row.startsWith(mark)).map(row => { try { return JSON.parse(row.slice(mark.length)) } catch { return {} } })
  const answer = answers.at(-1) || {}
  if (Array.isArray(answer.names)) return secretKeys.filter(key => answer.names.includes(key))
  if (answer.fail === 'broken') throw Error('Soubor secret.py v Raspberry Pi má chybu v zápisu. Oprav ho v Terminálu Raspberry Pi, nic se nezměnilo.')
  if (answer.fail === 'PermissionError') throw Error('Do souboru secret.py nejde zapisovat. Patří jinému uživateli, nejspíš vznikl přes sudo.')
  throw Error('Klíč se nepodařilo uložit' + (answer.fail ? ' (' + answer.fail + ')' : '') + '. Zkontroluj, zda je v Raspberry Pi volné místo, a zkus to znovu.')
}
// Some libraries only print that the service refused the key, the program then goes on without a mistake.
export const refusedKey = (text: string) => !/Traceback \(most recent/.test(text) &&
  /\b401\b[^\n]{0,80}(?:unauthorized|api.?key)|(?:unauthorized|api.?key)[^\n]{0,80}\b401\b|(?:invalid|incorrect|missing) api.?key|api.?key not set/i.test(text)
export const keyWarning = 'AI se nepřipojila. Může to být tím, že v Raspberry Pi není nahraný platný klíč. Nahraješ ho v ' + secretPlace + '.'
