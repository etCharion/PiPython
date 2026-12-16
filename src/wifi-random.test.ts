import { describe, expect, it } from 'vitest'
import * as B from 'blockly/core'
import { imports, matchLine } from './python'
import { codeOf, initBlocks, kind, state } from './values'

initBlocks()

describe('Wi-Fi a náhodný výběr', () => {
  it.each([
    ['wifi_station', 'wifi = network.WLAN()'],
    ['wifi_active', 'wifi.active(True)'],
    ['wifi_connect', 'wifi.connect("Ukázka, Wi-Fi", "heslo")'],
    ['wifi_connect', 'wifi.connect(ssid, heslo)'],
    ['print', 'print(wifi.isconnected())'],
    ['print', 'print(wifi.ifconfig()[0])'],
    ['wifi_disconnect', 'wifi.disconnect()'],
    ['set', 'barva = choice(barvy)'],
    ['set', 'barva = choice(["červená", "modrá"])'],
  ])('obnoví blok %s a původní Python', (type, source) => {
    const w = new B.Workspace()
    try {
      const { id, fields } = matchLine(source)
      expect(id).toBe(type)
      const block = B.serialization.blocks.append(state(id, fields), w)
      if (source.includes('choice') || source.includes('isconnected') || source.includes('ifconfig'))
        expect(kind(block.getInputTargetBlock(id === 'print' ? 'f0' : 'f1')!)).toBe('value')
      expect(codeOf(block)).toBe(source)
    } finally {
      w.dispose()
    }
  })

  it('přidá importy a neopakuje importy z projektu', () => {
    const code = 'wifi = network.WLAN()\nbarva = choice(barvy)'
    expect(imports(code)).toEqual(['from random import choice', 'import network'])
    expect(imports('import sys, network\nfrom random import choice\n' + code)).toEqual([])
  })
})
