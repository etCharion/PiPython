// Blok s výběrem klávesy a blok natoč kola vlevo nebo vpravo, myší v prohlížeči. Po sestavení spusť node carchoices.mjs, nebo přidej URL nasazeného webu.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
const server = process.argv[2] ? null : await preview({ preview: { host: '127.0.0.1', port: 4173, strictPort: true } })
const browser = await chromium.launch({ channel: 'chrome' })
const shots = process.env.SHOTS
try {
  const page = await (await browser.newContext({ viewport: { width: 1024, height: 720 } })).newPage(), problems = []
  page.setDefaultTimeout(6000)
  page.on('pageerror', e => problems.push(String(e)))
  page.on('dialog', d => d.accept(d.defaultValue()))
  await page.addInitScript(() => localStorage.setItem('pipython:platform', 'picar'))
  await page.goto(process.argv[2] || 'http://127.0.0.1:4173/')
  const code = 'from picarx import Picarx\nfrom readchar import readkey\nauto = Picarx()\nprint("start")\nwhile True:\n    klavesa = readkey()\n    if klavesa == "w":\n        auto.set_dir_servo_angle(+20)\n        print("mam")\n        break'
  await page.locator('input[accept=".pipython,.py"]').setInputFiles({ name: 'zkouska.py', mimeType: 'text/plain', buffer: Buffer.from(code) })
  await page.locator('.project', { hasText: 'zkouska' }).waitFor()
  await page.getByRole('button', { name: 'Vedle sebe', exact: true }).first().click()
  const python = () => page.locator('.cm-content:visible').first().innerText()
  const canvas = page.locator('.pieCanvas')
  async function pick(shown, wanted) {
    const field = canvas.locator('.blocklyDropdownText', { hasText: new RegExp('^' + shown + '\\s*▾?$') }).first()
    // The wheel moves the workspace until the block is above the terminal.
    const area = await page.locator('.blocklySvg:visible').first().boundingBox(), foot = await page.locator('#terminal-pane').boundingBox()
    await page.mouse.move(area.x + area.width - 60, area.y + 60)
    for (let i = 0; i < 20 && (await field.boundingBox()).y > foot.y - 200; i++) { await page.mouse.wheel(0, 80); await page.waitForTimeout(60) }
    await field.click({ timeout: 4000 })
    if (shots) await page.screenshot({ path: shots + '/' + wanted.replace(' ', '-') + '.png' })
    await page.locator('.blocklyMenuItem').getByText(wanted, { exact: true }).click()
  }
  async function has(text) {
    for (const end = Date.now() + 8000; Date.now() < end; await page.waitForTimeout(80)) if ((await python()).includes(text)) return
    throw Error('Chybí ' + text + ' v:\n' + await python())
  }
  await pick('vpravo', 'vlevo')
  await has('auto.set_dir_servo_angle(-20)')
  await pick('w', 'd')
  await has('klavesa == "d"')
  // The category offers both blocks side by side.
  await page.locator('.paletteList button[data-path="Ovládání › Jízda"]').or(page.locator('.paletteList button').filter({ hasText: 'Jízda' })).first().click()
  await page.waitForTimeout(400)
  const offered = await page.locator('.blocklyToolboxFlyout').textContent()
  if (shots) await page.screenshot({ path: shots + '/nabidka.png' })
  assert.match(offered.replace(/\s+/g, ' '), /natoč kola(vlevo|vpravo).*natoč kola na/)
  await page.keyboard.press('Escape')
  await page.getByLabel('Simulovat', { exact: true }).click()
  const says = async text => {
    for (const end = Date.now() + 20000; Date.now() < end; await page.waitForTimeout(80)) if ((await page.locator('#terminal-pane pre').innerText()).includes(text)) return
    throw Error('Chybí ' + text)
  }
  await says('start')
  await page.getByText('· program poslouchá').waitFor()
  await page.keyboard.press('w')
  await page.waitForTimeout(400)
  assert.ok(!(await page.locator('#terminal-pane pre').innerText()).includes('mam'), 'Program přijal jinou klávesu')
  await page.keyboard.press('d')
  await says('mam')
  assert.deepEqual(problems, [])
  console.log('Výběr klávesy a směru kol OK')
} finally {
  await browser.close()
  await server?.close()
}
